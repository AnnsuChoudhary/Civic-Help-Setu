/* global Buffer */
import { createHash, randomUUID } from 'node:crypto';
import { deflateSync, inflateSync } from 'node:zlib';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { stripPngMetadataBytes } from '../../../src/utils/imageMetadataStripper.js';
import { RECORDS, SOURCES } from '../../../src/features/diagnosticPriceComparison/catalog.js';
import { cleanDraft, identity, mergeVersions, REASONS, validateRecord, validateSource } from '../../../src/features/diagnosticPriceComparison/model.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const sourceFields = ['id','facility','title','authority','jurisdiction','publishedOn','documentDate','verifiedOn','refreshDays','status','url','context','schemaVersion','version','effectiveFrom','effectiveTo'];
const recordFields = ['id','sourceId','test','category','price','scope','availability','serviceAvailability','schemaVersion','version'];
const pick = (obj, fields) => Object.fromEntries(fields.map(k => [k, obj && Object.hasOwn(obj,k) ? obj[k] :
  (['effectiveFrom','effectiveTo','publishedOn','documentDate'].includes(k) ? null : undefined)]));
const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(id);
function pngChunk(type, payload) {
  const content = Buffer.concat([Buffer.from(type),payload]);
  let crc = 0xffffffff;
  for (const byte of content) {
    crc ^= byte;
    for (let i=0;i<8;i++) crc = (crc>>>1)^((crc&1)?0xedb88320:0);
  }
  const length = Buffer.alloc(4), checksum = Buffer.alloc(4);
  length.writeUInt32BE(payload.length); checksum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([length,content,checksum]);
}
export function sanitizeDiagnosticImage(body) {
  if (!body || body.type !== 'image/png' || !/^[a-z0-9_-]+\.png$/i.test(body.name || '') ||
      typeof body.base64 !== 'string' || body.base64.length > 174764 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.base64)) throw new Error('Invalid image');
  const raw = Buffer.from(body.base64,'base64');
  if (raw.length > 131072) throw new Error('Image too large');
  const stripped = stripPngMetadataBytes(raw);
  if (!stripped.ok) throw new Error('Invalid image');
  const bytes = Buffer.from(stripped.bytes);
  if (bytes.length < 33 || bytes.toString('ascii',12,16) !== 'IHDR' || bytes.readUInt32BE(8) !== 13) throw new Error('Invalid header');
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  const channels = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  if (!w || !h || w > 1024 || h > 1024 || bytes[24] !== 8 || !channels || bytes[26] || bytes[27] || bytes[28]) throw new Error('Unsupported PNG');
  const chunks = [];
  let pos = 8, ended = false;
  while (pos+12 <= bytes.length) {
    const length = bytes.readUInt32BE(pos), end = pos+12+length;
    if (end > bytes.length) throw new Error('Invalid chunk');
    let crc = 0xffffffff;
    for (const byte of bytes.subarray(pos+4,end-4)) {
      crc ^= byte;
      for (let i=0;i<8;i++) crc = (crc>>>1)^((crc&1)?0xedb88320:0);
    }
    if (((crc^0xffffffff)>>>0) !== bytes.readUInt32BE(end-4)) throw new Error('Invalid checksum');
    const type = bytes.toString('ascii',pos+4,pos+8);
    if (type === 'IHDR' && pos !== 8) throw new Error('Duplicate header');
    if (type === 'IDAT') chunks.push(bytes.subarray(pos+8,end-4));
    if (type === 'IEND') { ended = end === bytes.length && length === 0; break; }
    pos = end;
  }
  if (!ended || !chunks.length) throw new Error('Incomplete image');
  const size = (w*channels+1)*h;
  const pixels = inflateSync(Buffer.concat(chunks),{ maxOutputLength:size });
  if (pixels.length !== size) throw new Error('Invalid pixels');
  for (let i=0;i<h;i++) if (pixels[i*(w*channels+1)] > 4) throw new Error('Invalid filter');
  // Re-encode only the required chunks so ancillary data and trailing compressed
  // bytes cannot survive metadata removal.
  return Buffer.concat([bytes.subarray(0,8),pngChunk('IHDR',bytes.subarray(16,29)),
    pngChunk('IDAT',deflateSync(pixels)),pngChunk('IEND',Buffer.alloc(0))]).toString('base64');
}
export function createDiagnosticPriceHandler({ getDb = getFirestoreAdmin, verify = defaultVerifyApprovalActor } = {}) {
  const limiter = createRateLimiter({ limit:120,windowMs:60000 });
  return async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    const send = (status,data) => res.status(status).json(data);
    const fail = (status,error) => send(status,{ ok:false,error });
    const rate = limiter.take(clientKey(req.headers || {}) || 'unknown');
    if (!rate.allowed) { res.setHeader('Retry-After',String(rate.retryAfterSeconds)); return fail(429,'Try again later.'); }
    if (!['GET','POST','DELETE'].includes(req.method)) return fail(405,'Method not allowed.');
    const action = new URL(req.url || '/', 'http://localhost').searchParams.get('action') || 'catalog';
    try {
      const db = await getDb();
      const read = async name => {
        if (!db) return [];
        const snap = await db.collection(name).limit(301).get();
        if (snap.docs.length > 300) throw new Error('Catalog limit');
        return snap.docs.map(d => d.data());
      };
      const catalog = async () => {
        const sources = mergeVersions(SOURCES,(await read('diagnosticPriceSources')).filter(validateSource));
        const records = mergeVersions(RECORDS,(await read('diagnosticPriceRecords')).filter(r => validateRecord(r,sources)));
        return { sources,records };
      };
      if (req.method === 'GET' && action === 'catalog') return send(200,{ ok:true,...await catalog(),offlineStore:!db });
      const actor = await verify(req);
      if (!actor.ok || !actor.actorId) return fail(actor.status || 401,actor.error || 'Sign in required.');
      if (!db) return fail(503,'Private storage unavailable.');
      const owner = hash(actor.actorId);
      const draft = db.collection('diagnosticPriceDrafts').doc(owner);
      const image = db.collection('diagnosticPriceImages').doc(owner);
      const queue = db.collection('diagnosticPriceCorrections');
      if (req.method === 'GET' && action === 'mine') {
        const [d,i,c] = await Promise.all([draft.get(),image.get(),queue.where('owner','==',owner).limit(100).get()]);
        const photo = i.data();
        return send(200,{ ok:true,draft:d.data()?.draft || null,
          image:photo && photo.expiresAt > Date.now() ? { base64:photo.base64,expiresAt:photo.expiresAt } : null,
          corrections:c.docs.map(x => ({ id:x.id,targetId:x.data().targetId,status:x.data().status })) });
      }
      if (req.method === 'GET' && ['queue','history'].includes(action)) {
        if (actor.role !== 'admin') return fail(403,'Admin access required.');
        const snap = await (action === 'queue' ? queue : db.collection('diagnosticPriceHistory')).limit(200).get();
        const items = snap.docs.map(d => { const item = { ...d.data(),id:d.id }; delete item.owner; return item; });
        return send(200,{ ok:true,items });
      }
      if (req.method === 'DELETE' && ['draft','image'].includes(action)) {
        await (action === 'draft' ? draft : image).delete();
        return send(200,{ ok:true });
      }
      if (req.method !== 'POST') return fail(404,'Unknown action.');
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (JSON.stringify(body).length > 190000) return fail(413,'Request too large.');
      const limit = db.collection('diagnosticPriceLimits').doc(owner);
      const allowed = await db.runTransaction(async tx => {
        const snap = await tx.get(limit), prev = snap.data(), now = Date.now();
        const count = prev && now-prev.start < 60000 ? prev.count : 0;
        if (count >= 20) return false;
        tx.set(limit,{ start:count ? prev.start : now,count:count+1 });
        return true;
      });
      if (!allowed) return fail(429,'Try again later.');
      if (action === 'draft') { await draft.set({ draft:cleanDraft(body.draft),updatedAt:new Date().toISOString() }); return send(200,{ ok:true }); }
      if (action === 'image') {
        let base64;
        try { base64 = sanitizeDiagnosticImage(body); } catch { return fail(400,'Use a redacted RGB PNG under 128 KiB and 1024 pixels per side.'); }
        const expiresAt = Date.now()+30*86400000;
        await image.set({ base64,expiresAt,deleteAfter:new Date(expiresAt) });
        return send(200,{ ok:true });
      }
      const revisionRef = db.collection('diagnosticPriceControl').doc('catalog');
      const revision = action === 'review' ? ((await revisionRef.get()).data()?.revision || 0) : 0;
      const { sources,records } = await catalog();
      if (action === 'correction') {
        if (![...sources,...records].some(r => r.id === body.targetId) || !Object.hasOwn(REASONS,body.reason) ||
            !validId(body.requestId)) return fail(400,'Invalid correction.');
        const ref = queue.doc(hash(owner+'|'+body.requestId));
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref,{ owner,targetId:body.targetId,reason:body.reason,status:'pending',createdAt:new Date().toISOString() });
        });
        return send(200,{ ok:true });
      }
      if (action === 'propose') {
        if (actor.role !== 'admin') return fail(403,'Admin access required.');
        if (!['source','record'].includes(body.kind) || !Object.hasOwn(REASONS,body.reason)) return fail(400,'Invalid proposal.');
        const candidate = pick(body.candidate,body.kind === 'source' ? sourceFields : recordFields);
        const valid = body.kind === 'source' ? validateSource(candidate) : validateRecord(candidate,sources);
        if (!valid || candidate.version !== 1 || (candidate.verifiedOn && candidate.verifiedOn > new Date().toISOString().slice(0,10))) return fail(400,'Invalid candidate.');
        const existing = body.kind === 'source' ? sources : records;
        if ([...sources,...records].some(r => r.id === candidate.id) || existing.some(r => body.kind === 'record' ? identity(r) === identity(candidate) : r.facility === candidate.facility && r.url === candidate.url)) return fail(409,'Duplicate identity.');
        const ref = queue.doc(hash(JSON.stringify(candidate)));
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref,{ owner,targetId:candidate.id,kind:body.kind,proposal:candidate,
            reason:body.reason,status:'pending',createdAt:new Date().toISOString() });
        });
        return send(200,{ ok:true });
      }
      if (action === 'review') {
        if (actor.role !== 'admin') return fail(403,'Admin access required.');
        if (!/^[a-f0-9]{64}$/.test(body.id || '') || !['approve','reject','revise','retire'].includes(body.decision) ||
            !Object.hasOwn(REASONS,body.reason)) return fail(400,'Invalid review.');
        const result = await db.runTransaction(async tx => {
          const control = await tx.get(revisionRef);
          if ((control.data()?.revision || 0) !== revision) return 'Catalog changed. Retry.';
          const ref = queue.doc(body.id), snap = await tx.get(ref), item = snap.data();
          if (!item || item.status !== 'pending') return 'Request is no longer pending.';
          const source = sources.find(s => s.id === item.targetId), record = records.find(r => r.id === item.targetId);
          const kind = item.kind || (source ? 'source' : 'record');
          const base = kind === 'source' ? source : record;
          if (item.proposal && (source || record)) return 'Identity already exists.';
          if (item.proposal ? Boolean(base) : !base) return 'Target changed.';
          const target = db.collection(kind === 'source' ? 'diagnosticPriceSources' : 'diagnosticPriceRecords').doc(item.targetId);
          const latest = await tx.get(target);
          if (latest.data() && latest.data().version !== base?.version) return 'Target changed.';
          let next = null;
          if (body.decision === 'retire') {
            if (!base) return 'Reject the unpublished proposal instead.';
            next = { ...base,version:base.version+1,...(kind === 'source' ? { status:'retired' } : { availability:'retired' }) };
          }
          if (body.decision === 'approve') {
            next = item.proposal ? pick(item.proposal,kind === 'source' ? sourceFields : recordFields)
              : pick(body.candidate,kind === 'source' ? sourceFields : recordFields);
            if (next.id !== item.targetId || next.version !== (base ? base.version+1 : 1)) return 'Invalid version.';
            if (base && (kind === 'source' ? next.facility !== base.facility : identity(next) !== identity(base))) return 'Scope cannot change.';
            if (kind === 'source' ? !validateSource(next) : !validateRecord(next,sources)) return 'Invalid candidate.';
            if (next.verifiedOn && next.verifiedOn > new Date().toISOString().slice(0,10)) return 'Invalid verification date.';
            if (kind === 'source' && sources.some(s => s.id !== next.id && s.facility === next.facility && s.url === next.url)) return 'Duplicate source.';
            if (kind === 'record' && records.some(r => r.id !== next.id && identity(r) === identity(next))) return 'Duplicate record.';
          }
          if (next) { tx.set(target,next); tx.set(revisionRef,{ revision:revision+1 }); }
          const at = new Date().toISOString();
          tx.set(ref,{ ...item,status:body.decision,reviewedAt:at });
          tx.set(db.collection('diagnosticPriceHistory').doc(randomUUID()),{
            targetId:item.targetId,decision:body.decision,reason:body.reason,reviewer:owner,at,previous:base || null,next,
          });
          return '';
        });
        return result ? fail(409,result) : send(200,{ ok:true });
      }
      return fail(404,'Unknown action.');
    } catch { return fail(503,'Service temporarily unavailable.'); }
  };
}
export default createDiagnosticPriceHandler();

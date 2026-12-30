/* global Buffer */
import { createHash, randomUUID } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { SOURCES, REASONS } from '../../../src/features/schoolFeeRegulationNavigator/catalog.js';
import { cleanDraft, mergeSources, sourceIdentity, validateSource } from '../../../src/features/schoolFeeRegulationNavigator/model.js';
import { stripPngMetadataBytes } from '../../../src/utils/imageMetadataStripper.js';

const hash = s => createHash('sha256').update(s).digest('hex');
const fields = ['id','jurisdiction','version','schemaVersion','title','authority','publishedOn','verifiedOn',
  'url','channel','authorityRoute','scope','note','status','refreshDays','kind','level','district','effectiveFrom','effectiveTo'];
const pick = value => Object.fromEntries(fields.map(k => [k,value?.[k]]));
export function validatePrivatePng(body) {
  if (!body || body.type !== 'image/png' || !/^[a-z0-9_-]+\.png$/i.test(body.name || '') ||
      typeof body.base64 !== 'string' || body.base64.length > 174764 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.base64)) throw new Error('Invalid image');
  const raw = Buffer.from(body.base64, 'base64');
  if (raw.length > 131072 || raw.length < 33) throw new Error('Invalid image');
  const stripped = stripPngMetadataBytes(raw);
  if (!stripped.ok) throw new Error('Invalid image');
  const bytes = Buffer.from(stripped.bytes);
  if (bytes.toString('ascii',12,16) !== 'IHDR' || bytes.readUInt32BE(8) !== 13) throw new Error('Invalid header');
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  const channels = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  if (!width || !height || width > 1024 || height > 1024 || bytes[24] !== 8 || !channels || bytes[26] || bytes[27] || bytes[28]) throw new Error('Unsupported PNG');
  const parts = [];
  let pos = 8, ended = false;
  while (pos + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(pos), end = pos + length + 12;
    if (end > bytes.length) throw new Error('Invalid chunk');
    const type = bytes.toString('ascii',pos+4,pos+8);
    let crc = 0xffffffff;
    for (const byte of bytes.subarray(pos+4,end-4)) {
      crc ^= byte;
      for (let i=0;i<8;i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    if (((crc ^ 0xffffffff) >>> 0) !== bytes.readUInt32BE(end-4)) throw new Error('Invalid checksum');
    if (type === 'IDAT') parts.push(bytes.subarray(pos+8,end-4));
    if (type === 'IEND') { ended = end === bytes.length && length === 0; break; }
    pos = end;
  }
  if (!ended || !parts.length) throw new Error('Incomplete image');
  const size = (width * channels + 1) * height;
  const pixels = inflateSync(Buffer.concat(parts), { maxOutputLength: size });
  if (pixels.length !== size) throw new Error('Invalid image data');
  for (let i=0;i<height;i++) if (pixels[i*(width*channels+1)] > 4) throw new Error('Invalid filter');
  return bytes.toString('base64');
}
export function createFeeNavigatorHandler({ getDb = getFirestoreAdmin, verify = defaultVerifyApprovalActor } = {}) {
  const limiter = createRateLimiter({ limit: 120, windowMs: 60000 });
  return async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    const send = (status, value) => res.status(status).json(value);
    const fail = (status,error) => send(status,{ ok:false,error });
    const rate = limiter.take(clientKey(req.headers || {}) || 'unknown');
    if (!rate.allowed) { res.setHeader('Retry-After',String(rate.retryAfterSeconds)); return fail(429,'Try again later.'); }
    const action = new URL(req.url || '/', 'http://localhost').searchParams.get('action') || 'catalog';
    if (!['GET','POST','DELETE'].includes(req.method)) return fail(405,'Method not allowed.');
    try {
      const db = await getDb();
      const catalog = async () => {
        if (!db) return SOURCES;
        const snap = await db.collection('feeNavigatorSources').limit(201).get();
        if (snap.docs.length > 200) throw new Error('Catalog limit');
        return mergeSources(SOURCES,snap.docs.map(d => d.data()));
      };
      if (req.method === 'GET' && action === 'catalog') return send(200,{ ok:true,sources:await catalog(), offlineStore:!db });
      const actor = await verify(req);
      if (!actor.ok || !actor.actorId) return fail(actor.status || 401,actor.error || 'Sign in required.');
      if (!db) return fail(503,'Private storage unavailable.');
      const owner = hash(actor.actorId);
      const draft = db.collection('feeNavigatorDrafts').doc(owner);
      const receipt = db.collection('feeNavigatorReceipts').doc(owner);
      const queue = db.collection('feeNavigatorCorrections');
      if (req.method === 'GET' && action === 'mine') {
        const [d,r,c] = await Promise.all([draft.get(),receipt.get(),queue.where('owner','==',owner).limit(100).get()]);
        const image = r.data();
        return send(200,{ ok:true,draft:d.data()?.draft || null,
          receipt:image && image.expiresAt > Date.now() ? { base64:image.base64, expiresAt:image.expiresAt } : null,
          corrections:c.docs.map(x => ({ id:x.id, targetId:x.data().targetId, status:x.data().status })) });
      }
      if (req.method === 'GET' && ['queue','history'].includes(action)) {
        if (actor.role !== 'admin') return fail(403,'Admin access required.');
        const snap = await (action === 'queue' ? queue : db.collection('feeNavigatorHistory')).limit(200).get();
        const items = snap.docs.map(x => {
          const { owner: ignored, ...data } = x.data();
          void ignored;
          return { ...data, id:x.id };
        }).filter(x => actor.jurisdiction === '*' || x.jurisdiction === actor.jurisdiction);
        return send(200,{ ok:true,items });
      }
      if (req.method === 'DELETE' && ['draft','receipt'].includes(action)) {
        await (action === 'draft' ? draft : receipt).delete();
        return send(200,{ ok:true });
      }
      if (req.method !== 'POST') return fail(404,'Unknown action.');
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (JSON.stringify(body).length > 190000) return fail(413,'Request too large.');
      const limit = db.collection('feeNavigatorLimits').doc(owner);
      const allowed = await db.runTransaction(async tx => {
        const snap = await tx.get(limit), old = snap.data(), now = Date.now();
        const count = old && now-old.start < 60000 ? old.count : 0;
        if (count >= 20) return false;
        tx.set(limit,{ start:count ? old.start : now, count:count+1 });
        return true;
      });
      if (!allowed) return fail(429,'Try again later.');
      if (action === 'draft') {
        await draft.set({ draft:cleanDraft(body.draft), updatedAt:new Date().toISOString() });
        return send(200,{ ok:true });
      }
      if (action === 'receipt') {
        let base64;
        try { base64 = validatePrivatePng(body); } catch { return fail(400,'Use a valid redacted RGB PNG under 128 KiB and 1024 pixels per side.'); }
        const expiresAt = Date.now()+30*86400000;
        await receipt.set({ base64,expiresAt,deleteAfter:new Date(expiresAt) });
        return send(200,{ ok:true });
      }
      const revisionRef = db.collection('feeNavigatorControl').doc('catalog');
      const revision = action === 'review' ? ((await revisionRef.get()).data()?.revision || 0) : 0;
      const sources = await catalog();
      if (action === 'propose') {
        if (actor.role !== 'admin') return fail(403,'Admin access required.');
        const candidate = pick(body.candidate);
        if (!validateSource(candidate) || candidate.version !== 1 ||
            candidate.verifiedOn > new Date().toISOString().slice(0,10) || !Object.hasOwn(REASONS,body.reason)) return fail(400,'Invalid source proposal.');
        if (actor.jurisdiction !== '*' && actor.jurisdiction !== candidate.jurisdiction) return fail(403,'Jurisdiction mismatch.');
        const existing = sources.find(s => s.id === candidate.id || sourceIdentity(s) === sourceIdentity(candidate));
        if (existing) return JSON.stringify(pick(existing)) === JSON.stringify(candidate)
          ? send(200,{ ok:true,duplicate:true }) : fail(409,'Duplicate source identity.');
        const ref = queue.doc(hash(JSON.stringify(candidate)));
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref,{ owner,targetId:candidate.id,jurisdiction:candidate.jurisdiction,
            reason:body.reason,status:'pending',createdAt:new Date().toISOString(),proposal:candidate });
        });
        return send(200,{ ok:true });
      }
      if (action === 'correction') {
        const source = sources.find(s => s.id === body.targetId);
        if (!source || !Object.hasOwn(REASONS,body.reason) || !/^[a-z0-9-]{1,80}$/.test(body.requestId || '')) return fail(400,'Invalid correction.');
        const ref = queue.doc(hash(owner+'|'+body.requestId));
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref,{ owner,targetId:source.id,jurisdiction:source.jurisdiction,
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
          if (actor.jurisdiction !== '*' && actor.jurisdiction !== item.jurisdiction) return 'Jurisdiction mismatch.';
          const base = sources.find(s => s.id === item.targetId) || null;
          if (!base && !item.proposal) return 'Source not found.';
          if (item.proposal && (base || sources.some(s => sourceIdentity(s) === sourceIdentity(item.proposal)))) return 'Duplicate source.';
          const target = db.collection('feeNavigatorSources').doc(item.targetId);
          const latest = await tx.get(target);
          if (latest.data() && latest.data().version !== base?.version) return 'Source changed. Retry.';
          let next = null;
          if (body.decision === 'retire') {
            if (!base) return 'Reject unpublished proposals instead.';
            next = { ...base, version:base.version+1,status:'retired' };
          }
          if (body.decision === 'approve') {
            if (item.proposal) next = pick(item.proposal);
            else {
              const candidate = body.candidate;
              if (!candidate || candidate.id !== base.id || candidate.jurisdiction !== base.jurisdiction ||
                  candidate.version !== base.version+1) return 'Invalid version or scope.';
              next = pick(candidate);
            }
            if (!validateSource(next) || next.verifiedOn > new Date().toISOString().slice(0,10) ||
                sources.some(s => s.id !== next.id && sourceIdentity(s) === sourceIdentity(next))) return 'Invalid or duplicate source.';
          }
          if (next) {
            tx.set(target,next);
            tx.set(revisionRef,{ revision:revision+1 });
          }
          const at = new Date().toISOString();
          tx.set(ref,{ ...item,status:body.decision,reviewedAt:at });
          tx.set(db.collection('feeNavigatorHistory').doc(randomUUID()),{
            targetId:item.targetId,jurisdiction:item.jurisdiction,decision:body.decision,reason:body.reason,
            reviewer:owner,at,previous:base,next,
          });
          return '';
        });
        return result ? fail(409,result) : send(200,{ ok:true });
      }
      return fail(404,'Unknown action.');
    } catch { return fail(503,'Service temporarily unavailable.'); }
  };
}
export default createFeeNavigatorHandler();

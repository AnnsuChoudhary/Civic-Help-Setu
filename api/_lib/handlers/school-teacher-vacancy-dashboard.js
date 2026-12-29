/* global Buffer, process */
import { createHash, randomUUID } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { bearerToken } from '../firebaseToken.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { RECORDS, SOURCES, REASONS } from '../../../src/features/schoolTeacherVacancyDashboard/catalog.js';
import { cleanDraft, importKey, mergeCatalog, validateRecord, validateSource } from '../../../src/features/schoolTeacherVacancyDashboard/model.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const publicItem = item => { const copy = { ...item }; delete copy.owner; return copy; };
const validId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
const MAX_PNG = 128 * 1024;
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
// Restrict receipts to non-interlaced 8-bit RGB/RGBA PNG. Strip all ancillary chunks.
export function sanitizeReceipt(input) {
  if (!input || input.type !== 'image/png' || !/^[a-z0-9_-]+\.png$/i.test(input.name || '') ||
      typeof input.base64 !== 'string' || input.base64.length > Math.ceil(MAX_PNG / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(input.base64)) throw new Error('Invalid PNG receipt');
  const bytes = Buffer.from(input.base64, 'base64');
  if (bytes.length > MAX_PNG || bytes.length < 33 ||
      !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('Invalid PNG receipt');
  const chunks = [bytes.subarray(0, 8)];
  const data = [];
  let offset = 8, width = 0, height = 0, channels = 0, ended = false;
  while (offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const end = offset + 12 + size;
    if (end > bytes.length) throw new Error('Invalid PNG chunk');
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    const body = bytes.subarray(offset + 8, offset + 8 + size);
    if (crc32(bytes.subarray(offset + 4, end - 4)) !== bytes.readUInt32BE(end - 4)) throw new Error('Invalid PNG checksum');
    if (type === 'IHDR') {
      if (offset !== 8 || size !== 13) throw new Error('Invalid PNG header');
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      channels = body[9] === 2 ? 3 : body[9] === 6 ? 4 : 0;
      if (!width || !height || width > 1024 || height > 1024 || body[8] !== 8 ||
          !channels || body[10] || body[11] || body[12]) throw new Error('Unsupported PNG format');
      chunks.push(bytes.subarray(offset, end));
    } else if (type === 'IDAT') {
      if (!channels) throw new Error('Invalid PNG order');
      data.push(body);
      chunks.push(bytes.subarray(offset, end));
    } else if (type === 'IEND') {
      if (size || end !== bytes.length || !data.length) throw new Error('Invalid PNG ending');
      chunks.push(bytes.subarray(offset, end));
      ended = true;
      break;
    } else if (!/^[a-z]/.test(type)) throw new Error('Unsupported PNG chunk');
    offset = end;
  }
  if (!ended) throw new Error('Incomplete PNG');
  const expected = (width * channels + 1) * height;
  const pixels = inflateSync(Buffer.concat(data), { maxOutputLength: expected });
  if (pixels.length !== expected) throw new Error('Invalid PNG pixels');
  for (let i = 0; i < height; i++) if (pixels[i * (width * channels + 1)] > 4) throw new Error('Invalid PNG filter');
  return Buffer.concat(chunks).toString('base64');
}
const readCollection = async (db, name) => {
  const snap = await db.collection(name).limit(501).get();
  if (snap.docs.length > 500) throw new Error('Catalog limit exceeded');
  return snap.docs.map(doc => doc.data());
};
const getCatalog = async db => {
  const [sources, records] = await Promise.all([
    readCollection(db, 'schoolVacancySources'), readCollection(db, 'schoolVacancyRecords'),
  ]);
  return { sources: mergeCatalog(SOURCES, sources), records: mergeCatalog(RECORDS, records) };
};
const SOURCE_FIELDS = ['id','schemaVersion','version','title','authority','jurisdiction','url','publishedOn','verifiedOn','refreshDays','status','kind','note'];
const RECORD_FIELDS = ['id','schemaVersion','version','sourceId','state','district','management','department','stage','subject','metric','count','status','period','asOf','note'];
function pickCandidate(candidate, isSource) {
  return Object.fromEntries((isSource ? SOURCE_FIELDS : RECORD_FIELDS).map(key => [key, candidate?.[key]]));
}
function duplicateCandidate(candidate, isSource, catalog) {
  return [...catalog.sources, ...catalog.records].some(item => item.id === candidate.id) ||
    (isSource ? catalog.sources.some(item => item.url === candidate.url) :
      catalog.records.some(item => importKey(item) === importKey(candidate)));
}
async function verifySchoolVacancyActor(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, error: 'Sign in to continue.' };
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return { ok: false, status: 503, error: 'Sign-in is unavailable.' };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    if (typeof claims.sub !== 'string' || !claims.sub) throw new Error('Invalid session');
    const user = await createClerkClient({ secretKey }).users.getUser(claims.sub);
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata) };
  } catch { return { ok: false, status: 401, error: 'Invalid or expired sign-in.' }; }
}
export function createSchoolVacancyHandler({ getDb = getFirestoreAdmin, verify = verifySchoolVacancyActor } = {}) {
  const readLimiter = createRateLimiter({ limit: 120, windowMs: 60000 });
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rate = readLimiter.take(clientKey(req.headers || {}) || 'unknown');
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({ ok: false, error: 'Too many requests.' });
    }
    const send = (status, body) => res.status(status).json(body);
    const fail = (status, error) => send(status, { ok: false, error });
    const action = new URL(req.url || '/', 'http://localhost').searchParams.get('action') || 'catalog';
    if (req.method === 'GET' && action === 'catalog') {
      try {
        const db = await getDb();
        if (!db) return send(200, { ok: true, ...{ sources: SOURCES, records: RECORDS }, offlineStore: true });
        return send(200, { ok: true, ...await getCatalog(db) });
      } catch { return fail(503, 'Published catalog is temporarily unavailable.'); }
    }
    if (!['GET','POST','DELETE'].includes(req.method)) return fail(405, 'Method not allowed.');
    const actor = await verify(req);
    if (!actor.ok) return fail(actor.status || 401, actor.error || 'Sign in required.');
    if (!actor.actorId) return fail(401, 'Sign in required.');
    const owner = hash(actor.actorId);
    try {
      const db = await getDb();
      if (!db) return fail(503, 'Private storage is unavailable.');
      const draftRef = db.collection('schoolVacancyDrafts').doc(owner);
      const receiptRef = db.collection('schoolVacancyReceipts').doc(owner);
      const corrections = db.collection('schoolVacancyCorrections');
      if (req.method === 'GET' && action === 'mine') {
        const [draft, receipt, items] = await Promise.all([
          draftRef.get(), receiptRef.get(), corrections.where('owner','==',owner).limit(100).get(),
        ]);
        const receiptData = receipt.data();
        return send(200, { ok: true, draft: draft.data()?.draft || null,
          receipt: receiptData && receiptData.expiresAt > Date.now() ? receiptData : null,
          corrections: items.docs.map(d => publicItem(d.data())) });
      }
      if (req.method === 'GET' && action === 'queue') {
        if (actor.role !== 'admin') return fail(403, 'Maintainer access required.');
        const items = await readCollection(db, 'schoolVacancyCorrections');
        return send(200, { ok: true, items: items.map(publicItem) });
      }
      if (req.method === 'GET' && action === 'history') {
        if (actor.role !== 'admin') return fail(403, 'Maintainer access required.');
        return send(200, { ok: true, items: await readCollection(db, 'schoolVacancyHistory') });
      }
      if (req.method === 'DELETE' && ['draft','receipt'].includes(action)) {
        await (action === 'draft' ? draftRef : receiptRef).delete();
        return send(200, { ok: true });
      }
      if (req.method !== 'POST') return fail(404, 'Unknown action.');
      const body = typeof req.body === 'object' && req.body ? req.body : {};
      if (JSON.stringify(body).length > 190000) return fail(413, 'Request too large.');
      const limitRef = db.collection('schoolVacancyLimits').doc(owner);
      const allowed = await db.runTransaction(async tx => {
        const snap = await tx.get(limitRef);
        const now = Date.now();
        const previous = snap.data();
        const count = previous && now - previous.start < 60000 ? previous.count : 0;
        if (count >= 20) return false;
        tx.set(limitRef, { start: count ? previous.start : now, count: count + 1 });
        return true;
      });
      if (!allowed) return fail(429, 'Please try again later.');
      if (action === 'draft') {
        await draftRef.set({ draft: cleanDraft(body.draft), updatedAt: new Date().toISOString() });
        return send(200, { ok: true });
      }
      if (action === 'receipt') {
        let base64;
        try { base64 = sanitizeReceipt(body); } catch { return fail(400, 'Use a valid redacted RGB PNG under 128 KiB and 1024 pixels per side.'); }
        await receiptRef.set({ base64, type: 'image/png', expiresAt: Date.now() + 30 * 86400000, deleteAfter: new Date(Date.now() + 30 * 86400000) });
        return send(200, { ok: true });
      }
      if (action === 'correction') {
        const catalog = await getCatalog(db);
        if (!validId(body.targetId) || ![...catalog.records,...catalog.sources].some(r => r.id === body.targetId) ||
            !Object.hasOwn(REASONS, body.reason) || !validId(body.requestId)) return fail(400, 'Invalid correction request.');
        const ref = corrections.doc(hash(owner + '|' + body.requestId));
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref, { id: ref.id, owner, targetId: body.targetId, reason: body.reason,
            status: 'pending', createdAt: new Date().toISOString() });
        });
        return send(200, { ok: true });
      }
      if (action === 'propose') {
        if (actor.role !== 'admin') return fail(403, 'Maintainer access required.');
        if (!['source','record'].includes(body.kind) || !Object.hasOwn(REASONS, body.reason)) return fail(400, 'Invalid proposal.');
        const isSource = body.kind === 'source';
        const candidate = pickCandidate(body.candidate, isSource);
        const catalog = await getCatalog(db);
        if (candidate.version !== 1 || (isSource ? validateSource(candidate).length : validateRecord(candidate, catalog.sources).length)) return fail(400, 'Invalid candidate.');
        const existing = [...catalog.sources, ...catalog.records].find(item => item.id === candidate.id);
        if (existing && JSON.stringify(pickCandidate(existing, isSource)) === JSON.stringify(candidate)) return send(200, { ok: true, duplicate: true });
        if (duplicateCandidate(candidate, isSource, catalog)) return fail(409, 'Duplicate identity or source.');
        const proposalId = hash(JSON.stringify(candidate));
        const ref = corrections.doc(proposalId);
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) tx.set(ref, { id: proposalId, owner, targetId: candidate.id, reason: body.reason,
            status: 'pending', createdAt: new Date().toISOString(), kind: body.kind, proposal: candidate });
        });
        return send(200, { ok: true });
      }
      if (action === 'review') {
        if (actor.role !== 'admin') return fail(403, 'Maintainer access required.');
        if (!/^[a-f0-9]{64}$/.test(body.id || '') || !['approve','reject','revise','retire'].includes(body.decision) ||
            !Object.hasOwn(REASONS, body.reason)) return fail(400, 'Invalid review.');
        const ref = corrections.doc(body.id);
        const revisionRef = db.collection('schoolVacancyControl').doc('catalog');
        const revision = (await revisionRef.get()).data()?.revision || 0;
        const catalog = await getCatalog(db);
        const result = await db.runTransaction(async tx => {
          const revisionSnap = await tx.get(revisionRef);
          if ((revisionSnap.data()?.revision || 0) !== revision) return 'Catalog changed. Reload and retry.';
          const snap = await tx.get(ref);
          const item = snap.data();
          if (!item || item.status !== 'pending') return 'Review is no longer pending.';
          const source = catalog.sources.find(s => s.id === item.targetId);
          const record = catalog.records.find(r => r.id === item.targetId);
          const current = source || record;
          const proposed = Boolean(item.proposal);
          const isSource = proposed ? item.kind === 'source' : Boolean(source);
          if (proposed && current) return 'Proposal identity already exists.';
          if (!proposed && !current) return 'Target not found.';
          const targetRef = db.collection(isSource ? 'schoolVacancySources' : 'schoolVacancyRecords').doc(item.targetId);
          const latest = await tx.get(targetRef);
          const base = latest.data() || current || null;
          let updated = null;
          if (body.decision === 'approve' || body.decision === 'retire') {
            if (proposed) {
              if (body.decision !== 'approve') return 'Reject or revise an unpublished proposal.';
              updated = pickCandidate(item.proposal, isSource);
              if (duplicateCandidate(updated, isSource, catalog) ||
                  (isSource ? validateSource(updated).length : validateRecord(updated, catalog.sources).length)) return 'Invalid or duplicate proposal.';
            } else if (body.decision === 'retire') updated = { ...base, status: 'retired', version: base.version + 1 };
            else {
              const candidate = body.candidate;
              if (!candidate || candidate.id !== base.id || candidate.version !== base.version + 1) return 'Provide the next version of the target.';
              // Identity and provenance scope cannot be changed through a correction.
              const immutable = source ? ['jurisdiction','url','schemaVersion'] :
                ['sourceId','state','district','management','department','stage','subject','metric','period','schemaVersion'];
              if (immutable.some(k => candidate[k] !== base[k])) return 'Cannot change record scope.';
              updated = pickCandidate(candidate, isSource);
              if (source ? validateSource(updated).length : validateRecord(updated, catalog.sources).length) return 'Invalid candidate.';
              if (record && catalog.records.some(r => r.id !== record.id && importKey(r) === importKey(updated))) return 'Duplicate record.';
            }
            tx.set(targetRef, updated);
            tx.set(revisionRef, { revision: revision + 1 });
          }
          const stamp = new Date().toISOString();
          tx.set(ref, { ...item, status: body.decision, reviewedAt: stamp });
          tx.set(db.collection('schoolVacancyHistory').doc(randomUUID()), {
            targetId: item.targetId, decision: body.decision, reason: body.reason,
            reviewer: owner, at: stamp, previous: base, next: updated,
          });
          return '';
        });
        return result ? fail(409, result) : send(200, { ok: true });
      }
      return fail(404, 'Unknown action.');
    } catch { return fail(503, 'Storage is temporarily unavailable.'); }
  };
}
export default createSchoolVacancyHandler();

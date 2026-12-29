import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyStudentGrievanceActor } from './student-grievance-reports.js';
import {
  SEED_SOURCES, validateSource, validateDraft, cleanDraft,
} from '../../../src/features/universityGrievanceTimeline/model.js';
import { scanSensitiveStudentInput } from '../../../src/features/3834-university-student-grievance-ombudsperson/ombudspersonModel.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const reply = (status, body) => ({ status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body });
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(value);
function sourceFields(s) {
  const keys = ['id', 'version', 'schemaVersion', 'title', 'authority', 'jurisdiction', 'scope', 'kind',
    'status', 'url', 'detailUrl', 'appealUrl', 'publishedOn', 'verifiedOn', 'refreshDays',
    'effectiveFrom', 'effectiveTo', 'conflict', 'routes'];
  const result = Object.fromEntries(keys.filter(k => Object.hasOwn(s, k)).map(k => [k, s[k]]));
  if (Array.isArray(result.routes)) result.routes = result.routes.map(r => ({
    category: r?.category, firstOffice: r?.firstOffice, grievanceOffice: r?.grievanceOffice,
    appealOffice: r?.appealOffice, submissionUrl: r?.submissionUrl,
  }));
  return result;
}
const safeReason = value => typeof value === 'string' && value.trim().length >= 8 && value.length <= 600 && scanSensitiveStudentInput(value).safe;

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
// Accept only bounded, non-interlaced 8-bit RGB/RGBA PNGs. Drop ancillary chunks.
export function cleanPng(base64, filename, mime) {
  if (mime !== 'image/png' || typeof filename !== 'string' || !/^[a-z0-9_-]{1,80}\.png$/i.test(filename)
    || typeof base64 !== 'string' || base64.length > 175000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new Error('Invalid PNG.');
  const bytes = Buffer.from(base64, 'base64');
  const signature = Buffer.from([137,80,78,71,13,10,26,10]);
  if (bytes.length > 131072 || !bytes.subarray(0, 8).equals(signature)) throw new Error('Invalid PNG.');
  const chunks = [signature], compressed = [];
  let offset = 8, width = 0, height = 0, channels = 0, ended = false;
  while (offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    if (size > bytes.length - offset - 12) throw new Error('Invalid PNG chunk.');
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    const data = bytes.subarray(offset + 8, offset + 8 + size);
    const chunk = bytes.subarray(offset, offset + size + 12);
    if (crc32(chunk.subarray(4, size + 8)) !== chunk.readUInt32BE(size + 8)) throw new Error('Invalid PNG checksum.');
    if (type === 'IHDR') {
      if (offset !== 8 || size !== 13) throw new Error('Invalid PNG header.');
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      channels = data[9] === 2 ? 3 : data[9] === 6 ? 4 : 0;
      if (!width || !height || width > 1024 || height > 1024 || data[8] !== 8 || !channels || data[10] || data[11] || data[12]) throw new Error('Unsupported PNG.');
      chunks.push(chunk);
    } else if (type === 'IDAT') {
      if (!channels) throw new Error('Missing PNG header.');
      compressed.push(data); chunks.push(chunk);
    } else if (type === 'IEND') {
      if (size || !compressed.length || offset + 12 !== bytes.length) throw new Error('Invalid PNG end.');
      chunks.push(chunk); ended = true; break;
    } else if (!/^[a-z][A-Za-z]{3}$/.test(type)) throw new Error('Unsupported PNG chunk.');
    offset += size + 12;
  }
  if (!ended) throw new Error('Incomplete PNG.');
  const stride = width * channels + 1;
  const pixels = inflateSync(Buffer.concat(compressed), { maxOutputLength: stride * height });
  if (pixels.length !== stride * height) throw new Error('Invalid PNG pixels.');
  for (let row = 0; row < height; row++) if (pixels[row * stride] > 4) throw new Error('Invalid PNG filter.');
  return Buffer.concat(chunks).toString('base64');
}

export function createUniversityTimelineHandler({ database = getFirestoreAdmin, verify = defaultVerifyStudentGrievanceActor, now = () => new Date() } = {}) {
  return async function handle(req) {
    const method = (req.method || 'GET').toUpperCase();
    if (!['GET', 'POST', 'DELETE'].includes(method)) return reply(405, { error: 'Method not allowed.' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const view = req.query?.view || 'public';
    try {
      const db = await database();
      if (!db) return reply(503, { error: 'Storage unavailable.' });
      const sources = db.collection('universityTimelineSources');
      if (method === 'GET' && view === 'public') {
        const snap = await sources.limit(100).get();
        const records = new Map(SEED_SOURCES.map(s => [s.id, s]));
        snap.docs.forEach(d => records.set(d.id, d.data()));
        return reply(200, { sources: [...records.values()] });
      }
      const actor = await verify(req);
      if (!actor.ok || !actor.actorId) return reply(actor.status || 401, { error: 'Sign in required.' });
      const owner = digest(actor.actorId);
      const privateRef = db.collection('universityTimelinePrivate').doc(owner);
      if (method === 'GET') {
        if (view === 'mine') {
          const snap = await privateRef.get();
          const data = snap.data() || {};
          const evidenceRef = db.collection('universityTimelineEvidence').doc(owner);
          const evidenceData = (await evidenceRef.get()).data();
          const expiry = evidenceData?.expiresAt?.toDate?.() || evidenceData?.expiresAt;
          const evidence = expiry && new Date(expiry).getTime() > now().getTime()
            ? { ...evidenceData, expiresAt: new Date(expiry).toISOString() } : null;
          if (evidenceData && !evidence) await evidenceRef.delete();
          return reply(200, { draft: data.draft || null, evidence });
        }
        if (view === 'corrections') {
          const snap = await db.collection('universityTimelineCorrections').where('owner', '==', owner).limit(100).get();
          return reply(200, { corrections: snap.docs.map(d => {
            const item = d.data();
            return { id: d.id, sourceId: item.sourceId, status: item.status, createdAt: item.createdAt,
              history: (item.history || []).map(({ decision, reason, at }) => ({ decision, reason, at })) };
          }) });
        }
        if (view === 'history' && actor.role === 'admin') {
          const sourceId = req.query?.sourceId;
          if (typeof sourceId !== 'string' || !/^[a-z0-9][a-z0-9-]{2,79}$/.test(sourceId)) return reply(400, { error: 'Invalid source ID.' });
          const snap = await sources.doc(sourceId).collection('versions').limit(100).get();
          return reply(200, { history: snap.docs.map(d => d.data()).sort((a, b) => a.source.version - b.source.version) });
        }
        if (view === 'queue' && actor.role === 'admin') {
          const snap = await db.collection('universityTimelineCorrections').limit(100).get();
          return reply(200, { queue: snap.docs.map(d => ({ id: d.id, sourceId: d.data().sourceId, reason: d.data().reason, status: d.data().status, history: d.data().history })) });
        }
        return reply(403, { error: 'Access denied.' });
      }
      if (method === 'DELETE' && !['draft', 'evidence'].includes(view)) return reply(400, { error: 'Invalid deletion.' });
      if (method === 'POST' && !['draft', 'evidence', 'correction', 'review'].includes(body.action)) return reply(400, { error: 'Invalid action.' });
      if (body.action === 'review' && actor.role !== 'admin') return reply(403, { error: 'Administrator required.' });
      const stamp = now();
      const rateRef = db.collection('universityTimelineLimits').doc(owner);
      const allowed = await db.runTransaction(async tx => {
        const snap = await tx.get(rateRef);
        const minute = Math.floor(stamp.getTime() / 60000);
        const count = snap.data()?.minute === minute ? snap.data().count : 0;
        if (count >= 20) return false;
        tx.set(rateRef, { minute, count: count + 1 });
        return true;
      });
      if (!allowed) return reply(429, { error: 'Too many requests. Try again later.' });
      if (method === 'DELETE') {
        const { FieldValue } = await import('firebase-admin/firestore');
        if (view === 'evidence') await db.collection('universityTimelineEvidence').doc(owner).delete();
        else await privateRef.set({ draft: FieldValue.delete() }, { merge: true });
        return reply(200, { ok: true });
      }
      if (body.action === 'draft') {
        const errors = validateDraft(body.draft);
        if (errors.length) return reply(400, { error: errors.join(' ') });
        await privateRef.set({ draft: cleanDraft(body.draft), updatedAt: stamp.toISOString() }, { merge: true });
        return reply(200, { ok: true });
      }
      if (body.action === 'evidence') {
        let data;
        try { data = cleanPng(body.data, body.filename, body.mime); } catch { return reply(400, { error: 'Use a valid RGB/RGBA PNG under 128 KB and 1024 × 1024 pixels.' }); }
        const expiresAt = new Date(stamp.getTime() + 30 * 86400000).toISOString();
        await db.collection('universityTimelineEvidence').doc(owner).set({ data, mime: 'image/png', expiresAt: new Date(expiresAt) });
        return reply(200, { ok: true, expiresAt });
      }
      if (body.action === 'correction') {
        if (!validId(body.id) || !/^[a-z0-9][a-z0-9-]{2,79}$/.test(body.sourceId || '') || !safeReason(body.reason)) return reply(400, { error: 'Invalid correction or sensitive details.' });
        const ref = db.collection('universityTimelineCorrections').doc(digest(owner + ':' + body.id));
        const result = await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (snap.exists) {
            const prior = snap.data();
            return prior.sourceId === body.sourceId && prior.reason === body.reason.trim() ? 'ok' : 'conflict';
          }
          const existing = await tx.get(sources.doc(body.sourceId));
          if (!existing.exists && !SEED_SOURCES.some(s => s.id === body.sourceId) && actor.role !== 'admin') return 'missing';
          tx.set(ref, { owner, sourceId: body.sourceId, reason: body.reason.trim(), status: 'pending', createdAt: stamp.toISOString(), history: [] });
          return 'ok';
        });
        return result === 'ok' ? reply(200, { ok: true })
          : reply(result === 'missing' ? 404 : 409, { error: 'Source missing or request ID already used.' });
      }
      if (!validId(body.id) || !['approve', 'reject', 'revise', 'retire'].includes(body.decision) || !safeReason(body.reason)) return reply(400, { error: 'Invalid review.' });
      const ref = db.collection('universityTimelineCorrections').doc(body.id);
      const result = await db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) return 'missing';
        const item = snap.data();
        if ((item.history || []).length >= 50) return 'conflict';
        if (!['pending', 'revise', 'approve'].includes(item.status) || (item.status === 'approve' && body.decision !== 'retire')) return 'conflict';
        const sourceRef = sources.doc(item.sourceId);
        const current = await tx.get(sourceRef);
        const source = current.data() || SEED_SOURCES.find(s => s.id === item.sourceId);
        if (!source && body.decision === 'retire') return 'missing';
        if (body.decision === 'approve' || body.decision === 'retire') {
          const next = body.decision === 'retire' ? { ...source, status: 'retired', version: source.version + 1 }
            : { ...sourceFields(body.source || {}), id: item.sourceId, version: (source?.version || 0) + 1, schemaVersion: 1 };
          if (body.decision === 'approve' && (!body.source || validateSource(next).length || !scanSensitiveStudentInput([next.title, next.authority, next.jurisdiction, ...(next.routes || []).flatMap(r => [r.firstOffice, r.grievanceOffice, r.appealOffice])]).safe || body.source.version !== (source?.version || 0))) return 'invalid';
          const urlRef = db.collection('universityTimelineSourceUrls').doc(digest(new URL(next.url).href));
          const urlOwner = await tx.get(urlRef);
          if ((urlOwner.exists && urlOwner.data().sourceId !== item.sourceId)
            || SEED_SOURCES.some(s => s.id !== item.sourceId && s.url === next.url)) return 'conflict';
          tx.set(urlRef, { sourceId: item.sourceId });
          tx.set(sourceRef, next);
          tx.set(sourceRef.collection('versions').doc(String(next.version)), { source: next, reason: body.reason.trim(), at: stamp.toISOString(), reviewer: owner });
        }
        const event = { decision: body.decision, reason: body.reason.trim(), at: stamp.toISOString(), reviewer: owner };
        tx.set(ref, { status: body.decision, history: [...(item.history || []), event] }, { merge: true });
        return 'ok';
      });
      return result === 'ok' ? reply(200, { ok: true }) : reply(result === 'missing' ? 404 : result === 'invalid' ? 400 : 409, { error: 'Review could not be applied. Refresh and check the source version.' });
    } catch {
      return reply(503, { error: 'Workspace service unavailable. Try again later.' });
    }
  };
}
export default createUniversityTimelineHandler();

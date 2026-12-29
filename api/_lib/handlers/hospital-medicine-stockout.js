import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { scopeKey, sourceState, validateRecord, validLink } from '../../../src/features/hospitalMedicineStockout/model.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const idPattern = /^[a-f0-9]{64}$/;
const reasons = ['broken-link', 'changed-source', 'conflicting-record', 'duplicate'];
const keys = ['scope', 'kind', 'reference', 'sourceTitle', 'url', 'published', 'effective',
  'expires', 'observed', 'status', 'quantity', 'related', 'batch', 'outcome'];
const inputOf = row => ({
  ...Object.fromEntries(keys.map(key => [key, row[key]])),
  // Firestore may return map fields in a different order. Compare canonical maps on retry.
  scope: Object.fromEntries(['authority', 'state', 'district', 'municipality', 'facility', 'medicine']
    .map(key => [key, row.scope[key]])),
});
const publicRow = row => row && { ...inputOf(row), id: row.id, version: row.version,
  checked: row.checked, checkedAt: row.checkedAt };
const allowedActor = (actor, state) => actor?.ok && actor.role === 'admin' && actor.actorId &&
  ['*', state.toLowerCase()].includes(String(actor.jurisdiction || '').toLowerCase());
export const seriesId = row => digest([scopeKey(row.scope), row.kind, row.reference.toLowerCase()].join('|'));

export function createHospitalMedicineHandler({
  getDb = getFirestoreAdmin, verify = defaultVerifyApprovalActor, now = () => new Date(),
  rate = createRateLimiter({ limit: 60, windowMs: 60000 }),
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (status, error) => res.status(status).json({ error });
    const limit = rate.take(clientKey(req.headers) || 'unknown');
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      return fail(429, 'Please wait before retrying.');
    }
    if (!['GET', 'POST'].includes(req.method)) return fail(405, 'Method not allowed.');
    try {
      let query = { ...Object.fromEntries(new URL(req.url || '/', 'https://local.invalid').searchParams), ...req.query };
      let body = req.body;
      if (req.method === 'POST' && typeof body === 'string') {
        if (body.length > 8192) return fail(413, 'Request too large.');
        try { body = JSON.parse(body); } catch { return fail(400, 'Invalid JSON.'); }
      }
      if (req.method === 'POST' && (!body || typeof body !== 'object' || Array.isArray(body) ||
        JSON.stringify(body).length > 8192)) return fail(400, 'Invalid request.');
      const searching = req.method === 'POST' && body.action === 'search';
      if (searching) {
        const fields = ['state', 'district', 'municipality', 'medicine', 'kind', 'status', 'sort', 'q', 'cursor'];
        if (Object.keys(body).some(k => !['action', 'filters'].includes(k)) ||
          !body.filters || typeof body.filters !== 'object' || Array.isArray(body.filters) ||
          Object.entries(body.filters).some(([k, v]) => !fields.includes(k) || typeof v !== 'string' || v.length > 100)) {
          return fail(400, 'Invalid search.');
        }
        query = body.filters;
      }
      let actor = null;
      if ((req.method === 'GET' && query.queue === '1') ||
          (req.method === 'POST' && !['flag', 'search'].includes(body.action))) {
        actor = await verify(req);
        if (!actor?.ok) return fail(actor?.status || 401, 'Sign in again.');
        if (actor.role !== 'admin' || !actor.actorId) return fail(403, 'Administrator access required.');
      }
      const db = await getDb();
      if (!db) return fail(503, 'Register unavailable. Try again later.');
      const heads = db.collection('hospitalMedicineHeads');
      const flags = db.collection('hospitalMedicineFlags');
      if (req.method === 'GET' && query.queue === '1') {
        if (!allowedActor(actor, 'Rajasthan')) return fail(403, 'Outside your jurisdiction.');
        const snap = await flags.where('status', '==', 'pending').limit(50).get();
        return res.status(200).json({ flags: snap.docs.map(d => ({ id: d.id, ...d.data() })) });
      }
      if (req.method === 'GET' && query.id) {
        if (!idPattern.test(query.id)) return fail(400, 'Invalid record ID.');
        const head = await heads.doc(query.id).get();
        if (!head.exists) return fail(404, 'Record unavailable.');
        const versions = await head.ref.collection('versions').orderBy('version').get();
        return res.status(200).json({ record: publicRow(head.data()),
          history: versions.docs.map(d => publicRow(d.data())) });
      }
      if (req.method === 'GET' || searching) {
        if (query.cursor && !idPattern.test(query.cursor)) return fail(400, 'Invalid page cursor.');
        if (query.state && query.state !== 'Rajasthan') return res.status(200).json({ records: [], next: null });
        const direction = query.sort === 'oldest' ? 'asc' : 'desc';
        let cursor = null;
        if (query.cursor) {
          cursor = await heads.doc(query.cursor).get();
          if (!cursor.exists) return fail(400, 'Page changed. Refresh the register.');
        }
        const records = [];
        let next = null;
        for (let batch = 0; batch < 5; batch++) {
          let search = heads.orderBy('published', direction).orderBy('__name__', direction).limit(100);
          if (cursor) search = search.startAfter(cursor);
          const snap = await search.get();
          if (!snap.docs.length) { next = null; break; }
          for (const doc of snap.docs) {
            const row = doc.data();
            const q = String(query.q || '').trim().toLowerCase().slice(0, 100);
            const text = [row.scope.state, row.scope.district, row.scope.municipality,
              row.scope.facility, row.scope.medicine, row.reference, row.sourceTitle, row.kind].join(' ').toLowerCase();
            const match = (!query.district || row.scope.district.toLowerCase() === String(query.district).toLowerCase()) &&
              (!query.municipality || row.scope.municipality.toLowerCase() === String(query.municipality).toLowerCase()) &&
              (!query.medicine || row.scope.medicine === query.medicine) &&
              (!query.kind || row.kind === query.kind) &&
              (!query.status || sourceState(row) === query.status) && text.includes(q);
            if (match && records.length === 25) return res.status(200).json({ records, next });
            if (match) records.push(publicRow(row));
            next = doc.id;
          }
          cursor = snap.docs.at(-1);
          if (snap.docs.length < 100) { next = null; break; }
        }
        return res.status(200).json({ records, next });
      }
      const stamp = now().toISOString();
      const day = stamp.slice(0, 10);
      if (body.action === 'flag') {
        if (!idPattern.test(body.id || '') || !reasons.includes(body.reason) ||
          !Number.isSafeInteger(body.version) || body.version < 1 ||
          Object.keys(body).some(k => !['action', 'id', 'version', 'reason'].includes(k))) return fail(400, 'Invalid source flag.');
        const result = await db.runTransaction(async tx => {
          const head = await tx.get(heads.doc(body.id));
          if (!head.exists) return 'missing';
          if (head.data().version !== body.version) return 'changed';
          const flagId = digest(body.id + '|' + body.version + '|' + body.reason);
          const ref = flags.doc(flagId);
          const existing = await tx.get(ref);
          if (existing.exists) return 'duplicate';
          tx.create(ref, { recordId: body.id, version: body.version, reason: body.reason, status: 'pending', createdAt: stamp });
          return 'recorded';
        });
        return result === 'missing' ? fail(404, 'Record unavailable.') : result === 'changed'
          ? fail(409, 'Record changed. Refresh before reporting.') : res.status(200).json({ status: result });
      }
      if (body.action === 'review') {
        if (!idPattern.test(body.id || '') || !['dismissed', 'needs-correction'].includes(body.decision) ||
          Object.keys(body).some(k => !['action', 'id', 'decision'].includes(k))) return fail(400, 'Invalid review.');
        if (!allowedActor(actor, 'Rajasthan')) return fail(403, 'Outside your jurisdiction.');
        const result = await db.runTransaction(async tx => {
          const ref = flags.doc(body.id);
          const snap = await tx.get(ref);
          if (!snap.exists) return 'missing';
          const flag = snap.data();
          if (flag.status !== 'pending') return flag.status === body.decision ? 'recorded' : 'conflict';
          tx.update(ref, { status: body.decision, reviewedAt: stamp, reviewer: digest(actor.actorId) });
          tx.create(ref.collection('events').doc('review'), { status: body.decision, at: stamp, actor: digest(actor.actorId) });
          return 'recorded';
        });
        return result === 'missing' ? fail(404, 'Flag unavailable.') : result === 'conflict'
          ? fail(409, 'Flag already reviewed.') : res.status(200).json({ status: result });
      }
      if (body.action !== 'publish' || body.attested !== true ||
        Object.keys(body).some(k => !['action', 'record', 'expectedVersion', 'expectedId', 'attested'].includes(k)) ||
        !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 0 ||
        !validateRecord(body.record, day)) return fail(400, 'Invalid record or missing source review.');
      if (!allowedActor(actor, body.record.scope.state)) return fail(403, 'Outside your jurisdiction.');
      const id = seriesId(body.record);
      if ((body.expectedVersion === 0 && body.expectedId !== null) ||
        (body.expectedVersion > 0 && body.expectedId !== id)) return fail(409, 'Series identity changed. Start a new record.');
      const result = await db.runTransaction(async tx => {
        const ref = heads.doc(id);
        const snap = await tx.get(ref);
        const current = snap.exists ? snap.data() : null;
        if (body.record.related) {
          const linked = await tx.get(heads.doc(body.record.related));
          if (body.record.related === id || !linked.exists || !validLink(body.record, linked.data())) {
            return { error: 'Invalid or cross-jurisdiction relationship.' };
          }
        }
        const identical = current && JSON.stringify(inputOf(current)) === JSON.stringify(inputOf(body.record)) &&
          current.checked === day;
        if (identical && [current.version, current.version - 1].includes(body.expectedVersion)) return { row: current };
        if ((current?.version || 0) !== body.expectedVersion) return { error: 'Record changed. Refresh before publishing.' };
        const row = { ...inputOf(body.record), id, version: body.expectedVersion + 1, checked: day, checkedAt: stamp };
        tx.set(ref, row);
        tx.create(ref.collection('versions').doc(String(row.version)), { ...row,
          audit: { actor: digest(actor.actorId), at: stamp, previousVersion: body.expectedVersion } });
        return { row };
      });
      if (result.error) return fail(409, result.error);
      return res.status(200).json({ record: publicRow(result.row) });
    } catch {
      return fail(503, 'Register unavailable. Please retry.');
    }
  };
}

export default createHospitalMedicineHandler();

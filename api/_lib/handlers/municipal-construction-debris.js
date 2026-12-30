import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { directory, validObservation, validRecord } from '../../../src/features/municipalConstructionDebrisTracker/engine.js';
import { istDay } from '../../../src/services/issue2356ScholarshipAlertService.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;
export async function verifyDebrisReviewer(req) {
  const token = /^Bearer (\S+)$/.exec(req.headers?.authorization || '')?.[1];
  if (!token) return { ok: false, status: 401 };
  const secretKey = globalThis.process?.env?.CLERK_SECRET_KEY;
  if (!secretKey) return { ok: false, status: 503 };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub || !claims.sid) return { ok: false, status: 401 };
    const clerk = createClerkClient({ secretKey });
    const session = await clerk.sessions.getSession(claims.sid);
    if (session.status !== 'active' || session.userId !== claims.sub) return { ok: false, status: 401 };
    const user = await clerk.users.getUser(claims.sub);
    const scope = user.publicMetadata?.jurisdiction;
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata), jurisdiction: typeof scope === 'string' ? scope.trim() : '' };
  } catch { return { ok: false, status: 401 }; }
}
const authorized = (actor, row) => actor?.ok && actor.role === 'admin' && !!actor.actorId && !!row &&
  ['*', row.state.toLowerCase(), row.district?.toLowerCase(), row.municipality?.toLowerCase()]
    .filter(Boolean).includes(String(actor.jurisdiction || '').toLowerCase());

export function createDebrisHandler({ getDb = getFirestoreAdmin, verify = verifyDebrisReviewer,
  now = () => new Date(), ...options } = {}) {
  const rate = createRateLimiter({ limit: 12, windowMs: 60000 });
  const readLimit = createRateLimiter({ limit: 60, windowMs: 60000 });
  const policy = { collection: 'municipalConstructionDebrisSourceReviews', reviewAppeals: true, validCommand, validReview,
    canPublish: (r, review) => validRecord(r) && ['published', 'historical'].includes(r.status) && review.checked >= r.source.checked };
  const base = createChecklistHandler({ records: directory.records, policy, getDb, verify, now, rate, readLimit, ...options });
  return async (req, res) => {
    const query = new URL(req.url || '/', 'https://localhost').searchParams;
    const queue = req.method === 'GET' && query.get('queue') === '1';
    const history = req.method === 'GET' && query.get('history');
    let body = req.body;
    if (req.method === 'POST' && typeof body === 'string' && body.length <= 1024) {
      try { body = JSON.parse(body); } catch { /* Shared handler rejects malformed JSON. */ }
    }
    const observation = req.method === 'POST' && ['observation', 'review-observation'].includes(body?.action);
    if (!queue && !history && !observation) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const limit = (observation ? rate : readLimit).take(clientKey(req.headers || {}) || 'unknown');
    if (!limit.allowed) { res.setHeader('Retry-After', String(limit.retryAfterSeconds)); return fail(429, 'Please wait before retrying.'); }
    try {
      if (observation && body.action === 'observation') {
        if (!validObservation(body, istDay(now()))) return fail(400, 'Invalid broad observation.');
        const row = directory.records.find(r => r.id === body.recordId);
        const db = await getDb();
        if (!db) return fail(503, 'Review service unavailable.');
        const id = hash(JSON.stringify([row.state, row.district, row.municipality, body.category, body.date]));
        const ref = db.collection('municipalConstructionDebrisObservations').doc(id);
        const duplicate = await db.runTransaction(async tx => {
          if ((await tx.get(ref)).exists) return true;
          const at = now().toISOString();
          tx.create(ref, { id, recordId: row.id, state: row.state, district: row.district, municipality: row.municipality,
            category: body.category, date: body.date, status: 'pending', provenance: 'community-observation', submittedAt: at });
          tx.create(ref.collection('events').doc('submitted'), { action: 'submitted', at });
          return false;
        });
        return res.status(duplicate ? 200 : 202).json({ duplicate, status: 'site-review' });
      }
      const actor = await verify(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Reviewer sign-in required.');
      if (actor.role !== 'admin' || !actor.actorId || !actor.jurisdiction) return fail(403, 'Scoped administrator required.');
      if (history) {
        const row = directory.records.find(r => r.id === history);
        if (!authorized(actor, row)) return fail(403, 'Outside reviewer jurisdiction.');
        const db = await getDb();
        if (!db) return fail(503, 'Review service unavailable.');
        const snap = await db.collection(policy.collection).doc(row.id).collection('events').orderBy('revision', 'desc').limit(50).get();
        return res.status(200).json({ events: snap.docs.map(doc => {
          const { revision, action, reason, at, from, to } = doc.data();
          return { revision, action, reason, at, from, to };
        }) });
      }
      const scopedRows = directory.records.filter(r => r.municipality && authorized(actor, r));
      if (!scopedRows.length) return fail(403, 'Outside reviewer jurisdiction.');
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const collection = db.collection('municipalConstructionDebrisObservations');
      if (queue) {
        const ids = new Set(scopedRows.map(r => r.id));
        // Limit each query to an authorized record so a narrow reviewer cannot read other areas.
        const snapshots = await Promise.all([...ids].map(id => collection.where('recordId', '==', id).limit(100).get()));
        const reports = snapshots.flatMap(s => s.docs.map(d => d.data())).filter(r => ids.has(r.recordId) && r.status === 'pending')
          .map(({ id, recordId, category, date, status, submittedAt }) => ({ id, recordId, category, date, status, submittedAt }));
        return res.status(200).json({ reports, limited: snapshots.some(s => s.docs.length === 100) });
      }
      if (!exact(body, 'action,decision,id') || !/^[a-f0-9]{64}$/.test(body.id || '') ||
          !['reviewed', 'rejected'].includes(body.decision)) return fail(400, 'Invalid decision.');
      const result = await db.runTransaction(async tx => {
        const ref = collection.doc(body.id), snap = await tx.get(ref);
        if (!snap.exists) return 'missing';
        const row = snap.data();
        if (!scopedRows.some(r => r.id === row.recordId)) return 'forbidden';
        if (row.status !== 'pending') return row.status === body.decision ? 'ok' : 'conflict';
        const at = now().toISOString();
        tx.update(ref, { status: body.decision, reviewedAt: at });
        tx.create(ref.collection('events').doc('decision'), { action: body.decision, at, reviewer: hash(actor.actorId).slice(0, 20) });
        return 'ok';
      });
      if (result === 'forbidden') return fail(403, 'Outside reviewer jurisdiction.');
      if (result !== 'ok') return fail(409, 'Observation missing or already reviewed.');
      return res.status(200).json({ status: body.decision });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
export default createDebrisHandler();

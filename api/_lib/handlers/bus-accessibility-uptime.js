import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { istDay, parseDay } from '../../../src/services/issue2356ScholarshipAlertService.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { equipment, operators, outcomes } from '../../../src/features/busAccessibilityUptime/catalog.js';
import { directory, validRecord, validReport } from '../../../src/features/busAccessibilityUptime/model.js';

const digest = s => createHash('sha256').update(s).digest('hex');
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;
export async function verifyBusReviewer(req) {
  const token = /^Bearer (\S+)$/.exec(req.headers?.authorization || '')?.[1];
  const secretKey = globalThis.process?.env?.CLERK_SECRET_KEY;
  if (!token) return { ok: false, status: 401 };
  if (!secretKey) return { ok: false, status: 503 };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub || !claims.sid) return { ok: false, status: 401 };
    const clerk = createClerkClient({ secretKey });
    const session = await clerk.sessions.getSession(claims.sid);
    if (session.status !== 'active' || session.userId !== claims.sub) return { ok: false, status: 401 };
    const user = await clerk.users.getUser(claims.sub);
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata),
      jurisdiction: typeof user.publicMetadata?.jurisdiction === 'string' ? user.publicMetadata.jurisdiction.trim() : '' };
  } catch { return { ok: false, status: 401 }; }
}
const policy = { collection: 'busAccessibilitySourceReviews', reviewAppeals: true, validCommand, validReview,
  canPublish: (r, review) => validRecord(r) && review.checked >= r.source.checked };
const allowed = (actor, operator) => actor?.ok && actor.role === 'admin' && !!actor.actorId &&
  typeof actor.jurisdiction === 'string' && Object.hasOwn(operators, operator) &&
  ['*', operators[operator].state.toLowerCase()].includes(actor.jurisdiction.toLowerCase());

// Counts represent reviewed, deduplicated category/day/outcome buckets, never fleet uptime.
export function aggregateReports(reports, operator, day) {
  const end = Date.parse(day);
  const buckets = new Map();
  for (const r of reports) {
    if (!r || typeof r.category !== 'string' || typeof r.outcome !== 'string') continue;
    const age = (end - Date.parse(r.date)) / 86400000;
    if (r.operator !== operator || r.status !== 'reviewed' || !parseDay(r.date) || !Object.hasOwn(equipment, r.category) ||
        !Object.hasOwn(outcomes, r.outcome) || !Number.isFinite(age) || age < 0 || age > 90) continue;
    const key = r.category + ':' + r.outcome;
    if (!buckets.has(key)) buckets.set(key, new Set());
    buckets.get(key).add(r.date);
  }
  return [...buckets.entries()].filter(([, days]) => days.size >= 3).map(([key, days]) => {
    const [category, outcome] = key.split(':');
    return { category, outcome, days: days.size };
  }).sort((a, b) => a.category.localeCompare(b.category) || a.outcome.localeCompare(b.outcome));
}
export function createBusAccessibilityHandler({ getDb = getFirestoreAdmin, verify = verifyBusReviewer,
  now = () => new Date() } = {}) {
  const writeLimit = createRateLimiter({ limit: 12, windowMs: 60000 });
  const readLimit = createRateLimiter({ limit: 60, windowMs: 60000 });
  const base = createChecklistHandler({ records: directory.records, policy, getDb, verify, now, rate: writeLimit, readLimit });
  return async (req, res) => {
    const query = new URL(req.url || '/', 'https://localhost').searchParams;
    const view = req.method === 'GET' ? query.get('view') : '';
    let body = req.body;
    if (req.method === 'POST' && typeof body === 'string' && body.length <= 1024) {
      try { body = JSON.parse(body); } catch { /* Shared handler rejects malformed JSON. */ }
    }
    const specialWrite = req.method === 'POST' && ['report', 'decide'].includes(body?.action);
    if (!view && !specialWrite) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const limit = (specialWrite ? writeLimit : readLimit).take(clientKey(req.headers) || 'unknown');
    if (!limit.allowed) { res.setHeader('Retry-After', String(limit.retryAfterSeconds)); return fail(429, 'Retry later.'); }
    try {
      const day = istDay(now());
      if (specialWrite && body.action === 'report') {
        if (!validReport(body, day)) return fail(400, 'Invalid broad observation.');
        const db = await getDb();
        if (!db) return fail(503, 'Review service unavailable.');
        const { operator, category, outcome, date } = body;
        const id = digest(JSON.stringify([operator, category, outcome, date]));
        const ref = db.collection('busAccessibilityObservations').doc(id);
        const duplicate = await db.runTransaction(async tx => {
          if ((await tx.get(ref)).exists) return true;
          const at = now().toISOString();
          tx.create(ref, { id, operator, category, outcome, date, status: 'pending',
            provenance: 'community-observation', submittedAt: at });
          tx.create(ref.collection('events').doc('submitted'), { action: 'submitted', at });
          return false;
        });
        return res.status(duplicate ? 200 : 202).json({ duplicate, status: 'site-review' });
      }
      if (view === 'aggregate') {
        const operator = query.get('operator');
        if (!operator || !Object.hasOwn(operators, operator)) return fail(400, 'Unknown operator.');
        const db = await getDb();
        if (!db) return fail(503, 'Review service unavailable.');
        const cutoff = new Date(Date.parse(day) - 90 * 86400000).toISOString().slice(0, 10);
        const snap = await db.collection('busAccessibilityObservations').where('date', '>=', cutoff).limit(501).get();
        if (snap.docs.length > 500) return res.status(200).json({ limited: true, groups: [] });
        return res.status(200).json({ limited: false, groups: aggregateReports(snap.docs.map(d => d.data()), operator, day) });
      }
      const actor = await verify(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Reviewer sign-in required.');
      const scope = Object.keys(operators).filter(op => allowed(actor, op));
      if (!scope.length) return fail(403, 'Scoped administrator required.');
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const collection = db.collection('busAccessibilityObservations');
      if (view === 'queue') {
        const snap = await collection.where('status', '==', 'pending').limit(501).get();
        const reports = snap.docs.slice(0, 500).map(d => d.data())
          .filter(r => scope.includes(r.operator) && r.status === 'pending')
          .map(({ id, operator, category, outcome, date }) => ({ id, operator, category, outcome, date }));
        return res.status(200).json({ reports, limited: snap.docs.length > 500 });
      }
      if (view === 'history') {
        const id = query.get('id');
        if (!/^[a-f0-9]{64}$/.test(id || '')) return fail(400, 'Invalid reference.');
        const ref = collection.doc(id);
        const snap = await db.runTransaction(tx => tx.get(ref));
        if (!snap.exists || !allowed(actor, snap.data().operator)) return fail(403, 'Outside review scope.');
        const events = await ref.collection('events').limit(10).get();
        return res.status(200).json({ events: events.docs.map(d => {
          const { action, at } = d.data(); return { action, at };
        }) });
      }
      if (!specialWrite || !exact(body, 'action,decision,id') || typeof body.id !== 'string' || !/^[a-f0-9]{64}$/.test(body.id) ||
          !['reviewed', 'rejected'].includes(body.decision)) return fail(400, 'Invalid review decision.');
      const result = await db.runTransaction(async tx => {
        const ref = collection.doc(body.id), snap = await tx.get(ref);
        if (!snap.exists || !allowed(actor, snap.data().operator)) return 'forbidden';
        const record = snap.data();
        if (record.status !== 'pending') return record.status === body.decision ? 'ok' : 'conflict';
        const at = now().toISOString();
        tx.update(ref, { status: body.decision, reviewedAt: at });
        tx.create(ref.collection('events').doc('decision'), { action: body.decision, at, reviewer: digest(actor.actorId).slice(0, 20) });
        return 'ok';
      });
      if (result === 'forbidden') return fail(403, 'Outside review scope.');
      if (result !== 'ok') return fail(409, 'Already reviewed.');
      return res.status(200).json({ status: body.decision });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
export default createBusAccessibilityHandler();

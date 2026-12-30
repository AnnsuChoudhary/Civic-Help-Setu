import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { istDay } from '../../../src/services/issue2356ScholarshipAlertService.js';
import { REPORT_DECISIONS, validReport } from '../../../src/features/ruralWaterFunctionality/workflow.js';
import { STATES } from '../../../src/features/ruralWaterFunctionality/catalog.js';

const digest = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function verifyWaterReviewer(req) {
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
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata),
      jurisdiction: typeof user.publicMetadata?.jurisdiction === 'string' ? user.publicMetadata.jurisdiction.trim() : '' };
  } catch { return { ok: false, status: 401 }; }
}
const authorized = (actor, state) => actor?.ok && actor.role === 'admin' && !!actor.actorId &&
  ['*', state.toLowerCase()].includes(String(actor.jurisdiction || '').toLowerCase());

export function createWaterObservationHandler({ connect = getFirestoreAdmin, identify = verifyWaterReviewer,
  limit = createRateLimiter({ limit: 12, windowMs: 60000 }), now = () => new Date() } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const rate = limit.take(clientKey(req.headers || {}) || 'unknown');
    if (!rate.allowed) { res.setHeader('Retry-After', String(rate.retryAfterSeconds)); return fail(429, 'Please wait before retrying.'); }
    if (!['GET', 'POST', 'PATCH'].includes(req.method)) return fail(405, 'Method unavailable.');
    let body = req.body;
    if (typeof body === 'string') {
      if (body.length > 1000) return fail(413, 'Request too large.');
      try { body = JSON.parse(body); } catch { return fail(400, 'Invalid JSON.'); }
    }
    const today = istDay(now());
    if (req.method === 'POST' && !validReport(body, today)) return fail(400, 'Invalid report. Use only the provided categories.');
    if (req.method === 'PATCH' && (!body || Object.keys(body).sort().join() !== 'decision,id' ||
      !/^[a-f0-9]{64}$/.test(body.id || '') || !REPORT_DECISIONS.includes(body.decision))) return fail(400, 'Invalid decision.');
    try {
      let actor;
      if (req.method !== 'POST') {
        actor = await identify(req);
        if (!actor?.ok) return fail(actor?.status || 401, 'Reviewer sign-in required.');
        if (actor.role !== 'admin' || !actor.actorId || !actor.jurisdiction) return fail(403, 'Scoped administrator required.');
      }
      const db = await connect();
      if (!db) return fail(503, 'Review service unavailable.');
      const collection = db.collection('ruralWaterFunctionalityObservations');
      if (req.method === 'POST') {
        const { consent: _consent, ...report } = body;
        void _consent;
        const id = digest([report.state, report.district, report.recordId, report.issue, report.observedOn]);
        const ref = collection.doc(id), at = now().toISOString();
        const result = await db.runTransaction(async tx => {
          const existing = await tx.get(ref);
          if (existing.exists) return { duplicate: true, status: existing.data().status };
          tx.create(ref, { ...report, id, status: 'pending', provenance: 'community-observation', submittedAt: at,
            audit: [{ action: 'submitted', status: 'pending', at }] });
          return { duplicate: false, status: 'pending' };
        });
        return res.status(202).json({ ...result, id, message: 'Site review only. No government complaint was filed.' });
      }
      if (req.method === 'PATCH') {
        const result = await db.runTransaction(async tx => {
          const ref = collection.doc(body.id), snap = await tx.get(ref);
          if (!snap.exists) return 'missing';
          const row = snap.data();
          if (!authorized(actor, row.state)) return 'forbidden';
          if (row.status !== 'pending') return 'conflict';
          const at = now().toISOString();
          tx.update(ref, { status: body.decision, reviewedAt: at, audit: [...row.audit,
            { action: 'reviewed', from: row.status, status: body.decision, at, reviewer: digest(actor.actorId).slice(0, 20) }] });
          return 'ok';
        });
        if (result === 'forbidden') return fail(403, 'Outside reviewer jurisdiction.');
        if (result !== 'ok') return fail(409, 'Report missing or already reviewed.');
        return res.status(200).json({ id: body.id, status: body.decision });
      }
      const scope = actor.jurisdiction.trim();
      const state = STATES.find(s => s.toLowerCase() === scope.toLowerCase());
      if (scope !== '*' && (!state || !authorized(actor, state))) return fail(403, 'Outside reviewer jurisdiction.');
      const pending = collection.where('status', '==', 'pending');
      const query = scope === '*' ? pending : pending.where('state', '==', state);
      const snapshot = await query.limit(100).get();
      const reports = snapshot.docs.map(doc => doc.data()).filter(r => r.status === 'pending' && authorized(actor, r.state))
        .map(({ id, state, district, recordId, issue, observedOn, status, submittedAt }) => ({ id, state, district, recordId, issue, observedOn, status, submittedAt }));
      return res.status(200).json({ reports, limited: snapshot.docs.length === 100 });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
export default createWaterObservationHandler();

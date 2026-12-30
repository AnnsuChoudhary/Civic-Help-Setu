import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { directory, validRecord } from '../../../src/features/shelterAdmissionContinuity/model.js';

export async function verifyShelterReviewer(req) {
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
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata),
      jurisdiction: typeof scope === 'string' ? scope.trim() : '' };
  } catch { return { ok: false, status: 401 }; }
}
const policy = { collection: 'shelterAdmissionSourceReviews', reviewAppeals: true, validCommand, validReview,
  canPublish: (row, review) => validRecord(row) && review.checked >= row.source.checked };

export function createShelterAdmissionHandler({ getDb = getFirestoreAdmin, verify = verifyShelterReviewer,
  now = () => new Date() } = {}) {
  const readLimit = createRateLimiter({ limit: 60, windowMs: 60000 });
  const base = createChecklistHandler({ records: directory.records, policy, getDb, verify, now, readLimit,
    rate: createRateLimiter({ limit: 12, windowMs: 60000 }) });
  return async (req, res) => {
    const history = req.method === 'GET' && new URL(req.url || '/', 'https://localhost').searchParams.get('history');
    if (!history) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const limit = readLimit.take(clientKey(req.headers) || 'unknown');
    if (!limit.allowed) { res.setHeader('Retry-After', String(limit.retryAfterSeconds)); return fail(429, 'Retry later.'); }
    try {
      const actor = await verify(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Sign in again.');
      const row = directory.records.find(r => r.id === history);
      const scope = String(actor.jurisdiction || '').toLowerCase();
      if (!row || actor.role !== 'admin' || !actor.actorId ||
          !['*', row.state.toLowerCase(), row.jurisdiction.toLowerCase()].includes(scope)) {
        return fail(403, 'Outside reviewer jurisdiction.');
      }
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const snap = await db.collection(policy.collection).doc(row.id).collection('events')
        .orderBy('revision', 'desc').limit(50).get();
      return res.status(200).json({ events: snap.docs.map(doc => {
        const { revision, action, reason, at, from, to } = doc.data();
        return { revision, action, reason, at, from, to };
      }) });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
export default createShelterAdmissionHandler();

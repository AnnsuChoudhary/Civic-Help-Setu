import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { directory, validRecord } from '../../../src/features/womenEnterpriseGrantDisclosure/engine.js';
import { createProposalHandler } from './women-enterprise-grant-proposals.js';

export async function verifyGrantReviewer(req) {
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
    const jurisdiction = user.publicMetadata?.jurisdiction;
    return { ok: true, actorId: claims.sub, role: resolveRole(user.publicMetadata),
      jurisdiction: typeof jurisdiction === 'string' ? jurisdiction.trim() : '' };
  } catch { return { ok: false, status: 401 }; }
}

export function createGrantDisclosureHandler({ getDb = getFirestoreAdmin, verify = verifyGrantReviewer,
  readLimit = createRateLimiter({ limit: 60, windowMs: 60000 }),
  rate = createRateLimiter({ limit: 12, windowMs: 60000 }), ...options } = {}) {
  const policy = { collection: 'womenEnterpriseGrantSourceReviews', reviewAppeals: true, validCommand, validReview,
    canPublish: (record, review) => validRecord(record) && ['published', 'historical'].includes(record.status) &&
      review.checked >= record.source.checked };
  const base = createChecklistHandler({ records: directory.records, policy, getDb, verify, readLimit, rate, ...options });
  const proposals = createProposalHandler({ getDb, verify });
  return async (req, res) => {
    const query = new URL(req.url || '/', 'https://localhost').searchParams;
    const history = query.get('history');
    if (req.method === 'GET' && query.get('queue') === '1') return proposals(req, res, null, true);
    let body = req.body;
    if (req.method === 'POST' && typeof body === 'string' && body.length <= 1024) {
      try { body = JSON.parse(body); } catch { /* The shared handler rejects malformed JSON. */ }
    }
    if (req.method === 'POST' && ['propose', 'review-proposal'].includes(body?.action)) return proposals(req, res, body);
    if (req.method !== 'GET' || !history) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    try {
      const limit = readLimit.take(clientKey(req.headers || {}) || 'unknown');
      if (!limit.allowed) return fail(429, 'Please wait before retrying.');
      const row = directory.records.find(r => r.id === history);
      if (!row) return fail(400, 'Unknown source.');
      const actor = await verify(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Sign in required.');
      if (actor.role !== 'admin' || !actor.actorId ||
          !['*', row.state.toLowerCase(), row.jurisdiction.toLowerCase()].includes(String(actor.jurisdiction || '').toLowerCase())) {
        return fail(403, 'Outside reviewer jurisdiction.');
      }
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const snapshot = await db.collection(policy.collection).doc(row.id).collection('events')
        .orderBy('revision', 'desc').limit(50).get();
      return res.status(200).json({ events: snapshot.docs.map(doc => {
        const { revision, action, reason, at, from, to } = doc.data();
        return { revision, action, reason, at, from, to };
      }) });
    } catch { return fail(503, 'Review history unavailable.'); }
  };
}
export default createGrantDisclosureHandler();

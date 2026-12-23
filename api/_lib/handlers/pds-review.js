/* global process */
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { reportKey } from '../../../src/components/pds/monitor/model.js';

const limiter = createRateLimiter({ limit: 15, windowMs: 60000 });

async function admin(req) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!secretKey || !token) return null;
  const { verifyToken, createClerkClient } = await import('@clerk/backend');
  const { sub, sid } = await verifyToken(token, { secretKey });
  if (!sub || !sid) return null;
  const clerk = createClerkClient({ secretKey });
  const session = await clerk.sessions.getSession(sid);
  if (session.status !== 'active' || session.userId !== sub) return null;
  const user = await clerk.users.getUser(sub);
  return resolveRole(user.publicMetadata) === 'admin' ? user.id : null;
}

export function createPdsReview(connect = getFirestoreAdmin, authorize = admin) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!limiter.take(clientKey(req.headers)).allowed) return res.status(429).end();
    const { method, body } = req;
    if (!['GET', 'POST', 'PATCH'].includes(method)) return res.status(405).end();
    let reviewer;
    if (method !== 'POST') {
      try { reviewer = await authorize(req); } catch { return res.status(401).end(); }
      if (!reviewer) return res.status(403).end();
    }
    const key = method === 'POST' ? reportKey(body) : body?.id;
    if (method === 'POST' && !key) return res.status(400).end();
    if (method === 'PATCH' && (typeof key !== 'string' || !/^[a-z0-9_-]{1,120}$/.test(key) ||
      !['confirmed', 'rejected', 'unresolved'].includes(body.decision))) return res.status(400).end();
    try {
      const db = await connect();
      const reports = db.collection('pdsMonitorReviews');
      if (method === 'GET') {
        const snapshot = await reports.where('status', '==', 'pending').limit(40).get();
        return res.status(200).json({ items: snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) });
      }
      const ref = reports.doc(key);
      const changed = await db.runTransaction(async tx => {
        const current = (await tx.get(ref)).data();
        if (method === 'POST') {
          if (current) return false;
          const { shopId, month, category, reason } = body;
          tx.create(ref, { shopId, month, category, reason, status: 'pending', created: new Date() });
        } else {
          if (current?.status !== 'pending') return false;
          tx.update(ref, { status: body.decision, reviewer, reviewed: new Date() });
        }
        return true;
      });
      return res.status(changed ? 204 : 409).end();
    } catch {
      return res.status(503).end();
    }
  };
}

export default createPdsReview();

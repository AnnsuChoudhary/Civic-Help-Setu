/* global process */
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { records, reviewId } from '../../../src/components/treeRecords/catalog.js';

const limiter = createRateLimiter({ limit: 15, windowMs: 60000 });

async function reviewer(req) {
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!token || !secretKey) return null;
  const { createClerkClient, verifyToken } = await import('@clerk/backend');
  const { sub, sid } = await verifyToken(token, { secretKey });
  if (!sub || !sid) return null;
  const clerk = createClerkClient({ secretKey });
  const session = await clerk.sessions.getSession(sid);
  if (session.status !== 'active' || session.userId !== sub) return null;
  const user = await clerk.users.getUser(sub);
  return resolveRole(user.publicMetadata) === 'admin' ? user.id : null;
}

export function createTreeReview(connect = getFirestoreAdmin, identify = reviewer) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!limiter.take(clientKey(req.headers)).allowed) return res.status(429).end();
    const { method, body } = req;
    if (!['POST', 'GET', 'PATCH'].includes(method)) return res.status(405).end();
    let actor;
    if (method !== 'POST') {
      try { actor = await identify(req); } catch { return res.status(401).end(); }
      if (!actor) return res.status(403).end();
    }
    const key = method === 'POST' ? reviewId(body) : body?.id;
    if (method === 'POST' && !key) return res.status(400).end();
    if (method === 'PATCH' && (typeof key !== 'string' || !/^[a-z0-9_-]{1,100}$/.test(key) ||
      !['needs-correction', 'unresolved', 'dismissed'].includes(body.decision))) return res.status(400).end();
    try {
      const db = await connect();
      const queue = db.collection('treeRecordReviews');
      if (method === 'GET') {
        const snapshot = await queue.where('status', '==', 'pending').limit(50).get();
        return res.status(200).json({ items: snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) });
      }
      const ref = queue.doc(key);
      const changed = await db.runTransaction(async tx => {
        const prior = (await tx.get(ref)).data();
        if (method === 'POST') {
          if (prior) return false;
          const { project, revision, topic, reason } = body;
          const { url, checked } = records.find(r => r.id === project);
          tx.create(ref, { project, revision, topic, reason, url, checked, status: 'pending', created: new Date() });
        } else {
          if (prior?.status !== 'pending') return false;
          tx.update(ref, { status: body.decision, reviewer: actor, reviewed: new Date() });
        }
        return true;
      });
      return res.status(changed ? 204 : 409).end();
    } catch { return res.status(503).end(); }
  };
}

export default createTreeReview();

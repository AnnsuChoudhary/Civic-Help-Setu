/* global process */
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { GROUNDWATER_RECORDS, reviewKey } from '../../../src/components/groundwater/catalog.js';

const limiter = createRateLimiter({ limit: 15, windowMs: 60000 });

async function moderator(req) {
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

export function createGroundwaterReviewHandler(
  connect = getFirestoreAdmin,
  identify = moderator,
) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!limiter.take(clientKey(req.headers)).allowed) return res.status(429).end();
    const { body, method } = req;
    if (!['GET', 'POST', 'PATCH'].includes(method)) return res.status(405).end();

    let reviewer;
    if (method !== 'POST') {
      try {
        reviewer = await identify(req);
      } catch {
        return res.status(401).end();
      }
      if (!reviewer) return res.status(403).end();
    }

    const id = method === 'POST' ? reviewKey(body) : body?.id;
    if (method === 'POST' && !id) return res.status(400).end();
    if (
      method === 'PATCH' &&
      (typeof id !== 'string' ||
        !/^[a-z0-9_-]{1,120}$/.test(id) ||
        !['needs-correction', 'unresolved', 'dismissed'].includes(body?.decision))
    ) {
      return res.status(400).end();
    }

    try {
      const db = await connect();
      if (!db) return res.status(503).end();
      const queue = db.collection('groundwaterSourceReviews');
      if (method === 'GET') {
        const snapshot = await queue.where('status', '==', 'pending').limit(50).get();
        return res.status(200).json({
          items: snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
        });
      }
      const ref = queue.doc(id);
      const changed = await db.runTransaction(async (tx) => {
        const prior = (await tx.get(ref)).data();
        if (method === 'POST') {
          if (prior) return false;
          const { recordId, revision, category, reason } = body;
          const { portalUrl, noticeUrl, lastVerified } = GROUNDWATER_RECORDS.find(
            (item) => item.id === recordId,
          );
          tx.create(ref, {
            recordId,
            revision,
            category,
            reason,
            portalUrl,
            noticeUrl,
            lastVerified,
            status: 'pending',
            created: new Date(),
          });
        } else {
          if (prior?.status !== 'pending') return false;
          tx.update(ref, { reviewer, reviewed: new Date(), status: body.decision });
        }
        return true;
      });
      return res.status(changed ? 204 : 409).end();
    } catch {
      return res.status(503).end();
    }
  };
}

export default createGroundwaterReviewHandler();

/* global process */
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { actions, ingest, notices } from '../../../src/components/worksNotices/catalog.js';

const limiter = createRateLimiter({ limit: 30, windowMs: 60000 });
const records = ingest(notices);

async function authenticate(req) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!secretKey || !token) return null;
  const { verifyToken, createClerkClient } = await import('@clerk/backend');
  const { sub, sid } = await verifyToken(token, { secretKey });
  if (!sub || !sid) return null;
  const clerk = createClerkClient({ secretKey });
  const session = await clerk.sessions.getSession(sid);
  if (session.status !== 'active' || session.userId !== sub) return null;
  return clerk.users.getUser(sub);
}

export function createWorksHandler(connect = getFirestoreAdmin, identify = authenticate, limit = limiter) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!limit.take(clientKey(req.headers)).allowed) return res.status(429).end();
    const write = req.method === 'POST';
    if (!write && req.method !== 'GET') return res.status(405).end();
    const body = req.body;
    let actor, record;
    if (write) {
      record = records.find(n => n.id === body?.id && n.revision === body.revision);
      if (!record || Object.keys(body).length !== 4 || !Object.hasOwn(actions, body.status) ||
        typeof body.status !== 'string' || !Number.isSafeInteger(body.version)) return res.status(400).end();
      try { actor = await identify(req); } catch { return res.status(401).end(); }
      if (!actor?.id || resolveRole(actor.publicMetadata) !== 'admin') return res.status(403).end();
      const scope = actor.publicMetadata.jurisdiction;
      if (scope && scope !== '*' && scope !== record.owner) return res.status(403).end();
    }
    try {
      const db = await connect();
      const collection = db.collection('worksNoticeReviews');
      const ref = n => collection.doc(n.id + '-' + n.revision);
      const initial = { status: 'pending', version: 0 };
      if (!write) {
        const snapshots = await db.getAll(...records.map(ref));
        return res.status(200).json(snapshots.map((snapshot, i) => {
          const { status, version } = snapshot.data() || initial;
          if (typeof status !== 'string' || !Object.hasOwn(actions, status) || !Number.isSafeInteger(version)) throw Error();
          return { id: records[i].id, revision: records[i].revision, status, version };
        }));
      }
      const result = await db.runTransaction(async tx => {
        const doc = ref(record);
        const current = (await tx.get(doc)).data() || initial;
        if (current.version !== body.version || !actions[current.status]?.includes(body.status) ||
          (body.status === 'approved' && record.conflict)) return false;
        const next = { status: body.status, version: current.version + 1 };
        tx.set(doc, next);
        tx.create(doc.collection('audit').doc(String(next.version)), {
          ...next, prior: current.status, reviewer: actor.id, at: new Date(), source: record
        });
        return true;
      });
      return res.status(result ? 204 : 409).end();
    } catch {
      return res.status(503).end();
    }
  };
}

export default createWorksHandler();

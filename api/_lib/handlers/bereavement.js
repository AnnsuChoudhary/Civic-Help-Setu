import { randomBytes, createHash } from 'node:crypto';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { validPlan } from '../../../src/components/bereavement/tasks.js';

const limiter = createRateLimiter({ limit: 30, windowMs: 60000 });
const token = () => randomBytes(16).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');

export function createHandler(database = getFirestoreAdmin) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const send = (status, body = {}) => res.status(status).json(body);
    if (req.method !== 'POST') return send(405);
    if (!limiter.take(clientKey(req.headers)).allowed) return send(429);
    const { action, plan, code, consent } = req.body || {};
    if (action === 'create') {
      if (consent !== true || !validPlan(plan)) return send(400);
    } else if (!['read', 'revoke'].includes(action) || typeof code !== 'string' ||
      !(action === 'read' ? /^[a-f0-9]{32}$/ : /^[a-f0-9]{32}\.[a-f0-9]{32}$/).test(code)) {
      return send(400);
    }
    try {
      const db = await database();
      if (!db) return send(503);
      const collection = db.collection('bereavementShares');
      if (action === 'create') {
        const read = token();
        const revoke = read + '.' + token();
        const expiresAt = new Date(Date.now() + 86400000);
        await collection.doc(digest(read)).create({ plan, expiresAt, owner: digest(revoke) });
        return send(201, { read, revoke, expiresAt });
      }
      const ref = collection.doc(digest(code.split('.')[0]));
      const entry = (await ref.get()).data();
      if (!entry || entry.expiresAt.toMillis() <= Date.now()) return send(404);
      if (action === 'revoke') {
        if (entry.owner !== digest(code)) return send(404);
        await ref.delete();
        return send(200, { revoked: true });
      }
      if (!validPlan(entry.plan)) return send(404);
      return send(200, { plan: entry.plan });
    } catch {
      return send(503);
    }
  };
}

export default createHandler();

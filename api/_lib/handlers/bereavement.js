import { randomBytes, createHash } from 'node:crypto';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { validPlan } from '../../../src/components/bereavement/plan.js';

const limiter = createRateLimiter({ limit: 60, windowMs: 60000 });
const token = () => randomBytes(24).toString('hex');
const hash = value => createHash('sha256').update(value).digest('hex');

export function createHandler(database = getFirestoreAdmin, rate = limiter, now = Date.now) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = status => res.status(status).json({ ok: false });
    if (req.method !== 'POST') return fail(405);
    if (!rate.take(clientKey(req.headers) || 'unknown').allowed) return fail(429);
    const body = req.body || {};
    const keys = Object.keys(body).sort().join();
    const { action, plan, code } = body;
    const create = action === 'create' && keys === 'action,consent,plan' && body.consent === true && validPlan(plan);
    const read = action === 'read' && typeof code === 'string' && /^[a-f0-9]{48}$/.test(code);
    const revoke = action === 'revoke' && typeof code === 'string' && /^[a-f0-9]{48}\.[a-f0-9]{48}$/.test(code);
    if (!create && (!(read || revoke) || keys !== 'action,code')) return fail(400);
    try {
      const db = await database();
      const shares = db.collection('bereavementShares');
      if (create) {
        const access = token();
        const secret = token();
        const expires = new Date(now() + 86400000);
        await shares.doc(hash(access)).create({ plan, secret: hash(secret), expires });
        return res.status(201).json({ access, revoke: access + '.' + secret });
      }
      const [access, secret] = code.split('.');
      const ref = shares.doc(hash(access));
      const data = (await ref.get()).data();
      if (!data || data.expires.toMillis() <= now() || !validPlan(data.plan)) return fail(404);
      if (revoke) {
        if (data.secret !== hash(secret)) return fail(403);
        await ref.delete();
        return res.status(200).json({ revoked: true });
      }
      return res.status(200).json({ plan: data.plan });
    } catch {
      return fail(503);
    }
  };
}

export default createHandler();

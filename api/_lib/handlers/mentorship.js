/* global process */
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { bearerToken } from '../firebaseToken.js';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { update, view, RecognitionError } from '../mentorship.js';

const limiter = createRateLimiter({ limit: 40, windowMs: 60000 });
async function authenticate(token) {
  const { verifyToken, createClerkClient } = await import('@clerk/backend');
  const config = { secretKey: process.env.CLERK_SECRET_KEY };
  const claims = await verifyToken(token, config).catch(() => null);
  if (!claims?.sub) return null;
  const user = await createClerkClient(config).users.getUser(claims.sub);
  return { id: user.id, admin: resolveRole(user.publicMetadata) === 'admin' };
}
export default async function mentorship(
  req,
  res,
  { identify = authenticate, connect = getFirestoreAdmin } = {},
) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (status, error) => res.status(status).json({ error });
  if (!['GET', 'POST'].includes(req.method))
    return fail(405, 'Unsupported method.');
  if (!limiter.take(clientKey(req.headers)).allowed)
    return fail(429, 'Please retry later.');
  try {
    const token = bearerToken(req.headers);
    const actor = token ? await identify(token) : null;
    if ((token || req.method === 'POST') && !actor)
      return fail(401, 'Sign in again.');
    if (req.method === 'POST' && !req.body?.action)
      return fail(400, 'Missing action.');
    const db = await connect();
    if (!db) return fail(503, 'Recognition storage is unavailable.');
    const collection = db.collection('mentorshipRecognition');
    const result = await db.runTransaction(async (tx) => {
      // Serialize inserts even when a concurrent query sees an empty collection.
      const revision = collection.doc('_revision');
      if (req.method === 'POST') await tx.get(revision);
      const records = (await tx.get(collection)).docs.map((doc) => doc.data());
      if (req.method === 'POST') {
        const next = update(records, actor, req.body);
        tx.set(revision, { type: 'revision', last: next.id });
        tx.set(collection.doc(next.id), next);
        return view([...records.filter((r) => r.id !== next.id), next], actor);
      }
      return view(records, actor);
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof RecognitionError) return fail(400, error.message);
    return fail(503, 'Recognition service unavailable. Retry shortly.');
  }
}

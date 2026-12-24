import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator as authorizeAdmin } from '../toiletModerator.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { validObservation } from '../../../src/components/veterinary/directory.js';

const limiter = createRateLimiter({ limit: 6, windowMs: 60000 });

export function createVeterinaryReports({
  database = getFirestoreAdmin, authorize = authorizeAdmin, rate = limiter,
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const { method, body } = req;
    if (!['POST', 'GET', 'PATCH'].includes(method)) return res.status(405).end();
    try {
      let actor;
      if (method === 'POST') {
        if (!rate.take(clientKey(req.headers) || 'unknown').allowed) {
          return res.status(429).json({ error: 'rate_limited' });
        }
        if (!validObservation(body)) return res.status(400).json({ error: 'invalid_observation' });
      } else {
        actor = await authorize(req);
        if (!actor?.userId || actor.status) return res.status(actor?.status || 403).json({ error: 'admin_required' });
        if (method === 'PATCH' && (typeof body?.id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(body.id) ||
          !['reviewed', 'dismissed'].includes(body.decision))) {
          return res.status(400).json({ error: 'invalid_review' });
        }
      }
      const db = await database();
      const reports = db.collection('veterinaryObservations');
      if (method === 'POST') {
        await reports.add({ place: body.place, kind: body.kind, status: 'pending', createdAt: new Date().toISOString() });
        return res.status(201).json({ status: 'pending' });
      }
      if (method === 'GET') {
        const snapshot = await reports.where('status', '==', 'pending').limit(30).get();
        const items = snapshot.docs.map(doc => {
          const { place, kind, createdAt } = doc.data();
          return { id: doc.id, place, kind, createdAt };
        });
        return res.status(200).json({ items });
      }
      const ref = reports.doc(body.id);
      const result = await db.runTransaction(async tx => {
        const doc = await tx.get(ref);
        if (!doc.exists) return 404;
        if (doc.data().status !== 'pending') return 409;
        tx.update(ref, { status: body.decision, reviewer: actor.userId, reviewedAt: new Date().toISOString() });
        return 200;
      });
      return res.status(result).json(result === 200 ? { status: body.decision } : { error: 'no_pending_report' });
    } catch {
      return res.status(503).json({ error: 'review_service_unavailable' });
    }
  };
}

export default createVeterinaryReports();

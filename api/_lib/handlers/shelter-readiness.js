import { createHash } from 'node:crypto';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { defaultVerifyStudentGrievanceActor } from './student-grievance-reports.js';
import { facilities, validReport } from '../../../src/features/shelterReadiness/model.js';

const limiter = createRateLimiter({ limit: 40, windowMs: 60000 });
const decisions = ['approved', 'rejected', 'escalated'];

export function createShelterHandler(connect = getFirestoreAdmin, identify = defaultVerifyStudentGrievanceActor) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!limiter.take(clientKey(req.headers)).allowed) return res.status(429).json({ error: 'Please retry later.' });
    const queue = req.method === 'PATCH' || (req.method === 'GET' && req.query?.view === 'queue');
    let actor;
    if (queue) {
      actor = await identify(req).catch(() => null);
      if (!actor?.ok) return res.status(actor?.status || 401).json({ error: 'Reviewer sign-in required.' });
      if (actor.role !== 'admin') return res.status(403).json({ error: 'Reviewer access required.' });
    }
    if (!['GET', 'POST', 'PATCH'].includes(req.method)) return res.status(405).json({ error: 'Method unavailable.' });
    if (req.method === 'POST' && !validReport(req.body)) return res.status(400).json({ error: 'Invalid report.' });
    if (req.method === 'PATCH' && (!/^[a-f0-9]{64}$/.test(req.body?.id || '') ||
      !decisions.includes(req.body?.decision) || Object.keys(req.body || {}).length !== 2)) {
      return res.status(400).json({ error: 'Invalid review.' });
    }
    try {
      const db = await connect();
      if (!db) return res.status(503).json({ error: 'Review service unavailable.' });
      const collection = db.collection('shelterReadinessReports');
      if (req.method === 'POST') {
        const { facilityId, kind, reason } = req.body;
        const id = createHash('sha256').update(JSON.stringify([facilityId, kind, reason])).digest('hex');
        const ref = collection.doc(id);
        await db.runTransaction(async tx => {
          const doc = await tx.get(ref);
          if (!doc.exists) tx.set(ref, { facilityId, kind, reason, status: 'pending', reportedAt: new Date().toISOString() });
        });
        return res.status(202).json({ id, message: 'Report queued or already recorded.' });
      }
      if (req.method === 'PATCH') {
        const { id, decision } = req.body;
        const updated = await db.runTransaction(async tx => {
          const ref = collection.doc(id);
          const doc = await tx.get(ref);
          if (!doc.exists || !['pending', 'escalated'].includes(doc.data().status) ||
            doc.data().status === decision) return false;
          tx.update(ref, { status: decision, reviewedAt: new Date().toISOString(), reviewer: actor.actorId });
          return true;
        });
        return res.status(updated ? 200 : 409).json({ updated });
      }
      const snapshot = await (queue
        ? collection.where('status', 'in', ['pending', 'escalated'])
        : collection.where('status', '==', 'approved')).limit(100).get();
      const reports = snapshot.docs.map(doc => {
        const { facilityId, kind, reason, status, reportedAt, reviewedAt } = doc.data();
        return { id: doc.id, facilityId, kind, reason, status, reportedAt, reviewedAt: reviewedAt || null };
      }).filter(r => facilities.some(f => f.id === r.facilityId));
      return res.status(200).json({ reports });
    } catch {
      return res.status(503).json({ error: 'Review service unavailable.' });
    }
  };
}

export default createShelterHandler();

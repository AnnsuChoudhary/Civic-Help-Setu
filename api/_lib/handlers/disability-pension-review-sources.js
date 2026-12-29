import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { RECORDS, indexRecords, freshness } from '../../../src/features/disabilityPensionReview/catalog.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { istDay } from '../../../src/services/issue2356ScholarshipAlertService.js';

const records = indexRecords(RECORDS);
const policy = { collection: 'disabilityPensionReviewSources', reviewAppeals: true, validCommand, validReview,
  canPublish: (record, review) => freshness(record.source.checked, review.checked) !== 'unverified' };

export function createPensionReviewHandler({ getDb = getFirestoreAdmin, verify = defaultVerifyApprovalActor,
  rate = createRateLimiter({ limit: 12, windowMs: 60000 }),
  readLimit = createRateLimiter({ limit: 60, windowMs: 60000 }), now = () => new Date() } = {}) {
  const base = createChecklistHandler({ getDb, verify, rate, readLimit, now, records, policy });
  return async (req, res) => {
    const url = new URL(req.url || '/', 'https://localhost');
    if (req.method !== 'GET' || !url.searchParams.has('history')) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    try {
      const limit = readLimit.take(clientKey(req.headers) || 'unknown');
      if (!limit.allowed) { res.setHeader('Retry-After', String(limit.retryAfterSeconds)); return fail(429, 'Please wait before retrying'); }
      const record = records.find(r => r.id === url.searchParams.get('history'));
      if (!record) return fail(400, 'Unknown source');
      const user = await verify(req);
      if (!user.ok) return fail(user.status || 401, 'Sign in again');
      if (user.role !== 'admin' || !user.actorId || !['*', 'kerala'].includes(String(user.jurisdiction || '').trim().toLowerCase())) {
        return fail(403, 'Administrator outside scope');
      }
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable');
      const snapshot = await db.collection(policy.collection).doc(record.id).collection('events')
        .orderBy('revision', 'desc').limit(50).get();
      const events = snapshot.docs.map(doc => {
        const { revision, action, reason, at, from, to } = doc.data();
        return { revision, action, reason, at, from, to };
      });
      return res.status(200).json({ events, day: istDay(now()) });
    } catch { return fail(503, 'Review service unavailable'); }
  };
}

export default createPensionReviewHandler();

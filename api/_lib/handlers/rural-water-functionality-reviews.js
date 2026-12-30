import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { indexRecords, RECORDS, validRecord } from '../../../src/features/ruralWaterFunctionality/catalog.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';
import { verifyWaterReviewer } from './rural-water-observations.js';

const originals = indexRecords(RECORDS).records;
const records = originals.map(r => ({ ...r, jurisdiction: r.state, source: { ...r.source, checked: r.source.checked.slice(0, 10) } }));
const policy = { collection: 'ruralWaterFunctionalitySourceReviews', reviewAppeals: true, validCommand, validReview,
  canPublish: (record, review) => validRecord(originals.find(r => r.id === record.id), review.checked) &&
    !originals.some(r => r.previous === record.id) && !['withdrawn', 'conflicting', 'incomplete', 'superseded'].includes(record.status) };
export function createWaterSourceReviewHandler(options = {}) {
  const { getDb = getFirestoreAdmin, verify = verifyWaterReviewer, ...rest } = options;
  const readLimit = rest.readLimit || createRateLimiter({ limit: 60, windowMs: 60000 });
  const base = createChecklistHandler({ records, policy, getDb, verify,
    rate: createRateLimiter({ limit: 12, windowMs: 60000 }), ...rest, readLimit });
  return async (req, res) => {
    const id = new URL(req.url || '/', 'https://localhost').searchParams.get('history');
    if (req.method !== 'GET' || !id) return base(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    try {
      const rate = readLimit.take(clientKey(req.headers || {}) || 'unknown');
      if (!rate.allowed) { res.setHeader('Retry-After', String(rate.retryAfterSeconds)); return fail(429, 'Please wait before retrying.'); }
      const record = records.find(r => r.id === id);
      if (!record) return fail(400, 'Unknown source.');
      const actor = await verify(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Reviewer sign-in required.');
      if (actor.role !== 'admin' || !actor.actorId || !['*', record.state.toLowerCase()].includes(String(actor.jurisdiction || '').toLowerCase())) return fail(403, 'Outside reviewer jurisdiction.');
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const snapshot = await db.collection(policy.collection).doc(id).collection('events').orderBy('revision', 'desc').limit(50).get();
      return res.status(200).json({ events: snapshot.docs.map(doc => {
        const { revision, action, reason, at, from, to } = doc.data();
        return { revision, action, reason, at, from, to };
      }) });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
export default createWaterSourceReviewHandler();

import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { createChecklistHandler } from './municipal-checklists.js';
import { directory, validVersion } from '../../../src/features/districtRenewableDisclosure/engine.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';

const policy = {
  collection: 'districtRenewableDisclosureReviews', validCommand, validReview, reviewAppeals: true,
  canPublish: (record, review) => validVersion(record, record.authority) &&
    !!review.checked && review.checked >= record.source.checked &&
    !['withdrawn', 'conflicting', 'incomplete'].includes(record.status),
};

export function createDistrictRenewableHandler(options = {}) {
  const rate = createRateLimiter({ limit: 60, windowMs: 60000 });
  const delegate = createChecklistHandler({
    records: directory.records, policy,
    rate: createRateLimiter({ limit: 12, windowMs: 60000 }),
    readLimit: rate,
    ...options,
  });
  return async (req, res) => {
    const query = { ...Object.fromEntries(new URL(req.url || '/', 'https://local.invalid').searchParams), ...req.query };
    if (req.method !== 'GET' || !Object.hasOwn(query, 'history')) return delegate(req, res);
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (status, error) => res.status(status).json({ error });
    const limit = (options.readLimit || rate).take(clientKey(req.headers) || 'unknown');
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      return fail(429, 'Please wait before retrying.');
    }
    const record = directory.records.find(r => r.id === query.history);
    if (!record) return fail(400, 'Unknown source record.');
    try {
      const actor = await (options.verify || defaultVerifyApprovalActor)(req);
      if (!actor?.ok) return fail(actor?.status || 401, 'Sign in again.');
      if (actor.role !== 'admin' || !actor.actorId ||
        !['*', record.state.toLowerCase(), record.jurisdiction.toLowerCase()].includes(String(actor.jurisdiction || '').toLowerCase())) {
        return fail(403, 'Outside your jurisdiction.');
      }
      const db = await (options.getDb || getFirestoreAdmin)();
      if (!db) return fail(503, 'Review history unavailable.');
      const snap = await db.collection(policy.collection).doc(record.id).collection('events').orderBy('revision', 'desc').limit(100).get();
      const events = snap.docs.map(d => {
        const { revision, version, action, reason, at, from, to, checked } = d.data();
        return { revision, version, action, reason, at, from, to, checked };
      }).reverse();
      return res.status(200).json({ events, source: record.source.url, truncated: snap.docs.length === 100 });
    } catch { return fail(503, 'Review history unavailable.'); }
  };
}

export default createDistrictRenewableHandler();

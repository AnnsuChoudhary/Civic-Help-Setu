/**
 * Serverless API handler for Abandoned & Unclaimed Property Public Notice Verification Guide (#3822).
 *
 * All relative imports include `.js` extensions for plain Node ESM compatibility.
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import { UNCLAIMED_PROPERTY_NOTICES } from '../../../src/data/unclaimedPropertyData.js';
import { isValidDateValue } from '../../../src/services/unclaimedPropertyModels.js';
import {
  MAX_CLAUSE_LENGTH,
  MAX_SUBMISSION_LENGTH,
  cleanSafeText,
  lookupOfficialNotices,
  validateHumanReviewSubmission,
} from '../../../src/services/unclaimedPropertyGuideService.js';

const limiter = createRateLimiter({ limit: 10, windowMs: 60 * 1000 });
const QUEUE_COLLECTION = 'unclaimedPropertyReviewQueue';
const AUDIT_COLLECTION = 'unclaimedPropertyAuditHistory';

export function createUnclaimedPropertyGuideHandler({
  getDatabase = getFirestoreAdmin,
  authorizeModerator = authorizeToiletModerator,
  now = () => new Date(),
  rateLimiter = limiter,
  noticesFixture = UNCLAIMED_PROPERTY_NOTICES,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET' && req.query?.view === 'moderation') {
      let actor;
      try {
        actor = await authorizeModerator(req);
      } catch {
        return res.status(503).json({ error: 'moderation_access_unavailable' });
      }
      if (actor.status || !actor.userId) {
        return res.status(actor.status || 403).json({ error: 'moderation_access_denied' });
      }
      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const queueSnap = await db
          .collection(QUEUE_COLLECTION)
          .where('status', '==', 'pending_review')
          .get();
        const items = queueSnap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
          .slice(0, 50);

        let auditHistory = [];
        try {
          const auditSnap = await db
            .collection(AUDIT_COLLECTION)
            .where('scope', '==', 'unclaimed_property_guide')
            .get();
          auditHistory = auditSnap.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
            .slice(0, 40);
        } catch {
          auditHistory = [];
        }

        return res.status(200).json({ items, auditHistory });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'GET') {
      if (req.query?.asOfDate && !isValidDateValue(req.query.asOfDate)) {
        return res.status(400).json({
          error: 'invalid_as_of_date',
          message: 'asOfDate must be a valid YYYY-MM-DD date.',
        });
      }
      const refNow = now();
      const result = lookupOfficialNotices(
        {
          category: req.query?.category || 'all',
          state: req.query?.state || 'all',
          district: req.query?.district || '',
          asOfDate: req.query?.asOfDate || '',
          query: req.query?.q || '',
          includeSuperseded: req.query?.includeSuperseded === '1',
        },
        noticesFixture,
        refNow
      );
      return res.status(200).json(result);
    }

    if (req.method === 'POST') {
      const clientIp = String(req.headers?.['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      if (rateLimiter && typeof rateLimiter.check === 'function') {
        const rateCheck = rateLimiter.check(clientIp);
        if (rateCheck && rateCheck.allowed === false) {
          return res.status(429).json({
            error: 'rate_limit_exceeded',
            retryAfterSeconds: rateCheck.retryAfterSeconds || 60,
          });
        }
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const todayIso = now().toISOString().slice(0, 10);
      const errors = validateHumanReviewSubmission(body, todayIso);
      if (errors.length > 0) {
        return res.status(400).json({
          error: 'validation_failed',
          details: errors,
        });
      }

      const requiresSensitiveReview =
        body.submissionType === 'suspicious_notice' ||
        body.submissionType === 'extracted_clause' ||
        body.submissionType === 'source_conflict' ||
        Boolean(body.sourceUnavailableConfirmed);

      const submittedAt = now().toISOString();
      const record = {
        submissionType: body.submissionType,
        categoryId: body.categoryId,
        noticeId: cleanSafeText(body.noticeId || 'general', 80) || 'general',
        state: cleanSafeText(body.state, 80),
        district: cleanSafeText(body.district || '', 80),
        summary: cleanSafeText(body.summary, MAX_SUBMISSION_LENGTH),
        extractedClauseText: cleanSafeText(body.extractedClauseText || '', MAX_CLAUSE_LENGTH),
        officialSourceUrl: body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null,
        sourceDate: body.sourceDate ? String(body.sourceDate).trim() : null,
        sourceUnavailableConfirmed: Boolean(body.sourceUnavailableConfirmed),
        requiresSensitiveReview,
        origin: 'user_observation',
        status: 'pending_review',
        submittedAt,
      };

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = await db.collection(QUEUE_COLLECTION).add(record);
        await db.collection(AUDIT_COLLECTION).add({
          scope: 'unclaimed_property_guide',
          action: 'SUBMITTED_FOR_HUMAN_REVIEW',
          itemId: docRef.id,
          submissionType: record.submissionType,
          requiresSensitiveReview,
          state: record.state,
          timestamp: submittedAt,
        });
        return res.status(201).json({
          id: docRef.id,
          status: 'pending_review',
          requiresSensitiveReview,
          message:
            'Queued for human review. User-submitted observations never alter verified official notices automatically.',
        });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'PATCH') {
      let actor;
      try {
        actor = await authorizeModerator(req);
      } catch {
        return res.status(503).json({ error: 'moderation_access_unavailable' });
      }
      if (actor.status || !actor.userId) {
        return res.status(actor.status || 403).json({ error: 'moderation_access_denied' });
      }

      const { id, decision, reviewNote } = req.body || {};
      if (typeof id !== 'string' || !id.trim()) {
        return res.status(400).json({ error: 'invalid_submission_id' });
      }
      if (!['approved', 'rejected', 'needs_verification'].includes(decision)) {
        return res.status(400).json({ error: 'invalid_decision' });
      }
      const cleanNote = cleanSafeText(typeof reviewNote === 'string' ? reviewNote : '', 400);
      if (cleanNote.length < 5) {
        return res.status(400).json({
          error: 'review_note_required',
          message: 'Provide a human review rationale (at least 5 characters) for auditability.',
        });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = db.collection(QUEUE_COLLECTION).doc(id.trim());
        const snapshot = await docRef.get();
        if (!snapshot.exists) {
          return res.status(404).json({ error: 'submission_not_found' });
        }
        const reviewedAt = now().toISOString();
        await docRef.update({
          status: decision,
          reviewedBy: actor.userId,
          reviewedAt,
          reviewNote: cleanNote,
        });
        await db.collection(AUDIT_COLLECTION).add({
          scope: 'unclaimed_property_guide',
          action: 'HUMAN_REVIEW_DECISION',
          itemId: id.trim(),
          decision,
          reviewerId: actor.userId,
          reviewNote: cleanNote,
          timestamp: reviewedAt,
        });
        return res.status(200).json({ id: id.trim(), status: decision, reviewedAt });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createUnclaimedPropertyGuideHandler();

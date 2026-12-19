/**
 * Serverless API handler for Public Transport Fare Revision &
 * Passenger Entitlement Change Explainer (#3824).
 *
 * All relative imports include `.js` extensions for plain Node ESM compatibility.
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import { REVIEW_STATUSES } from '../../../src/data/fareRevisionContract.js';
import { FARE_REVISION_RECORDS } from '../../../src/data/fareRevisionRecords.js';
import {
  applyHumanReviewDecision,
  cleanSafeText,
  createAuditEntry,
  lookupFareRevisions,
  validateMismatchSubmission,
} from '../../../src/services/fareRevisionExplainerService.js';

const limiter = createRateLimiter({ limit: 8, windowMs: 60 * 1000 });
const SUBMISSIONS_COLLECTION = 'fareRevisionSubmissions';
const CLAUSE_REVIEWS_COLLECTION = 'fareRevisionClauseReviews';

function collectPendingExtractedClauses(records) {
  const pending = [];
  for (const record of records) {
    for (const clause of record.extractedClauses || []) {
      if (
        clause.reviewStatus === REVIEW_STATUSES.PENDING_REVIEW ||
        clause.reviewStatus === REVIEW_STATUSES.DISPUTED
      ) {
        pending.push({
          id: clause.id,
          targetType: 'extracted_clause',
          recordId: record.id,
          authorityName: record.authority?.name,
          state: record.geography?.state,
          city: record.geography?.city,
          clauseRef: clause.clauseRef,
          originalText: clause.originalText,
          plainSummary: clause.plainSummary,
          uncertaintyNote: clause.uncertaintyNote,
          extractionConfidence: clause.extractionConfidence,
          reviewStatus: clause.reviewStatus,
        });
      }
    }
  }
  return pending;
}

export function createFareRevisionExplainerHandler({
  getDatabase = getFirestoreAdmin,
  authorizeModerator = authorizeToiletModerator,
  now = () => new Date(),
  rateLimiter = limiter,
  records = FARE_REVISION_RECORDS,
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
        const snapshot = await db
          .collection(SUBMISSIONS_COLLECTION)
          .where('status', '==', REVIEW_STATUSES.PENDING_REVIEW)
          .get();

        const items = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
          .slice(0, 50);

        const extractedClauses = collectPendingExtractedClauses(records);
        return res.status(200).json({ items, extractedClauses });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'GET') {
      const nowMs = now().getTime();
      const filters = {
        state: req.query?.state || 'all',
        mode: req.query?.mode || 'all',
        authorityId: req.query?.authorityId || 'all',
        category: req.query?.category || 'all',
        passengerGroup: req.query?.passengerGroup || 'all',
        query: req.query?.q || '',
      };

      const result = lookupFareRevisions(filters, records, nowMs);
      if (!result.ok) {
        const statusCode = result.errorCode === 'SENSITIVE_QUERY_BLOCKED' ? 400 : 503;
        return res.status(statusCode).json({
          error: result.errorCode,
          message: result.errorMessage,
        });
      }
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
      const today = now().toISOString().slice(0, 10);
      const validation = validateMismatchSubmission(body, records, today);

      if (!validation.valid) {
        return res.status(400).json({
          error: validation.containsSensitiveSignal ? 'sensitive_data_rejected' : 'validation_failed',
          details: validation.errors,
        });
      }

      const timestamp = now().toISOString();
      const targetType =
        body.observationKind === 'conflict_flag' || body.observationKind === 'duplicate_notice_flag'
          ? 'conflict'
          : 'correction';

      const submissionRecord = {
        observationKind: body.observationKind,
        targetType,
        recordId: cleanSafeText(body.recordId || 'coverage-gap', 100) || 'coverage-gap',
        state: cleanSafeText(body.state, 80),
        city: cleanSafeText(body.city || '', 80),
        authorityId: cleanSafeText(body.authorityId || 'other-unlisted', 80),
        routeOrZoneLabel: cleanSafeText(body.routeOrZoneLabel, 120),
        observedDetail: cleanSafeText(body.observedDetail, 1000),
        officialSourceUrl: body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null,
        sourceDate: body.sourceDate || null,
        effectiveDate: body.effectiveDate || null,
        conflictWithRecordId: cleanSafeText(body.conflictWithRecordId || '', 100) || null,
        status: REVIEW_STATUSES.PENDING_REVIEW,
        reviewStatus: REVIEW_STATUSES.PENDING_REVIEW,
        publishedToOfficialCatalog: false,
        submittedAt: timestamp,
        auditHistory: [
          createAuditEntry({
            action: 'observation_submitted',
            targetType,
            targetId: 'pending-id',
            fromStatus: null,
            toStatus: REVIEW_STATUSES.PENDING_REVIEW,
            actorRole: 'citizen_observer',
            note: 'User observation queued for human review; not published to official records.',
            timestamp,
          }),
        ],
      };

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = await db.collection(SUBMISSIONS_COLLECTION).add(submissionRecord);
        return res.status(201).json({
          id: docRef.id,
          status: REVIEW_STATUSES.PENDING_REVIEW,
          publishedToOfficialCatalog: false,
          message: 'Observation submitted for human review. It remains separate from official records until verified.',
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

      const { id, decision, targetType = 'correction', reviewerNote = '' } = req.body || {};
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
        return res.status(400).json({ error: 'invalid_review_id' });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const nowIso = now().toISOString();

        if (targetType === 'extracted_clause') {
          const matchingClause = collectPendingExtractedClauses(records).find((c) => c.id === id);
          if (!matchingClause) {
            return res.status(404).json({ error: 'clause_not_found' });
          }
          const updatedClause = applyHumanReviewDecision(matchingClause, decision, {
            reviewerRole: actor.role || 'moderator',
            reviewerNote,
            targetType: 'extracted_clause',
            nowIso,
          });
          await db.collection(CLAUSE_REVIEWS_COLLECTION).doc(id).set({
            clauseId: id,
            recordId: matchingClause.recordId,
            reviewStatus: updatedClause.reviewStatus,
            reviewerNote: updatedClause.reviewerNote,
            reviewedBy: actor.userId,
            reviewedAt: nowIso,
            auditHistory: updatedClause.auditHistory,
          });
          return res.status(200).json({
            id,
            targetType: 'extracted_clause',
            reviewStatus: updatedClause.reviewStatus,
            publishedToOfficialCatalog: false,
            auditHistory: updatedClause.auditHistory,
          });
        }

        const docRef = db.collection(SUBMISSIONS_COLLECTION).doc(id);
        const snap = await docRef.get();
        if (!snap.exists) {
          return res.status(404).json({ error: 'submission_not_found' });
        }
        const existing = snap.data();
        const updated = applyHumanReviewDecision(
          { id, ...existing },
          decision,
          {
            reviewerRole: actor.role || 'moderator',
            reviewerNote,
            targetType: existing.targetType || targetType,
            nowIso,
          }
        );

        await docRef.update({
          status: updated.status,
          reviewStatus: updated.reviewStatus,
          reviewedAt: updated.reviewedAt,
          reviewerNote: updated.reviewerNote,
          reviewedBy: actor.userId,
          publishedToOfficialCatalog: false,
          auditHistory: updated.auditHistory,
        });

        return res.status(200).json({
          id,
          reviewStatus: updated.reviewStatus,
          publishedToOfficialCatalog: false,
          auditHistory: updated.auditHistory,
        });
      } catch (err) {
        if (err && /Invalid review decision|sensitive|required/i.test(err.message)) {
          return res.status(400).json({ error: 'invalid_review', message: err.message });
        }
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createFareRevisionExplainerHandler();

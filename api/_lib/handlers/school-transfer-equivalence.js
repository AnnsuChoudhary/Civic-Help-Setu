/**
 * Serverless API handler for Government School Transfer Certificate and
 * Inter-State Admission Equivalence Guide (#3831).
 *
 * Separates official verified guidance from user-submitted reports, provides
 * a Clerk-authenticated human verification queue, rejects duplicate/PII/OTP
 * submissions, and maintains an auditable correction history.
 *
 * All relative imports include `.js` extensions for plain Node ESM compatibility.
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import {
  BOARD_EQUIVALENCE_MATRIX,
  INITIAL_CORRECTION_HISTORY,
  TRANSFER_AUTHORITIES,
  TRANSFER_EQUIVALENCE_RULES,
} from '../../../src/data/schoolTransferEquivalenceData.js';
import {
  cleanSafeText,
  createCorrectionHistoryEntry,
  detectDuplicateCorrectionReport,
  evaluateTransferJourney,
  MAX_REPORT_LENGTH,
  separateOfficialFromUserReports,
  validateCorrectionReport,
} from '../../../src/services/schoolTransferEquivalenceService.js';

const limiter = createRateLimiter({ limit: 8, windowMs: 60 * 1000 });
const REPORTS_COLLECTION = 'schoolTransferEquivalenceReports';
const HISTORY_COLLECTION = 'schoolTransferCorrectionHistory';

export function createSchoolTransferEquivalenceHandler({
  getDatabase = getFirestoreAdmin,
  authorizeModerator = authorizeToiletModerator,
  now = () => new Date(),
  rateLimiter = limiter,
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
          .collection(REPORTS_COLLECTION)
          .where('status', '==', 'pending_review')
          .get();
        const items = snapshot.docs
          .map((doc) => ({ id: doc.id, recordOrigin: 'user_report', ...doc.data() }))
          .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
          .slice(0, 50);
        return res.status(200).json({ items });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'GET') {
      const nowMs = now().getTime();
      const journey = {
        originState: req.query?.originState || 'all',
        destState: req.query?.destState || 'all',
        originBoard: req.query?.originBoard || 'state_board',
        destBoard: req.query?.destBoard || 'state_board',
        gradeBand: req.query?.gradeBand || 'elementary_1_8',
        transferTiming: req.query?.timing || 'mid_year',
        recordScenario: req.query?.scenario || 'complete_records',
      };

      const evaluation = evaluateTransferJourney(journey, {
        rules: TRANSFER_EQUIVALENCE_RULES,
        authorities: TRANSFER_AUTHORITIES,
        equivalenceMatrix: BOARD_EQUIVALENCE_MATRIX,
        nowMs,
      });

      let userReports = [];
      let correctionHistory = [...INITIAL_CORRECTION_HISTORY];
      try {
        const db = await getDatabase();
        if (db) {
          const repSnap = await db.collection(REPORTS_COLLECTION).where('status', '==', 'pending_review').get();
          userReports = repSnap.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .slice(0, 20);
          const histSnap = await db.collection(HISTORY_COLLECTION).where('targetType', '==', 'user_report').get();
          const dynamicHistory = histSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          correctionHistory = [...dynamicHistory, ...INITIAL_CORRECTION_HISTORY].sort((a, b) =>
            String(b.reviewedAt || '').localeCompare(String(a.reviewedAt || ''))
          );
        }
      } catch {
        // Return official static records even if database is unreachable
      }

      const separated = separateOfficialFromUserReports(evaluation.matchingRules, userReports);

      return res.status(200).json({
        sourceVersion: evaluation.sourceVersion,
        jurisdictionSummary: evaluation.jurisdictionSummary,
        officialRules: separated.officialRecords,
        authorities: evaluation.matchingAuthorities,
        equivalenceMatrix: evaluation.matchingEquivalence,
        conflicts: evaluation.conflicts,
        changedNotices: evaluation.changedNotices,
        staleOrExpiredRules: evaluation.staleOrExpiredRules,
        coverageGaps: evaluation.coverageGaps,
        contextualGlossary: evaluation.contextualGlossary,
        checklistItems: evaluation.checklistItems,
        userReports: separated.userReports,
        correctionHistory,
        nonGuaranteeNotice: evaluation.nonGuaranteeNotice,
        privacyNotice: evaluation.privacyNotice,
      });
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
      const errors = validateCorrectionReport(body, todayIso);
      if (errors.length > 0) {
        return res.status(400).json({
          error: 'validation_failed',
          details: errors,
        });
      }

      const candidateRecord = {
        targetRecordId: cleanSafeText(body.targetRecordId || 'coverage-gap', 100) || 'coverage-gap',
        state: cleanSafeText(body.state, 80),
        schemeOrExamYear: cleanSafeText(body.schemeOrExamYear, 60),
        reportType: body.reportType,
        proposedChange: cleanSafeText(body.proposedChange, MAX_REPORT_LENGTH),
        officialSourceUrl: body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null,
        sourceDate: body.sourceDate || null,
        sourceUnavailableConfirmed: Boolean(body.sourceUnavailableConfirmed),
        recordOrigin: 'user_report',
        verified: false,
        status: 'pending_review',
        submittedAt: now().toISOString(),
      };

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });

        const pendingSnap = await db
          .collection(REPORTS_COLLECTION)
          .where('status', '==', 'pending_review')
          .get();
        const existingPending = pendingSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        const duplicate = detectDuplicateCorrectionReport(candidateRecord, existingPending);
        if (duplicate) {
          return res.status(409).json({
            error: 'duplicate_report',
            existingId: duplicate.id,
            message: 'An identical report is already awaiting human verification.',
          });
        }

        const created = await db.collection(REPORTS_COLLECTION).add(candidateRecord);
        return res.status(201).json({
          id: created.id,
          status: 'pending_review',
          recordOrigin: 'user_report',
          message: 'Report queued for human verification. Official records remain unchanged until reviewed.',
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

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const id = cleanSafeText(body.id || '', 120);
      const decision = body.decision;
      const rationale = cleanSafeText(body.rationale || '', 300);

      if (!id || !['approved', 'rejected'].includes(decision)) {
        return res.status(400).json({ error: 'invalid_moderation_request' });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });

        const docRef = db.collection(REPORTS_COLLECTION).doc(id);
        const existing = await docRef.get();
        if (!existing.exists) {
          return res.status(404).json({ error: 'report_not_found' });
        }

        const existingData = existing.data();
        const nowIso = now().toISOString();
        await docRef.update({
          status: decision,
          verified: decision === 'approved',
          reviewedAt: nowIso,
          reviewedBy: actor.userId,
          reviewRationale: rationale,
        });

        const historyEntry = createCorrectionHistoryEntry({
          report: { id, ...existingData },
          decision,
          reviewerId: actor.userId,
          rationale,
          nowIso,
        });
        await db.collection(HISTORY_COLLECTION).add(historyEntry);

        return res.status(200).json({
          id,
          status: decision,
          historyEntry,
        });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createSchoolTransferEquivalenceHandler();

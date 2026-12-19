/**
 * Serverless API handler for the Public Examination Accommodation Request and
 * Appeal Journey Planner (#3833).
 *
 * Strictly separates official verified records from community correction reports
 * and maintains an append-only auditable correction history per report.
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import {
  EXAM_ACCOMMODATION_RULES,
  EXAM_AUTHORITIES,
  NON_GUARANTEE_DISCLAIMER,
  OFFICIAL_CORRECTION_HISTORY,
} from '../../../src/data/examAccommodationData.js';
import {
  cleanSafeText,
  detectDuplicateCorrection,
  filterExamRules,
  getAuthorityCoverageSummary,
  isOfficialHttpsUrl,
  MAX_REPORT_LENGTH,
  validateCorrectionReport,
} from '../../../src/services/examAccommodationService.js';

const limiter = createRateLimiter({ limit: 8, windowMs: 60 * 1000 });
const COLLECTION_NAME = 'examAccommodationReports';
const ALLOWED_DECISIONS = new Set(['approved', 'rejected', 'needs_source', 'resolved']);

export function createExamAccommodationPlannerHandler({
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
          .collection(COLLECTION_NAME)
          .where('status', '==', 'pending_review')
          .get();
        const items = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
          .slice(0, 50);
        return res.status(200).json({ items });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'GET') {
      const nowMs = now().getTime();
      const filters = {
        jurisdictionState: req.query?.state || 'all',
        authorityId: req.query?.board || 'all',
        examYear: req.query?.year || 'all',
        serviceType: req.query?.service || 'all',
        status: req.query?.status || 'all',
        query: req.query?.q || '',
      };

      const rules = filterExamRules(filters, EXAM_ACCOMMODATION_RULES, EXAM_AUTHORITIES, nowMs);
      const coverage = getAuthorityCoverageSummary(EXAM_AUTHORITIES, EXAM_ACCOMMODATION_RULES, nowMs);

      return res.status(200).json({
        authorities: EXAM_AUTHORITIES,
        rules,
        coverage,
        correctionHistory: OFFICIAL_CORRECTION_HISTORY,
        communityReports: [],
        nonGuaranteeNotice: NON_GUARANTEE_DISCLAIMER,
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
      const timestamp = now().toISOString();
      const todayIso = timestamp.slice(0, 10);
      const errors = validateCorrectionReport(body, todayIso);
      if (errors.length > 0) {
        return res.status(400).json({
          error: 'validation_failed',
          details: errors,
        });
      }

      const record = {
        authorityId: cleanSafeText(body.authorityId || 'coverage-gap', 80) || 'coverage-gap',
        jurisdictionState: cleanSafeText(body.jurisdictionState, 80),
        examBoard: cleanSafeText(body.examBoard, 120),
        examYear: cleanSafeText(body.examYear, 20),
        reportType: cleanSafeText(body.reportType, 40),
        proposedChange: cleanSafeText(body.proposedChange, MAX_REPORT_LENGTH),
        officialSourceUrl: body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null,
        sourceDate: body.sourceDate || null,
        sourceUnavailableConfirmed: Boolean(body.sourceUnavailableConfirmed),
        status: 'pending_review',
        submittedAt: timestamp,
        auditHistory: [
          {
            action: 'submitted',
            timestamp,
            actor: 'community_reporter',
            summary: `${cleanSafeText(body.reportType, 40)} reported for ${cleanSafeText(body.examBoard, 120)} (${cleanSafeText(body.examYear, 20)})`,
          },
        ],
      };

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });

        const existingSnap = await db
          .collection(COLLECTION_NAME)
          .where('status', '==', 'pending_review')
          .get();
        const existingReports = existingSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        const duplicate = detectDuplicateCorrection(record, existingReports);
        if (duplicate) {
          return res.status(409).json({
            error: 'duplicate_report',
            existingId: duplicate.id,
            message: 'An identical report is already queued for human review.',
          });
        }

        const docRef = await db.collection(COLLECTION_NAME).add(record);
        return res.status(201).json({
          id: docRef.id,
          status: 'pending_review',
          record: { id: docRef.id, ...record },
          message: 'Report queued for human verification before any official rule is updated.',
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

      const { id, decision, reviewNote, officialSourceUrl } = req.body || {};
      if (typeof id !== 'string' || !id.trim()) {
        return res.status(400).json({ error: 'invalid_report_id' });
      }
      if (!ALLOWED_DECISIONS.has(decision)) {
        return res.status(400).json({ error: 'invalid_decision' });
      }
      if (officialSourceUrl && !isOfficialHttpsUrl(String(officialSourceUrl))) {
        return res.status(400).json({ error: 'invalid_official_source_url' });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = db.collection(COLLECTION_NAME).doc(id.trim());
        const snapshot = await docRef.get();
        if (!snapshot.exists) {
          return res.status(404).json({ error: 'report_not_found' });
        }

        const existing = snapshot.data() || {};
        const prevHistory = Array.isArray(existing.auditHistory) ? existing.auditHistory : [];
        const timestamp = now().toISOString();
        const safeNote = cleanSafeText(typeof reviewNote === 'string' ? reviewNote : '', 400);
        const nextHistory = [
          ...prevHistory,
          {
            action: decision,
            timestamp,
            actor: actor.userId,
            note: safeNote || `Marked ${decision} by moderator`,
          },
        ];

        const patch = {
          status: decision,
          reviewedBy: actor.userId,
          reviewedAt: timestamp,
          reviewNote: safeNote,
          auditHistory: nextHistory,
        };
        if (officialSourceUrl) {
          patch.officialSourceUrl = String(officialSourceUrl).trim();
        }

        await docRef.update(patch);
        return res.status(200).json({
          id: id.trim(),
          status: decision,
          auditHistory: nextHistory,
        });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createExamAccommodationPlannerHandler();

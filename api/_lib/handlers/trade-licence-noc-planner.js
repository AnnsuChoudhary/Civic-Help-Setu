/**
 * Serverless API handler for Municipal Trade Licence Renewal and
 * Multi-Department NOC Dependency Planner (#3829).
 *
 * Separates verified official rules (GET) from unverified citizen reports (POST)
 * and moderator-only human verification queue transitions + audit log (GET ?view=moderation, PATCH).
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import {
  buildTradeLicencePlan,
  cleanPlannerText,
  createCitizenReport,
  INITIAL_AUDITABLE_CORRECTION_HISTORY,
  REPORT_STATUSES,
  reviewCitizenReport,
  validateCitizenReport,
} from '../../../src/services/tradeLicenceNocPlannerService.js';

const limiter = createRateLimiter({ limit: 10, windowMs: 60 * 1000 });
const REPORTS_COLLECTION = 'tradeLicenceNocReports';
const AUDIT_COLLECTION = 'tradeLicenceNocCorrectionAudit';

export function createTradeLicenceNocPlannerHandler({
  getDatabase = getFirestoreAdmin,
  authorizeModerator = authorizeToiletModerator,
  now = () => new Date(),
  rateLimiter = limiter,
} = {}) {
  return async function handler(req, res) {
    if (res?.setHeader) {
      res.setHeader('Cache-Control', 'no-store');
    }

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
        const snap = await db
          .collection(REPORTS_COLLECTION)
          .where('status', '==', REPORT_STATUSES.PENDING_REVIEW)
          .get();
        const auditSnap = await db.collection(AUDIT_COLLECTION).get();
        const items = snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
          .slice(0, 50);
        const correctionHistory = auditSnap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
          .slice(0, 100);
        return res.status(200).json({ items, correctionHistory });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    if (req.method === 'GET') {
      const asOfDate = req.query?.asOfDate || now().toISOString().slice(0, 10);
      const plan = buildTradeLicencePlan({
        jurisdictionId: req.query?.jurisdictionId || 'IN-DL-MCD',
        serviceId: req.query?.serviceId || 'renewal',
        categoryId: req.query?.categoryId || 'retail_general',
        financialYear: req.query?.financialYear || '2026-27',
        asOfDate,
        areaSqFt: req.query?.areaSqFt !== undefined ? Number(req.query.areaSqFt) : 250,
        motorHp: req.query?.motorHp !== undefined ? Number(req.query.motorHp) : 0,
        hasCookingOrFlame: req.query?.hasCookingOrFlame === '1',
        hasFoodHandling: req.query?.hasFoodHandling === '1',
        hasHazardousMaterials: req.query?.hasHazardousMaterials === '1',
        lateNightAfter11Pm: req.query?.lateNightAfter11Pm === '1',
        generatesBiomedicalWaste: req.query?.generatesBiomedicalWaste === '1',
      });
      return res.status(200).json({
        sourceLayer: 'verified_official_catalog',
        plan,
        auditableCorrectionHistory: INITIAL_AUDITABLE_CORRECTION_HISTORY,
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
      const nowIso = now().toISOString();
      const errors = validateCitizenReport(body, nowIso.slice(0, 10));
      if (errors.length > 0) {
        return res.status(400).json({
          error: 'validation_failed',
          details: errors,
        });
      }

      const created = createCitizenReport(body, nowIso);
      if (!created.ok) {
        return res.status(400).json({
          error: 'validation_failed',
          details: created.errors,
        });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = await db.collection(REPORTS_COLLECTION).add(created.report);
        return res.status(201).json({
          id: docRef.id,
          reportId: created.report.reportId,
          sourceLayer: created.report.sourceLayer,
          status: created.report.status,
          message:
            'Report queued for human verification. Official rules remain unchanged until verified.',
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
        return res.status(400).json({ error: 'invalid_report_id' });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = db.collection(REPORTS_COLLECTION).doc(id.trim());
        const snapshot = await docRef.get();
        if (!snapshot.exists) {
          return res.status(404).json({ error: 'report_not_found' });
        }
        const existing = snapshot.data();
        const transition = reviewCitizenReport({
          reports: [existing],
          correctionHistory: [],
          reportId: existing.reportId,
          decision,
          reviewerId: actor.userId,
          reviewerRole: 'moderator',
          reviewNote: cleanPlannerText(typeof reviewNote === 'string' ? reviewNote : '', 400),
          nowIso: now().toISOString(),
        });
        if (!transition.ok) {
          return res.status(400).json({ error: 'invalid_review_transition', message: transition.error });
        }
        await docRef.update({
          status: transition.report.status,
          reviewedBy: transition.report.reviewedBy,
          reviewedAt: transition.report.reviewedAt,
          reviewNote: transition.report.reviewNote,
        });
        await db.collection(AUDIT_COLLECTION).add(transition.auditEntry);
        return res.status(200).json({
          id: id.trim(),
          status: transition.report.status,
          auditEntry: transition.auditEntry,
        });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createTradeLicenceNocPlannerHandler();

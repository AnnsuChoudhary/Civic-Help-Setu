/**
 * Serverless API handler for Inclusive Education Resource Centre & Special
 * Educator Facility Locator (#3699).
 *
 * All relative imports include `.js` extensions for plain Node ESM compatibility.
 */

import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { authorizeToiletModerator } from '../toiletModerator.js';
import { createRateLimiter } from '../abuseGuard.js';
import {
  cleanSafeText,
  evaluateEligibilityAndReferral,
  filterFacilities,
  getJurisdictionCoverageSummary,
  INCLUSIVE_EDUCATION_FACILITIES,
  INCLUSIVE_EDUCATION_SCHEME_RULES,
  MAX_CORRECTION_LENGTH,
  validateCorrectionSubmission,
} from '../../../src/services/inclusiveEducationLocatorService.js';

const limiter = createRateLimiter({ limit: 8, windowMs: 60 * 1000 });
const COLLECTION_NAME = 'inclusiveEducationLocatorCorrections';

export function createInclusiveEducationLocatorHandler({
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
        state: req.query?.state || 'all',
        district: req.query?.district || 'all',
        category: req.query?.category || 'all',
        status: req.query?.status || 'all',
        ageBand: req.query?.ageBand || 'all',
        query: req.query?.q || '',
        requireWheelchair: req.query?.wheelchair === '1',
      };
      const facilities = filterFacilities(filters, INCLUSIVE_EDUCATION_FACILITIES, nowMs);
      const schemeEvaluation = evaluateEligibilityAndReferral(
        {
          state: filters.state,
          district: filters.district,
          serviceCategory: filters.category,
          ageBand: filters.ageBand,
        },
        INCLUSIVE_EDUCATION_SCHEME_RULES,
        nowMs
      );
      const coverage = getJurisdictionCoverageSummary(INCLUSIVE_EDUCATION_FACILITIES, nowMs);
      return res.status(200).json({
        facilities,
        schemeRules: schemeEvaluation.rules,
        nonGuaranteeNotice: schemeEvaluation.nonGuaranteeNotice,
        coverage,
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
      const today = now().toISOString().slice(0, 10);
      const errors = validateCorrectionSubmission(body, today);
      if (errors.length > 0) {
        return res.status(400).json({
          error: 'validation_failed',
          details: errors,
        });
      }

      const record = {
        facilityId: cleanSafeText(body.facilityId || 'coverage-gap', 100) || 'coverage-gap',
        state: cleanSafeText(body.state, 80),
        district: cleanSafeText(body.district, 80),
        correctionType: body.correctionType,
        proposedChange: cleanSafeText(body.proposedChange, MAX_CORRECTION_LENGTH),
        officialSourceUrl: body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null,
        sourceDate: body.sourceDate || null,
        sourceUnavailableConfirmed: Boolean(body.sourceUnavailableConfirmed),
        status: 'pending_review',
        submittedAt: now().toISOString(),
      };

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = await db.collection(COLLECTION_NAME).add(record);
        return res.status(201).json({
          id: docRef.id,
          status: 'pending_review',
          message: 'Correction queued for human review before any public listing changes.',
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
        return res.status(400).json({ error: 'invalid_correction_id' });
      }
      if (decision !== 'approved' && decision !== 'rejected') {
        return res.status(400).json({ error: 'invalid_decision' });
      }

      try {
        const db = await getDatabase();
        if (!db) return res.status(503).json({ error: 'storage_unavailable' });
        const docRef = db.collection(COLLECTION_NAME).doc(id.trim());
        const snapshot = await docRef.get();
        if (!snapshot.exists) {
          return res.status(404).json({ error: 'correction_not_found' });
        }
        await docRef.update({
          status: decision,
          reviewedBy: actor.userId,
          reviewedAt: now().toISOString(),
          reviewNote: cleanSafeText(typeof reviewNote === 'string' ? reviewNote : '', 400),
        });
        return res.status(200).json({ id: id.trim(), status: decision });
      } catch {
        return res.status(503).json({ error: 'storage_unavailable' });
      }
    }

    return res.status(405).json({ error: 'method_not_allowed' });
  };
}

export default createInclusiveEducationLocatorHandler();

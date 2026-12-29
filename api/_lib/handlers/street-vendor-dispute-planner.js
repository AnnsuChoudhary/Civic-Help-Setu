/**
 * Serverless API handler for the Street Vendor Certificate, Vending Zone and
 * Survey Record Dispute Planner (#4334).
 *
 * Routes (mounted at /api/street-vendor-dispute-planner via api/[...path].js):
 *   GET  /api/street-vendor-dispute-planner/catalog              Public multi-state catalog + review overlays (zero PII)
 *   POST /api/street-vendor-dispute-planner/corrections          Public rate-limited zero-PII correction or dispute submission
 *   GET  /api/street-vendor-dispute-planner/reviews              Maintainer-only review queue & pending corrections/disputes
 *   GET  /api/street-vendor-dispute-planner/audit                Maintainer-only append-only review audit trail
 *   POST /api/street-vendor-dispute-planner/review               Maintainer-only approve / reject / revise / retire / reopen
 *   POST /api/street-vendor-dispute-planner/correction-decision  Maintainer-only resolve / dismiss / escalate request
 *
 * Security invariants:
 *  - Maintainer role comes strictly from verified Clerk JWT + publicMetadata.role (never email/displayName).
 *  - Jurisdiction scoping is enforced server-side when reviewer metadata specifies a jurisdiction.
 *  - IP-keyed rate limiting and single-flight deduplication protect public write endpoints.
 *  - Optimistic concurrency (`expectedRevision`) prevents silent overwrites (`409`).
 *  - All relative imports use explicit `.js` extensions for Node ESM runtime compatibility.
 */

import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import {
  VENDOR_DISPUTE_CATALOG_VERSION,
  VENDOR_DISPUTE_SOURCE_CATALOG,
} from '../../../src/data/streetVendorDisputeCatalog.js';
import {
  FRESHNESS_MAX_AGE_DAYS,
  VENDOR_DISPUTE_SCHEMA_VERSION,
} from '../../../src/constants/streetVendorDispute.js';
import {
  computeVendorRecordDiff,
  getVendorDisputeCatalog,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from '../../../src/services/streetVendorDisputeEngine.js';

const REVIEWS_COLLECTION = 'vendorDisputeSourceReviews';
const CORRECTIONS_COLLECTION = 'vendorDisputeCorrections';
const AUDIT_COLLECTION = 'vendorDisputeReviewAudit';

const defaultRateLimiter = createRateLimiter({ limit: 12, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

const STATE_ALIASES = Object.freeze({
  dl: 'delhi',
  mh: 'maharashtra',
  tn: 'tamil nadu',
  ka: 'karnataka',
  up: 'uttar pradesh',
});

function parseBody(raw) {
  if (typeof raw === 'string') {
    if (raw.length > 16 * 1024) return { tooLarge: true };
    try {
      return { value: JSON.parse(raw) };
    } catch {
      return { invalidJson: true };
    }
  }
  return { value: raw };
}

function getAction(req) {
  const pathname = (req.url || '/').split('?')[0];
  return pathname
    .replace(/^\/api\/(?:v\d+\/)?street-vendor-dispute-planner\/?/, '')
    .replace(/^\/+|\/+$/g, '');
}

function isJurisdictionPermitted(actorJurisdiction, record) {
  if (!actorJurisdiction || actorJurisdiction === '*') return true;
  const rawScope = String(actorJurisdiction).trim().toLowerCase();
  if (!rawScope) return false;
  const normalizedScope = STATE_ALIASES[rawScope] || rawScope;
  const candidates = [
    record?.id,
    record?.jurisdiction?.state,
    record?.jurisdiction?.district,
    record?.jurisdiction?.municipality,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());
  return candidates.includes(rawScope) || candidates.includes(normalizedScope);
}

function makeReceiptCode(seedKey, timestamp) {
  const seed = `${seedKey}|${timestamp}|VENDOR_DISPUTE_CORRECTION`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `SVD-COR-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

async function authorizeMaintainer(verifyActor, req) {
  let actor;
  try {
    actor = await verifyActor(req);
  } catch {
    return { ok: false, status: 401, error: 'Authentication verification failed.' };
  }
  if (!actor || actor.ok === false) {
    return {
      ok: false,
      status: actor?.status || 401,
      error: actor?.error || 'Authentication required.',
    };
  }
  const resolvedId = actor.actorId || actor.id;
  if (actor.role !== 'admin' || !resolvedId) {
    return {
      ok: false,
      status: 403,
      error: 'Maintainer role required (verified server-side from Clerk metadata).',
    };
  }
  return {
    ok: true,
    actor: {
      id: resolvedId,
      role: actor.role,
      jurisdiction: actor.jurisdiction || '*',
    },
  };
}

function extractReviewOverlays(docs = []) {
  const overlays = {};
  for (const doc of docs) {
    const data = doc && typeof doc.data === 'function' ? doc.data() : null;
    if (!data || typeof data !== 'object') continue;
    if (data.statusOverride) {
      overlays[doc.id] = {
        statusOverride: data.statusOverride,
        revision: data.revision ?? 0,
        correctedUrl: data.correctedUrl !== undefined ? data.correctedUrl : undefined,
        correctedRequirement: data.correctedRequirement || null,
        correctedLastVerifiedDate: data.correctedLastVerifiedDate || null,
        recordVersion: data.recordVersion,
        lastAction: data.lastAction || null,
        lastReviewedAt: data.lastReviewedAt || null,
        lastReviewedBy: data.lastReviewedBy || null,
        lastReason: data.lastReason || null,
        pendingFlag: Boolean(data.pendingFlag),
      };
    }
  }
  return overlays;
}

export function handlerFor({
  verify = defaultVerifyApprovalActor,
  verifyActor,
  store = getFirestoreAdmin,
  getStore,
  limiter = defaultRateLimiter,
  rateLimiter,
  singleFlight = defaultSingleFlight,
  now = () => new Date(),
} = {}) {
  const effectiveVerify = verifyActor || verify;
  const effectiveGetStore = getStore || store;
  const effectiveLimiter = rateLimiter || limiter;

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');

    const method = (req.method || 'GET').toUpperCase();
    const action = getAction(req);
    const reply = (code, data = {}) => res.status(code).json(data);

    try {
      // ── 1. Public GET /api/street-vendor-dispute-planner/catalog ───────────
      if (method === 'GET' && (action === 'catalog' || action === '')) {
        let liveReviewStatus = 'unavailable';
        let reviewOverlays = {};
        try {
          const db = await effectiveGetStore();
          if (db) {
            const refs = VENDOR_DISPUTE_SOURCE_CATALOG.map((row) =>
              db.collection(REVIEWS_COLLECTION).doc(row.id)
            );
            const docs =
              typeof db.getAll === 'function'
                ? await db.getAll(...refs)
                : await Promise.all(refs.map((r) => r.get()));
            reviewOverlays = extractReviewOverlays(docs);
            liveReviewStatus = 'connected';
          }
        } catch {
          liveReviewStatus = 'unavailable';
        }

        const items = getVendorDisputeCatalog({
          reviewOverlays,
          referenceDate: now(),
          includeRetired: false,
        });

        return reply(200, {
          schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
          catalogVersion: VENDOR_DISPUTE_CATALOG_VERSION,
          liveReviewStatus,
          freshnessPolicyDays: FRESHNESS_MAX_AGE_DAYS,
          items,
        });
      }

      // ── 2. Public POST /api/street-vendor-dispute-planner/corrections ──────
      if (method === 'POST' && action === 'corrections') {
        const key = clientKey(req.headers || {});
        const limitCheck = effectiveLimiter.take(key);
        if (!limitCheck.allowed) {
          if (limitCheck.retryAfterSeconds) {
            res.setHeader('Retry-After', String(limitCheck.retryAfterSeconds));
          }
          return reply(429, {
            error: 'Too many correction requests. Wait before submitting again.',
            retryAfterSeconds: limitCheck.retryAfterSeconds || 60,
          });
        }

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const validation = validateCorrectionPayload(parsed.value);
        if (!validation.valid) {
          return reply(400, { error: validation.error, errors: [validation.error] });
        }

        const currentNow = now();
        const ts = currentNow.toISOString();
        const s = validation.sanitized;
        const dedupKey = `${key || 'anon'}:${s.submissionKind}:${s.recordId}:${s.reason}:${s.note.slice(0, 64)}`;
        const isDispute =
          s.submissionKind === 'authority_mapping_dispute' ||
          s.submissionKind === 'zone_or_rule_dispute';

        const result = await singleFlight.run(dedupKey, async () => {
          const receiptCode = makeReceiptCode(
            `${s.recordId}|${s.reason}|${s.note}`,
            currentNow.getTime()
          );
          const db = await effectiveGetStore();
          if (!db) {
            return { persisted: false, receiptCode, queuedAt: ts };
          }
          await db.collection(CORRECTIONS_COLLECTION).doc(receiptCode).set({
            receiptCode,
            submissionKind: s.submissionKind,
            appealTarget: s.appealTarget,
            recordId: s.recordId,
            reason: s.reason,
            note: s.note,
            suggestedUrl: s.suggestedUrl,
            status: 'pending_review',
            createdAt: ts,
          });
          return { persisted: true, receiptCode, queuedAt: ts };
        });

        return reply(result.persisted ? 201 : 202, {
          status: 'pending_review',
          submissionKind: s.submissionKind,
          receiptCode: result.receiptCode,
          queuedAt: result.queuedAt,
          persisted: result.persisted,
          message: result.persisted
            ? isDispute
              ? 'Mapping or rule dispute queued for maintainer review. No TVC objection or government filing was made.'
              : 'Source correction request queued for maintainer review. Live records remain unchanged until verified.'
            : 'Live review store is currently unavailable; request validated locally only.',
        });
      }

      // ── 3. Maintainer GET /api/street-vendor-dispute-planner/reviews ───────
      if (method === 'GET' && action === 'reviews') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const [reviewSnap, correctionSnap] = await Promise.all([
          db.collection(REVIEWS_COLLECTION).limit(100).get(),
          db.collection(CORRECTIONS_COLLECTION).where('status', '==', 'pending_review').limit(50).get(),
        ]);

        const reviewOverlays = extractReviewOverlays(reviewSnap.docs || []);
        const catalog = getVendorDisputeCatalog({
          reviewOverlays,
          referenceDate: now(),
          includeRetired: true,
        }).filter((r) => isJurisdictionPermitted(auth.actor.jurisdiction, r));

        const pendingCorrections = (correctionSnap.docs || [])
          .map((d) => d.data())
          .filter((c) => {
            if (c.recordId === 'CASE-CLASSIFICATION') {
              return !auth.actor.jurisdiction || auth.actor.jurisdiction === '*';
            }
            const rec = VENDOR_DISPUTE_SOURCE_CATALOG.find((r) => r.id === c.recordId);
            return rec ? isJurisdictionPermitted(auth.actor.jurisdiction, rec) : false;
          });

        return reply(200, {
          reviewerId: auth.actor.id,
          jurisdiction: auth.actor.jurisdiction || '*',
          records: catalog,
          pendingCorrections,
        });
      }

      // ── 4. Maintainer GET /api/street-vendor-dispute-planner/audit ─────────
      if (method === 'GET' && action === 'audit') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Audit store unavailable.' });

        const snap = await db.collection(AUDIT_COLLECTION).orderBy('at', 'desc').limit(100).get();
        const entries = (snap.docs || [])
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((entry) => {
            if (!auth.actor.jurisdiction || auth.actor.jurisdiction === '*') return true;
            if (entry.recordId === 'CASE-CLASSIFICATION') return false;
            const rec = VENDOR_DISPUTE_SOURCE_CATALOG.find((r) => r.id === entry.recordId);
            return rec ? isJurisdictionPermitted(auth.actor.jurisdiction, rec) : false;
          });

        return reply(200, { entries });
      }

      // ── 5. Maintainer POST /api/street-vendor-dispute-planner/review ───────
      if (method === 'POST' && action === 'review') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const recordId = parsed.value?.recordId;
        const record = VENDOR_DISPUTE_SOURCE_CATALOG.find((r) => r.id === recordId);
        if (!record) return reply(400, { error: 'Unknown catalog recordId.' });
        if (!isJurisdictionPermitted(auth.actor.jurisdiction, record)) {
          return reply(403, { error: 'Reviewer jurisdiction scope does not cover this record.' });
        }

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const currentNow = now();
        const ts = currentNow.toISOString();
        const reviewRef = db.collection(REVIEWS_COLLECTION).doc(record.id);

        const outcome = await db.runTransaction(async (tx) => {
          const snap = await tx.get(reviewRef);
          const currentReview = snap && typeof snap.data === 'function' ? snap.data() : null;
          const transition = validateReviewTransition(currentReview, parsed.value, ts);
          if (!transition.valid) {
            return {
              ok: false,
              status: transition.conflict ? 409 : 400,
              error: transition.error,
            };
          }

          const nextDoc = {
            ...transition.nextOverlay,
            lastReviewedBy: auth.actor.id,
          };

          const baselineBefore = currentReview || {
            statusOverride: record.verificationStatus,
            revision: 0,
            correctedUrl: record.source.url,
            correctedRequirement: record.officialRequirement,
            correctedLastVerifiedDate: record.source.lastVerifiedDate,
            recordVersion: record.recordVersion,
            pendingFlag: false,
          };
          const changes = computeVendorRecordDiff(baselineBefore, nextDoc);

          tx.set(reviewRef, nextDoc);

          const auditId = `${record.id}-rev-${nextDoc.revision}-${currentNow.getTime()}`;
          tx.set(db.collection(AUDIT_COLLECTION).doc(auditId), {
            recordId: record.id,
            action: nextDoc.lastAction,
            previousStatus: baselineBefore.statusOverride || record.verificationStatus,
            nextStatus: nextDoc.statusOverride,
            revision: nextDoc.revision,
            changes,
            reason: nextDoc.lastReason,
            reviewer: auth.actor.id,
            at: ts,
            linkedReceiptCode: parsed.value?.linkedReceiptCode || null,
          });

          if (
            typeof parsed.value?.linkedReceiptCode === 'string' &&
            parsed.value.linkedReceiptCode.trim()
          ) {
            tx.set(
              db.collection(CORRECTIONS_COLLECTION).doc(parsed.value.linkedReceiptCode.trim()),
              { status: 'resolved', resolvedBy: auth.actor.id, resolvedAt: ts },
              { merge: true }
            );
          }

          return {
            ok: true,
            status: 200,
            review: nextDoc,
            changes,
            auditId,
          };
        });

        if (!outcome.ok) {
          return reply(outcome.status, { error: outcome.error, errors: [outcome.error] });
        }

        return reply(200, {
          review: outcome.review,
          changes: outcome.changes,
          auditId: outcome.auditId,
        });
      }

      // ── 6. Maintainer POST /api/street-vendor-dispute-planner/correction-decision ──
      if (method === 'POST' && action === 'correction-decision') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const check = validateCorrectionResolution(parsed.value);
        if (!check.valid) {
          return reply(400, { error: check.error, errors: [check.error] });
        }
        const { receiptCode, resolution, resolutionReason } = check.sanitized;

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const corrRef = db.collection(CORRECTIONS_COLLECTION).doc(receiptCode);
        const corrDoc = await corrRef.get();
        if (!corrDoc?.exists) {
          return reply(404, { error: 'Correction or dispute receipt not found.' });
        }
        const corrData = corrDoc.data() || {};
        if (corrData.recordId === 'CASE-CLASSIFICATION') {
          if (auth.actor.jurisdiction && auth.actor.jurisdiction !== '*') {
            return reply(403, {
              error: 'Reviewer jurisdiction scope does not cover national disputes.',
            });
          }
        } else {
          const matchedRecord = VENDOR_DISPUTE_SOURCE_CATALOG.find((r) => r.id === corrData.recordId);
          if (matchedRecord && !isJurisdictionPermitted(auth.actor.jurisdiction, matchedRecord)) {
            return reply(403, { error: 'Reviewer jurisdiction scope does not cover this record.' });
          }
        }

        const currentNow = now();
        const ts = currentNow.toISOString();
        const previousStatus = corrData.status || 'pending_review';
        const updatedCorrection = {
          ...corrData,
          status: resolution,
          resolutionReason,
          resolvedBy: auth.actor.id,
          resolvedAt: ts,
        };
        await corrRef.set(updatedCorrection, { merge: true });

        const auditId = `COR-${receiptCode}-${currentNow.getTime()}`;
        await db.collection(AUDIT_COLLECTION).doc(auditId).set({
          recordId: corrData.recordId || 'CASE-CLASSIFICATION',
          action: 'correction_decision',
          receiptCode,
          previousStatus,
          nextStatus: resolution,
          revision: 1,
          changes: [{ field: 'correctionStatus', before: previousStatus, after: resolution }],
          reason: resolutionReason,
          reviewer: auth.actor.id,
          at: ts,
        });

        return reply(200, {
          ok: true,
          correction: updatedCorrection,
          auditId,
        });
      }

      return reply(404, { error: `Unknown street vendor dispute planner route: ${method} /${action}` });
    } catch {
      return reply(500, { error: 'Internal server error handling street vendor dispute planner request.' });
    }
  };
}

export default handlerFor();

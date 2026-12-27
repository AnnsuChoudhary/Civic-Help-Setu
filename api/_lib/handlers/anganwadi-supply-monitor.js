/**
 * Serverless API handler for the Anganwadi Service Delivery and Nutrition Supply
 * Monitoring Navigator (#4288, backward-compatible with #4308).
 *
 * Routes (mounted at /api/anganwadi-supply-monitor via api/[...path].js):
 *   GET  /api/anganwadi-supply-monitor                    Legacy review state map (compatible with #4308)
 *   POST /api/anganwadi-supply-monitor                    Legacy fixed-reason report / review endpoint
 *   GET  /api/anganwadi-supply-monitor/catalog            Public catalog + live review status overlay (no PII)
 *   POST /api/anganwadi-supply-monitor/corrections        Public rate-limited zero-PII correction or appeal
 *   GET  /api/anganwadi-supply-monitor/reviews            Maintainer-only review queue & pending corrections
 *   GET  /api/anganwadi-supply-monitor/audit              Maintainer-only append-only review audit trail
 *   POST /api/anganwadi-supply-monitor/review             Maintainer-only approve / correct / retire / reopen
 *   POST /api/anganwadi-supply-monitor/correction-decision Maintainer-only resolve / dismiss / escalate request
 *
 * Security invariants:
 *  - Maintainer role comes strictly from verified Clerk JWT + publicMetadata.role (never email/displayName).
 *  - Jurisdiction scoping is enforced server-side when reviewer metadata specifies a jurisdiction.
 *  - Rate limiting and single-flight deduplication protect public submission endpoints.
 *  - Optimistic concurrency (`expectedRevision`) prevents silent overwrites (`409`).
 *  - All relative imports use explicit `.js` extensions for Node ESM runtime compatibility.
 */

import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import {
  records as legacyRecords,
  indexRecords as indexLegacyRecords,
  reasons as legacyReasons,
  actions as legacyActions,
} from '../../../src/features/anganwadiSupply/catalog.js';
import {
  ANGANWADI_CATALOG_VERSION,
  ANGANWADI_SOURCE_CATALOG,
} from '../../../src/data/anganwadiSupplyCatalog.js';
import {
  getAnganwadiCatalog,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from '../../../src/services/anganwadiSupplyEngine.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

const LEGACY_CATALOG = indexLegacyRecords(legacyRecords);
const LEGACY_INITIAL = { state: 'approved', revision: 0, reason: null };

const REVIEWS_COLLECTION = 'anganwadiSupplyReviews';
const CORRECTIONS_COLLECTION = 'anganwadiSupplyCorrections';
const AUDIT_COLLECTION = 'anganwadiSupplyAudit';

const defaultRateLimiter = createRateLimiter({ limit: 12, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

const STATE_ALIASES = Object.freeze({
  hp: 'himachal pradesh',
  up: 'uttar pradesh',
  dl: 'delhi',
  mh: 'maharashtra',
  tn: 'tamil nadu',
  wb: 'west bengal',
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
    .replace(/^\/api\/(?:v\d+\/)?anganwadi-supply-monitor\/?/, '')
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
  const seed = `${seedKey}|${timestamp}|ANGANWADI_SUPPLY_CORRECTION`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `AWC-COR-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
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
  const actorId = actor.actorId || actor.id;
  if (!actorId) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }
  // Role must come strictly from verified server metadata, never email/displayName.
  if (actor.role !== 'admin') {
    return { ok: false, status: 403, error: 'Maintainer (admin) role required.' };
  }
  return {
    ok: true,
    actor: {
      id: actorId,
      role: actor.role,
      jurisdiction: actor.jurisdiction || '*',
    },
  };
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
      // ── Legacy Root Endpoints (backward-compatible with #4308 tests) ────────
      if (action === '') {
        if (!['GET', 'POST'].includes(method)) return reply(405, { error: 'Method not allowed.' });

        if (method === 'GET') {
          const db = await effectiveGetStore();
          if (!db) return reply(503, { error: 'Review store unavailable.' });
          const refs = LEGACY_CATALOG.map((row) => db.collection(REVIEWS_COLLECTION).doc(row.id));
          const docs =
            typeof db.getAll === 'function'
              ? await db.getAll(...refs)
              : await Promise.all(refs.map((r) => r.get()));
          return reply(
            200,
            Object.fromEntries(
              docs.map((doc) => {
                const { state, revision, reason } = (doc && typeof doc.data === 'function' ? doc.data() : null) || LEGACY_INITIAL;
                return [
                  doc.id,
                  { state, revision, reason: legacyReasons.includes(reason) ? reason : null },
                ];
              })
            )
          );
        }

        if (!effectiveLimiter.take(clientKey(req.headers || {})).allowed) {
          return reply(429, { error: 'Too many requests.' });
        }
        const body = req.body;
        if (
          !body ||
          typeof body !== 'object' ||
          Object.keys(body).some((k) => !['id', 'action', 'reason', 'revision'].includes(k))
        ) {
          return reply(400, { error: 'Invalid request fields.' });
        }
        const { id, action: legacyAction, reason, revision } = body;
        const source = LEGACY_CATALOG.find((row) => row.id === id);
        if (!source || !Number.isSafeInteger(revision) || revision < 0 || typeof legacyAction !== 'string') {
          return reply(400, { error: 'Invalid record id, revision, or action.' });
        }
        const isReport = legacyAction === 'report';
        let actorId = null;
        if (isReport) {
          if (!legacyReasons.includes(reason)) return reply(400, { error: 'Invalid report reason.' });
        } else {
          if (!Object.hasOwn(legacyActions, legacyAction)) return reply(400, { error: 'Invalid action.' });
          const actor = await effectiveVerify(req);
          if (!actor || actor.ok === false) return reply(actor?.status || 401, { error: 'Unauthorized.' });
          const resolvedId = actor.actorId || actor.id;
          const actorJurisdiction = actor.jurisdiction || '*';
          if (
            actor.role !== 'admin' ||
            !resolvedId ||
            !['*', source.area].includes(actorJurisdiction)
          ) {
            return reply(403, { error: 'Forbidden.' });
          }
          if (typeof reason !== 'string' || !reason.trim() || reason.length > 240) {
            return reply(400, { error: 'Reason required.' });
          }
          actorId = resolvedId;
        }
        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });
        const ref = db.collection(REVIEWS_COLLECTION).doc(id);
        const code = await db.runTransaction(async (tx) => {
          const old = (await tx.get(ref))?.data?.() || LEGACY_INITIAL;
          if (old.revision !== revision || old.state === 'retired') return 409;
          if (isReport && ['pending', 'revise'].includes(old.state)) return 409;
          const state = isReport ? 'pending' : legacyActions[legacyAction];
          const next = { state, revision: revision + 1, reason: isReport ? reason : null };
          tx.set(ref, next);
          tx.create(ref.collection('events').doc(String(next.revision)), {
            ...next,
            reason,
            actorId,
            action: legacyAction,
            at: now().toISOString(),
            source,
          });
          return 200;
        });
        return reply(code, code === 200 ? { ok: true } : { error: 'Revision conflict.' });
      }

      // ── 1. Public GET /api/anganwadi-supply-monitor/catalog ─────────────────
      if (method === 'GET' && action === 'catalog') {
        let overlay = {};
        let liveReviewStatus = 'unavailable';

        try {
          const db = await effectiveGetStore();
          if (db) {
            const refs = ANGANWADI_SOURCE_CATALOG.map((row) =>
              db.collection(REVIEWS_COLLECTION).doc(row.id)
            );
            const docs =
              typeof db.getAll === 'function'
                ? await db.getAll(...refs)
                : await Promise.all(refs.map((r) => r.get()));
            for (const doc of docs) {
              if (doc?.exists) {
                const data = doc.data();
                overlay[doc.id] = {
                  status: data.status,
                  revision: data.revision ?? 0,
                  lastVerifiedDate: data.lastVerifiedDate || null,
                  url: data.url || null,
                  officialRequirement: data.officialRequirement || null,
                  explanatoryTip: data.explanatoryTip || null,
                  maintainerNote: data.maintainerNote || null,
                  limitationNotice: data.limitationNotice || null,
                  action: data.lastAction || null,
                  reviewedAt: data.reviewedAt || null,
                };
              }
            }
            liveReviewStatus = 'connected';
          }
        } catch {
          liveReviewStatus = 'unavailable';
        }

        const items = getAnganwadiCatalog({
          overlay,
          referenceDate: now(),
          includeRetired: false,
        });

        return reply(200, {
          catalogVersion: ANGANWADI_CATALOG_VERSION,
          liveReviewStatus,
          count: items.length,
          items,
        });
      }

      // ── 2. Public POST /api/anganwadi-supply-monitor/corrections ───────────
      if (method === 'POST' && action === 'corrections') {
        const key = clientKey(req.headers || {});
        const limitResult = effectiveLimiter.take(`awc-cor:${key}`);
        if (!limitResult.allowed) {
          return reply(429, {
            error: 'Too many correction or appeal requests. Please wait before trying again.',
          });
        }

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Request payload is too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const validation = validateCorrectionPayload(parsed.value);
        if (!validation.valid) {
          return reply(400, { error: 'Validation failed.', errors: validation.errors });
        }

        const isAppeal = validation.sanitized.submissionKind === 'classification_appeal';
        const catalogMatch = ANGANWADI_SOURCE_CATALOG.find(
          (r) => r.id === validation.sanitized.recordId
        );
        if (!isAppeal && !catalogMatch) {
          return reply(404, { error: 'Referenced recordId does not exist in catalog.' });
        }

        const flightKey = `awc-cor:${key}:${validation.sanitized.submissionKind}:${validation.sanitized.recordId}:${validation.sanitized.reason}`;
        const result = await singleFlight.run(flightKey, async () => {
          const ts = now().toISOString();
          const receiptCode = makeReceiptCode(
            `${validation.sanitized.submissionKind}:${validation.sanitized.recordId}`,
            ts
          );
          const db = await effectiveGetStore();
          if (!db) {
            return { persisted: false, receiptCode, queuedAt: ts };
          }
          await db.collection(CORRECTIONS_COLLECTION).doc(receiptCode).set({
            receiptCode,
            submissionKind: validation.sanitized.submissionKind,
            appealTarget: validation.sanitized.appealTarget,
            recordId: validation.sanitized.recordId,
            reason: validation.sanitized.reason,
            note: validation.sanitized.note,
            suggestedUrl: validation.sanitized.suggestedUrl,
            status: 'pending_review',
            createdAt: ts,
          });
          return { persisted: true, receiptCode, queuedAt: ts };
        });

        return reply(result.persisted ? 201 : 202, {
          status: 'pending_review',
          submissionKind: validation.sanitized.submissionKind,
          receiptCode: result.receiptCode,
          queuedAt: result.queuedAt,
          persisted: result.persisted,
          message: result.persisted
            ? isAppeal
              ? 'Classification/routing appeal queued for maintainer review. No external complaint was submitted.'
              : 'Correction request queued for maintainer review. Live records remain unchanged until verified.'
            : 'Live review store is currently unavailable; request validated locally only.',
        });
      }

      // ── 3. Maintainer GET /api/anganwadi-supply-monitor/reviews ─────────────
      if (method === 'GET' && action === 'reviews') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const [reviewSnap, correctionSnap] = await Promise.all([
          db.collection(REVIEWS_COLLECTION).limit(100).get(),
          db.collection(CORRECTIONS_COLLECTION).where('status', '==', 'pending_review').limit(50).get(),
        ]);

        const overlay = {};
        for (const doc of reviewSnap.docs || []) {
          overlay[doc.id] = doc.data();
        }
        const catalog = getAnganwadiCatalog({
          overlay,
          referenceDate: now(),
          includeRetired: true,
        }).filter((r) => isJurisdictionPermitted(auth.actor.jurisdiction, r));

        const pendingCorrections = (correctionSnap.docs || [])
          .map((d) => d.data())
          .filter((c) => {
            if (c.recordId === 'CASE-CLASSIFICATION') {
              return !auth.actor.jurisdiction || auth.actor.jurisdiction === '*';
            }
            const rec = ANGANWADI_SOURCE_CATALOG.find((r) => r.id === c.recordId);
            return rec ? isJurisdictionPermitted(auth.actor.jurisdiction, rec) : false;
          });

        return reply(200, {
          reviewerId: auth.actor.id,
          jurisdiction: auth.actor.jurisdiction || '*',
          records: catalog,
          pendingCorrections,
        });
      }

      // ── 4. Maintainer GET /api/anganwadi-supply-monitor/audit ───────────────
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
            const rec = ANGANWADI_SOURCE_CATALOG.find((r) => r.id === entry.recordId);
            return rec ? isJurisdictionPermitted(auth.actor.jurisdiction, rec) : false;
          });

        return reply(200, { entries });
      }

      // ── 5. Maintainer POST /api/anganwadi-supply-monitor/review ─────────────
      if (method === 'POST' && action === 'review') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const recordId = sanitizePlainText(parsed.value?.recordId || '', { max: 40, multiline: false });
        const record = ANGANWADI_SOURCE_CATALOG.find((r) => r.id === recordId);

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const reviewRef = db.collection(REVIEWS_COLLECTION).doc(recordId || '_missing');
        const currentNow = now();
        const ts = currentNow.toISOString();

        const outcome = await db.runTransaction(async (tx) => {
          const snap = await tx.get(reviewRef);
          const currentReview = snap?.exists ? snap.data() : null;
          const decision = validateReviewTransition({
            record,
            currentReview,
            action: parsed.value?.action,
            reason: parsed.value?.reason,
            expectedRevision: parsed.value?.expectedRevision,
            isJurisdictionAllowed: isJurisdictionPermitted(auth.actor.jurisdiction, record),
            correctedFields: parsed.value?.correctedFields,
            now: currentNow,
          });
          if (!decision.valid) {
            return { ok: false, status: decision.status, errors: decision.errors };
          }

          const nextDoc = {
            ...(currentReview || {}),
            recordId: record.id,
            status: decision.nextStatus,
            revision: decision.nextRevision,
            lastAction: parsed.value.action,
            reason: decision.cleanReason,
            reviewer: auth.actor.id,
            reviewedAt: ts,
            lastVerifiedDate: decision.nextVerifiedDate,
            ...decision.correctedFields,
          };
          tx.set(reviewRef, nextDoc);

          const auditId = `${record.id}-${decision.nextRevision}-${currentNow.getTime()}`;
          const auditRef = db.collection(AUDIT_COLLECTION).doc(auditId);
          tx.set(auditRef, {
            recordId: record.id,
            action: parsed.value.action,
            previousStatus: currentReview?.status || record.verificationStatus,
            nextStatus: decision.nextStatus,
            revision: decision.nextRevision,
            changes: decision.changes,
            reason: decision.cleanReason,
            reviewer: auth.actor.id,
            at: ts,
          });

          if (parsed.value?.correctionReceiptCode) {
            const corCode = sanitizePlainText(parsed.value.correctionReceiptCode, {
              max: 40,
              multiline: false,
            });
            if (corCode) {
              tx.set(
                db.collection(CORRECTIONS_COLLECTION).doc(corCode),
                { status: 'resolved', resolvedBy: auth.actor.id, resolvedAt: ts },
                { merge: true }
              );
            }
          }

          return {
            ok: true,
            status: 200,
            review: nextDoc,
            changes: decision.changes,
            auditId,
          };
        });

        if (!outcome.ok) {
          return reply(outcome.status, { error: outcome.errors[0], errors: outcome.errors });
        }
        return reply(200, {
          review: outcome.review,
          changes: outcome.changes,
          auditId: outcome.auditId,
        });
      }

      // ── 6. Maintainer POST /api/anganwadi-supply-monitor/correction-decision
      if (method === 'POST' && action === 'correction-decision') {
        const auth = await authorizeMaintainer(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON payload.' });

        const receiptCode = sanitizePlainText(parsed.value?.receiptCode || '', {
          max: 64,
          multiline: false,
        });
        if (!receiptCode) {
          return reply(400, { error: 'receiptCode is required.' });
        }

        const check = validateCorrectionResolution({
          resolution: parsed.value?.resolution,
          reason: parsed.value?.reason,
        });
        if (!check.valid) {
          return reply(400, { error: check.errors[0], errors: check.errors });
        }

        const db = await effectiveGetStore();
        if (!db) return reply(503, { error: 'Review store unavailable.' });

        const corrRef = db.collection(CORRECTIONS_COLLECTION).doc(receiptCode);
        const corrDoc = await corrRef.get();
        if (!corrDoc?.exists) {
          return reply(404, { error: 'Correction or appeal receipt not found.' });
        }
        const corrData = corrDoc.data() || {};
        if (corrData.recordId === 'CASE-CLASSIFICATION') {
          if (auth.actor.jurisdiction && auth.actor.jurisdiction !== '*') {
            return reply(403, { error: 'Reviewer jurisdiction scope does not cover national appeals.' });
          }
        } else {
          const matchedRecord = ANGANWADI_SOURCE_CATALOG.find((r) => r.id === corrData.recordId);
          if (matchedRecord && !isJurisdictionPermitted(auth.actor.jurisdiction, matchedRecord)) {
            return reply(403, { error: 'Reviewer jurisdiction scope does not cover this record.' });
          }
        }

        const currentNow = now();
        const ts = currentNow.toISOString();
        const previousStatus = corrData.status || 'pending_review';
        const updatedCorrection = {
          ...corrData,
          status: parsed.value.resolution,
          resolutionReason: check.cleanReason,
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
          nextStatus: parsed.value.resolution,
          revision: 1,
          changes: [{ field: 'correctionStatus', before: previousStatus, after: parsed.value.resolution }],
          reason: check.cleanReason,
          reviewer: auth.actor.id,
          at: ts,
        });

        return reply(200, {
          ok: true,
          correction: updatedCorrection,
          auditId,
        });
      }

      return reply(404, { error: `Unknown Anganwadi supply monitor route: ${method} /${action}` });
    } catch {
      return reply(500, { error: 'Internal server error handling Anganwadi supply request.' });
    }
  };
}

export default handlerFor();

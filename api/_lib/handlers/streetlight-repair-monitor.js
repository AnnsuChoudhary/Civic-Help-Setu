/**
 * Serverless API handler for the Streetlight Failure Mapping and Repair
 * Service-Level Monitor (#4294, backward-compatible with #4314).
 *
 * Routes (mounted at /api/streetlight-repair-monitor via api/[...path].js):
 *   GET  /api/streetlight-repair-monitor                      Legacy review map (#4314)
 *   POST /api/streetlight-repair-monitor                      Legacy fixed-reason report / review
 *   GET  /api/streetlight-repair-monitor/catalog              Public catalog + review state overlay
 *   POST /api/streetlight-repair-monitor/corrections          Public rate-limited correction or classification appeal
 *   GET  /api/streetlight-repair-monitor/reviews              Maintainer-only review queue & pending corrections
 *   GET  /api/streetlight-repair-monitor/audit                Maintainer-only audit log (who/whatChanged/when/reason)
 *   POST /api/streetlight-repair-monitor/review               Maintainer-only approve/revise/reject/retire/reopen
 *   POST /api/streetlight-repair-monitor/correction-decision  Maintainer-only resolve/dismiss/escalate appeal
 */

import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import {
  records as legacyRecords,
  indexRecords as indexLegacyRecords,
  reasons as legacyReasons,
  actions as legacyActions,
} from '../../../src/features/streetlightMonitor/catalog.js';
import {
  STREETLIGHT_CATALOG_VERSION,
  STREETLIGHT_SOURCE_CATALOG,
} from '../../../src/data/streetlightMonitorCatalog.js';
import {
  computeFieldDiff,
  getStreetlightCatalog,
  validateCorrectionOrAppealPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from '../../../src/services/streetlightMonitorEngine.js';

const LEGACY_CATALOG = indexLegacyRecords(legacyRecords);
const LEGACY_INITIAL = { state: 'approved', revision: 0, reason: null };

const REVIEWS_COLLECTION = 'streetlightMonitorReviews';
const CORRECTIONS_COLLECTION = 'streetlightMonitorCorrections';
const AUDIT_COLLECTION = 'streetlightMonitorAudit';

const defaultRateLimiter = createRateLimiter({ limit: 12, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

const STATE_ALIASES = Object.freeze({
  tn: 'tamil nadu',
  mh: 'maharashtra',
  dl: 'delhi',
  ka: 'karnataka',
  up: 'uttar pradesh',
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
    .replace(/^\/api\/(?:v\d+\/)?streetlight-repair-monitor\/?/, '')
    .replace(/^\/+|\/+$/g, '');
}

function isJurisdictionPermitted(actorJurisdiction, record) {
  if (!actorJurisdiction || actorJurisdiction === '*') return true;
  const rawScope = String(actorJurisdiction).trim().toLowerCase();
  if (!rawScope) return false;
  const normalizedScope = STATE_ALIASES[rawScope] || rawScope;
  const candidates = [
    record?.id,
    record?.legacyArea,
    record?.jurisdiction?.state,
    record?.jurisdiction?.district,
    record?.jurisdiction?.municipality,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());
  return candidates.includes(rawScope) || candidates.includes(normalizedScope);
}

function makeReceiptCode(seedKey, timestamp) {
  const seed = `${seedKey}|${timestamp}|STREETLIGHT_MONITOR_CORRECTION`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `STL-COR-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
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
  if (actor.role !== 'admin' || !actor.actorId) {
    return {
      ok: false,
      status: 403,
      error: 'Maintainer role required (verified server-side).',
    };
  }
  return { ok: true, actor };
}

async function loadReviewOverlay(db) {
  const docs = await db.getAll(
    ...STREETLIGHT_SOURCE_CATALOG.map((row) => db.collection(REVIEWS_COLLECTION).doc(row.id)),
  );
  const map = {};
  for (const doc of docs) {
    const data = doc.data();
    if (data && typeof data === 'object') {
      map[doc.id] = {
        state: data.state || 'approved',
        revision: Number.isSafeInteger(data.revision) ? data.revision : 0,
        reason: data.reason || null,
        correctedFields: data.correctedFields || null,
        updatedAt: data.updatedAt || null,
        updatedBy: data.updatedBy || null,
      };
    }
  }
  return map;
}

async function listCollectionDocs(collectionRef, limit = 50) {
  if (!collectionRef) return [];
  if (typeof collectionRef.orderBy === 'function') {
    const snap = await collectionRef.orderBy('createdAt', 'desc').limit(limit).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  if (typeof collectionRef.get === 'function') {
    const snap = await collectionRef.get();
    return (snap.docs || []).map((d) => ({ id: d.id, ...d.data() })).slice(0, limit);
  }
  return [];
}

export function handlerFor({
  verify = defaultVerifyApprovalActor,
  store = getFirestoreAdmin,
  limiter = defaultRateLimiter,
  singleFlight = defaultSingleFlight,
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    const reply = (code, data = {}) => res.status(code).json(data);

    const method = (req.method || 'GET').toUpperCase();
    if (!['GET', 'POST'].includes(method)) return reply(405, { error: 'Method not allowed.' });

    const action = getAction(req);
    const parsed = method === 'POST' ? parseBody(req.body) : { value: null };
    if (parsed.tooLarge) return reply(413, { error: 'Request payload too large.' });
    if (parsed.invalidJson) return reply(400, { error: 'Invalid JSON request body.' });
    const body = parsed.value;

    try {
      // Legacy #4314 GET /api/streetlight-repair-monitor
      if (method === 'GET' && !action) {
        const db = await store();
        if (!db) return reply(503, { error: 'Review storage unavailable.' });
        const docs = await db.getAll(
          ...LEGACY_CATALOG.map((row) => db.collection(REVIEWS_COLLECTION).doc(row.id)),
        );
        return reply(
          200,
          Object.fromEntries(
            docs.map((doc) => {
              const { state, revision, reason } = doc.data() || LEGACY_INITIAL;
              return [
                doc.id,
                { state, revision, reason: legacyReasons.includes(reason) ? reason : null },
              ];
            }),
          ),
        );
      }

      // Public catalog + live review overlay (zero PII)
      if (method === 'GET' && action === 'catalog') {
        const db = await store();
        let reviewMap = {};
        let reviewServiceAvailable = false;
        if (db) {
          reviewMap = await loadReviewOverlay(db);
          reviewServiceAvailable = true;
        }
        const catalog = getStreetlightCatalog({
          records: STREETLIGHT_SOURCE_CATALOG,
          reviewMap,
          reviewServiceAvailable,
        });
        return reply(200, {
          catalogVersion: STREETLIGHT_CATALOG_VERSION,
          reviewServiceAvailable,
          records: catalog,
        });
      }

      // Maintainer-only queue & pending corrections/appeals
      if (method === 'GET' && action === 'reviews') {
        const auth = await authorizeMaintainer(verify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });
        const db = await store();
        if (!db) return reply(503, { error: 'Review storage unavailable.' });

        const reviewMap = await loadReviewOverlay(db);
        const catalog = getStreetlightCatalog({
          records: STREETLIGHT_SOURCE_CATALOG,
          reviewMap,
          reviewServiceAvailable: true,
        }).filter((rec) => isJurisdictionPermitted(auth.actor.jurisdiction, rec));

        const allCorrections = await listCollectionDocs(db.collection(CORRECTIONS_COLLECTION), 100);
        const allowedRecordIds = new Set(catalog.map((r) => r.id));
        const pendingCorrections = allCorrections.filter(
          (item) => allowedRecordIds.has(item.recordId) && item.status === 'pending',
        );

        return reply(200, {
          catalogVersion: STREETLIGHT_CATALOG_VERSION,
          records: catalog,
          pendingCorrections,
        });
      }

      // Maintainer-only audit trail (who, whatChanged, when, reason)
      if (method === 'GET' && action === 'audit') {
        const auth = await authorizeMaintainer(verify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });
        const db = await store();
        if (!db) return reply(503, { error: 'Audit storage unavailable.' });

        const allowedRecordIds = new Set(
          STREETLIGHT_SOURCE_CATALOG.filter((rec) =>
            isJurisdictionPermitted(auth.actor.jurisdiction, rec),
          ).map((r) => r.id),
        );
        const entries = (await listCollectionDocs(db.collection(AUDIT_COLLECTION), 100)).filter(
          (entry) => !entry.recordId || allowedRecordIds.has(entry.recordId),
        );
        return reply(200, { entries });
      }

      if (method !== 'POST') return reply(404, { error: 'Endpoint not found.' });

      // Rate-limit public / write endpoints
      const callerKey = clientKey(req.headers) || 'unknown';
      const rate = limiter.take(callerKey);
      if (!rate.allowed) {
        if (rate.retryAfterSeconds) res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return reply(429, { error: 'Too many requests. Please wait before trying again.' });
      }

      // Public correction / automated-classification appeal submission
      if (action === 'corrections') {
        const validation = validateCorrectionOrAppealPayload(body, STREETLIGHT_SOURCE_CATALOG);
        if (!validation.valid) return reply(400, { error: validation.error });

        const db = await store();
        if (!db) return reply(503, { error: 'Correction service storage unavailable.' });

        const { recordId, reason, target, details, expectedRevision } = validation.value;
        const flightKey = `correction:${callerKey}:${recordId}:${target}:${reason}`;

        const outcome = await singleFlight.run(flightKey, async () => {
          const nowIso = new Date().toISOString();
          const receiptCode = makeReceiptCode(`${recordId}:${reason}:${details}`, nowIso);
          const reviewRef = db.collection(REVIEWS_COLLECTION).doc(recordId);
          const corrRef = db.collection(CORRECTIONS_COLLECTION).doc(receiptCode);
          const auditRef = db.collection(AUDIT_COLLECTION).doc(`${nowIso.replace(/[:.]/g, '-')}-${receiptCode}`);

          return db.runTransaction(async (tx) => {
            const existingReview = (await tx.get(reviewRef)).data() || {
              state: 'approved',
              revision: 0,
              reason: null,
            };
            if (expectedRevision !== null && existingReview.revision !== expectedRevision) {
              return { status: 409, payload: { error: 'Source revision changed; refresh and try again.' } };
            }

            tx.set(corrRef, {
              receiptCode,
              recordId,
              reason,
              target,
              details,
              status: 'pending',
              createdAt: nowIso,
            });

            if (target === 'source_record' && existingReview.state !== 'retired') {
              const nextState = {
                ...existingReview,
                state: 'pending',
                revision: existingReview.revision + 1,
                reason,
                updatedAt: nowIso,
                updatedBy: 'public_correction_flag',
              };
              tx.set(reviewRef, nextState);
              tx.create(auditRef, {
                recordId,
                action: 'public_flag',
                actorId: 'anonymous_resident',
                reason,
                whatChanged: computeFieldDiff(existingReview, nextState),
                createdAt: nowIso,
                receiptCode,
              });
            } else {
              tx.create(auditRef, {
                recordId,
                action: 'classification_appeal',
                actorId: 'anonymous_resident',
                reason,
                whatChanged: [{ field: 'appealTarget', before: null, after: target }],
                createdAt: nowIso,
                receiptCode,
              });
            }

            return {
              status: 201,
              payload: {
                receiptCode,
                recordId,
                target,
                status: 'pending',
                message: 'Correction or appeal logged for maintainer review. No municipal grievance was filed.',
              },
            };
          });
        });

        return reply(outcome.status, outcome.payload);
      }

      // Maintainer-only review transition (approve / revise / reject / retire / reopen)
      if (action === 'review') {
        const auth = await authorizeMaintainer(verify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const recordId = String(body?.recordId || '').trim();
        const sourceRecord = STREETLIGHT_SOURCE_CATALOG.find((r) => r.id === recordId);
        if (!sourceRecord) return reply(404, { error: 'Source record not found.' });
        if (!isJurisdictionPermitted(auth.actor.jurisdiction, sourceRecord)) {
          return reply(403, { error: 'Maintainer jurisdiction does not cover this source record.' });
        }

        const db = await store();
        if (!db) return reply(503, { error: 'Review storage unavailable.' });

        const reviewRef = db.collection(REVIEWS_COLLECTION).doc(recordId);
        const result = await db.runTransaction(async (tx) => {
          const current = (await tx.get(reviewRef)).data() || {
            state: 'approved',
            revision: 0,
            reason: null,
            correctedFields: null,
          };
          const transition = validateReviewTransition(body, current, sourceRecord);
          if (!transition.valid) {
            return { status: transition.conflict ? 409 : 400, payload: { error: transition.error } };
          }

          const nowIso = new Date().toISOString();
          const next = {
            state: transition.nextState,
            revision: transition.nextRevision,
            reason: transition.nextState === 'approved' ? null : transition.reason,
            correctedFields:
              Object.keys(transition.correctedFields).length > 0 ? transition.correctedFields : null,
            updatedAt: nowIso,
            updatedBy: auth.actor.actorId,
          };

          const whatChanged = computeFieldDiff(current, next);
          tx.set(reviewRef, next);

          const auditId = `${nowIso.replace(/[:.]/g, '-')}-${recordId}-rev${next.revision}`;
          tx.create(db.collection(AUDIT_COLLECTION).doc(auditId), {
            recordId,
            action: transition.action,
            actorId: auth.actor.actorId,
            reason: transition.reason,
            whatChanged,
            createdAt: nowIso,
            revision: next.revision,
          });

          if (transition.correctionReceiptCode) {
            const corrRef = db.collection(CORRECTIONS_COLLECTION).doc(transition.correctionReceiptCode);
            const corrSnap = await tx.get(corrRef);
            if (corrSnap?.exists !== false && corrSnap?.data?.()) {
              tx.set(corrRef, {
                ...corrSnap.data(),
                status: 'resolved',
                resolvedAt: nowIso,
                resolvedBy: auth.actor.actorId,
                resolutionReason: transition.reason,
              });
            }
          }

          return { status: 200, payload: { recordId, review: next, whatChanged } };
        });

        return reply(result.status, result.payload);
      }

      // Maintainer-only correction/appeal resolution
      if (action === 'correction-decision') {
        const auth = await authorizeMaintainer(verify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const check = validateCorrectionResolution(body);
        if (!check.valid) return reply(400, { error: check.error });

        const db = await store();
        if (!db) return reply(503, { error: 'Correction storage unavailable.' });

        const corrRef = db.collection(CORRECTIONS_COLLECTION).doc(check.receiptCode);
        const result = await db.runTransaction(async (tx) => {
          const snap = await tx.get(corrRef);
          const existing = snap?.data?.();
          if (!existing) return { status: 404, payload: { error: 'Correction receipt not found.' } };

          const sourceRecord = STREETLIGHT_SOURCE_CATALOG.find((r) => r.id === existing.recordId);
          if (sourceRecord && !isJurisdictionPermitted(auth.actor.jurisdiction, sourceRecord)) {
            return { status: 403, payload: { error: 'Maintainer jurisdiction does not cover this item.' } };
          }
          if (existing.status !== 'pending') {
            return { status: 409, payload: { error: 'Correction request has already been decided.' } };
          }

          const nowIso = new Date().toISOString();
          const updated = {
            ...existing,
            status: check.resolution,
            resolvedAt: nowIso,
            resolvedBy: auth.actor.actorId,
            resolutionReason: check.reason,
          };
          tx.set(corrRef, updated);

          const auditId = `${nowIso.replace(/[:.]/g, '-')}-${check.receiptCode}`;
          tx.create(db.collection(AUDIT_COLLECTION).doc(auditId), {
            recordId: existing.recordId,
            action: `correction_${check.resolution}`,
            actorId: auth.actor.actorId,
            reason: check.reason,
            whatChanged: computeFieldDiff(existing, updated),
            createdAt: nowIso,
            receiptCode: check.receiptCode,
          });

          return { status: 200, payload: { correction: updated } };
        });

        return reply(result.status, result.payload);
      }

      // Legacy #4314 POST /api/streetlight-repair-monitor
      if (!action) {
        if (
          !body ||
          typeof body !== 'object' ||
          Object.keys(body).some((k) => !['id', 'action', 'reason', 'revision'].includes(k))
        ) {
          return reply(400, { error: 'Invalid request body.' });
        }
        const { id, action: legacyAction, reason, revision } = body;
        const source = LEGACY_CATALOG.find((row) => row.id === id);
        if (
          !source ||
          !Number.isSafeInteger(revision) ||
          revision < 0 ||
          typeof legacyAction !== 'string'
        ) {
          return reply(400, { error: 'Invalid source ID, revision, or action.' });
        }
        const isReport = legacyAction === 'report';
        let actorId = null;
        if (isReport) {
          if (!legacyReasons.includes(reason)) return reply(400, { error: 'Invalid reason.' });
        } else {
          if (!Object.hasOwn(legacyActions, legacyAction)) return reply(400, { error: 'Invalid action.' });
          const auth = await authorizeMaintainer(verify, req);
          if (!auth.ok) return reply(auth.status, { error: auth.error });
          if (!['*', source.area].includes(auth.actor.jurisdiction)) {
            return reply(403, { error: 'Jurisdiction mismatch.' });
          }
          if (typeof reason !== 'string' || !reason.trim() || reason.length > 240) {
            return reply(400, { error: 'Reason must be 1 to 240 characters.' });
          }
          actorId = auth.actor.actorId;
        }
        const db = await store();
        if (!db) return reply(503, { error: 'Review storage unavailable.' });
        const ref = db.collection(REVIEWS_COLLECTION).doc(id);
        const code = await db.runTransaction(async (tx) => {
          const old = (await tx.get(ref)).data() || LEGACY_INITIAL;
          if (old.revision !== revision || old.state === 'retired') return 409;
          if (isReport && ['pending', 'revise'].includes(old.state)) return 409;
          const state = isReport ? 'pending' : legacyActions[legacyAction];
          const next = { state, revision: revision + 1, reason: isReport ? reason : null };
          const nowIso = new Date().toISOString();
          tx.set(ref, next);
          tx.create(ref.collection('events').doc(String(next.revision)), {
            ...next,
            reason,
            actorId,
            action: legacyAction,
            at: nowIso,
            whatChanged: computeFieldDiff(old, next),
            source,
          });
          return 200;
        });
        return reply(code, code === 200 ? { ok: true } : { error: 'Revision conflict.' });
      }

      return reply(404, { error: 'Endpoint not found.' });
    } catch {
      return reply(503, { error: 'Service temporarily unavailable.' });
    }
  };
}

export default handlerFor();

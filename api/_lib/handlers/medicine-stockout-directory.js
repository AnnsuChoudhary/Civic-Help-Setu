/**
 * Serverless API handler for the Public Hospital Essential Medicine Stock-Out
 * Reporting and Substitution Guidance Directory (#4302).
 *
 * Routes (mounted at /api/medicine-stockout-directory via api/[...path].js):
 *   GET  /api/medicine-stockout-directory/catalog              Public catalog + live review overlay (zero PII)
 *   POST /api/medicine-stockout-directory/corrections          Public rate-limited zero-PII correction or appeal
 *   GET  /api/medicine-stockout-directory/reviews              Maintainer-only review queue & pending corrections
 *   GET  /api/medicine-stockout-directory/audit                Maintainer-only append-only review audit trail
 *   POST /api/medicine-stockout-directory/review               Maintainer-only approve / correct / needs_correction / retire / reopen
 *   POST /api/medicine-stockout-directory/correction-decision  Maintainer-only resolve / dismiss / escalate request
 *
 * Security invariants:
 *  - Maintainer role comes strictly from verified Clerk JWT + publicMetadata.role (never email/displayName).
 *  - Jurisdiction scoping is enforced server-side when reviewer metadata specifies a jurisdiction.
 *  - Rate limiting and single-flight deduplication protect public write endpoints.
 *  - Optimistic concurrency (`expectedRevision`) prevents silent overwrites (`409`).
 *  - All relative imports use explicit `.js` extensions for Node ESM runtime compatibility.
 */

import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import {
  MEDICINE_STOCKOUT_CATALOG_VERSION,
  MEDICINE_STOCKOUT_SOURCE_CATALOG,
} from '../../../src/data/medicineStockoutDirectoryCatalog.js';
import {
  FRESHNESS_MAX_AGE_DAYS,
  MEDICINE_STOCKOUT_SCHEMA_VERSION,
} from '../../../src/constants/medicineStockoutDirectory.js';
import {
  computeRecordDiff,
  getStockoutCatalog,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from '../../../src/services/medicineStockoutDirectoryEngine.js';

const REVIEWS_COLLECTION = 'medicineStockoutReviews';
const CORRECTIONS_COLLECTION = 'medicineStockoutCorrections';
const AUDIT_COLLECTION = 'medicineStockoutAudit';

const defaultRateLimiter = createRateLimiter({ limit: 12, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

const STATE_ALIASES = Object.freeze({
  dl: 'delhi',
  kl: 'kerala',
  mh: 'maharashtra',
  or: 'odisha',
  rj: 'rajasthan',
  tn: 'tamil nadu',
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
    .replace(/^\/api\/(?:v\d+\/)?medicine-stockout-directory\/?/, '')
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
  const seed = `${seedKey}|${timestamp}|MEDICINE_STOCKOUT_CORRECTION`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `HMS-COR-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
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
  if (actor.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Maintainer authorization requires a verified admin role in Clerk publicMetadata.',
    };
  }
  return {
    ok: true,
    actor: {
      actorId: actor.actorId || 'verified-maintainer',
      role: actor.role,
      jurisdiction: actor.jurisdiction || '*',
    },
  };
}

function extractReviewOverlays(snapshotDocs) {
  const overlays = {};
  for (const doc of snapshotDocs || []) {
    const data = typeof doc.data === 'function' ? doc.data() : doc.data;
    if (data && doc.id) {
      overlays[doc.id] = data;
    }
  }
  return overlays;
}

export function handlerFor({
  store = getFirestoreAdmin,
  verifyActor = defaultVerifyApprovalActor,
  limiter = defaultRateLimiter,
  singleFlight = defaultSingleFlight,
  now = () => new Date(),
} = {}) {
  return async function medicineStockoutDirectoryHandler(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    const action = getAction(req);
    const current = now();
    const currentIso = current instanceof Date ? current.toISOString() : new Date(current).toISOString();

    if (method === 'OPTIONS') {
      return res.status(200).json({ ok: true });
    }

    if (method === 'GET' && (action === '' || action === 'catalog')) {
      res.setHeader('Cache-Control', 'no-store');
      let overlays = {};
      let liveReviewStatus = 'live';
      try {
        const db = await store();
        if (db) {
          const snap = await db.collection(REVIEWS_COLLECTION).limit(200).get();
          overlays = extractReviewOverlays(snap?.docs || []);
        } else {
          liveReviewStatus = 'unavailable';
        }
      } catch {
        liveReviewStatus = 'degraded';
      }

      const items = getStockoutCatalog({ overlays, referenceDate: currentIso.slice(0, 10) });
      return res.status(200).json({
        schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
        catalogVersion: MEDICINE_STOCKOUT_CATALOG_VERSION,
        freshnessPolicyDays: FRESHNESS_MAX_AGE_DAYS,
        liveReviewStatus,
        items,
      });
    }

    if (method === 'POST' && action === 'corrections') {
      res.setHeader('Cache-Control', 'no-store');
      const parsed = parseBody(req.body);
      if (parsed.tooLarge) {
        return res.status(413).json({ error: 'Correction payload exceeds 16 KB limit.' });
      }
      if (parsed.invalidJson) {
        return res.status(400).json({ error: 'Request body must be valid JSON.' });
      }

      const validation = validateCorrectionPayload(parsed.value);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.errors[0], errors: validation.errors });
      }

      const caller = clientKey(req.headers || {});
      if (caller) {
        const rl = limiter.take(`hms-cor:${caller}`);
        if (!rl.allowed) {
          res.setHeader('Retry-After', String(rl.retryAfterSeconds));
          return res.status(429).json({
            error: 'Too many correction requests. Please wait before submitting again.',
            retryAfterSeconds: rl.retryAfterSeconds,
          });
        }
      }

      const flightKey = `hms-cor:${caller || 'anon'}:${validation.sanitized.recordId || 'none'}:${validation.sanitized.reason}:${validation.sanitized.note.slice(0, 40)}`;
      try {
        const outcome = await singleFlight.run(flightKey, async () => {
          const receiptCode = makeReceiptCode(
            `${validation.sanitized.recordId || 'general'}:${validation.sanitized.note}`,
            currentIso
          );
          const record = {
            receiptCode,
            ...validation.sanitized,
            status: 'pending_review',
            submittedAt: currentIso,
            resolution: null,
            resolutionReason: null,
            resolvedBy: null,
            resolvedAt: null,
          };

          const db = await store();
          if (!db) {
            return { ok: false, status: 503, error: 'Correction queue storage is currently unavailable.' };
          }
          await db.collection(CORRECTIONS_COLLECTION).doc(receiptCode).set(record);
          return {
            ok: true,
            status: 201,
            receiptCode,
            message: 'Source correction or classification appeal queued for maintainer review.',
          };
        });
        if (!outcome.ok) {
          return res.status(outcome.status).json({ error: outcome.error });
        }
        return res.status(201).json({
          receiptCode: outcome.receiptCode,
          message: outcome.message,
        });
      } catch {
        return res.status(503).json({ error: 'Unable to persist correction request right now.' });
      }
    }

    if (
      (method === 'GET' && (action === 'reviews' || action === 'audit')) ||
      (method === 'POST' && (action === 'review' || action === 'correction-decision'))
    ) {
      res.setHeader('Cache-Control', 'no-store');
      const auth = await authorizeMaintainer(verifyActor, req);
      if (!auth.ok) {
        return res.status(auth.status).json({ error: auth.error });
      }

      let db;
      try {
        db = await store();
      } catch {
        db = null;
      }
      if (!db) {
        return res.status(503).json({ error: 'Maintainer review database is unavailable.' });
      }

      if (method === 'GET' && action === 'reviews') {
        try {
          const [revSnap, corSnap] = await Promise.all([
            db.collection(REVIEWS_COLLECTION).limit(200).get(),
            db
              .collection(CORRECTIONS_COLLECTION)
              .where('status', '==', 'pending_review')
              .limit(100)
              .get(),
          ]);
          const overlays = extractReviewOverlays(revSnap?.docs || []);
          const allRecords = getStockoutCatalog({
            overlays,
            referenceDate: currentIso.slice(0, 10),
          });
          const records = allRecords.filter((rec) =>
            isJurisdictionPermitted(auth.actor.jurisdiction, rec)
          );
          const pendingCorrections = (corSnap?.docs || []).map((d) =>
            typeof d.data === 'function' ? d.data() : d.data
          );
          return res.status(200).json({
            records,
            pendingCorrections,
            maintainerJurisdiction: auth.actor.jurisdiction,
          });
        } catch {
          return res.status(503).json({ error: 'Unable to load maintainer review queue.' });
        }
      }

      if (method === 'GET' && action === 'audit') {
        try {
          const auditSnap = await db
            .collection(AUDIT_COLLECTION)
            .orderBy('at', 'desc')
            .limit(100)
            .get();
          const entries = (auditSnap?.docs || []).map((d) =>
            typeof d.data === 'function' ? d.data() : d.data
          );
          return res.status(200).json({ entries });
        } catch {
          return res.status(503).json({ error: 'Unable to load audit trail.' });
        }
      }

      if (method === 'POST' && action === 'review') {
        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return res.status(413).json({ error: 'Payload too large.' });
        if (parsed.invalidJson || !parsed.value) {
          return res.status(400).json({ error: 'Request body must be valid JSON.' });
        }

        const body = parsed.value;
        const baseRecord = MEDICINE_STOCKOUT_SOURCE_CATALOG.find((r) => r.id === body.recordId);
        if (!baseRecord) {
          return res.status(404).json({ error: `Unknown source record "${body.recordId}".` });
        }
        if (!isJurisdictionPermitted(auth.actor.jurisdiction, baseRecord)) {
          return res.status(403).json({
            error: `Maintainer scope "${auth.actor.jurisdiction}" cannot modify "${baseRecord.jurisdiction?.state}" records.`,
          });
        }

        const reviewRef = db.collection(REVIEWS_COLLECTION).doc(baseRecord.id);
        const existingSnap = await reviewRef.get();
        const existingOverlay = existingSnap?.exists
          ? typeof existingSnap.data === 'function'
            ? existingSnap.data()
            : existingSnap.data
          : null;
        const currentRevision = Number.isInteger(existingOverlay?.revision)
          ? existingOverlay.revision
          : 0;

        if (
          body.expectedRevision !== undefined &&
          body.expectedRevision !== currentRevision
        ) {
          return res.status(409).json({
            error: `Concurrent modification conflict: expected revision ${body.expectedRevision}, current revision is ${currentRevision}.`,
            currentRevision,
          });
        }

        const [currentItem] = getStockoutCatalog({
          overlays: existingOverlay ? { [baseRecord.id]: existingOverlay } : {},
          referenceDate: currentIso.slice(0, 10),
        }).filter((r) => r.id === baseRecord.id);

        const validation = validateReviewTransition(body, currentItem || baseRecord);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.errors[0], errors: validation.errors });
        }

        const nextOverlay = {
          recordId: baseRecord.id,
          revision: currentRevision + 1,
          statusOverride: validation.nextStatus,
          correctedUrl:
            body.action === 'correct' && body.correctedUrl !== undefined
              ? body.correctedUrl
              : existingOverlay?.correctedUrl,
          correctedRequirement:
            body.action === 'correct' && body.correctedRequirement
              ? body.correctedRequirement.trim()
              : existingOverlay?.correctedRequirement,
          correctedLastVerifiedDate:
            body.action === 'correct' && body.correctedLastVerifiedDate
              ? body.correctedLastVerifiedDate.trim()
              : body.action === 'approve'
                ? currentIso.slice(0, 10)
                : existingOverlay?.correctedLastVerifiedDate,
          maintainerNoteOverride:
            typeof body.maintainerNoteOverride === 'string' && body.maintainerNoteOverride.trim()
              ? body.maintainerNoteOverride.trim()
              : existingOverlay?.maintainerNoteOverride,
          lastDecision: body.action,
          lastReviewer: auth.actor.actorId,
          lastReviewedAt: currentIso,
          reason: body.reason.trim(),
        };

        const [afterItem] = getStockoutCatalog({
          overlays: { [baseRecord.id]: nextOverlay },
          referenceDate: currentIso.slice(0, 10),
        }).filter((r) => r.id === baseRecord.id);
        const changes = computeRecordDiff(currentItem || baseRecord, afterItem || baseRecord);

        const auditId = `${baseRecord.id}-rev-${nextOverlay.revision}-${Date.now()}`;
        const auditEntry = {
          auditId,
          recordId: baseRecord.id,
          action: body.action,
          revision: nextOverlay.revision,
          reviewer: auth.actor.actorId,
          reviewerJurisdiction: auth.actor.jurisdiction,
          reason: body.reason.trim(),
          linkedReceiptCode: body.linkedReceiptCode ? String(body.linkedReceiptCode).trim() : null,
          changes,
          at: currentIso,
        };

        await Promise.all([
          reviewRef.set(nextOverlay),
          db.collection(AUDIT_COLLECTION).doc(auditId).set(auditEntry),
        ]);

        return res.status(200).json({
          review: nextOverlay,
          changes,
          auditEntry,
        });
      }

      if (method === 'POST' && action === 'correction-decision') {
        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return res.status(413).json({ error: 'Payload too large.' });
        if (parsed.invalidJson || !parsed.value) {
          return res.status(400).json({ error: 'Request body must be valid JSON.' });
        }

        const validation = validateCorrectionResolution(parsed.value);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.errors[0], errors: validation.errors });
        }

        const corRef = db.collection(CORRECTIONS_COLLECTION).doc(validation.sanitized.receiptCode);
        const corSnap = await corRef.get();
        if (!corSnap?.exists) {
          return res.status(404).json({
            error: `Correction or appeal "${validation.sanitized.receiptCode}" not found.`,
          });
        }
        const existing = typeof corSnap.data === 'function' ? corSnap.data() : corSnap.data;
        const updated = {
          ...existing,
          status: validation.sanitized.resolution,
          resolution: validation.sanitized.resolution,
          resolutionReason: validation.sanitized.resolutionReason,
          resolvedBy: auth.actor.actorId,
          resolvedAt: currentIso,
        };

        const auditId = `${validation.sanitized.receiptCode}-${Date.now()}`;
        await Promise.all([
          corRef.set(updated),
          db.collection(AUDIT_COLLECTION).doc(auditId).set({
            auditId,
            recordId: existing.recordId || validation.sanitized.receiptCode,
            action: `correction_${validation.sanitized.resolution}`,
            reviewer: auth.actor.actorId,
            reason: validation.sanitized.resolutionReason,
            linkedReceiptCode: validation.sanitized.receiptCode,
            changes: [
              { field: 'status', from: existing.status, to: validation.sanitized.resolution },
            ],
            at: currentIso,
          }),
        ]);

        return res.status(200).json({ correction: updated });
      }
    }

    return res.status(404).json({ error: 'Medicine stockout directory route not found.' });
  };
}

export default handlerFor();

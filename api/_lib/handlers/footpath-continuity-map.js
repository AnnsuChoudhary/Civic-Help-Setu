/**
 * Serverless API handler for Public City Footpath Continuity and Accessible
 * Crossing Gap Mapping Tool (#5232).
 *
 * Mounted at /api/footpath-continuity-map via api/[...path].js:
 *   GET  /api/footpath-continuity-map/records       Public redacted segment/crossing map, continuity & filters
 *   POST /api/footpath-continuity-map/observations  Public zero-PII observation, correction, or duplicate proposal
 *   GET  /api/footpath-continuity-map/queue         Reviewer/Admin-only moderation queue (jurisdiction-scoped)
 *   GET  /api/footpath-continuity-map/audit         Reviewer/Admin-only chronological audit history
 *   POST /api/footpath-continuity-map/records       Reviewer/Admin-only create/verify/repair/link-duplicate/supersede/transition
 *   POST /api/footpath-continuity-map/moderate      Reviewer/Admin-only moderate pending observation or duplicate proposal
 *
 * Security invariants:
 * - Role & jurisdiction come strictly from verified Clerk JWT metadata via verifyActor.
 * - Cross-jurisdiction writes return 403.
 * - Personal identifiers & exact reporter coordinates are rejected or coarsened before storage/public read.
 * - Route gaps without dated verified evidence never return "safe"/"unsafe" classifications.
 * - Optimistic concurrency (`expectedVersion`) returns 409 on stale updates.
 */

import { defaultVerifyApprovalActor } from './agent-approval-inbox.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';
import {
  ACCESSIBLE_FEATURES,
  BASELINE_CORRIDOR_RECORDS,
  EVENT_TYPES,
  FEATURE_STATUSES,
  JURISDICTIONS,
  RECORD_TYPES,
  detectSensitiveData,
  redactRecordForPublic,
  validateSourceUrl,
} from '../../../src/features/5232-public-city-footpath-continuity-crossing-gap-map/catalog.js';
import {
  analyzeCorridorContinuity,
  protectReporterLocationForMap,
} from '../../../src/features/5232-public-city-footpath-continuity-crossing-gap-map/geometry.js';
import {
  todayUtc,
  validateRecord,
} from '../../../src/features/5232-public-city-footpath-continuity-crossing-gap-map/storage.js';
import {
  addCommunityObservation,
  addRepairCommitment,
  addVerifiedObservation,
  aggregateCorridorMetrics,
  createSegmentRecord,
  detectSegmentConflicts,
  filterAndSearchRecords,
  linkDuplicateObservation,
  supersedeSegmentRecord,
  transitionSegmentStatus,
} from '../../../src/features/5232-public-city-footpath-continuity-crossing-gap-map/model.js';

const RECORDS_COLLECTION = 'footpathContinuityRecords';
const OBSERVATIONS_COLLECTION = 'footpathContinuityObservations';
const AUDIT_COLLECTION = 'footpathContinuityAudit';

const defaultRateLimiter = createRateLimiter({ limit: 12, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

function parseBody(raw) {
  if (typeof raw === 'string') {
    if (raw.length > 24 * 1024) return { tooLarge: true };
    try {
      return { value: JSON.parse(raw) };
    } catch {
      return { invalidJson: true };
    }
  }
  if (raw && typeof raw === 'object') {
    try {
      if (JSON.stringify(raw).length > 24 * 1024) return { tooLarge: true };
    } catch {
      return { invalidJson: true };
    }
    return { value: raw };
  }
  return { value: {} };
}

function parseQuery(req) {
  const out = { ...(req.query || {}) };
  const idx = (req.url || '').indexOf('?');
  if (idx !== -1) {
    const params = new URLSearchParams(req.url.slice(idx + 1));
    for (const [k, v] of params.entries()) {
      if (!(k in out)) out[k] = v;
    }
  }
  return out;
}

function getAction(req) {
  const pathname = (req.url || '/').split('?')[0];
  return pathname
    .replace(/^\/api\/(?:v\d+\/)?footpath-continuity-map\/?/, '')
    .replace(/^\/+|\/+$/g, '');
}

function makeReceiptCode(seedKey, timestamp, prefix = 'FGC-OBS') {
  const seed = `${seedKey}|${timestamp}|FOOTPATH_CONTINUITY_5232`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `${prefix}-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

function isJurisdictionPermitted(actorJurisdiction, targetJurisdiction) {
  if (!actorJurisdiction || actorJurisdiction === '*') return true;
  if (!targetJurisdiction) return false;
  return String(actorJurisdiction).trim().toUpperCase() === String(targetJurisdiction).trim().toUpperCase();
}

async function authorizeStaff(verifyActor, req) {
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
  if (!actorId) return { ok: false, status: 401, error: 'Authentication required.' };
  if (!['inspector', 'admin'].includes(actor.role)) {
    return { ok: false, status: 403, error: 'Reviewer or admin role required.' };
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

async function loadMergedRecords(db) {
  const byId = new Map(BASELINE_CORRIDOR_RECORDS.map((r) => [r.stableId, redactRecordForPublic(r)]));
  let liveStatus = 'baseline_only';
  if (db) {
    try {
      const snap = await db.collection(RECORDS_COLLECTION).limit(200).get();
      for (const doc of snap.docs || []) {
        const data = typeof doc.data === 'function' ? doc.data() : null;
        if (!data || !data.stableId) continue;
        byId.set(data.stableId, redactRecordForPublic(data));
      }
      liveStatus = 'connected';
    } catch {
      liveStatus = 'unavailable';
    }
  }
  return { liveStatus, records: Array.from(byId.values()) };
}

export function handlerFor({
  verifyActor = defaultVerifyApprovalActor,
  verify,
  getStore = getFirestoreAdmin,
  store,
  rateLimiter = defaultRateLimiter,
  limiter,
  singleFlight = defaultSingleFlight,
  now = () => new Date(),
} = {}) {
  const effectiveVerify = verify || verifyActor;
  const effectiveGetStore = store || getStore;
  const effectiveLimiter = limiter || rateLimiter;
  let auditSeq = 0;
  const nextAuditId = (ts, tag) => `aud-fgc-${Date.parse(ts) || Date.now()}-${++auditSeq}-${tag}`;

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');

    const method = (req.method || 'GET').toUpperCase();
    const action = getAction(req);
    const query = parseQuery(req);
    const reply = (code, data = {}) => res.status(code).json(data);

    try {
      // ── 1. Public GET /records ─────────────────────────────────────────────
      if (method === 'GET' && (action === '' || action === 'records')) {
        const refDate = todayUtc(now());
        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        const { liveStatus, records } = await loadMergedRecords(db);

        const requiredFeatures =
          typeof query.requiredFeatures === 'string' && query.requiredFeatures.trim()
            ? query.requiredFeatures.split(',').map((s) => s.trim()).filter(Boolean)
            : [];

        const filtered = filterAndSearchRecords(
          records,
          {
            query: query.q || query.query || '',
            jurisdiction: query.jurisdiction || '',
            locality: query.locality || '',
            authority: query.authority || '',
            recordType: query.recordType || '',
            status: query.status || '',
            continuityState: query.continuityState || '',
            evidenceLevel: query.evidenceLevel || '',
            requiredFeatures,
            featureStatusFilter: query.featureStatusFilter || 'any_recorded',
            hasRepairCommitment: query.hasRepairCommitment === 'true',
            dateFrom: query.dateFrom || '',
            dateTo: query.dateTo || '',
            sortBy: query.sortBy || 'relevance',
          },
          refDate
        );

        return reply(200, {
          liveStatus,
          count: filtered.length,
          summary: aggregateCorridorMetrics(filtered, refDate),
          continuity: analyzeCorridorContinuity(filtered),
          conflicts: detectSegmentConflicts(filtered, refDate),
          records: filtered.map((r) => redactRecordForPublic(r)),
          privacyNotice:
            'Public map protects reporter location by snapping observations to ~250m corridor anchor zones and stripping personal identifiers.',
          disclaimer:
            'Civic Help Setu is not a government portal and does not submit complaints or certify street safety.',
        });
      }

      // ── 2. Public POST /observations ───────────────────────────────────────
      if (method === 'POST' && action === 'observations') {
        const ip = clientKey(req.headers || {}) || 'local-client';
        const limitCheck = effectiveLimiter.take(`fgc-obs:${ip}`);
        if (!limitCheck.allowed) {
          if (limitCheck.retryAfterSeconds) {
            res.setHeader('Retry-After', String(limitCheck.retryAfterSeconds));
          }
          return reply(429, { error: 'Rate limit exceeded. Please retry later.' });
        }

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload exceeds 24 KB limit.' });
        if (parsed.invalidJson) return reply(400, { error: 'Malformed JSON body.' });

        const body = parsed.value || {};
        const kind = ['community_observation', 'correction_request', 'duplicate_link_proposal'].includes(
          body.submissionKind
        )
          ? body.submissionKind
          : 'community_observation';

        const rawText = [
          body.summary,
          body.note,
          body.publicAnchorZone,
          body.exactHomeAddress,
          body.reporterEmail,
          body.reporterPhone,
        ]
          .filter(Boolean)
          .join(' ');

        const pii = detectSensitiveData(rawText);
        if (pii.length > 0 || body.reporterEmail || body.reporterPhone || body.exactHomeAddress) {
          return reply(400, {
            error: `Submission rejected to protect reporter privacy (${pii.join(', ') || 'personal contact/home address'}).`,
          });
        }

        const targetSegmentId = sanitizePlainText(body.targetSegmentId || '', { max: 80, multiline: false });
        const summary = sanitizePlainText(body.summary || body.note || '', { max: 500, multiline: true });
        if (summary.length < 8) {
          return reply(400, { error: 'Please enter at least 8 characters describing the observation or correction.' });
        }

        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        const { records } = await loadMergedRecords(db);
        const targetRecord = records.find((r) => r.stableId === targetSegmentId) || null;
        if (!targetRecord && kind !== 'correction_request') {
          return reply(404, { error: 'Target segment or crossing ID not found.' });
        }

        const jurisdiction =
          targetRecord?.jurisdiction ||
          sanitizePlainText(body.jurisdiction || 'IN', { max: 16, multiline: false });

        if (!JURISDICTIONS[jurisdiction]) {
          return reply(400, { error: 'Invalid or unsupported jurisdiction code.' });
        }

        if (kind === 'duplicate_link_proposal') {
          const dupCheck = linkDuplicateObservation(records, {
            primaryObsId: sanitizePlainText(body.primaryObsId || '', { max: 60, multiline: false }),
            duplicateObsId: sanitizePlainText(body.duplicateObsId || '', { max: 60, multiline: false }),
            reason: summary,
            actorRole: 'citizen',
          });
          if (!dupCheck.ok) {
            return reply(dupCheck.statusCode || 400, { error: dupCheck.error });
          }
        }

        if (body.suggestedUrl) {
          const urlCheck = validateSourceUrl(body.suggestedUrl);
          if (!urlCheck.valid) return reply(400, { error: urlCheck.reason });
        }

        const ts = now().toISOString();
        const flightKey = `fgc:${kind}:${targetSegmentId}:${summary.slice(0, 64)}`;

        const result = await singleFlight.run(flightKey, async () => {
          const receiptCode = makeReceiptCode(`${targetSegmentId}|${summary}`, ts);
          const protectedLocation = protectReporterLocationForMap(
            {
              anchorCoords: body.anchorCoords || body.reporterCoords,
              publicAnchorZone: body.publicAnchorZone,
            },
            targetRecord?.geometry
          );

          const entry = {
            receiptCode,
            submissionKind: kind,
            targetSegmentId: targetSegmentId || null,
            jurisdiction,
            category: body.category || RECORD_TYPES.OBSTRUCTION_REPORT,
            featureKey: ACCESSIBLE_FEATURES[body.featureKey] ? body.featureKey : null,
            reportedFeatureStatus: Object.values(FEATURE_STATUSES).includes(body.reportedFeatureStatus)
              ? body.reportedFeatureStatus
              : FEATURE_STATUSES.UNVERIFIED,
            primaryObsId: body.primaryObsId ? sanitizePlainText(body.primaryObsId, { max: 60, multiline: false }) : null,
            duplicateObsId: body.duplicateObsId ? sanitizePlainText(body.duplicateObsId, { max: 60, multiline: false }) : null,
            summary,
            observedDate: body.observedDate || todayUtc(now()),
            suggestedUrl: body.suggestedUrl || null,
            moderationStatus: 'pending_review',
            publicAnchorZone: protectedLocation.publicAnchorZone,
            publicDisplayCoords: protectedLocation.publicDisplayCoords,
            reporterLocationProtected: true,
            rawReporterLocationStripped: true,
            submittedAt: ts,
          };

          if (db) {
            await db.collection(OBSERVATIONS_COLLECTION).doc(receiptCode).set(entry);
            await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'obs')).set({
              timestamp: ts,
              event: EVENT_TYPES.COMMUNITY_OBSERVATION_ADDED,
              targetSegmentId: targetSegmentId || null,
              jurisdiction,
              receiptCode,
              actorRole: 'citizen',
              summary: `Logged ${kind} ${receiptCode} with coarsened location ${protectedLocation.publicAnchorZone}.`,
            });
          }

          return entry;
        });

        return reply(201, {
          ok: true,
          receiptCode: result.receiptCode,
          observation: result,
          notice:
            'Saved as an unverified community entry with reporter location coarsened. Civic Help Setu does not submit complaints to municipal portals.',
        });
      }

      // ── 3. Staff-only GET /queue ───────────────────────────────────────────
      if (method === 'GET' && action === 'queue') {
        const auth = await authorizeStaff(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        const { records } = await loadMergedRecords(db);
        const refDate = todayUtc(now());

        const scopedRecords = records.filter((r) =>
          isJurisdictionPermitted(auth.actor.jurisdiction, r.jurisdiction)
        );
        const conflicts = detectSegmentConflicts(scopedRecords, refDate);

        let pendingObservations = [];
        if (db) {
          try {
            const snap = await db.collection(OBSERVATIONS_COLLECTION).limit(200).get();
            pendingObservations = (snap.docs || [])
              .map((d) => (typeof d.data === 'function' ? d.data() : null))
              .filter(
                (o) =>
                  o &&
                  o.moderationStatus === 'pending_review' &&
                  isJurisdictionPermitted(auth.actor.jurisdiction, o.jurisdiction)
              );
          } catch {
            pendingObservations = [];
          }
        }

        return reply(200, {
          actor: auth.actor,
          pendingObservations,
          conflicts,
          records: scopedRecords,
        });
      }

      // ── 4. Staff-only GET /audit ───────────────────────────────────────────
      if (method === 'GET' && action === 'audit') {
        const auth = await authorizeStaff(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        let entries = [];
        if (db) {
          try {
            const snap = await db.collection(AUDIT_COLLECTION).orderBy('timestamp').limit(200).get();
            entries = (snap.docs || [])
              .map((d) => (typeof d.data === 'function' ? d.data() : null))
              .filter((e) => e && isJurisdictionPermitted(auth.actor.jurisdiction, e.jurisdiction));
          } catch {
            entries = [];
          }
        }
        return reply(200, { count: entries.length, entries });
      }

      // ── 5. Staff-only POST /records ────────────────────────────────────────
      if (method === 'POST' && action === 'records') {
        const auth = await authorizeStaff(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Malformed JSON body.' });

        const body = parsed.value || {};
        const op = body.action || 'create';
        const ts = now().toISOString();
        const refDate = todayUtc(now());

        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        const { records } = await loadMergedRecords(db);

        if (op === 'create') {
          const record = createSegmentRecord(
            {
              ...body.record,
              actorRole: auth.actor.role,
            },
            ts
          );
          if (!isJurisdictionPermitted(auth.actor.jurisdiction, record.jurisdiction)) {
            return reply(403, { error: `Cross-jurisdiction write blocked for ${record.jurisdiction}.` });
          }
          const check = validateRecord(record, refDate);
          if (!check.valid) {
            return reply(400, { error: check.errors.join(' ') });
          }
          if (db) {
            await db.collection(RECORDS_COLLECTION).doc(record.stableId).set(record);
            await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'create')).set({
              timestamp: ts,
              event: EVENT_TYPES.RECORD_CREATED,
              targetSegmentId: record.stableId,
              jurisdiction: record.jurisdiction,
              actorId: auth.actor.id,
              actorRole: auth.actor.role,
              summary: `Created record ${record.stableId}.`,
            });
          }
          return reply(201, { ok: true, record: redactRecordForPublic(record) });
        }

        const targetId = sanitizePlainText(body.stableId || '', { max: 80, multiline: false });
        const existing = records.find((r) => r.stableId === targetId);
        if (!existing) return reply(404, { error: `Segment record ${targetId || '(missing)'} not found.` });

        if (!isJurisdictionPermitted(auth.actor.jurisdiction, existing.jurisdiction)) {
          return reply(403, { error: `Cross-jurisdiction write blocked for ${existing.jurisdiction}.` });
        }

        if (
          body.expectedVersion !== undefined &&
          Number(body.expectedVersion) !== Number(existing.version || 1)
        ) {
          return reply(409, {
            error: `Version conflict: expected v${body.expectedVersion}, current is v${existing.version || 1}.`,
            currentVersion: existing.version || 1,
          });
        }

        let updatedRecord = existing;
        let auditSummary = '';
        let auditEvent = EVENT_TYPES.RECORD_UPDATED;

        if (op === 'verify_observation') {
          const resObs = addVerifiedObservation(existing, body.observation, { actorRole: auth.actor.role }, ts);
          if (!resObs.ok) return reply(resObs.statusCode || 400, { error: resObs.error });
          updatedRecord = resObs.record;
          auditEvent = EVENT_TYPES.VERIFIED_OBSERVATION_ADDED;
          auditSummary = `Verified observation ${resObs.observation.id} added to ${existing.stableId}.`;
        } else if (op === 'add_repair_commitment') {
          const resRc = addRepairCommitment(existing, body.commitment, { actorRole: auth.actor.role }, ts);
          if (!resRc.ok) return reply(resRc.statusCode || 400, { error: resRc.error });
          updatedRecord = resRc.record;
          auditEvent = EVENT_TYPES.REPAIR_COMMITMENT_ADDED;
          auditSummary = `Added repair commitment ${resRc.commitment.id} to ${existing.stableId}.`;
        } else if (op === 'transition_status') {
          const resTrans = transitionSegmentStatus(
            existing,
            body.nextStatus,
            { reason: body.reason, actorRole: auth.actor.role, actorId: auth.actor.id },
            ts
          );
          if (!resTrans.ok) return reply(resTrans.statusCode || 400, { error: resTrans.error });
          updatedRecord = resTrans.record;
          auditEvent = EVENT_TYPES.STATUS_CHANGED;
          auditSummary = `Transitioned ${existing.stableId} to ${body.nextStatus}.`;
        } else if (op === 'link_duplicate') {
          const resLink = linkDuplicateObservation(
            records,
            {
              primaryObsId: body.primaryObsId,
              duplicateObsId: body.duplicateObsId,
              reason: body.reason,
              actorRole: auth.actor.role,
            },
            ts
          );
          if (!resLink.ok) return reply(resLink.statusCode || 400, { error: resLink.error });
          if (db) {
            for (const changedRec of resLink.records) {
              await db.collection(RECORDS_COLLECTION).doc(changedRec.stableId).set(changedRec);
            }
            await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'dup')).set({
              timestamp: ts,
              event: EVENT_TYPES.DUPLICATE_LINKED,
              targetSegmentId: existing.stableId,
              jurisdiction: existing.jurisdiction,
              actorId: auth.actor.id,
              actorRole: auth.actor.role,
              summary: `Linked duplicate ${body.duplicateObsId} -> ${body.primaryObsId}.`,
            });
          }
          return reply(200, { ok: true, records: resLink.records.map((r) => redactRecordForPublic(r)) });
        } else if (op === 'supersede') {
          const resSup = supersedeSegmentRecord(
            records,
            existing.stableId,
            body.newRecord || {},
            { reason: body.reason, actorRole: auth.actor.role },
            ts
          );
          if (!resSup.ok) return reply(resSup.statusCode || 400, { error: resSup.error });
          if (db) {
            await db.collection(RECORDS_COLLECTION).doc(resSup.archivedOld.stableId).set(resSup.archivedOld);
            await db.collection(RECORDS_COLLECTION).doc(resSup.successor.stableId).set(resSup.successor);
            await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'sup')).set({
              timestamp: ts,
              event: EVENT_TYPES.SUPERSEDED,
              targetSegmentId: existing.stableId,
              jurisdiction: existing.jurisdiction,
              actorId: auth.actor.id,
              actorRole: auth.actor.role,
              summary: `Superseded ${resSup.archivedOld.stableId} with ${resSup.successor.stableId}.`,
            });
          }
          return reply(200, {
            ok: true,
            archivedOld: redactRecordForPublic(resSup.archivedOld),
            successor: redactRecordForPublic(resSup.successor),
          });
        } else {
          return reply(400, { error: `Unsupported record action "${op}".` });
        }

        if (db) {
          await db.collection(RECORDS_COLLECTION).doc(updatedRecord.stableId).set(updatedRecord);
          await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'upd')).set({
            timestamp: ts,
            event: auditEvent,
            targetSegmentId: updatedRecord.stableId,
            jurisdiction: updatedRecord.jurisdiction,
            actorId: auth.actor.id,
            actorRole: auth.actor.role,
            summary: auditSummary,
          });
        }

        return reply(200, { ok: true, record: redactRecordForPublic(updatedRecord) });
      }

      // ── 6. Staff-only POST /moderate ───────────────────────────────────────
      if (method === 'POST' && action === 'moderate') {
        const auth = await authorizeStaff(effectiveVerify, req);
        if (!auth.ok) return reply(auth.status, { error: auth.error });

        const parsed = parseBody(req.body);
        if (parsed.tooLarge) return reply(413, { error: 'Payload too large.' });
        if (parsed.invalidJson) return reply(400, { error: 'Malformed JSON body.' });

        const body = parsed.value || {};
        const receiptCode = sanitizePlainText(body.receiptCode || '', { max: 60, multiline: false });
        const decision = sanitizePlainText(body.decision || '', { max: 40, multiline: false });
        const note = sanitizePlainText(body.note || '', { max: 300, multiline: true });
        if (!receiptCode || !['approve_observation', 'link_duplicate', 'reject_observation', 'resolve_correction'].includes(decision)) {
          return reply(400, { error: 'Valid receiptCode and moderation decision are required.' });
        }

        let db = null;
        try {
          db = await effectiveGetStore();
        } catch {
          db = null;
        }
        if (!db) return reply(503, { error: 'Moderation store is unavailable.' });

        const obsSnap = await db.collection(OBSERVATIONS_COLLECTION).doc(receiptCode).get();
        if (!obsSnap.exists) return reply(404, { error: 'Observation receipt not found.' });
        const obs = obsSnap.data();

        if (!isJurisdictionPermitted(auth.actor.jurisdiction, obs.jurisdiction)) {
          return reply(403, { error: `Cross-jurisdiction moderation blocked for ${obs.jurisdiction}.` });
        }

        const ts = now().toISOString();
        const nextModStatus =
          decision === 'approve_observation'
            ? 'approved_community_report'
            : decision === 'link_duplicate'
              ? 'linked_duplicate'
              : decision === 'resolve_correction'
                ? 'correction_resolved'
                : 'rejected';

        const updatedObs = {
          ...obs,
          moderationStatus: nextModStatus,
          moderatedAt: ts,
          moderatedByRole: auth.actor.role,
          moderationNote: note,
        };
        await db.collection(OBSERVATIONS_COLLECTION).doc(receiptCode).set(updatedObs);

        const { records } = await loadMergedRecords(db);
        const targetRecord = records.find((r) => r.stableId === obs.targetSegmentId);
        if (targetRecord && decision === 'approve_observation') {
          const added = addCommunityObservation(
            targetRecord,
            {
              id: obs.receiptCode,
              category: obs.category,
              featureKey: obs.featureKey,
              reportedFeatureStatus: obs.reportedFeatureStatus,
              summary: obs.summary,
              observedDate: obs.observedDate,
              publicAnchorZone: obs.publicAnchorZone,
              publicDisplayCoords: obs.publicDisplayCoords,
            },
            ts
          );
          if (added.ok) {
            await db.collection(RECORDS_COLLECTION).doc(targetRecord.stableId).set(added.record);
          }
        }

        await db.collection(AUDIT_COLLECTION).doc(nextAuditId(ts, 'mod')).set({
          timestamp: ts,
          event: EVENT_TYPES.COMMUNITY_OBSERVATION_MODERATED,
          targetSegmentId: obs.targetSegmentId || null,
          jurisdiction: obs.jurisdiction,
          receiptCode,
          actorId: auth.actor.id,
          actorRole: auth.actor.role,
          summary: `Moderated ${receiptCode} as ${nextModStatus}: ${note}`,
        });

        return reply(200, { ok: true, observation: updatedObs });
      }

      return reply(404, { error: 'Unknown footpath-continuity-map API endpoint.' });
    } catch {
      return reply(500, { error: 'Internal server error handling footpath continuity request.' });
    }
  };
}

export default handlerFor();

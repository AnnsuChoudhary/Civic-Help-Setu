/* global process */
/**
 * api/_lib/handlers/utility-meter-evidence.js
 *
 * Backend API for Public Utility Meter Reading and Estimated Bill Correction Evidence Workspace (#4351).
 *
 * Public (no sign-in required; rate-limited; zero personal data accepted or returned):
 *   GET  /api/utility-meter-evidence               health & schema versions
 *   GET  /api/utility-meter-evidence/sources       public official source registry with freshness/conflicts
 *   POST /api/utility-meter-evidence/evaluate      stateless comparison of readings + checklist/authority match
 *   POST /api/utility-meter-evidence/submissions   submit a stale/conflict flag or correction (unverified)
 *
 * Signed-in Citizen / Reviewer (strictly isolated by pseudonymous actorRef):
 *   GET    /api/utility-meter-evidence/drafts      list only caller's private drafts
 *   POST   /api/utility-meter-evidence/drafts      save private draft (duplicate & PII protected)
 *   DELETE /api/utility-meter-evidence/drafts/:id  delete caller's own draft (403 for other accounts)
 *   POST   /api/utility-meter-evidence/appeals     appeal a rejected or needs_correction item
 *
 * Privileged Reviewer / Admin ONLY (server-verified from Clerk publicMetadata):
 *   GET  /api/utility-meter-evidence/review-queue             inspect sources & pending submissions
 *   POST /api/utility-meter-evidence/review-queue/:id/decide  approve | needs_correction | rejected | retired
 *   GET  /api/utility-meter-evidence/audit                    read hash-chained moderation audit log
 */

import { createHash } from 'node:crypto';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  DEFAULT_REFERENCE_DATE,
  SCHEMA_VERSION,
  SOURCE_SCHEMA_VERSION,
  compareMeterReadingsAndBills,
  computeRecordFingerprint,
  computeStableId,
  createSourceGovernanceEngine,
  hasForbiddenUtilityPII,
  projectPublicSources,
  searchAndFilterEvidenceWorkspace,
  validateInspectionRecord,
  validateMeterReadingEntry,
  validateUtilityCaseIntake,
} from '../../../src/services/utilityMeterEvidenceService.js';
import {
  getProductionUtilityMeterStore,
  isDeployedEnv,
} from '../utilityMeterEvidenceStore.js';
import { minimizeForExternal } from '../../../src/utils/dataMinimization.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

export const SERVICE_NAME = 'utility-meter-evidence';
const MAX_BODY_CHARS = 24000;
const ID_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,80}$/;
const DEV_ACTOR_SALT = 'utility-meter-dev-salt-not-for-production';
const MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);

const defaultReadLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const defaultPublicWriteLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const defaultActorWriteLimiter = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

export function resolveUtilityMeterRole(publicMetadata) {
  const customRole =
    typeof publicMetadata?.utilityMeterRole === 'string'
      ? publicMetadata.utilityMeterRole.trim().toLowerCase()
      : '';
  if (MODERATION_ROLES.has(customRole)) return customRole;
  return resolveRole(publicMetadata) === 'admin' ? 'admin' : 'citizen';
}

export function resolveActorSalt(env = process.env || {}) {
  const salt = env.UTILITY_METER_ACTOR_SALT;
  if (typeof salt === 'string' && salt.length >= 16) return salt;
  return isDeployedEnv(env) ? null : DEV_ACTOR_SALT;
}

export function pseudonymousActorRef(actorId, salt) {
  return `ume-${createHash('sha256').update(`${salt}|${String(actorId)}`).digest('hex').slice(0, 24)}`;
}

export async function defaultVerifyUtilityMeterActor(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, code: 'unauthenticated', error: 'Sign in to continue.' };
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return { ok: false, status: 503, code: 'auth_unavailable', error: 'Sign-in is not configured on this server.' };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    if (typeof claims.sub !== 'string' || !claims.sub) {
      return { ok: false, status: 401, code: 'unauthenticated', error: 'Invalid or expired sign-in.' };
    }
    const user = await createClerkClient({ secretKey }).users.getUser(claims.sub);
    return {
      ok: true,
      actorId: claims.sub,
      role: resolveUtilityMeterRole(user?.publicMetadata),
    };
  } catch {
    return { ok: false, status: 401, code: 'unauthenticated', error: 'Invalid or expired sign-in.' };
  }
}

function parseBody(body, max = MAX_BODY_CHARS) {
  if (body === undefined || body === null || body === '') return { value: {} };
  if (typeof body === 'string') {
    if (body.length > max) return { tooLarge: true };
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? { value: parsed } : { invalid: true };
    } catch {
      return { invalid: true };
    }
  }
  if (typeof body !== 'object' || Array.isArray(body)) return { invalid: true };
  try {
    return JSON.stringify(body).length > max ? { tooLarge: true } : { value: body };
  } catch {
    return { invalid: true };
  }
}

function routeParts(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  const segments = url.pathname.split('/').filter(Boolean);
  const start = segments.indexOf(SERVICE_NAME);
  const rest = start === -1 ? [] : segments.slice(start + 1);
  const query = {};
  for (const [k, v] of url.searchParams.entries()) query[k] = v;
  for (const [k, v] of Object.entries(req.query || {})) {
    if (k !== 'path' && typeof v === 'string' && !(k in query)) query[k] = v;
  }
  try {
    return { rest: rest.map((s) => decodeURIComponent(s)), query };
  } catch {
    return { rest: null, query };
  }
}

export function createUtilityMeterEvidenceHandler({
  verifyActor = defaultVerifyUtilityMeterActor,
  getStore = () => getProductionUtilityMeterStore(),
  readLimiter = defaultReadLimiter,
  publicWriteLimiter = defaultPublicWriteLimiter,
  actorWriteLimiter = defaultActorWriteLimiter,
  now = () => new Date().toISOString(),
  env,
  actorSalt,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    const method = String(req.method || 'GET').toUpperCase();
    const { rest, query } = routeParts(req);
    const fail = (status, code, error, extra = {}) => res.status(status).json({ ok: false, code, error, ...extra });

    const ip = clientKey(req.headers || {}) || 'unknown';
    const rate = readLimiter.take(`ip:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return fail(429, 'rate_limited', 'Too many requests. Wait a minute and try again.');
    }

    if (!['GET', 'POST', 'DELETE'].includes(method)) {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return fail(405, 'method_not_allowed', 'Method not allowed.');
    }
    if (!rest || rest.length > 4 || rest.some((s) => !ID_SEGMENT.test(s))) {
      return fail(404, 'not_found', 'Endpoint not found.');
    }

    const store = await Promise.resolve()
      .then(() => getStore())
      .catch(() => null);

    if (method === 'GET' && rest.length === 0) {
      return res.status(200).json({
        ok: true,
        service: SERVICE_NAME,
        status: store ? 'healthy' : 'degraded',
        storage: store ? { kind: store.kind || 'custom', persistent: Boolean(store.persistent) } : { kind: 'unavailable', persistent: false },
        versions: { schema: SCHEMA_VERSION, sourceSchema: SOURCE_SCHEMA_VERSION },
      });
    }

    let body = {};
    if (method === 'POST') {
      const parsed = parseBody(req.body);
      if (parsed.tooLarge) return fail(413, 'body_too_large', 'Request body is too large.');
      if (parsed.invalid) return fail(400, 'invalid_body', 'Request body must be a JSON object.');
      body = parsed.value;
      if (hasForbiddenUtilityPII(body)) {
        return fail(400, 'personal_data_rejected', 'Personal identifiers, Aadhaar, PAN, phone numbers, emails, OTPs, and full consumer account numbers are not accepted.');
      }
    }

    if (!store) return fail(503, 'storage_unavailable', 'Storage is not available. Nothing was saved.');

    const path = rest.join('/');
    const asOfDate = DEFAULT_REFERENCE_DATE;

    // ---- Public endpoints (no mandatory sign-in) ----
    if (method === 'GET' && path === 'sources') {
      const storedSources = await store.listSources();
      return res.status(200).json({
        ok: true,
        sources: projectPublicSources(storedSources, asOfDate),
      });
    }

    if (method === 'POST' && path === 'evaluate') {
      const storedSources = await store.listSources();
      const intakeCheck = validateUtilityCaseIntake(body.intake || {}, asOfDate);
      if (!intakeCheck.ok) {
        return fail(400, 'validation_error', intakeCheck.errors[0], { details: intakeCheck.errors });
      }

      const rawReadings = Array.isArray(body.readings) ? body.readings.slice(0, 48) : [];
      const readings = [];
      for (const r of rawReadings) {
        const check = validateMeterReadingEntry(r, asOfDate);
        if (!check.ok) return fail(400, 'validation_error', check.errors[0], { details: check.errors });
        readings.push(check.normalized);
      }

      const rawInspections = Array.isArray(body.inspections) ? body.inspections.slice(0, 24) : [];
      const inspections = [];
      for (const insp of rawInspections) {
        const check = validateInspectionRecord(insp, asOfDate);
        if (!check.ok) return fail(400, 'validation_error', check.errors[0], { details: check.errors });
        inspections.push(check.normalized);
      }

      const comparison = compareMeterReadingsAndBills(readings, inspections, intakeCheck.normalized.utilityType);
      const evaluation = searchAndFilterEvidenceWorkspace(
        {
          ...(body.filters || {}),
          utilityType: body.filters?.utilityType || intakeCheck.normalized.utilityType,
          jurisdiction: body.filters?.jurisdiction || intakeCheck.normalized.jurisdiction,
        },
        { sources: storedSources, asOfDate }
      );

      return res.status(200).json({
        ok: true,
        intake: intakeCheck.normalized,
        comparison,
        ...evaluation,
      });
    }

    if (method === 'POST' && path === 'submissions') {
      const pubRate = publicWriteLimiter.take(`pub:${ip}`);
      if (!pubRate.allowed) {
        res.setHeader('Retry-After', String(pubRate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many submissions from this address. Please wait before trying again.');
      }

      const storedSources = await store.listSources();
      const storedSubmissions = await store.listSubmissions();
      const storedAudit = await store.listAudit(500);
      const engine = createSourceGovernanceEngine({
        initialSources: storedSources,
        initialSubmissions: storedSubmissions,
        initialAuditLog: storedAudit,
        now,
      });

      try {
        const result = engine.submitFlagOrCorrection(body, { id: `anon:${ip}`, role: 'citizen' });
        await store.putSubmission(result.submission);
        await store.appendAudit(result.auditEntry);
        return res.status(201).json({
          ok: true,
          submission: {
            id: result.submission.id,
            sourceId: result.submission.sourceId,
            submissionType: result.submission.submissionType,
            jurisdiction: result.submission.jurisdiction,
            bindingNature: result.submission.bindingNature,
            reviewStatus: result.submission.reviewStatus,
            createdAt: result.submission.createdAt,
          },
          auditEntryId: result.auditEntry.id,
        });
      } catch (err) {
        if (err.code === 'DUPLICATE_SUBMISSION') return fail(409, 'duplicate_submission', err.message);
        if (err.code === 'PII_REJECTED') return fail(400, 'personal_data_rejected', err.message);
        if (err.code === 'INVALID_URL' || err.code === 'VALIDATION_ERROR') return fail(400, 'validation_error', err.message);
        return fail(500, 'internal_error', 'Unable to process submission.');
      }
    }

    // ---- Authenticated routes (drafts isolated per actorRef; moderation restricted to reviewers/admins) ----
    const salt = actorSalt !== undefined ? actorSalt : resolveActorSalt(env || process.env || {});
    if (!salt) {
      return fail(503, 'auth_unavailable', 'Actor isolation configuration is unavailable.');
    }

    const auth = await verifyActor(req);
    if (!auth.ok) {
      return fail(auth.status, auth.code, auth.error);
    }

    const actor = {
      id: auth.actorId,
      ref: pseudonymousActorRef(auth.actorId, salt),
      role: auth.role || 'citizen',
    };

    if (method !== 'GET') {
      const actorRate = actorWriteLimiter.take(`act:${actor.ref}`);
      if (!actorRate.allowed) {
        res.setHeader('Retry-After', String(actorRate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many write requests for this account. Wait briefly before retrying.');
      }
    }

    if (method === 'GET' && path === 'drafts') {
      const drafts = await store.listDraftsByActor(actor.ref);
      return res.status(200).json({ ok: true, drafts });
    }

    if (method === 'POST' && path === 'drafts') {
      const intakeCheck = validateUtilityCaseIntake(body.intake || {}, asOfDate);
      if (!intakeCheck.ok) {
        return fail(400, 'validation_error', intakeCheck.errors[0], { details: intakeCheck.errors });
      }

      const rawReadings = Array.isArray(body.readings) ? body.readings.slice(0, 48) : [];
      const readings = [];
      for (const r of rawReadings) {
        const check = validateMeterReadingEntry(r, asOfDate);
        if (!check.ok) return fail(400, 'validation_error', check.errors[0]);
        readings.push(check.normalized);
      }

      const rawInspections = Array.isArray(body.inspections) ? body.inspections.slice(0, 24) : [];
      const inspections = [];
      for (const insp of rawInspections) {
        const check = validateInspectionRecord(insp, asOfDate);
        if (!check.ok) return fail(400, 'validation_error', check.errors[0]);
        inspections.push(check.normalized);
      }

      const checkedItemIds = Array.isArray(body.checkedItemIds)
        ? Array.from(new Set(body.checkedItemIds.map((x) => sanitizePlainText(String(x), { maxLength: 64 })).filter(Boolean)))
        : [];

      const attachmentSummaries = Array.isArray(body.attachmentSummaries)
        ? body.attachmentSummaries.slice(0, 10).map((a) => ({
            id: sanitizePlainText(String(a.id || ''), { maxLength: 64 }),
            displayName: sanitizePlainText(String(a.displayName || 'file'), { maxLength: 100 }),
            mimeType: sanitizePlainText(String(a.mimeType || 'application/octet-stream'), { maxLength: 64 }),
            finalBytes: Number(a.finalBytes || 0),
            sha256: sanitizePlainText(String(a.sha256 || ''), { maxLength: 128 }),
          }))
        : [];

      const summaryDraft = minimizeForExternal(sanitizePlainText(String(body.summaryDraft || ''), { maxLength: 5000 }));
      const fingerprint = computeRecordFingerprint([
        actor.ref,
        intakeCheck.normalized,
        readings.map((r) => r.fingerprint),
        inspections.map((i) => i.fingerprint),
        checkedItemIds,
        attachmentSummaries.map((a) => a.sha256),
        summaryDraft,
      ]);

      const existing = await store.listDraftsByActor(actor.ref);
      const duplicate = existing.find((d) => d.fingerprint === fingerprint);
      if (duplicate) {
        return res.status(200).json({ ok: true, duplicate: true, draft: duplicate });
      }

      const draftId =
        typeof body.id === 'string' && ID_SEGMENT.test(body.id)
          ? body.id
          : computeStableId('draft', [actor.ref, fingerprint]);

      if (typeof body.id === 'string') {
        const existingById = await store.getDraft(body.id);
        if (existingById && existingById.actorRef !== actor.ref) {
          return fail(403, 'forbidden', 'You do not have permission to update another account’s draft.');
        }
      }

      const draft = {
        id: draftId,
        schemaVersion: SCHEMA_VERSION,
        actorRef: actor.ref,
        intake: intakeCheck.normalized,
        readings,
        inspections,
        checkedItemIds,
        attachmentSummaries,
        summaryDraft,
        reviewedByUser: Boolean(body.reviewedByUser),
        fingerprint,
        updatedAt: now(),
      };
      await store.putDraft(draft);
      return res.status(201).json({ ok: true, duplicate: false, draft });
    }

    if (method === 'DELETE' && rest[0] === 'drafts' && rest.length === 2) {
      const existing = await store.getDraft(rest[1]);
      if (!existing) return fail(404, 'not_found', 'Draft not found.');
      if (existing.actorRef !== actor.ref) {
        return fail(403, 'forbidden', 'You cannot delete another account’s draft.');
      }
      await store.deleteDraft(rest[1]);
      return res.status(200).json({ ok: true, deletedId: rest[1] });
    }

    if (method === 'POST' && path === 'appeals') {
      const storedSources = await store.listSources();
      const storedSubmissions = await store.listSubmissions();
      const storedAudit = await store.listAudit(500);
      const engine = createSourceGovernanceEngine({
        initialSources: storedSources,
        initialSubmissions: storedSubmissions,
        initialAuditLog: storedAudit,
        now,
      });
      try {
        const result = engine.appealModeration(actor, {
          targetKind: body.targetKind || 'submission',
          targetId: body.targetId,
          reason: body.reason,
        });
        if ((body.targetKind || 'submission') === 'submission') {
          await store.putSubmission(result.item);
        } else {
          await store.putSource(result.item);
        }
        await store.appendAudit(result.auditEntry);
        return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
      } catch (err) {
        if (err.code === 'NOT_FOUND') return fail(404, 'not_found', err.message);
        if (err.code === 'REASON_REQUIRED' || err.code === 'INVALID_STATE_TRANSITION') {
          return fail(400, 'validation_error', err.message);
        }
        return fail(500, 'internal_error', 'Unable to process appeal.');
      }
    }

    // ---- Privileged Reviewer / Admin Routes ----
    if (!MODERATION_ROLES.has(actor.role)) {
      return fail(403, 'forbidden', 'Reviewer or administrator role is required.');
    }

    const storedSources = await store.listSources();
    const storedSubmissions = await store.listSubmissions();
    const storedAudit = await store.listAudit(500);
    const engine = createSourceGovernanceEngine({
      initialSources: storedSources,
      initialSubmissions: storedSubmissions,
      initialAuditLog: storedAudit,
      now,
    });

    if (method === 'GET' && path === 'review-queue') {
      return res.status(200).json({ ok: true, ...engine.listQueue(actor) });
    }

    if (method === 'GET' && path === 'audit') {
      const limit = Number.parseInt(query.limit || '100', 10);
      const entries = engine.getAuditLog(actor);
      return res.status(200).json({
        ok: true,
        audit: entries.slice(-Math.max(1, Math.min(500, Number.isFinite(limit) ? limit : 100))),
      });
    }

    if (method === 'POST' && rest[0] === 'review-queue' && rest.length === 3 && rest[2] === 'decide') {
      try {
        const result = engine.moderateItem(actor, {
          targetKind: body.targetKind || 'source',
          targetId: rest[1],
          decision: body.decision,
          reason: body.reason,
          correctedFields: body.correctedFields || {},
        });
        if ((body.targetKind || 'source') === 'submission') {
          await store.putSubmission(result.item);
        } else {
          await store.putSource(result.item);
        }
        await store.appendAudit(result.auditEntry);
        return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
      } catch (err) {
        if (err.code === 'NOT_FOUND') return fail(404, 'not_found', err.message);
        if (err.code === 'FORBIDDEN') return fail(403, 'forbidden', err.message);
        if (['INVALID_DECISION', 'REASON_REQUIRED', 'PII_REJECTED', 'INVALID_URL'].includes(err.code)) {
          return fail(400, 'validation_error', err.message);
        }
        return fail(500, 'internal_error', 'Unable to moderate item.');
      }
    }

    return fail(404, 'not_found', 'Endpoint not found.');
  };
}

export default createUtilityMeterEvidenceHandler();

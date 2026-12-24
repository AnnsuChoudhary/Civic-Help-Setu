/* global process */
/**
 * api/_lib/handlers/data-quality-lineage.js
 *
 * Backend API for Public Civic Data Quality, Correction Request and
 * Dataset Version Lineage Portal (#4906).
 *
 * Public (no sign-in required; rate-limited; PII & raw bytes rejected):
 *   GET  /api/data-quality-lineage                     health, storage status & non-endorsement policy
 *   GET  /api/data-quality-lineage/datasets            list registered datasets & provenance metadata
 *   GET  /api/data-quality-lineage/datasets/:id/versions immutable version lineage & checksum verification
 *   POST /api/data-quality-lineage/datasets            register new dataset metadata + initial immutable snapshot
 *   POST /api/data-quality-lineage/datasets/:id/versions append new immutable successor version (blocks mutation)
 *   POST /api/data-quality-lineage/validate            run reproducible validation checks (missingness, duplicates, range, drift)
 *   POST /api/data-quality-lineage/compare             compare two immutable dataset versions
 *   GET  /api/data-quality-lineage/corrections         list public correction-request status records
 *   POST /api/data-quality-lineage/corrections         submit correction request addressed to publishing authority
 *
 * Authenticated Citizen / Reviewer (strictly isolated by pseudonymous actorRef):
 *   GET    /api/data-quality-lineage/drafts            list caller's private correction preparation drafts
 *   GET    /api/data-quality-lineage/drafts/:id        read caller's draft (403 for other accounts)
 *   POST   /api/data-quality-lineage/drafts            save caller's private draft
 *   DELETE /api/data-quality-lineage/drafts/:id        delete caller's draft (403 for other accounts)
 *   POST   /api/data-quality-lineage/appeals           appeal rejected/needs_correction item
 *
 * Privileged Reviewer / Admin ONLY (server-verified from Clerk publicMetadata):
 *   GET  /api/data-quality-lineage/review-queue             inspect dataset & correction moderation queue
 *   POST /api/data-quality-lineage/review-queue/:id/decide  approve | needs_correction | rejected | resolved_updated
 *   GET  /api/data-quality-lineage/audit                    inspect hash-chained PII-scrubbed audit log
 */

import { createHash } from 'node:crypto';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  CORRECTION_REQUEST_STATUSES,
  DEFAULT_REFERENCE_DATE,
  NON_MODIFICATION_NOTICE,
  SCHEMA_VERSION,
  SOURCE_SCHEMA_VERSION,
  appendImmutableDatasetVersion,
  compareDatasetVersions,
  computeStableId,
  createDataQualityGovernanceEngine,
  hasForbiddenDataQualityPII,
  projectPublicCorrectionRequests,
  runValidationChecks,
  searchAndFilterDatasets,
  sha256HexSync,
  validateCorrectionPreparation,
  validateDatasetRegistration,
  verifyVersionIntegrity,
} from '../../../src/services/dataQualityPortalService.js';
import {
  getProductionDataQualityPortalStore,
  isDeployedEnv,
} from '../dataQualityPortalStore.js';
import { minimizeForExternal } from '../../../src/utils/dataMinimization.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

export const SERVICE_NAME = 'data-quality-lineage';
const MAX_BODY_CHARS = 32000;
const ID_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,100}$/;
const DEV_ACTOR_SALT = 'data-quality-portal-dev-salt-not-prod';
const MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);
const RAW_DATA_URL_RE = /^data:[a-z0-9/+.-]+;base64,/i;

const defaultReadLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const defaultPublicWriteLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const defaultActorWriteLimiter = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

export function resolveDataQualityRole(publicMetadata) {
  const customRole =
    typeof publicMetadata?.dataQualityRole === 'string'
      ? publicMetadata.dataQualityRole.trim().toLowerCase()
      : '';
  if (MODERATION_ROLES.has(customRole)) return customRole;
  return resolveRole(publicMetadata) === 'admin' ? 'admin' : 'citizen';
}

export function resolveActorSalt(env = process.env || {}) {
  const salt = env.DATA_QUALITY_ACTOR_SALT;
  if (typeof salt === 'string' && salt.length >= 16) return salt;
  return isDeployedEnv(env) ? null : DEV_ACTOR_SALT;
}

export function pseudonymousActorRef(actorId, salt) {
  return `dqp-${createHash('sha256').update(`${salt}|${String(actorId)}`).digest('hex').slice(0, 24)}`;
}

export async function defaultVerifyDataQualityActor(req) {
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
      role: resolveDataQualityRole(user?.publicMetadata),
    };
  } catch {
    return { ok: false, status: 401, code: 'unauthenticated', error: 'Invalid or expired sign-in.' };
  }
}

function parseBody(body, max = MAX_BODY_CHARS) {
  if (body === undefined || body === null) return { value: {} };
  if (typeof body === 'string') {
    if (body.length > max) return { tooLarge: true };
    if (!body.trim()) return { value: {} };
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? { value: parsed }
        : { invalid: true };
    } catch {
      return { invalid: true };
    }
  }
  if (typeof body !== 'object' || Array.isArray(body)) return { invalid: true };
  if (JSON.stringify(body).length > max) return { tooLarge: true };
  return { value: body };
}

function splitSegments(req) {
  const urlPath = String(req.url || '/').split('?')[0];
  const rawParts = urlPath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (rawParts[0] === 'api' && rawParts[1] === SERVICE_NAME) {
    return rawParts.slice(2);
  }
  if (rawParts[0] === SERVICE_NAME) {
    return rawParts.slice(1);
  }
  if (Array.isArray(req.query?.path)) {
    const q = req.query.path;
    return q[0] === SERVICE_NAME ? q.slice(1) : q;
  }
  return null;
}

function containsRawBytesOrDataUrl(payload) {
  if (payload === null || payload === undefined) return false;
  if (typeof payload === 'string') return RAW_DATA_URL_RE.test(payload.trim());
  if (Array.isArray(payload)) return payload.some((item) => containsRawBytesOrDataUrl(item));
  if (typeof payload === 'object') {
    return Object.entries(payload).some(([k, v]) => {
      if (k === 'bytes' && v !== null && v !== undefined) return true;
      return containsRawBytesOrDataUrl(v);
    });
  }
  return false;
}

export function createDataQualityLineageHandler({
  verifyActor = defaultVerifyDataQualityActor,
  getStore = () => getProductionDataQualityPortalStore(),
  readLimiter = defaultReadLimiter,
  publicWriteLimiter = defaultPublicWriteLimiter,
  actorWriteLimiter = defaultActorWriteLimiter,
  actorSalt,
  env = process.env,
  now = () => new Date().toISOString(),
  asOfDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fail = (status, code, message, extra = {}) =>
      res.status(status).json({ ok: false, error: message, code, ...extra });

    const segments = splitSegments(req);
    if (segments === null) {
      return fail(404, 'not_found', 'Route not found.');
    }
    if (segments.some((s) => !ID_SEGMENT.test(s))) {
      return fail(400, 'invalid_path', 'Invalid identifier in request path.');
    }

    const method = (req.method || 'GET').toUpperCase();
    if (!['GET', 'POST', 'DELETE', 'HEAD', 'OPTIONS'].includes(method)) {
      return fail(405, 'method_not_allowed', 'Unsupported HTTP method.');
    }
    if (method === 'OPTIONS') return res.status(204).end?.() || res.status(204).json({});
    if (method === 'HEAD') return res.status(200).end?.() || res.status(200).json({});

    const callerIp = clientKey(req);
    if (method === 'GET') {
      const rate = readLimiter.take(`read:${callerIp}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many read requests. Please wait briefly.');
      }
    }

    const store = await getStore();
    if (!store) {
      return fail(503, 'storage_unavailable', 'Data quality storage backend is currently unavailable.');
    }

    const path = segments.join('/');
    const query = req.query || {};

    if (method === 'GET' && path === '') {
      return res.status(200).json({
        ok: true,
        service: SERVICE_NAME,
        schemaVersion: SCHEMA_VERSION,
        sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
        storageKind: store.kind,
        persistent: Boolean(store.persistent),
        nonModificationNotice: NON_MODIFICATION_NOTICE,
      });
    }

    if (method === 'GET' && path === 'datasets') {
      const datasets = await store.listDatasets();
      const filtered = searchAndFilterDatasets(datasets, {
        query: query.q || '',
        licence: query.licence || 'all',
        frequency: query.frequency || 'all',
        reviewStatus: query.reviewStatus || 'all',
        sortBy: query.sortBy || 'retrieved_desc',
      });
      return res.status(200).json({
        ok: true,
        datasets: filtered,
        nonModificationNotice: NON_MODIFICATION_NOTICE,
      });
    }

    if (method === 'GET' && segments[0] === 'datasets' && segments[2] === 'versions' && segments.length === 3) {
      const dataset = await store.getDataset(segments[1]);
      if (!dataset) return fail(404, 'not_found', 'Dataset not found.');
      const versions = (dataset.versions || []).map((v) => ({
        ...v,
        integrity: verifyVersionIntegrity(v),
      }));
      return res.status(200).json({
        ok: true,
        datasetId: dataset.id,
        title: dataset.title,
        currentVersionId: dataset.currentVersionId,
        versions,
      });
    }

    if (method === 'GET' && path === 'corrections') {
      const corrections = await store.listCorrections();
      return res.status(200).json({
        ok: true,
        corrections: projectPublicCorrectionRequests(corrections),
      });
    }

    let body = {};
    if (method === 'POST') {
      const parsed = parseBody(req.body);
      if (parsed.tooLarge) return fail(413, 'payload_too_large', 'Request payload exceeds maximum allowed size.');
      if (parsed.invalid) return fail(400, 'invalid_json', 'Request body must be a JSON object.');
      body = parsed.value;
      if (containsRawBytesOrDataUrl(body)) {
        return fail(400, 'raw_bytes_rejected', 'Raw binary files or base64 data URLs are not accepted by the API.');
      }
      if (hasForbiddenDataQualityPII(body)) {
        return fail(400, 'pii_rejected', 'Personal identifiers (Aadhaar, PAN, phone, email, IFSC, or tokens) are prohibited.');
      }
    }

    if (method === 'POST' && path === 'validate') {
      const datasets = await store.listDatasets();
      const dataset = datasets.find((d) => d.id === body.datasetId);
      if (!dataset) return fail(404, 'not_found', 'Dataset not found for validation.');
      try {
        const report = runValidationChecks(
          dataset,
          body.versionId || dataset.currentVersionId,
          body.ruleConfig || {},
          body.baselineVersionId || null
        );
        return res.status(200).json({ ok: true, report });
      } catch (err) {
        return fail(400, 'validation_error', err.message || 'Could not execute validation checks.');
      }
    }

    if (method === 'POST' && path === 'compare') {
      const datasets = await store.listDatasets();
      const dataset = datasets.find((d) => d.id === body.datasetId);
      if (!dataset) return fail(404, 'not_found', 'Dataset not found for comparison.');
      try {
        const comparison = compareDatasetVersions(dataset, body.versionIdA, body.versionIdB);
        return res.status(200).json({ ok: true, comparison });
      } catch (err) {
        return fail(400, 'validation_error', err.message || 'Could not compare versions.');
      }
    }

    // Rate limit public write routes
    const isPublicWriteRoute =
      method === 'POST' &&
      (path === 'datasets' ||
        path === 'corrections' ||
        (segments[0] === 'datasets' && segments[2] === 'versions' && segments.length === 3));

    if (isPublicWriteRoute) {
      const writeRate = publicWriteLimiter.take(`pubwrite:${callerIp}`);
      if (!writeRate.allowed) {
        res.setHeader('Retry-After', String(writeRate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many public submissions. Please wait briefly.');
      }
    }

    if (method === 'POST' && path === 'datasets') {
      const reg = validateDatasetRegistration(body, asOfDate);
      if (!reg.ok) {
        return fail(400, 'validation_error', reg.errors[0], { details: reg.errors });
      }
      const existing = await store.getDataset(reg.dataset.id);
      if (existing) {
        return fail(409, 'duplicate_dataset', 'A dataset with this identifier already exists. Append a new version instead.');
      }
      await store.putDataset(reg.dataset);
      return res.status(201).json({ ok: true, dataset: reg.dataset });
    }

    if (method === 'POST' && segments[0] === 'datasets' && segments[2] === 'versions' && segments.length === 3) {
      const dataset = await store.getDataset(segments[1]);
      if (!dataset) return fail(404, 'not_found', 'Dataset not found.');
      try {
        const appended = appendImmutableDatasetVersion(dataset, body, asOfDate);
        await store.putDataset(appended.dataset);
        return res.status(201).json({ ok: true, dataset: appended.dataset, version: appended.version });
      } catch (err) {
        if (err.code === 'ERR_IMMUTABLE_VERSION') {
          return fail(409, 'immutable_version_conflict', err.message);
        }
        return fail(400, 'validation_error', err.message || 'Unable to publish new dataset version.');
      }
    }

    if (method === 'POST' && path === 'corrections') {
      const datasets = await store.listDatasets();
      const check = validateCorrectionPreparation(body, datasets);
      if (!check.ok) {
        return fail(400, 'validation_error', check.errors[0], { details: check.errors });
      }
      const existing = await store.listCorrections();
      const fingerprint = sha256HexSync(
        `${check.normalized.datasetId}|${check.normalized.versionId}|${check.normalized.issueCategory}|${check.normalized.summary}`
      );
      const dup = existing.find(
        (c) =>
          sha256HexSync(`${c.datasetId}|${c.versionId}|${c.issueCategory}|${c.summary}`) === fingerprint
      );
      if (dup) {
        return res.status(409, 'duplicate_correction_request', 'An identical correction request is already recorded.', {
          existingId: dup.id,
        });
      }

      const timestamp = now();
      const created = {
        id: computeStableId('dqcr', `${fingerprint}|${timestamp}`),
        ...check.normalized,
        status: CORRECTION_REQUEST_STATUSES.SUBMITTED,
        submittedAt: timestamp,
        updatedAt: timestamp,
        statusNote: 'Correction preparation recorded and addressed to publishing authority.',
      };
      await store.putCorrection(created);
      return res.status(201).json({ ok: true, correction: created });
    }

    // ---- Authenticated Actor Routes ----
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
        return fail(429, 'rate_limited', 'Too many write requests for this account. Please wait briefly.');
      }
    }

    if (method === 'GET' && path === 'drafts') {
      const drafts = await store.listDraftsByActor(actor.ref);
      return res.status(200).json({ ok: true, drafts });
    }

    if (method === 'GET' && segments[0] === 'drafts' && segments.length === 2) {
      const existing = await store.getDraft(segments[1]);
      if (!existing) return fail(404, 'not_found', 'Draft not found.');
      if (existing.actorRef !== actor.ref) {
        return fail(403, 'forbidden', 'You do not have permission to view another account’s draft.');
      }
      return res.status(200).json({ ok: true, draft: existing });
    }

    if (method === 'POST' && path === 'drafts') {
      const datasets = await store.listDatasets();
      const check = validateCorrectionPreparation(body.correction || {}, datasets);
      if (!check.ok) {
        return fail(400, 'validation_error', check.errors[0], { details: check.errors });
      }
      const summaryDraft = minimizeForExternal(
        sanitizePlainText(String(body.summaryDraft || ''), { max: 8000 })
      );
      const fingerprint = sha256HexSync(`${actor.ref}|${JSON.stringify(check.normalized)}|${summaryDraft}`);
      const existingDrafts = await store.listDraftsByActor(actor.ref);
      const duplicate = existingDrafts.find((d) => d.fingerprint === fingerprint);
      if (duplicate) {
        return res.status(200).json({ ok: true, duplicate: true, draft: duplicate });
      }

      const draftId =
        typeof body.id === 'string' && ID_SEGMENT.test(body.id)
          ? body.id
          : computeStableId('dqdraft', `${actor.ref}|${fingerprint}`);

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
        correction: check.normalized,
        summaryDraft,
        reviewedByUser: Boolean(body.reviewedByUser),
        fingerprint,
        updatedAt: now(),
      };
      await store.putDraft(draft);
      return res.status(201).json({ ok: true, duplicate: false, draft });
    }

    if (method === 'DELETE' && segments[0] === 'drafts' && segments.length === 2) {
      const existing = await store.getDraft(segments[1]);
      if (!existing) return fail(404, 'not_found', 'Draft not found.');
      if (existing.actorRef !== actor.ref) {
        return fail(403, 'forbidden', 'You cannot delete another account’s draft.');
      }
      await store.deleteDraft(segments[1]);
      return res.status(200).json({ ok: true, deletedId: segments[1] });
    }

    if (method === 'POST' && path === 'appeals') {
      const [storedDatasets, storedCorrections] = await Promise.all([
        store.listDatasets(),
        store.listCorrections(),
      ]);
      const engine = createDataQualityGovernanceEngine({
        initialDatasets: storedDatasets,
        initialCorrections: storedCorrections,
      });
      try {
        const targetKind = body.targetKind || 'dataset';
        const result = engine.appealModeration(actor, {
          targetKind,
          targetId: body.targetId,
          reason: body.reason,
        });
        if (targetKind === 'correction_request') {
          await store.putCorrection(result.item);
        } else {
          await store.putDataset(result.item);
        }
        await store.appendAudit(result.audit);
        return res.status(200).json({ ok: true, item: result.item, auditEntry: result.audit });
      } catch (err) {
        if (err.code === 'NOT_FOUND') return fail(404, 'not_found', err.message);
        if (['VALIDATION_ERROR', 'INVALID_STATE_TRANSITION'].includes(err.code)) {
          return fail(400, 'validation_error', err.message);
        }
        return fail(500, 'internal_error', 'Unable to process appeal.');
      }
    }

    // ---- Privileged Reviewer / Admin Routes ----
    if (!MODERATION_ROLES.has(actor.role)) {
      return fail(403, 'forbidden', 'Reviewer or administrator role is required.');
    }

    const [storedDatasets, storedCorrections, storedAudit] = await Promise.all([
      store.listDatasets(),
      store.listCorrections(),
      store.listAudit(500),
    ]);
    const engine = createDataQualityGovernanceEngine({
      initialDatasets: storedDatasets,
      initialCorrections: storedCorrections,
    });

    if (method === 'GET' && path === 'review-queue') {
      return res.status(200).json({ ok: true, ...engine.getReviewQueue(actor) });
    }

    if (method === 'GET' && path === 'audit') {
      const limit = Number.parseInt(query.limit || '100', 10);
      const safeLimit = Math.max(1, Math.min(500, Number.isFinite(limit) ? limit : 100));
      return res.status(200).json({
        ok: true,
        audit: storedAudit.slice(-safeLimit),
      });
    }

    if (method === 'POST' && segments[0] === 'review-queue' && segments.length === 3 && segments[2] === 'decide') {
      try {
        const targetKind = body.targetKind || 'dataset';
        const result = engine.moderateItem(actor, {
          targetKind,
          targetId: segments[1],
          decision: body.decision,
          reason: body.reason,
        });
        if (targetKind === 'correction_request') {
          await store.putCorrection(result.item);
        } else {
          await store.putDataset(result.item);
        }
        await store.appendAudit(result.audit);
        return res.status(200).json({ ok: true, item: result.item, auditEntry: result.audit });
      } catch (err) {
        if (err.code === 'CONFLICT') return fail(409, 'conflict', err.message);
        if (err.code === 'VALIDATION_ERROR') return fail(400, 'validation_error', err.message);
        if (String(err.message || '').includes('not found')) return fail(404, 'not_found', err.message);
        return fail(400, 'validation_error', err.message || 'Unable to moderate item.');
      }
    }

    return fail(404, 'not_found', 'Endpoint not found.');
  };
}

export default createDataQualityLineageHandler();

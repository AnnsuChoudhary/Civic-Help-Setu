/* global process */
/**
 * api/_lib/handlers/community-hall-dispute.js
 *
 * Backend API for Public Community Hall Booking, Fee and Cancellation Dispute Assistant (#4347).
 *
 * Public (rate-limited; zero registration required; zero personal data accepted):
 *   GET  /api/community-hall-dispute               health & schema versions
 *   GET  /api/community-hall-dispute/sources       monitored sources (with stale/conflict/missing flags)
 *   POST /api/community-hall-dispute/evaluate      stateless booking/fee/cancellation evaluation
 *   POST /api/community-hall-dispute/submissions   submit source correction/staleness flag (honeypot + dedup)
 *
 * Signed-in Citizen / Reviewer (strictly isolated by pseudonymous actorRef):
 *   GET    /api/community-hall-dispute/drafts      list only caller's private drafts
 *   POST   /api/community-hall-dispute/drafts      save private draft (duplicate & PII protected; no binaries)
 *   DELETE /api/community-hall-dispute/drafts/:id  delete caller's own draft (403 across accounts)
 *   POST   /api/community-hall-dispute/appeals     appeal a rejected or needs_correction item
 *
 * Privileged Reviewer / Admin ONLY (backend-verified from Clerk publicMetadata):
 *   GET  /api/community-hall-dispute/review-queue            inspect sources & submissions queue
 *   POST /api/community-hall-dispute/sources/ingest          ingest validated new source (duplicate protected)
 *   POST /api/community-hall-dispute/review-queue/:id/decide approve | needs_correction | rejected | retired
 *   GET  /api/community-hall-dispute/audit                   read hash-chained moderation audit log
 */

import { createHash } from 'node:crypto';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  DEFAULT_REFERENCE_DATE,
  SCHEMA_VERSION,
  SOURCE_SCHEMA_VERSION,
  analyzeCommunityHallDispute,
  computeRecordFingerprint,
  computeStableId,
  createSourceGovernanceEngine,
  hasForbiddenCommunityHallPII,
  neutralizeObservationText,
  projectPublicSources,
  searchAndFilterSources,
  validateCaseIntake,
} from '../../../src/services/communityHallDisputeService.js';
import {
  getProductionCommunityHallStore,
  isDeployedEnv,
} from '../communityHallDisputeStore.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

export const SERVICE_NAME = 'community-hall-dispute';
const MAX_BODY_CHARS = 24000;
const ID_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,80}$/;
const DEV_ACTOR_SALT = 'community-hall-dispute-dev-salt-not-for-prod';
const MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);

const defaultReadLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const defaultPublicWriteLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const defaultActorWriteLimiter = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

export function resolveCommunityHallRole(publicMetadata) {
  const customRole =
    typeof publicMetadata?.communityHallRole === 'string'
      ? publicMetadata.communityHallRole.trim().toLowerCase()
      : '';
  if (MODERATION_ROLES.has(customRole)) return customRole;
  return resolveRole(publicMetadata) === 'admin' ? 'admin' : 'citizen';
}

export function resolveActorSalt(env = process.env || {}) {
  const salt = env.COMMUNITY_HALL_DISPUTE_SALT;
  if (typeof salt === 'string' && salt.length >= 16) return salt;
  return isDeployedEnv(env) ? null : DEV_ACTOR_SALT;
}

export function pseudonymousActorRef(actorId, salt) {
  return `chd-${createHash('sha256').update(`${salt}|${String(actorId)}`).digest('hex').slice(0, 24)}`;
}

export async function defaultVerifyCommunityHallActor(req) {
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
      role: resolveCommunityHallRole(user?.publicMetadata),
    };
  } catch {
    return { ok: false, status: 401, code: 'unauthenticated', error: 'Invalid or expired sign-in.' };
  }
}

function parseBody(rawBody, max = MAX_BODY_CHARS) {
  if (rawBody === undefined || rawBody === null || rawBody === '') {
    return { value: {}, tooLarge: false, invalid: false };
  }
  if (typeof rawBody === 'string') {
    if (rawBody.length > max) return { value: null, tooLarge: true, invalid: false };
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { value: null, tooLarge: false, invalid: true };
      }
      return { value: parsed, tooLarge: false, invalid: false };
    } catch {
      return { value: null, tooLarge: false, invalid: true };
    }
  }
  if (typeof rawBody === 'object' && !Array.isArray(rawBody)) {
    if (JSON.stringify(rawBody).length > max) return { value: null, tooLarge: true, invalid: false };
    return { value: rawBody, tooLarge: false, invalid: false };
  }
  return { value: null, tooLarge: false, invalid: true };
}

function getRouteParts(req) {
  const pathUrl = (req.url || '/').split('?')[0];
  const stripped = pathUrl
    .replace(/^\/api\/(?:v\d+\/)?community-hall-dispute\/?/, '')
    .replace(/^\/+|\/+$/g, '');
  if (!stripped) return [];
  return stripped.split('/').filter(Boolean);
}

function getQueryParams(req) {
  const query = { ...(req.query || {}) };
  const rawUrl = req.url || '';
  const qIndex = rawUrl.indexOf('?');
  if (qIndex >= 0) {
    const sp = new URLSearchParams(rawUrl.slice(qIndex + 1));
    for (const [k, v] of sp.entries()) {
      if (!(k in query)) query[k] = v;
    }
  }
  return query;
}

function hasRawBinaryUpload(body) {
  const text = JSON.stringify(body || {});
  return /data:(?:image|application)\//i.test(text) || Array.isArray(body?.bytes);
}

export function createCommunityHallDisputeHandler({
  verifyActor = defaultVerifyCommunityHallActor,
  getStore = () => getProductionCommunityHallStore(),
  readLimiter = defaultReadLimiter,
  publicWriteLimiter = defaultPublicWriteLimiter,
  actorWriteLimiter = defaultActorWriteLimiter,
  actorSalt,
  now = () => new Date().toISOString(),
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  return async function handle(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    const rest = getRouteParts(req);
    const query = getQueryParams(req);
    const ip = clientKey(req.headers || {}) || 'anon-local';

    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fail = (status, code, error, extra = {}) =>
      res.status(status).json({ ok: false, code, error, ...extra });

    if (method === 'GET') {
      const readVerdict = readLimiter.take(`read:${ip}`);
      if (!readVerdict.allowed) {
        res.setHeader('Retry-After', String(readVerdict.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many requests. Please wait before retrying.');
      }
    }

    if (!['GET', 'POST', 'DELETE'].includes(method)) {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return fail(405, 'method_not_allowed', 'Method not allowed.');
    }

    if (rest.length > 4 || rest.some((s) => !ID_SEGMENT.test(s))) {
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
        storage: store
          ? { kind: store.kind || 'custom', persistent: Boolean(store.persistent) }
          : { kind: 'unavailable', persistent: false },
        versions: { schema: SCHEMA_VERSION, sourceSchema: SOURCE_SCHEMA_VERSION },
      });
    }

    let body = {};
    if (method === 'POST') {
      const parsed = parseBody(req.body);
      if (parsed.tooLarge) return fail(413, 'body_too_large', 'Request body is too large.');
      if (parsed.invalid) return fail(400, 'invalid_body', 'Request body must be a JSON object.');
      body = parsed.value;
      if (hasRawBinaryUpload(body)) {
        return fail(
          400,
          'binary_upload_rejected',
          'Raw file binaries are stripped locally in the browser and never stored on the server.'
        );
      }
      if (hasForbiddenCommunityHallPII(body)) {
        return fail(
          400,
          'personal_data_rejected',
          'Personal identifiers (Aadhaar, PAN, phone numbers, emails, IFSC/bank accounts, UPI IDs, OTPs, or tokens) are not accepted.'
        );
      }
    }

    if (!store) {
      return fail(503, 'storage_unavailable', 'Persistent storage is unavailable. Nothing was saved.');
    }

    const path = rest.join('/');

    // ---- Public Endpoints (No Registration Required) ----
    if (method === 'GET' && path === 'sources') {
      const storedSources = await store.listSources();
      const storedSubmissions = await store.listSubmissions();
      const projected = projectPublicSources(storedSources, storedSubmissions, referenceDate);
      const searchResult = searchAndFilterSources(
        projected,
        {
          query: query.q || '',
          jurisdiction: query.jurisdiction || 'All',
          placeQuery: query.place || '',
          authorityLevel: query.authorityLevel || 'all',
          bindingNature: query.bindingNature || 'all',
          reviewStatus: query.reviewStatus || 'all',
          issuedFrom: query.issuedFrom || '',
          issuedTo: query.issuedTo || '',
          attentionFilter: query.attention || 'all',
          sortBy: query.sortBy || 'relevance',
        },
        referenceDate
      );

      const compact = query.compact === '1';
      const sources = compact
        ? searchResult.items.map((s) => ({
            id: s.id,
            sourceName: s.sourceName,
            authority: s.authority,
            authorityLevel: s.authorityLevel,
            jurisdiction: s.jurisdiction,
            url: s.url,
            issueDate: s.issueDate,
            lastCheckedAt: s.lastCheckedAt,
            reviewStatus: s.reviewStatus,
            bindingNature: s.bindingNature,
            isStale: s.isStale,
            hasConflict: s.hasConflict,
            hasMissingFields: s.hasMissingFields,
            matchReasons: s.matchReasons,
          }))
        : searchResult.items;

      return res.status(200).json({
        ok: true,
        compact,
        totalCount: searchResult.totalCount,
        filteredCount: searchResult.filteredCount,
        orderingExplanation: searchResult.orderingExplanation,
        sources,
      });
    }

    if (method === 'POST' && path === 'evaluate') {
      const writeVerdict = publicWriteLimiter.take(`eval:${ip}`);
      if (!writeVerdict.allowed) {
        res.setHeader('Retry-After', String(writeVerdict.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many evaluation requests. Please wait.');
      }

      const intake = body.intake && typeof body.intake === 'object' ? body.intake : body;
      const storedSources = await store.listSources();
      const analysis = analyzeCommunityHallDispute(intake, referenceDate, storedSources);
      if (!analysis.ok) {
        return fail(400, 'invalid_intake', analysis.validation.errors[0] || 'Invalid booking/dispute inputs.', {
          fieldErrors: analysis.validation.fieldErrors,
          errors: analysis.validation.errors,
        });
      }
      return res.status(200).json({ ok: true, analysis });
    }

    if (method === 'POST' && path === 'submissions') {
      const writeVerdict = publicWriteLimiter.take(`sub:${ip}`);
      if (!writeVerdict.allowed) {
        res.setHeader('Retry-After', String(writeVerdict.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many public submissions. Please wait before retrying.');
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

      const result = engine.submitCorrectionFlag(body);
      if (!result.ok) {
        const status = result.code === 'duplicate_submission' ? 409 : 400;
        return fail(status, result.code, result.error);
      }

      await store.putSubmission(result.submission);
      if (result.auditEntry) {
        await store.appendAudit(result.auditEntry);
      }
      return res.status(201).json({
        ok: true,
        submission: {
          id: result.submission.id,
          sourceId: result.submission.sourceId,
          reviewStatus: result.submission.reviewStatus,
          submittedAt: result.submission.submittedAt,
        },
        message: 'Correction flag queued for moderator verification. No official portal claim was submitted.',
      });
    }

    // ---- Authenticated Routes (Citizen & Reviewer/Admin) ----
    res.setHeader('Cache-Control', 'no-store');
    const actor = await verifyActor(req);
    if (!actor.ok) {
      return fail(actor.status || 401, actor.code || 'unauthenticated', actor.error || 'Authentication required.');
    }

    const effectiveSalt = actorSalt || resolveActorSalt();
    if (!effectiveSalt) {
      return fail(503, 'config_error', 'Server pseudonymization configuration is incomplete.');
    }

    const actorRef = pseudonymousActorRef(actor.actorId, effectiveSalt);

    if (method !== 'GET') {
      const actorVerdict = actorWriteLimiter.take(`actor:${actorRef}`);
      if (!actorVerdict.allowed) {
        res.setHeader('Retry-After', String(actorVerdict.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many account actions. Please wait.');
      }
    }

    if (method === 'GET' && path === 'drafts') {
      const drafts = await store.listDraftsByActor(actorRef);
      return res.status(200).json({ ok: true, drafts });
    }

    if (method === 'POST' && path === 'drafts') {
      const intakeCheck = validateCaseIntake(body.intake || {}, referenceDate);
      if (!intakeCheck.ok) {
        return fail(400, 'invalid_intake', intakeCheck.errors[0] || 'Invalid draft intake.', {
          fieldErrors: intakeCheck.fieldErrors,
        });
      }

      const checkedChecklistIds = Array.isArray(body.checkedChecklistIds)
        ? [...new Set(body.checkedChecklistIds.filter((x) => typeof x === 'string'))].slice(0, 20)
        : [];
      const attachmentSummaries = Array.isArray(body.attachmentSummaries)
        ? body.attachmentSummaries.slice(0, 10).map((a) => ({
            id: sanitizePlainText(a.id || '', { max: 40, multiline: false }),
            displayName: sanitizePlainText(a.displayName || 'document', { max: 120, multiline: false }),
            mime: sanitizePlainText(a.mime || 'application/octet-stream', { max: 60, multiline: false }),
            finalBytes: Number(a.finalBytes) || 0,
            sha256: sanitizePlainText(a.sha256 || '', { max: 64, multiline: false }),
            removed: Array.isArray(a.removed) ? a.removed.map((r) => sanitizePlainText(r, { max: 40 })) : [],
            preparedAt: sanitizePlainText(a.preparedAt || '', { max: 30, multiline: false }),
          }))
        : [];
      const summaryDraftText = neutralizeObservationText(body.summaryDraftText || '');

      const fingerprint = computeRecordFingerprint({
        actorRef,
        intake: body.intake,
        checkedChecklistIds,
        summaryDraftText,
      });

      const existing = await store.listDraftsByActor(actorRef);
      const duplicate = existing.find((d) => d.fingerprint === fingerprint);
      if (duplicate) {
        return res.status(200).json({ ok: true, duplicate: true, draft: duplicate });
      }

      const draftId =
        typeof body.id === 'string' && ID_SEGMENT.test(body.id.trim())
          ? body.id.trim()
          : computeStableId('chd', { actorRef, fingerprint, created: now() });

      const draft = {
        id: draftId,
        schemaVersion: SCHEMA_VERSION,
        actorRef,
        intake: body.intake,
        checkedChecklistIds,
        attachmentSummaries,
        summaryDraftText,
        userReviewedSummary: Boolean(body.userReviewedSummary),
        fingerprint,
        updatedAt: now(),
      };

      await store.putDraft(draft);
      return res.status(201).json({ ok: true, duplicate: false, draft });
    }

    if (method === 'DELETE' && rest[0] === 'drafts' && rest.length === 2) {
      const existing = await store.getDraft(rest[1]);
      if (!existing) return fail(404, 'not_found', 'Draft not found.');
      if (existing.actorRef !== actorRef) {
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

      const result = engine.appealItem(body.targetId, {
        reason: body.reason || body.rationale,
        evidenceUrl: body.evidenceUrl || '',
        actorId: actorRef,
      });
      if (!result.ok) {
        const status = result.code === 'not_found' ? 404 : 400;
        return fail(status, result.code, result.error);
      }

      if (result.item.authorityLevel && result.item.sourceName) {
        await store.putSource(result.item);
      } else {
        await store.putSubmission(result.item);
      }
      if (result.auditEntry) {
        await store.appendAudit(result.auditEntry);
      }
      return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
    }

    // ---- Privileged Moderation & Audit Routes ----
    if (!MODERATION_ROLES.has(actor.role)) {
      return fail(403, 'forbidden', 'Reviewer or administrator role is required for moderation and audit actions.');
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
      return res.status(200).json({ ok: true, ...engine.getReviewQueue() });
    }

    if (method === 'GET' && path === 'audit') {
      const limit = Number.parseInt(query.limit || '100', 10);
      const entries = engine.getAuditLog();
      return res.status(200).json({
        ok: true,
        audit: entries.slice(-Math.max(1, Math.min(500, Number.isFinite(limit) ? limit : 100))),
      });
    }

    if (method === 'POST' && path === 'sources/ingest') {
      const result = engine.ingestSource(body, { actorId: actorRef });
      if (!result.ok) {
        const status = result.code === 'duplicate_source' ? 409 : 400;
        return fail(status, result.code, result.error || result.errors?.[0], { details: result.errors });
      }
      await store.putSource(result.source);
      if (result.auditEntry) {
        await store.appendAudit(result.auditEntry);
      }
      return res.status(201).json({ ok: true, source: result.source });
    }

    if (method === 'POST' && rest[0] === 'review-queue' && rest.length === 3 && rest[2] === 'decide') {
      const result = engine.reviewItem(rest[1], {
        nextStatus: body.nextStatus || body.decision,
        reason: body.reason,
        actorId: actorRef,
        actorRole: actor.role,
      });
      if (!result.ok) {
        const status = result.code === 'not_found' ? 404 : 400;
        return fail(status, result.code, result.error);
      }

      if (result.item.authorityLevel && result.item.sourceName) {
        await store.putSource(result.item);
      } else {
        await store.putSubmission(result.item);
      }
      if (result.auditEntry) {
        await store.appendAudit(result.auditEntry);
      }
      return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
    }

    return fail(404, 'not_found', 'Endpoint not found.');
  };
}

export default createCommunityHallDisputeHandler();

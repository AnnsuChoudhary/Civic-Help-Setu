/* global process */
/**
 * api/_lib/handlers/bus-pass-navigator.js
 *
 * Backend API for Government Bus Pass Eligibility, Renewal and Concession Dispute Navigator (#4348).
 *
 * Public (rate-limited; no registration required; zero personal data accepted):
 *   GET  /api/bus-pass-navigator               health & schema versions
 *   GET  /api/bus-pass-navigator/sources       monitored sources (with stale/conflict/missing flags)
 *   POST /api/bus-pass-navigator/evaluate      stateless eligibility/renewal/dispute check + matching
 *   POST /api/bus-pass-navigator/submissions   submit source correction/staleness flag (honeypot + dedup)
 *
 * Signed-in Citizen / Reviewer (strictly isolated by pseudonymous actorRef):
 *   GET    /api/bus-pass-navigator/drafts      list only caller's private drafts
 *   POST   /api/bus-pass-navigator/drafts      save private draft (duplicate & PII protected; no binaries)
 *   DELETE /api/bus-pass-navigator/drafts/:id  delete caller's own draft (403 across accounts)
 *   POST   /api/bus-pass-navigator/appeals     appeal a rejected or needs_correction item
 *
 * Privileged Reviewer / Admin ONLY (backend-verified from Clerk publicMetadata):
 *   GET  /api/bus-pass-navigator/review-queue              inspect sources & submissions queue
 *   POST /api/bus-pass-navigator/sources/ingest            ingest validated new source (duplicate protected)
 *   POST /api/bus-pass-navigator/review-queue/:id/decide   approve | needs_correction | rejected | retired
 *   GET  /api/bus-pass-navigator/audit                     read hash-chained moderation audit log
 */

import { createHash } from 'node:crypto';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  DEFAULT_REFERENCE_DATE,
  SCHEMA_VERSION,
  SOURCE_SCHEMA_VERSION,
  analyzeBusPassCase,
  computeRecordFingerprint,
  computeStableId,
  createSourceGovernanceEngine,
  hasForbiddenBusPassPII,
  neutralizeObservationText,
  projectPublicSources,
  searchAndFilterNavigatorSources,
  validateCaseIntake,
} from '../../../src/services/busPassNavigatorService.js';
import {
  getProductionBusPassStore,
  isDeployedEnv,
} from '../busPassNavigatorStore.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

export const SERVICE_NAME = 'bus-pass-navigator';
const MAX_BODY_CHARS = 24000;
const ID_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,80}$/;
const DEV_ACTOR_SALT = 'bus-pass-navigator-dev-salt-not-for-prod';
const MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);

const defaultReadLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const defaultPublicWriteLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const defaultActorWriteLimiter = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

export function resolveBusPassRole(publicMetadata) {
  const customRole =
    typeof publicMetadata?.busPassRole === 'string'
      ? publicMetadata.busPassRole.trim().toLowerCase()
      : '';
  if (MODERATION_ROLES.has(customRole)) return customRole;
  return resolveRole(publicMetadata) === 'admin' ? 'admin' : 'citizen';
}

export function resolveActorSalt(env = process.env || {}) {
  const salt = env.BUS_PASS_NAVIGATOR_SALT;
  if (typeof salt === 'string' && salt.length >= 16) return salt;
  return isDeployedEnv(env) ? null : DEV_ACTOR_SALT;
}

export function pseudonymousActorRef(actorId, salt) {
  return `bpn-${createHash('sha256').update(`${salt}|${String(actorId)}`).digest('hex').slice(0, 24)}`;
}

export async function defaultVerifyBusPassActor(req) {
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
      role: resolveBusPassRole(user?.publicMetadata),
    };
  } catch {
    return { ok: false, status: 401, code: 'unauthenticated', error: 'Invalid or expired sign-in.' };
  }
}

function parseBody(rawBody, max = MAX_BODY_CHARS) {
  if (rawBody === undefined || rawBody === null || rawBody === '') {
    return { value: {}, tooLarge: false, invalid: false };
  }
  const serialized = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
  if (serialized.length > max) {
    return { value: null, tooLarge: true, invalid: false };
  }
  if (typeof rawBody === 'string') {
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
    return { value: rawBody, tooLarge: false, invalid: false };
  }
  return { value: null, tooLarge: false, invalid: true };
}

function getRouteParts(req) {
  const pathUrl = (req.url || '/').split('?')[0];
  const stripped = pathUrl.replace(/^\/api\/(?:v\d+\/)?bus-pass-navigator\/?/, '').replace(/^\/+|\/+$/g, '');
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

export function createBusPassNavigatorHandler({
  verifyActor = defaultVerifyBusPassActor,
  getStore = () => getProductionBusPassStore(),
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
      if (hasRawBinaryUpload(body)) {
        return fail(400, 'binary_upload_rejected', 'Raw file binaries are stripped locally in the browser and never stored on the server.');
      }
      if (hasForbiddenBusPassPII(body)) {
        return fail(
          400,
          'personal_data_rejected',
          'Personal identifiers (Aadhaar, PAN, phone numbers, emails, IFSC/bank accounts, OTPs, or tokens) are not accepted.'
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
      const searchResult = searchAndFilterNavigatorSources(
        projected.sources,
        {
          query: query.q || '',
          jurisdiction: query.jurisdiction || 'all',
          authorityLevel: query.authorityLevel || 'all',
          operatorCode: query.operatorCode || 'all',
          passCategory: query.passCategory || 'all',
          disputeTopic: query.disputeTopic || 'all',
          bindingNature: query.bindingNature || 'all',
          reviewStatus: query.reviewStatus || 'all',
          dateFrom: query.dateFrom || '',
          dateTo: query.dateTo || '',
          sortBy: query.sortBy || 'relevance',
        },
        referenceDate
      );

      return res.status(200).json({
        ok: true,
        sources: searchResult.results,
        unverifiedSubmissions: projected.unverifiedSubmissions,
        orderingExplanation: searchResult.orderingExplanation,
        summary: searchResult.summary,
      });
    }

    if (method === 'POST' && path === 'evaluate') {
      const analysis = analyzeBusPassCase(body.intake || {}, referenceDate);
      if (!analysis.ok) {
        return fail(400, 'validation_error', analysis.errors[0], {
          fieldErrors: analysis.fieldErrors,
          details: analysis.errors,
        });
      }

      const storedSources = await store.listSources();
      const projected = projectPublicSources(storedSources, [], referenceDate);
      const filtered = searchAndFilterNavigatorSources(
        projected.sources,
        {
          ...(body.filters || {}),
          jurisdiction: body.filters?.jurisdiction || body.intake?.jurisdiction || 'all',
          passCategory: body.filters?.passCategory || body.intake?.passCategory || 'all',
        },
        referenceDate
      );

      return res.status(200).json({
        ok: true,
        analysis,
        matchingSources: filtered.results,
        orderingExplanation: filtered.orderingExplanation,
        summary: filtered.summary,
      });
    }

    if (method === 'POST' && path === 'submissions') {
      if (body.website_trap) {
        return fail(400, 'automated_submission_rejected', 'Automated submission detected.');
      }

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

      const result = engine.submitFlag(body);
      if (!result.ok) {
        const status = result.code === 'duplicate_submission' ? 409 : 400;
        return fail(status, result.code, result.error, { existingId: result.existingId });
      }

      await store.putSubmission(result.submission);
      const latestAudit = engine.getAuditLog({ id: 'system-writer', role: 'admin' }).slice(-1)[0];
      if (latestAudit) {
        await store.appendAudit(latestAudit);
      }

      return res.status(201).json({
        ok: true,
        submission: {
          id: result.submission.id,
          sourceId: result.submission.sourceId,
          jurisdiction: result.submission.jurisdiction,
          issueType: result.submission.issueType,
          reportedIssue: result.submission.reportedIssue,
          bindingNature: result.submission.bindingNature,
          reviewStatus: result.submission.reviewStatus,
          submittedAt: result.submission.submittedAt,
        },
      });
    }

    // ---- Authenticated Routes ----
    res.setHeader('Cache-Control', 'no-store');
    const actor = await verifyActor(req);
    if (!actor.ok) {
      return fail(actor.status || 401, actor.code || 'unauthenticated', actor.error || 'Authentication required.');
    }

    const salt = actorSalt || resolveActorSalt();
    if (!salt) {
      return fail(503, 'server_misconfigured', 'Server actor salt is not configured.');
    }
    const actorRef = pseudonymousActorRef(actor.actorId, salt);

    if (method !== 'GET') {
      const actorRate = actorWriteLimiter.take(`actor:${actorRef}`);
      if (!actorRate.allowed) {
        res.setHeader('Retry-After', String(actorRate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Rate limit exceeded for your account. Please retry shortly.');
      }
    }

    if (method === 'GET' && path === 'drafts') {
      const drafts = await store.listDraftsByActor(actorRef);
      return res.status(200).json({ ok: true, drafts });
    }

    if (method === 'POST' && path === 'drafts') {
      const intakeCheck = validateCaseIntake(body.intake || {}, referenceDate);
      if (!intakeCheck.ok) {
        return fail(400, 'validation_error', intakeCheck.errors[0], {
          fieldErrors: intakeCheck.fieldErrors,
          details: intakeCheck.errors,
        });
      }

      const existingDrafts = await store.listDraftsByActor(actorRef);
      if (typeof body.id === 'string' && body.id.trim()) {
        const existingById = await store.getDraft(body.id.trim());
        if (existingById && existingById.actorRef !== actorRef) {
          return fail(403, 'forbidden', 'You do not have permission to access another account’s draft.');
        }
      }

      const attachmentSummaries = Array.isArray(body.attachmentSummaries)
        ? body.attachmentSummaries.slice(0, 10).map((a) => ({
            id: sanitizePlainText(a.id || '', { max: 40, multiline: false }),
            displayName: sanitizePlainText(a.displayName || '', { max: 80, multiline: false }),
            mime: sanitizePlainText(a.mime || '', { max: 40, multiline: false }),
            finalBytes: Number(a.finalBytes) || 0,
            sha256: sanitizePlainText(a.sha256 || '', { max: 80, multiline: false }),
            removed: Array.isArray(a.removed) ? a.removed.slice(0, 12) : [],
          }))
        : [];

      const checkedChecklistIds = Array.isArray(body.checkedChecklistIds)
        ? [...new Set(body.checkedChecklistIds.filter((x) => typeof x === 'string'))]
        : [];

      const summaryDraftText = neutralizeObservationText(body.summaryDraftText || '');
      const fingerprint = computeRecordFingerprint({
        intake: body.intake,
        checkedChecklistIds,
        attachmentSummaries,
      });

      const duplicate = existingDrafts.find(
        (d) => d.fingerprint === fingerprint && d.id !== body.id
      );
      if (duplicate) {
        return res.status(200).json({ ok: true, duplicate: true, draft: duplicate });
      }

      const draftId =
        typeof body.id === 'string' && ID_SEGMENT.test(body.id.trim())
          ? body.id.trim()
          : computeStableId('bpd', { actorRef, fingerprint, created: now() });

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

      const result = engine.appealItem({
        id: body.targetId,
        rationale: body.rationale,
        actorId: actorRef,
      });
      if (!result.ok) {
        const status = result.code === 'not_found' ? 404 : 400;
        return fail(status, result.code, result.error);
      }

      if (result.item.authorityLevel) {
        await store.putSource(result.item);
      } else {
        await store.putSubmission(result.item);
      }
      await store.appendAudit(result.auditEntry);
      return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
    }

    // ---- Privileged Moderation & Audit Routes ----
    if (!MODERATION_ROLES.has(actor.role)) {
      return fail(403, 'forbidden', 'Reviewer or administrator role is required for moderation and audit actions.');
    }

    const serviceActor = { id: actorRef, role: 'admin' };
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
      return res.status(200).json({ ok: true, ...engine.getReviewQueue(serviceActor) });
    }

    if (method === 'GET' && path === 'audit') {
      const limit = Number.parseInt(query.limit || '100', 10);
      const entries = engine.getAuditLog(serviceActor);
      return res.status(200).json({
        ok: true,
        audit: entries.slice(-Math.max(1, Math.min(500, Number.isFinite(limit) ? limit : 100))),
      });
    }

    if (method === 'POST' && path === 'sources/ingest') {
      const result = engine.ingestSource(body, serviceActor);
      if (!result.ok) {
        const status = result.code === 'duplicate_ingestion' ? 409 : 400;
        return fail(status, result.code, result.error || result.errors?.[0], { details: result.errors });
      }
      await store.putSource(result.source);
      const latestAudit = engine.getAuditLog(serviceActor).slice(-1)[0];
      if (latestAudit) {
        await store.appendAudit(latestAudit);
      }
      return res.status(201).json({ ok: true, source: result.source });
    }

    if (method === 'POST' && rest[0] === 'review-queue' && rest.length === 3 && rest[2] === 'decide') {
      const result = engine.reviewItem({
        id: rest[1],
        decision: body.decision,
        reason: body.reason,
        actor: serviceActor,
      });
      if (!result.ok) {
        const status = result.code === 'not_found' ? 404 : 400;
        return fail(status, result.code, result.error);
      }

      if (result.item.authorityLevel) {
        await store.putSource(result.item);
      } else {
        await store.putSubmission(result.item);
      }
      await store.appendAudit(result.auditEntry);
      return res.status(200).json({ ok: true, item: result.item, auditEntry: result.auditEntry });
    }

    return fail(404, 'not_found', 'Endpoint not found.');
  };
}

export default createBusPassNavigatorHandler();

/* global process */
/**
 * api/_lib/handlers/benefit-payment-reversals.js
 *
 * Backend API for Government Benefit Payment Reversal & Failed Credit Reconciliation Assistant (#4352).
 *
 * Public (no sign-in required; rate-limited; zero personal data accepted or returned):
 *   GET  /api/benefit-payment-reversals                     health & schema version
 *   GET  /api/benefit-payment-reversals/sources             approved/public source registry with freshness/uncertainty
 *   POST /api/benefit-payment-reversals/checklist/evaluate  stateless cross-scheme checklist & authority routing
 *   POST /api/benefit-payment-reversals/submissions         submit a stale/conflict flag or source correction (unverified)
 *
 * Signed-in Citizen / Reviewer (strictly isolated by pseudonymous actorRef):
 *   GET    /api/benefit-payment-reversals/drafts            list only caller's private drafts
 *   POST   /api/benefit-payment-reversals/drafts            save private draft (duplicate & PII protected)
 *   DELETE /api/benefit-payment-reversals/drafts/:id        delete caller's own draft (403 for other accounts)
 *   POST   /api/benefit-payment-reversals/appeals           appeal a rejected/needs_correction item
 *
 * Privileged Reviewer / Admin ONLY (enforced on server via Clerk publicMetadata):
 *   GET  /api/benefit-payment-reversals/review-queue        inspect sources & pending submissions
 *   POST /api/benefit-payment-reversals/review-queue/:id/decide  approve | needs_correction | rejected | retired
 *   GET  /api/benefit-payment-reversals/audit               read append-only moderation audit log
 */

import { createHash } from 'node:crypto';
import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  DEFAULT_REFERENCE_DATE,
  SCHEMA_VERSION,
  SOURCE_SCHEMA_VERSION,
  computeRecordFingerprint,
  computeStableId,
  createSourceGovernanceEngine,
  hasForbiddenReversalPII,
  projectPublicSources,
  searchAndFilterReversalItems,
  validateReversalIntake,
} from '../../../src/services/benefitPaymentReversalService.js';
import {
  getProductionBenefitReversalStore,
  isDeployedEnv,
} from '../benefitPaymentReversalStore.js';
import { minimizeForExternal } from '../../../src/utils/dataMinimization.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

export const SERVICE_NAME = 'benefit-payment-reversals';
const MAX_BODY_CHARS = 16000;
const ID_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,80}$/;
const DEV_ACTOR_SALT = 'benefit-reversal-dev-salt-not-for-production';
const MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);

const defaultReadLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const defaultPublicWriteLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const defaultActorWriteLimiter = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

export function resolveBenefitReversalRole(publicMetadata) {
  const customRole =
    typeof publicMetadata?.benefitReversalRole === 'string'
      ? publicMetadata.benefitReversalRole.trim().toLowerCase()
      : '';
  if (MODERATION_ROLES.has(customRole)) return customRole;
  return resolveRole(publicMetadata) === 'admin' ? 'admin' : 'citizen';
}

export function resolveActorSalt(env = process.env || {}) {
  const salt = env.BENEFIT_REVERSAL_ACTOR_SALT;
  if (typeof salt === 'string' && salt.length >= 16) return salt;
  return isDeployedEnv(env) ? null : DEV_ACTOR_SALT;
}

export function pseudonymousActorRef(actorId, salt) {
  return `brv-${createHash('sha256').update(`${salt}|${String(actorId)}`).digest('hex').slice(0, 24)}`;
}

export async function defaultVerifyBenefitReversalActor(req) {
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
      role: resolveBenefitReversalRole(user?.publicMetadata),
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

export function createBenefitPaymentReversalsHandler({
  verifyActor = defaultVerifyBenefitReversalActor,
  getStore = () => getProductionBenefitReversalStore(),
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
      if (hasForbiddenReversalPII(body)) {
        return fail(400, 'personal_data_rejected', 'Personal identifiers, phone numbers, emails, Aadhaar, PAN, OTPs, and full bank account numbers are not accepted.');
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

    if (method === 'POST' && path === 'checklist/evaluate') {
      const storedSources = await store.listSources();
      const intakeCheck = validateReversalIntake(body.intake || {}, asOfDate);
      if (!intakeCheck.ok) {
        return fail(400, 'validation_error', intakeCheck.errors[0], { details: intakeCheck.errors });
      }
      const evaluation = searchAndFilterReversalItems(
        {
          ...(body.filters || {}),
          failureMode: body.filters?.failureMode || intakeCheck.normalized.failureMode,
          schemeCategory: body.filters?.schemeCategory || intakeCheck.normalized.schemeCategory,
          jurisdiction: body.filters?.jurisdiction || intakeCheck.normalized.jurisdiction,
        },
        { sources: storedSources, asOfDate }
      );
      return res.status(200).json({
        ok: true,
        intake: intakeCheck.normalized,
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

    // ---- Authenticated routes (drafts isolated per actor, moderation restricted to reviewers/admins) ----
    const salt = actorSalt !== undefined ? actorSalt : resolveActorSalt(env || process.env || {});
    if (!salt) {
      return fail(503, 'pseudonym_salt_missing', 'Server pseudonymization salt is not configured.');
    }
    const auth = await verifyActor(req);
    if (!auth?.ok) {
      return fail(auth?.status || 401, auth?.code || 'unauthenticated', auth?.error || 'Sign in to continue.');
    }
    const actor = {
      ref: pseudonymousActorRef(auth.actorId, salt),
      role: MODERATION_ROLES.has(auth.role) ? auth.role : 'citizen',
    };

    if (method !== 'GET') {
      const actorRate = actorWriteLimiter.take(`actor:${actor.ref}`);
      if (!actorRate.allowed) {
        res.setHeader('Retry-After', String(actorRate.retryAfterSeconds));
        return fail(429, 'rate_limited', 'Too many write requests. Wait a minute and try again.');
      }
    }

    // Citizen private drafts (strictly scoped by actor.ref)
    if (method === 'GET' && path === 'drafts') {
      const drafts = await store.listDraftsByActor(actor.ref);
      return res.status(200).json({ ok: true, drafts });
    }

    if (method === 'POST' && path === 'drafts') {
      const intakeCheck = validateReversalIntake(body.intake || {}, asOfDate);
      if (!intakeCheck.ok) {
        return fail(400, 'validation_error', intakeCheck.errors[0], { details: intakeCheck.errors });
      }
      const checkedItemIds = Array.isArray(body.checkedItemIds)
        ? body.checkedItemIds.filter((id) => typeof id === 'string').slice(0, 50)
        : [];
      const attachmentSummaries = Array.isArray(body.attachmentSummaries)
        ? body.attachmentSummaries.slice(0, 10).map((a) => ({
            id: String(a?.id || '').slice(0, 64),
            displayName: sanitizePlainText(String(a?.displayName || 'file')).slice(0, 120),
            mimeType: String(a?.mimeType || '').slice(0, 64),
            finalBytes: Number(a?.finalBytes) || 0,
            sha256: String(a?.sha256 || '').slice(0, 64),
          }))
        : [];
      const summaryDraft = minimizeForExternal(sanitizePlainText(String(body.summaryDraft || '')).slice(0, 8000));
      const fingerprint = computeRecordFingerprint([
        actor.ref,
        intakeCheck.normalized.schemeCategory,
        intakeCheck.normalized.failureMode,
        intakeCheck.normalized.jurisdiction,
        intakeCheck.normalized.failureDate,
        intakeCheck.normalized.maskedReference,
      ]);

      const existing = await store.listDraftsByActor(actor.ref);
      const duplicate = existing.find((d) => d.fingerprint === fingerprint && d.id !== body.id);
      if (duplicate && !body.allowUpdate) {
        return res.status(200).json({ ok: true, duplicate: true, draft: duplicate });
      }

      const draftId =
        typeof body.id === 'string' && ID_SEGMENT.test(body.id)
          ? body.id
          : computeStableId('drf', [actor.ref, fingerprint]);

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

export default createBenefitPaymentReversalsHandler();

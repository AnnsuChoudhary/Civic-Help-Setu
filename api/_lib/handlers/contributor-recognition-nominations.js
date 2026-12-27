/* global process */
/**
 * api/_lib/handlers/contributor-recognition-nominations.js
 *
 * Serverless API handler for the Contributor Recognition Nomination and
 * Peer Appreciation Workflow (#6564).
 *
 * Routes (under /api/contributor-recognition-nominations):
 *   GET    /                                  → public policy + consented public recognitions
 *   GET    /my                                → authenticated member dashboard & preferences
 *   POST   /                                  → submit peer nomination (member auth)
 *   PATCH  /preferences                       → update visibility, pause & notification prefs
 *   POST   /:id/respond                       → nominator replies to needs_more_info
 *   POST   /:id/withdraw                      → nominator withdraws active nomination
 *   POST   /:id/report                        → member files confidential report
 *   GET    /review-queue                      → maintainer review queue & COI guidance
 *   POST   /:id/recuse                        → maintainer records COI recusal
 *   POST   /:id/decision                      → maintainer approves/declines/requests more info
 *   POST   /reports/:reportId/resolve         → maintainer resolves confidential report
 *   GET    /audit-log                         → maintainer audit trail
 */

import { createRateLimiter, clientKey } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { getProductionContributorRecognitionNominationStore } from '../contributorRecognitionNominationStore.js';

const defaultRateLimiter = createRateLimiter({ limit: 40, windowMs: 60 * 1000 });
const ID_SEGMENT = /^[a-z0-9][a-z0-9_-]{1,127}$/i;

function sendJson(res, status, body) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).end(JSON.stringify(body));
}

function parseBody(body) {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' ? body : {};
}

function extractRouteInfo(req) {
  const url = new URL(req.url || '/', 'https://localhost');
  let routePath = url.pathname.replace(/^\/api\/contributor-recognition-nominations\/?/, '');
  if (routePath === url.pathname) {
    const queryPath = req.query?.path ?? url.searchParams.get('path') ?? '';
    const joined = Array.isArray(queryPath) ? queryPath.join('/') : String(queryPath);
    routePath = joined.replace(/^contributor-recognition-nominations\/?/, '');
  }
  const segments = routePath.split('/').filter(Boolean);
  return { segments, searchParams: url.searchParams };
}

export async function defaultVerifyContributorMember(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, error: 'Authentication required.' };

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return { ok: false, status: 503, error: 'Authentication service is not configured.' };
  }

  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    const clerk = createClerkClient({ secretKey });
    const user = await clerk.users.getUser(claims.sub);
    const role = resolveRole(user?.publicMetadata);
    const handle =
      user?.username ||
      user?.publicMetadata?.githubHandle ||
      user?.externalAccounts?.[0]?.username ||
      claims.sub;
    return {
      ok: true,
      actor: {
        userId: claims.sub,
        role,
        handle: String(handle),
        isAnonymous: false,
      },
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
  }
}

export default async function contributorRecognitionNominationsHandler(
  req,
  res,
  {
    verifyAuth = defaultVerifyContributorMember,
    storeOverride = null,
    rateLimiter = defaultRateLimiter,
  } = {}
) {
  const method = String(req.method || 'GET').toUpperCase();
  const ck = clientKey(req.headers || {});
  if (ck !== null) {
    const limitDecision = rateLimiter.take(ck);
    if (!limitDecision.allowed) {
      res.setHeader('Retry-After', String(limitDecision.retryAfterSeconds));
      return sendJson(res, 429, {
        code: 'RATE_LIMITED',
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
  }

  const { segments, searchParams } = extractRouteInfo(req);
  const store = storeOverride || getProductionContributorRecognitionNominationStore();

  // Public endpoint: policy metadata + consented public recognitions only.
  if (segments.length === 0 && method === 'GET') {
    const result = store.getPublicRecognitions({
      category: searchParams.get('category') || '',
    });
    return sendJson(res, result.status, result);
  }

  // All remaining routes require an authenticated non-anonymous community member.
  const auth = await verifyAuth(req);
  if (!auth?.ok || !auth.actor?.userId) {
    return sendJson(res, auth?.status || 401, {
      code: 'AUTH_REQUIRED',
      error: auth?.error || 'Authentication required.',
    });
  }
  const actor = auth.actor;

  if (segments.length === 1 && segments[0] === 'my' && method === 'GET') {
    const result = store.getMemberDashboard(actor);
    return sendJson(res, result.status, result);
  }

  if (segments.length === 1 && segments[0] === 'preferences' && (method === 'PATCH' || method === 'POST')) {
    const body = parseBody(req.body);
    if (!body) return sendJson(res, 400, { code: 'INVALID_JSON', error: 'Invalid JSON payload.' });
    const result = store.updateUserPreferences(actor, body);
    return sendJson(res, result.status, result);
  }

  if (segments.length === 0 && method === 'POST') {
    const body = parseBody(req.body);
    if (!body) return sendJson(res, 400, { code: 'INVALID_JSON', error: 'Invalid JSON payload.' });
    const result = store.submitNomination(actor, body);
    return sendJson(res, result.status, result);
  }

  if (segments.length === 1 && segments[0] === 'review-queue' && method === 'GET') {
    const result = store.getReviewQueue(actor, {
      status: searchParams.get('status') || '',
      category: searchParams.get('category') || '',
      reportedOnly: searchParams.get('reportedOnly') === 'true',
    });
    return sendJson(res, result.status, result);
  }

  if (segments.length === 1 && segments[0] === 'audit-log' && method === 'GET') {
    const result = store.getAuditLog(actor);
    return sendJson(res, result.status, result);
  }

  if (segments.length === 3 && segments[0] === 'reports' && segments[2] === 'resolve' && method === 'POST') {
    const reportId = segments[1];
    if (!ID_SEGMENT.test(reportId)) {
      return sendJson(res, 400, { code: 'INVALID_ID', error: 'Invalid report identifier.' });
    }
    const body = parseBody(req.body);
    if (!body) return sendJson(res, 400, { code: 'INVALID_JSON', error: 'Invalid JSON payload.' });
    const result = store.resolveReport(actor, reportId, body);
    return sendJson(res, result.status, result);
  }

  if (segments.length === 2 && ID_SEGMENT.test(segments[0]) && method === 'POST') {
    const [nominationId, action] = segments;
    const body = parseBody(req.body);
    if (!body) return sendJson(res, 400, { code: 'INVALID_JSON', error: 'Invalid JSON payload.' });

    if (action === 'respond') {
      const result = store.respondToInfoRequest(actor, nominationId, body);
      return sendJson(res, result.status, result);
    }
    if (action === 'withdraw') {
      const result = store.withdrawNomination(actor, nominationId, body.reason || '');
      return sendJson(res, result.status, result);
    }
    if (action === 'report') {
      const result = store.reportNomination(actor, nominationId, body);
      return sendJson(res, result.status, result);
    }
    if (action === 'recuse') {
      const result = store.recuseNomination(actor, nominationId, body.reason || '');
      return sendJson(res, result.status, result);
    }
    if (action === 'decision') {
      const result = store.reviewNomination(actor, nominationId, body);
      return sendJson(res, result.status, result);
    }
  }

  if (segments.length === 0 || segments.length <= 3) {
    return sendJson(res, 405, { code: 'METHOD_NOT_ALLOWED', error: `Method ${method} not allowed for this endpoint.` });
  }

  return sendJson(res, 404, { code: 'NOT_FOUND', error: 'Endpoint not found.' });
}

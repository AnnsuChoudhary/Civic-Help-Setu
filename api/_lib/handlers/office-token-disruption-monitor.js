/* global process */
/**
 * api/_lib/handlers/office-token-disruption-monitor.js
 *
 * Serverless API for Public Office Appointment Token and Counter Service
 * Disruption Monitor (#4353):
 *   GET  /api/office-token-disruption-monitor                        health + schema version
 *   GET  /api/office-token-disruption-monitor/records                public filtered/sorted records
 *   GET  /api/office-token-disruption-monitor/records/:id            single public record
 *   POST /api/office-token-disruption-monitor/disruptions            rate-limited disruption signal intake
 *   POST /api/office-token-disruption-monitor/records/:id/corrections correction or appeal submission
 *   GET  /api/office-token-disruption-monitor/private-drafts         authenticated owner's private drafts
 *   POST /api/office-token-disruption-monitor/private-drafts         authenticated owner's private draft/evidence save
 *   POST /api/office-token-disruption-monitor/sources                admin: ingest new primary source
 *   GET  /api/office-token-disruption-monitor/review-queue           admin: review queue + corrections/appeals
 *   POST /api/office-token-disruption-monitor/review-queue/:id/decision admin: approve/correct/reject/retire
 *   POST /api/office-token-disruption-monitor/appeals/:id/resolve    admin: resolve correction or appeal
 *   GET  /api/office-token-disruption-monitor/audit-log              admin: PII-scrubbed audit log
 */

import { clientKey, createRateLimiter, createSingleFlight } from '../abuseGuard.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';
import {
  ALLOWED_MODERATOR_ROLES,
  MAX_EVIDENCE_BYTES,
  MONITOR_SCHEMA_VERSION,
  MonitorServiceError,
  filterAndSortMonitorRecords,
  fnv1aHex,
  hasSensitiveMonitorPii,
  ingestMonitorRecord,
  resolveCorrectionOrAppeal,
  submitCorrectionOrAppeal,
  submitDisruptionReport,
  toPublicMonitorRecord,
  transitionSourceReviewState,
} from '../../../src/features/4353-office-token-disruption-monitor/officeTokenMonitorService.js';
import { getProductionOfficeTokenDisruptionStore } from '../officeTokenDisruptionStore.js';

const ID_SEGMENT = /^[a-z0-9][a-z0-9_-]{1,140}$/i;
const publicReadLimiter = createRateLimiter({ limit: 80, windowMs: 60 * 1000 });
const publicWriteLimiter = createRateLimiter({ limit: 15, windowMs: 60 * 1000 });
const singleFlight = createSingleFlight();

const STATUS_BY_CODE = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE: 409,
  CONFLICT: 409,
  NO_CHANGE: 409,
  INVALID_INPUT: 400,
  LIMIT: 429,
};

function parseBody(body) {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' ? body : null;
}

function parseUrlQuery(url) {
  const q = {};
  const idx = (url || '').indexOf('?');
  if (idx === -1) return q;
  for (const pair of url.slice(idx + 1).split('&')) {
    if (!pair) continue;
    const eq = pair.indexOf('=');
    try {
      if (eq === -1) q[decodeURIComponent(pair)] = '';
      else q[decodeURIComponent(pair.slice(0, eq))] = decodeURIComponent(pair.slice(eq + 1));
    } catch {
      // Ignore malformed query escape
    }
  }
  return q;
}

export async function defaultVerifyMonitorActor(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, error: 'Authentication required.' };

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return { ok: false, status: 503, error: 'Authentication service is not configured.' };

  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    const clerk = createClerkClient({ secretKey });
    const user = await clerk.users.getUser(claims.sub);
    const role = resolveRole(user?.publicMetadata);
    const jurisdiction =
      typeof user?.publicMetadata?.jurisdiction === 'string' && user.publicMetadata.jurisdiction.trim()
        ? user.publicMetadata.jurisdiction.trim()
        : '*';
    return { ok: true, actorId: claims.sub, role, jurisdiction };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
  }
}

function isModerator(actor) {
  return Boolean(actor?.ok && ALLOWED_MODERATOR_ROLES.includes(String(actor.role || '').toLowerCase()));
}

function sendError(res, err) {
  if (err instanceof MonitorServiceError) {
    return res
      .status(STATUS_BY_CODE[err.code] || 400)
      .json({ error: err.message, code: err.code, details: err.details });
  }
  return res.status(500).json({ error: 'Unexpected monitor error.' });
}

function validatePrivateDraftPayload(body) {
  const errors = [];
  if (!body || typeof body !== 'object') return { ok: false, errors: ['Payload must be an object.'] };
  const recordId = sanitizePlainText(body.recordId || '', { max: 140, multiline: false });
  const notes = sanitizePlainText(body.notes || '', { max: 2000, multiline: true });
  const evidenceItems = Array.isArray(body.evidenceItems) ? body.evidenceItems : [];

  if (!recordId) errors.push('recordId is required.');
  if (evidenceItems.length > 10) errors.push('At most 10 evidence index references may be attached.');
  const allowedMimes = ['text/plain', 'image/png', 'image/jpeg', 'application/pdf'];
  for (const ev of evidenceItems) {
    if (!ev || typeof ev !== 'object') {
      errors.push('Invalid evidence item.');
      continue;
    }
    if (!allowedMimes.includes(ev.mimeType)) {
      errors.push(`Unsupported evidence MIME type "${ev.mimeType}".`);
    }
    if (!Number.isFinite(Number(ev.strippedSize)) || Number(ev.strippedSize) <= 0 || Number(ev.strippedSize) > MAX_EVIDENCE_BYTES) {
      errors.push('Evidence size must be between 1 byte and 2 MB.');
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  const draftId =
    sanitizePlainText(body.draftId || '', { max: 80, multiline: false }) ||
    `draft-${fnv1aHex(`${recordId}-${Date.now()}`)}`;
  return {
    ok: true,
    value: {
      draftId,
      recordId,
      notes,
      evidenceItems: evidenceItems.map((ev) => ({
        evidenceId: sanitizePlainText(ev.evidenceId, { max: 64, multiline: false }),
        sanitizedName: sanitizePlainText(ev.sanitizedName, { max: 100, multiline: false }),
        mimeType: ev.mimeType,
        strippedSize: Number(ev.strippedSize),
        metadataStripped: ev.metadataStripped === 'partial' ? 'partial' : 'full',
      })),
    },
  };
}

export function createOfficeTokenDisruptionHandler({
  verifyActor = defaultVerifyMonitorActor,
  getStore = getProductionOfficeTokenDisruptionStore,
  readLimiter = publicReadLimiter,
  writeLimiter = publicWriteLimiter,
  now = () => new Date().toISOString(),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');

    const method = (req.method || 'GET').toUpperCase();
    const url = req.url || '';
    const query = { ...parseUrlQuery(url), ...(req.query || {}) };
    const segments = url.split('?')[0].split('/').filter(Boolean);
    const rest = segments[0] === 'api' ? segments.slice(2) : segments.slice(1);
    const callerIp = clientKey(req.headers || {}) || 'unknown';

    const limiter = method === 'GET' ? readLimiter : writeLimiter;
    const rate = limiter.take(callerIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
        code: 'LIMIT',
      });
    }

    let store;
    try {
      store = await getStore();
    } catch {
      return res.status(503).json({ error: 'Office token monitor store unavailable.' });
    }

    if (method === 'GET' && rest.length === 0) {
      return res.status(200).json({
        schemaVersion: MONITOR_SCHEMA_VERSION,
        service: 'office-token-disruption-monitor',
        status: 'healthy',
      });
    }

    if (method === 'GET' && rest[0] === 'records') {
      const state = await store.getState();
      const timestamp = now();
      if (rest[1]) {
        if (!ID_SEGMENT.test(rest[1])) return res.status(400).json({ error: 'Invalid record ID.' });
        const found = (state.records || []).find((r) => r.id === rest[1]);
        if (!found) return res.status(404).json({ error: 'Office counter record not found.' });
        return res.status(200).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          record: toPublicMonitorRecord(found, timestamp),
        });
      }
      const filtered = filterAndSortMonitorRecords(
        state.records || [],
        {
          query: query.q || '',
          authorityLevel: query.authorityLevel || 'all',
          jurisdiction: query.jurisdiction || 'all',
          activeDate: query.activeDate || '',
          counterStatus: query.counterStatus || 'all',
          reviewState: query.reviewState || 'all',
          sortBy: query.sortBy || 'relevance',
        },
        timestamp
      );
      return res.status(200).json({
        schemaVersion: MONITOR_SCHEMA_VERSION,
        items: filtered.items,
        orderingExplanation: filtered.orderingExplanation,
      });
    }

    if (method === 'POST' && rest[0] === 'disruptions' && rest.length === 1) {
      const body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_INPUT' });

      const actorCheck = await verifyActor(req);
      const actor = actorCheck.ok ? actorCheck : { actorId: `anon:${callerIp}`, role: 'citizen' };
      const flightKey = `disruption:${callerIp}:${body.recordId || ''}:${body.visitDate || ''}:${body.category || ''}`;

      try {
        const result = await singleFlight.run(flightKey, async () => {
          const state = await store.getState();
          const out = submitDisruptionReport(state, body, actor, { now: now() });
          await store.setState(out.state);
          await store.appendAuditLog(out.state.auditLog[0]);
          return out.report;
        });
        return res.status(201).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          report: result,
          officialSubmissionOccurred: false,
          message:
            'Unverified disruption signal saved for aggregation and review. Nothing was submitted to a government portal.',
        });
      } catch (err) {
        return sendError(res, err);
      }
    }

    if (method === 'POST' && rest[0] === 'records' && rest[1] && rest[2] === 'corrections') {
      if (!ID_SEGMENT.test(rest[1])) return res.status(400).json({ error: 'Invalid record ID.' });
      const body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_INPUT' });

      const actorCheck = await verifyActor(req);
      const actor = actorCheck.ok ? actorCheck : { actorId: `anon:${callerIp}`, role: 'citizen' };
      try {
        const state = await store.getState();
        const out = submitCorrectionOrAppeal(
          state,
          { targetId: rest[1], kind: body.kind || 'correction', message: body.message },
          actor,
          { now: now() }
        );
        await store.setState(out.state);
        await store.appendAuditLog(out.state.auditLog[0]);
        return res.status(201).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          item: out.item,
        });
      } catch (err) {
        return sendError(res, err);
      }
    }

    // Authenticated private workspace routes (strictly isolated per actorId)
    if (rest[0] === 'private-drafts') {
      const actor = await verifyActor(req);
      if (!actor.ok) return res.status(actor.status).json({ error: actor.error });

      if (method === 'GET') {
        const drafts = await store.listPrivateDrafts(actor.actorId);
        return res.status(200).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          ownerId: actor.actorId,
          drafts,
        });
      }
      if (method === 'POST') {
        const body = parseBody(req.body);
        const check = validatePrivateDraftPayload(body);
        if (!check.ok) {
          return res.status(400).json({
            error: 'Invalid private draft payload.',
            code: 'INVALID_INPUT',
            details: check.errors,
          });
        }
        const saved = await store.savePrivateDraft(actor.actorId, {
          ...check.value,
          updatedAt: now(),
        });
        return res.status(201).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          draft: saved,
        });
      }
      return res.status(405).json({ error: 'Method not allowed.' });
    }

    // Privileged moderator / admin routes
    const actor = await verifyActor(req);
    if (!actor.ok) return res.status(actor.status).json({ error: actor.error });
    if (!isModerator(actor)) {
      return res.status(403).json({
        error: 'Moderator or administrator role required.',
        code: 'FORBIDDEN',
      });
    }

    if (method === 'POST' && rest[0] === 'sources') {
      const body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_INPUT' });
      try {
        const state = await store.getState();
        const out = ingestMonitorRecord(state, body, actor, { now: now() });
        await store.setState(out.state);
        await store.appendAuditLog(out.state.auditLog[0]);
        return res.status(201).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          record: toPublicMonitorRecord(out.record, now()),
        });
      } catch (err) {
        return sendError(res, err);
      }
    }

    if (method === 'GET' && rest[0] === 'review-queue') {
      const state = await store.getState();
      return res.status(200).json({
        schemaVersion: MONITOR_SCHEMA_VERSION,
        records: (state.records || []).map((r) => toPublicMonitorRecord(r, now())),
        correctionsAndAppeals: state.correctionsAndAppeals || [],
      });
    }

    if (method === 'POST' && rest[0] === 'review-queue' && rest[1] && rest[2] === 'decision') {
      if (!ID_SEGMENT.test(rest[1])) return res.status(400).json({ error: 'Invalid record ID.' });
      const body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_INPUT' });
      try {
        const state = await store.getState();
        const out = transitionSourceReviewState(
          state,
          rest[1],
          {
            nextState: body.nextState,
            reason: body.reason || '',
            resolutionNote: body.resolutionNote || '',
          },
          actor,
          { now: now() }
        );
        await store.setState(out.state);
        await store.appendAuditLog(out.state.auditLog[0]);
        return res.status(200).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          record: toPublicMonitorRecord(out.record, now()),
        });
      } catch (err) {
        return sendError(res, err);
      }
    }

    if (method === 'POST' && rest[0] === 'appeals' && rest[1] && rest[2] === 'resolve') {
      if (!ID_SEGMENT.test(rest[1])) return res.status(400).json({ error: 'Invalid item ID.' });
      const body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_INPUT' });
      const pii = hasSensitiveMonitorPii(body.note || '');
      if (pii.hasSensitiveData) {
        return res.status(400).json({
          error: 'Resolution note must not contain personal details.',
          code: 'INVALID_INPUT',
        });
      }
      try {
        const state = await store.getState();
        const out = resolveCorrectionOrAppeal(
          state,
          rest[1],
          { decision: body.decision, note: body.note },
          actor,
          { now: now() }
        );
        await store.setState(out.state);
        await store.appendAuditLog(out.state.auditLog[0]);
        return res.status(200).json({
          schemaVersion: MONITOR_SCHEMA_VERSION,
          item: out.item,
        });
      } catch (err) {
        return sendError(res, err);
      }
    }

    if (method === 'GET' && rest[0] === 'audit-log') {
      const entries = await store.listAuditLog({ limit: query.limit || 50 });
      return res.status(200).json({
        schemaVersion: MONITOR_SCHEMA_VERSION,
        entries,
      });
    }

    return res.status(404).json({ error: 'Endpoint not found.' });
  };
}

export default createOfficeTokenDisruptionHandler();

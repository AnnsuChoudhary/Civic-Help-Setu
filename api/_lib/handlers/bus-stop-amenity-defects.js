/**
 * api/_lib/handlers/bus-stop-amenity-defects.js
 *
 * Server-side API handler for Public Bus Stop Amenity Defect Reporter (#3607).
 *
 * Routes (under /api/bus-stop-amenity-defects):
 *   GET    /api/bus-stop-amenity-defects/stops        -> verified stop + authority lookup
 *   GET    /api/bus-stop-amenity-defects/reports      -> list tracked defect reports
 *   GET    /api/bus-stop-amenity-defects/reports/:id  -> get single report by complaintRef/reportId
 *   POST   /api/bus-stop-amenity-defects/reports      -> create defect report (PII & photo privacy checked)
 *   PATCH  /api/bus-stop-amenity-defects/reports/:id  -> correct/update a stored defect report
 *   DELETE /api/bus-stop-amenity-defects/reports/:id  -> delete a stored defect report
 *   DELETE /api/bus-stop-amenity-defects/reports      -> delete all stored defect reports
 */

import { createRateLimiter, clientKey } from '../abuseGuard.js';
import {
  BUS_STOP_AMENITY_TYPES,
  BusStopAmenityDefectStore,
  COMPLAINT_STATUSES,
  DEFECT_CONDITIONS,
} from '../../../src/services/busStopAmenityDefectService.js';

const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const defaultRateLimiter = createRateLimiter({ limit: 60, windowMs: 60 * 1000 });
const defaultStore = new BusStopAmenityDefectStore();

function parseBody(body) {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

function parseQuery(req) {
  const fromReq = req?.query && typeof req.query === 'object' ? { ...req.query } : {};
  const rawUrl = String(req?.url || '');
  const idx = rawUrl.indexOf('?');
  if (idx === -1) return fromReq;
  const search = new URLSearchParams(rawUrl.slice(idx + 1));
  for (const [key, value] of search.entries()) {
    if (!(key in fromReq)) fromReq[key] = value;
  }
  return fromReq;
}

function getSubRoute(req) {
  const rawUrl = String(req?.url || '/');
  const pathname = rawUrl.split('?')[0];
  const prefix = '/bus-stop-amenity-defects';
  const idx = pathname.indexOf(prefix);
  if (idx === -1) return pathname || '/';
  const sub = pathname.slice(idx + prefix.length);
  return sub || '/';
}

export function createBusStopAmenityDefectsHandler({
  store = defaultStore,
  rateLimiter = defaultRateLimiter,
} = {}) {
  return async function busStopAmenityDefectsHandler(req, res) {
    const rate = rateLimiter.take(clientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({
        error: 'rate_limit_exceeded',
        retryAfterSeconds: rate.retryAfterSeconds,
        message: 'Too many requests. Please retry shortly.',
      });
    }

    const method = String(req.method || 'GET').toUpperCase();
    const subRoute = getSubRoute(req);
    const query = parseQuery(req);

    if (method === 'GET' && (subRoute === '/' || subRoute === '/stops')) {
      const stops = store.listStops({
        query: query.query || '',
        verificationStatus: query.verificationStatus || 'all',
        jurisdiction: query.jurisdiction || '',
      });
      return res.status(200).json({
        stops,
        amenities: BUS_STOP_AMENITY_TYPES,
        conditions: DEFECT_CONDITIONS,
        statuses: COMPLAINT_STATUSES,
        privacyPolicy: {
          collectsPersonalData: false,
          photoOptional: true,
          requiresExifStripped: true,
          requiresFacePlateRedaction: true,
        },
      });
    }

    if (method === 'GET' && subRoute === '/reports') {
      const reports = store.listReports({
        query: query.query || query.reference || '',
        status: query.status || 'all',
        stopId: query.stopId || '',
      });
      return res.status(200).json({ reports });
    }

    if (method === 'POST' && subRoute === '/reports') {
      const body = parseBody(req.body);
      if (!body) {
        return res.status(400).json({
          error: 'invalid_payload',
          message: 'Request body must be a valid JSON object.',
        });
      }
      const created = store.createReport(body);
      if (!created.success) {
        return res.status(400).json({
          error: created.code || 'validation_error',
          errors: created.errors,
          message: created.message,
        });
      }
      return res.status(201).json({
        report: created.report,
        message: `Defect report recorded under reference ${created.report.complaintRef}.`,
      });
    }

    if (method === 'DELETE' && subRoute === '/reports') {
      const cleared = store.clearReports();
      return res.status(200).json(cleared);
    }

    if (subRoute.startsWith('/reports/')) {
      const id = decodeURIComponent(subRoute.slice('/reports/'.length));
      if (!SAFE_ID_RE.test(id)) {
        return res.status(400).json({ error: 'invalid_reference', message: 'Invalid complaint reference ID.' });
      }

      if (method === 'GET') {
        const report = store.getReport(id);
        if (!report) {
          return res.status(404).json({ error: 'not_found', message: 'Report not found.' });
        }
        return res.status(200).json({ report });
      }

      if (method === 'PATCH') {
        const body = parseBody(req.body);
        if (!body) {
          return res.status(400).json({
            error: 'invalid_payload',
            message: 'Correction payload must be a valid JSON object.',
          });
        }
        const updated = store.updateReport(id, body);
        if (!updated.success) {
          return res.status(updated.statusCode || 400).json({
            error: updated.code || 'validation_error',
            errors: updated.errors,
            message: updated.message,
          });
        }
        return res.status(200).json({
          report: updated.report,
          message: `Report ${updated.report.complaintRef} updated.`,
        });
      }

      if (method === 'DELETE') {
        const deleted = store.deleteReport(id);
        if (!deleted.success) {
          return res.status(deleted.statusCode || 404).json({
            error: deleted.code || 'not_found',
            message: deleted.message,
          });
        }
        return res.status(200).json(deleted);
      }
    }

    return res.status(405).json({ error: 'method_not_allowed', message: 'Unsupported route or HTTP method.' });
  };
}

export default createBusStopAmenityDefectsHandler();

export function resetBusStopAmenityDefectsForTesting() {
  defaultStore.clearReports();
  defaultStore.sequence = 0;
}

/**
 * Serverless API handler for Issue #3834:
 * Public University Student Grievance Ombudsperson Escalation Tracker.
 *
 * Security & privacy invariants:
 *  - All relative imports explicitly include `.js` extensions for Node ESM compatibility.
 *  - Rate limiting and single-flight deduplication via abuseGuard.js.
 *  - Privacy-by-default: rejects OTPs, passwords, Aadhaar/APAAR, PAN, full roll/enrolment
 *    numbers, phone, email, bank/IFSC, raw base64 payloads, and legal/outcome-guarantee prompts.
 *  - Public GET returns jurisdiction/category aggregates with counts < 5 suppressed.
 *  - GET ?view=queue and PATCH require verified Clerk active session + admin role from publicMetadata.
 *  - Records immutable audit trail entries and never mutates official records automatically.
 */

import { clientKey, createRateLimiter, createSingleFlight } from '../abuseGuard.js';
import { resolveRole } from '../../../src/services/roleService.js';
import {
  OFFICIAL_VS_REPORTED_NOTICE,
  REPORT_CATEGORIES,
  REVIEW_DECISIONS,
  SUPPRESSION_THRESHOLD,
  buildGrievanceReportSummary,
  detectOutcomeOrLegalAdvicePrompt,
  isOfficialHigherEdUrl,
  isRealDate,
  scanSensitiveStudentInput,
} from '../../../src/features/3834-university-student-grievance-ombudsperson/ombudspersonModel.js';
import {
  CORRECTION_HISTORY_SEED,
  STUDENT_GRIEVANCE_AUTHORITIES,
  STUDENT_GRIEVANCE_SERVICES,
} from '../../../src/features/3834-university-student-grievance-ombudsperson/__fixtures__/ombudspersonFixtures.js';
import { sanitizePlainText } from '../../../src/utils/safeContent.js';

const defaultRateLimiter = createRateLimiter({ limit: 15, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

export const STUDENT_GRIEVANCE_REPORT_QUEUE = [];
export const STUDENT_GRIEVANCE_CORRECTION_HISTORY = [...CORRECTION_HISTORY_SEED];

const FINAL_REVIEW_STATUSES = new Set(['approved', 'rejected', 'retired']);

const bearerToken = (headers = {}) => {
  const raw = headers.authorization || headers.Authorization || '';
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match ? match[1].trim() : null;
};

/**
 * Default Clerk token + active session + publicMetadata role verifier.
 */
export async function defaultVerifyStudentGrievanceActor(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, error: 'Authentication required for verification queue actions.' };
  const secretKey = globalThis.process?.env?.CLERK_SECRET_KEY;
  if (!secretKey) return { ok: false, status: 503, error: 'Authentication service is not configured.' };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    const clerk = createClerkClient({ secretKey });
    if (claims.sid) {
      const session = await clerk.sessions.getSession(claims.sid);
      if (session.status !== 'active' || session.userId !== claims.sub) {
        return { ok: false, status: 401, error: 'Authentication session is not active.' };
      }
    }
    const user = await clerk.users.getUser(claims.sub);
    return {
      ok: true,
      actorId: claims.sub,
      role: resolveRole(user?.publicMetadata),
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
  }
}

function makeReportId(seedText) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const u = hash >>> 0;
  return `UGR-${(u & 0xffff).toString(16).toUpperCase().padStart(4, '0')}-${((u >>> 16) & 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0')}`;
}

function parseQuery(req) {
  const q = { ...(req.query || {}) };
  if (typeof req.url === 'string' && req.url.includes('?')) {
    const search = req.url.split('?')[1].split('#')[0];
    for (const pair of search.split('&')) {
      if (!pair) continue;
      const idx = pair.indexOf('=');
      if (idx === -1) q[decodeURIComponent(pair)] = '';
      else q[decodeURIComponent(pair.slice(0, idx))] = decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, ' '));
    }
  }
  return q;
}

export function validateStudentGrievanceReportPayload(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Request body must be a JSON object.'];
  }
  if (body.consent !== true) {
    errors.push('consent: Explicit privacy consent confirmation is required.');
  }
  const authorityId = sanitizePlainText(String(body.authorityId || ''), { max: 100, multiline: false });
  if (!authorityId || !STUDENT_GRIEVANCE_AUTHORITIES.some((a) => a.id === authorityId)) {
    errors.push('authorityId: Must match a catalogued higher-education grievance authority.');
  }
  const serviceId = sanitizePlainText(String(body.serviceId || ''), { max: 120, multiline: false });
  if (serviceId && !STUDENT_GRIEVANCE_SERVICES.some((s) => s.id === serviceId)) {
    errors.push('serviceId: Referenced workflow pathway must match a catalogued fixture snapshot.');
  }
  if (!REPORT_CATEGORIES.includes(body.category)) {
    errors.push(`category: Must be one of [${REPORT_CATEGORIES.join(', ')}].`);
  }
  const jurisdictionLabel = sanitizePlainText(String(body.jurisdictionLabel || ''), { max: 120, multiline: false });
  if (!jurisdictionLabel) {
    errors.push('jurisdictionLabel: Jurisdiction / state label is required.');
  }
  const schemeYear = sanitizePlainText(String(body.schemeYear || ''), { max: 20, multiline: false });
  if (!/^(?:20\d{2}|20\d{2}-\d{2})$/.test(schemeYear)) {
    errors.push('schemeYear: Valid academic/scheme year (e.g. "2026-27") is required.');
  }
  const details = sanitizePlainText(String(body.details || ''), { max: 1200, multiline: true });
  if (details.length < 10) {
    errors.push('details: Report description must be at least 10 characters.');
  }
  if (body.observedIssueDate !== undefined && body.observedIssueDate !== null && body.observedIssueDate !== '') {
    if (!isRealDate(String(body.observedIssueDate))) {
      errors.push('observedIssueDate: Must be a valid YYYY-MM-DD date.');
    }
  }
  if (body.officialSourceUrl !== undefined && body.officialSourceUrl !== null && String(body.officialSourceUrl).trim() !== '') {
    if (!isOfficialHigherEdUrl(String(body.officialSourceUrl))) {
      errors.push('officialSourceUrl: Must use https:// on an official .gov.in, .nic.in, or statutory higher-education domain.');
    }
  }

  const sensitive = scanSensitiveStudentInput(body);
  if (!sensitive.safe) {
    errors.push(sensitive.message);
  }
  const adviceScan = detectOutcomeOrLegalAdvicePrompt(body);
  if (adviceScan.refused) {
    errors.push(adviceScan.notice);
  }

  return errors;
}

export function createStudentGrievanceReportsHandler({
  verifyActor = defaultVerifyStudentGrievanceActor,
  queue = STUDENT_GRIEVANCE_REPORT_QUEUE,
  correctionHistory = STUDENT_GRIEVANCE_CORRECTION_HISTORY,
  rateLimiter = defaultRateLimiter,
  singleFlight = defaultSingleFlight,
  now = () => new Date(),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');

    const key = clientKey(req.headers || {});
    if (key !== null || rateLimiter !== defaultRateLimiter) {
      const rate = rateLimiter.take(key);
      if (rate && !rate.allowed) {
        return res.status(429).json({
          error: 'rate_limit_exceeded',
          retryAfterSeconds: rate.retryAfterSeconds || 60,
        });
      }
    }

    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const query = parseQuery(req);
      if (query.view === 'queue') {
        const actor = await verifyActor(req);
        if (!actor.ok) {
          return res.status(actor.status).json({ error: actor.error });
        }
        if (actor.role !== 'admin') {
          return res.status(403).json({ error: 'Admin role required to inspect verification queue.' });
        }
        return res.status(200).json({
          pendingCount: queue.filter((i) => i.status === 'pending_review').length,
          items: queue.slice(0, 50),
          correctionHistory: correctionHistory.slice(0, 50),
        });
      }

      return res.status(200).json({
        ...buildGrievanceReportSummary(queue, { suppressBelow: SUPPRESSION_THRESHOLD }),
        correctionHistory: correctionHistory.slice(0, 50),
        officialVsReportedNotice: OFFICIAL_VS_REPORTED_NOTICE,
      });
    }

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Malformed JSON payload.' });
      }
    }

    if (method === 'POST') {
      const errors = validateStudentGrievanceReportPayload(body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], errors });
      }

      const authorityId = sanitizePlainText(body.authorityId, { max: 100, multiline: false });
      const serviceId = sanitizePlainText(String(body.serviceId || ''), { max: 120, multiline: false });
      const jurisdictionLabel = sanitizePlainText(body.jurisdictionLabel, { max: 120, multiline: false });
      const schemeYear = sanitizePlainText(body.schemeYear, { max: 20, multiline: false });
      const category = body.category;
      const details = sanitizePlainText(body.details, { max: 1200, multiline: true });
      const observedIssueDate = body.observedIssueDate ? String(body.observedIssueDate).trim() : null;
      const officialSourceUrl = body.officialSourceUrl ? String(body.officialSourceUrl).trim() : null;

      const dedupKey = `${authorityId}|${serviceId}|${category}|${details.toLowerCase()}`;
      const duplicate = queue.find(
        (item) =>
          item.dedupKey === dedupKey &&
          (item.status === 'pending_review' || item.status === 'needs_correction')
      );
      if (duplicate) {
        return res.status(409).json({
          error: 'An identical pending report for this university grievance entry is already queued for review.',
          existingReportId: duplicate.id,
        });
      }

      const timestamp = (now() instanceof Date ? now() : new Date(now())).toISOString();
      const flightKey = `ugr:${key || 'anon'}:${dedupKey}`;
      const record = await singleFlight.run(flightKey, async () => {
        const id = makeReportId(`${dedupKey}|${timestamp}|${queue.length}`);
        const created = {
          id,
          dedupKey,
          authorityId,
          serviceId: serviceId || null,
          jurisdictionLabel,
          schemeYear,
          category,
          observedIssueDate,
          officialSourceUrl,
          details,
          status: 'pending_review',
          createdAt: timestamp,
          updatedAt: timestamp,
          auditTrail: [
            {
              timestamp,
              previousStatus: null,
              nextStatus: 'pending_review',
              reason: 'User discrepancy observation queued for human verification.',
              reviewerId: 'system-intake',
            },
          ],
        };
        queue.unshift(created);
        return created;
      });

      return res.status(201).json({
        ok: true,
        reportId: record.id,
        status: record.status,
        officialRecordsUnchanged: true,
        disclaimer:
          'Queued for human verification only. Official UGC/university grievance rules and registers remain unchanged.',
      });
    }

    if (method === 'PATCH') {
      const actor = await verifyActor(req);
      if (!actor.ok) {
        return res.status(actor.status).json({ error: actor.error });
      }
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Admin role required to record human verification decisions.' });
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Request body must be a JSON object.' });
      }

      const id = sanitizePlainText(String(body.id || ''), { max: 40, multiline: false });
      const nextStatus = sanitizePlainText(String(body.status || ''), { max: 40, multiline: false });
      const reason = sanitizePlainText(String(body.reason || ''), { max: 300, multiline: false });

      if (!id) return res.status(400).json({ error: 'id: Report ID is required.' });
      if (!REVIEW_DECISIONS.includes(nextStatus) || nextStatus === 'pending_review') {
        return res.status(400).json({ error: 'status: Provide a valid verification decision (approved, needs_correction, rejected, or retired).' });
      }
      if (reason.length < 5) {
        return res.status(400).json({ error: 'reason: Provide a reviewer rationale (minimum 5 characters).' });
      }

      const sensitiveReason = scanSensitiveStudentInput(reason);
      if (!sensitiveReason.safe) {
        return res.status(400).json({ error: sensitiveReason.message });
      }

      const item = queue.find((it) => it.id === id);
      if (!item) {
        return res.status(404).json({ error: 'Report not found in verification queue.' });
      }
      if (FINAL_REVIEW_STATUSES.has(item.status) && nextStatus !== 'retired') {
        return res.status(409).json({
          error: `Report ${item.id} already finalized as "${item.status}". Only retirement or a new report is permitted.`,
        });
      }

      const timestamp = (now() instanceof Date ? now() : new Date(now())).toISOString();
      const previousStatus = item.status;
      item.status = nextStatus;
      item.updatedAt = timestamp;
      const auditEntry = {
        timestamp,
        reportId: item.id,
        authorityId: item.authorityId,
        jurisdictionLabel: item.jurisdictionLabel,
        schemeYear: item.schemeYear,
        previousStatus,
        nextStatus,
        reviewerId: actor.actorId,
        reason,
        officialRecordsUnchanged: true,
      };
      item.auditTrail.push(auditEntry);
      correctionHistory.unshift(auditEntry);

      return res.status(200).json({
        ok: true,
        item,
        officialRecordsUnchanged: true,
      });
    }

    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: `Method ${method} not allowed.` });
  };
}

export default createStudentGrievanceReportsHandler();

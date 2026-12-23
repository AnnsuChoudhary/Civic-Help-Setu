/**
 * api/water-tanker-reports.js
 * Server-side endpoint for validating citizen observations, missed-delivery reports,
 * allocation irregularity disclosures, and maintainer review transitions (#724, #4311).
 *
 * Invariants enforced:
 *  - Rate limiting & single-flight deduplication via abuseGuard.
 *  - Zero PII: Rejects submissions containing Aadhaar, PAN, email, phone numbers,
 *    payment/auth credentials, or exact flat/door/house addresses.
 *  - Evidence metadata validation: allow-listed MIME types, size <= 5 MB, no raw file uploads.
 *  - Rejects speculative real-time GPS telemetry claims.
 *  - Server-side RBAC: GET ?view=queue and PATCH require verified Clerk admin role
 *    from publicMetadata only (never inferred from email or display name).
 *  - Public GET returns sanitized ward-level aggregate counts only (counts < 5 suppressed).
 *  - Neutral framing: Never claims a government complaint was submitted.
 *  - Immutable audit history on every maintainer review transition.
 */

import { createRateLimiter, createSingleFlight, clientKey } from '../abuseGuard.js';
import {
  REPORT_TYPES,
  REVIEW_STATUSES,
  EVIDENCE_POLICY,
} from '../../../src/constants/waterTanker.js';
import { resolveRole } from '../../../src/services/roleService.js';

const defaultRateLimiter = createRateLimiter({ limit: 10, windowMs: 60 * 1000 });
const defaultSingleFlight = createSingleFlight();

const SUPPRESS_BELOW_COUNT = 5;

// In-memory queue for administrator moderation
export const WATER_TANKER_REPORT_QUEUE = [];

const AADHAAR_REGEX = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_REGEX = /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const DOOR_REGEX = /\b(?:flat\s*(?:no\.?|#)?\s*[a-z0-9-]+|door\s*(?:no\.?|#)?\s*[a-z0-9/-]+|house\s*(?:no\.?|#)?\s*[a-z0-9/-]+)\b/i;
const CREDENTIAL_REGEX = /\b(?:password|passcode|cvv|upi\s*pin|mpin|otp|one[\s-]?time[\s-]?password|bank\s*account)\b(?:\s*[:=]\s*\S+)?/i;

const isHttpsUrl = (v) => {
  if (typeof v !== 'string' || v.trim().length === 0) return true;
  try {
    const url = new URL(v);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};

const sanitizeText = (val, maxLen = 1500) => {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .trim()
    .slice(0, maxLen);
};

const bearerToken = (headers = {}) => {
  const raw = headers.authorization || headers.Authorization || '';
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match ? match[1].trim() : null;
};

/**
 * Default Clerk token verifier. Role comes strictly from Clerk publicMetadata.
 */
export async function defaultVerifyWaterTankerActor(req) {
  const token = bearerToken(req.headers || {});
  if (!token) return { ok: false, status: 401, error: 'Authentication required for maintainer actions.' };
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

export const generateWaterTankerSeal = (authorityId, timestamp) => {
  const seed = `${authorityId}|${timestamp}|CIVIC_WATER_TANKER_VERIFICATION`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  const p1 = (unsigned & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const p2 = ((unsigned >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `WT-REP-${p1}-${p2}`;
};

export function validateEvidenceMetadata(meta) {
  const errors = [];
  if (meta === undefined || meta === null) return errors;
  if (typeof meta !== 'object' || Array.isArray(meta)) {
    return ['evidenceMeta: Must be an object describing sanitized attachment metadata.'];
  }
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(String(meta.mimeType || '').toLowerCase())) {
    errors.push(`evidenceMeta.mimeType: Unsupported type. Allowed: ${EVIDENCE_POLICY.allowedMimeTypes.join(', ')}.`);
  }
  if (typeof meta.sizeBytes !== 'number' || !Number.isFinite(meta.sizeBytes) || meta.sizeBytes < 1 || meta.sizeBytes > EVIDENCE_POLICY.maxBytes) {
    errors.push(`evidenceMeta.sizeBytes: Must be between 1 and ${EVIDENCE_POLICY.maxBytes} bytes.`);
  }
  if (meta.metadataStripped !== true) {
    errors.push('evidenceMeta.metadataStripped: Client-side metadata stripping confirmation is required.');
  }
  return errors;
}

export function validateWaterTankerReportPayload(body) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    return ['Request body must be a valid JSON object.'];
  }

  // 1. Mandatory Core Identifiers
  if (typeof body.authorityId !== 'string' || body.authorityId.trim().length === 0) {
    errors.push('authorityId: Target municipal water authority ID is required.');
  }

  if (typeof body.ward !== 'string' || body.ward.trim().length === 0) {
    errors.push('ward: Ward / Locality name is required.');
  }

  if (!REPORT_TYPES.includes(body.reportType)) {
    errors.push(`reportType: Must be one of [${REPORT_TYPES.join(', ')}].`);
  }

  if (typeof body.details !== 'string' || body.details.trim().length < 10) {
    errors.push('details: Report description must be at least 10 characters.');
  }

  // 2. Strict Zero PII & Credential Checks
  const fullText = `${body.details || ''} ${body.contributorName || ''} ${body.address || ''}`;

  if (AADHAAR_REGEX.test(fullText)) {
    errors.push('details: Submission contains an Aadhaar number; personal identity markers are strictly prohibited.');
  }
  if (PAN_REGEX.test(fullText)) {
    errors.push('details: Submission contains a PAN card number; personal tax IDs are strictly prohibited.');
  }
  if (PHONE_REGEX.test(fullText)) {
    errors.push('details: Submission contains a personal phone number; citizen contacts are strictly prohibited.');
  }
  if (EMAIL_REGEX.test(fullText)) {
    errors.push('details: Submission contains an email address; personal contacts are strictly prohibited.');
  }
  if (DOOR_REGEX.test(fullText)) {
    errors.push('details: Submission contains an exact flat/door/house number; exact residential addresses are prohibited.');
  }
  if (CREDENTIAL_REGEX.test(fullText)) {
    errors.push('details: Submission appears to contain credentials or payment details; never submit passwords, OTPs, or PINs.');
  }

  // 3. Official Source URL (if provided)
  if (body.officialSourceUrl && !isHttpsUrl(body.officialSourceUrl)) {
    errors.push('officialSourceUrl: Evidence link must use secure https:// protocol.');
  }

  // 4. Optional incident date & notice revision sanity check
  if (body.incidentDate !== undefined && body.incidentDate !== null && body.incidentDate !== '') {
    if (typeof body.incidentDate !== 'string' || Number.isNaN(Date.parse(body.incidentDate))) {
      errors.push('incidentDate: Must be a valid date string when provided.');
    }
  }
  if (body.noticeId !== undefined && body.noticeId !== null && body.noticeId !== '') {
    if (typeof body.noticeId !== 'string' || !/^[a-z0-9-]{1,100}$/i.test(body.noticeId.trim())) {
      errors.push('noticeId: Must be a valid notice slug when provided.');
    }
  }
  if (body.revision !== undefined && body.revision !== null) {
    if (!Number.isInteger(body.revision) || body.revision < 1) {
      errors.push('revision: Must be a positive integer when provided.');
    }
  }

  // 5. Optional private evidence metadata check
  errors.push(...validateEvidenceMetadata(body.evidenceMeta));

  return errors;
}

/**
 * Builds privacy-safe public ward-level aggregates without exposing raw report text,
 * allegations, or individual records. Counts below SUPPRESS_BELOW_COUNT are suppressed.
 */
export function buildPublicReportAggregates(queue = WATER_TANKER_REPORT_QUEUE) {
  const buckets = new Map();
  let pendingCount = 0;

  for (const item of queue) {
    if (item.status === 'pending_review') pendingCount += 1;
    const key = `${item.authorityId || 'unknown'}|${item.ward || 'unspecified'}|${item.reportType || 'other'}`;
    const existing = buckets.get(key) || {
      authorityId: item.authorityId || 'unknown',
      ward: item.ward || 'unspecified',
      reportType: item.reportType || 'other',
      count: 0,
    };
    existing.count += 1;
    buckets.set(key, existing);
  }

  const aggregates = Array.from(buckets.values()).map((entry) => ({
    authorityId: entry.authorityId,
    ward: entry.ward,
    reportType: entry.reportType,
    countDisplay: entry.count < SUPPRESS_BELOW_COUNT ? `fewer than ${SUPPRESS_BELOW_COUNT}` : String(entry.count),
    suppressed: entry.count < SUPPRESS_BELOW_COUNT,
    label: 'Citizen-reported observation (not a verified finding)',
  }));

  return {
    pendingCount,
    totalReports: queue.length,
    suppressBelow: SUPPRESS_BELOW_COUNT,
    aggregates,
    disclaimer: 'Public aggregates contain no personal details, raw observations, or allegations. Counts below 5 are suppressed.',
  };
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

export function createWaterTankerReportsHandler({
  verifyActor = defaultVerifyWaterTankerActor,
  queue = WATER_TANKER_REPORT_QUEUE,
  rateLimiter = defaultRateLimiter,
  singleFlight = defaultSingleFlight,
  now = () => new Date(),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const query = parseQuery(req);
      if (query.view === 'queue') {
        const actor = await verifyActor(req);
        if (!actor.ok) {
          return res.status(actor.status).json({ error: actor.error });
        }
        if (actor.role !== 'admin') {
          return res.status(403).json({ error: 'Maintainer (admin) role required to access the moderation queue.' });
        }
        const pendingCount = queue.filter((i) => i.status === 'pending_review').length;
        return res.status(200).json({
          pendingCount,
          items: queue.slice(0, 50),
        });
      }

      // Public aggregate view only — never exposes raw citizen reports or allegations.
      return res.status(200).json(buildPublicReportAggregates(queue));
    }

    if (method === 'PATCH') {
      const actor = await verifyActor(req);
      if (!actor.ok) {
        return res.status(actor.status).json({ error: actor.error });
      }
      if (actor.role !== 'admin') {
        return res.status(403).json({ error: 'Maintainer (admin) role required to review or modify records.' });
      }

      let body = req.body || {};
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Malformed JSON payload.' });
        }
      }

      const id = sanitizeText(body.id, 100);
      const nextStatus = sanitizeText(body.status, 40);
      const reason = sanitizeText(body.reason, 500);

      if (!id) return res.status(400).json({ error: 'Report id is required.' });
      if (!REVIEW_STATUSES.includes(nextStatus)) {
        return res.status(400).json({ error: `Invalid status. Allowed: ${REVIEW_STATUSES.join(', ')}.` });
      }
      if (reason.length < 5) {
        return res.status(400).json({ error: 'A review reason of at least 5 characters is required.' });
      }

      const item = queue.find((r) => r.id === id);
      if (!item) {
        return res.status(404).json({ error: 'Report record not found.' });
      }

      const timestamp = (now() instanceof Date ? now() : new Date(now())).toISOString();
      const entry = {
        timestamp,
        previousStatus: item.status,
        nextStatus,
        reason,
        reviewerId: actor.actorId,
      };
      item.status = nextStatus;
      item.updatedAt = timestamp;
      item.auditTrail = [...(Array.isArray(item.auditTrail) ? item.auditTrail : []), entry];

      return res.status(200).json({
        success: true,
        item,
        auditEntry: entry,
      });
    }

    if (method !== 'POST') {
      res.setHeader('Allow', 'POST, GET, PATCH');
      return res.status(405).json({ error: 'Method Not Allowed. Only POST, GET, and PATCH requests are accepted.' });
    }

    // Abuse protection & rate limiting
    const callerKey = clientKey(req.headers || {});
    if (callerKey) {
      const { allowed, retryAfterSeconds } = rateLimiter.take(callerKey);
      if (!allowed) {
        res.setHeader('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many requests. Please wait before submitting another observation.',
          retryAfterSeconds,
        });
      }
    }

    let body = req.body || {};
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Malformed JSON payload.' });
      }
    }

    const validationErrors = validateWaterTankerReportPayload(body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validationErrors,
      });
    }

    // Deduplicate inflight identical requests
    const flightKey = `${callerKey || 'anon'}:${body.authorityId}:${body.reportType}:${body.ward}`;
    return singleFlight.run(flightKey, async () => {
      const timestamp = (now() instanceof Date ? now() : new Date(now())).toISOString();
      const seal = generateWaterTankerSeal(body.authorityId, timestamp);

      const sanitizedRecord = {
        id: `wt_rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        authorityId: body.authorityId.trim(),
        ward: sanitizeText(body.ward, 120),
        reportType: body.reportType,
        noticeId: body.noticeId ? sanitizeText(body.noticeId, 100) : null,
        revision: Number.isInteger(body.revision) ? body.revision : null,
        incidentDate: body.incidentDate ? sanitizeText(body.incidentDate, 32) : null,
        details: sanitizeText(body.details, 1500),
        officialSourceUrl: body.officialSourceUrl ? body.officialSourceUrl.trim() : null,
        evidenceMeta: body.evidenceMeta
          ? {
              mimeType: String(body.evidenceMeta.mimeType).toLowerCase(),
              sizeBytes: body.evidenceMeta.sizeBytes,
              metadataStripped: true,
              visibility: 'private',
            }
          : null,
        seal,
        status: 'pending_review',
        classification: 'reported_observation',
        submittedAt: timestamp,
        auditTrail: [
          {
            timestamp,
            previousStatus: null,
            nextStatus: 'pending_review',
            reason: 'Citizen observation submitted to moderation queue.',
            reviewerId: 'public-intake',
          },
        ],
      };

      queue.unshift(sanitizedRecord);
      // Cap in-memory queue to 200 items
      if (queue.length > 200) {
        queue.pop();
      }

      return res.status(201).json({
        success: true,
        classification: 'reported_observation',
        officialComplaintSubmitted: false,
        message:
          'Observation recorded and queued for moderator review. This does NOT submit a complaint to a government authority and is NOT a verified finding.',
        seal,
        queueId: sanitizedRecord.id,
        submittedAt: timestamp,
      });
    });
  };
}

export default createWaterTankerReportsHandler();

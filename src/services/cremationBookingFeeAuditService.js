/**
 * Domain Service: Public Cremation and Burial Ground Booking Transparency & Fee Receipt Audit (#3830)
 *
 * Responsibilities:
 * - Jurisdiction-aware facility, booking channel, and fee component resolution.
 * - Source provenance, freshness, expiry, and stale/broken link evaluation.
 * - Explicit handling of changed notices, missing data, conflicting rules, and unavailable services.
 * - Duplicate record detection across authority/facility/pincode keys.
 * - Privacy-by-default blocking of OTPs, passwords, Aadhaar, PAN, phone, email, bank/UPI, and deceased details.
 * - Strict separation between official records and user-submitted reports.
 * - Role-gated human verification queue & immutable auditable correction history.
 * - Bereavement-safe, zero-PII printable evidence/request summaries.
 */

import {
  CREMATION_BURIAL_AUTHORITIES,
  CREMATION_BURIAL_FACILITY_SERVICES,
  DOCUMENT_CHECKLIST_ITEMS,
  FACILITY_SERVICE_STATUSES,
  LINK_HEALTH_STATUSES,
  NOTICE_STATUSES,
  RECEIPT_AUDIT_CHECKLIST_ITEMS,
  RECORD_ORIGINS,
  REPORT_CATEGORIES,
} from '../data/cremationBookingFeeAuditData.js';
import { getApplicabilityLabel } from './jurisdictionService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const ALLOWED_VERIFIER_ROLES = Object.freeze(['admin', 'verifier', 'municipal_auditor']);
export const VALID_REPORT_DECISIONS = Object.freeze({
  APPROVE_VERIFIED: 'approve_verified',
  FLAG_CONFLICT: 'flag_conflict',
  REJECT: 'reject',
  MARK_RESOLVED: 'mark_resolved',
});

export const DECISION_TO_STATUS = Object.freeze({
  [VALID_REPORT_DECISIONS.APPROVE_VERIFIED]: 'verified_issue',
  [VALID_REPORT_DECISIONS.FLAG_CONFLICT]: 'conflict_flagged',
  [VALID_REPORT_DECISIONS.REJECT]: 'rejected',
  [VALID_REPORT_DECISIONS.MARK_RESOLVED]: 'resolved',
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_CATEGORY_IDS = new Set(REPORT_CATEGORIES.map((c) => c.id));

const SENSITIVE_PATTERNS = [
  { code: 'AADHAAR', label: '12-digit Aadhaar-like ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { code: 'PAN', label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { code: 'PHONE', label: 'phone number', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { code: 'EMAIL', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { code: 'UPI_HANDLE', label: 'personal UPI ID', regex: /\b[A-Za-z0-9._-]{2,}@(?:okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|paytm|upi)\b/gi, replacement: '[REDACTED-UPI]' },
  { code: 'BANK_ACCOUNT', label: 'bank account number', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { code: 'AUTH_TOKEN', label: 'auth token / JWT', regex: /eyJ[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.?[A-Za-z0-9\-_.+/=]*/gi, replacement: '[REDACTED-TOKEN]' },
  { code: 'CREDENTIAL_SECRET', label: 'OTP, password, or passcode', regex: /\b(?:otp|one[\s-]?time[\s-]?password|password|passcode|pin|cvv|biometric)\b(?:\s*[:=-]\s*\S+)?/gi, replacement: '[REDACTED-SECRET]' },
  { code: 'DECEASED_PII', label: 'deceased personal or clinical record', regex: /\b(?:deceased\s+name|cause\s+of\s+death|patient\s+name)\s*[:=-]/gi, replacement: '[REDACTED-RECORD]:' },
];

function parseIsoUtc(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr.trim())) return null;
  const parsed = new Date(`${dateStr.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === dateStr.trim() ? parsed : null;
}

function toUtcDayStart(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Generates a deterministic verification seal for user reports & audit history entries.
 */
export function generateFeeAuditSeal(targetId = 'facility', timestamp = '2026-12-01T00:00:00Z') {
  const seed = `${targetId}|${timestamp}|CIVIC_CREMATION_FEE_AUDIT`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  const p1 = (unsigned & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const p2 = ((unsigned >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `CB-FEE-${p1}-${p2}`;
}

/**
 * Scans strings or nested payloads for OTPs, passwords, Aadhaar, PAN, phone, email, UPI, or deceased PII.
 */
export function detectSensitiveSubmissionData(input) {
  if (input === null || input === undefined) {
    return { hasSensitiveData: false, matches: [] };
  }
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  if (!text.trim()) {
    return { hasSensitiveData: false, matches: [] };
  }
  const matches = [];
  for (const rule of SENSITIVE_PATTERNS) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(text)) {
      matches.push({ code: rule.code, label: rule.label });
    }
  }
  return {
    hasSensitiveData: matches.length > 0,
    matches,
  };
}

export function redactSensitiveSubmissionText(input, maxLen = 1200) {
  if (typeof input !== 'string') return '';
  let out = sanitizePlainText(input, { max: maxLen, multiline: true });
  for (const rule of SENSITIVE_PATTERNS) {
    rule.regex.lastIndex = 0;
    out = out.replace(rule.regex, rule.replacement);
  }
  return out.trim();
}

/**
 * Evaluates source provenance freshness & validity window expiry.
 */
export function evaluateSourceFreshness(sourceProvenance, referenceDate = new Date()) {
  if (!sourceProvenance || typeof sourceProvenance !== 'object') {
    return {
      state: 'unknown',
      ageDays: null,
      isExpired: false,
      needsReview: true,
      reason: 'Missing source provenance metadata.',
    };
  }

  const refUtc = toUtcDayStart(referenceDate);
  const validUntilDate = parseIsoUtc(sourceProvenance.validUntil);
  if (validUntilDate && refUtc.getTime() > validUntilDate.getTime()) {
    const expiredDays = Math.floor((refUtc.getTime() - validUntilDate.getTime()) / 86400000);
    return {
      state: 'expired',
      ageDays: expiredDays,
      isExpired: true,
      needsReview: true,
      reason: `Scheme/circular validity ended on ${sourceProvenance.validUntil}.`,
    };
  }

  const verifiedDate = parseIsoUtc(sourceProvenance.lastVerified);
  if (!verifiedDate) {
    return {
      state: 'unknown',
      ageDays: null,
      isExpired: false,
      needsReview: true,
      reason: 'Verification timestamp is missing or invalid.',
    };
  }

  const ageDays = Math.floor((refUtc.getTime() - verifiedDate.getTime()) / 86400000);
  if (ageDays < 0) {
    return {
      state: 'future-dated',
      ageDays,
      isExpired: false,
      needsReview: true,
      reason: 'Verification timestamp is in the future and requires audit.',
    };
  }
  if (ageDays <= 90) {
    return {
      state: 'fresh',
      ageDays,
      isExpired: false,
      needsReview: false,
      reason: 'Verified within 90 days.',
    };
  }
  if (ageDays <= 180) {
    return {
      state: 'aging',
      ageDays,
      isExpired: false,
      needsReview: false,
      reason: 'Verified within 180 days; schedule periodic re-verification.',
    };
  }

  return {
    state: 'expired',
    ageDays,
    isExpired: true,
    needsReview: true,
    reason: `Last verified ${ageDays} days ago (>180-day threshold).`,
  };
}

/**
 * Evaluates official URL validity and link health.
 */
export function evaluateLinkHealth(sourceProvenance) {
  const safeUrl = safeHttpUrl(sourceProvenance?.sourceUrl || '');
  const linkStatus = sourceProvenance?.linkStatus || LINK_HEALTH_STATUSES.UNVERIFIED;

  if (!safeUrl) {
    return {
      safeUrl: '',
      status: LINK_HEALTH_STATUSES.BROKEN,
      isStaleOrBroken: true,
      message: 'Official source link is missing or invalid.',
    };
  }
  if (linkStatus === LINK_HEALTH_STATUSES.STALE || linkStatus === LINK_HEALTH_STATUSES.BROKEN) {
    return {
      safeUrl,
      status: linkStatus,
      isStaleOrBroken: true,
      message:
        linkStatus === LINK_HEALTH_STATUSES.STALE
          ? 'Official circular link is marked stale; call the municipal helpline before acting.'
          : 'Official source link is currently broken; use municipal helpline fallback.',
    };
  }
  if (linkStatus === LINK_HEALTH_STATUSES.UNVERIFIED) {
    return {
      safeUrl,
      status: LINK_HEALTH_STATUSES.UNVERIFIED,
      isStaleOrBroken: true,
      message: 'Official link has not been independently verified for this scheme year.',
    };
  }
  return {
    safeUrl,
    status: LINK_HEALTH_STATUSES.ACTIVE,
    isStaleOrBroken: false,
    message: 'Official source URL verified active.',
  };
}

/**
 * Inspects a facility service record for changed notices, missing data,
 * conflicting rules, stale/broken links, expired sources, and unavailable services.
 */
export function evaluateRecordAnomalies(facility, referenceDate = new Date()) {
  if (!facility || typeof facility !== 'object') {
    return {
      hasChangedNotice: false,
      hasMissingData: true,
      hasConflictingRules: false,
      hasStaleOrBrokenLink: true,
      isExpiredSource: true,
      isServiceUnavailable: true,
      hasAnyAnomaly: true,
      flags: ['invalid_record'],
    };
  }

  const freshness = evaluateSourceFreshness(facility.sourceProvenance, referenceDate);
  const linkHealth = evaluateLinkHealth(facility.sourceProvenance);

  const hasChangedNotice =
    facility.noticeStatus === NOTICE_STATUSES.CHANGED && Boolean(facility.changedNotice);
  const hasConflictingRules =
    facility.noticeStatus === NOTICE_STATUSES.CONFLICTING && Boolean(facility.conflictingRules);
  const hasMissingData =
    facility.feeComponents === null ||
    (Array.isArray(facility.missingFields) && facility.missingFields.length > 0) ||
    facility.noticeStatus === NOTICE_STATUSES.MISSING;
  const hasStaleOrBrokenLink = linkHealth.isStaleOrBroken;
  const isExpiredSource = freshness.isExpired || freshness.state === 'future-dated' || freshness.state === 'unknown';
  const isServiceUnavailable =
    facility.serviceStatus === FACILITY_SERVICE_STATUSES.TEMPORARILY_UNAVAILABLE;

  const flags = [];
  if (hasChangedNotice) flags.push('changed_notice');
  if (hasConflictingRules) flags.push('conflicting_rules');
  if (hasMissingData) flags.push('missing_data');
  if (hasStaleOrBrokenLink) flags.push('stale_link');
  if (isExpiredSource) flags.push('expired_source');
  if (isServiceUnavailable) flags.push('service_unavailable');

  return {
    hasChangedNotice,
    hasMissingData,
    hasConflictingRules,
    hasStaleOrBrokenLink,
    isExpiredSource,
    isServiceUnavailable,
    hasAnyAnomaly: flags.length > 0,
    freshness,
    linkHealth,
    flags,
  };
}

/**
 * Detects duplicate facility records by ID or normalized (authorityId, facilityName, pincode).
 */
export function detectDuplicateRecords(facilities = []) {
  const seenIds = new Map();
  const seenSignatures = new Map();
  const duplicates = [];

  for (const fac of facilities) {
    if (!fac || typeof fac !== 'object') continue;
    if (fac.id) {
      if (seenIds.has(fac.id)) {
        duplicates.push({
          type: 'duplicate_id',
          id: fac.id,
          firstIndex: seenIds.get(fac.id),
          reason: `Duplicate facility ID "${fac.id}"`,
        });
      } else {
        seenIds.set(fac.id, fac.facilityName || fac.id);
      }
    }

    const sig = `${String(fac.authorityId || '').trim().toLowerCase()}::${String(fac.facilityName || '').trim().toLowerCase()}::${String(fac.pincode || '').trim()}`;
    if (seenSignatures.has(sig)) {
      duplicates.push({
        type: 'duplicate_signature',
        id: fac.id || '(no-id)',
        signature: sig,
        reason: `Duplicate facility record for authority/name/pincode (${sig})`,
      });
    } else {
      seenSignatures.set(sig, fac.id || true);
    }
  }

  return {
    hasDuplicates: duplicates.length > 0,
    duplicates,
  };
}

export function getAuthorityForFacility(facility, authorities = CREMATION_BURIAL_AUTHORITIES) {
  if (!facility) return null;
  return authorities.find((a) => a.id === facility.authorityId) || null;
}

/**
 * Filters facility records by state, facilityType, anomaly status, and free-text query.
 */
export function filterFacilityServices(
  facilities = CREMATION_BURIAL_FACILITY_SERVICES,
  filters = {},
  referenceDate = new Date()
) {
  const {
    state = 'all',
    facilityType = 'all',
    anomalyFilter = 'all',
    query = '',
  } = filters;

  const cleanState = String(state || 'all').trim().toLowerCase();
  const cleanType = String(facilityType || 'all').trim().toLowerCase();
  const cleanAnomaly = String(anomalyFilter || 'all').trim().toLowerCase();
  const cleanQuery = String(query || '').trim().toLowerCase();

  return facilities.filter((fac) => {
    const states = Array.isArray(fac.jurisdiction?.states)
      ? fac.jurisdiction.states.map((s) => s.toLowerCase())
      : [];
    if (cleanState !== 'all' && !states.includes(cleanState)) {
      return false;
    }
    if (cleanType !== 'all' && String(fac.facilityType || '').toLowerCase() !== cleanType) {
      return false;
    }
    if (cleanAnomaly !== 'all') {
      const anomalies = evaluateRecordAnomalies(fac, referenceDate);
      if (cleanAnomaly === 'clean' && anomalies.hasAnyAnomaly) return false;
      if (cleanAnomaly === 'changed_notice' && !anomalies.hasChangedNotice) return false;
      if (cleanAnomaly === 'conflicting_rules' && !anomalies.hasConflictingRules) return false;
      if (cleanAnomaly === 'missing_data' && !anomalies.hasMissingData) return false;
      if (cleanAnomaly === 'stale_or_expired' && !anomalies.hasStaleOrBrokenLink && !anomalies.isExpiredSource) {
        return false;
      }
      if (cleanAnomaly === 'unavailable' && !anomalies.isServiceUnavailable) return false;
    }
    if (cleanQuery) {
      const jurisdictionLabel = getApplicabilityLabel(fac).toLowerCase();
      const haystack = [
        fac.facilityName,
        fac.address,
        fac.pincode,
        fac.schemeYear,
        jurisdictionLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQuery)) return false;
    }
    return true;
  });
}

/**
 * Summarizes published fee components without fabricating missing schedules or guaranteeing waivers.
 */
export function summarizePublishedFees(facility) {
  if (!facility || facility.feeComponents === null) {
    return {
      status: 'missing',
      mandatoryTotalInr: null,
      maxPublishedInr: null,
      components: [],
      disclaimer:
        'Official fee schedule is not published online. Do not rely on verbal estimates; confirm at the municipal counter with a printed receipt.',
      outcomeGuaranteed: false,
    };
  }

  if (!Array.isArray(facility.feeComponents) || facility.feeComponents.length === 0) {
    return {
      status: 'missing',
      mandatoryTotalInr: null,
      maxPublishedInr: null,
      components: [],
      disclaimer: 'No itemized fee components are available for this record.',
      outcomeGuaranteed: false,
    };
  }

  let mandatoryTotal = 0;
  let allComponentsTotal = 0;
  let hasUnpricedComponent = false;

  for (const comp of facility.feeComponents) {
    if (typeof comp.amountInr !== 'number' || Number.isNaN(comp.amountInr)) {
      hasUnpricedComponent = true;
      continue;
    }
    allComponentsTotal += comp.amountInr;
    if (comp.mandatory) mandatoryTotal += comp.amountInr;
  }

  return {
    status: hasUnpricedComponent ? 'partial' : 'published',
    mandatoryTotalInr: hasUnpricedComponent ? null : mandatoryTotal,
    maxPublishedInr: hasUnpricedComponent ? null : allComponentsTotal,
    components: facility.feeComponents,
    disclaimer:
      'Published rates reflect official municipal records for the stated scheme year only. BPL exemptions require counter verification and are not guaranteed by this tool.',
    outcomeGuaranteed: false,
  };
}

/**
 * Audits an observed fee / receipt event against published municipal rules.
 */
export function auditFeeReceiptObservation({
  facility,
  paidAmountInr,
  hasPrintedReceipt = true,
  hasRegisterSerial = true,
  paymentChannel = '',
} = {}) {
  const feeSummary = summarizePublishedFees(facility);
  const warnings = [];
  const channelLower = String(paymentChannel || '').toLowerCase();

  if (!hasPrintedReceipt) {
    warnings.push('Missing official printed or digital receipt: insist on an itemized municipal receipt before paying.');
  }
  if (!hasRegisterSerial) {
    warnings.push('Missing cremation/burial register serial number: required for Death Certificate application within 21 days.');
  }
  if (/\b(?:personal\s+upi|cash\s+without\s+receipt|agent|tout|middleman|tip)\b/.test(channelLower)) {
    warnings.push('Unofficial payment channel flagged: never pay personal UPI IDs, agents, or undocumented cash.');
  }

  const numericPaid =
    paidAmountInr === '' || paidAmountInr === null || paidAmountInr === undefined
      ? null
      : Number(paidAmountInr);

  if (numericPaid !== null && (Number.isNaN(numericPaid) || numericPaid < 0)) {
    return {
      valid: false,
      error: 'Observed amount must be a non-negative number.',
      warnings,
      outcomeGuaranteed: false,
    };
  }

  let overchargeDetected = false;
  if (
    numericPaid !== null &&
    feeSummary.status === 'published' &&
    typeof feeSummary.maxPublishedInr === 'number' &&
    numericPaid > feeSummary.maxPublishedInr
  ) {
    overchargeDetected = true;
    warnings.push(
      `Observed charge (₹${numericPaid}) exceeds the sum of published statutory components (₹${feeSummary.maxPublishedInr}) for ${facility?.schemeYear || 'this scheme year'}.`
    );
  }

  return {
    valid: true,
    feeStatus: feeSummary.status,
    overchargeDetected,
    warnings,
    needsEscalation: overchargeDetected || warnings.length > 0,
    outcomeGuaranteed: false,
  };
}

/**
 * Creates a user-entered transparency or sensitive complaint report.
 * Always kept strictly separate from official records (`recordOrigin: 'user_submitted_report'`).
 */
export function createUserTransparencyReport(
  payload = {},
  {
    facilities = CREMATION_BURIAL_FACILITY_SERVICES,
    authorities = CREMATION_BURIAL_AUTHORITIES,
    now = new Date(),
  } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { ok: false, errors: ['Report payload must be an object.'] };
  }

  const piiCheck = detectSensitiveSubmissionData(payload);
  if (piiCheck.hasSensitiveData) {
    const labels = piiCheck.matches.map((m) => m.label).join(', ');
    errors.push(
      `Privacy guard blocked submission: remove sensitive fields (${labels}). Never enter OTPs, passwords, Aadhaar, PAN, phone numbers, emails, UPI IDs, or deceased names.`
    );
  }

  const facility = facilities.find((f) => f.id === payload.facilityId) || null;
  if (!facility) {
    errors.push('Select a valid public facility for the report.');
  }

  if (!VALID_CATEGORY_IDS.has(payload.category)) {
    errors.push('Select a valid report or complaint category.');
  }

  const summary = sanitizePlainText(payload.summary || '', { max: 800, multiline: true });
  if (summary.length < 10) {
    errors.push('Provide at least 10 characters describing the fee, receipt, notice, or complaint observation.');
  }

  let claimedAmountInr = null;
  if (payload.claimedAmountInr !== '' && payload.claimedAmountInr !== null && payload.claimedAmountInr !== undefined) {
    const parsed = Number(payload.claimedAmountInr);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 1000000) {
      errors.push('Observed charge amount must be between ₹0 and ₹1,000,000.');
    } else {
      claimedAmountInr = parsed;
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const timestamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const authority = getAuthorityForFacility(facility, authorities);
  const feeSummary = summarizePublishedFees(facility);
  const paymentChannelObserved = sanitizePlainText(payload.paymentChannelObserved || 'Counter observation', {
    max: 120,
    multiline: false,
  });
  const maskedReceiptRef = sanitizePlainText(payload.maskedReceiptRef || '', { max: 40, multiline: false });
  const verificationSeal = generateFeeAuditSeal(facility.id, timestamp);

  const report = {
    reportId: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordOrigin: RECORD_ORIGINS.USER_REPORT,
    facilityId: facility.id,
    facilityName: facility.facilityName,
    authorityId: authority?.id || facility.authorityId,
    jurisdictionLabel: getApplicabilityLabel(facility),
    state: facility.jurisdiction?.states?.[0] || 'Unspecified',
    schemeYear: facility.schemeYear,
    category: payload.category,
    claimedAmountInr,
    officialCapInr: feeSummary.maxPublishedInr,
    paymentChannelObserved,
    maskedReceiptRef,
    summary: redactSensitiveSubmissionText(summary, 800),
    submittedAt: timestamp,
    verificationStatus: 'pending_review',
    isSensitiveComplaint:
      payload.category === 'overcharge_or_tout_demand' ||
      payload.category === 'accessibility_or_dignity_complaint' ||
      Boolean(payload.isSensitiveComplaint),
    verificationSeal,
  };

  return { ok: true, report };
}

/**
 * Authorizes human verifier roles for the verification queue.
 */
export function authorizeHumanVerifier(actor, targetState = null) {
  if (!actor || !actor.role) {
    return {
      authorized: false,
      status: 401,
      error: 'Human verifier sign-in / role context is required.',
    };
  }
  const role = String(actor.role).trim().toLowerCase();
  if (!ALLOWED_VERIFIER_ROLES.includes(role)) {
    return {
      authorized: false,
      status: 403,
      error: `Role "${actor.role}" cannot verify or alter public facility audit records.`,
    };
  }
  if (
    targetState &&
    role !== 'admin' &&
    actor.state &&
    String(actor.state).trim().toLowerCase() !== String(targetState).trim().toLowerCase()
  ) {
    return {
      authorized: false,
      status: 403,
      error: `Jurisdiction mismatch: verifier is scoped to "${actor.state}", not "${targetState}".`,
    };
  }
  return { authorized: true, role };
}

/**
 * Moderates a user-submitted report in the human verification queue and produces
 * an auditable correction history entry.
 */
export function moderateUserReport({
  report,
  decision,
  actor,
  verificationNote = '',
  sourceUrl = '',
  now = new Date(),
} = {}) {
  if (!report || typeof report !== 'object') {
    return { ok: false, status: 400, error: 'Target report is required.' };
  }

  const auth = authorizeHumanVerifier(actor, report.state);
  if (!auth.authorized) {
    return { ok: false, status: auth.status, error: auth.error };
  }

  const nextStatus = DECISION_TO_STATUS[decision];
  if (!nextStatus) {
    return { ok: false, status: 400, error: `Invalid moderation decision: ${decision}` };
  }

  const piiCheck = detectSensitiveSubmissionData(verificationNote);
  if (piiCheck.hasSensitiveData) {
    return { ok: false, status: 400, error: 'Verification note must not contain sensitive PII or credentials.' };
  }

  const cleanNote = sanitizePlainText(verificationNote, { max: 500, multiline: true });
  if (cleanNote.length < 8) {
    return { ok: false, status: 400, error: 'Provide a verification note (at least 8 characters).' };
  }

  const cleanSourceUrl = safeHttpUrl(sourceUrl);
  if (decision === VALID_REPORT_DECISIONS.APPROVE_VERIFIED && !cleanSourceUrl) {
    return {
      ok: false,
      status: 400,
      error: 'Approving a verified entry requires a valid https:// official source URL.',
    };
  }

  const timestamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const updatedReport = {
    ...report,
    verificationStatus: nextStatus,
    reviewedAt: timestamp,
    reviewedByRole: auth.role,
    verificationNote: cleanNote,
    verifiedSourceUrl: cleanSourceUrl || report.verifiedSourceUrl || '',
  };

  const historyEntry = {
    historyId: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    targetId: report.reportId,
    targetLabel: `${report.facilityName} (${report.category})`,
    action: decision,
    previousStatus: report.verificationStatus,
    newStatus: nextStatus,
    reviewerRole: auth.role,
    verificationNote: cleanNote,
    sourceUrl: cleanSourceUrl || '',
    timestamp,
    verificationSeal: generateFeeAuditSeal(report.reportId, timestamp),
  };

  return {
    ok: true,
    updatedReport,
    historyEntry,
  };
}

/**
 * Computes checklist completion counts safely.
 */
export function computeChecklistCompletion(checkedIds = [], items = DOCUMENT_CHECKLIST_ITEMS) {
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const total = items.length;
  const completed = items.filter((item) => checkedSet.has(item.id)).length;
  const mandatoryRemaining = items.filter((item) => item.mandatory && !checkedSet.has(item.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, mandatoryRemaining, percent };
}

/**
 * Builds a bereavement-safe, zero-PII printable evidence and request summary.
 */
export function buildPrintableAuditSummary({
  facility,
  authority,
  checkedDocIds = [],
  checkedReceiptIds = [],
  userReports = [],
  referenceDate = new Date(),
} = {}) {
  if (!facility) {
    return 'No facility selected. Select a public cremation or burial facility to generate an evidence summary.';
  }

  const anomalies = evaluateRecordAnomalies(facility, referenceDate);
  const feeSummary = summarizePublishedFees(facility);
  const docStats = computeChecklistCompletion(checkedDocIds, DOCUMENT_CHECKLIST_ITEMS);
  const receiptStats = computeChecklistCompletion(checkedReceiptIds, RECEIPT_AUDIT_CHECKLIST_ITEMS);
  const jurisdictionText = getApplicabilityLabel(facility);
  const facilityReports = userReports.filter((r) => r.facilityId === facility.id);

  const lines = [
    '============================================================',
    'CIVIC HELP SETU — PUBLIC CREMATION & BURIAL AUDIT SUMMARY',
    '============================================================',
    `Facility: ${facility.facilityName}`,
    `Managing Authority: ${authority?.name || facility.authorityId}`,
    `Jurisdiction: ${jurisdictionText}`,
    `Address: ${facility.address}, PIN ${facility.pincode}`,
    `Scheme / Fee-Schedule Year: ${facility.schemeYear}`,
    `Effective Window: ${facility.effectiveWindow?.effectiveFrom || 'Unpublished'} to ${facility.effectiveWindow?.validUntil || 'Unpublished'}`,
    `Circular Ref: ${facility.sourceProvenance?.circularRef || 'Not published'}`,
    `Official Source: ${facility.sourceProvenance?.sourceUrl || 'Not published'}`,
    `Last Verified: ${facility.sourceProvenance?.lastVerified || 'Unverified'} (${anomalies.freshness.state})`,
    `Official Helplines: ${(authority?.officialHelplines || []).join(', ') || 'Check municipal directory'}`,
    '',
    '--- SERVICE & NOTICE STATUS ---',
    `Service Status: ${facility.serviceStatus} (${facility.serviceStatusReason || 'No remarks'})`,
  ];

  if (anomalies.hasChangedNotice) {
    lines.push(`CHANGED NOTICE (${facility.changedNotice.effectiveDate}): ${facility.changedNotice.updatedSummary}`);
  }
  if (anomalies.hasConflictingRules) {
    lines.push(`CONFLICTING RULES (${facility.conflictingRules.conflictTopic}):`);
    lines.push(`  - Source A: ${facility.conflictingRules.sourceA.label} -> ${facility.conflictingRules.sourceA.ruleText}`);
    lines.push(`  - Source B: ${facility.conflictingRules.sourceB.label} -> ${facility.conflictingRules.sourceB.ruleText}`);
  }
  if (anomalies.hasMissingData) {
    lines.push(`MISSING OFFICIAL DATA: ${(facility.missingFields || []).join(', ') || 'Fee schedule unpublished'}`);
  }
  if (anomalies.hasStaleOrBrokenLink || anomalies.isExpiredSource) {
    lines.push(`SOURCE / LINK WARNING: ${anomalies.freshness.reason} ${anomalies.linkHealth.message}`);
  }

  lines.push('', '--- PUBLISHED FEE COMPONENTS ---');
  if (feeSummary.status === 'missing') {
    lines.push('Official fee schedule not published online. Confirm printed municipal receipt at counter.');
  } else {
    feeSummary.components.forEach((comp) => {
      lines.push(
        `- ${comp.item}: ₹${comp.amountInr ?? 'Unpublished'} (${comp.mandatory ? 'Mandatory' : 'Optional'}) | Exemption: ${comp.exemptionRule}`
      );
    });
  }

  lines.push(
    '',
    '--- PRIVATE CHECKLIST PROGRESS ---',
    `Document Readiness: ${docStats.completed}/${docStats.total} items checked (${docStats.mandatoryRemaining} mandatory remaining)`,
    `Fee Receipt Audit: ${receiptStats.completed}/${receiptStats.total} items checked (${receiptStats.mandatoryRemaining} mandatory remaining)`
  );

  if (facilityReports.length > 0) {
    lines.push('', '--- USER-SUBMITTED REPORTS (SEPARATE FROM OFFICIAL DATA) ---');
    facilityReports.forEach((rep) => {
      lines.push(
        `- [${rep.verificationStatus.toUpperCase()}] Seal ${rep.verificationSeal} | ${rep.category} | Observed: ${rep.claimedAmountInr !== null ? `₹${rep.claimedAmountInr}` : 'N/A'} | ${redactSensitiveSubmissionText(rep.summary, 300)}`
      );
    });
  }

  lines.push(
    '',
    '--- PRIVACY & NON-GUARANTEE DISCLAIMER ---',
    '1. Zero PII (no Aadhaar, PAN, OTP, password, phone, email, or deceased personal records) is stored in this summary.',
    '2. Live furnace/burial slot availability is NOT tracked or implied.',
    '3. No fee waiver, eligibility, legal, or complaint outcome is guaranteed or fabricated.'
  );

  return lines.join('\n');
}

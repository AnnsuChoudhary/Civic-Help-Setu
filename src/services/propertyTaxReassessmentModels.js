/**
 * Reusable domain models, provenance validators, and privacy guards for the
 * Municipal Property Tax Assessment Objection and Reassessment Planner (#3828).
 *
 * Design principles:
 * - Separates official verified records (`official_verified`) from user observations (`user_submitted`).
 * - Retains source URL, publication date, verification date, and supersession history on every rule.
 * - Never invents legal conclusions, entitlements, fees, deadlines, or statuses from incomplete records.
 * - Rejects or redacts credentials and unnecessary sensitive personal data.
 */

import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isOfficialSource } from './correctionBannerService.js';

export const FRESH_SOURCE_DAYS = 90;
export const AGING_SOURCE_DAYS = 180;

export const DATA_ORIGINS = Object.freeze({
  OFFICIAL_VERIFIED: 'official_verified',
  USER_SUBMITTED: 'user_submitted',
  HUMAN_REVIEWED_CORRECTION: 'human_reviewed_correction',
});

export const RULE_SOURCE_STATUS = Object.freeze({
  VERIFIED: 'verified',
  AMENDED: 'amended',
  STALE: 'stale',
  SUPERSEDED: 'superseded',
  CONFLICTING: 'conflicting',
  UNVERIFIED: 'unverified',
  MISSING: 'missing',
});

export const CASE_TRACKER_STATUS = Object.freeze({
  DRAFT_OBSERVATION: 'draft_observation',
  AWAITING_HUMAN_REVIEW: 'awaiting_human_review',
  NEEDS_VERIFICATION: 'needs_verification',
  READY_TO_FILE: 'ready_to_file',
  OBJECTION_FILED: 'objection_filed',
  INSPECTION_SCHEDULED: 'inspection_scheduled',
  REASSESSMENT_ISSUED: 'reassessment_issued',
  APPEAL_FILED: 'appeal_filed',
  RESOLVED: 'resolved',
  CLOSED_WITHOUT_CHANGE: 'closed_without_change',
});

export const ALLOWED_CASE_TRANSITIONS = Object.freeze({
  [CASE_TRACKER_STATUS.DRAFT_OBSERVATION]: [
    CASE_TRACKER_STATUS.AWAITING_HUMAN_REVIEW,
    CASE_TRACKER_STATUS.NEEDS_VERIFICATION,
    CASE_TRACKER_STATUS.READY_TO_FILE,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.AWAITING_HUMAN_REVIEW]: [
    CASE_TRACKER_STATUS.NEEDS_VERIFICATION,
    CASE_TRACKER_STATUS.READY_TO_FILE,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.NEEDS_VERIFICATION]: [
    CASE_TRACKER_STATUS.AWAITING_HUMAN_REVIEW,
    CASE_TRACKER_STATUS.READY_TO_FILE,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.READY_TO_FILE]: [
    CASE_TRACKER_STATUS.OBJECTION_FILED,
    CASE_TRACKER_STATUS.AWAITING_HUMAN_REVIEW,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.OBJECTION_FILED]: [
    CASE_TRACKER_STATUS.INSPECTION_SCHEDULED,
    CASE_TRACKER_STATUS.REASSESSMENT_ISSUED,
    CASE_TRACKER_STATUS.APPEAL_FILED,
    CASE_TRACKER_STATUS.RESOLVED,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.INSPECTION_SCHEDULED]: [
    CASE_TRACKER_STATUS.REASSESSMENT_ISSUED,
    CASE_TRACKER_STATUS.APPEAL_FILED,
    CASE_TRACKER_STATUS.RESOLVED,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.REASSESSMENT_ISSUED]: [
    CASE_TRACKER_STATUS.RESOLVED,
    CASE_TRACKER_STATUS.APPEAL_FILED,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.APPEAL_FILED]: [
    CASE_TRACKER_STATUS.REASSESSMENT_ISSUED,
    CASE_TRACKER_STATUS.RESOLVED,
    CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE,
  ],
  [CASE_TRACKER_STATUS.RESOLVED]: [],
  [CASE_TRACKER_STATUS.CLOSED_WITHOUT_CHANGE]: [],
});

export const HUMAN_REVIEW_TYPES = Object.freeze({
  RULE_CORRECTION: 'rule_correction',
  SOURCE_OR_NOTICE_CONFLICT: 'source_or_notice_conflict',
  EXTRACTED_CLAUSE: 'extracted_clause',
  SENSITIVE_SUBMISSION: 'sensitive_submission',
});

export const HUMAN_REVIEW_STATUS = Object.freeze({
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  NEEDS_CLARIFICATION: 'needs_clarification',
  REJECTED: 'rejected',
  ESCALATED: 'escalated',
});

export const GEOGRAPHY_LEVELS = Object.freeze({
  STATE_UT: 'state_ut',
  DISTRICT: 'district',
  MUNICIPALITY: 'municipality',
  ZONE_WARD: 'zone_ward',
});

export const CATEGORY_DOMAINS = Object.freeze({
  OCCUPANCY: 'occupancy',
  STRUCTURE: 'structure',
  OBJECTION_GROUND: 'objection_ground',
  REBATE: 'rebate',
  EXEMPTION: 'exemption',
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!ISO_DATE_RE.test(trimmed)) return false;
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === trimmed;
}

const SENSITIVE_PATTERNS = Object.freeze([
  { kind: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]', severity: 'block' },
  { kind: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]', severity: 'block' },
  {
    kind: 'credential',
    regex: /\b(?:password|passcode|otp|pin\s*code|secret\s*key|bearer\s+[A-Za-z0-9._-]+|biometric|fingerprint|iris|cookie)\b/gi,
    replacement: '[REDACTED-CREDENTIAL]',
    severity: 'block',
  },
  {
    kind: 'jwt',
    regex: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*\b/g,
    replacement: '[REDACTED-TOKEN]',
    severity: 'block',
  },
  { kind: 'phone', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]', severity: 'redact' },
  {
    kind: 'email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
    severity: 'redact',
  },
  {
    kind: 'bank_account',
    regex: /\b(?:acct|account|ifsc|upi)\b\s*[:#-]?\s*[A-Za-z0-9@._-]{6,24}\b|\b\d{11,18}\b/gi,
    replacement: '[REDACTED-ACCOUNT]',
    severity: 'block',
  },
]);

/**
 * Scans arbitrary text or object payloads for credentials and unnecessary PII.
 * Distinguishes hard-block items (credentials, Aadhaar, PAN, tokens, bank accounts)
 * from redactable contact identifiers (phone, email).
 */
export function scanSensitiveInput(payload) {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload ?? '');
  const findings = [];
  for (const rule of SENSITIVE_PATTERNS) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(text)) {
      findings.push({ kind: rule.kind, severity: rule.severity });
    }
  }
  return {
    hasBlockingData: findings.some((f) => f.severity === 'block'),
    hasSensitiveData: findings.length > 0,
    findings,
  };
}

export function hasForbiddenSensitiveData(payload) {
  return scanSensitiveInput(payload).hasBlockingData;
}

export function redactSensitiveText(input, { max = 1000, multiline = true } = {}) {
  if (typeof input !== 'string') return '';
  let out = sanitizePlainText(input, { max, multiline });
  for (const rule of SENSITIVE_PATTERNS) {
    rule.regex.lastIndex = 0;
    out = out.replace(rule.regex, rule.replacement);
  }
  return out.trim();
}

/**
 * Reusable Authority model (ULB, municipal corporation, council, or statutory board).
 */
export function createAuthorityModel(raw = {}) {
  const id = sanitizePlainText(raw.id || '', { max: 64, multiline: false });
  const name = sanitizePlainText(raw.name || '', { max: 160, multiline: false });
  const portalUrl = raw.portalUrl ? safeHttpUrl(raw.portalUrl) : '';
  return Object.freeze({
    id,
    name: name || 'Unverified Municipal Authority',
    shortName: sanitizePlainText(raw.shortName || '', { max: 32, multiline: false }) || id || 'UNVERIFIED',
    stateCode: sanitizePlainText(raw.stateCode || '', { max: 16, multiline: false }),
    stateName: sanitizePlainText(raw.stateName || '', { max: 80, multiline: false }),
    authorityType: sanitizePlainText(raw.authorityType || 'urban_local_body', { max: 48, multiline: false }),
    statutoryAct: sanitizePlainText(raw.statutoryAct || '', { max: 200, multiline: false }) || null,
    assessmentSystem: sanitizePlainText(raw.assessmentSystem || '', { max: 80, multiline: false }) || null,
    portalUrl: portalUrl || null,
    isOfficialDomain: portalUrl ? isOfficialSource(portalUrl) : false,
    grievanceChannel: sanitizePlainText(raw.grievanceChannel || '', { max: 240, multiline: false }) || null,
    appellateBody: sanitizePlainText(raw.appellateBody || '', { max: 180, multiline: false }) || null,
    verified: Boolean(raw.verified && id && name && portalUrl),
  });
}

/**
 * Reusable Geography model (State/UT -> District -> Municipality -> Zone/Ward).
 */
export function createGeographyModel(raw = {}) {
  return Object.freeze({
    id: sanitizePlainText(raw.id || '', { max: 64, multiline: false }),
    level: Object.values(GEOGRAPHY_LEVELS).includes(raw.level) ? raw.level : GEOGRAPHY_LEVELS.ZONE_WARD,
    name: sanitizePlainText(raw.name || '', { max: 120, multiline: false }) || 'Unspecified Geography',
    stateCode: sanitizePlainText(raw.stateCode || '', { max: 16, multiline: false }),
    authorityId: sanitizePlainText(raw.authorityId || '', { max: 64, multiline: false }) || null,
    parentGeographyId: sanitizePlainText(raw.parentGeographyId || '', { max: 64, multiline: false }) || null,
    zoneCode: sanitizePlainText(raw.zoneCode || '', { max: 32, multiline: false }) || null,
    hasVerifiedRateSchedule: Boolean(raw.hasVerifiedRateSchedule),
    missingReason: raw.missingReason ? sanitizePlainText(raw.missingReason, { max: 200, multiline: false }) : null,
  });
}

/**
 * Reusable Category model (occupancy, structure, rebate, exemption, objection ground).
 */
export function createCategoryModel(raw = {}) {
  return Object.freeze({
    id: sanitizePlainText(raw.id || '', { max: 64, multiline: false }),
    domain: Object.values(CATEGORY_DOMAINS).includes(raw.domain) ? raw.domain : CATEGORY_DOMAINS.OCCUPANCY,
    label: sanitizePlainText(raw.label || '', { max: 120, multiline: false }) || 'Uncategorized',
    plainLanguageHint: sanitizePlainText(raw.plainLanguageHint || '', { max: 260, multiline: true }),
    requiresSupportingDocument: Boolean(raw.requiresSupportingDocument),
  });
}

/**
 * Reusable Effective Date Range model.
 */
export function createEffectiveDateRange(raw = {}) {
  const effectiveFrom = isValidIsoDate(raw.effectiveFrom) ? raw.effectiveFrom.trim() : null;
  const effectiveTo = isValidIsoDate(raw.effectiveTo) ? raw.effectiveTo.trim() : null;
  const isInvalidOrder = Boolean(effectiveFrom && effectiveTo && effectiveTo < effectiveFrom);

  return Object.freeze({
    effectiveFrom,
    effectiveTo: isInvalidOrder ? null : effectiveTo,
    assessmentYear: sanitizePlainText(raw.assessmentYear || '', { max: 24, multiline: false }) || null,
    isInvalidOrder,
    hasCompleteEffectiveWindow: Boolean(effectiveFrom && !isInvalidOrder),
  });
}

export function isEffectiveOnDate(effectiveRange, targetDateIso) {
  if (!effectiveRange?.effectiveFrom || !isValidIsoDate(targetDateIso)) {
    return { effective: false, uncertain: true, reason: 'Missing effectiveFrom or target assessment date.' };
  }
  if (effectiveRange.isInvalidOrder) {
    return { effective: false, uncertain: true, reason: 'Invalid effective date range (effectiveTo precedes effectiveFrom).' };
  }
  if (targetDateIso < effectiveRange.effectiveFrom) {
    return { effective: false, uncertain: false, reason: `Not yet in force (starts ${effectiveRange.effectiveFrom}).` };
  }
  if (effectiveRange.effectiveTo && targetDateIso > effectiveRange.effectiveTo) {
    return { effective: false, uncertain: false, reason: `Superseded or expired after ${effectiveRange.effectiveTo}.` };
  }
  return { effective: true, uncertain: false, reason: 'Within active effective window.' };
}

/**
 * Reusable Status Record model with origin separation and reason tracking.
 */
export function createStatusRecord({
  status,
  dataOrigin = DATA_ORIGINS.OFFICIAL_VERIFIED,
  uncertain = false,
  reason = '',
  updatedAt = null,
}) {
  return Object.freeze({
    status: sanitizePlainText(status || RULE_SOURCE_STATUS.UNVERIFIED, { max: 48, multiline: false }),
    dataOrigin: Object.values(DATA_ORIGINS).includes(dataOrigin) ? dataOrigin : DATA_ORIGINS.USER_SUBMITTED,
    uncertain: Boolean(uncertain),
    reason: sanitizePlainText(reason || '', { max: 240, multiline: false }) || null,
    updatedAt: isValidIsoDate(updatedAt) ? updatedAt : null,
  });
}

export function isValidCaseTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_CASE_TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

/**
 * Evaluates source freshness relative to referenceDateIso without mutating inputs.
 */
export function evaluateSourceFreshness(verificationDateIso, referenceDateIso) {
  if (!isValidIsoDate(verificationDateIso) || !isValidIsoDate(referenceDateIso)) {
    return { state: 'unknown', ageDays: null, isStale: true, needsVerification: true };
  }
  const verifiedMs = Date.parse(`${verificationDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24));

  if (ageDays < 0) {
    return { state: 'future_dated', ageDays, isStale: true, needsVerification: true };
  }
  if (ageDays <= FRESH_SOURCE_DAYS) {
    return { state: 'fresh', ageDays, isStale: false, needsVerification: false };
  }
  if (ageDays <= AGING_SOURCE_DAYS) {
    return { state: 'aging', ageDays, isStale: false, needsVerification: true };
  }
  return { state: 'stale', ageDays, isStale: true, needsVerification: true };
}

/**
 * Reusable Official Source Record model preserving URL, publication date,
 * verification date, and supersession history.
 */
export function createOfficialSourceRecord(raw = {}, referenceDateIso = '2026-12-19') {
  const url = raw.url ? safeHttpUrl(raw.url) : '';
  const publicationDate = isValidIsoDate(raw.publicationDate) ? raw.publicationDate.trim() : null;
  const verificationDate = isValidIsoDate(raw.verificationDate) ? raw.verificationDate.trim() : null;
  const freshness = evaluateSourceFreshness(verificationDate, referenceDateIso);
  const supersessionHistory = Array.isArray(raw.supersessionHistory)
    ? raw.supersessionHistory.map((entry) => ({
        version: sanitizePlainText(entry.version || '', { max: 40, multiline: false }),
        circularNumber: sanitizePlainText(entry.circularNumber || '', { max: 80, multiline: false }) || null,
        publicationDate: isValidIsoDate(entry.publicationDate) ? entry.publicationDate.trim() : null,
        effectiveFrom: isValidIsoDate(entry.effectiveFrom) ? entry.effectiveFrom.trim() : null,
        effectiveTo: isValidIsoDate(entry.effectiveTo) ? entry.effectiveTo.trim() : null,
        supersededBy: sanitizePlainText(entry.supersededBy || '', { max: 80, multiline: false }) || null,
        changeSummary: sanitizePlainText(entry.changeSummary || '', { max: 240, multiline: false }),
        url: entry.url ? safeHttpUrl(entry.url) || null : null,
      }))
    : [];

  const isOfficialDomain = url ? isOfficialSource(url) : false;
  const missingTraceability = [];
  if (!url) missingTraceability.push('url');
  if (!publicationDate) missingTraceability.push('publicationDate');
  if (!verificationDate) missingTraceability.push('verificationDate');

  return Object.freeze({
    sourceId: sanitizePlainText(raw.sourceId || '', { max: 64, multiline: false }),
    title: sanitizePlainText(raw.title || '', { max: 200, multiline: false }) || 'Untitled Source Record',
    authorityName: sanitizePlainText(raw.authorityName || '', { max: 160, multiline: false }) || 'Unverified Authority',
    circularNumber: sanitizePlainText(raw.circularNumber || '', { max: 80, multiline: false }) || null,
    url: url || null,
    isOfficialDomain,
    publicationDate,
    verificationDate,
    freshness,
    supersedesRuleId: sanitizePlainText(raw.supersedesRuleId || '', { max: 64, multiline: false }) || null,
    supersededByRuleId: sanitizePlainText(raw.supersededByRuleId || '', { max: 64, multiline: false }) || null,
    supersessionHistory: Object.freeze(supersessionHistory),
    missingTraceability: Object.freeze(missingTraceability),
    isFullyTraceable: missingTraceability.length === 0,
  });
}

/**
 * Resolves the supersession chain for a given rule ID from a list of rules.
 */
export function buildSupersessionChain(ruleId, rules = []) {
  const byId = new Map(rules.map((r) => [r.ruleId, r]));
  const visited = new Set();
  const ancestors = [];
  const descendants = [];

  let current = byId.get(ruleId);
  while (current?.source?.supersedesRuleId && !visited.has(current.source.supersedesRuleId)) {
    const prevId = current.source.supersedesRuleId;
    visited.add(prevId);
    const prevRule = byId.get(prevId);
    if (!prevRule) break;
    ancestors.push({
      ruleId: prevRule.ruleId,
      title: prevRule.title,
      publicationDate: prevRule.source?.publicationDate || null,
      effectiveFrom: prevRule.effectiveDates?.effectiveFrom || null,
      effectiveTo: prevRule.effectiveDates?.effectiveTo || null,
      status: prevRule.status,
    });
    current = prevRule;
  }

  visited.clear();
  current = byId.get(ruleId);
  while (current?.source?.supersededByRuleId && !visited.has(current.source.supersededByRuleId)) {
    const nextId = current.source.supersededByRuleId;
    visited.add(nextId);
    const nextRule = byId.get(nextId);
    if (!nextRule) break;
    descendants.push({
      ruleId: nextRule.ruleId,
      title: nextRule.title,
      publicationDate: nextRule.source?.publicationDate || null,
      effectiveFrom: nextRule.effectiveDates?.effectiveFrom || null,
      status: nextRule.status,
    });
    current = nextRule;
  }

  return {
    ruleId,
    ancestors: ancestors.reverse(),
    descendants,
    hasSupersessionHistory:
      ancestors.length > 0 ||
      descendants.length > 0 ||
      Boolean(byId.get(ruleId)?.source?.supersessionHistory?.length),
  };
}

/**
 * Detects duplicate notice/case records sharing normalized authority, masked property ref,
 * and assessment year (excluding explicitly linked amended notices unless conflicting).
 */
export function detectDuplicateRecords(records = []) {
  const groups = new Map();
  for (const record of records) {
    if (!record) continue;
    const authority = String(record.authorityId || '').trim().toUpperCase();
    const propRef = String(record.maskedPropertyRef || '').trim().toUpperCase();
    const year = String(record.assessmentYear || '').trim();
    if (!authority || !propRef || !year) continue;
    const key = `${authority}::${propRef}::${year}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }

  const duplicates = [];
  for (const [groupKey, items] of groups.entries()) {
    if (items.length < 2) continue;
    const unlinkedOrConflicting = [];
    const amounts = new Set(
      items
        .map((item) => (Number.isFinite(Number(item.assessedAnnualTaxInr)) ? Number(item.assessedAnnualTaxInr) : null))
        .filter((v) => v !== null)
    );
    const noticeNumbers = new Set(items.map((item) => String(item.noticeNumber || '').trim()).filter(Boolean));
    const hasAmendedLink = items.some((item) => Boolean(item.supersedesNoticeNumber || item.amendedNoticeNumber));

    for (const item of items) {
      unlinkedOrConflicting.push(item.noticeNumber || item.caseId || 'unnamed-record');
    }

    duplicates.push({
      groupKey,
      count: items.length,
      recordIds: unlinkedOrConflicting,
      hasConflictingAmounts: amounts.size > 1,
      distinctAmountsInr: [...amounts],
      distinctNoticeNumbers: [...noticeNumbers],
      isUnresolvedDuplicate: !hasAmendedLink || amounts.size > 1,
      severity: amounts.size > 1 ? 'conflict' : 'duplicate',
      message:
        amounts.size > 1
          ? `Conflicting duplicate records (${items.length}) for same property/year with different demand amounts.`
          : `Duplicate assessment records (${items.length}) detected for the same property reference and assessment year.`,
    });
  }

  return duplicates;
}

/**
 * Evaluates an original -> amended notice chain, computing demand deltas and
 * flagging missing service dates or supersession gaps without inventing deadlines.
 */
export function detectAmendedNoticeChain(originalNotice, amendedNotice) {
  if (!originalNotice && !amendedNotice) {
    return { hasAmendment: false, complete: false, uncertaintyFlags: ['No notice records provided.'] };
  }
  if (!amendedNotice) {
    const missingServiceDate = !isValidIsoDate(originalNotice?.serviceDate);
    return {
      hasAmendment: false,
      complete: !missingServiceDate,
      activeNotice: originalNotice,
      supersededNotice: null,
      demandDeltaInr: null,
      uncertaintyFlags: missingServiceDate
        ? ['Original notice service date is missing; objection filing deadline cannot be calculated.']
        : [],
    };
  }

  const origAmount = Number(originalNotice?.assessedAnnualTaxInr);
  const amendAmount = Number(amendedNotice?.assessedAnnualTaxInr);
  const hasAmounts = Number.isFinite(origAmount) && Number.isFinite(amendAmount);
  const demandDeltaInr = hasAmounts ? Number((amendAmount - origAmount).toFixed(2)) : null;

  const uncertaintyFlags = [];
  if (!isValidIsoDate(amendedNotice.serviceDate)) {
    uncertaintyFlags.push('Amended notice service date is missing; revised objection deadline cannot be inferred.');
  }
  if (
    originalNotice?.noticeNumber &&
    amendedNotice?.supersedesNoticeNumber &&
    originalNotice.noticeNumber !== amendedNotice.supersedesNoticeNumber
  ) {
    uncertaintyFlags.push(
      `Amended notice references "${amendedNotice.supersedesNoticeNumber}", which does not match original notice "${originalNotice.noticeNumber}".`
    );
  }
  if (
    isValidIsoDate(originalNotice?.issuedDate) &&
    isValidIsoDate(amendedNotice?.issuedDate) &&
    amendedNotice.issuedDate < originalNotice.issuedDate
  ) {
    uncertaintyFlags.push('Amended notice issue date precedes the original notice issue date; verify sequence.');
  }

  return {
    hasAmendment: true,
    complete: uncertaintyFlags.length === 0 && hasAmounts,
    activeNotice: amendedNotice,
    supersededNotice: originalNotice || null,
    demandDeltaInr,
    supersessionSummary: originalNotice
      ? `Notice ${amendedNotice.noticeNumber || '[unnumbered]'} supersedes ${originalNotice.noticeNumber || '[original]'}.`
      : 'Amended notice recorded without prior notice details.',
    uncertaintyFlags,
  };
}

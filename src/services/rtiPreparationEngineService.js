/**
 * Public RTI Deadline, Transfer and First-Appeal Preparation Engine Service (#3809)
 *
 * Implements:
 * - Explicit modeling of public authority, geography, service category, and effective period
 * - Official source URL validation and publication/effective/verification date retention
 * - Strict non-inference engine: never infers eligibility, deadlines, fees, or legal outcomes
 *   without a current, verified, complete, non-conflicting authoritative source
 * - Explicit representation of UNKNOWN, UNAVAILABLE, STALE, and CONFLICTING records
 * - Focused RTI question drafting and Section 19(1) First Appeal preparation
 * - Private user-entered case milestones and downloadable chronology (JSON & Markdown)
 * - Strict separation of official records vs. private-by-default community observations
 * - Human review queue for corrections, conflicts, outdated entries, and duplicate reports
 *   with immutable audit history
 * - Zero-credential / zero-sensitive-PII input enforcement
 */

import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import {
  RULE_STATUS,
  resolveRuleStatus,
  validateRuleTemporalRange,
} from './temporalJurisdictionRetrievalService.js';
import {
  APPLICANT_ROLES,
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  AUTHORITY_TYPES,
  COMMUNITY_OBSERVATION_FIXTURES,
  EFFECTIVE_LIFECYCLE_STATUS,
  FIRST_APPEAL_CHECKLIST,
  FOCUSED_QUESTION_TEMPLATES,
  INDIAN_STATES_AND_UTS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  OFFICIAL_AUTHORITY_DIRECTORY,
  OFFICIAL_RTI_RULES,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_FIXTURES,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  RTI_GLOSSARY,
  RTI_REPLY_OUTCOMES,
  RTI_TRANSLATIONS,
  SCHEMA_VERSION,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  SUPPORTED_RTI_LANGUAGES,
  VERIFICATION_STATUS,
  WORKFLOW_ASSESSMENT_STATUS,
} from '../data/rtiPreparationEngineData.js';

export {
  APPLICANT_ROLES,
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  AUTHORITY_TYPES,
  EFFECTIVE_LIFECYCLE_STATUS,
  FIRST_APPEAL_CHECKLIST,
  FOCUSED_QUESTION_TEMPLATES,
  INDIAN_STATES_AND_UTS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  RTI_GLOSSARY,
  RTI_REPLY_OUTCOMES,
  RTI_TRANSLATIONS,
  SCHEMA_VERSION,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  SUPPORTED_RTI_LANGUAGES,
  VERIFICATION_STATUS,
  WORKFLOW_ASSESSMENT_STATUS,
};

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'moderator',
  'archivist',
  'admin',
]);

const SENSITIVE_PII_PATTERNS = [
  { code: 'AADHAAR', label: 'Aadhaar number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  {
    code: 'PHONE',
    label: 'Phone number',
    regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/,
  },
  { code: 'EMAIL', label: 'Email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'VOTER_ID', label: 'Voter ID (EPIC)', regex: /\b[A-Z]{3}[0-9]{7}\b/ },
  { code: 'PASSPORT', label: 'Passport number', regex: /\b[A-PR-WY][0-9]{7}\b/ },
  { code: 'IFSC', label: 'Bank IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  {
    code: 'CREDENTIAL',
    label: 'Password, OTP, or auth token',
    regex:
      /\b(?:otp|password|passcode|pin\s*code|secret[_-]?key|access[_-]?token|bearer\s+[a-z0-9._-]+|eyJ[a-z0-9_-]{6,})\b/i,
  },
];

/**
 * Inspects arbitrary input text or object for credentials or sensitive personal data.
 * @param {unknown} payload
 * @returns {{ safe: boolean, violations: string[] }}
 */
export function validateNoCredentialsOrSensitivePII(payload) {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload ?? '');
  const violations = [];
  for (const rule of SENSITIVE_PII_PATTERNS) {
    if (rule.regex.test(serialized)) {
      violations.push(rule.label);
    }
  }
  return {
    safe: violations.length === 0,
    violations,
  };
}

/**
 * Parses an ISO date or YYYY-MM-DD string anchored to noon IST (+05:30).
 * @param {string|number|Date|null|undefined} input
 * @returns {number} Epoch ms or NaN
 */
export function parseIstTimestamp(input) {
  if (input === null || input === undefined || input === '') return NaN;
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  if (input instanceof Date) return Number.isFinite(input.getTime()) ? input.getTime() : NaN;
  const raw = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T12:00:00+05:30`).getTime();
  }
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : NaN;
}

function addDaysIso(baseMs, days) {
  const dt = new Date(baseMs + days * 86_400_000);
  return dt.toISOString().split('T')[0];
}

function addHoursIso(baseMs, hours) {
  const dt = new Date(baseMs + hours * 3_600_000);
  return dt.toISOString().split('T')[0];
}

/**
 * Evaluates authoritative status, staleness, conflicts, completeness, and temporal lifecycle
 * for an official RTI rule or authority directory record.
 */
export function evaluateRecordAuthoritativeStatus(
  record,
  referenceDate = new Date().toISOString()
) {
  if (!record || typeof record !== 'object') {
    return {
      isOfficialRecord: false,
      verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
      effectiveLifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN,
      isAuthoritativeCurrent: false,
      staleDays: null,
      safeOfficialUrl: '',
      missingFields: ['record'],
      warnings: ['INCOMPLETE_RECORD'],
    };
  }

  const isOfficialRecord = record.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD;
  const refMs = parseIstTimestamp(referenceDate);
  const effectiveRefMs = Number.isFinite(refMs) ? refMs : Date.now();

  const safeOfficialUrl = safeHttpUrl(record.source?.officialUrl || '');
  const missingFields = Array.isArray(record.source?.missingFields)
    ? [...record.source.missingFields]
    : [];

  if (!record.authority?.name && !missingFields.includes('authority.name')) {
    missingFields.push('authority.name');
  }
  if (!record.authority?.authorityType && !missingFields.includes('authority.authorityType')) {
    missingFields.push('authority.authorityType');
  }
  if (!record.geography?.jurisdictionLevel && !missingFields.includes('geography.jurisdictionLevel')) {
    missingFields.push('geography.jurisdictionLevel');
  }
  if (!safeOfficialUrl && !missingFields.includes('officialUrl')) {
    missingFields.push('officialUrl');
  }
  if (!record.effectivePeriod?.effectiveFrom && !missingFields.includes('effectiveFrom')) {
    missingFields.push('effectiveFrom');
  }

  const ep = record.effectivePeriod || {};
  let effectiveLifecycleStatus = EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN;
  if (ep.effectiveFrom) {
    const temporalValidation = validateRuleTemporalRange({
      effectiveFrom: ep.effectiveFrom,
      effectiveTo: ep.effectiveTo || null,
    });
    if (temporalValidation.valid) {
      const ruleStatus = resolveRuleStatus(
        {
          effectiveFrom: ep.effectiveFrom,
          effectiveTo: ep.effectiveTo || null,
          supersededBy: ep.supersededBy || null,
        },
        effectiveRefMs
      );
      effectiveLifecycleStatus =
        ruleStatus === RULE_STATUS.CURRENT
          ? EFFECTIVE_LIFECYCLE_STATUS.CURRENT
          : ruleStatus === RULE_STATUS.HISTORICAL
            ? EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL
            : ruleStatus === RULE_STATUS.FUTURE_EFFECTIVE
              ? EFFECTIVE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE
              : ruleStatus === RULE_STATUS.SUPERSEDED
                ? EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED
                : EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN;
    }
  }

  const verifiedMs = parseIstTimestamp(ep.lastVerifiedAt);
  const staleDays = Number.isFinite(verifiedMs)
    ? Math.floor((effectiveRefMs - verifiedMs) / 86_400_000)
    : null;

  let verificationStatus = record.verificationStatus || VERIFICATION_STATUS.UNVERIFIED;
  const warnings = [];

  if (missingFields.length > 0 || verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    verificationStatus = VERIFICATION_STATUS.INCOMPLETE;
    warnings.push('INCOMPLETE_RECORD');
  } else if (verificationStatus === VERIFICATION_STATUS.CONFLICTING || record.source?.conflictNote) {
    verificationStatus = VERIFICATION_STATUS.CONFLICTING;
    warnings.push('CONFLICTING_SOURCES');
  } else if (verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
    warnings.push('UNVERIFIED_SOURCE');
  } else if (!Number.isFinite(verifiedMs) || staleDays > STALE_VERIFICATION_DAYS) {
    verificationStatus = VERIFICATION_STATUS.STALE;
    warnings.push('STALE_SOURCE');
  }

  if (effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL) {
    warnings.push('HISTORICAL_RECORD');
  } else if (effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED) {
    warnings.push('SUPERSEDED_RECORD');
  } else if (effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE) {
    warnings.push('FUTURE_EFFECTIVE_RECORD');
  } else if (effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN) {
    warnings.push('UNKNOWN_EFFECTIVE_PERIOD');
  }

  const isAuthoritativeCurrent =
    isOfficialRecord &&
    verificationStatus === VERIFICATION_STATUS.VERIFIED &&
    effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.CURRENT &&
    Boolean(safeOfficialUrl) &&
    missingFields.length === 0;

  return {
    isOfficialRecord,
    verificationStatus,
    effectiveLifecycleStatus,
    isAuthoritativeCurrent,
    staleDays,
    safeOfficialUrl,
    missingFields,
    warnings,
  };
}

function matchesJurisdiction(record, { state, district, includeNational = true } = {}) {
  const geo = record.geography || {};
  const level = geo.jurisdictionLevel;
  if (level === 'national') {
    return Boolean(includeNational);
  }
  if (state && state !== 'ALL') {
    const recordState = (geo.state || '').toLowerCase();
    if (recordState !== String(state).toLowerCase()) {
      return false;
    }
  }
  if (district && district !== 'ALL') {
    const recordDistrict = (geo.district || '').toLowerCase();
    if (level !== 'state' && recordDistrict && recordDistrict !== String(district).toLowerCase()) {
      return false;
    }
    if (level === 'district' && !recordDistrict) {
      return false;
    }
  }
  return true;
}

/**
 * Queries official RTI rule profiles only (strictly excludes community observations).
 */
export function queryOfficialRtiRules({
  rules = OFFICIAL_RTI_RULES,
  state = 'ALL',
  district = 'ALL',
  serviceCategory = 'ALL',
  authorityType = 'ALL',
  includeNational = true,
  includeHistorical = false,
  referenceDate = new Date().toISOString(),
} = {}) {
  const out = [];
  for (const rule of rules) {
    if (rule?.recordKind !== SOURCE_RECORD_KIND.OFFICIAL_RECORD) continue;
    if (serviceCategory && serviceCategory !== 'ALL' && rule.serviceCategory !== serviceCategory) {
      continue;
    }
    if (
      authorityType &&
      authorityType !== 'ALL' &&
      rule.authority?.authorityType !== authorityType
    ) {
      continue;
    }
    if (!matchesJurisdiction(rule, { state, district, includeNational })) continue;

    const evaluation = evaluateRecordAuthoritativeStatus(rule, referenceDate);
    if (
      !includeHistorical &&
      (evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL ||
        evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED)
    ) {
      continue;
    }

    out.push({
      ...rule,
      evaluation,
      displayFee:
        evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING
          ? 'CONFLICTING (Verify official portal before paying)'
          : typeof rule.applicationFeeInr === 'number'
            ? rule.applicationFeeInr === 0
              ? 'Rs. 0 (Statutory BPL Exemption)'
              : `Rs. ${rule.applicationFeeInr}`
            : 'UNKNOWN',
      displayPioWindow:
        typeof rule.pioReplyDays === 'number'
          ? `${rule.pioReplyDays} days (${rule.lifeAndLibertyHours || 48}h Life & Liberty)`
          : 'UNAVAILABLE',
      displayTransferWindow:
        typeof rule.transferDays === 'number' ? `${rule.transferDays} days (Sec 6(3))` : 'UNAVAILABLE',
      displayAppealWindow:
        typeof rule.firstAppealWindowDays === 'number'
          ? `${rule.firstAppealWindowDays} days (Sec 19(1))`
          : 'UNAVAILABLE',
    });
  }
  return out;
}

/**
 * Queries official Public Authority / PIO / FAA / Commission directory entries only.
 */
export function queryOfficialAuthorities({
  entries = OFFICIAL_AUTHORITY_DIRECTORY,
  state = 'ALL',
  district = 'ALL',
  authorityType = 'ALL',
  serviceCategory = 'ALL',
  includeNational = true,
  referenceDate = new Date().toISOString(),
} = {}) {
  const out = [];
  for (const entry of entries) {
    if (entry?.recordKind !== SOURCE_RECORD_KIND.OFFICIAL_RECORD) continue;
    if (
      authorityType &&
      authorityType !== 'ALL' &&
      entry.authority?.authorityType !== authorityType
    ) {
      continue;
    }
    if (
      serviceCategory &&
      serviceCategory !== 'ALL' &&
      Array.isArray(entry.serviceCategories) &&
      !entry.serviceCategories.includes(serviceCategory)
    ) {
      continue;
    }
    if (!matchesJurisdiction(entry, { state, district, includeNational })) continue;

    const evaluation = evaluateRecordAuthoritativeStatus(entry, referenceDate);
    out.push({
      ...entry,
      evaluation,
      displayOfficeHours: entry.officeHours || 'UNKNOWN',
      displayPortalStatus:
        entry.onlinePortalAvailable === true
          ? 'Online Filing Supported'
          : entry.onlinePortalAvailable === false
            ? 'Offline / In-Person Only'
            : 'UNKNOWN',
    });
  }
  return out;
}

function mapNonAuthoritativeWorkflowStatus(evaluation) {
  if (evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_CONFLICTING_SOURCES;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_INCOMPLETE_RECORD;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.STALE) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_STALE_SOURCE;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_UNVERIFIED_SOURCE;
  }
  if (
    evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL ||
    evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED
  ) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_HISTORICAL_OR_SUPERSEDED;
  }
  if (evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE) {
    return WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_FUTURE_EFFECTIVE;
  }
  return WORKFLOW_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE;
}

function buildBlockedWorkflowResult({
  status,
  matchedRule = null,
  officialSourceUrl = '',
  feeDisplay = 'UNKNOWN',
  bplEligibilityDisplay = 'UNKNOWN',
  reason,
}) {
  return {
    status,
    inferred: false,
    deadlinesAvailable: false,
    outcomeGuaranteed: false,
    currentStage: 'AUTHORITATIVE_SOURCE_UNAVAILABLE',
    feeDisplay,
    bplEligibilityDisplay,
    transferDeadlineDate: 'UNAVAILABLE',
    pioDeadlineDate: 'UNAVAILABLE',
    firstAppealDeadlineDate: 'UNAVAILABLE',
    feePauseDays: null,
    transferWindowExceeded: null,
    pioOverdue: null,
    firstAppealReady: null,
    matchedRule,
    officialSourceUrl,
    reason,
    caveats: [AUTHORITATIVE_GUARDRAIL_NOTICE],
  };
}

/**
 * Jurisdiction-aware RTI stage, transfer, fee-pause, and First-Appeal deadline evaluator.
 * Strictly refuses to infer deadlines, fee exemptions, amounts, or outcomes without a
 * current, verified, complete, non-conflicting authoritative rule.
 */
export function evaluateRtiWorkflowStage({
  rules = OFFICIAL_RTI_RULES,
  authorityScope = 'state', // 'central' | 'state'
  state = 'Delhi',
  filingDate = '',
  transferDate = '',
  additionalFeeNoticeDate = '',
  additionalFeePaidDate = '',
  pioReplyDate = '',
  replyOutcome = 'pending',
  isLifeAndLiberty = false,
  isBplApplicant = false,
  referenceDate = new Date().toISOString(),
} = {}) {
  const cleanScope = authorityScope === 'central' ? 'central' : 'state';
  const cleanState = sanitizePlainText(state || '', { max: 80, multiline: false });

  // Validate replyOutcome
  const validOutcomes = RTI_REPLY_OUTCOMES.map((o) => o.id);
  const safeOutcome = validOutcomes.includes(replyOutcome) ? replyOutcome : 'pending';

  // Select authoritative rule strictly by jurisdiction scope
  let candidates;
  if (cleanScope === 'central') {
    candidates = rules.filter(
      (r) =>
        r?.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD &&
        r.geography?.jurisdictionLevel === 'national' &&
        r.serviceCategory === 'PIO_RESPONSE_TIMELINE'
    );
  } else {
    if (!cleanState || cleanState === 'ALL' || cleanState.toLowerCase() === 'national') {
      return buildBlockedWorkflowResult({
        status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
        reason:
          'Select a specific State / UT for state/municipal RTI rules (or switch scope to Central Ministry/CPIO). State RTI fee and portal rules cannot be inferred without jurisdiction.',
      });
    }
    candidates = rules.filter(
      (r) =>
        r?.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD &&
        r.geography?.jurisdictionLevel === 'state' &&
        (r.geography?.state || '').toLowerCase() === cleanState.toLowerCase()
    );
  }

  if (candidates.length === 0) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE,
      reason: `No authoritative RTI rule record exists on file for "${cleanScope === 'central' ? 'Central' : cleanState}". Deadlines, fees, and BPL exemptions are marked UNKNOWN / UNAVAILABLE and not inferred.`,
    });
  }

  const evaluatedCandidates = candidates.map((rule) => ({
    rule,
    evaluation: evaluateRecordAuthoritativeStatus(rule, referenceDate),
  }));

  const currentVerified = evaluatedCandidates.find((c) => c.evaluation.isAuthoritativeCurrent);
  const selected =
    currentVerified ||
    evaluatedCandidates.find(
      (c) =>
        c.evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.CURRENT ||
        c.evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN
    ) ||
    evaluatedCandidates[0];

  if (!currentVerified) {
    const { rule, evaluation } = selected;
    const isConflicting = evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING;
    return buildBlockedWorkflowResult({
      status: mapNonAuthoritativeWorkflowStatus(evaluation),
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      feeDisplay: isConflicting ? 'CONFLICTING' : 'UNKNOWN',
      bplEligibilityDisplay: isConflicting ? 'CONFLICTING' : 'UNKNOWN',
      reason: `Cannot infer RTI deadlines or fee rules for ${cleanScope === 'central' ? 'Central' : cleanState}: source record "${rule.title}" is ${evaluation.verificationStatus} (${evaluation.effectiveLifecycleStatus}).${rule.source?.conflictNote ? ` ${rule.source.conflictNote}` : ''}`,
    });
  }

  const { rule, evaluation } = currentVerified;

  // Validate filingDate & chronological order of user-entered timeline events
  const filingMs = parseIstTimestamp(filingDate);
  if (!filingDate || !Number.isFinite(filingMs)) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      feeDisplay:
        typeof rule.applicationFeeInr === 'number' ? `Rs. ${rule.applicationFeeInr}` : 'UNKNOWN',
      bplEligibilityDisplay: rule.bplFeeExempt === true ? 'Exempt with BPL Proof (Verify Sec 7(5))' : 'UNKNOWN',
      reason: 'Enter a valid RTI Filing Date (YYYY-MM-DD) to compute statutory deadlines.',
    });
  }

  const transferMs = transferDate ? parseIstTimestamp(transferDate) : NaN;
  if (transferDate && (!Number.isFinite(transferMs) || transferMs < filingMs)) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: 'Section 6(3) transfer date is invalid or precedes the RTI filing date.',
    });
  }

  const feeNoticeMs = additionalFeeNoticeDate ? parseIstTimestamp(additionalFeeNoticeDate) : NaN;
  const feePaidMs = additionalFeePaidDate ? parseIstTimestamp(additionalFeePaidDate) : NaN;
  if (additionalFeeNoticeDate && (!Number.isFinite(feeNoticeMs) || feeNoticeMs < filingMs)) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: 'Section 7(3) fee notice date is invalid or precedes the RTI filing date.',
    });
  }
  if (additionalFeePaidDate && (!Number.isFinite(feePaidMs) || !Number.isFinite(feeNoticeMs) || feePaidMs < feeNoticeMs)) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: 'Additional fee payment date must be valid and on or after the Section 7(3) notice date.',
    });
  }

  const replyMs = pioReplyDate ? parseIstTimestamp(pioReplyDate) : NaN;
  if (pioReplyDate && (!Number.isFinite(replyMs) || replyMs < filingMs)) {
    return buildBlockedWorkflowResult({
      status: WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION,
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: 'PIO reply date is invalid or precedes the RTI filing date.',
    });
  }

  // Verify BPL fee exemption rule explicitly against authoritative rules if BPL applicant selected
  let feeDisplay =
    typeof rule.applicationFeeInr === 'number' ? `Rs. ${rule.applicationFeeInr}` : 'UNKNOWN';
  let bplEligibilityDisplay = 'Not Claimed';
  if (isBplApplicant) {
    const bplRule = rules.find(
      (r) =>
        r?.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD &&
        r.serviceCategory === 'BPL_FEE_EXEMPTION'
    );
    const bplEval = bplRule ? evaluateRecordAuthoritativeStatus(bplRule, referenceDate) : null;
    if (bplEval?.isAuthoritativeCurrent && bplRule.bplFeeExempt === true && rule.bplFeeExempt === true) {
      feeDisplay = 'Rs. 0 (Section 7(5) Proviso — Subject to Valid BPL Proof)';
      bplEligibilityDisplay = 'Exempt under verified Sec 7(5) proviso (PIO checks BPL proof)';
    } else {
      feeDisplay = 'UNKNOWN (BPL rule unverified/unavailable)';
      bplEligibilityDisplay = 'UNAVAILABLE — Cannot infer BPL fee waiver without current verified rule';
    }
  }

  // Compute deadlines solely from verified rule parameters
  const transferDeadlineDate = addDaysIso(filingMs, rule.transferDays);
  const transferWindowExceeded = Number.isFinite(transferMs)
    ? Math.floor((transferMs - filingMs) / 86_400_000) > rule.transferDays
    : false;

  const feePauseDays =
    Number.isFinite(feeNoticeMs) && Number.isFinite(feePaidMs)
      ? Math.floor((feePaidMs - feeNoticeMs) / 86_400_000)
      : 0;

  // Under Sec 6(3), if transferred, transferee PA's clock anchors from transfer receipt (earliest transferDate)
  const pioClockAnchorMs = Number.isFinite(transferMs) ? transferMs : filingMs;
  const pioDeadlineDate = isLifeAndLiberty
    ? addHoursIso(pioClockAnchorMs, rule.lifeAndLibertyHours || 48)
    : addDaysIso(pioClockAnchorMs, rule.pioReplyDays + feePauseDays);

  const pioDeadlineMs = parseIstTimestamp(pioDeadlineDate);
  const appealAnchorMs = Number.isFinite(replyMs) ? replyMs : pioDeadlineMs;
  const firstAppealDeadlineDate = addDaysIso(appealAnchorMs, rule.firstAppealWindowDays);
  const firstAppealDeadlineMs = parseIstTimestamp(firstAppealDeadlineDate);

  const refMs = parseIstTimestamp(referenceDate);
  const effectiveRefMs = Number.isFinite(refMs) ? refMs : Date.now();
  const pioOverdue = !Number.isFinite(replyMs) && effectiveRefMs > pioDeadlineMs;
  const appealWindowClosed = effectiveRefMs > firstAppealDeadlineMs;

  let currentStage = 'FILED_AWAITING_PIO_RESPONSE';
  if (safeOutcome === 'complete_reply') {
    currentStage = 'COMPLETED_NO_APPEAL_NEEDED';
  } else if (pioOverdue || safeOutcome === 'no_reply') {
    currentStage = appealWindowClosed
      ? 'FIRST_APPEAL_WINDOW_ELAPSED_CONDONATION_NEEDED'
      : 'DEEMED_REFUSAL_FIRST_APPEAL_READY';
  } else if (
    safeOutcome === 'partial_reply' ||
    safeOutcome === 'exemption_cited' ||
    safeOutcome === 'transferred_no_update'
  ) {
    currentStage = appealWindowClosed
      ? 'FIRST_APPEAL_WINDOW_ELAPSED_CONDONATION_NEEDED'
      : 'FIRST_APPEAL_READY_AGAINST_DECISION';
  } else if (Number.isFinite(feeNoticeMs) && !Number.isFinite(feePaidMs)) {
    currentStage = 'FEE_INTIMATION_CLOCK_PAUSED_SEC_7_3';
  } else if (Number.isFinite(transferMs)) {
    currentStage = 'TRANSFERRED_TO_HOLDING_AUTHORITY_SEC_6_3';
  }

  const firstAppealReady =
    safeOutcome !== 'complete_reply' &&
    (pioOverdue ||
      safeOutcome === 'no_reply' ||
      safeOutcome === 'partial_reply' ||
      safeOutcome === 'exemption_cited' ||
      safeOutcome === 'transferred_no_update');

  const caveats = [
    'Calendar days are computed from the verified statutory rule; local gazetted holidays and postal transit days are not auto-adjusted.',
  ];
  if (transferWindowExceeded) {
    caveats.push(
      `Recorded Section 6(3) transfer (${transferDate}) occurred after the 5-day statutory window (${transferDeadlineDate}); note this delay in your First Appeal chronology.`
    );
  }
  if (Number.isFinite(feeNoticeMs) && !Number.isFinite(feePaidMs)) {
    caveats.push(
      'Section 7(3)(a) additional fee notice recorded without payment date: the PIO response clock remains paused until fee payment.'
    );
  }
  if (isLifeAndLiberty) {
    caveats.push(
      '48-hour Life & Liberty proviso applies strictly where the PIO/FAA accepts that life or physical liberty is directly involved; final determination is by the authority.'
    );
  }
  if (appealWindowClosed && firstAppealReady) {
    caveats.push(
      `First Appeal 30-day window (${firstAppealDeadlineDate}) has passed as of the reference date; Section 19(1) proviso allows FAA condonation only upon sufficient cause shown.`
    );
  }

  return {
    status: WORKFLOW_ASSESSMENT_STATUS.AUTHORITATIVE_STAGE_COMPUTED,
    inferred: false,
    deadlinesAvailable: true,
    outcomeGuaranteed: false,
    currentStage,
    feeDisplay,
    bplEligibilityDisplay,
    transferDeadlineDate,
    pioDeadlineDate,
    firstAppealDeadlineDate,
    feePauseDays,
    transferWindowExceeded,
    pioOverdue,
    firstAppealReady,
    matchedRule: { ...rule, evaluation },
    officialSourceUrl: evaluation.safeOfficialUrl,
    reason: `Computed from verified authoritative rule "${rule.title}" (${rule.statuteSection}, last verified ${rule.effectivePeriod.lastVerifiedAt}).`,
    caveats,
  };
}

/**
 * Generates focused, objective Section 2(f) RTI draft questions avoiding vague "why" queries.
 */
export function buildFocusedRtiDraft({
  templateId = 'tpl-civic-works',
  authorityName = '',
  subjectSummary = '',
  recordReference = '',
  dateRange = '',
  customQuestion = '',
} = {}) {
  const piiCheck = validateNoCredentialsOrSensitivePII({
    authorityName,
    subjectSummary,
    recordReference,
    dateRange,
    customQuestion,
  });
  if (!piiCheck.safe) {
    return {
      ok: false,
      error: `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`,
    };
  }

  const template =
    FOCUSED_QUESTION_TEMPLATES.find((t) => t.id === templateId) || FOCUSED_QUESTION_TEMPLATES[0];
  const cleanAuthority =
    sanitizePlainText(authorityName || 'Public Information Officer (PIO)', {
      max: 140,
      multiline: false,
    }) || 'Public Information Officer (PIO)';
  const cleanSubject = sanitizePlainText(subjectSummary || template.topicLabel, {
    max: 180,
    multiline: false,
  });
  const cleanRef = sanitizePlainText(recordReference || 'N/A (Specify opaque ref/ward)', {
    max: 80,
    multiline: false,
  });
  const cleanRange = sanitizePlainText(dateRange || 'Specify exact From–To dates', {
    max: 80,
    multiline: false,
  });
  const cleanCustom = sanitizePlainText(customQuestion || '', { max: 400, multiline: true });

  const questions = template.prompts.map((prompt) =>
    prompt
      .replaceAll('[Opaque Ref ID]', cleanRef)
      .replaceAll('[Work / Ward Name]', cleanSubject)
      .replaceAll('[FPS ID / Locality]', cleanSubject)
      .replaceAll('[Start Date]', cleanRange)
      .replaceAll('[End Date]', 'present')
      .replaceAll('[Month-Year Range]', cleanRange)
      .replaceAll('[Filing Date]', cleanRange)
      .replaceAll('[Ref ID]', cleanRef)
      .replaceAll('[Transfer Date]', cleanRange)
  );
  if (cleanCustom) {
    questions.push(cleanCustom);
  }

  const draftText = [
    'USER-GENERATED FOCUSED RTI DRAFT SUGGESTION (Not an official filing or legal determination)',
    `To: The Public Information Officer (PIO), ${cleanAuthority}`,
    `Subject: Request for Information under Section 6(1) of the RTI Act, 2005 — ${cleanSubject}`,
    `Reference / Work / Locality Identifier (Opaque): ${cleanRef}`,
    `Period Covered: ${cleanRange}`,
    '',
    'Focused Record Questions (Section 2(f)):',
    ...questions.map((q, idx) => `${idx + 1}. ${q}`),
    '',
    'Note: Verify the current official portal/fee rules for your jurisdiction before submitting.',
  ].join('\n');

  return {
    ok: true,
    isDraftSuggestion: true,
    isOfficialDetermination: false,
    templateUsed: template.id,
    avoidPhrase: template.avoidPhrase,
    questions,
    draftText,
  };
}

/**
 * Generates a Section 19(1) First Appeal preparation brief & checklist status.
 */
export function buildFirstAppealPreparation({
  authorityName = '',
  faaDesignation = '',
  filingDate = '',
  pioDeadlineDate = 'UNAVAILABLE',
  firstAppealDeadlineDate = 'UNAVAILABLE',
  replyOutcome = 'no_reply',
  exemptionCited = '',
  appealChecklistProgress = {},
  matchedRule = null,
} = {}) {
  const piiCheck = validateNoCredentialsOrSensitivePII({
    authorityName,
    faaDesignation,
    exemptionCited,
  });
  if (!piiCheck.safe) {
    return {
      ok: false,
      error: `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`,
    };
  }

  const cleanAuthority =
    sanitizePlainText(authorityName || 'Public Authority', { max: 140, multiline: false }) ||
    'Public Authority';
  const cleanFaa =
    sanitizePlainText(faaDesignation || 'First Appellate Authority (FAA)', {
      max: 140,
      multiline: false,
    }) || 'First Appellate Authority (FAA)';
  const cleanExemption = sanitizePlainText(exemptionCited || '', { max: 140, multiline: false });

  let groundText = 'First Appellate Authority review requested under Section 19(1) of the RTI Act, 2005.';
  if (replyOutcome === 'no_reply') {
    groundText =
      'No reply received from the PIO within the statutory window (deemed refusal under Section 7(2)).';
  } else if (replyOutcome === 'partial_reply') {
    groundText =
      'Incomplete or evasive information furnished; point-wise certified records remain pending.';
  } else if (replyOutcome === 'exemption_cited') {
    groundText = `PIO cited exemption (${cleanExemption || 'Section 8 / 9'}) without speaking-order reasons or Section 10 severability review.`;
  } else if (replyOutcome === 'transferred_no_update') {
    groundText =
      'Application was transferred under Section 6(3), and no substantive response has been received from the transferee PIO.';
  }

  const completedChecklistCount = FIRST_APPEAL_CHECKLIST.filter(
    (item) => Boolean(appealChecklistProgress?.[item.id])
  ).length;

  const citationLine =
    matchedRule?.evaluation?.isAuthoritativeCurrent && matchedRule?.source?.officialUrl
      ? `Authoritative Rule Citation: ${matchedRule.statuteSection} (${matchedRule.source.officialUrl})`
      : 'Authoritative Rule Citation: UNAVAILABLE / UNVERIFIED — verify current State/Central RTI Rules before filing.';

  const draftText = [
    'USER-GENERATED FIRST APPEAL PREPARATION BRIEF (Section 19(1), RTI Act, 2005)',
    '(Preparation aid only — verify authority address, portal link, and attachments before submission)',
    '',
    `To: ${cleanFaa}, ${cleanAuthority}`,
    `Original Filing Date: ${filingDate || 'UNAVAILABLE'}`,
    `PIO Statutory Deadline: ${pioDeadlineDate}`,
    `First Appeal Statutory Window: ${firstAppealDeadlineDate}`,
    '',
    'Grounds of Appeal:',
    `- ${groundText}`,
    '',
    citationLine,
    `Appeal Readiness Checklist Completed: ${completedChecklistCount}/${FIRST_APPEAL_CHECKLIST.length}`,
  ].join('\n');

  return {
    ok: true,
    isDraftSuggestion: true,
    isOfficialDetermination: false,
    groundText,
    completedChecklistCount,
    totalChecklistCount: FIRST_APPEAL_CHECKLIST.length,
    draftText,
  };
}

/**
 * Stateful store managing official RTI rules & authorities, private case milestones,
 * community observations, human review queue, duplicate detection, and immutable audit history.
 */
export class RtiPreparationEngineStore {
  constructor({
    officialRules = OFFICIAL_RTI_RULES,
    authorityDirectory = OFFICIAL_AUTHORITY_DIRECTORY,
    initialObservations = COMMUNITY_OBSERVATION_FIXTURES,
    initialReviewQueue = REVIEW_QUEUE_FIXTURES,
    initialMilestones = [],
    initialAuditHistory = [],
  } = {}) {
    this.officialRules = officialRules.map((r) => ({ ...r }));
    this.authorityDirectory = authorityDirectory.map((d) => ({ ...d }));
    this.observations = initialObservations.map((o) => ({ ...o }));
    this.reviewQueue = initialReviewQueue.map((q) => ({ ...q }));
    this.milestones = initialMilestones.map((m) => ({ ...m }));
    this.auditHistory =
      initialAuditHistory.length > 0
        ? initialAuditHistory.map((a) => ({ ...a }))
        : [
            {
              id: 'audit-rti-init-1',
              timestamp: '2026-12-12T10:00:00+05:30',
              action: 'STORE_INITIALIZED',
              actorId: 'system',
              actorRole: 'system',
              targetId: 'catalogue',
              summary:
                'Initialized Public RTI Preparation Engine official rules, authority directory, review queue, and privacy guardrails.',
            },
          ];
  }

  _appendAudit({ action, actorId = 'guest', actorRole = 'citizen', targetId, summary }) {
    const entry = {
      id: `audit-rti-${this.auditHistory.length + 1}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: sanitizePlainText(action, { max: 80, multiline: false }),
      actorId: sanitizePlainText(actorId, { max: 80, multiline: false }),
      actorRole: sanitizePlainText(actorRole, { max: 40, multiline: false }),
      targetId: sanitizePlainText(targetId || 'general', { max: 100, multiline: false }),
      summary: sanitizePlainText(summary, { max: 400, multiline: false }),
    };
    this.auditHistory = [entry, ...this.auditHistory];
    return entry;
  }

  getOfficialRules(filters = {}) {
    return queryOfficialRtiRules({ rules: this.officialRules, ...filters });
  }

  getOfficialAuthorities(filters = {}) {
    return queryOfficialAuthorities({ entries: this.authorityDirectory, ...filters });
  }

  evaluateWorkflow(params = {}) {
    return evaluateRtiWorkflowStage({ rules: this.officialRules, ...params });
  }

  getCaseMilestones(actorId = 'guest') {
    const scope = String(actorId || 'guest');
    return this.milestones
      .filter((m) => m.actorId === scope)
      .sort((a, b) => String(a.eventDate).localeCompare(String(b.eventDate)));
  }

  addCaseMilestone({
    actorId = 'guest',
    caseTitle,
    authorityName = 'Public Information Officer (PIO)',
    milestoneType = 'application_filed',
    eventDate,
    referenceCode = '',
    notes = '',
  } = {}) {
    const piiCheck = validateNoCredentialsOrSensitivePII({
      caseTitle,
      authorityName,
      referenceCode,
      notes,
    });
    if (!piiCheck.safe) {
      throw new Error(
        `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`
      );
    }

    const cleanTitle = sanitizePlainText(caseTitle, { max: 140, multiline: false });
    if (!cleanTitle) {
      throw new Error('Case title is required for a timeline milestone.');
    }
    if (!eventDate || !Number.isFinite(parseIstTimestamp(eventDate))) {
      throw new Error('Valid milestone date (YYYY-MM-DD) is required.');
    }

    const validTypes = MILESTONE_TYPES.map((t) => t.id);
    const safeType = validTypes.includes(milestoneType) ? milestoneType : 'application_filed';

    const milestone = {
      id: `ms-rti-${this.milestones.length + 1}-${Date.now()}`,
      actorId: String(actorId || 'guest'),
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      caseTitle: cleanTitle,
      authorityName:
        sanitizePlainText(authorityName, { max: 140, multiline: false }) ||
        'Public Information Officer (PIO)',
      milestoneType: safeType,
      eventDate: sanitizePlainText(eventDate, { max: 20, multiline: false }),
      referenceCode: sanitizePlainText(referenceCode, { max: 60, multiline: false }),
      notes: sanitizePlainText(notes, { max: 400, multiline: true }),
      createdAt: new Date().toISOString(),
    };

    this.milestones = [...this.milestones, milestone];
    this._appendAudit({
      action: 'PRIVATE_MILESTONE_ADDED',
      actorId: milestone.actorId,
      actorRole: 'citizen',
      targetId: milestone.id,
      summary: `Added private RTI milestone (${safeType}) on ${milestone.eventDate}.`,
    });
    return milestone;
  }

  deleteCaseMilestone({ actorId = 'guest', milestoneId } = {}) {
    const scope = String(actorId || 'guest');
    const idx = this.milestones.findIndex((m) => m.id === milestoneId && m.actorId === scope);
    if (idx === -1) return false;
    const removed = this.milestones[idx];
    this.milestones = this.milestones.filter((_, i) => i !== idx);
    this._appendAudit({
      action: 'PRIVATE_MILESTONE_DELETED',
      actorId: scope,
      actorRole: 'citizen',
      targetId: removed.id,
      summary: 'Deleted private RTI case milestone.',
    });
    return true;
  }

  exportCaseChronology(actorId = 'guest', format = 'json') {
    const items = this.getCaseMilestones(actorId);
    const exportedAt = new Date().toISOString();
    if (format === 'markdown') {
      const lines = [
        '# Private RTI Case Chronology',
        `Exported At: ${exportedAt}`,
        'Privacy Notice: Generated locally from private milestones. Contains zero credentials or sensitive PII.',
        '',
      ];
      if (items.length === 0) {
        lines.push('_No milestones recorded yet._');
      } else {
        for (const item of items) {
          lines.push(
            `- **${item.eventDate}** | \`${item.milestoneType}\` | ${item.caseTitle} (${item.authorityName})${item.referenceCode ? ` [Ref: ${item.referenceCode}]` : ''}${item.notes ? ` — ${item.notes}` : ''}`
          );
        }
      }
      return {
        mimeType: 'text/markdown;charset=utf-8',
        filename: 'rti-case-chronology.md',
        content: lines.join('\n'),
      };
    }

    return {
      mimeType: 'application/json;charset=utf-8',
      filename: 'rti-case-chronology.json',
      content: JSON.stringify(
        {
          schemaVersion: SCHEMA_VERSION,
          exportedAt,
          privacyNotice: PRIVACY_GUARDRAIL_NOTICE,
          milestoneCount: items.length,
          milestones: items.map(({ id, caseTitle, authorityName, milestoneType, eventDate, referenceCode, notes, visibility }) => ({
            id,
            caseTitle,
            authorityName,
            milestoneType,
            eventDate,
            referenceCode,
            notes,
            visibility,
          })),
        },
        null,
        2
      ),
    };
  }

  /**
   * Returns community observations visible to the given viewer.
   * Private observations are never exposed to other citizens.
   */
  getCommunityObservations({
    actorId = 'guest',
    viewerRole = 'citizen',
    targetAuthorityId = 'ALL',
  } = {}) {
    const isModerator = ALLOWED_REVIEWER_ROLES.includes(String(viewerRole || '').toLowerCase());
    return this.observations.filter((obs) => {
      if (targetAuthorityId && targetAuthorityId !== 'ALL' && obs.targetAuthorityId !== targetAuthorityId) {
        return false;
      }
      if (obs.visibility === OBSERVATION_VISIBILITY.MODERATED_PUBLIC) return true;
      if (obs.submittedBy === String(actorId || 'guest')) return true;
      if (isModerator && obs.visibility === OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION) {
        return true;
      }
      return false;
    });
  }

  submitCommunityObservation({
    actorId = 'guest',
    targetAuthorityId,
    category = 'TRANSFER_DELAY_OBSERVATION',
    title,
    notes,
    shareForModeration = false,
  } = {}) {
    const piiCheck = validateNoCredentialsOrSensitivePII({ title, notes, category });
    if (!piiCheck.safe) {
      throw new Error(
        `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`
      );
    }

    const cleanTitle = sanitizePlainText(title, { max: 140, multiline: false });
    const cleanNotes = sanitizePlainText(notes, { max: 500, multiline: true });
    if (!cleanTitle || !cleanNotes) {
      throw new Error('Observation title and notes are required.');
    }

    const cleanTarget = sanitizePlainText(targetAuthorityId || 'general', {
      max: 80,
      multiline: false,
    });

    const duplicate = this.observations.find(
      (o) =>
        o.targetAuthorityId === cleanTarget &&
        o.title.toLowerCase() === cleanTitle.toLowerCase() &&
        o.visibility !== OBSERVATION_VISIBILITY.REJECTED
    );
    if (duplicate) {
      this._appendAudit({
        action: 'DUPLICATE_OBSERVATION_BLOCKED',
        actorId,
        actorRole: 'citizen',
        targetId: duplicate.id,
        summary: `Blocked duplicate community observation on ${cleanTarget}.`,
      });
      return { duplicate: true, existingObservation: duplicate, observation: null };
    }

    const visibility = shareForModeration
      ? OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION
      : OBSERVATION_VISIBILITY.PRIVATE;

    const observation = {
      id: `obs-rti-${this.observations.length + 1}-${Date.now()}`,
      recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
      targetAuthorityId: cleanTarget,
      category: sanitizePlainText(category, { max: 60, multiline: false }),
      title: cleanTitle,
      notes: cleanNotes,
      submittedBy: String(actorId || 'guest'),
      visibility,
      moderationRationale: '',
      createdAt: new Date().toISOString(),
    };

    this.observations = [observation, ...this.observations];
    this._appendAudit({
      action:
        visibility === OBSERVATION_VISIBILITY.PRIVATE
          ? 'COMMUNITY_OBSERVATION_SAVED_PRIVATE'
          : 'COMMUNITY_OBSERVATION_SUBMITTED_FOR_MODERATION',
      actorId,
      actorRole: 'citizen',
      targetId: observation.id,
      summary: `Observation recorded with visibility ${visibility} (never treated as official rule).`,
    });

    return { duplicate: false, existingObservation: null, observation };
  }

  moderateObservation({
    observationId,
    decision, // 'approve' | 'reject'
    actorRole = 'citizen',
    actorId = 'guest',
    rationale = '',
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(String(actorRole || '').toLowerCase())) {
      throw new Error('Moderator or reviewer role is required to moderate observations.');
    }
    const cleanRationale = sanitizePlainText(rationale, { max: 300, multiline: false });
    if (!cleanRationale) {
      throw new Error('Written moderation rationale is required.');
    }

    const idx = this.observations.findIndex((o) => o.id === observationId);
    if (idx === -1) {
      throw new Error('Community observation not found.');
    }
    const target = this.observations[idx];
    if (target.visibility === OBSERVATION_VISIBILITY.PRIVATE) {
      throw new Error('Private user observations cannot be moderated until explicitly shared.');
    }

    const nextVisibility =
      decision === 'approve'
        ? OBSERVATION_VISIBILITY.MODERATED_PUBLIC
        : OBSERVATION_VISIBILITY.REJECTED;

    const updated = {
      ...target,
      visibility: nextVisibility,
      moderationRationale: cleanRationale,
      moderatedBy: String(actorId || 'moderator'),
      moderatedAt: new Date().toISOString(),
    };

    this.observations = this.observations.map((o, i) => (i === idx ? updated : o));
    this._appendAudit({
      action: decision === 'approve' ? 'OBSERVATION_APPROVED' : 'OBSERVATION_REJECTED',
      actorId,
      actorRole,
      targetId: updated.id,
      summary: `Observation transitioned to ${nextVisibility}: ${cleanRationale}`,
    });
    return updated;
  }

  getReviewQueue({ status = 'ALL' } = {}) {
    if (!status || status === 'ALL') return [...this.reviewQueue];
    return this.reviewQueue.filter((item) => item.status === status);
  }

  submitReviewQueueItem({
    targetId,
    targetKind = 'RTI_RULE',
    reviewType = REVIEW_QUEUE_TYPE.CORRECTION,
    summary,
    evidenceUrl = '',
    actorId = 'guest',
  } = {}) {
    const piiCheck = validateNoCredentialsOrSensitivePII({ targetId, summary, evidenceUrl });
    if (!piiCheck.safe) {
      throw new Error(
        `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`
      );
    }

    const cleanTargetId = sanitizePlainText(targetId, { max: 100, multiline: false });
    const cleanSummary = sanitizePlainText(summary, { max: 400, multiline: true });
    if (!cleanTargetId || !cleanSummary) {
      throw new Error('Target ID and summary are required for human review queue reports.');
    }

    const cleanUrl = evidenceUrl ? safeHttpUrl(evidenceUrl) : '';
    if (evidenceUrl && !cleanUrl) {
      throw new Error('Evidence URL must be a valid HTTP or HTTPS link without credentials.');
    }

    const validTypes = Object.values(REVIEW_QUEUE_TYPE);
    const safeType = validTypes.includes(reviewType) ? reviewType : REVIEW_QUEUE_TYPE.CORRECTION;

    // Duplicate detection on pending reports for the same targetId
    const existingPending = this.reviewQueue.find(
      (q) =>
        q.status === REVIEW_QUEUE_STATUS.PENDING &&
        q.targetId === cleanTargetId &&
        (q.reviewType === safeType || safeType === REVIEW_QUEUE_TYPE.DUPLICATE_REPORT)
    );

    if (existingPending) {
      const mergedId = `dup-${Date.now()}`;
      const updatedExisting = {
        ...existingPending,
        duplicateCount: (existingPending.duplicateCount || 1) + 1,
        duplicateReportIds: [...(existingPending.duplicateReportIds || []), mergedId],
      };
      this.reviewQueue = this.reviewQueue.map((q) =>
        q.id === existingPending.id ? updatedExisting : q
      );
      this._appendAudit({
        action: 'REVIEW_DUPLICATE_MERGED',
        actorId,
        actorRole: 'citizen',
        targetId: existingPending.id,
        summary: `Merged duplicate report (${mergedId}) into pending queue item ${existingPending.id} for ${cleanTargetId}.`,
      });
      return { duplicateDetected: true, item: updatedExisting };
    }

    const item = {
      id: `rq-rti-${this.reviewQueue.length + 1}-${Date.now()}`,
      targetId: cleanTargetId,
      targetKind: sanitizePlainText(targetKind, { max: 40, multiline: false }),
      reviewType: safeType,
      status: REVIEW_QUEUE_STATUS.PENDING,
      summary: cleanSummary,
      evidenceUrl: cleanUrl,
      submittedBy: String(actorId || 'guest'),
      submittedAt: new Date().toISOString(),
      duplicateCount: 1,
      duplicateReportIds: [],
      resolutionRationale: '',
      resolvedBy: null,
      resolvedAt: null,
    };

    this.reviewQueue = [item, ...this.reviewQueue];
    this._appendAudit({
      action: 'REVIEW_ITEM_SUBMITTED',
      actorId,
      actorRole: 'citizen',
      targetId: item.id,
      summary: `Submitted ${safeType} report for ${cleanTargetId}.`,
    });

    return { duplicateDetected: false, item };
  }

  resolveReviewQueueItem({
    itemId,
    resolutionAction = 'CONFIRM_VERIFIED', // 'CONFIRM_VERIFIED' | 'MARK_STALE' | 'MARK_CONFLICTING' | 'DISMISS'
    actorRole = 'citizen',
    actorId = 'guest',
    rationale = '',
    verifiedDate = new Date().toISOString().split('T')[0],
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(String(actorRole || '').toLowerCase())) {
      throw new Error('Reviewer or admin role is required to resolve review queue entries.');
    }
    const cleanRationale = sanitizePlainText(rationale, { max: 400, multiline: false });
    if (!cleanRationale) {
      throw new Error('Written resolution rationale is required.');
    }

    const idx = this.reviewQueue.findIndex((q) => q.id === itemId);
    if (idx === -1) {
      throw new Error('Review queue entry not found.');
    }

    const existing = this.reviewQueue[idx];
    const nextStatus =
      resolutionAction === 'DISMISS'
        ? REVIEW_QUEUE_STATUS.DISMISSED
        : REVIEW_QUEUE_STATUS.RESOLVED;

    const updatedItem = {
      ...existing,
      status: nextStatus,
      resolutionAction,
      resolutionRationale: cleanRationale,
      resolvedBy: String(actorId || actorRole),
      resolvedAt: new Date().toISOString(),
    };
    this.reviewQueue = this.reviewQueue.map((q, i) => (i === idx ? updatedItem : q));

    // Apply metadata update to target official rule or authority directory entry
    const updateRecord = (rec) => {
      if (rec.id !== existing.targetId) return rec;
      if (resolutionAction === 'CONFIRM_VERIFIED') {
        return {
          ...rec,
          verificationStatus: VERIFICATION_STATUS.VERIFIED,
          effectivePeriod: {
            ...rec.effectivePeriod,
            lastVerifiedAt: verifiedDate,
          },
          source: {
            ...rec.source,
            conflictNote: '',
          },
        };
      }
      if (resolutionAction === 'MARK_STALE') {
        return {
          ...rec,
          verificationStatus: VERIFICATION_STATUS.STALE,
        };
      }
      if (resolutionAction === 'MARK_CONFLICTING') {
        return {
          ...rec,
          verificationStatus: VERIFICATION_STATUS.CONFLICTING,
          source: {
            ...rec.source,
            conflictNote: cleanRationale,
          },
        };
      }
      return rec;
    };

    this.officialRules = this.officialRules.map(updateRecord);
    this.authorityDirectory = this.authorityDirectory.map(updateRecord);

    this._appendAudit({
      action: `REVIEW_${resolutionAction}`,
      actorId,
      actorRole,
      targetId: existing.targetId,
      summary: `Review item ${existing.id} ${nextStatus} (${resolutionAction}): ${cleanRationale}`,
    });

    return updatedItem;
  }

  getAuditHistory() {
    return this.auditHistory.map((entry) => ({ ...entry }));
  }
}

export const rtiPreparationEngineStore = new RtiPreparationEngineStore();

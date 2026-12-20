/**
 * Legal Services Authority Eligibility & Free-Legal-Aid Case Progress Guide Service (#3810)
 *
 * Implements:
 * - Explicit modeling of authority (NALSA/SLSA/DLSA/TLSC/HCLSC/SCLSC), geography,
 *   service category, and effective period
 * - Official source URL validation and publication/effective/verification date tracking
 * - Strict non-inference engine: never infers eligibility, deadlines, amounts, or
 *   legal outcomes when a source is stale, conflicting, incomplete, unverified,
 *   historical, future-effective, or unavailable
 * - Jurisdiction-aware filtering across states, districts, taluks, and national rules
 * - Private user-entered case milestones and downloadable chronology (JSON & Markdown)
 * - Strict separation of official records vs. private-by-default community observations
 * - Human review queue for corrections, conflicts, outdated entries, and duplicate reports
 *   with immutable audit history
 * - Zero-credential / zero-sensitive-PII input enforcement
 */

import { safeHttpUrl, sanitizePlainText, sanitizeTextFields } from '../utils/safeContent.js';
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
  ELIGIBILITY_ASSESSMENT_STATUS,
  LEGAL_AID_GLOSSARY,
  LSA_TRANSLATIONS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  OFFICIAL_DIRECTORY_ENTRIES,
  OFFICIAL_ELIGIBILITY_RULES,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_FIXTURES,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  SCHEMA_VERSION,
  SECTION_12_CATEGORIES,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  VERIFICATION_STATUS,
} from '../data/legalServicesAuthorityData.js';

export {
  APPLICANT_ROLES,
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  AUTHORITY_TYPES,
  EFFECTIVE_LIFECYCLE_STATUS,
  ELIGIBILITY_ASSESSMENT_STATUS,
  LEGAL_AID_GLOSSARY,
  LSA_TRANSLATIONS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  SCHEMA_VERSION,
  SECTION_12_CATEGORIES,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  VERIFICATION_STATUS,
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

/**
 * Evaluates authoritative status, staleness, conflicts, completeness, and lifecycle status
 * for an official rule or directory record.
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
  if (
    record.serviceCategory === 'ELIGIBILITY_INCOME_CEILING' &&
    record.statutoryExempt === false &&
    record.incomeCeilingStatus === 'SPECIFIED' &&
    (typeof record.incomeCeilingInr !== 'number' || !Number.isFinite(record.incomeCeilingInr)) &&
    !missingFields.includes('incomeCeilingInr')
  ) {
    missingFields.push('incomeCeilingInr');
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
    ? Math.floor((effectiveRefMs - verifiedMs) / (1000 * 60 * 60 * 24))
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
    // State-level SLSA rules apply across districts in that state unless district is specified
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
 * Queries official eligibility rules only (never community observations).
 */
export function queryOfficialRules({
  rules = OFFICIAL_ELIGIBILITY_RULES,
  state = 'ALL',
  district = 'ALL',
  serviceCategory = 'ALL',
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
      displayCeiling:
        rule.statutoryExempt
          ? 'Not Applicable (Section 12 Exempt)'
          : evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING
            ? 'CONFLICTING (Verify with SLSA/DLSA)'
            : typeof rule.incomeCeilingInr === 'number'
              ? `Rs. ${rule.incomeCeilingInr.toLocaleString('en-IN')} / year`
              : rule.incomeCeilingStatus || 'UNKNOWN',
      displayTimeline:
        typeof rule.processingTimelineDays === 'number'
          ? `${rule.processingTimelineDays} days`
          : rule.processingTimelineStatus || 'UNKNOWN',
      displayFee:
        typeof rule.feeAmountInr === 'number'
          ? rule.feeAmountInr === 0
            ? 'Rs. 0 (Free Legal Aid)'
            : `Rs. ${rule.feeAmountInr}`
          : 'UNAVAILABLE',
    });
  }
  return out;
}

/**
 * Queries official DLSA / SLSA / TLSC / NALSA directory entries only.
 */
export function queryOfficialDirectory({
  entries = OFFICIAL_DIRECTORY_ENTRIES,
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
      displayFrontOffice:
        entry.frontOfficeAvailable === true
          ? 'Available'
          : entry.frontOfficeAvailable === false
            ? 'Not Available'
            : 'UNKNOWN',
    });
  }
  return out;
}

function mapNonAuthoritativeAssessmentStatus(evaluation) {
  if (evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_CONFLICTING_SOURCES;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_INCOMPLETE_RECORD;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.STALE) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_STALE_SOURCE;
  }
  if (evaluation.verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_UNVERIFIED_SOURCE;
  }
  if (
    evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL ||
    evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED
  ) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_HISTORICAL_OR_SUPERSEDED;
  }
  if (evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE) {
    return ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_FUTURE_EFFECTIVE;
  }
  return ELIGIBILITY_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE;
}

/**
 * Jurisdiction-aware legal aid eligibility evaluator with strict non-inference guardrails.
 * Never infers eligibility, deadlines, amounts, or legal outcomes without a current
 * verified authoritative source.
 */
export function assessLegalAidEligibility({
  rules = OFFICIAL_ELIGIBILITY_RULES,
  state = '',
  statutoryCategoryCode = 'INCOME_BELOW_STATE_CEILING',
  annualIncomeInr = null,
  referenceDate = new Date().toISOString(),
} = {}) {
  const category = SECTION_12_CATEGORIES.find((c) => c.code === statutoryCategoryCode) || null;
  if (!category) {
    return {
      status: ELIGIBILITY_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE,
      eligible: null,
      inferred: false,
      categoryLabel: 'UNKNOWN',
      appliedIncomeCeilingInr: null,
      appliedIncomeCeilingDisplay: 'UNKNOWN',
      deadlineDisplay: 'UNAVAILABLE',
      feeDisplay: 'UNAVAILABLE',
      matchedRule: null,
      officialSourceUrl: '',
      reason: 'Selected eligibility category is unknown; cannot infer eligibility.',
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  // Case 1: Section 12(a)-(g) statutory means-test-exempt category
  if (category.statutoryExempt) {
    const nationalRule = rules.find(
      (r) =>
        r.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD &&
        r.statutoryExempt === true &&
        Array.isArray(r.applicableCategoryCodes) &&
        r.applicableCategoryCodes.includes(category.code)
    );

    if (!nationalRule) {
      return {
        status: ELIGIBILITY_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE,
        eligible: null,
        inferred: false,
        categoryLabel: category.label,
        appliedIncomeCeilingInr: null,
        appliedIncomeCeilingDisplay: 'UNKNOWN',
        deadlineDisplay: 'UNAVAILABLE',
        feeDisplay: 'UNAVAILABLE',
        matchedRule: null,
        officialSourceUrl: '',
        reason: 'No authoritative statutory rule record found for this category.',
        disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
      };
    }

    const evaluation = evaluateRecordAuthoritativeStatus(nationalRule, referenceDate);
    if (!evaluation.isAuthoritativeCurrent) {
      return {
        status: mapNonAuthoritativeAssessmentStatus(evaluation),
        eligible: null,
        inferred: false,
        categoryLabel: category.label,
        appliedIncomeCeilingInr: null,
        appliedIncomeCeilingDisplay: 'UNKNOWN',
        deadlineDisplay: 'UNAVAILABLE',
        feeDisplay: 'UNAVAILABLE',
        matchedRule: { ...nationalRule, evaluation },
        officialSourceUrl: evaluation.safeOfficialUrl,
        reason: `Authoritative source is ${evaluation.verificationStatus} / ${evaluation.effectiveLifecycleStatus}; eligibility cannot be inferred.`,
        disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
      };
    }

    return {
      status: ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_MATCH_STATUTORY_EXEMPT,
      eligible: true,
      inferred: false,
      categoryLabel: category.label,
      appliedIncomeCeilingInr: null,
      appliedIncomeCeilingDisplay: 'Not Applicable (Section 12 Exempt)',
      deadlineDisplay: 'UNAVAILABLE (Depends on court/hearing schedule; no fixed SLA inferred)',
      feeDisplay: 'Rs. 0 (Free Legal Aid under Section 12)',
      matchedRule: { ...nationalRule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: `Covered under ${nationalRule.statuteSection}. Final verification and counsel assignment is decided by the competent DLSA/SLSA/TLSC Member Secretary.`,
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  // Case 2: Section 12(h) Income-ceiling evaluation requires explicit state jurisdiction
  const cleanState = sanitizePlainText(state || '', { max: 80, multiline: false });
  if (!cleanState || cleanState === 'ALL') {
    return {
      status: ELIGIBILITY_ASSESSMENT_STATUS.UNAVAILABLE_INCOME_OR_JURISDICTION,
      eligible: null,
      inferred: false,
      categoryLabel: category.label,
      appliedIncomeCeilingInr: null,
      appliedIncomeCeilingDisplay: 'UNKNOWN (Select a State / UT first)',
      deadlineDisplay: 'UNAVAILABLE',
      feeDisplay: 'UNAVAILABLE',
      matchedRule: null,
      officialSourceUrl: '',
      reason:
        'State/UT jurisdiction is required for Section 12(h) income ceilings because thresholds differ across SLSAs.',
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  const stateRules = rules
    .filter(
      (r) =>
        r.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD &&
        r.serviceCategory === 'ELIGIBILITY_INCOME_CEILING' &&
        r.statutoryExempt === false &&
        (r.geography?.state || '').toLowerCase() === cleanState.toLowerCase()
    )
    .map((r) => ({ rule: r, evaluation: evaluateRecordAuthoritativeStatus(r, referenceDate) }));

  if (stateRules.length === 0) {
    return {
      status: ELIGIBILITY_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE,
      eligible: null,
      inferred: false,
      categoryLabel: category.label,
      appliedIncomeCeilingInr: null,
      appliedIncomeCeilingDisplay: `UNKNOWN (No authoritative SLSA rule on file for ${cleanState})`,
      deadlineDisplay: 'UNAVAILABLE',
      feeDisplay: 'UNAVAILABLE',
      matchedRule: null,
      officialSourceUrl: '',
      reason: `No authoritative Section 12(h) rule exists in the verified catalogue for ${cleanState}. Do not assume a national default ceiling.`,
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  // Prefer current verified rule; otherwise inspect the non-historical candidate to report why inference is blocked
  const currentVerified = stateRules.find((item) => item.evaluation.isAuthoritativeCurrent);
  const candidate =
    currentVerified ||
    stateRules.find(
      (item) =>
        item.evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.CURRENT ||
        item.evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN
    ) ||
    stateRules[0];

  if (!currentVerified) {
    const { rule, evaluation } = candidate;
    return {
      status: mapNonAuthoritativeAssessmentStatus(evaluation),
      eligible: null,
      inferred: false,
      categoryLabel: category.label,
      appliedIncomeCeilingInr: null,
      appliedIncomeCeilingDisplay:
        evaluation.verificationStatus === VERIFICATION_STATUS.CONFLICTING
          ? 'CONFLICTING (Multiple ceilings cited)'
          : 'UNKNOWN / UNVERIFIED',
      deadlineDisplay: 'UNAVAILABLE',
      feeDisplay: 'UNAVAILABLE',
      matchedRule: { ...rule, evaluation },
      officialSourceUrl: evaluation.safeOfficialUrl,
      reason: `Cannot infer eligibility for ${cleanState}: matching rule "${rule.title}" is ${evaluation.verificationStatus} (${evaluation.effectiveLifecycleStatus}).`,
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  const parsedIncome =
    annualIncomeInr === '' || annualIncomeInr === null || annualIncomeInr === undefined
      ? NaN
      : Number(annualIncomeInr);

  if (!Number.isFinite(parsedIncome) || parsedIncome < 0) {
    return {
      status: ELIGIBILITY_ASSESSMENT_STATUS.UNAVAILABLE_INCOME_OR_JURISDICTION,
      eligible: null,
      inferred: false,
      categoryLabel: category.label,
      appliedIncomeCeilingInr: currentVerified.rule.incomeCeilingInr,
      appliedIncomeCeilingDisplay: `Rs. ${currentVerified.rule.incomeCeilingInr.toLocaleString('en-IN')} / year`,
      deadlineDisplay: 'UNAVAILABLE',
      feeDisplay: 'Rs. 0 (Verified Free Legal Aid)',
      matchedRule: { ...currentVerified.rule, evaluation: currentVerified.evaluation },
      officialSourceUrl: currentVerified.evaluation.safeOfficialUrl,
      reason: `Verified current ceiling for ${cleanState} is Rs. ${currentVerified.rule.incomeCeilingInr.toLocaleString('en-IN')}/year. Enter a valid annual household income to compare without inferring.`,
      disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    };
  }

  const withinCeiling = parsedIncome <= currentVerified.rule.incomeCeilingInr;
  return {
    status: withinCeiling
      ? ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_MATCH_INCOME_WITHIN_CEILING
      : ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_INCOME_ABOVE_CEILING,
    eligible: withinCeiling,
    inferred: false,
    categoryLabel: category.label,
    appliedIncomeCeilingInr: currentVerified.rule.incomeCeilingInr,
    appliedIncomeCeilingDisplay: `Rs. ${currentVerified.rule.incomeCeilingInr.toLocaleString('en-IN')} / year`,
    deadlineDisplay: 'UNAVAILABLE (No fixed statutory SLA inferred)',
    feeDisplay: 'Rs. 0 (If approved by SLSA/DLSA)',
    matchedRule: { ...currentVerified.rule, evaluation: currentVerified.evaluation },
    officialSourceUrl: currentVerified.evaluation.safeOfficialUrl,
    reason: withinCeiling
      ? `Entered income (Rs. ${parsedIncome.toLocaleString('en-IN')}) is within ${cleanState} SLSA's verified ceiling of Rs. ${currentVerified.rule.incomeCeilingInr.toLocaleString('en-IN')}/year. Final determination rests with the DLSA/SLSA Member Secretary.`
      : `Entered income (Rs. ${parsedIncome.toLocaleString('en-IN')}) exceeds ${cleanState} SLSA's verified general ceiling of Rs. ${currentVerified.rule.incomeCeilingInr.toLocaleString('en-IN')}/year. Check if a Section 12(a)–(g) income-exempt category applies.`,
    disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
  };
}

/**
 * Stateful store managing official records, private case milestones, community observations,
 * human review queue, duplicate detection, and immutable audit history.
 */
export class LegalServicesAuthorityStore {
  constructor({
    officialRules = OFFICIAL_ELIGIBILITY_RULES,
    directoryEntries = OFFICIAL_DIRECTORY_ENTRIES,
    initialObservations = COMMUNITY_OBSERVATION_FIXTURES,
    initialReviewQueue = REVIEW_QUEUE_FIXTURES,
    initialMilestones = [],
    initialAuditHistory = [],
  } = {}) {
    this.officialRules = officialRules.map((r) => ({ ...r }));
    this.directoryEntries = directoryEntries.map((d) => ({ ...d }));
    this.observations = initialObservations.map((o) => ({ ...o }));
    this.reviewQueue = initialReviewQueue.map((q) => ({ ...q }));
    this.milestones = initialMilestones.map((m) => ({ ...m }));
    this.auditHistory =
      initialAuditHistory.length > 0
        ? initialAuditHistory.map((a) => ({ ...a }))
        : [
            {
              id: 'audit-lsa-init-1',
              timestamp: '2026-12-12T10:00:00+05:30',
              action: 'STORE_INITIALIZED',
              actorId: 'system',
              actorRole: 'system',
              targetId: 'catalogue',
              summary:
                'Initialized Legal Services Authority official catalogue, review queue, and privacy guardrails.',
            },
          ];
  }

  _appendAudit({ action, actorId = 'guest', actorRole = 'citizen', targetId, summary }) {
    const entry = {
      id: `audit-lsa-${this.auditHistory.length + 1}-${Date.now()}`,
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
    return queryOfficialRules({ rules: this.officialRules, ...filters });
  }

  getOfficialDirectory(filters = {}) {
    return queryOfficialDirectory({ entries: this.directoryEntries, ...filters });
  }

  assessEligibility(params = {}) {
    return assessLegalAidEligibility({ rules: this.officialRules, ...params });
  }

  /**
   * Returns community observations visible to the given viewer.
   * Never returns private observations created by other users.
   */
  getCommunityObservations({
    targetId = null,
    state = 'ALL',
    viewerActorId = 'guest',
    includeModeratedPublic = true,
  } = {}) {
    const viewer = sanitizePlainText(viewerActorId || 'guest', { max: 80, multiline: false });
    return this.observations.filter((obs) => {
      if (obs.recordKind !== SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION) return false;
      if (targetId && obs.targetId !== targetId) return false;
      if (state && state !== 'ALL' && (obs.state || '').toLowerCase() !== state.toLowerCase()) {
        return false;
      }
      const isCreator = obs.createdBy === viewer;
      if (isCreator) return true;
      return includeModeratedPublic && obs.visibility === OBSERVATION_VISIBILITY.MODERATED_PUBLIC;
    });
  }

  /**
   * Submits a community observation. Always defaults to PRIVATE unless explicitly shared.
   */
  submitCommunityObservation({
    targetId,
    state = '',
    district = '',
    category = 'ACCESSIBILITY_AND_QUEUE',
    title,
    notes,
    shareForModeration = false,
    actorId = 'guest',
  } = {}) {
    const piiCheck = validateNoCredentialsOrSensitivePII({
      targetId,
      state,
      district,
      title,
      notes,
    });
    if (!piiCheck.safe) {
      return {
        ok: false,
        error: `Rejected sensitive personal data or credentials: ${piiCheck.violations.join(', ')}`,
      };
    }

    const cleanTitle = sanitizePlainText(title || '', { max: 140, multiline: false });
    const cleanNotes = sanitizePlainText(notes || '', { max: 1000, multiline: true });
    if (!cleanTitle || !cleanNotes) {
      return { ok: false, error: 'Observation title and factual notes are required.' };
    }

    const visibility = shareForModeration
      ? OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION
      : OBSERVATION_VISIBILITY.PRIVATE;

    const record = {
      id: `obs-lsa-${this.observations.length + 1}-${Date.now()}`,
      recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
      targetId: sanitizePlainText(targetId || 'general', { max: 100, multiline: false }),
      state: sanitizePlainText(state || 'Unspecified', { max: 80, multiline: false }),
      district: sanitizePlainText(district || 'Unspecified', { max: 80, multiline: false }),
      category: sanitizePlainText(category || 'GENERAL', { max: 60, multiline: false }),
      title: cleanTitle,
      notes: cleanNotes,
      visibility,
      createdBy: sanitizePlainText(actorId || 'guest', { max: 80, multiline: false }),
      createdAt: new Date().toISOString(),
      moderatedBy: null,
      moderatedAt: null,
      moderationRationale: null,
    };

    this.observations = [record, ...this.observations];
    this._appendAudit({
      action: 'OBSERVATION_CREATED',
      actorId,
      actorRole: 'citizen',
      targetId: record.id,
      summary: `Community observation created with visibility ${visibility} (never merged into official records).`,
    });
    return { ok: true, observation: record };
  }

  /**
   * Explicitly submits a creator's private observation for moderation.
   */
  shareObservationForModeration(observationId, actorId = 'guest') {
    const cleanActor = sanitizePlainText(actorId || 'guest', { max: 80, multiline: false });
    const target = this.observations.find((o) => o.id === observationId);
    if (!target) return { ok: false, error: 'Observation not found.' };
    if (target.createdBy !== cleanActor) {
      return { ok: false, error: 'Only the observation creator can share a private observation.' };
    }
    target.visibility = OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION;
    this._appendAudit({
      action: 'OBSERVATION_SHARED_FOR_MODERATION',
      actorId: cleanActor,
      actorRole: 'citizen',
      targetId: target.id,
      summary: 'Creator explicitly submitted private observation to moderation queue.',
    });
    return { ok: true, observation: { ...target } };
  }

  /**
   * Role-gated moderation of a shared community observation.
   */
  moderateCommunityObservation({
    observationId,
    decision,
    rationale,
    actorRole = 'citizen',
    actorId = 'guest',
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(actorRole)) {
      return {
        ok: false,
        error: `Moderation requires reviewer/moderator/archivist/admin role (received "${actorRole}").`,
      };
    }
    const cleanRationale = sanitizePlainText(rationale || '', { max: 400, multiline: false });
    if (!cleanRationale) {
      return { ok: false, error: 'Written moderation rationale is required.' };
    }
    const target = this.observations.find((o) => o.id === observationId);
    if (!target) return { ok: false, error: 'Observation not found.' };
    if (target.visibility === OBSERVATION_VISIBILITY.PRIVATE) {
      return {
        ok: false,
        error: 'Private observations cannot be moderated or published until explicitly shared by the creator.',
      };
    }

    const nextVisibility =
      decision === 'APPROVE'
        ? OBSERVATION_VISIBILITY.MODERATED_PUBLIC
        : OBSERVATION_VISIBILITY.REJECTED;

    target.visibility = nextVisibility;
    target.moderatedBy = sanitizePlainText(actorId, { max: 80, multiline: false });
    target.moderatedAt = new Date().toISOString();
    target.moderationRationale = cleanRationale;

    this._appendAudit({
      action: `OBSERVATION_${nextVisibility}`,
      actorId,
      actorRole,
      targetId: target.id,
      summary: `Observation ${nextVisibility}: ${cleanRationale}`,
    });

    return { ok: true, observation: { ...target } };
  }

  /**
   * Adds a private user-entered case progress milestone.
   */
  addCaseMilestone({
    caseTitle,
    authorityId = '',
    authorityType = 'DLSA',
    state = '',
    district = '',
    milestoneType,
    milestoneDate,
    maskedReferenceId = '',
    notes = '',
    actorId = 'guest',
  } = {}) {
    const cleanPayload = sanitizeTextFields({
      caseTitle,
      authorityId,
      authorityType,
      state,
      district,
      milestoneType,
      milestoneDate,
      maskedReferenceId,
      notes,
    });

    const piiCheck = validateNoCredentialsOrSensitivePII(cleanPayload);
    if (!piiCheck.safe) {
      return {
        ok: false,
        error: `Rejected credentials or sensitive personal identifiers: ${piiCheck.violations.join(', ')}`,
      };
    }

    if (!cleanPayload.caseTitle || !cleanPayload.milestoneType || !cleanPayload.milestoneDate) {
      return {
        ok: false,
        error: 'Case label, milestone type, and milestone date are required.',
      };
    }

    const parsedDate = parseIstTimestamp(cleanPayload.milestoneDate);
    if (!Number.isFinite(parsedDate)) {
      return { ok: false, error: 'Milestone date must be a valid YYYY-MM-DD or ISO date.' };
    }

    const milestone = {
      id: `ms-lsa-${this.milestones.length + 1}-${Date.now()}`,
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      actorId: sanitizePlainText(actorId || 'guest', { max: 80, multiline: false }),
      caseTitle: cleanPayload.caseTitle.slice(0, 120),
      authorityId: cleanPayload.authorityId.slice(0, 80),
      authorityType: cleanPayload.authorityType.slice(0, 20) || 'DLSA',
      state: cleanPayload.state.slice(0, 80),
      district: cleanPayload.district.slice(0, 80),
      milestoneType: cleanPayload.milestoneType.slice(0, 60),
      milestoneDate: cleanPayload.milestoneDate.slice(0, 32),
      maskedReferenceId: cleanPayload.maskedReferenceId.slice(0, 60),
      notes: cleanPayload.notes.slice(0, 800),
      createdAt: new Date().toISOString(),
    };

    this.milestones = [milestone, ...this.milestones];
    this._appendAudit({
      action: 'PRIVATE_MILESTONE_ADDED',
      actorId,
      actorRole: 'citizen',
      targetId: milestone.id,
      summary: `Private case milestone logged (${milestone.milestoneType}) on ${milestone.milestoneDate}.`,
    });
    return { ok: true, milestone };
  }

  deleteCaseMilestone(milestoneId, actorId = 'guest') {
    const cleanActor = sanitizePlainText(actorId || 'guest', { max: 80, multiline: false });
    const idx = this.milestones.findIndex(
      (m) => m.id === milestoneId && m.actorId === cleanActor
    );
    if (idx === -1) return { ok: false, error: 'Private milestone not found.' };
    const [removed] = this.milestones.splice(idx, 1);
    this._appendAudit({
      action: 'PRIVATE_MILESTONE_DELETED',
      actorId: cleanActor,
      actorRole: 'citizen',
      targetId: removed.id,
      summary: `Private case milestone deleted (${removed.milestoneType}).`,
    });
    return { ok: true };
  }

  getCaseMilestones(actorId = 'guest') {
    const cleanActor = sanitizePlainText(actorId || 'guest', { max: 80, multiline: false });
    return this.milestones
      .filter((m) => m.actorId === cleanActor)
      .sort((a, b) => parseIstTimestamp(a.milestoneDate) - parseIstTimestamp(b.milestoneDate));
  }

  /**
   * Builds a private downloadable chronology combining user milestones and relevant official records.
   */
  buildCaseChronology({
    state = 'ALL',
    district = 'ALL',
    actorId = 'guest',
    referenceDate = new Date().toISOString(),
  } = {}) {
    const milestones = this.getCaseMilestones(actorId);
    const matchingRules = this.getOfficialRules({ state, district, referenceDate });
    const matchingDirectory = this.getOfficialDirectory({ state, district, referenceDate });

    const events = [
      ...milestones.map((m) => ({
        kind: 'PRIVATE_CASE_MILESTONE',
        visibility: OBSERVATION_VISIBILITY.PRIVATE,
        date: m.milestoneDate,
        title: `${m.caseTitle} — ${MILESTONE_TYPES.find((t) => t.id === m.milestoneType)?.label || m.milestoneType}`,
        authorityType: m.authorityType,
        maskedReferenceId: m.maskedReferenceId || 'NONE',
        notes: m.notes,
        state: m.state || 'UNSPECIFIED',
        district: m.district || 'UNSPECIFIED',
      })),
    ].sort((a, b) => parseIstTimestamp(a.date) - parseIstTimestamp(b.date));

    return {
      schemaVersion: SCHEMA_VERSION,
      generatedAt: new Date().toISOString(),
      privacyClassification: 'PRIVATE_CITIZEN_CHRONOLOGY',
      jurisdiction: { state: state || 'ALL', district: district || 'ALL' },
      authoritativeDisclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
      milestoneCount: milestones.length,
      events,
      referencedOfficialSources: [
        ...matchingRules.map((r) => ({
          id: r.id,
          title: r.title,
          verificationStatus: r.evaluation.verificationStatus,
          effectiveLifecycleStatus: r.evaluation.effectiveLifecycleStatus,
          officialUrl: r.evaluation.safeOfficialUrl || 'UNAVAILABLE',
          publicationDate: r.effectivePeriod?.publicationDate || 'UNKNOWN',
          effectiveFrom: r.effectivePeriod?.effectiveFrom || 'UNKNOWN',
          lastVerifiedAt: r.effectivePeriod?.lastVerifiedAt || 'UNKNOWN',
        })),
        ...matchingDirectory.map((d) => ({
          id: d.id,
          title: d.authority.name,
          verificationStatus: d.evaluation.verificationStatus,
          effectiveLifecycleStatus: d.evaluation.effectiveLifecycleStatus,
          officialUrl: d.evaluation.safeOfficialUrl || 'UNAVAILABLE',
          publicationDate: d.effectivePeriod?.publicationDate || 'UNKNOWN',
          effectiveFrom: d.effectivePeriod?.effectiveFrom || 'UNKNOWN',
          lastVerifiedAt: d.effectivePeriod?.lastVerifiedAt || 'UNKNOWN',
        })),
      ],
    };
  }

  exportChronologyJson(chronology) {
    return JSON.stringify(chronology, null, 2);
  }

  exportChronologyMarkdown(chronology) {
    const lines = [
      '# Free Legal Aid Private Case Chronology',
      '',
      `- **Generated At**: ${chronology.generatedAt}`,
      `- **Privacy Scope**: ${chronology.privacyClassification} (Keep private; do not upload Aadhaar/PAN/OTP)`,
      `- **Jurisdiction**: ${chronology.jurisdiction?.state || 'ALL'} / ${chronology.jurisdiction?.district || 'ALL'}`,
      `- **Disclaimer**: ${chronology.authoritativeDisclaimer}`,
      '',
      '## Private Case Milestones',
      '',
    ];

    if (!chronology.events || chronology.events.length === 0) {
      lines.push('_No private case milestones logged yet._');
    } else {
      for (const evt of chronology.events) {
        lines.push(
          `- **${evt.date}** — ${evt.title} (${evt.authorityType}, Ref: ${evt.maskedReferenceId})${evt.notes ? `: ${evt.notes}` : ''}`
        );
      }
    }

    lines.push('', '## Referenced Official Authority Sources', '');
    for (const src of chronology.referencedOfficialSources || []) {
      lines.push(
        `- **${src.title}** [${src.verificationStatus} / ${src.effectiveLifecycleStatus}] — URL: ${src.officialUrl} | Effective: ${src.effectiveFrom} | Verified: ${src.lastVerifiedAt}`
      );
    }

    return lines.join('\n');
  }

  /**
   * Submits a human review queue report (correction, conflict, outdated entry, duplicate).
   * Detects duplicate pending reports for the same target and reportType/summary.
   */
  submitReviewQueueItem({
    targetId,
    targetKind = 'ELIGIBILITY_RULE',
    reportType = REVIEW_QUEUE_TYPE.CORRECTION,
    summary,
    evidenceUrl = '',
    conflictingClaim = '',
    actorId = 'guest',
  } = {}) {
    const piiCheck = validateNoCredentialsOrSensitivePII({
      targetId,
      summary,
      evidenceUrl,
      conflictingClaim,
    });
    if (!piiCheck.safe) {
      return {
        ok: false,
        error: `Rejected sensitive personal data or credentials: ${piiCheck.violations.join(', ')}`,
      };
    }

    const cleanSummary = sanitizePlainText(summary || '', { max: 500, multiline: false });
    const cleanTargetId = sanitizePlainText(targetId || '', { max: 100, multiline: false });
    if (!cleanTargetId || !cleanSummary) {
      return { ok: false, error: 'Target record ID and factual summary are required.' };
    }

    const rawUrl = String(evidenceUrl || '').trim();
    const checkedUrl = rawUrl ? safeHttpUrl(rawUrl) : '';
    if (rawUrl && !checkedUrl) {
      return {
        ok: false,
        error: 'Evidence URL must be a valid http(s) URL without embedded credentials.',
      };
    }

    // Duplicate detection on pending queue items
    const normalizedSummary = cleanSummary.toLowerCase().replace(/\s+/g, ' ');
    const existingDuplicate = this.reviewQueue.find(
      (item) =>
        item.status === REVIEW_QUEUE_STATUS.PENDING_REVIEW &&
        item.targetId === cleanTargetId &&
        (item.reportType === reportType || reportType === REVIEW_QUEUE_TYPE.DUPLICATE_REPORT) &&
        (item.summary.toLowerCase().replace(/\s+/g, ' ') === normalizedSummary ||
          reportType === REVIEW_QUEUE_TYPE.DUPLICATE_REPORT)
    );

    if (existingDuplicate) {
      existingDuplicate.duplicateCount = (existingDuplicate.duplicateCount || 1) + 1;
      this._appendAudit({
        action: 'REVIEW_DUPLICATE_REPORT_LINKED',
        actorId,
        actorRole: 'citizen',
        targetId: existingDuplicate.id,
        summary: `Duplicate pending report detected for ${cleanTargetId}; merged into ${existingDuplicate.id} (count=${existingDuplicate.duplicateCount}).`,
      });
      return {
        ok: true,
        duplicateDetected: true,
        item: { ...existingDuplicate },
      };
    }

    const item = {
      id: `rq-lsa-${this.reviewQueue.length + 1}-${Date.now()}`,
      targetId: cleanTargetId,
      targetKind: sanitizePlainText(targetKind || 'ELIGIBILITY_RULE', { max: 40, multiline: false }),
      reportType,
      status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
      summary: cleanSummary,
      conflictingClaim: sanitizePlainText(conflictingClaim || '', { max: 400, multiline: false }) || null,
      evidenceUrl: checkedUrl,
      submittedBy: sanitizePlainText(actorId || 'guest', { max: 80, multiline: false }),
      submittedAt: new Date().toISOString(),
      duplicateCount: 1,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: null,
    };

    this.reviewQueue = [item, ...this.reviewQueue];
    this._appendAudit({
      action: 'REVIEW_QUEUE_SUBMITTED',
      actorId,
      actorRole: 'citizen',
      targetId: item.id,
      summary: `Submitted ${reportType} report for ${cleanTargetId}.`,
    });

    return { ok: true, duplicateDetected: false, item };
  }

  /**
   * Role-gated resolution of a review queue item, updating official record status when applicable.
   */
  resolveReviewQueueItem({
    itemId,
    status,
    resolutionNotes,
    actorRole = 'citizen',
    actorId = 'guest',
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(actorRole)) {
      return {
        ok: false,
        error: `Resolving review items requires reviewer/moderator/archivist/admin role (received "${actorRole}").`,
      };
    }
    const cleanNotes = sanitizePlainText(resolutionNotes || '', { max: 500, multiline: false });
    if (!cleanNotes) {
      return { ok: false, error: 'Written resolution rationale is required.' };
    }
    const allowedTargetStatuses = [
      REVIEW_QUEUE_STATUS.RESOLVED_APPROVED,
      REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT,
      REVIEW_QUEUE_STATUS.MARKED_OUTDATED,
      REVIEW_QUEUE_STATUS.MARKED_DUPLICATE,
      REVIEW_QUEUE_STATUS.DISMISSED,
    ];
    if (!allowedTargetStatuses.includes(status)) {
      return { ok: false, error: `Unsupported resolution status "${status}".` };
    }

    const item = this.reviewQueue.find((q) => q.id === itemId);
    if (!item) return { ok: false, error: 'Review queue item not found.' };

    item.status = status;
    item.resolvedBy = sanitizePlainText(actorId || 'reviewer', { max: 80, multiline: false });
    item.resolvedAt = new Date().toISOString();
    item.resolutionNotes = cleanNotes;

    // Update referenced rule or directory entry verification metadata accordingly
    const targetRecord =
      this.officialRules.find((r) => r.id === item.targetId) ||
      this.directoryEntries.find((d) => d.id === item.targetId);

    if (targetRecord) {
      if (status === REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT) {
        targetRecord.verificationStatus = VERIFICATION_STATUS.CONFLICTING;
        targetRecord.source = {
          ...targetRecord.source,
          conflictNote: cleanNotes,
        };
      } else if (status === REVIEW_QUEUE_STATUS.MARKED_OUTDATED) {
        targetRecord.verificationStatus = VERIFICATION_STATUS.STALE;
      } else if (status === REVIEW_QUEUE_STATUS.RESOLVED_APPROVED) {
        if (targetRecord.source?.officialUrl) {
          targetRecord.verificationStatus = VERIFICATION_STATUS.VERIFIED;
          targetRecord.effectivePeriod = {
            ...targetRecord.effectivePeriod,
            lastVerifiedAt: new Date().toISOString().slice(0, 10),
          };
          targetRecord.source = {
            ...targetRecord.source,
            conflictNote: null,
          };
        }
      }
    }

    this._appendAudit({
      action: `REVIEW_${status}`,
      actorId,
      actorRole,
      targetId: item.id,
      summary: `Resolved ${item.targetId} as ${status}: ${cleanNotes}`,
    });

    return { ok: true, item: { ...item } };
  }

  getReviewQueue({ status = 'ALL', reportType = 'ALL' } = {}) {
    return this.reviewQueue.filter((item) => {
      if (status && status !== 'ALL' && item.status !== status) return false;
      if (reportType && reportType !== 'ALL' && item.reportType !== reportType) return false;
      return true;
    });
  }

  getAuditHistory({ targetId = null, limit = 50 } = {}) {
    const filtered = targetId
      ? this.auditHistory.filter((a) => a.targetId === targetId)
      : this.auditHistory;
    return filtered.slice(0, limit);
  }
}

export const legalServicesAuthorityStore = new LegalServicesAuthorityStore();

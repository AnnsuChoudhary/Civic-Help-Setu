/**
 * @file caregiverBenefitsDirectoryService.js
 * @description Jurisdiction-aware engine, per-rule provenance/staleness evaluator,
 * state comparison, indicative preparedness guide, and privacy-safe local notes storage
 * for the State-Wise Caregiver and Personal Assistance Benefit Directory (#3693, #3713).
 */

import {
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  RELATED_CAREGIVER_GUIDES,
  RULE_FIELDS,
  SUPPORT_CATEGORIES,
} from '../data/caregiverBenefitsDirectoryData.js';
import {
  MAX_VERIFICATION_AGE_DAYS,
  checkSourceUrl,
  istDay,
  parseDay,
} from './issue2346ResearchFellowshipService.js';
import { inspectStorageWrite } from './sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export {
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
  RELATED_CAREGIVER_GUIDES,
  RULE_FIELDS,
  SUPPORT_CATEGORIES,
};

export const CAREGIVER_NOTES_STORAGE_KEY = 'civicbridge_caregiver_benefit_notes_v1';
export const MAX_COMPARE_JURISDICTIONS = 4;
export const NO_GUARANTEE_DISCLAIMER =
  'No Guarantee or Universal National Allowance: There is no universal all-India caregiver cash allowance. This directory summarizes verified official orders only and never guarantees eligibility, benefit amounts, or approval. Only the notified Assessment Board and sanctioning authority can decide an application.';

export const STATUS_LABELS = Object.freeze({
  [DIRECTORY_STATUSES.ACTIVE]: 'Active',
  [DIRECTORY_STATUSES.EXPIRED]: 'Expired',
  [DIRECTORY_STATUSES.PAUSED]: 'Paused',
  [DIRECTORY_STATUSES.UNAVAILABLE]: 'Unavailable',
  [DIRECTORY_STATUSES.AWAITING_VERIFICATION]: 'Not Found / Awaiting Verification',
});

const EXTRA_OFFICIAL_HOSTS = Object.freeze(['myscheme.gov.in']);
const SHAREABLE_FILTER_KEYS = Object.freeze(['q', 'type', 'status', 'cat', 'compare']);
const ALLOWED_STATUS_VALUES = new Set(Object.values(DIRECTORY_STATUSES));
const ALLOWED_TYPE_VALUES = new Set(['central_reference', 'state', 'ut']);
const ALLOWED_CATEGORY_IDS = new Set(SUPPORT_CATEGORIES.map((c) => c.id));
const ALLOWED_NOTE_STATUSES = new Set([
  'not_started',
  'gathering_certificates',
  'submitted',
  'appeal_or_renewal',
]);

const SENSITIVE_PATTERNS = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Aadhaar-like 12-digit
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN
  /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email
  /\b(otp|password|passcode|pin|mpin)\b\s*[:=-]?\s*\S+/i, // Secrets
  /\b\d{9,18}\b/, // Bank account / long numeric identifier
];

const dayDiff = (fromDay, toDay) => {
  const start = new Date(`${fromDay}T00:00:00Z`).getTime();
  const end = new Date(`${toDay}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
};

export function hasForbiddenPersonalData(input) {
  if (input === null || input === undefined) return false;
  if (typeof input === 'string') {
    return SENSITIVE_PATTERNS.some((re) => re.test(input));
  }
  if (Array.isArray(input)) {
    return input.some((item) => hasForbiddenPersonalData(item));
  }
  if (typeof input === 'object') {
    return Object.entries(input).some(([key, val]) => {
      if (/\b(aadhaar|pan|phone|mobile|email|otp|password|biometric|bankAccount|udidNumber)\b/i.test(key)) {
        if (val !== null && val !== undefined && String(val).trim() !== '') return true;
      }
      return hasForbiddenPersonalData(val);
    });
  }
  return false;
}

function evaluateProvenanceMeta(meta = {}, today, maxAge) {
  const reasons = [];

  if (!meta.issuingAuthority || !String(meta.issuingAuthority).trim()) {
    reasons.push('missing_issuing_authority');
  }
  if (!meta.jurisdictionCode || !String(meta.jurisdictionCode).trim()) {
    reasons.push('missing_jurisdiction');
  }

  const sourceCheck = checkSourceUrl(meta.officialSourceUrl, {
    extraHosts: EXTRA_OFFICIAL_HOSTS,
  });
  if (!sourceCheck.ok) {
    reasons.push(sourceCheck.reason);
  }

  let isStale = false;
  const verifiedDay = parseDay(meta.lastVerifiedDate);
  if (!verifiedDay) {
    reasons.push('missing_or_invalid_last_verified_date');
  } else if (verifiedDay > today) {
    reasons.push('verified_in_future');
  } else if (dayDiff(verifiedDay, today) > maxAge) {
    isStale = true;
    reasons.push('stale_source');
  }

  if (meta.publicationDate == null) {
    if (!meta.publicationBasis || !String(meta.publicationBasis).trim()) {
      reasons.push('missing_publication_basis');
    }
  } else {
    const pubDay = parseDay(meta.publicationDate);
    if (!pubDay) reasons.push('invalid_publication_date');
    else if (pubDay > today) reasons.push('published_in_future');
    else if (verifiedDay && verifiedDay < pubDay) reasons.push('verified_before_published');
  }

  if (meta.effectiveDate != null && !parseDay(meta.effectiveDate)) {
    reasons.push('invalid_effective_date');
  }

  return { reasons, isStale };
}

function evaluateIndividualRule(record, fieldKey, today, maxAge, parentRulesVisible) {
  const ruleObj = record.rules?.[fieldKey];
  if (!ruleObj) {
    const fallbackVal = record[fieldKey] ?? null;
    return {
      key: fieldKey,
      summary: fallbackVal,
      plainLanguage: fallbackVal,
      issuingAuthority: record.issuingAuthority,
      officialSourceUrl: record.officialSourceUrl,
      publicationDate: record.publicationDate ?? null,
      publicationBasis: record.publicationBasis ?? null,
      effectiveDate: record.effectiveDate ?? null,
      jurisdictionCode: record.jurisdictionCode,
      jurisdictionName: record.jurisdictionName,
      lastVerifiedDate: record.lastVerifiedDate ?? null,
      displayStatus: parentRulesVisible ? record.status : DIRECTORY_STATUSES.AWAITING_VERIFICATION,
      isStale: false,
      visible: parentRulesVisible,
      reasons: [],
    };
  }

  const ruleCheck = evaluateProvenanceMeta(ruleObj, today, maxAge);
  const rawRuleStatus = ruleObj.status || record.status;
  let visible = parentRulesVisible;
  let displayStatus = rawRuleStatus;

  if (rawRuleStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION) {
    visible = false;
    displayStatus = DIRECTORY_STATUSES.AWAITING_VERIFICATION;
  } else if (
    rawRuleStatus === DIRECTORY_STATUSES.ACTIVE ||
    rawRuleStatus === DIRECTORY_STATUSES.UNAVAILABLE
  ) {
    if (ruleCheck.reasons.length > 0) {
      visible = false;
      displayStatus = DIRECTORY_STATUSES.AWAITING_VERIFICATION;
    }
  }

  return {
    key: fieldKey,
    summary: ruleObj.summary ?? record[fieldKey] ?? null,
    plainLanguage: ruleObj.plainLanguage ?? ruleObj.summary ?? record[fieldKey] ?? null,
    issuingAuthority: ruleObj.issuingAuthority,
    officialSourceUrl: ruleObj.officialSourceUrl,
    publicationDate: ruleObj.publicationDate ?? null,
    publicationBasis: ruleObj.publicationBasis ?? null,
    effectiveDate: ruleObj.effectiveDate ?? null,
    jurisdictionCode: ruleObj.jurisdictionCode,
    jurisdictionName: ruleObj.jurisdictionName,
    lastVerifiedDate: ruleObj.lastVerifiedDate ?? null,
    displayStatus,
    isStale: ruleCheck.isStale,
    visible,
    reasons: ruleCheck.reasons,
  };
}

/**
 * Evaluates provenance and freshness of a single scheme/jurisdiction record and each of its rules on `now`.
 * Stale active/unavailable records are demoted to `awaiting_verification` with `isStale: true`
 * so outdated orders are never shown as currently verified.
 */
export function evaluateBenefitRecord(record, now = new Date(), options = {}) {
  if (!record || typeof record !== 'object') {
    return {
      displayStatus: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
      statusLabel: STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION],
      isStale: false,
      provenanceValid: false,
      reasons: ['missing_record'],
      rulesVisible: false,
      evaluatedRules: {},
    };
  }

  const maxAge = options.maxVerificationAgeDays ?? MAX_VERIFICATION_AGE_DAYS;
  const today = istDay(now);
  const { reasons, isStale } = evaluateProvenanceMeta(record, today, maxAge);
  const rawStatus = record.status;

  let displayStatus = DIRECTORY_STATUSES.AWAITING_VERIFICATION;
  let statusLabel = STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION];
  let provenanceValid = false;
  let rulesVisible = false;
  let finalReasons = reasons;

  if (rawStatus === DIRECTORY_STATUSES.EXPIRED || rawStatus === DIRECTORY_STATUSES.PAUSED) {
    displayStatus = rawStatus;
    statusLabel = isStale ? `${STATUS_LABELS[rawStatus]} (Source >${maxAge}d old)` : STATUS_LABELS[rawStatus];
    provenanceValid = reasons.filter((r) => r !== 'stale_source').length === 0;
    rulesVisible = provenanceValid;
  } else if (rawStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION) {
    displayStatus = DIRECTORY_STATUSES.AWAITING_VERIFICATION;
    statusLabel = STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION];
    provenanceValid = false;
    rulesVisible = false;
    finalReasons = reasons.length ? reasons : ['awaiting_official_verification'];
  } else if (rawStatus === DIRECTORY_STATUSES.UNAVAILABLE) {
    provenanceValid = reasons.length === 0;
    displayStatus = provenanceValid
      ? DIRECTORY_STATUSES.UNAVAILABLE
      : DIRECTORY_STATUSES.AWAITING_VERIFICATION;
    statusLabel = isStale
      ? `${STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION]} (Stale)`
      : STATUS_LABELS[displayStatus];
    rulesVisible = provenanceValid;
  } else if (rawStatus === DIRECTORY_STATUSES.ACTIVE) {
    provenanceValid = reasons.length === 0;
    displayStatus = provenanceValid
      ? DIRECTORY_STATUSES.ACTIVE
      : DIRECTORY_STATUSES.AWAITING_VERIFICATION;
    statusLabel = isStale
      ? `${STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION]} (Stale)`
      : STATUS_LABELS[displayStatus];
    rulesVisible = provenanceValid;
  } else {
    finalReasons = [...reasons, 'unknown_status'];
  }

  const evaluatedRules = {};
  for (const field of RULE_FIELDS) {
    evaluatedRules[field.key] = evaluateIndividualRule(record, field.key, today, maxAge, rulesVisible);
  }

  return {
    ...record,
    displayStatus,
    statusLabel,
    isStale,
    provenanceValid,
    reasons: finalReasons,
    rulesVisible,
    evaluatedRules,
  };
}

/**
 * Validates the static directory model (records and per-rule provenance) — used in tests and maintainer checks.
 */
export function validateCaregiverDirectoryModel(
  records = CAREGIVER_BENEFITS_RECORDS,
  now = new Date('2026-12-23T12:00:00+05:30')
) {
  const problems = [];
  const stateCount = INDIA_STATES_AND_UTS.filter((p) => p.type === 'state').length;
  const utCount = INDIA_STATES_AND_UTS.filter((p) => p.type === 'ut').length;
  if (stateCount !== 28 || utCount !== 8) {
    problems.push(`Expected 28 states and 8 UTs, found ${stateCount} and ${utCount}`);
  }

  const today = istDay(now);
  const seenIds = new Set();
  const coveredCodes = new Set();

  for (const rec of records) {
    if (!rec.id) problems.push('Record missing id');
    else if (seenIds.has(rec.id)) problems.push(`Duplicate id: ${rec.id}`);
    seenIds.add(rec.id);

    if (rec.jurisdictionCode) coveredCodes.add(rec.jurisdictionCode);

    if (
      rec.status === DIRECTORY_STATUSES.ACTIVE ||
      rec.status === DIRECTORY_STATUSES.UNAVAILABLE
    ) {
      const check = evaluateProvenanceMeta(rec, today, MAX_VERIFICATION_AGE_DAYS);
      if (check.reasons.length > 0) {
        problems.push(`${rec.id}: ${check.reasons.join(', ')}`);
      }
      for (const field of RULE_FIELDS) {
        const ruleObj = rec.rules?.[field.key];
        if (!ruleObj) {
          problems.push(`${rec.id}: missing structured rule "${field.key}"`);
          continue;
        }
        const ruleCheck = evaluateProvenanceMeta(ruleObj, today, MAX_VERIFICATION_AGE_DAYS);
        if (ruleCheck.reasons.length > 0) {
          problems.push(`${rec.id}.rules.${field.key}: ${ruleCheck.reasons.join(', ')}`);
        }
      }
    }
  }

  for (const place of INDIA_STATES_AND_UTS) {
    if (!coveredCodes.has(place.code)) {
      problems.push(`Missing jurisdiction record for ${place.code} (${place.name})`);
    }
  }

  return problems;
}

/**
 * Returns a localized string for a record field if an explicit reviewed translation exists,
 * falling back cleanly to English with `isFallback: true`.
 */
export function getLocalizedBenefitField(record, field, language = 'en') {
  const english = record?.[field] || '';
  if (!language || language === 'en') {
    return { text: english, isFallback: false };
  }
  const translated = record?.translations?.[language]?.[field];
  if (typeof translated === 'string' && translated.trim()) {
    return { text: translated, isFallback: false };
  }
  return { text: english, isFallback: true };
}

/**
 * Computes deduplicated coverage counts across the 36 States/UTs (handling states with multiple schemes).
 */
export function getDirectoryCoverageSummary(
  records = CAREGIVER_BENEFITS_RECORDS,
  now = new Date(),
  options = {}
) {
  const priority = {
    [DIRECTORY_STATUSES.ACTIVE]: 5,
    [DIRECTORY_STATUSES.PAUSED]: 4,
    [DIRECTORY_STATUSES.EXPIRED]: 3,
    [DIRECTORY_STATUSES.UNAVAILABLE]: 2,
    [DIRECTORY_STATUSES.AWAITING_VERIFICATION]: 1,
  };

  const stateStatusByCode = new Map();
  let schemeCount = 0;

  for (const raw of records) {
    if (raw.jurisdictionType !== 'state' && raw.jurisdictionType !== 'ut') continue;
    schemeCount += 1;
    const evaluated = evaluateBenefitRecord(raw, now, options);
    const prev = stateStatusByCode.get(evaluated.jurisdictionCode);
    if (!prev || priority[evaluated.displayStatus] > priority[prev]) {
      stateStatusByCode.set(evaluated.jurisdictionCode, evaluated.displayStatus);
    }
  }

  const statuses = [...stateStatusByCode.values()];
  return {
    totalStatesAndUts: stateStatusByCode.size,
    totalStateRecords: schemeCount,
    active: statuses.filter((s) => s === DIRECTORY_STATUSES.ACTIVE).length,
    unavailable: statuses.filter((s) => s === DIRECTORY_STATUSES.UNAVAILABLE).length,
    pausedOrExpired: statuses.filter(
      (s) => s === DIRECTORY_STATUSES.PAUSED || s === DIRECTORY_STATUSES.EXPIRED
    ).length,
    awaiting: statuses.filter((s) => s === DIRECTORY_STATUSES.AWAITING_VERIFICATION).length,
  };
}

/**
 * Filters evaluated records by jurisdiction type, code, display status, category, and plain text search.
 */
export function filterCaregiverBenefitRecords(
  filters = {},
  now = new Date(),
  records = CAREGIVER_BENEFITS_RECORDS,
  options = {}
) {
  const {
    jurisdictionType = 'all',
    jurisdictionCode = 'all',
    status = 'all',
    supportCategory = 'all',
    searchQuery = '',
  } = filters;

  const q = String(searchQuery || '').trim().toLowerCase();

  return records
    .map((rec) => evaluateBenefitRecord(rec, now, options))
    .filter((rec) => {
      if (jurisdictionType !== 'all' && rec.jurisdictionType !== jurisdictionType) return false;
      if (jurisdictionCode !== 'all' && rec.jurisdictionCode !== jurisdictionCode) return false;
      if (status !== 'all' && rec.displayStatus !== status) return false;
      if (supportCategory !== 'all' && rec.supportCategory !== supportCategory) return false;
      if (q) {
        const haystack = [
          rec.jurisdictionName,
          rec.jurisdictionCode,
          rec.schemeName,
          rec.issuingAuthority,
          rec.plainLanguageSummary,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
}

const formatRuleOrFallback = (evaluated, fieldKey) => {
  const rule = evaluated.evaluatedRules?.[fieldKey];
  const visible = rule ? rule.visible : evaluated.rulesVisible;
  if (!visible) return 'Unavailable / Awaiting verification';
  const val = rule?.summary ?? evaluated[fieldKey];
  if (val === null || val === undefined || String(val).trim() === '') {
    return 'Not stated on checked official source';
  }
  return String(val);
};

/**
 * Builds a side-by-side comparison matrix for up to 4 selected schemes or jurisdictions.
 * Accepts either `record.id` or `record.jurisdictionCode`.
 */
export function compareCaregiverBenefits(
  codesOrIds = [],
  now = new Date(),
  records = CAREGIVER_BENEFITS_RECORDS,
  options = {}
) {
  const uniqueTokens = [...new Set((Array.isArray(codesOrIds) ? codesOrIds : []).filter(Boolean))].slice(
    0,
    MAX_COMPARE_JURISDICTIONS
  );

  return uniqueTokens
    .map((token) => {
      const match =
        records.find((r) => r.id === token) ||
        records.find((r) => r.jurisdictionCode === token);
      if (!match) return null;
      const evaluated = evaluateBenefitRecord(match, now, options);
      return {
        id: evaluated.id,
        compareKey: evaluated.id,
        jurisdictionCode: evaluated.jurisdictionCode,
        jurisdictionName: evaluated.jurisdictionName,
        schemeName: evaluated.schemeName,
        displayStatus: evaluated.displayStatus,
        statusLabel: evaluated.statusLabel,
        isStale: evaluated.isStale,
        issuingAuthority: evaluated.issuingAuthority,
        officialSourceUrl: evaluated.officialSourceUrl,
        publicationDate: evaluated.publicationDate || evaluated.publicationBasis || 'Not printed',
        effectiveDate: evaluated.effectiveDate || 'Not stated',
        lastVerifiedDate: evaluated.lastVerifiedDate || 'Not verified',
        targetGroup: formatRuleOrFallback(evaluated, 'targetGroup'),
        assessmentRequirement: formatRuleOrFallback(evaluated, 'assessmentRequirement'),
        incomeRules: formatRuleOrFallback(evaluated, 'incomeRules'),
        benefitForm: formatRuleOrFallback(evaluated, 'benefitForm'),
        applicationAuthority: formatRuleOrFallback(evaluated, 'applicationAuthority'),
        renewalRoute: formatRuleOrFallback(evaluated, 'renewalRoute'),
        appealRoute: formatRuleOrFallback(evaluated, 'appealRoute'),
      };
    })
    .filter(Boolean);
}

/**
 * Non-binding preparedness check based purely on coarse inputs.
 * Never infers medical diagnoses or guarantees eligibility.
 */
export function evaluateCaregiverPreparedness(
  input = {},
  now = new Date(),
  records = CAREGIVER_BENEFITS_RECORDS,
  options = {}
) {
  if (hasForbiddenPersonalData(input)) {
    return {
      ok: false,
      error: 'Personal identifiers (Aadhaar, PAN, phone, email, OTP, or bank account numbers) are not allowed.',
    };
  }

  const {
    jurisdictionCode = 'DL',
    hasBenchmarkDisability = 'unsure',
    hasHighSupportAssessment = 'unsure',
    incomeBand = 'unsure',
    residencySatisfied = 'yes',
  } = input;

  const matchingRecords = records.filter((r) => r.jurisdictionCode === jurisdictionCode);
  if (matchingRecords.length === 0) {
    return {
      ok: true,
      outcome: 'unverified_jurisdiction',
      headline: 'Jurisdiction not found in directory',
      steps: ['Confirm your State/UT name and check the official DEPwD / Swavlamban UDID portal.'],
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  const evaluatedList = matchingRecords.map((r) => evaluateBenefitRecord(r, now, options));
  const activeRecords = evaluatedList.filter((r) => r.displayStatus === DIRECTORY_STATUSES.ACTIVE);
  const rec = activeRecords[0] || evaluatedList[0];

  if (rec.displayStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION) {
    const isKarnatakaNotice = rec.jurisdictionCode === 'KA' && !rec.isStale;
    return {
      ok: true,
      outcome: 'unverified_jurisdiction',
      jurisdictionCode: rec.jurisdictionCode,
      displayStatus: rec.displayStatus,
      headline: rec.isStale
        ? `${rec.jurisdictionName}: Source verification is stale and must be rechecked`
        : isKarnatakaNotice
          ? `${rec.jurisdictionName}: Carer’s Allowance announced — exact official GO rules awaiting direct verification`
          : `${rec.jurisdictionName}: State caregiver/high-support order not found or awaiting verification`,
      steps: [
        isKarnatakaNotice
          ? 'Verify current income limits, eligible disability certificates, and Seva Sindhu / DDWO forms directly on dwdsc.karnataka.gov.in.'
          : 'Do not assume an allowance exists or does not exist for this State/UT.',
        'Contact your District Social Welfare Officer / DDWO for State RPwD Section 38 Assessment Board notifications.',
        'Check whether National Trust schemes (Niramaya, Samarth, Sahyogi) apply if the disability falls under Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities.',
      ],
      officialSourceUrl: rec.officialSourceUrl,
      lastVerifiedDate: rec.lastVerifiedDate,
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (rec.displayStatus === DIRECTORY_STATUSES.UNAVAILABLE) {
    return {
      ok: true,
      outcome: 'no_dedicated_state_allowance',
      jurisdictionCode: rec.jurisdictionCode,
      displayStatus: rec.displayStatus,
      headline: `${rec.jurisdictionName}: No dedicated caregiver cash allowance verified in checked sources`,
      steps: [
        `Ask the ${rec.applicationAuthority || 'District Social Welfare Officer'} about the state monthly disability pension and RPwD Section 38 High Support Assessment Board.`,
        'If the person is a school-going child with severe disability, ask the school / block education office about Samagra Shiksha CWSN escort allowance.',
      ],
      officialSourceUrl: rec.officialSourceUrl,
      lastVerifiedDate: rec.lastVerifiedDate,
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (rec.displayStatus === DIRECTORY_STATUSES.EXPIRED || rec.displayStatus === DIRECTORY_STATUSES.PAUSED) {
    return {
      ok: true,
      outcome: 'scheme_not_accepting_new',
      jurisdictionCode: rec.jurisdictionCode,
      displayStatus: rec.displayStatus,
      headline: `${rec.jurisdictionName}: Scheme is currently marked ${rec.statusLabel}`,
      steps: ['Confirm with the issuing authority whether a fresh Government Order or renewal window has been issued.'],
      officialSourceUrl: rec.officialSourceUrl,
      lastVerifiedDate: rec.lastVerifiedDate,
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  const steps = [];
  let outcome = 'may_explore';

  if (hasBenchmarkDisability === 'no') {
    outcome = 'needs_assessment';
    steps.push('A benchmark disability certificate (40% or higher, or qualifying bedridden clinical certificate in Kerala Aswasakiranam) is generally required first.');
  }
  if (hasHighSupportAssessment !== 'yes') {
    outcome = 'needs_assessment';
    steps.push(`Obtain the required clinical / High Support assessment: ${rec.assessmentRequirement}`);
  }
  if (residencySatisfied === 'no') {
    outcome = 'income_or_residency_check';
    steps.push(`Check residency rules carefully: ${rec.targetGroup}`);
  }
  if (rec.jurisdictionCode === 'DL' && incomeBand !== 'bpl' && incomeBand !== 'under_1l' && incomeBand !== 'unsure') {
    outcome = 'income_or_residency_check';
    steps.push('Delhi rules require annual family income not exceeding ₹1,00,000.');
  }
  if (rec.jurisdictionCode === 'KL' && incomeBand !== 'bpl' && incomeBand !== 'unsure') {
    outcome = 'income_or_residency_check';
    steps.push('Kerala Aswasakiranam requires Below Poverty Line (BPL) household status.');
  }
  if (rec.jurisdictionCode === 'GA') {
    if (incomeBand === 'above') {
      outcome = 'income_or_residency_check';
      steps.push('Goa high-support grant targets Economically Weaker Section (EWS) / annual family income under ₹8,00,000.');
    }
    steps.push('Goa requires 15+ years domicile (or birth/marriage eligibility) and a self-declaration confirming no duplicate financial aid for the same purpose.');
  }
  if (rec.jurisdictionCode === 'MN') {
    steps.push('Manipur CMST Care-Giver Allowance excludes PwDs already receiving a similar State or Central Government pension.');
  }
  if (rec.jurisdictionCode === 'TN' && activeRecords.length > 1) {
    steps.push(
      'Tamil Nadu lists two verified allowances: Personal Assistance Allowance (₹1,000/month, capped at 800 high-support beneficiaries statewide) and Severe Disability Maintenance Allowance (₹2,000/month for >75% severe disability).'
    );
  }

  steps.push(`Verify current official order and apply via: ${rec.applicationAuthority}`);
  steps.push(`Note renewal / appeal path: ${rec.appealRoute}`);

  return {
    ok: true,
    outcome,
    jurisdictionCode: rec.jurisdictionCode,
    displayStatus: rec.displayStatus,
    headline: `${rec.jurisdictionName}: ${rec.schemeName}`,
    steps,
    officialSourceUrl: rec.officialSourceUrl,
    lastVerifiedDate: rec.lastVerifiedDate,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Builds a shareable URL containing ONLY allowlisted non-PII filter keys.
 * Private application notes and personal data are strictly excluded.
 */
export function buildShareableDirectoryPath(basePath = '/caregiver-benefits', filters = {}) {
  const params = new URLSearchParams();
  for (const key of SHAREABLE_FILTER_KEYS) {
    const raw = filters[key];
    if (raw === undefined || raw === null) continue;
    const str = Array.isArray(raw) ? raw.join(',') : String(raw).trim();
    if (!str || str === 'all') continue;
    if (hasForbiddenPersonalData(str)) continue;
    params.set(key, str.slice(0, 160));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Strips private notes, free-text queries, and PII from analytics payloads using strict allowlists.
 */
export function buildSafeAnalyticsEvent(action, payload = {}) {
  const safeAction =
    typeof action === 'string' && /^[a-z0-9_]{1,48}$/i.test(action.trim())
      ? action.trim().toLowerCase()
      : 'view';

  const rawCode = typeof payload.jurisdictionCode === 'string' ? payload.jurisdictionCode.trim().toUpperCase() : '';
  const jurisdictionCode = /^(?:[A-Z]{2}|IN-CENTRAL)$/.test(rawCode) ? rawCode : null;

  const status = ALLOWED_STATUS_VALUES.has(payload.status) ? payload.status : null;
  const jurisdictionType = ALLOWED_TYPE_VALUES.has(payload.jurisdictionType)
    ? payload.jurisdictionType
    : null;
  const supportCategory = ALLOWED_CATEGORY_IDS.has(payload.supportCategory)
    ? payload.supportCategory
    : null;

  return {
    action: safeAction,
    jurisdictionCode,
    jurisdictionType,
    status,
    supportCategory,
    timestamp: new Date().toISOString(),
  };
}

// ------------------------------------------------------------------ Local Private Notes Storage

const getStorage = (override) => {
  if (override !== undefined) return override;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function readPrivateNotes(storageOverride, { throwOnCorrupt = false } = {}) {
  const storage = getStorage(storageOverride);
  if (!storage) return {};
  try {
    const raw = storage.getItem(CAREGIVER_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      if (throwOnCorrupt) throw new Error('Saved private caregiver notes format is invalid.');
      return {};
    }
    const safe = {};
    for (const [code, entry] of Object.entries(parsed)) {
      if (!/^[A-Z]{2}$|^IN-[A-Z]+$/.test(code)) continue;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      safe[code] = {
        jurisdictionCode: code,
        noteText: sanitizePlainText(typeof entry.noteText === 'string' ? entry.noteText : '', {
          max: 1000,
          multiline: true,
        }),
        applicationStatus: ALLOWED_NOTE_STATUSES.has(entry.applicationStatus)
          ? entry.applicationStatus
          : 'not_started',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 32) : '',
      };
    }
    return safe;
  } catch (err) {
    if (throwOnCorrupt) {
      throw new Error('Saved private caregiver notes could not be read.', { cause: err });
    }
    return {};
  }
}

export function savePrivateNote(jurisdictionCode, notePayload = {}, storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) {
    throw new Error('Browser storage is unavailable on this device.');
  }
  if (typeof jurisdictionCode !== 'string' || !/^[A-Z]{2}$|^IN-[A-Z]+$/.test(jurisdictionCode)) {
    throw new Error('Choose a valid State or Union Territory before saving a private note.');
  }
  const noteText = sanitizePlainText(
    typeof notePayload.noteText === 'string' ? notePayload.noteText : '',
    { max: 1000, multiline: true }
  );
  if (hasForbiddenPersonalData(noteText)) {
    throw new Error('Rejected: do not store Aadhaar, PAN, phone numbers, emails, OTPs, or bank account numbers in notes.');
  }
  const applicationStatus = ALLOWED_NOTE_STATUSES.has(notePayload.applicationStatus)
    ? notePayload.applicationStatus
    : 'not_started';

  const current = readPrivateNotes(storage);
  current[jurisdictionCode] = {
    jurisdictionCode,
    noteText,
    applicationStatus,
    updatedAt: new Date().toISOString(),
  };

  const guard = inspectStorageWrite(CAREGIVER_NOTES_STORAGE_KEY, current, 'localStorage');
  if (!guard.allowed) {
    throw new Error(`Rejected by storage privacy guard: ${guard.violationType}`);
  }

  storage.setItem(CAREGIVER_NOTES_STORAGE_KEY, JSON.stringify(current));
  return current[jurisdictionCode];
}

export function exportPrivateNotes(storageOverride) {
  const notes = readPrivateNotes(storageOverride);
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    privateLocalExport: true,
    doNotSharePublicly: true,
    noteCount: Object.keys(notes).length,
    notes: Object.values(notes),
  };
}

export function deletePrivateNote(jurisdictionCode, storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) {
    throw new Error('Browser storage is unavailable on this device.');
  }
  const current = readPrivateNotes(storage);
  delete current[jurisdictionCode];
  if (Object.keys(current).length === 0) {
    storage.removeItem(CAREGIVER_NOTES_STORAGE_KEY);
  } else {
    storage.setItem(CAREGIVER_NOTES_STORAGE_KEY, JSON.stringify(current));
  }
}

export function deleteAllPrivateNotes(storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) {
    throw new Error('Browser storage is unavailable on this device.');
  }
  storage.removeItem(CAREGIVER_NOTES_STORAGE_KEY);
}

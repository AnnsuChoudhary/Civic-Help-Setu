/**
 * Domain service for the Inclusive Education Resource Centre & Special Educator
 * Facility Locator (#3699).
 *
 * Pure, deterministic helpers for:
 * - Jurisdiction & service-category filtering
 * - Eligibility & referral rule evaluation (never inventing amounts/outcomes)
 * - Source freshness & stale-source classification (>180 days or undated)
 * - Coverage-gap calculation across States/UTs & Districts
 * - Child-record & PII privacy boundaries
 * - Shareable URL building (strict allowlist; private notes & PII excluded)
 * - Report-correction payload validation
 */

import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  ACCESSIBILITY_FEATURES,
  AGE_GRADE_BANDS,
  INCLUSIVE_EDUCATION_FACILITIES,
  INCLUSIVE_EDUCATION_SCHEME_RULES,
  LOCATOR_STATUSES,
  LOCATOR_STATUS_LIST,
  SERVICE_CATEGORY_META,
  STALE_SOURCE_MAX_AGE_DAYS,
} from '../data/inclusiveEducationLocatorData.js';

export const MAX_QUERY_LENGTH = 100;
export const MAX_NOTE_LENGTH = 1000;
export const MAX_CORRECTION_LENGTH = 1200;

export const ALLOWED_CORRECTION_TYPES = Object.freeze([
  'status_update',
  'accessibility_update',
  'source_update',
  'coverage_gap',
  'referral_update',
]);

const OFFICIAL_DOMAIN_SUFFIXES = ['.gov.in', '.nic.in', '.edu.in', '.org.in'];

const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const CREDENTIAL_RE = /\b(?:otp|password|passcode|biometric|fingerprint|iris)\b/i;
const CHILD_RECORD_RE = /\b(?:child(?:'s)?\s*name|student(?:'s)?\s*name|minor(?:'s)?\s*name|pupil\s*name|father(?:'s)?\s*name|mother(?:'s)?\s*name|guardian(?:'s)?\s*name|admission\s*(?:no|number|id)|roll\s*(?:no|number)|udise\s*(?:student|id|code)|apaar\s*(?:id|number)|pen\s*(?:no|number|id)|udid\s*(?:no|number|id)|iq\s*score|clinical\s*(?:diagnosis|report)|medical\s*diagnosis|disability\s*(?:percentage|%)|date\s*of\s*birth|dob\s*[:=])\b/i;

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

export function cleanSafeText(value, maxLength = MAX_QUERY_LENGTH) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKC')
    .replace(/<[^>]*>/g, ' ')
    .replace(CONTROL_CHARS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Checks whether text or structured payload contains personal PII or child records
 * (student IDs, names labelled as child/student, Aadhaar, PAN, phone, email, diagnoses).
 */
export function hasForbiddenChildOrPiiData(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  return (
    AADHAAR_RE.test(text) ||
    PAN_RE.test(text) ||
    PHONE_RE.test(text) ||
    EMAIL_RE.test(text) ||
    CREDENTIAL_RE.test(text) ||
    CHILD_RECORD_RE.test(text)
  );
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isOfficialHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

/**
 * Evaluates source freshness and effective lifecycle status.
 * - Any verification date older than STALE_SOURCE_MAX_AGE_DAYS (180 days) forces
 *   effectiveStatus = 'expired' and isStale = true.
 * - An 'active' record with no valid verification date is downgraded to
 *   'awaiting_verification' so unverified claims are never shown as verified.
 */
export function evaluateSourceFreshness(verificationDate, declaredStatus, nowMs = Date.now()) {
  const normalizedStatus = LOCATOR_STATUS_LIST.includes(declaredStatus)
    ? declaredStatus
    : LOCATOR_STATUSES.AWAITING_VERIFICATION;

  if (!isValidIsoDate(verificationDate)) {
    const effectiveStatus =
      normalizedStatus === LOCATOR_STATUSES.ACTIVE
        ? LOCATOR_STATUSES.AWAITING_VERIFICATION
        : normalizedStatus;
    return {
      isStale: true,
      ageDays: null,
      effectiveStatus,
      reason: 'missing_verification_date',
    };
  }

  const verifiedMs = new Date(`${verificationDate}T00:00:00.000Z`).getTime();
  const ageDays = Math.floor((nowMs - verifiedMs) / (1000 * 60 * 60 * 24));
  const isStale = ageDays > STALE_SOURCE_MAX_AGE_DAYS || normalizedStatus === LOCATOR_STATUSES.EXPIRED;

  let effectiveStatus = normalizedStatus;
  if (isStale && normalizedStatus === LOCATOR_STATUSES.ACTIVE) {
    effectiveStatus = LOCATOR_STATUSES.EXPIRED;
  }

  return {
    isStale,
    ageDays,
    effectiveStatus,
    reason: isStale ? 'stale_over_180_days' : 'verified_within_window',
  };
}

export function enrichFacilityWithFreshness(facility, nowMs = Date.now()) {
  const freshness = evaluateSourceFreshness(facility.verificationDate, facility.status, nowMs);
  return {
    ...facility,
    freshness,
    effectiveStatus: freshness.effectiveStatus,
  };
}

export function enrichRuleWithFreshness(rule, nowMs = Date.now()) {
  const freshness = evaluateSourceFreshness(rule.lastVerifiedDate, rule.status, nowMs);
  return {
    ...rule,
    freshness,
    effectiveStatus: freshness.effectiveStatus,
  };
}

export function listFacilityStates(facilities = INCLUSIVE_EDUCATION_FACILITIES) {
  return [...new Set(facilities.map((item) => item.jurisdiction?.state).filter(Boolean))].sort();
}

export function listFacilityDistricts(state = '', facilities = INCLUSIVE_EDUCATION_FACILITIES) {
  const normalizedState = cleanSafeText(state, 80).toLowerCase();
  const matching = normalizedState
    ? facilities.filter((item) => (item.jurisdiction?.state || '').toLowerCase() === normalizedState)
    : facilities;
  return [...new Set(matching.map((item) => item.jurisdiction?.district).filter(Boolean))].sort();
}

/**
 * Filters district facility records by jurisdiction, category, age/grade band,
 * lifecycle status, accessibility requirements, and safe text query.
 */
export function filterFacilities(
  filters = {},
  facilities = INCLUSIVE_EDUCATION_FACILITIES,
  nowMs = Date.now()
) {
  const state = cleanSafeText(filters.state || '', 80).toLowerCase();
  const district = cleanSafeText(filters.district || '', 80).toLowerCase();
  const category = cleanSafeText(filters.category || '', 60);
  const status = cleanSafeText(filters.status || '', 40);
  const ageBand = cleanSafeText(filters.ageBand || '', 40);
  const requireWheelchair = Boolean(filters.requireWheelchair);
  const query = cleanSafeText(filters.query || '', MAX_QUERY_LENGTH).toLowerCase();

  return facilities
    .map((item) => enrichFacilityWithFreshness(item, nowMs))
    .filter((item) => {
      if (state && state !== 'all' && (item.jurisdiction?.state || '').toLowerCase() !== state) {
        return false;
      }
      if (district && district !== 'all' && (item.jurisdiction?.district || '').toLowerCase() !== district) {
        return false;
      }
      if (category && category !== 'all' && !(item.serviceCategories || []).includes(category)) {
        return false;
      }
      if (status && status !== 'all' && item.effectiveStatus !== status) {
        return false;
      }
      if (ageBand && ageBand !== 'all' && !(item.ageGradeCoverage || []).includes(ageBand)) {
        return false;
      }
      if (requireWheelchair && item.accessibility?.wheelchairRamp !== 'available') {
        return false;
      }
      if (query) {
        const haystack = [
          item.name,
          item.jurisdiction?.state,
          item.jurisdiction?.district,
          item.jurisdiction?.blockOrZone,
          item.operatingAuthority,
          item.referralRoute,
          item.plainLanguageNote,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
}

/**
 * Evaluates applicable national & state inclusive education scheme rules.
 * Rules whose source verification has expired (>180 days) or is awaiting verification
 * keep their transparent warning and never hide provenance.
 */
export function evaluateEligibilityAndReferral(
  { state = '', serviceCategory = 'all', ageBand = 'all' } = {},
  rules = INCLUSIVE_EDUCATION_SCHEME_RULES,
  nowMs = Date.now()
) {
  const normalizedState = cleanSafeText(state, 80).toLowerCase();

  const matched = rules
    .map((rule) => enrichRuleWithFreshness(rule, nowMs))
    .filter((rule) => {
      const isNational = rule.jurisdiction?.level === 'national';
      const matchesState =
        !normalizedState ||
        normalizedState === 'all' ||
        isNational ||
        (rule.jurisdiction?.state || '').toLowerCase() === normalizedState;

      if (!matchesState) return false;
      if (serviceCategory && serviceCategory !== 'all' && !(rule.coveredServices || []).includes(serviceCategory)) {
        return false;
      }
      if (ageBand && ageBand !== 'all' && !(rule.ageGradeCoverage || []).includes(ageBand)) {
        return false;
      }
      return true;
    });

  return {
    rules: matched,
    activeRulesCount: matched.filter((r) => r.effectiveStatus === LOCATOR_STATUSES.ACTIVE).length,
    staleOrPendingCount: matched.filter((r) => r.effectiveStatus !== LOCATOR_STATUSES.ACTIVE).length,
    nonGuaranteeNotice:
      'Scheme eligibility and educator allocation are determined solely by the competent school/education authority or notified Medical Board. Civic Help Setu never guarantees admission, stipends, or assessment outcomes.',
  };
}

/**
 * Computes transparent coverage gaps across India's 28 States and 8 UTs.
 */
export function getJurisdictionCoverageSummary(
  facilities = INCLUSIVE_EDUCATION_FACILITIES,
  nowMs = Date.now()
) {
  const enriched = facilities.map((f) => enrichFacilityWithFreshness(f, nowMs));
  const coveredStates = new Set(
    enriched
      .filter((f) => f.effectiveStatus === LOCATOR_STATUSES.ACTIVE)
      .map((f) => f.jurisdiction?.state)
      .filter(Boolean)
  );
  const partialOrGapStates = new Set(
    enriched
      .filter((f) => f.effectiveStatus !== LOCATOR_STATUSES.ACTIVE)
      .map((f) => f.jurisdiction?.state)
      .filter(Boolean)
  );
  const uncoveredStates = INDIAN_STATES_AND_UTS.filter(
    (st) => !coveredStates.has(st) && !partialOrGapStates.has(st)
  );

  return {
    totalStatesAndUts: INDIAN_STATES_AND_UTS.length,
    activeVerifiedCount: enriched.filter((f) => f.effectiveStatus === LOCATOR_STATUSES.ACTIVE).length,
    staleOrExpiredCount: enriched.filter((f) => f.effectiveStatus === LOCATOR_STATUSES.EXPIRED).length,
    pausedCount: enriched.filter((f) => f.effectiveStatus === LOCATOR_STATUSES.PAUSED).length,
    awaitingVerificationCount: enriched.filter(
      (f) => f.effectiveStatus === LOCATOR_STATUSES.AWAITING_VERIFICATION
    ).length,
    unavailableGapCount: enriched.filter((f) => f.effectiveStatus === LOCATOR_STATUSES.UNAVAILABLE).length,
    coveredStates: [...coveredStates].sort(),
    uncoveredStates,
  };
}

/**
 * Builds a privacy-safe shareable URL containing only allowlisted filter keys.
 * Never includes private notes, checklists, child names, or PII-like queries.
 */
export function buildShareableLocatorUrl(
  filters = {},
  basePath = '/inclusive-education-locator'
) {
  const params = new URLSearchParams();
  const omitted = [];

  if (filters.state && filters.state !== 'all') {
    params.set('state', cleanSafeText(filters.state, 80));
  }
  if (filters.district && filters.district !== 'all') {
    params.set('district', cleanSafeText(filters.district, 80));
  }
  if (filters.category && filters.category !== 'all' && SERVICE_CATEGORY_META.some((c) => c.id === filters.category)) {
    params.set('category', filters.category);
  }
  if (filters.status && filters.status !== 'all' && LOCATOR_STATUS_LIST.includes(filters.status)) {
    params.set('status', filters.status);
  }
  if (filters.ageBand && filters.ageBand !== 'all' && AGE_GRADE_BANDS.some((a) => a.id === filters.ageBand)) {
    params.set('ageBand', filters.ageBand);
  }
  if (filters.query) {
    if (hasForbiddenChildOrPiiData(filters.query)) {
      omitted.push('search query (blocked because it resembled personal or child details)');
    } else {
      params.set('q', cleanSafeText(filters.query, MAX_QUERY_LENGTH));
    }
  }
  if (filters.privateNotes || filters.notes) {
    omitted.push('private preparation notes (always device-only)');
  }

  const queryString = params.toString();
  return {
    path: queryString ? `${basePath}?${queryString}` : basePath,
    omitted,
  };
}

/**
 * Parses untrusted URL search parameters into validated locator filters.
 */
export function parseLocatorSearchParams(searchParams) {
  const rawState = cleanSafeText(searchParams?.get?.('state') || '', 80);
  const state = INDIAN_STATES_AND_UTS.includes(rawState) ? rawState : 'all';

  const rawDistrict = cleanSafeText(searchParams?.get?.('district') || '', 80);
  const district = rawDistrict || 'all';

  const rawCategory = cleanSafeText(searchParams?.get?.('category') || '', 60);
  const category = SERVICE_CATEGORY_META.some((c) => c.id === rawCategory) ? rawCategory : 'all';

  const rawStatus = cleanSafeText(searchParams?.get?.('status') || '', 40);
  const status = LOCATOR_STATUS_LIST.includes(rawStatus) ? rawStatus : 'all';

  const rawAge = cleanSafeText(searchParams?.get?.('ageBand') || '', 40);
  const ageBand = AGE_GRADE_BANDS.some((a) => a.id === rawAge) ? rawAge : 'all';

  const rawQuery = cleanSafeText(searchParams?.get?.('q') || '', MAX_QUERY_LENGTH);
  const query = hasForbiddenChildOrPiiData(rawQuery) ? '' : rawQuery;

  return {
    state,
    district,
    category,
    status,
    ageBand,
    query,
    requireWheelchair: searchParams?.get?.('wheelchair') === '1',
  };
}

/**
 * Validates a citizen/educator report-correction or coverage-gap submission.
 * Never allows unexpected fields, non-official source URLs (when supplied),
 * or any child/personal PII.
 */
export function validateCorrectionSubmission(body, today = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Correction payload must be a JSON object.'];
  }
  if (body.website_trap) {
    errors.push('Automated submission detected.');
  }

  const allowedFields = new Set([
    'facilityId',
    'state',
    'district',
    'correctionType',
    'proposedChange',
    'officialSourceUrl',
    'sourceDate',
    'sourceUnavailableConfirmed',
    'website_trap',
  ]);
  if (Object.keys(body).some((key) => !allowedFields.has(key))) {
    errors.push('Unexpected submission fields are not accepted.');
  }

  const state = cleanSafeText(body.state || '', 80);
  if (!INDIAN_STATES_AND_UTS.includes(state)) {
    errors.push('Select a valid State or Union Territory.');
  }

  const district = cleanSafeText(body.district || '', 80);
  if (district.length < 2) {
    errors.push('Enter a valid district name (at least 2 characters).');
  }

  if (!ALLOWED_CORRECTION_TYPES.includes(body.correctionType)) {
    errors.push('Select a valid correction type.');
  }

  const proposedChange = cleanSafeText(body.proposedChange || '', MAX_CORRECTION_LENGTH);
  if (proposedChange.length < 10) {
    errors.push('Correction description must be between 10 and 1200 characters.');
  }

  const isCoverageGap = body.correctionType === 'coverage_gap';
  const hasUrl = typeof body.officialSourceUrl === 'string' && body.officialSourceUrl.trim().length > 0;
  if (!hasUrl && !(isCoverageGap && body.sourceUnavailableConfirmed === true)) {
    errors.push('Provide an official HTTPS (.gov.in / .nic.in / .edu.in / .org.in) source URL, or confirm a coverage gap without an official URL.');
  } else if (hasUrl && !isOfficialHttpsUrl(body.officialSourceUrl)) {
    errors.push('Official source URL must use HTTPS and belong to a recognised public domain (.gov.in, .nic.in, .edu.in, or .org.in).');
  }

  if (hasUrl && (!isValidIsoDate(body.sourceDate) || body.sourceDate > today)) {
    errors.push('Provide a valid non-future source publication date (YYYY-MM-DD).');
  }

  const combinedText = [
    district,
    proposedChange,
    typeof body.officialSourceUrl === 'string' ? body.officialSourceUrl : '',
    typeof body.facilityId === 'string' ? body.facilityId : '',
  ].join('\n');

  if (hasForbiddenChildOrPiiData(combinedText)) {
    errors.push('Rejected: Do not include child names, student IDs, clinical diagnoses, Aadhaar, PAN, phone numbers, emails, or OTPs.');
  }

  return errors;
}

export {
  ACCESSIBILITY_FEATURES,
  AGE_GRADE_BANDS,
  INCLUSIVE_EDUCATION_FACILITIES,
  INCLUSIVE_EDUCATION_SCHEME_RULES,
  LOCATOR_STATUSES,
  SERVICE_CATEGORY_META,
};

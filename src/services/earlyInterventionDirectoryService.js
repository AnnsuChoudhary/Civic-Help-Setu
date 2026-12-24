/**
 * Domain service for the Early Intervention Centre & Disability Support Referral Directory (#3700).
 *
 * Guarantees:
 * - Pure, deterministic logic with injectable `nowMs` for reproducible staleness & expiry checks.
 * - Strictly informational: never performs medical diagnosis, clinical screening, or outcome promises.
 * - Distinguishes `medical_care` facilities from `scheme_navigation` entitlements.
 * - Transparently marks expired, paused, unavailable, stale (>180 days), and awaiting-verification records
 *   rather than inferring missing eligibility, amounts, deadlines, contacts, or appointment rules.
 * - Enforces child-privacy & PII boundaries on URLs, filters, notes, and correction drafts.
 */

import {
  EARLY_INTERVENTION_RECORDS,
  SERVICE_STREAMS,
  SERVICE_CATEGORIES,
  VERIFICATION_STATUSES,
} from '../data/earlyInterventionDirectory.js';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import { getApplicabilityLabel, matchesJurisdiction, normalizeJurisdiction } from './jurisdictionService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeText } from '../utils/searchParams.js';

export const DEFAULT_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;
export const MAX_CHILD_AGE_YEARS = 18;

const DAY_MS = 86400000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Patterns indicating personal child identifiers, official ID numbers, or clinical diagnosis records
// that must never be stored in notes, correction drafts, or shared URLs.
const CHILD_PRIVACY_PATTERNS = Object.freeze([
  {
    code: 'udid_or_id_number',
    label: 'UDID or identity card number',
    regex: /\b(?:udid|swavlamban|disability\s*id|ration\s*card|passport|epic)\s*(?:no\.?|number|id|#)?\s*[:=#-]?\s*[A-Z0-9/-]{6,}/i,
  },
  {
    code: 'dob_or_birth_date',
    label: 'child date of birth',
    regex: /\b(?:dob|date\s+of\s+birth|born\s+on)\s*[:=#-]?\s*\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/i,
  },
  {
    code: 'child_name_pattern',
    label: 'child or parent name',
    regex: /\b(?:child(?:'s)?\s+name|my\s+(?:son|daughter|child)\s+is|patient\s+name)\s*[:=-]?\s*[A-Za-z]{2,}/i,
  },
  {
    code: 'medical_diagnosis_claim',
    label: 'medical diagnosis, clinical score, or prescription details',
    regex: /\b(?:diagnosed\s+with|clinical\s+diagnosis|iq\s+score|cars\s+score|m-chat\s+score|isaa\s+score|dsm-?5|icd-?1[01]|prescription|blood\s+report|mri\s+report)\b/i,
  },
]);

/**
 * Checks whether `value` contains personal identifiers or medical/diagnostic text.
 * Returns `{ blocked: boolean, reasons: string[] }`.
 */
export function checkPrivacyAndDiagnosticBoundary(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return { blocked: false, reasons: [] };

  const reasons = [];
  if (isSensitiveShareText(text)) {
    reasons.push('Personal identifier, phone number, email, Aadhaar/PAN, or application reference');
  }
  for (const rule of CHILD_PRIVACY_PATTERNS) {
    if (rule.regex.test(text)) {
      reasons.push(rule.label);
    }
  }
  return {
    blocked: reasons.length > 0,
    reasons: [...new Set(reasons)],
  };
}

function isOfficialUrl(safeUrl) {
  return Boolean(safeUrl && /^https:\/\/([a-z0-9.-]+\.(?:gov|nic)\.in|thenationaltrust\.in)\//i.test(safeUrl));
}

function parseIsoDateUtcMs(isoDate) {
  if (typeof isoDate !== 'string' || !ISO_DATE_RE.test(isoDate)) return null;
  const parsed = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === isoDate ? parsed : null;
}

/**
 * Evaluates a record's effective verification status, source freshness, and whether operational
 * eligibility/appointment rules may be displayed.
 */
export function evaluateRecordVerificationStatus(record, nowMs = Date.now(), maxSourceAgeDays = DEFAULT_SOURCE_MAX_AGE_DAYS) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: 'unavailable',
      isStale: true,
      sourceAgeDays: null,
      hasValidSourceUrl: false,
      canShowOperationalRules: false,
      statusMessage: 'Record metadata is unavailable.',
    };
  }

  const rawStatus = VERIFICATION_STATUSES.includes(record.status) ? record.status : 'awaiting_verification';
  const safeUrl = safeHttpUrl(record.officialSourceUrl);
  const hasValidSourceUrl = isOfficialUrl(safeUrl);
  const verifiedMs = parseIsoDateUtcMs(record.lastVerifiedDate);
  const expiresMs = parseIsoDateUtcMs(record.expiresAt);
  const sourceAgeDays = verifiedMs !== null ? Math.floor((nowMs - verifiedMs) / DAY_MS) : null;
  const isFutureVerified = sourceAgeDays !== null && sourceAgeDays < 0;
  const isStale = !Number.isFinite(sourceAgeDays) || isFutureVerified || sourceAgeDays > maxSourceAgeDays;

  let effectiveStatus = rawStatus;
  if (expiresMs !== null && nowMs > expiresMs + DAY_MS - 1) {
    effectiveStatus = 'expired';
  } else if (!hasValidSourceUrl) {
    effectiveStatus = 'unavailable';
  } else if (rawStatus === 'active' && (verifiedMs === null || isFutureVerified ||
    !record.issuingAuthority?.trim() || (record.expiresAt && expiresMs === null))) {
    effectiveStatus = 'awaiting_verification';
  }

  let canShowOperationalRules;
  let statusMessage;

  if (effectiveStatus === 'active' && !isStale) {
    canShowOperationalRules = true;
    statusMessage = `Verified from official source on ${record.lastVerifiedDate}.`;
  } else if (effectiveStatus === 'active' && isStale) {
    canShowOperationalRules = false;
    statusMessage = `Last verified ${sourceAgeDays} days ago (exceeds ${maxSourceAgeDays}-day freshness limit). Operational rules are hidden until re-verified against the official source.`;
  } else if (effectiveStatus === 'paused') {
    canShowOperationalRules = false;
    statusMessage = 'Marked paused or conditional by official notice; confirm active status with the issuing authority before visiting.';
  } else if (effectiveStatus === 'expired') {
    canShowOperationalRules = false;
    statusMessage = 'This rule or camp window has expired. Do not rely on outdated dates or criteria; check the official source for current instructions.';
  } else if (effectiveStatus === 'awaiting_verification') {
    canShowOperationalRules = false;
    statusMessage = 'Awaiting official-source verification. Unverified contacts, timings, and eligibility rules are not shown.';
  } else {
    canShowOperationalRules = false;
    statusMessage = 'Official details are currently unavailable. Confirm directly with the listed authority.';
  }

  return {
    effectiveStatus,
    visibleStatus: isStale && effectiveStatus === 'active' ? 'awaiting_verification' : effectiveStatus,
    isStale,
    sourceAgeDays,
    hasValidSourceUrl,
    canShowOperationalRules,
    statusMessage,
  };
}

/**
 * Normalizes a directory record for safe display, stripping/marking unavailable fields transparently.
 */
export function prepareDirectoryEntry(record, nowMs = Date.now(), maxSourceAgeDays = DEFAULT_SOURCE_MAX_AGE_DAYS) {
  const verification = evaluateRecordVerificationStatus(record, nowMs, maxSourceAgeDays);
  const jurisdictionLabel = getApplicabilityLabel(record);
  const safeUrl = safeHttpUrl(record?.officialSourceUrl);

  return {
    ...record,
    officialSourceUrl: verification.hasValidSourceUrl ? safeUrl : null,
    jurisdictionLabel,
    verification,
  };
}

/**
 * Evaluates informational age & jurisdiction match for a single record.
 * Never performs diagnosis, clinical screening, or outcome guarantees.
 */
export function evaluateChildSupportEligibility(
  record,
  { ageYears = '', state = 'All', district = 'All' } = {},
  nowMs = Date.now()
) {
  const verification = evaluateRecordVerificationStatus(record, nowMs);
  const baseResult = {
    recordId: record?.id || '',
    isDiagnosisOrScreening: false,
    stream: record?.stream || SERVICE_STREAMS.MEDICAL_CARE,
    effectiveStatus: verification.effectiveStatus,
  };

  if (!verification.canShowOperationalRules) {
    return {
      ...baseResult,
      status: 'cannot_evaluate',
      reasonCode: verification.isStale && verification.effectiveStatus === 'active'
        ? 'stale_source'
        : verification.effectiveStatus,
      summary: `Cannot evaluate eligibility automatically: ${verification.statusMessage}`,
    };
  }

  if (state && state !== 'All') {
    const placeMatches = matchesJurisdiction(record, { state, district: district || 'All' });
    if (!placeMatches) {
      return {
        ...baseResult,
        status: 'outside_jurisdiction',
        reasonCode: 'jurisdiction_mismatch',
        summary: `This entry applies to ${getApplicabilityLabel(record)}, not ${district && district !== 'All' ? `${district}, ${state}` : state}.`,
      };
    }
  }

  const trimmedAge = ageYears === null || ageYears === undefined ? '' : String(ageYears).trim();
  if (trimmedAge !== '') {
    const numericAge = Number(trimmedAge);
    if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > MAX_CHILD_AGE_YEARS) {
      return {
        ...baseResult,
        status: 'invalid_age_input',
        reasonCode: 'age_out_of_bounds',
        summary: `Enter a child age between 0 and ${MAX_CHILD_AGE_YEARS} years for informational age-range matching.`,
      };
    }
    if (!record.ageRange || typeof record.ageRange.minMonths !== 'number' || typeof record.ageRange.maxMonths !== 'number') {
      return {
        ...baseResult,
        status: 'age_rule_unavailable',
        reasonCode: 'missing_age_rule',
        summary: 'Published age range is unavailable for this entry; confirm directly with the issuing authority.',
      };
    }
    const ageMonths = Math.round(numericAge * 12);
    if (ageMonths < record.ageRange.minMonths || ageMonths > record.ageRange.maxMonths) {
      return {
        ...baseResult,
        status: 'outside_age_range',
        reasonCode: 'age_mismatch',
        summary: `Published age range is "${record.ageRange.label}". Age ${numericAge} years falls outside this published range.`,
      };
    }
  }

  if (!trimmedAge) {
    return { ...baseResult, status: 'age_not_checked', reasonCode: 'no_age',
      summary: 'No age comparison requested. Confirm local intake with the provider.' };
  }
  return {
    ...baseResult,
    status: 'matches_published_scope',
    reasonCode: 'published_scope_match',
    summary: 'Within the published programme age range. Confirm local admission and appointments separately.',
  };
}

/**
 * Filters directory entries by stream, jurisdiction, category, referral route, appointment policy,
 * verification status, optional age (years), and safe search query.
 */
export function filterDirectoryEntries(
  records = EARLY_INTERVENTION_RECORDS,
  filters = {},
  nowMs = Date.now()
) {
  const {
    stream = 'All',
    state = 'All',
    district = 'All',
    category = 'All',
    referralRoute = 'All',
    appointmentPolicy = 'All',
    status = 'All',
    ageYears = '',
    query = '',
  } = filters;

  const cleanQuery = normalizeText(String(query || ''), 100).toLowerCase();
  const hasAgeFilter = ageYears !== '' && ageYears !== null && ageYears !== undefined;
  const numericAge = hasAgeFilter ? Number(ageYears) : null;
  const validAgeMonths =
    hasAgeFilter && Number.isInteger(numericAge) && numericAge >= 0 && numericAge <= MAX_CHILD_AGE_YEARS
      ? Math.round(numericAge * 12)
      : null;

  if (hasAgeFilter && validAgeMonths === null) return [];
  return records
    .map((rec) => {
      const entry = prepareDirectoryEntry(rec, nowMs);
      if (!entry.frameworkId) return entry;
      const parent = records.find(candidate => candidate.id === entry.frameworkId);
      if (!evaluateRecordVerificationStatus(parent, nowMs).canShowOperationalRules) {
        return { ...entry, ageRange: null, frameworkId: null };
      }
      return entry;
    })
    .filter((entry) => {
      if (stream !== 'All' && entry.stream !== stream) return false;

      if (state !== 'All') {
        if (!matchesJurisdiction(entry, { state, district: district || 'All' })) {
          return false;
        }
      }

      if (!entry.verification.canShowOperationalRules &&
          (category !== 'All' || referralRoute !== 'All' || appointmentPolicy !== 'All')) return false;

      if (category !== 'All') {
        if (!Array.isArray(entry.serviceCategories) || !entry.serviceCategories.includes(category)) {
          return false;
        }
      }

      if (referralRoute !== 'All' && entry.referralRoute?.type !== referralRoute) return false;

      if (appointmentPolicy !== 'All' && entry.appointmentRequirement?.policy !== appointmentPolicy) {
        return false;
      }

      if (status !== 'All' && entry.verification.visibleStatus !== status) return false;

      // Keep unknown age rules visible for follow-up, without treating them as matches.
      if (validAgeMonths !== null && entry.verification.canShowOperationalRules && entry.ageRange &&
          (validAgeMonths < entry.ageRange.minMonths || validAgeMonths > entry.ageRange.maxMonths)) return false;

      if (cleanQuery) {
        const haystack = [
          entry.name,
          entry.shortTitle,
          entry.issuingAuthority,
          entry.verification.canShowOperationalRules && entry.plainLanguageExplanation,
          entry.jurisdictionLabel,
          entry.verification.canShowOperationalRules && entry.referralRoute?.summary,
          ...(entry.verification.canShowOperationalRules ? entry.serviceCategories || [] : []),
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
 * Returns sorted states and districts derived from official Indian States/UTs and dataset records.
 */
export function getDirectoryJurisdictionOptions(records = EARLY_INTERVENTION_RECORDS, selectedState = 'All') {
  const states = [...INDIAN_STATES_AND_UTS];
  const districts = new Set();

  if (selectedState && selectedState !== 'All') {
    for (const rec of records) {
      const j = normalizeJurisdiction(rec?.jurisdiction);
      if (j && j.states.some((s) => s.toLowerCase() === selectedState.toLowerCase())) {
        j.districts.forEach((d) => districts.add(d));
      }
    }
  }

  return {
    states,
    districts: [...districts].sort((a, b) => a.localeCompare(b)),
  };
}

/**
 * Builds a shareable URL containing ONLY allowlisted non-sensitive filter parameters.
 * Child age, private notes, and sensitive search text are strictly omitted.
 */
export function buildShareableEarlyInterventionUrl(
  basePath = '/early-intervention-directory',
  filters = {}
) {
  const params = new URLSearchParams();
  const omitted = [];

  if (filters.stream && filters.stream !== 'All' && Object.values(SERVICE_STREAMS).includes(filters.stream)) {
    params.set('stream', filters.stream);
  }
  if (filters.state && filters.state !== 'All' && INDIAN_STATES_AND_UTS.includes(filters.state)) {
    params.set('state', filters.state);
  }
  if (filters.district && filters.district !== 'All' && getDirectoryJurisdictionOptions(EARLY_INTERVENTION_RECORDS, filters.state).districts.includes(filters.district)) {
    params.set('district', normalizeText(filters.district, 60));
  }
  if (SERVICE_CATEGORIES.some(c => c.id === filters.category)) {
    params.set('cat', normalizeText(filters.category, 60));
  }
  if (filters.status && filters.status !== 'All' && VERIFICATION_STATUSES.includes(filters.status)) {
    params.set('status', filters.status);
  }
  if (filters.query) omitted.push('search');
  if (filters.ageYears !== '' && filters.ageYears !== null && filters.ageYears !== undefined) {
    omitted.push('ageYears');
  }
  if (filters.hasPrivateNotes) {
    omitted.push('privateNotes');
  }

  const qs = params.toString();
  return {
    urlPath: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

/**
 * Validates and builds a local source-correction review draft (does not alter live records
 * or submit personal child data).
 */
export function buildCorrectionDraft(record, form = {}) {
  const errors = {};
  if (!record || !record.id) {
    errors.record = 'Choose a facility or scheme entry first.';
  }

  const changeText = sanitizePlainText(form.proposedChange || '', { max: 1000, multiline: true });
  if (changeText.length < 10) {
    errors.proposedChange = 'Describe the factual update in at least 10 characters.';
  } else {
    const privacy = checkPrivacyAndDiagnosticBoundary(changeText);
    if (privacy.blocked) {
      errors.proposedChange = `Remove personal or medical information (${privacy.reasons.join(', ')}) before creating a draft.`;
    }
  }

  const sourceUrl = safeHttpUrl(form.officialSourceUrl || '');
  if (!isOfficialUrl(sourceUrl)) {
    errors.officialSourceUrl = 'Enter a valid HTTPS official government or statutory source URL.';
  }

  const sourceDate = typeof form.sourceDate === 'string' ? form.sourceDate.trim() : '';
  if (parseIsoDateUtcMs(sourceDate) === null || parseIsoDateUtcMs(sourceDate) > Date.now()) {
    errors.sourceDate = 'Enter a valid source publication or verification date (YYYY-MM-DD).';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, draft: null };
  }

  return {
    ok: true,
    errors: {},
    draft: {
      recordId: record.id,
      recordName: record.name,
      proposedChange: changeText,
      officialSourceUrl: sourceUrl,
      sourceDate,
      createdAt: new Date().toISOString(),
      status: 'draft_for_maintainer_review',
    },
  };
}

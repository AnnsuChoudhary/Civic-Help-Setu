import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  AGE_BANDS,
  DIRECTORY_STATUSES,
  RECORD_KINDS,
  SCHEME_CLASSIFICATIONS,
  STALE_SOURCE_MAX_AGE_DAYS,
  SUPPORT_DOMAINS,
  WOMEN_DISABILITY_SUPPORT_RECORDS,
} from '../data/womenDisabilitySupportDirectory.js';
import { getApplicabilityLevel, matchesJurisdiction, validateJurisdiction } from './jurisdictionService.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeSearchQuery, pickAllowed } from '../utils/searchParams.js';

export const NON_GUARANTEE_DISCLAIMER =
  'Informational guidance only. Civic Help Setu does not sanction applications, verify individual eligibility, or guarantee financial amounts, timelines, or outcomes; final decisions rest with the issuing government authority.';

export const PRIVATE_OMITTED_URL_NOTE =
  'Private application notes, exact age checks, and any text resembling personal identifiers are never placed into shareable URLs or analytics.';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const OFFICIAL_DOMAIN_SUFFIXES = Object.freeze(['.gov.in', '.nic.in', '.edu.in', '.ac.in', '.org.in']);
const BLOCKED_SHORTENER_RE = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd)$/i;

const EXTRA_SENSITIVE_PATTERNS = [
  // UDID-like 18-char state+digits card number (e.g. DL0123456789012345)
  /\b[A-Z]{2}\d{14,18}\b/i,
  // Explicit UDID / Aadhaar / bank / IFSC / case labels followed by identifiers
  /\b(?:udid|aadhaar|aadhar|ifsc|account|bank|passbook|ration|epic)\s*[:#=-]?\s*[A-Z0-9-]{5,}/i,
];

export function isOfficialSupportUrl(value) {
  const safe = safeHttpUrl(value);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || BLOCKED_SHORTENER_RE.test(host)) {
      return false;
    }
    return OFFICIAL_DOMAIN_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

export function hasSensitivePersonalData(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (isSensitiveShareText(value)) return true;
  return EXTRA_SENSITIVE_PATTERNS.some((pattern) => pattern.test(value));
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

export function getVerificationAgeDays(lastVerifiedAt, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerifiedAt)) return null;
  const verifiedMs = Date.parse(`${lastVerifiedAt}T00:00:00Z`);
  const refDate =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate}T00:00:00Z`)
        : new Date(referenceDate);
  if (Number.isNaN(refDate.getTime())) return null;
  const refDayMs = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  return Math.floor((refDayMs - verifiedMs) / 86400000);
}

export function isSourceStale(
  lastVerifiedAt,
  referenceDate = new Date(),
  maxAgeDays = STALE_SOURCE_MAX_AGE_DAYS
) {
  const ageDays = getVerificationAgeDays(lastVerifiedAt, referenceDate);
  if (ageDays === null) return true;
  if (ageDays < 0) return false;
  return ageDays > maxAgeDays;
}

export function getEffectiveRecordState(
  record,
  referenceDate = new Date(),
  maxAgeDays = STALE_SOURCE_MAX_AGE_DAYS
) {
  const rawStatus = DIRECTORY_STATUSES.includes(record?.status) ? record.status : 'unavailable';
  const ageDays = getVerificationAgeDays(record?.lastVerifiedAt, referenceDate);
  const isFutureVerification = ageDays !== null && ageDays < 0;
  const isMissingVerification = ageDays === null;
  const isStale = isSourceStale(record?.lastVerifiedAt, referenceDate, maxAgeDays);
  const status =
    rawStatus === 'active' && (isFutureVerification || isMissingVerification)
      ? 'awaiting_verification'
      : rawStatus;
  const isActive = status === 'active';
  const canShowVerifiedDetails = isActive && !isStale && !isFutureVerification && !isMissingVerification;

  const ruleEntries = Object.values(record?.rules || {});
  const hasUnverifiedRules = ruleEntries.some(
    (rule) =>
      !rule ||
      rule.status !== 'active' ||
      isSourceStale(rule.lastVerifiedAt, referenceDate, maxAgeDays)
  );

  let transparencyNotice = '';
  if (status === 'expired') {
    transparencyNotice =
      'Expired: This scheme or subscription window has closed. Do not assume new enrolment is open without a fresh official notification.';
  } else if (status === 'paused') {
    transparencyNotice =
      'Paused: Intake or portal rules are paused or awaiting a fresh cycle notice. Confirm active status on the official portal first.';
  } else if (status === 'unavailable') {
    transparencyNotice =
      'Unavailable: Detailed eligibility, amounts, or local facility rules have not been verified here and are not inferred.';
  } else if (isFutureVerification || isMissingVerification) {
    transparencyNotice =
      'Unverified: Source verification date is missing, invalid, or in the future. Confirm current rules directly on the official portal.';
  } else if (status === 'awaiting_verification') {
    transparencyNotice =
      'Unverified / Awaiting verification: Key amounts, age rules, continuation orders, or local centre details require confirmation against a dated official order.';
  } else if (isStale) {
    transparencyNotice = `Needs re-verification: Last verified ${ageDays ?? 'unknown'} days ago (more than ${maxAgeDays} days). Operational rules are cautioned until rechecked on the official source.`;
  }

  return {
    status,
    isStale,
    isFutureVerification,
    ageDays,
    canShowVerifiedDetails,
    hasUnverifiedRules,
    transparencyNotice,
  };
}

export function validateRecordProvenance(record, referenceDate = null) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return ['Record must be an object.'];
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing record id.');
  if (!record.title || typeof record.title !== 'string') errors.push('Missing record title.');
  if (!SCHEME_CLASSIFICATIONS.includes(record.classification)) {
    errors.push('Invalid classification; must separate disability_specific from general_women_inclusive.');
  }
  if (!SUPPORT_DOMAINS.includes(record.supportDomain)) errors.push('Invalid supportDomain.');
  if (!RECORD_KINDS.includes(record.recordKind)) errors.push('Invalid recordKind.');
  if (!DIRECTORY_STATUSES.includes(record.status)) errors.push('Invalid lifecycle status.');
  if (!record.issuingAuthority || typeof record.issuingAuthority !== 'string') {
    errors.push('Missing issuingAuthority.');
  }
  if (!isOfficialSupportUrl(record.officialSourceUrl)) {
    errors.push('Invalid or non-official HTTPS officialSourceUrl.');
  }
  if (record.applicationPortalUrl && !isOfficialSupportUrl(record.applicationPortalUrl)) {
    errors.push('Invalid or non-official HTTPS applicationPortalUrl.');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) errors.push('Invalid lastVerifiedAt date.');
  if (record.publicationDate !== null && !isValidIsoDate(record.publicationDate)) {
    errors.push('publicationDate must be YYYY-MM-DD or null.');
  }
  if (record.effectiveDate !== null && !isValidIsoDate(record.effectiveDate)) {
    errors.push('effectiveDate must be YYYY-MM-DD or null.');
  }
  if (
    isValidIsoDate(record.publicationDate) &&
    isValidIsoDate(record.lastVerifiedAt) &&
    record.lastVerifiedAt < record.publicationDate
  ) {
    errors.push('lastVerifiedAt cannot be earlier than publicationDate.');
  }
  if (referenceDate) {
    const ageDays = getVerificationAgeDays(record.lastVerifiedAt, referenceDate);
    if (ageDays !== null && ageDays < 0) {
      errors.push('lastVerifiedAt cannot be in the future.');
    }
  }

  const jErrors = validateJurisdiction(record.jurisdiction);
  jErrors.forEach((msg) => errors.push(`Record jurisdiction: ${msg}`));

  const ruleKeys = ['eligibility', 'ageBand', 'benefitAmount', 'applicationChannel'];
  for (const key of ruleKeys) {
    const rule = record.rules?.[key];
    if (!rule || typeof rule !== 'object') {
      errors.push(`Missing rule "${key}".`);
      continue;
    }
    if (!rule.issuingAuthority) errors.push(`Rule "${key}" missing issuingAuthority.`);
    if (!isOfficialSupportUrl(rule.officialSourceUrl)) {
      errors.push(`Rule "${key}" invalid or non-official HTTPS officialSourceUrl.`);
    }
    if (!isValidIsoDate(rule.lastVerifiedAt)) errors.push(`Rule "${key}" invalid lastVerifiedAt.`);
    if (rule.publicationDate !== null && !isValidIsoDate(rule.publicationDate)) {
      errors.push(`Rule "${key}" publicationDate must be YYYY-MM-DD or null.`);
    }
    if (rule.effectiveDate !== null && !isValidIsoDate(rule.effectiveDate)) {
      errors.push(`Rule "${key}" effectiveDate must be YYYY-MM-DD or null.`);
    }
    if (
      isValidIsoDate(rule.publicationDate) &&
      isValidIsoDate(rule.lastVerifiedAt) &&
      rule.lastVerifiedAt < rule.publicationDate
    ) {
      errors.push(`Rule "${key}" lastVerifiedAt cannot be earlier than publicationDate.`);
    }
    if (!DIRECTORY_STATUSES.includes(rule.status)) errors.push(`Rule "${key}" invalid status.`);
    const ruleJErrors = validateJurisdiction(rule.jurisdiction);
    ruleJErrors.forEach((msg) => errors.push(`Rule "${key}" jurisdiction: ${msg}`));
  }

  const safeguard = record.duplicateBenefitSafeguard;
  if (!safeguard || typeof safeguard !== 'object') {
    errors.push('Missing duplicateBenefitSafeguard.');
  } else {
    if (!safeguard.issuingAuthority) errors.push('duplicateBenefitSafeguard missing issuingAuthority.');
    if (!isOfficialSupportUrl(safeguard.officialSourceUrl)) {
      errors.push('duplicateBenefitSafeguard invalid or non-official HTTPS officialSourceUrl.');
    }
    if (!isValidIsoDate(safeguard.lastVerifiedAt)) {
      errors.push('duplicateBenefitSafeguard invalid lastVerifiedAt.');
    }
    if (!Array.isArray(safeguard.cannotCombineWith)) {
      errors.push('duplicateBenefitSafeguard.cannotCombineWith must be an array.');
    }
  }

  return errors;
}

export function validateDirectoryDataset(
  records = WOMEN_DISABILITY_SUPPORT_RECORDS,
  referenceDate = null
) {
  const errors = [];
  const ids = new Set();
  for (const record of records) {
    if (record?.id) {
      if (ids.has(record.id)) errors.push(`Duplicate record id "${record.id}".`);
      ids.add(record.id);
    }
    const recErrors = validateRecordProvenance(record, referenceDate);
    recErrors.forEach((err) => errors.push(`${record?.id || 'unknown'}: ${err}`));
  }
  for (const record of records) {
    const blocked = record?.duplicateBenefitSafeguard?.cannotCombineWith || [];
    for (const targetId of blocked) {
      if (!ids.has(targetId)) {
        errors.push(`${record.id}: dangling cannotCombineWith reference "${targetId}".`);
      }
    }
  }
  return errors;
}

export function hasStateSpecificCoverage(records = WOMEN_DISABILITY_SUPPORT_RECORDS, stateName = 'All') {
  if (!stateName || stateName === 'All') return true;
  return records.some((record) => {
    const level = getApplicabilityLevel(record);
    if (level !== 'state' && level !== 'district' && level !== 'local') return false;
    return matchesJurisdiction(record, { state: stateName, district: 'All' });
  });
}

export function validateAgeInput(rawAge) {
  if (rawAge === '' || rawAge === null || rawAge === undefined) {
    return { valid: true, age: null, error: '' };
  }
  const str = String(rawAge).trim();
  if (!str) return { valid: true, age: null, error: '' };
  if (!/^\d{1,3}$/.test(str)) {
    return { valid: false, age: null, error: 'Enter a whole-number age between 0 and 120 years.' };
  }
  const parsed = Number(str);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 120) {
    return { valid: false, age: null, error: 'Age must be between 0 and 120 years.' };
  }
  return { valid: true, age: parsed, error: '' };
}

export function matchesAgeFilter(record, { age = null, ageBand = 'all' } = {}) {
  if (ageBand && ageBand !== 'all') {
    const bands = Array.isArray(record?.ageBandIds) ? record.ageBandIds : [];
    if (!bands.includes(ageBand)) return false;
  }
  if (age !== null && age !== undefined) {
    const min = record?.ageRange?.min;
    const max = record?.ageRange?.max;
    if (typeof min === 'number' && age < min) return false;
    if (typeof max === 'number' && age > max) return false;
  }
  return true;
}

export function matchesJurisdictionFilter(record, selectedState = 'All', { includeNational = true } = {}) {
  const level = getApplicabilityLevel(record);
  if (level === 'unknown') return false;
  if (!selectedState || selectedState === 'All') return true;
  if (level === 'national') return includeNational;
  return matchesJurisdiction(record, { state: selectedState, district: 'All' });
}

export function getLocalizedField(record, field, language = 'en') {
  const translated =
    language && language !== 'en' ? record?.translations?.[language]?.[field] : undefined;
  if (typeof translated === 'string' && translated.trim()) {
    return { text: translated, isFallback: false };
  }
  const base = record?.[field];
  return {
    text: typeof base === 'string' ? base : '',
    isFallback: Boolean(language && language !== 'en' && typeof base === 'string' && base.length > 0),
  };
}

export function filterSupportRecords(
  records = WOMEN_DISABILITY_SUPPORT_RECORDS,
  filters = {},
  referenceDate = new Date()
) {
  const {
    classification = 'all',
    supportDomain = 'all',
    recordKind = 'all',
    state = 'All',
    includeNational = true,
    ageBand = 'all',
    age = null,
    status = 'all',
    hideStale = false,
    query = '',
  } = filters;

  const cleanQuery = hasSensitivePersonalData(query)
    ? ''
    : normalizeSearchQuery(query).trim().toLowerCase();

  return records.filter((record) => {
    if (classification !== 'all' && record.classification !== classification) return false;
    if (supportDomain !== 'all' && record.supportDomain !== supportDomain) return false;
    if (recordKind !== 'all' && record.recordKind !== recordKind) return false;

    const effective = getEffectiveRecordState(record, referenceDate);
    if (status !== 'all' && effective.status !== status) return false;
    if (hideStale && effective.isStale) return false;

    if (!matchesJurisdictionFilter(record, state, { includeNational })) return false;
    if (!matchesAgeFilter(record, { age, ageBand })) return false;

    if (cleanQuery) {
      const haystack = [
        record.title,
        record.issuingAuthority,
        record.plainLanguageOverview,
        record.supportDomain,
        record.rules?.eligibility?.summary,
        record.rules?.benefitAmount?.summary,
        ...(record.jurisdiction?.states || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQuery)) return false;
    }

    return true;
  });
}

export function evaluateRecordEligibility(record, profile = {}, referenceDate = new Date()) {
  const effective = getEffectiveRecordState(record, referenceDate);
  const { age = null, state = 'All', hasBenchmarkDisability40Plus = 'unspecified' } = profile;

  const reasons = [];
  const caveats = [];

  if (effective.status === 'expired' || effective.status === 'paused') {
    return {
      outcome: 'expired_or_paused',
      label: effective.status === 'expired' ? 'Expired — closed for new applications' : 'Paused — confirm active cycle',
      reasons: [effective.transparencyNotice],
      caveats: [],
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  if (effective.status === 'unavailable' || effective.status === 'awaiting_verification' || effective.isStale) {
    return {
      outcome: 'unavailable_or_unverified',
      label: 'Verification needed — rules incomplete or stale',
      reasons: [effective.transparencyNotice],
      caveats: ['Check the linked official portal before applying.'],
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  if (state && state !== 'All' && !matchesJurisdictionFilter(record, state, { includeNational: true })) {
    const statesList = record.jurisdiction?.states?.join(', ') || 'specific jurisdictions';
    return {
      outcome: 'not_applicable_jurisdiction',
      label: `Outside selected state (${statesList} only)`,
      reasons: [`Applies only to ${statesList}, not ${state}.`],
      caveats: [],
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  const ageCheck = validateAgeInput(age);
  if (!ageCheck.valid) {
    return {
      outcome: 'invalid_input',
      label: 'Invalid age input',
      reasons: [ageCheck.error],
      caveats: [],
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  if (ageCheck.age !== null) {
    const min = record?.ageRange?.min;
    const max = record?.ageRange?.max;
    if ((typeof min === 'number' && ageCheck.age < min) || (typeof max === 'number' && ageCheck.age > max)) {
      return {
        outcome: 'age_out_of_range',
        label: 'Age outside documented range',
        reasons: [`Documented age guidance: ${record.ageRange?.label || 'see official circular'}.`],
        caveats: [],
        disclaimer: NON_GUARANTEE_DISCLAIMER,
      };
    }
    if (typeof min !== 'number' && typeof max !== 'number') {
      caveats.push('Exact age cutoff is not hardcoded; confirm in the active official notification.');
    } else {
      reasons.push(`Age ${ageCheck.age} falls within the documented age range (${record.ageRange?.label}).`);
    }
  }

  if (record.classification === 'disability_specific') {
    if (hasBenchmarkDisability40Plus === 'no') {
      return {
        outcome: 'requires_benchmark_disability',
        label: 'Typically requires 40%+ certified disability',
        reasons: [
          'Most disability-specific financial schemes require a UDID / official disability certificate of 40% or more (80%+ for central IGNDPS).',
        ],
        caveats: ['DDRCs can still guide disability assessment and certification.'],
        disclaimer: NON_GUARANTEE_DISCLAIMER,
      };
    }
    if (hasBenchmarkDisability40Plus === 'yes') {
      reasons.push('Aligned with disability-specific track (40%+ certificate indicated).');
    } else {
      caveats.push('Confirm specific disability percentage requirement (40% vs 80% severe disability) on the official portal.');
    }
  } else {
    reasons.push('General women/girl scheme that includes eligible applicants with disabilities.');
  }

  if (record.duplicateBenefitSafeguard?.plainLanguage) {
    caveats.push(`Duplicate-benefit safeguard: ${record.duplicateBenefitSafeguard.plainLanguage}`);
  }

  return {
    outcome: 'may_be_applicable_verify_officially',
    label: 'May apply — verify officially before applying',
    reasons,
    caveats,
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

export function checkDuplicateBenefitConflicts(
  selectedIds = [],
  records = WOMEN_DISABILITY_SUPPORT_RECORDS
) {
  const uniqueIds = [...new Set(selectedIds)].filter(Boolean);
  const byId = new Map(records.map((r) => [r.id, r]));
  const selected = uniqueIds.map((id) => byId.get(id)).filter(Boolean);

  const conflicts = [];
  const seenPairs = new Set();

  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      const a = selected[i];
      const b = selected[j];
      const aBlocksB = a.duplicateBenefitSafeguard?.cannotCombineWith?.includes(b.id);
      const bBlocksA = b.duplicateBenefitSafeguard?.cannotCombineWith?.includes(a.id);

      if (aBlocksB || bBlocksA) {
        const pairKey = [a.id, b.id].sort().join('::');
        if (!seenPairs.has(pairKey)) {
          seenPairs.add(pairKey);
          const sourceSafeguard = aBlocksB ? a.duplicateBenefitSafeguard : b.duplicateBenefitSafeguard;
          conflicts.push({
            pairIds: [a.id, b.id],
            titles: [a.title, b.title],
            reason:
              sourceSafeguard?.summary || 'These schemes have non-stacking rules.',
            plainLanguage:
              sourceSafeguard?.plainLanguage ||
              'Do not apply for both at the same time without checking official non-duplication rules.',
            issuingAuthority: sourceSafeguard?.issuingAuthority || a.issuingAuthority,
            officialSourceUrl: sourceSafeguard?.officialSourceUrl || b.officialSourceUrl,
          });
        }
      }
    }
  }

  const individualSafeguards = selected.map((rec) => ({
    id: rec.id,
    title: rec.title,
    stackingStatus: rec.duplicateBenefitSafeguard?.stackingStatus || 'awaiting_verification',
    summary: rec.duplicateBenefitSafeguard?.summary || '',
    plainLanguage: rec.duplicateBenefitSafeguard?.plainLanguage || '',
    officialSourceUrl: rec.duplicateBenefitSafeguard?.officialSourceUrl || rec.officialSourceUrl,
  }));

  return {
    selectedCount: selected.length,
    hasConflicts: conflicts.length > 0,
    conflicts,
    individualSafeguards,
    guidance:
      conflicts.length > 0
        ? 'Potential duplicate-benefit overlap detected. Review the non-stacking rules below before submitting multiple forms.'
        : selected.length >= 2
          ? 'No direct mutual-exclusion conflict flagged in this pair, though you should still verify income-limit and residential-care rules on each portal.'
          : 'Select at least two schemes or facilities to check for duplicate-benefit overlaps.',
  };
}

const VALID_AGE_BAND_IDS = AGE_BANDS.map((b) => b.id);

export function parseSupportShareParams(searchParams) {
  const params =
    searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams || '');

  const rawQuery = normalizeSearchQuery(params.get('q'));
  const queryBlocked = hasSensitivePersonalData(rawQuery);

  return {
    classification: pickAllowed(params.get('track'), ['all', ...SCHEME_CLASSIFICATIONS], 'all'),
    supportDomain: pickAllowed(params.get('domain'), ['all', ...SUPPORT_DOMAINS], 'all'),
    recordKind: pickAllowed(params.get('kind'), ['all', ...RECORD_KINDS], 'all'),
    state: pickAllowed(params.get('state'), ['All', ...INDIAN_STATES_AND_UTS], 'All'),
    ageBand: pickAllowed(params.get('ageBand'), VALID_AGE_BAND_IDS, 'all'),
    status: pickAllowed(params.get('status'), ['all', ...DIRECTORY_STATUSES], 'all'),
    query: queryBlocked ? '' : rawQuery,
    queryBlockedForPrivacy: queryBlocked,
  };
}

export function buildSafeSupportShareUrl(basePath = '/women-disability-support', filters = {}) {
  const params = new URLSearchParams();
  const omitted = [];

  if (filters.classification && filters.classification !== 'all' && SCHEME_CLASSIFICATIONS.includes(filters.classification)) {
    params.set('track', filters.classification);
  }
  if (filters.supportDomain && filters.supportDomain !== 'all' && SUPPORT_DOMAINS.includes(filters.supportDomain)) {
    params.set('domain', filters.supportDomain);
  }
  if (filters.recordKind && filters.recordKind !== 'all' && RECORD_KINDS.includes(filters.recordKind)) {
    params.set('kind', filters.recordKind);
  }
  if (filters.state && filters.state !== 'All' && INDIAN_STATES_AND_UTS.includes(filters.state)) {
    params.set('state', filters.state);
  }
  if (filters.ageBand && filters.ageBand !== 'all' && VALID_AGE_BAND_IDS.includes(filters.ageBand)) {
    params.set('ageBand', filters.ageBand);
  }
  if (filters.status && filters.status !== 'all' && DIRECTORY_STATUSES.includes(filters.status)) {
    params.set('status', filters.status);
  }

  if (typeof filters.query === 'string' && filters.query.trim()) {
    if (hasSensitivePersonalData(filters.query)) {
      omitted.push('search text (looks like personal information)');
    } else {
      params.set('q', normalizeSearchQuery(filters.query).trim());
    }
  }

  if (filters.age !== null && filters.age !== undefined && String(filters.age).trim() !== '') {
    omitted.push('exact age input');
  }
  if (filters.hasPrivateNotes) {
    omitted.push('private application notes and checklists');
  }

  const qs = params.toString();
  return {
    path: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

export function buildSafeSupportAnalyticsEvent(action = 'directory_filter', payload = {}) {
  const safeAction =
    typeof action === 'string' && /^[a-z0-9_]{1,48}$/i.test(action.trim())
      ? action.trim().toLowerCase()
      : 'directory_filter';

  return {
    event: safeAction,
    classification: pickAllowed(payload.classification, ['all', ...SCHEME_CLASSIFICATIONS], 'all'),
    supportDomain: pickAllowed(payload.supportDomain, ['all', ...SUPPORT_DOMAINS], 'all'),
    recordKind: pickAllowed(payload.recordKind, ['all', ...RECORD_KINDS], 'all'),
    state: pickAllowed(payload.state, ['All', ...INDIAN_STATES_AND_UTS], 'All'),
    ageBand: pickAllowed(payload.ageBand, VALID_AGE_BAND_IDS, 'all'),
    status: pickAllowed(payload.status, ['all', ...DIRECTORY_STATUSES], 'all'),
  };
}

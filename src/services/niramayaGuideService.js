/**
 * @file niramayaGuideService.js
 * @description Domain rules, provenance validation, staleness checks, jurisdiction filtering,
 * localization fallback, and privacy boundary helpers for the Niramaya Health Insurance Guide (#3702).
 */

import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  NIRAMAYA_ELIGIBLE_CATEGORIES,
  NIRAMAYA_SCHEME_RULES,
  NIRAMAYA_STATUSES,
  NIRAMAYA_SUPPORT_RECORDS,
  NON_GUARANTEE_DISCLAIMER,
  STALE_SOURCE_MAX_AGE_DAYS,
} from '../data/niramayaGuideData.js';
import { matchesJurisdiction, validateJurisdiction } from './jurisdictionService.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeSearchQuery } from '../utils/searchParams.js';

export { NON_GUARANTEE_DISCLAIMER };

export const PRIVATE_OMITTED_URL_NOTE =
  'Private progress notes, checklist state, searches and eligibility answers are never placed into shareable URLs or analytics.';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const EXTRA_SENSITIVE_PATTERNS = [
  /\b[A-Z]{2}\d{14,18}\b/i,
  /\b(?:udid|aadhaar|aadhar|ifsc|account|bank|passbook|policy|beneficiary)\s*[:#=-]?\s*[A-Z0-9-]{5,}/i,
];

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
  if (ageDays < 0) return true;
  return ageDays > maxAgeDays;
}

export function getEffectiveRuleState(
  record,
  referenceDate = new Date(),
  maxAgeDays = STALE_SOURCE_MAX_AGE_DAYS
) {
  const status = NIRAMAYA_STATUSES.includes(record?.status) ? record.status : 'unavailable';
  const ageDays = getVerificationAgeDays(record?.lastVerifiedAt, referenceDate);
  const stale = isSourceStale(record?.lastVerifiedAt, referenceDate, maxAgeDays);
  const isActive = status === 'active';
  const canShowVerifiedDetails = isActive && !stale;

  let transparencyNotice = '';
  if (status === 'expired') {
    transparencyNotice =
      'Expired: This rule or policy-year notice has expired. Confirm the latest circular on thenationaltrust.in.';
  } else if (status === 'paused') {
    transparencyNotice =
      'Paused: Enrolment or this benefit component is temporarily paused pending official notice.';
  } else if (status === 'unavailable') {
    transparencyNotice =
      'Unavailable: Official information could not be confirmed for this item.';
  } else if (status === 'awaiting_verification') {
    transparencyNotice =
      'Awaiting verification: Details are pending confirmation against a dated official circular or state RO list.';
  } else if (stale) {
    transparencyNotice =
      'Needs re-verification: Source check is missing, future-dated or overdue. Confirm current policy-year rules on thenationaltrust.in before acting.';
  }

  return {
    status,
    effectiveLabel: stale && isActive ? 'awaiting_reverification' : status,
    isStale: stale,
    ageDays,
    canShowVerifiedDetails,
    transparencyNotice,
  };
}

export function validateRuleProvenance(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record must be an object'] };
  }
  if (!record.id || typeof record.id !== 'string') {
    errors.push('Missing record id');
  }
  if (!record.issuingAuthority || typeof record.issuingAuthority !== 'string') {
    errors.push('Missing issuingAuthority');
  }
  if (!safeHttpUrl(record.officialSourceUrl) ||
      !/^https:\/\/(thenationaltrust\.in|cdnbbsr\.s3waas\.gov\.in|sjd\.kerala\.gov\.in)\//.test(record.officialSourceUrl)) {
    errors.push('Invalid or non-HTTPS officialSourceUrl');
  }
  if (record.publicationDate !== null && !isValidIsoDate(record.publicationDate)) {
    errors.push('publicationDate must be YYYY-MM-DD or null');
  }
  if (record.effectiveDate !== null && !isValidIsoDate(record.effectiveDate)) {
    errors.push('effectiveDate must be YYYY-MM-DD or null');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be YYYY-MM-DD');
  }
  if (!NIRAMAYA_STATUSES.includes(record.status)) {
    errors.push('Invalid status');
  }
  const jErrors = validateJurisdiction(record.jurisdiction);
  if (jErrors.length > 0) {
    errors.push(`Invalid jurisdiction: ${jErrors.join(', ')}`);
  }
  return { valid: errors.length === 0, errors };
}

export function evaluateNiramayaEligibility({
  disabilityCategory = '',
  hasUdidOrCertificate = 'unknown',
  referenceDate = new Date(),
} = {}) {
  const category = NIRAMAYA_ELIGIBLE_CATEGORIES.find(item => item.id === disabilityCategory);
  const result = {
    eligible: null, annualContribution: null, nextSteps: [], validationError: '',
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };
  if (!category || !['yes', 'no', 'unknown', 'under_seven'].includes(hasUdidOrCertificate)) {
    return {
      ...result, status: disabilityCategory ? 'invalid' : 'incomplete',
      validationError: 'Select a disability category and valid document option.',
    };
  }
  const current = NIRAMAYA_SCHEME_RULES
    .filter(r => ['eligibility', 'enrolment'].includes(r.category))
    .every(r => getEffectiveRuleState(r, referenceDate).canShowVerifiedDetails);
  if (!current || !category.eligible) {
    return {
      ...result, status: 'needs_review', headline: 'Confirm with the National Trust',
      explanation: 'This guide cannot confirm the selected category against current rules.',
    };
  }
  const ready = ['yes', 'under_seven'].includes(hasUdidOrCertificate);
  return {
    ...result,
    status: ready ? 'category_eligible' : 'prerequisite_needed',
    eligible: ready ? true : null,
    headline: ready ? 'Potentially eligible for review' : 'Check your documents first',
    explanation: hasUdidOrCertificate === 'under_seven'
      ? 'Ask the Trust to verify the under-seven exception and both documents.'
      : 'Check the UDID requirement and the exception for children under seven.',
    nextSteps: ['Confirm current contributions and enrolment dates with the Trust before paying.'],
  };
}

export function getLocalizedRuleContent(rule, locale = 'en') {
  const normalizedLocale = typeof locale === 'string' ? locale.toLowerCase().split('-')[0] : 'en';
  const translated = rule?.translations?.[normalizedLocale];
  if (normalizedLocale === 'en') {
    return {
      title: rule?.title || '',
      plainLanguage: rule?.plainLanguage || '',
      isFallback: false,
      fallbackNotice: '',
    };
  }
  if (translated && (translated.title || translated.plainLanguage)) {
    return {
      title: translated.title || rule?.title || '',
      plainLanguage: translated.plainLanguage || rule?.plainLanguage || '',
      isFallback: !translated.title || !translated.plainLanguage,
      fallbackNotice:
        !translated.title || !translated.plainLanguage
          ? 'Partial translation: missing fields fall back to English.'
          : '',
    };
  }
  return {
    title: rule?.title || '',
    plainLanguage: rule?.plainLanguage || '',
    isFallback: true,
    fallbackNotice: `Translation unavailable in "${normalizedLocale}"; showing verified English guidance.`,
  };
}

export function filterNiramayaRules({
  rules = NIRAMAYA_SCHEME_RULES,
  category = 'all',
  status = 'all',
  state = 'all',
  query = '',
  referenceDate = new Date(),
} = {}) {
  const q = normalizeSearchQuery(query).toLowerCase();
  return rules.filter((rule) => {
    if (category !== 'all' && rule.category !== category) return false;
    const effective = getEffectiveRuleState(rule, referenceDate);
    if (status !== 'all' && effective.effectiveLabel !== status) return false;
    if (state !== 'all' && state) {
      if (!matchesJurisdiction(rule, { state })) return false;
    }
    if (q) {
      const haystack = `${rule.title} ${rule.summary} ${rule.plainLanguage} ${rule.issuingAuthority}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterSupportRecords({
  records = NIRAMAYA_SUPPORT_RECORDS,
  state = 'all',
  status = 'all',
  query = '',
  referenceDate = new Date(),
} = {}) {
  const q = normalizeSearchQuery(query).toLowerCase();
  return records.filter((record) => {
    const effective = getEffectiveRuleState(record, referenceDate);
    if (status !== 'all' && effective.effectiveLabel !== status) return false;
    if (state !== 'all' && state) {
      if (!matchesJurisdiction(record, { state })) return false;
    }
    if (q) {
      const haystack =
        `${record.title} ${record.plainLanguage} ${record.contactSummary} ${record.issuingAuthority}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function getAvailableStatesList() {
  return INDIAN_STATES_AND_UTS;
}

export function buildSafeNiramayaShareUrl(basePath = '/niramaya-guide', filters = {}) {
  const omitted = [];
  const allowed = {
    category: NIRAMAYA_SCHEME_RULES.map(rule => rule.category),
    state: INDIAN_STATES_AND_UTS,
    status: [...NIRAMAYA_STATUSES, 'awaiting_reverification'],
  };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters || {})) {
    if (Object.hasOwn(allowed, key) && allowed[key].includes(value)) params.set(key, value);
    else if (value && value !== 'all') omitted.push(key);
  }
  return { path: params.size ? basePath + '?' + params : basePath, omitted };
}

export function buildSafeNiramayaAnalyticsEvent(eventName, payload = {}) {
  const event = eventName === 'niramaya_filter' ? eventName : 'niramaya_guide_interaction';
  const category = payload?.category;
  return NIRAMAYA_SCHEME_RULES.some(rule => rule.category === category)
    ? { event, category } : { event };
}

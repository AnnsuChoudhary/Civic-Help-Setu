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
  'Private progress notes, checklist state, income tier, and any text resembling personal identifiers are never placed into shareable URLs or analytics.';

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
  if (ageDays < 0) return false;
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
      'Expired: This rule or policy-year notice has expired. Confirm the latest circular on thenationaltrust.gov.in.';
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
      'Needs re-verification: Source verification is older than 180 days. Confirm current policy-year rules on thenationaltrust.gov.in before acting.';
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
  if (!safeHttpUrl(record.officialSourceUrl)) {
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
  incomeTier = 'unknown',
} = {}) {
  if (!disabilityCategory) {
    return {
      status: 'incomplete',
      eligible: null,
      validationError: 'Select a disability category to check Niramaya eligibility.',
      headline: 'Select a category above',
      explanation:
        'Niramaya covers four specific disability categories under the National Trust Act, 1999.',
      nextSteps: [],
      annualContribution: null,
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  const category = NIRAMAYA_ELIGIBLE_CATEGORIES.find((item) => item.id === disabilityCategory);
  if (!category) {
    return {
      status: 'invalid',
      eligible: false,
      validationError: 'Selected disability category is not recognized.',
      headline: 'Unrecognized category',
      explanation: 'Choose one of the listed disability categories.',
      nextSteps: [],
      annualContribution: null,
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  if (!category.eligible) {
    return {
      status: 'not_eligible_national_trust',
      eligible: false,
      validationError: '',
      headline: 'Not covered under National Trust Niramaya',
      explanation: category.plainLanguage,
      nextSteps: [
        'Check Ayushman Bharat PM-JAY or your State/UT disability health insurance scheme.',
        'If multiple disabilities including a National Trust condition apply, verify UDID certificate classification.',
      ],
      annualContribution: null,
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  const annualContribution =
    incomeTier === 'bpl'
      ? '₹250 per policy year (BPL — verify active portal fee before paying)'
      : incomeTier === 'apl'
        ? '₹500 per policy year (APL — verify active portal fee before paying)'
        : '₹250/year (BPL) or ₹500/year (APL) — confirm category on portal';

  if (hasUdidOrCertificate === 'no') {
    return {
      status: 'prerequisite_needed',
      eligible: null,
      validationError: '',
      headline: 'Disability category qualifies; UDID / Disability Certificate needed first',
      explanation:
        'The selected category falls under the National Trust Act, 1999, but a valid Disability Certificate and UDID Card (or UDID enrolment number) are mandatory to enrol.',
      nextSteps: [
        'Apply for a UDID Card at swavlambancard.gov.in through your district medical authority.',
        'Once UDID is issued, enable UDID data-sharing consent before enrolling on thenationaltrust.gov.in.',
      ],
      annualContribution,
      disclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  return {
    status: hasUdidOrCertificate === 'yes' ? 'category_eligible' : 'awaiting_udid_confirmation',
    eligible: true,
    validationError: '',
    headline:
      hasUdidOrCertificate === 'yes'
        ? 'Potentially eligible under National Trust Niramaya (subject to official verification)'
        : 'Category covered — confirm UDID / Disability Certificate status',
    explanation:
      'There is no age limit and no pre-insurance medical test. Pre-existing conditions are covered from day one, subject to policy-year benefit sub-limits and reimbursement rules.',
    nextSteps: [
      'Enable UDID Data Sharing Consent on the UDID portal.',
      'Enrol or renew online at thenationaltrust.gov.in or via an authorised Registered Organisation (RO).',
      'Keep the PwD’s active bank account details ready for direct reimbursement.',
    ],
    annualContribution,
    disclaimer: NON_GUARANTEE_DISCLAIMER,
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
    if (status !== 'all' && effective.status !== status) return false;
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
    if (status !== 'all' && effective.status !== status) return false;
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
  const allowedKeys = ['category', 'state', 'status', 'q'];
  const params = new URLSearchParams();

  if (filters?.category && filters.category !== 'all') {
    params.set('category', String(filters.category));
  }
  if (filters?.state && filters.state !== 'all') {
    params.set('state', String(filters.state));
  }
  if (filters?.status && filters.status !== 'all') {
    params.set('status', String(filters.status));
  }
  if (filters?.q) {
    const qText = normalizeSearchQuery(filters.q);
    if (hasSensitivePersonalData(qText)) {
      omitted.push('q');
    } else if (qText) {
      params.set('q', qText);
    }
  }

  for (const key of Object.keys(filters || {})) {
    if (!allowedKeys.includes(key) && filters[key]) {
      omitted.push(key);
    }
  }

  const qs = params.toString();
  return {
    path: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

export function buildSafeNiramayaAnalyticsEvent(eventName, payload = {}) {
  const allowedKeys = ['category', 'state', 'status', 'locale', 'stepCount'];
  const safePayload = {};
  for (const key of allowedKeys) {
    if (payload && payload[key] !== undefined && payload[key] !== null) {
      safePayload[key] = payload[key];
    }
  }
  return {
    event: String(eventName || 'niramaya_guide_interaction'),
    ...safePayload,
  };
}

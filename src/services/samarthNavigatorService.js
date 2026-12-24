/**
 * @file samarthNavigatorService.js
 * @description Jurisdiction-aware engine, provenance/staleness evaluator,
 * indicative enquiry preparedness helper, and privacy-safe local care notes storage
 * for the National Trust Samarth Residential and Respite-Care Facility Navigator (#3705).
 */

import {
  INDIA_STATES_AND_UTS,
  SAMARTH_ENQUIRY_CHECKLIST,
  SAMARTH_FACILITY_RECORDS,
  SAMARTH_RULE_CATEGORIES,
  SAMARTH_SCHEME_RULES,
  SAMARTH_STATUSES,
} from '../data/samarthNavigatorData.js';
import {
  MAX_VERIFICATION_AGE_DAYS,
  checkSourceUrl,
  istDay,
  parseDay,
} from './issue2346ResearchFellowshipService.js';

export {
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
  SAMARTH_ENQUIRY_CHECKLIST,
  SAMARTH_FACILITY_RECORDS,
  SAMARTH_RULE_CATEGORIES,
  SAMARTH_SCHEME_RULES,
  SAMARTH_STATUSES,
};

export const SAMARTH_NOTES_STORAGE_KEY = 'civicbridge_samarth_care_notes_v1';

export const NO_VACANCY_GUARANTEE_DISCLAIMER =
  'No Vacancy or Admission Guarantee: Confirm current registration, costs and available places directly with the centre before travel.';

export const STATUS_LABELS = Object.freeze({
  [SAMARTH_STATUSES.ACTIVE]: 'Active',
  [SAMARTH_STATUSES.EXPIRED]: 'Expired',
  [SAMARTH_STATUSES.PAUSED]: 'Paused',
  [SAMARTH_STATUSES.UNAVAILABLE]: 'Unavailable',
  [SAMARTH_STATUSES.AWAITING_VERIFICATION]: 'Awaiting Verification',
});

const EXTRA_OFFICIAL_HOSTS = Object.freeze(['thenationaltrust.in']);
const filtersAllowed = {
  state: SAMARTH_FACILITY_RECORDS.map(r => r.jurisdictionCode),
  type: SAMARTH_FACILITY_RECORDS.map(r => r.jurisdictionType),
  status: Object.values(SAMARTH_STATUSES),
  cat: SAMARTH_RULE_CATEGORIES.map(c => c.id),
};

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
      if (/\b(aadhaar|pan|phone|mobile|email|otp|password|biometric|bankAccount|udidNumber|medicalRecord)\b/i.test(key)) {
        if (val !== null && val !== undefined && String(val).trim() !== '') return true;
      }
      return hasForbiddenPersonalData(val);
    });
  }
  return false;
}

function evaluateProvenanceAndFreshness(item, now = new Date(), options = {}) {
  if (!item || typeof item !== 'object') {
    return {
      displayStatus: SAMARTH_STATUSES.AWAITING_VERIFICATION,
      statusLabel: STATUS_LABELS[SAMARTH_STATUSES.AWAITING_VERIFICATION],
      isStale: false,
      provenanceValid: false,
      reasons: ['missing_record'],
      detailsVisible: false,
    };
  }

  const maxAge = options.maxVerificationAgeDays ?? MAX_VERIFICATION_AGE_DAYS;
  const today = istDay(now);
  const reasons = [];

  if (!item.issuingAuthority || !String(item.issuingAuthority).trim()) {
    reasons.push('missing_issuing_authority');
  }

  const sourceCheck = checkSourceUrl(item.officialSourceUrl, {
    extraHosts: EXTRA_OFFICIAL_HOSTS,
  });
  if (!sourceCheck.ok) {
    reasons.push(sourceCheck.reason);
  }

  let isStale = false;
  const verifiedDay = parseDay(item.lastVerifiedDate);
  if (!verifiedDay) {
    reasons.push('missing_or_invalid_last_verified_date');
  } else if (verifiedDay > today) {
    reasons.push('verified_in_future');
  } else if (dayDiff(verifiedDay, today) > maxAge) {
    isStale = true;
    reasons.push('stale_source');
  }

  const provenanceValid = reasons.length === 0;
  const rawStatus = Object.values(SAMARTH_STATUSES).includes(item.status)
    ? item.status
    : SAMARTH_STATUSES.AWAITING_VERIFICATION;

  let displayStatus = rawStatus;
  if (
    isStale &&
    (rawStatus === SAMARTH_STATUSES.ACTIVE || rawStatus === SAMARTH_STATUSES.UNAVAILABLE)
  ) {
    displayStatus = SAMARTH_STATUSES.AWAITING_VERIFICATION;
  } else if (
    !provenanceValid &&
    !isStale &&
    rawStatus === SAMARTH_STATUSES.ACTIVE
  ) {
    displayStatus = SAMARTH_STATUSES.AWAITING_VERIFICATION;
  }

  return {
    displayStatus,
    statusLabel: STATUS_LABELS[displayStatus] || STATUS_LABELS[SAMARTH_STATUSES.AWAITING_VERIFICATION],
    isStale,
    provenanceValid,
    reasons,
    detailsVisible: displayStatus !== SAMARTH_STATUSES.AWAITING_VERIFICATION && provenanceValid,
  };
}

export function evaluateSamarthRecord(record, now = new Date(), options = {}) {
  return evaluateProvenanceAndFreshness(record, now, options);
}

export function evaluateSamarthRule(rule, now = new Date(), options = {}) {
  return evaluateProvenanceAndFreshness(rule, now, options);
}

export function filterSamarthRules(rules = SAMARTH_SCHEME_RULES, category = 'all', now = new Date()) {
  const list = Array.isArray(rules) ? rules : [];
  return list
    .map((rule) => ({
      rule,
      evaluation: evaluateSamarthRule(rule, now),
    }))
    .filter(({ rule }) => {
      if (!category || category === 'all') return true;
      return rule.category === category;
    });
}

export function filterSamarthRecords(
  records = SAMARTH_FACILITY_RECORDS,
  filters = {},
  now = new Date()
) {
  const rawQuery = typeof filters.query === 'string' ? filters.query.trim() : '';
  if (hasForbiddenPersonalData(rawQuery)) {
    return {
      items: [],
      validationError:
        'Search blocked: Please do not enter Aadhaar, PAN, phone numbers, emails, or bank/ID numbers.',
    };
  }

  const query = rawQuery.toLowerCase();
  const jurisdictionType = filters.jurisdictionType || 'all';
  const statusFilter = filters.status || 'all';
  const jurisdictionCode = (filters.jurisdictionCode || 'all').toUpperCase();

  const evaluated = (Array.isArray(records) ? records : []).map((record) => ({
    record,
    evaluation: evaluateSamarthRecord(record, now),
  }));

  const items = evaluated.filter(({ record, evaluation }) => {
    if (jurisdictionType !== 'all' && record.jurisdictionType !== jurisdictionType) {
      return false;
    }
    if (jurisdictionCode !== 'ALL' && record.jurisdictionCode !== jurisdictionCode) {
      return false;
    }
    if (statusFilter !== 'all' && evaluation.displayStatus !== statusFilter) {
      return false;
    }
    if (query) {
      const haystack = [
        record.jurisdictionCode,
        record.jurisdictionName,
        record.issuingAuthority,
        record.plainLanguageSummary,
        record.capacityDisclosure,
        record.feesDisclosure,
        ...(Array.isArray(record.facilities)
          ? record.facilities.map((f) => `${f.name} ${f.district} ${f.centreType} ${f.note || ''}`)
          : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return { items, validationError: null };
}

/**
 * Coarse, non-PII preparedness check for families and caregivers considering Samarth.
 * Never predicts admission approval or centre vacancies.
 */
export function evaluateSamarthPreparedness(input = {}) {
  const {
    jurisdictionCode = 'IN-CENTRAL',
    disabilityCovered = 'unsure',
    economicCategory = 'unsure',
    careType = 'unsure',
    hasUdidOrCert = 'unsure',
    needsLegalGuardianship = 'unsure',
  } = input;

  const steps = ['Ask the centre to confirm registration and availability for ' + jurisdictionCode + '.'];
  const documents = ['Enrolment form and proof of age'];
  const uncertain = disabilityCovered !== 'yes';
  if (uncertain) steps.push('Confirm coverage with the National Trust before gathering records.');
  if (hasUdidOrCert !== 'yes') steps.push('Ask which disability documents are accepted.');
  documents.push('Disability certificate or UDID card');
  if (economicCategory === 'orphan_crisis') {
    steps.push('Ask about urgent support and alternatives to missing paperwork.');
  } else if (economicCategory === 'bpl_lig') {
    documents.push('Income or BPL evidence');
    steps.push('Ask whether a funded place is available.');
  } else {
    steps.push('Confirm family contributions and refund terms in writing.');
  }
  if (needsLegalGuardianship !== 'no') documents.push('Legal Guardianship Certificate if applicable');
  if (careType === 'respite_short_term') steps.push('Agree on respite dates and pickup arrangements.');
  if (careType === 'residential_long_term') steps.push('Ask which residential programme covers the proposed stay.');
  return {
    status: uncertain ? 'needs_confirmation' : 'ready_for_centre_enquiry',
    headline: uncertain ? 'Confirm scheme coverage' : 'Prepare your enquiry',
    summary: 'Only the provider can confirm admission. These prompts do not determine eligibility.',
    documents, steps, disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
  };
}

function getSafeStorage(storageOverride) {
  try {
    return storageOverride || window.localStorage;
  } catch {
    return null;
  }
}

export function readPrivateCareNotes(storageOverride) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return {};
  try {
    const raw = storage.getItem(SAMARTH_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function savePrivateCareNote(jurisdictionCode, payload, storageOverride) {
  const code = String(jurisdictionCode || '').trim().toUpperCase();
  if (!code) {
    return { ok: false, error: 'Please select a valid State/UT or Central reference.' };
  }
  if (hasForbiddenPersonalData(payload)) {
    return {
      ok: false,
      error:
        'Blocked for family privacy: Do not store Aadhaar, PAN, phone numbers, emails, bank details, or medical/UDID ID numbers in local notes.',
    };
  }
  const storage = getSafeStorage(storageOverride);
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable in this environment.' };
  }

  const existing = readPrivateCareNotes(storage);
  const next = {
    ...existing,
    [code]: {
      jurisdictionCode: code,
      enquiryStage: payload?.enquiryStage || 'not_started',
      noteText: typeof payload?.noteText === 'string' ? payload.noteText.slice(0, 600) : '',
      updatedAt: new Date().toISOString(),
    },
  };

  try {
    storage.setItem(SAMARTH_NOTES_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, notes: next };
  } catch {
    return { ok: false, error: 'Unable to save note to browser storage.' };
  }
}

export function deletePrivateCareNote(jurisdictionCode, storageOverride) {
  const code = String(jurisdictionCode || '').trim().toUpperCase();
  const storage = getSafeStorage(storageOverride);
  if (!storage) return { ok: false, notes: {} };
  const existing = readPrivateCareNotes(storage);
  const next = { ...existing };
  delete next[code];
  try {
    storage.setItem(SAMARTH_NOTES_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, notes: next };
  } catch {
    return { ok: false, notes: existing };
  }
}

export function deleteAllPrivateCareNotes(storageOverride) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return { ok: false };
  try {
    storage.removeItem(SAMARTH_NOTES_STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function exportPrivateCareNotes(storageOverride) {
  const notes = readPrivateCareNotes(storageOverride);
  return {
    exportedAt: new Date().toISOString(),
    storageScope: 'browser_local_only',
    schemaVersion: 1,
    notes,
  };
}

export function buildShareableSamarthPath(basePath = '/samarth-navigator', filters = {}) {
  const params = new URLSearchParams();
  const omitted = [];

  for (const [key, value] of Object.entries(filters || {})) {
    if (!Object.hasOwn(filtersAllowed, key) || !filtersAllowed[key].includes(value)) {
      omitted.push(key);
      continue;
    }
    if (value === undefined || value === null || value === '' || value === 'all') {
      continue;
    }
    const str = String(value);
    if (hasForbiddenPersonalData(str)) {
      omitted.push(key);
      continue;
    }
    params.set(key, str);
  }

  const qs = params.toString();
  return {
    urlPath: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

export function buildSafeSamarthAnalyticsEvent(eventName, payload = {}) {
  const event = ['samarth_share_filter', 'samarth_filter'].includes(eventName)
    ? eventName : 'samarth_navigator_interaction';
  const result = { event };
  for (const [field, key] of Object.entries({
    stateFilter: 'state', jurisdictionType: 'type', statusFilter: 'status',
  })) {
    if (filtersAllowed[key].includes(payload?.[field])) result[field] = payload[field];
  }
  return result;
}

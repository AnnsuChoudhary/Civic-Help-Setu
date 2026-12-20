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
  'No Vacancy or Admission Guarantee: Listing the Samarth scheme or a jurisdiction does NOT mean seats are currently vacant. Each Samarth Centre is capped at 30 standard residents (39 maximum) with a 1:1 BPL/LIG to Above-LIG ratio. Only the Registered Organisation and District Local Level Committee can confirm current availability and process an Individual Assessment Test.';

export const STATUS_LABELS = Object.freeze({
  [SAMARTH_STATUSES.ACTIVE]: 'Active',
  [SAMARTH_STATUSES.EXPIRED]: 'Expired',
  [SAMARTH_STATUSES.PAUSED]: 'Paused',
  [SAMARTH_STATUSES.UNAVAILABLE]: 'Unavailable',
  [SAMARTH_STATUSES.AWAITING_VERIFICATION]: 'Awaiting Verification',
});

const EXTRA_OFFICIAL_HOSTS = Object.freeze(['myscheme.gov.in', 'depwd.gov.in']);
const SHAREABLE_FILTER_KEYS = Object.freeze(['q', 'type', 'status', 'cat', 'state']);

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
          ? record.facilities.map((f) => `${f.name} ${f.centreType} ${f.note || ''}`)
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

  const steps = [];
  const documents = [
    'Filled Samarth Centre Enrolment Form (obtained from the Registered Organisation)',
    'Proof of Date of Birth of the person with disability',
    'Parent / Guardian identity proof',
  ];

  if (disabilityCovered === 'no') {
    return {
      status: 'outside_national_trust_act',
      headline: 'Outside the Four National Trust Act, 1999 Disabilities',
      summary:
        'Samarth is specifically mandated for Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), and Multiple Disabilities. Consider State Social Welfare / RPwD residential or day-care schemes instead.',
      documents: ['Valid Disability Certificate / UDID card for RPwD Act verification'],
      steps: [
        'Verify whether Multiple Disabilities or one of the four National Trust Act conditions applies on the official Disability Certificate.',
        'If not covered under the National Trust Act, check State Disability Commissioner / Social Welfare residential support directories.',
      ],
      disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
    };
  }

  if (disabilityCovered === 'unsure') {
    steps.push(
      'Confirm whether the diagnosis falls under Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), or Multiple Disabilities under the National Trust Act, 1999.'
    );
  }

  if (hasUdidOrCert === 'yes') {
    documents.push('Valid Disability Certificate / UDID Card');
  } else {
    documents.push('Valid Disability Certificate / UDID Card (apply via swavlambancard.gov.in if not yet issued)');
    steps.push('Obtain or update the Disability Certificate / UDID card before formal enrolment, unless applying as a district-certified orphan/abandoned/crisis case.');
  }

  if (economicCategory === 'bpl_lig') {
    documents.push('Income Certificate or BPL Ration Card / BPL Certificate issued by a competent authority');
    steps.push('Request confirmation from the Samarth Centre on current BPL/LIG funded seat availability under the 1:1 seat ratio.');
  } else if (economicCategory === 'orphan_crisis') {
    documents.push('District authority certification of orphan, abandoned, or crisis status (minimal documentation norm applies)');
    steps.push('Ask the Registered Organisation / District LLC to factor the case into the BPL category and initiate concurrent Niramaya health insurance enrolment.');
  } else if (economicCategory === 'above_lig') {
    steps.push('Request written fee terms for Above-LIG paid seats (mutually agreed between the Registered Organisation and parents/guardians/sponsors).');
  } else {
    documents.push('Income or BPL Certificate (if applying under LIG/BPL funded quota)');
    steps.push('Clarify whether the placement falls under BPL/LIG funded seats or Above-LIG paid seats.');
  }

  if (needsLegalGuardianship === 'yes' || needsLegalGuardianship === 'unsure') {
    documents.push('Legal Guardianship Certificate (LLC Form C/D under Section 13(1) of the National Trust Act, if applicable)');
    steps.push('If the person is 18+ or parents are not formal guardians, check Local Level Committee (LLC) guardianship requirements with the District Collector office.');
  }

  if (careType === 'respite_short_term') {
    steps.push('Specify the temporary respite duration needed and confirm emergency medical/pickup protocols with the centre.');
  } else if (careType === 'residential_long_term') {
    steps.push('Ask whether the centre operates as Samarth or merged Samarth-cum-Gharaunda for longer-term group-home support.');
  }

  steps.push(
    `Look up active National Trust Registered Organisations for ${jurisdictionCode} on thenationaltrust.gov.in and schedule an Individual Assessment Test with the centre counsellor/therapist.`
  );

  return {
    status: 'ready_for_centre_enquiry',
    headline: 'Preparedness & Enquiry Guide (Subject to Centre Assessment & Vacancy)',
    summary:
      'Use this checklist when contacting a National Trust Registered Organisation operating a Samarth Centre. Admission depends on the Individual Assessment Test and live seat availability within the 30/39 resident cap.',
    documents,
    steps,
    disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
  };
}

function getSafeStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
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
    if (!SHAREABLE_FILTER_KEYS.includes(key)) {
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
  const safePayload = {};
  for (const [key, value] of Object.entries(payload || {})) {
    if (
      /note|private|family|care|aadhaar|pan|phone|email|udid|medical|name/i.test(key)
    ) {
      continue;
    }
    if (hasForbiddenPersonalData(value)) {
      continue;
    }
    safePayload[key] = value;
  }
  return {
    event: String(eventName || 'samarth_navigator_interaction'),
    ...safePayload,
  };
}

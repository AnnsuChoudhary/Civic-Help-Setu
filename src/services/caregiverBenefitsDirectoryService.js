/**
 * @file caregiverBenefitsDirectoryService.js
 * @description Jurisdiction-aware engine, provenance/staleness evaluator, state comparison,
 * indicative preparedness guide, and privacy-safe local notes storage for the
 * State-Wise Caregiver and Personal Assistance Benefit Directory (#3693).
 */

import {
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  SUPPORT_CATEGORIES,
} from '../data/caregiverBenefitsDirectoryData.js';
import {
  MAX_VERIFICATION_AGE_DAYS,
  checkSourceUrl,
  istDay,
  parseDay,
} from './issue2346ResearchFellowshipService.js';

export {
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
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
  [DIRECTORY_STATUSES.AWAITING_VERIFICATION]: 'Awaiting Verification',
});

const EXTRA_OFFICIAL_HOSTS = Object.freeze(['myscheme.gov.in']);
const SHAREABLE_FILTER_KEYS = Object.freeze(['q', 'type', 'status', 'cat', 'compare']);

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
      if (/\b(aadhaar|pan|phone|mobile|email|otp|password|biometric|bankAccount)\b/i.test(key)) {
        if (val !== null && val !== undefined && String(val).trim() !== '') return true;
      }
      return hasForbiddenPersonalData(val);
    });
  }
  return false;
}

/**
 * Evaluates provenance and freshness of a single scheme/jurisdiction record on `now`.
 * Stale active records are demoted to `awaiting_verification` with `isStale: true`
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
    };
  }

  const maxAge = options.maxVerificationAgeDays ?? MAX_VERIFICATION_AGE_DAYS;
  const today = istDay(now);
  const reasons = [];

  if (!record.issuingAuthority || !String(record.issuingAuthority).trim()) {
    reasons.push('missing_issuing_authority');
  }

  const sourceCheck = checkSourceUrl(record.officialSourceUrl, {
    extraHosts: EXTRA_OFFICIAL_HOSTS,
  });
  if (!sourceCheck.ok) {
    reasons.push(sourceCheck.reason);
  }

  let isStale = false;
  const verifiedDay = parseDay(record.lastVerifiedDate);
  if (!verifiedDay) {
    reasons.push('missing_or_invalid_last_verified_date');
  } else if (verifiedDay > today) {
    reasons.push('verified_in_future');
  } else if (dayDiff(verifiedDay, today) > maxAge) {
    isStale = true;
    reasons.push('stale_source');
  }

  if (record.publicationDate == null) {
    if (!record.publicationBasis || !String(record.publicationBasis).trim()) {
      reasons.push('missing_publication_basis');
    }
  } else {
    const pubDay = parseDay(record.publicationDate);
    if (!pubDay) reasons.push('invalid_publication_date');
    else if (pubDay > today) reasons.push('published_in_future');
    else if (verifiedDay && verifiedDay < pubDay) reasons.push('verified_before_published');
  }

  if (record.effectiveDate != null && !parseDay(record.effectiveDate)) {
    reasons.push('invalid_effective_date');
  }

  const rawStatus = record.status;

  if (rawStatus === DIRECTORY_STATUSES.EXPIRED || rawStatus === DIRECTORY_STATUSES.PAUSED) {
    return {
      ...record,
      displayStatus: rawStatus,
      statusLabel: STATUS_LABELS[rawStatus],
      isStale,
      provenanceValid: reasons.filter((r) => r !== 'stale_source').length === 0,
      reasons,
      rulesVisible: true,
    };
  }

  if (rawStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION) {
    return {
      ...record,
      displayStatus: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
      statusLabel: STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION],
      isStale: false,
      provenanceValid: false,
      reasons: reasons.length ? reasons : ['awaiting_official_verification'],
      rulesVisible: false,
    };
  }

  if (rawStatus === DIRECTORY_STATUSES.UNAVAILABLE) {
    return {
      ...record,
      displayStatus: isStale ? DIRECTORY_STATUSES.AWAITING_VERIFICATION : DIRECTORY_STATUSES.UNAVAILABLE,
      statusLabel: isStale
        ? `${STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION]} (Stale)`
        : STATUS_LABELS[DIRECTORY_STATUSES.UNAVAILABLE],
      isStale,
      provenanceValid: reasons.length === 0,
      reasons,
      rulesVisible: !isStale && reasons.length === 0,
    };
  }

  if (rawStatus === DIRECTORY_STATUSES.ACTIVE) {
    const provenanceValid = reasons.length === 0;
    const displayStatus = provenanceValid
      ? DIRECTORY_STATUSES.ACTIVE
      : DIRECTORY_STATUSES.AWAITING_VERIFICATION;

    return {
      ...record,
      displayStatus,
      statusLabel: isStale
        ? `${STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION]} (Stale)`
        : STATUS_LABELS[displayStatus],
      isStale,
      provenanceValid,
      reasons,
      rulesVisible: provenanceValid,
    };
  }

  return {
    ...record,
    displayStatus: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
    statusLabel: STATUS_LABELS[DIRECTORY_STATUSES.AWAITING_VERIFICATION],
    isStale,
    provenanceValid: false,
    reasons: [...reasons, 'unknown_status'],
    rulesVisible: false,
  };
}

/**
 * Validates the static directory model (used in tests and maintainer checks).
 */
export function validateCaregiverDirectoryModel(records = CAREGIVER_BENEFITS_RECORDS) {
  const problems = [];
  const stateCount = INDIA_STATES_AND_UTS.filter((p) => p.type === 'state').length;
  const utCount = INDIA_STATES_AND_UTS.filter((p) => p.type === 'ut').length;
  if (stateCount !== 28 || utCount !== 8) {
    problems.push(`Expected 28 states and 8 UTs, found ${stateCount} and ${utCount}`);
  }

  const seenIds = new Set();
  const coveredCodes = new Set();

  for (const rec of records) {
    if (!rec.id) problems.push('Record missing id');
    else if (seenIds.has(rec.id)) problems.push(`Duplicate id: ${rec.id}`);
    seenIds.add(rec.id);

    if (rec.jurisdictionCode) coveredCodes.add(rec.jurisdictionCode);

    if (rec.status === DIRECTORY_STATUSES.ACTIVE) {
      const src = checkSourceUrl(rec.officialSourceUrl, { extraHosts: EXTRA_OFFICIAL_HOSTS });
      if (!src.ok) problems.push(`${rec.id}: invalid officialSourceUrl (${src.reason})`);
      if (!rec.issuingAuthority) problems.push(`${rec.id}: missing issuingAuthority`);
      if (!parseDay(rec.lastVerifiedDate)) problems.push(`${rec.id}: invalid lastVerifiedDate`);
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

const formatFieldOrFallback = (val, rulesVisible) => {
  if (!rulesVisible) return 'Unavailable / Awaiting verification';
  if (val === null || val === undefined || String(val).trim() === '') {
    return 'Not stated on checked official source';
  }
  return String(val);
};

/**
 * Builds a side-by-side comparison matrix for up to 4 selected jurisdictions.
 */
export function compareCaregiverBenefits(
  codes = [],
  now = new Date(),
  records = CAREGIVER_BENEFITS_RECORDS,
  options = {}
) {
  const uniqueCodes = [...new Set((Array.isArray(codes) ? codes : []).filter(Boolean))].slice(
    0,
    MAX_COMPARE_JURISDICTIONS
  );

  return uniqueCodes
    .map((code) => {
      const match = records.find((r) => r.jurisdictionCode === code || r.id === code);
      if (!match) return null;
      const evaluated = evaluateBenefitRecord(match, now, options);
      return {
        id: evaluated.id,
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
        targetGroup: formatFieldOrFallback(evaluated.targetGroup, evaluated.rulesVisible),
        assessmentRequirement: formatFieldOrFallback(evaluated.assessmentRequirement, evaluated.rulesVisible),
        incomeRules: formatFieldOrFallback(evaluated.incomeRules, evaluated.rulesVisible),
        benefitForm: formatFieldOrFallback(evaluated.benefitForm, evaluated.rulesVisible),
        applicationAuthority: formatFieldOrFallback(evaluated.applicationAuthority, evaluated.rulesVisible),
        renewalRoute: formatFieldOrFallback(evaluated.renewalRoute, evaluated.rulesVisible),
        appealRoute: formatFieldOrFallback(evaluated.appealRoute, evaluated.rulesVisible),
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

  const rawRecord = records.find((r) => r.jurisdictionCode === jurisdictionCode);
  if (!rawRecord) {
    return {
      ok: true,
      outcome: 'unverified_jurisdiction',
      headline: 'Jurisdiction not found in directory',
      steps: ['Confirm your State/UT name and check the official DEPwD / Swavlamban UDID portal.'],
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  const rec = evaluateBenefitRecord(rawRecord, now, options);

  if (rec.displayStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION) {
    return {
      ok: true,
      outcome: 'unverified_jurisdiction',
      jurisdictionCode: rec.jurisdictionCode,
      displayStatus: rec.displayStatus,
      headline: rec.isStale
        ? `${rec.jurisdictionName}: Source verification is stale and must be rechecked`
        : `${rec.jurisdictionName}: State caregiver/high-support order is awaiting verification`,
      steps: [
        'Do not assume an allowance exists or does not exist for this State/UT.',
        'Contact your District Social Welfare Officer (DSWO) for State RPwD Section 38 Assessment Board notifications.',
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
  if (rec.jurisdictionCode === 'GA' && incomeBand === 'above') {
    outcome = 'income_or_residency_check';
    steps.push('Goa high-support grant targets EWS / annual family income below ₹8,00,000.');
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
    params.set(key, str.slice(0, 120));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Strips private notes, free-text queries, and PII from analytics payloads.
 */
export function buildSafeAnalyticsEvent(action, payload = {}) {
  return {
    action: String(action || 'view').slice(0, 48),
    jurisdictionCode: typeof payload.jurisdictionCode === 'string' ? payload.jurisdictionCode.slice(0, 16) : null,
    status: typeof payload.status === 'string' ? payload.status.slice(0, 32) : null,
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

export function readPrivateNotes(storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return {};
  try {
    const raw = storage.getItem(CAREGIVER_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const safe = {};
    for (const [code, entry] of Object.entries(parsed)) {
      if (!/^[A-Z]{2}$|^IN-[A-Z]+$/.test(code)) continue;
      if (!entry || typeof entry !== 'object') continue;
      safe[code] = {
        jurisdictionCode: code,
        noteText: typeof entry.noteText === 'string' ? entry.noteText.slice(0, 1000) : '',
        applicationStatus: typeof entry.applicationStatus === 'string' ? entry.applicationStatus.slice(0, 40) : 'not_started',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
      };
    }
    return safe;
  } catch {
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
  const noteText = typeof notePayload.noteText === 'string' ? notePayload.noteText.trim().slice(0, 1000) : '';
  if (hasForbiddenPersonalData(noteText)) {
    throw new Error('Rejected: do not store Aadhaar, PAN, phone numbers, emails, OTPs, or bank account numbers in notes.');
  }
  const applicationStatus = typeof notePayload.applicationStatus === 'string'
    ? notePayload.applicationStatus.slice(0, 40)
    : 'not_started';

  const current = readPrivateNotes(storage);
  current[jurisdictionCode] = {
    jurisdictionCode,
    noteText,
    applicationStatus,
    updatedAt: new Date().toISOString(),
  };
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

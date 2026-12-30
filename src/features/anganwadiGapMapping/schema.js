/**
 * Schema constants, freshness checks, and strict validators for the
 * Anganwadi Infrastructure and Nutrition Service Gap Mapping workflow (#6937).
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const STALE_THRESHOLD_DAYS = 180;
export const WARNING_THRESHOLD_DAYS = 120;
export const MAX_GAP_ENTRIES = 60;
export const MAX_FIELD_LENGTH = 500;
export const MAX_TITLE_LENGTH = 120;
export const MAX_CODE_LENGTH = 48;

export const ALLOWED_TABS = Object.freeze([
  'mapper',
  'evidence',
  'register',
  'sources',
  'escalation',
]);

export const DATA_QUALITY_STATUSES = Object.freeze([
  'verified',
  'outdated',
  'conflicting',
  'incomplete',
  'unavailable',
]);

export const AUTHORITY_TIERS = Object.freeze([
  'central',
  'state',
  'district',
  'local_body',
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  'gram_panchayat',
  'urban_local_body',
  'tribal_autonomous',
]);

export const AREA_CONTEXTS = Object.freeze([
  'general_rural',
  'urban_slum_ward',
  'fifth_sixth_schedule',
  'aspirational_district',
]);

export const GAP_DOMAINS = Object.freeze([
  'infrastructure',
  'nutrition_service',
  'staffing_governance',
]);

export const GAP_SEVERITIES = Object.freeze([
  'low',
  'medium',
  'high',
  'acute_safety',
]);

export const ENTRY_STATUSES = Object.freeze([
  'observed',
  'verified_locally',
  'draft_prepared',
  'submitted_externally',
  'follow_up_needed',
  'resolved_reported',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'outdated_source',
  'broken_url',
  'wrong_authority',
  'jurisdiction_conflict',
  'missing_state_rule',
  'accessibility_issue',
]);

export const FRESHNESS_LEVELS = Object.freeze([
  'fresh',
  'aging',
  'stale',
  'unavailable',
]);

export function parseIsoDate(dateString) {
  if (typeof dateString !== 'string') return null;
  const trimmed = dateString.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const parsed = new Date(utc);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function daysBetweenIsoDates(olderIso, newerIso = DEFAULT_REFERENCE_DATE) {
  const older = parseIsoDate(olderIso);
  const newer = parseIsoDate(newerIso);
  if (!older || !newer) return null;
  const msPerDay = 86_400_000;
  return Math.floor((newer.getTime() - older.getTime()) / msPerDay);
}

export function isSafeOfficialUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function evaluateFreshness(
  lastVerifiedDate,
  referenceDate = DEFAULT_REFERENCE_DATE,
  staleAfterDays = STALE_THRESHOLD_DAYS,
) {
  if (!lastVerifiedDate) {
    return {
      level: 'unavailable',
      ageDays: null,
      isStale: true,
      labelEn: 'Date unavailable',
      labelHi: 'सत्यापन तिथि उपलब्ध नहीं',
    };
  }
  const ageDays = daysBetweenIsoDates(lastVerifiedDate, referenceDate);
  if (ageDays === null || ageDays < 0) {
    return {
      level: 'unavailable',
      ageDays: null,
      isStale: true,
      labelEn: ageDays !== null && ageDays < 0 ? 'Future date (needs review)' : 'Invalid date',
      labelHi: ageDays !== null && ageDays < 0 ? 'भविष्य की तिथि (समीक्षा आवश्यक)' : 'अमान्य तिथि',
    };
  }
  if (ageDays > staleAfterDays) {
    return {
      level: 'stale',
      ageDays,
      isStale: true,
      labelEn: `Outdated (${ageDays}d old)`,
      labelHi: `पुराना (${ageDays} दिन पहले सत्यापित)`,
    };
  }
  if (ageDays > WARNING_THRESHOLD_DAYS) {
    return {
      level: 'aging',
      ageDays,
      isStale: false,
      labelEn: `Re-check soon (${ageDays}d old)`,
      labelHi: `जल्द पुनः जाँचें (${ageDays} दिन)`,
    };
  }
  return {
    level: 'fresh',
    ageDays,
    isStale: false,
    labelEn: `Verified (${ageDays}d ago)`,
    labelHi: `सत्यापित (${ageDays} दिन पहले)`,
  };
}

export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing source id.');
  if (!record.title || typeof record.title !== 'string') errors.push('Missing source title.');
  if (!record.authority || typeof record.authority !== 'string') errors.push('Missing authority.');
  if (!AUTHORITY_TIERS.includes(record.tier)) errors.push('Invalid authority tier.');
  if (!record.geography || typeof record.geography !== 'string') errors.push('Missing geography.');
  if (!record.ruleVersion || typeof record.ruleVersion !== 'string') errors.push('Missing ruleVersion.');
  if (!DATA_QUALITY_STATUSES.includes(record.dataQuality)) {
    errors.push('Invalid dataQuality status.');
  }
  if (record.sourceUrl && !isSafeOfficialUrl(record.sourceUrl)) {
    errors.push('sourceUrl must be a valid https URL without credentials.');
  }
  if (record.dataQuality !== 'unavailable' && !isSafeOfficialUrl(record.sourceUrl)) {
    errors.push('Available sources must include a valid https sourceUrl.');
  }
  if (record.lastVerified && !parseIsoDate(record.lastVerified)) {
    errors.push('lastVerified must be an ISO YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateGapEntry(input) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Entry data is missing.' } };
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length < 4) {
    errors.title = 'Enter a short descriptive title (at least 4 characters).';
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }

  const centreLabel = typeof input.centreLabel === 'string' ? input.centreLabel.trim() : '';
  if (centreLabel.length < 2) {
    errors.centreLabel = 'Enter a public AWC code, ward, or gram panchayat label (no home address).';
  } else if (centreLabel.length > MAX_CODE_LENGTH) {
    errors.centreLabel = `Centre label must be ${MAX_CODE_LENGTH} characters or fewer.`;
  }

  if (!GAP_DOMAINS.includes(input.domain)) {
    errors.domain = 'Select a valid gap domain.';
  }

  if (!input.categoryId || typeof input.categoryId !== 'string') {
    errors.categoryId = 'Select a gap category.';
  }

  if (!GAP_SEVERITIES.includes(input.severity)) {
    errors.severity = 'Select a severity level.';
  }

  if (!ENTRY_STATUSES.includes(input.status)) {
    errors.status = 'Select a valid workflow status.';
  }

  if (!DATA_QUALITY_STATUSES.includes(input.dataQuality)) {
    errors.dataQuality = 'Select the evidence/data confidence state.';
  }

  if (!LOCAL_BODY_TYPES.includes(input.localBodyType)) {
    errors.localBodyType = 'Select a valid local body type.';
  }

  const observationDate =
    typeof input.observationDate === 'string' ? input.observationDate.trim() : '';
  if (observationDate && !parseIsoDate(observationDate)) {
    errors.observationDate = 'Use YYYY-MM-DD format for the observation date.';
  }

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > MAX_FIELD_LENGTH) {
    errors.notes = `Notes must be ${MAX_FIELD_LENGTH} characters or fewer.`;
  }

  if (input.photoSafetyConfirmed !== true) {
    errors.photoSafetyConfirmed =
      'Confirm notes/evidence exclude children’s faces, names, Aadhaar, and private home addresses.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCorrectionReport(input) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Correction report data is missing.' } };
  }

  if (!CORRECTION_ISSUE_TYPES.includes(input.issueType)) {
    errors.issueType = 'Select what needs correction.';
  }

  const sourceId = typeof input.sourceId === 'string' ? input.sourceId.trim() : '';
  if (!sourceId) {
    errors.sourceId = 'Choose the affected source or rule entry.';
  }

  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (summary.length < 10) {
    errors.summary = 'Describe the issue in at least 10 characters (do not include personal data).';
  } else if (summary.length > MAX_FIELD_LENGTH) {
    errors.summary = `Description must be ${MAX_FIELD_LENGTH} characters or fewer.`;
  }

  const suggestedUrl = typeof input.suggestedUrl === 'string' ? input.suggestedUrl.trim() : '';
  if (suggestedUrl && !isSafeOfficialUrl(suggestedUrl)) {
    errors.suggestedUrl = 'Suggested URL must start with https:// and be a valid public URL.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    storageConsent: false,
    checkedDocs: [],
    checkedSafetySteps: [],
    entries: [],
    correctionDrafts: [],
    lastUpdated: null,
  };
}

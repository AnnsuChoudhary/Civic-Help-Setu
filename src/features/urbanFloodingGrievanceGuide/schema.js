export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const FRESHNESS_MAX_AGE_DAYS = 180;

export const ALLOWED_OFFICIAL_SUFFIXES = Object.freeze(['.gov.in', '.nic.in']);

export const ALLOWED_FRESHNESS_STATES = Object.freeze([
  'verified',
  'incomplete',
  'conflicting',
  'unavailable',
  'outdated',
  'unverified',
]);

export const ALLOWED_DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_demo',
]);

export const ALLOWED_TIERS = Object.freeze([
  'central',
  'state',
  'district',
  'local_body',
]);

export const ALLOWED_ISSUE_TYPES = Object.freeze([
  'blocked_drain',
  'road_flooding',
  'electrical_hazard',
  'recurring_waterlogging',
  'multi_agency_overlap',
]);

export const ALLOWED_CORRIDOR_TYPES = Object.freeze([
  'municipal_ward',
  'state_pwd',
  'national_highway',
  'electricity_discom',
  'cantonment_or_private',
  'unsure_jurisdiction',
]);

export const ALLOWED_WATER_DEPTHS = Object.freeze([
  'none',
  'ankle',
  'calf',
  'knee_plus',
  'unknown',
]);

export const ALLOWED_HAZARD_ANSWERS = Object.freeze([
  'yes',
  'no',
  'unsure',
]);

export const ALLOWED_LOG_STATUSES = Object.freeze([
  'draft',
  'submitted_externally',
  'acknowledged',
  'no_response',
  'reopened',
  'resolved',
]);

export const ALLOWED_CORRECTION_TYPES = Object.freeze([
  'outdated_url',
  'authority_change',
  'conflicting_guidance',
  'missing_deadline_or_fee',
  'accessibility_issue',
  'privacy_concern',
]);

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(timestamp)) {
    return false;
  }
  return new Date(timestamp).toISOString().startsWith(value);
}

export function isValidClockTime(value) {
  if (typeof value !== 'string') return false;
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim());
}

export function isOfficialHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_OFFICIAL_SUFFIXES.some(
      (suffix) => hostname === suffix.slice(1) || hostname.endsWith(suffix),
    );
  } catch {
    return false;
  }
}

export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!isNonEmptyString(record.id)) errors.push('Missing source id.');
  if (!isNonEmptyString(record.title)) errors.push('Missing source title.');
  if (!isNonEmptyString(record.authority)) errors.push('Missing authority name.');
  if (!isOfficialHttpsUrl(record.sourceUrl)) {
    errors.push('sourceUrl must be an HTTPS .gov.in or .nic.in URL without credentials.');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(record.geography)) errors.push('Missing geography.');
  if (!isNonEmptyString(record.ruleVersion)) errors.push('Missing ruleVersion.');
  if (!ALLOWED_TIERS.includes(record.tier)) {
    errors.push(`tier must be one of: ${ALLOWED_TIERS.join(', ')}.`);
  }
  if (!ALLOWED_FRESHNESS_STATES.includes(record.freshnessState)) {
    errors.push(`freshnessState must be one of: ${ALLOWED_FRESHNESS_STATES.join(', ')}.`);
  }
  if (!ALLOWED_DATA_KINDS.includes(record.dataKind)) {
    errors.push(`dataKind must be one of: ${ALLOWED_DATA_KINDS.join(', ')}.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateEvidenceEntryInput(input = {}) {
  const fieldErrors = {};
  const errors = [];

  const incidentDate = typeof input.incidentDate === 'string' ? input.incidentDate.trim() : '';
  if (!incidentDate || !isValidIsoDate(incidentDate)) {
    fieldErrors.incidentDate = 'Enter a valid incident date (YYYY-MM-DD).';
    errors.push(fieldErrors.incidentDate);
  }

  const incidentTime = typeof input.incidentTime === 'string' ? input.incidentTime.trim() : '';
  if (incidentTime && !isValidClockTime(incidentTime)) {
    fieldErrors.incidentTime = 'Optional time must use 24-hour HH:MM format (00:00–23:59).';
    errors.push(fieldErrors.incidentTime);
  }

  if (!ALLOWED_ISSUE_TYPES.includes(input.issueType)) {
    fieldErrors.issueType = 'Select a valid flooding or infrastructure issue type.';
    errors.push(fieldErrors.issueType);
  }

  if (!ALLOWED_CORRIDOR_TYPES.includes(input.corridorType)) {
    fieldErrors.corridorType = 'Select a valid road or agency jurisdiction category.';
    errors.push(fieldErrors.corridorType);
  }

  if (!ALLOWED_WATER_DEPTHS.includes(input.waterDepth)) {
    fieldErrors.waterDepth = 'Select an observed water-depth band.';
    errors.push(fieldErrors.waterDepth);
  }

  if (!ALLOWED_HAZARD_ANSWERS.includes(input.electricalHazard)) {
    fieldErrors.electricalHazard = 'Specify whether an electrical hazard was observed.';
    errors.push(fieldErrors.electricalHazard);
  }

  const localityTag = typeof input.localityTag === 'string' ? input.localityTag.trim() : '';
  if (localityTag.length < 3 || localityTag.length > 80) {
    fieldErrors.localityTag =
      'Enter a general ward, street, or junction label (3–80 chars, no house numbers or personal data).';
    errors.push(fieldErrors.localityTag);
  }

  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (summary.length < 10 || summary.length > 500) {
    fieldErrors.summary =
      'Describe the observation briefly (10–500 chars) without names, phone numbers, or live complaint IDs.';
    errors.push(fieldErrors.summary);
  }

  if (!ALLOWED_LOG_STATUSES.includes(input.status)) {
    fieldErrors.status = 'Select a valid local follow-up status.';
    errors.push(fieldErrors.status);
  }

  const agencyLabel = typeof input.agencyLabel === 'string' ? input.agencyLabel.trim() : '';
  if (agencyLabel.length > 120) {
    fieldErrors.agencyLabel = 'Agency label must be 120 characters or fewer.';
    errors.push(fieldErrors.agencyLabel);
  }

  return { valid: errors.length === 0, errors, fieldErrors };
}

export function validateCorrectionReport(input = {}) {
  const fieldErrors = {};
  const errors = [];

  if (!ALLOWED_CORRECTION_TYPES.includes(input.issueType)) {
    fieldErrors.issueType = 'Select a valid correction issue type.';
    errors.push(fieldErrors.issueType);
  }

  const geography = typeof input.geography === 'string' ? input.geography.trim() : '';
  if (geography.length < 2 || geography.length > 120) {
    fieldErrors.geography =
      'Enter the affected State, UT, district, or municipal body (2–120 characters).';
    errors.push(fieldErrors.geography);
  }

  const officialUrl = typeof input.officialUrl === 'string' ? input.officialUrl.trim() : '';
  if (officialUrl && !isOfficialHttpsUrl(officialUrl)) {
    fieldErrors.officialUrl =
      'Optional URL must be an HTTPS .gov.in or .nic.in link without embedded credentials.';
    errors.push(fieldErrors.officialUrl);
  }

  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (summary.length < 15 || summary.length > 1000) {
    fieldErrors.summary =
      'Describe the update or gap clearly (15–1000 characters) without personal data.';
    errors.push(fieldErrors.summary);
  }

  return { valid: errors.length === 0, errors, fieldErrors };
}

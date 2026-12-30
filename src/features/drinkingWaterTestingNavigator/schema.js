/**
 * @file schema.js
 * @description Schema constants and strict validators for the Drinking Water
 * Quality Testing and Contamination Response Navigator (#7281).
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const STALE_AFTER_DAYS = 180;
export const REVIEW_SOON_DAYS = 120;
export const MAX_LOCAL_RECORDS = 50;

export const SOURCE_STATUS_VALUES = Object.freeze([
  'verified',
  'stale',
  'unavailable',
  'conflicting',
  'expired',
  'missing',
]);

export const DATA_KIND_VALUES = Object.freeze([
  'official_reference',
  'local_draft_unverified',
  'illustrative_edge_case',
]);

export const SUPPLY_SETTINGS = Object.freeze([
  'urban_piped',
  'rural_jjm_handpump',
  'municipal_tanker',
  'borewell_open_well',
  'school_anganwadi',
  'private_society',
]);

export const ISSUE_CATEGORIES = Object.freeze([
  'discoloured_turbid_water',
  'odour_taste_chemical',
  'sewage_cross_connection',
  'suspected_illness_outbreak',
  'routine_safety_check',
  'conflicting_lab_reports',
  'industrial_runoff_nearby',
]);

export const TEST_PURPOSES = Object.freeze([
  'bacteriological',
  'physicochemical',
  'residual_chlorine',
  'heavy_metals_toxics',
  'comprehensive_is10500',
]);

export const REPORT_STAGES = Object.freeze([
  'draft_prepared',
  'reported_to_authority',
  'sample_collected',
  'lab_test_pending',
  'results_received',
  'remediation_ordered',
  'retest_pending',
  'verified_closed',
  'escalated',
]);

export const ADVISORY_TYPES = Object.freeze([
  'none_checked',
  'boil_water',
  'do_not_drink',
  'do_not_use',
  'conflicting_notices',
  'lifting_notice',
]);

export const NOTICE_SCOPE_VALUES = Object.freeze([
  'unconfirmed',
  'current_same_supply',
  'expired_or_older_area',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a value is a real calendar date formatted strictly as YYYY-MM-DD.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return false;
  return new Date(parsed).toISOString().slice(0, 10) === value;
}

/**
 * Returns the whole-day difference (referenceDate - earlierDate), or null if invalid.
 */
export function daysBetweenIsoDates(earlierDate, referenceDate) {
  if (!isValidIsoDate(earlierDate) || !isValidIsoDate(referenceDate)) return null;
  const earlierMs = Date.parse(`${earlierDate}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  return Math.floor((refMs - earlierMs) / 86400000);
}

/**
 * Validates an official source entry structure. Returns an array of error messages.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return ['Source record must be an object.'];
  }
  if (typeof source.id !== 'string' || !/^[a-z0-9-]+$/.test(source.id)) {
    errors.push('Source id must be lowercase alphanumeric with hyphens.');
  }
  if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.push('Source title is required.');
  }
  if (typeof source.authority !== 'string' || !source.authority.trim()) {
    errors.push('Source authority is required.');
  }
  if (typeof source.jurisdiction !== 'string' || !source.jurisdiction.trim()) {
    errors.push('Source jurisdiction is required.');
  }
  if (!SOURCE_STATUS_VALUES.includes(source.dataStatus)) {
    errors.push('Source dataStatus is invalid.');
  }
  if (!DATA_KIND_VALUES.includes(source.dataKind)) {
    errors.push('Source dataKind is invalid.');
  }
  if (source.lastVerifiedDate !== null && source.lastVerifiedDate !== '' && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('Source lastVerifiedDate must be a valid YYYY-MM-DD date or null.');
  }
  if (source.publishedDate !== null && source.publishedDate !== '' && !isValidIsoDate(source.publishedDate)) {
    errors.push('Source publishedDate must be a valid YYYY-MM-DD date or null.');
  }
  if (
    isValidIsoDate(source.publishedDate) &&
    isValidIsoDate(source.lastVerifiedDate) &&
    source.publishedDate > source.lastVerifiedDate
  ) {
    errors.push('Source publishedDate cannot be later than lastVerifiedDate.');
  }
  if (source.url) {
    try {
      const parsed = new URL(source.url);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        errors.push('Source URL must be HTTPS with no embedded credentials.');
      }
    } catch {
      errors.push('Source URL is malformed.');
    }
  }
  return errors;
}

/**
 * Validates a local report & response follow-up entry before saving.
 */
export function validateReportEntry(entry, referenceDate = DEFAULT_REFERENCE_DATE) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Report entry must be an object.'] };
  }
  if (typeof entry.shortLabel !== 'string' || entry.shortLabel.trim().length < 3) {
    errors.push('Enter a short water-point label (at least 3 characters).');
  }
  if (typeof entry.areaHint !== 'string' || entry.areaHint.trim().length < 2) {
    errors.push('Enter a general ward or locality hint without house/flat numbers.');
  }
  if (!SUPPLY_SETTINGS.includes(entry.supplySetting)) {
    errors.push('Select a valid supply setting.');
  }
  if (!ISSUE_CATEGORIES.includes(entry.issueCategory)) {
    errors.push('Select a valid water issue category.');
  }
  if (!REPORT_STAGES.includes(entry.stage)) {
    errors.push('Select a valid report/remediation stage.');
  }
  if (!isValidIsoDate(entry.reportedDate)) {
    errors.push('Provide a valid report or observation date (YYYY-MM-DD).');
  } else if (isValidIsoDate(referenceDate) && entry.reportedDate > referenceDate) {
    errors.push('Report or observation date cannot be in the future.');
  }
  if (entry.nextFollowUpDate) {
    if (!isValidIsoDate(entry.nextFollowUpDate)) {
      errors.push('Next follow-up date must be a valid YYYY-MM-DD date.');
    } else if (isValidIsoDate(entry.reportedDate) && entry.nextFollowUpDate < entry.reportedDate) {
      errors.push('Next follow-up date cannot be earlier than the report date.');
    }
  }
  if (!entry.noSensitiveDataConfirmed) {
    errors.push('Confirm that you excluded names, phone numbers, Aadhaar, and private IDs.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a gap/source-correction draft submission (never sent automatically).
 */
export function validateCorrectionDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: ['Correction draft must be an object.'] };
  }
  if (!draft.sourceId || typeof draft.sourceId !== 'string') {
    errors.push('Select which source record or section needs review.');
  }
  if (!draft.reason || typeof draft.reason !== 'string') {
    errors.push('Select a correction reason.');
  }
  if (typeof draft.details !== 'string' || draft.details.trim().length < 15) {
    errors.push('Describe the issue or conflict in at least 15 characters.');
  }
  if (draft.officialReferenceUrl) {
    try {
      const parsed = new URL(draft.officialReferenceUrl.trim());
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        errors.push('Official reference URL must use HTTPS with no embedded credentials.');
      }
    } catch {
      errors.push('Enter a valid HTTPS official reference URL or leave it blank.');
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * @file schema.js
 * @description Constants, strict ISO calendar date validation, non-clinical
 * scope boundaries, and input/record validators for Essential Medicine
 * Availability and Public Hospital Stock-Out Reporting (#6932).
 */

export const SCHEMA_VERSION = 1;
export const RULE_VERSION = '2026.12.1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_THRESHOLD_DAYS = 90;
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_FOLLOW_UP_ENTRIES = 50;

export const GOVERNANCE_TIERS = Object.freeze({
  CENTRAL: 'central',
  STATE: 'state',
  DISTRICT: 'district',
  LOCAL_BODY: 'local_body',
});

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  central: 'Central (Union Government)',
  state: 'State / UT Government',
  district: 'District Administration & Hospital',
  local_body: 'Local Body / Community Health Level',
});

export const FACILITY_TIERS = Object.freeze([
  'aam_sub_centre',
  'phc',
  'chc',
  'sdh_district_hospital',
  'medical_college',
  'ulb_clinic',
  'vertical_programme_clinic',
]);

export const REPORTING_CATEGORIES = Object.freeze([
  'formulary_stock_out',
  'vertical_programme_shortage',
  'na_slip_denied',
  'outside_tier_confusion',
  'outside_purchase_pressure',
  'price_overcharging_boundary',
  'quality_or_adverse_concern',
  'counter_record_mismatch',
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  'gram_panchayat',
  'municipality',
  'municipal_corporation',
  'cantonment_or_tribal',
]);

export const DATA_QUALITY_STATUSES = Object.freeze({
  FRESH: 'fresh',
  AGING: 'aging',
  STALE: 'stale',
  FUTURE_DATED: 'future_dated',
  UNVERIFIED: 'unverified',
  CONFLICTING: 'conflicting',
  UNAVAILABLE: 'unavailable',
  SUPERSEDED: 'superseded',
});

export const FOLLOW_UP_STATUSES = Object.freeze([
  'preparing_enquiry',
  'na_slip_requested',
  'escalated_hospital',
  'escalated_district',
  'portal_grievance_filed',
  'resolved_restocked',
  'closed_unresolved',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'outdated_url',
  'changed_rule',
  'missing_state_profile',
  'wrong_authority',
  'conflicting_source',
  'accessibility_issue',
  'translation_issue',
]);

export const RECORD_PROVENANCE_TYPES = Object.freeze({
  USER_ENTERED: 'user_entered',
  ILLUSTRATIVE_SAMPLE: 'illustrative_sample',
});

export const DATA_KINDS = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  ILLUSTRATIVE_EDGE_CASE: 'illustrative_edge_case',
});

export const NON_CLINICAL_BOUNDARIES = Object.freeze({
  isGovernmentService: false,
  isEmergencyDispatch: false,
  confirmsLiveHospitalStock: false,
  submitsOfficialGrievance: false,
  recommendsMedicationSubstitution: false,
  recommendsDosageChanges: false,
  givesLegalDetermination: false,
  guaranteesOutcome: false,
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a value is a real YYYY-MM-DD calendar date
 * (rejects impossible dates such as 2026-02-30 or 2026-13-01).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.trim().split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || year < 1990 || year > 2100) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') {
    errors.push('Source id is required.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push('Source title is required.');
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push('Authority is required.');
  }
  if (!Object.values(GOVERNANCE_TIERS).includes(source.tier)) {
    errors.push('Tier must be central, state, district, or local_body.');
  }
  if (!source.geography || typeof source.geography !== 'string') {
    errors.push('Geography is required.');
  }
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') {
    errors.push('Rule version is required.');
  }
  if (source.lastVerifiedDate !== null && source.lastVerifiedDate !== '') {
    if (!isValidIsoDate(source.lastVerifiedDate)) {
      errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date or null.');
    }
  }
  if (
    source.dataKind !== DATA_KINDS.OFFICIAL_REFERENCE &&
    source.dataKind !== DATA_KINDS.ILLUSTRATIVE_EDGE_CASE
  ) {
    errors.push('dataKind must be official_reference or illustrative_edge_case.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateDecisionInput(input, validStateIds = []) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Decision input is required.'] };
  }
  if (
    !input.stateId ||
    (validStateIds.length > 0 && !validStateIds.includes(input.stateId))
  ) {
    errors.push('Select a valid State/UT profile (or Other / Not Listed).');
  }
  if (!FACILITY_TIERS.includes(input.facilityTier)) {
    errors.push('Select a valid public health facility tier.');
  }
  if (!REPORTING_CATEGORIES.includes(input.categoryId)) {
    errors.push('Select a valid issue or stock-out category.');
  }
  if (!LOCAL_BODY_TYPES.includes(input.localBodyType)) {
    errors.push('Select a valid local-body context.');
  }
  if (input.observedDate && !isValidIsoDate(input.observedDate)) {
    errors.push('Observed date must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateFollowUpEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Follow-up entry must be an object.'] };
  }
  if (!entry.id || typeof entry.id !== 'string') {
    errors.push('Entry id is required.');
  }
  if (!entry.shortLabel || typeof entry.shortLabel !== 'string' || entry.shortLabel.trim().length < 3) {
    errors.push('Enter a short non-personal label (at least 3 characters).');
  }
  if (!entry.stateId || typeof entry.stateId !== 'string') {
    errors.push('State/UT profile is required.');
  }
  if (!FACILITY_TIERS.includes(entry.facilityTier)) {
    errors.push('Facility tier is invalid.');
  }
  if (!REPORTING_CATEGORIES.includes(entry.categoryId)) {
    errors.push('Reporting category is invalid.');
  }
  if (!FOLLOW_UP_STATUSES.includes(entry.statusId)) {
    errors.push('Follow-up status is invalid.');
  }
  if (!isValidIsoDate(entry.observedDate)) {
    errors.push('Observed date must be a valid YYYY-MM-DD date.');
  }
  if (entry.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.push('Next review date must be a valid YYYY-MM-DD date.');
  }
  if (entry.officiallyConfirmed === true) {
    errors.push('Local entries cannot be marked as officially confirmed by Civic Help Setu.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateCorrectionReport(report) {
  const errors = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, errors: ['Correction report is required.'] };
  }
  if (!CORRECTION_ISSUE_TYPES.includes(report.issueType)) {
    errors.push('Select a valid issue type.');
  }
  if (!report.stateId || typeof report.stateId !== 'string') {
    errors.push('Select a geography or state scope.');
  }
  if (!report.summary || typeof report.summary !== 'string' || report.summary.trim().length < 10) {
    errors.push('Describe the discrepancy in at least 10 characters (no patient or personal data).');
  }
  if (report.suggestedUrl && typeof report.suggestedUrl === 'string' && report.suggestedUrl.trim()) {
    const trimmed = report.suggestedUrl.trim();
    if (!trimmed.startsWith('https://')) {
      errors.push('Suggested official URL must start with https://.');
    }
  }
  return { valid: errors.length === 0, errors };
}

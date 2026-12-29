/**
 * @file schema.js
 * @description Constants, enums, and strict validators for the Electricity
 * Connection Guide for Tenants and Informal Settlement Residents (#7284).
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_LOCAL_RECORDS = 50;

export const RULE_LAYERS = Object.freeze([
  'legal_requirement',
  'central_rule',
  'state_regulation',
  'utility_practice',
  'model_legislation',
  'judicial_principle',
  'safety_standard',
  'illustrative_edge_case',
]);

export const RULE_LAYER_LABELS = Object.freeze({
  legal_requirement: 'Statutory Law (Act of Parliament)',
  central_rule: 'Central Rule (Ministry of Power)',
  state_regulation: 'State Regulation (SERC Supply Code)',
  utility_practice: 'Utility-Specific Practice (Verify Locally)',
  model_legislation: 'Model Law (Only If Adopted by State)',
  judicial_principle: 'Supreme Court Principle',
  safety_standard: 'Mandatory Safety Regulation (CEA)',
  illustrative_edge_case: 'Illustrative Edge Case (Not Live Rule)',
});

export const RECORD_DATA_STATUSES = Object.freeze([
  'verified',
  'partially_verified',
  'stale',
  'expired',
  'superseded',
  'missing',
  'conflicting',
  'unavailable',
  'unverified',
]);

export const TENANCY_SITUATIONS = Object.freeze([
  'tenant_with_consent',
  'tenant_no_noc',
  'informal_tenancy_no_agreement',
  'informal_settlement_cluster',
  'shared_submeter_dispute',
  'previous_arrears_dispute',
  'rural_unelectrified',
]);

export const AREA_TYPES = Object.freeze([
  'metro',
  'municipal',
  'rural',
  'rural_hilly',
]);

export const CONNECTION_SCENARIOS = Object.freeze([
  'new_domestic',
  'independent_floor_portion',
  'reconnection_after_cutoff',
]);

export const DOC_VERIFICATION_STATUSES = Object.freeze([
  'verified_statute_or_code',
  'verified_utility_practice',
  'jurisdiction_check_required',
  'not_sufficient_alone',
]);

export const FOLLOW_UP_STAGES = Object.freeze([
  'preparing_documents',
  'submitted_externally',
  'site_inspection_pending',
  'deficiency_raised',
  'complaint_to_discom',
  'filed_cgrf',
  'escalated_ombudsman',
  'resolved_or_closed',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'broken_official_link',
  'outdated_supply_code',
  'wrong_jurisdiction_rule',
  'missing_state_profile',
  'conflicting_fee_or_timeline',
  'accessibility_or_clarity_issue',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Strictly validates an ISO calendar date string (`YYYY-MM-DD`).
 * Rejects impossible calendar dates such as `2026-02-30` or `2026-13-01`.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const trimmed = value.trim();
  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isOneOf(value, allowedList) {
  return typeof value === 'string' && allowedList.includes(value);
}

/**
 * Validates an official source entry structure, rule layer, status, date, and HTTPS URL.
 */
export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') errors.push('Missing source id.');
  if (!source.title || typeof source.title !== 'string') errors.push('Missing source title.');
  if (!source.authority || typeof source.authority !== 'string') errors.push('Missing issuing authority.');
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') errors.push('Missing jurisdiction.');
  if (!isOneOf(source.ruleLayer, RULE_LAYERS)) errors.push('Invalid ruleLayer.');
  if (!isOneOf(source.dataStatus, RECORD_DATA_STATUSES)) errors.push('Invalid dataStatus.');
  if (source.sourceUrl !== null && source.sourceUrl !== undefined && source.sourceUrl !== '') {
    if (typeof source.sourceUrl !== 'string' || !source.sourceUrl.startsWith('https://')) {
      errors.push('Official source URL must use https:// when present.');
    }
  }
  if (source.lastVerifiedDate && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  if (source.publishedDate && !isValidIsoDate(source.publishedDate)) {
    errors.push('publishedDate must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates inputs to the jurisdiction-aware connection navigator.
 */
export function validateNavigatorInput(input) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Navigator input must be an object.'] };
  }
  if (!input.stateId || typeof input.stateId !== 'string') {
    errors.push('Select a valid State or Union Territory.');
  }
  if (!isOneOf(input.tenancySituation, TENANCY_SITUATIONS)) {
    errors.push('Select a valid tenancy or occupancy situation.');
  }
  if (!isOneOf(input.areaType, AREA_TYPES)) {
    errors.push('Select a valid area type.');
  }
  if (!isOneOf(input.connectionScenario, CONNECTION_SCENARIOS)) {
    errors.push('Select a valid connection request scenario.');
  }
  if (input.referenceDate && !isValidIsoDate(input.referenceDate)) {
    errors.push('Reference date must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a privacy-safe local follow-up note (never stores application documents or IDs).
 */
export function validateFollowUpEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Entry must be an object.'] };
  }
  const label = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (label.length < 3) {
    errors.push('Enter a short non-personal label (at least 3 characters).');
  }
  if (label.length > 100) {
    errors.push('Short label must be 100 characters or fewer.');
  }
  if (!entry.stateId || typeof entry.stateId !== 'string') {
    errors.push('Select a valid State or Union Territory.');
  }
  if (!isOneOf(entry.tenancySituation, TENANCY_SITUATIONS)) {
    errors.push('Select a valid tenancy or occupancy situation.');
  }
  if (!isOneOf(entry.stage, FOLLOW_UP_STAGES)) {
    errors.push('Select a valid follow-up stage.');
  }
  if (entry.submittedDate && !isValidIsoDate(entry.submittedDate)) {
    errors.push('Date must be a valid YYYY-MM-DD calendar date.');
  }
  if (entry.nextFollowUpDate && !isValidIsoDate(entry.nextFollowUpDate)) {
    errors.push('Next follow-up date must be a valid YYYY-MM-DD calendar date.');
  }
  if (entry.noSensitiveDataConfirmed !== true) {
    errors.push(
      'Confirm that this note contains no Aadhaar, PAN, meter/account numbers, phone numbers, or uploaded documents.'
    );
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local source-gap, broken-link, or conflict correction draft.
 */
export function validateCorrectionDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: ['Correction draft must be an object.'] };
  }
  if (!isOneOf(draft.issueType, CORRECTION_ISSUE_TYPES)) {
    errors.push('Select a valid issue type.');
  }
  const note = typeof draft.note === 'string' ? draft.note.trim() : '';
  if (note.length < 10) {
    errors.push('Describe the missing, conflicting, or outdated detail (at least 10 characters).');
  }
  if (draft.officialUrl && !/^https:\/\/[^\s]+$/i.test(draft.officialUrl.trim())) {
    errors.push('Reference URL must start with https:// (leave blank if unavailable).');
  }
  return { valid: errors.length === 0, errors };
}

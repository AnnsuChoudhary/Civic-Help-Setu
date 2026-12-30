/**
 * @file schema.js
 * @description Strict validators and constants for the Public Health Scheme
 * Claim Rejection and Hospital Empanelment Dispute guide (#6934).
 */

export const SCHEMA_VERSION = '1.0.0';
export const RULE_VERSION = '2026.12.1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const STALE_THRESHOLD_DAYS = 180;
export const AGING_THRESHOLD_DAYS = 90;
export const MAX_LOCAL_RECORDS = 50;

export const ALLOWED_DATA_STATUSES = Object.freeze([
  'verified',
  'stale',
  'conflicting',
  'unavailable',
  'superseded',
  'unverified',
]);

export const ALLOWED_DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_edge_case',
  'local_draft_unverified',
]);

export const ALLOWED_AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'local_body',
  'quasi_judicial',
  'hospital_desk',
]);

export const ALLOWED_SCHEME_TIERS = Object.freeze([
  'pmjay',
  'state_scheme',
  'cghs',
  'echs',
  'esic',
  'local_body_health',
  'unsure',
]);

export const ALLOWED_DISPUTE_TYPES = Object.freeze([
  'claim_rejection',
  'preauth_denied',
  'out_of_pocket_overcharge',
  'cashless_refusal',
  'empanelment_dispute_beneficiary',
  'empanelment_dispute_provider',
  'portability_mismatch',
  'scheme_overlap_unsure',
]);

export const ALLOWED_LOCAL_CONTEXTS = Object.freeze([
  'district_hospital_sha',
  'urban_local_body',
  'rural_phc_chc',
  'private_empanelled',
  'provider_facility',
]);

export const ALLOWED_FOLLOW_UP_STAGES = Object.freeze([
  'draft_prepared',
  'hospital_desk_raised',
  'dgrc_submitted',
  'query_responded',
  'sgrc_escalated',
  'ngrc_or_cpgrams',
  'resolved_local_note',
  'closed_unverified',
]);

export const ALLOWED_CORRECTION_TYPES = Object.freeze([
  'broken_link',
  'outdated_rule',
  'conflicting_info',
  'missing_state_portal',
  'accessibility_issue',
  'privacy_concern',
]);

/**
 * Validates strict YYYY-MM-DD real calendar dates (rejects impossible dates
 * like 2026-02-30 or 2026-13-01).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1950 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Parses an ISO YYYY-MM-DD string into UTC midnight milliseconds or null.
 */
export function parseIsoDateUtc(value) {
  if (!isValidIsoDate(value)) return null;
  const [y, m, d] = value.trim().split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Validates an official source entry structure.
 */
export function validateSourceEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!entry.id || typeof entry.id !== 'string' || !entry.id.trim()) {
    errors.push('Source id is required.');
  }
  if (!entry.title || typeof entry.title !== 'string' || entry.title.trim().length < 3) {
    errors.push('Source title must be at least 3 characters.');
  }
  if (!entry.authority || typeof entry.authority !== 'string' || !entry.authority.trim()) {
    errors.push('Authority name is required.');
  }
  if (!ALLOWED_AUTHORITY_LEVELS.includes(entry.level)) {
    errors.push('Authority level is invalid.');
  }
  if (!entry.geography || typeof entry.geography !== 'string' || !entry.geography.trim()) {
    errors.push('Geography scope is required.');
  }
  if (!entry.ruleVersion || typeof entry.ruleVersion !== 'string' || !entry.ruleVersion.trim()) {
    errors.push('Rule version is required.');
  }
  if (!ALLOWED_DATA_KINDS.includes(entry.dataKind)) {
    errors.push('Data kind is invalid.');
  }
  if (!ALLOWED_DATA_STATUSES.includes(entry.dataStatus)) {
    errors.push('Data status is invalid.');
  }
  if (entry.url && typeof entry.url === 'string' && entry.url.trim()) {
    if (!/^https:\/\/[^\s]+$/i.test(entry.url.trim())) {
      errors.push('Source URL must use HTTPS.');
    }
  } else if (entry.dataStatus !== 'unavailable') {
    errors.push('HTTPS URL is required unless status is unavailable.');
  }
  if (entry.lastVerifiedDate && !isValidIsoDate(entry.lastVerifiedDate)) {
    errors.push('Last verified date must be a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates jurisdiction router inputs.
 */
export function validateRouteInput(input, validStateIds = []) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Routing input is required.'] };
  }
  if (!input.stateId || typeof input.stateId !== 'string') {
    errors.push('Please select a state or Union Territory.');
  } else if (validStateIds.length > 0 && !validStateIds.includes(input.stateId)) {
    errors.push('Selected state or Union Territory is not recognized.');
  }
  if (!ALLOWED_SCHEME_TIERS.includes(input.schemeTier)) {
    errors.push('Please select a valid health scheme category.');
  }
  if (!ALLOWED_DISPUTE_TYPES.includes(input.disputeType)) {
    errors.push('Please select a valid dispute type.');
  }
  if (!ALLOWED_LOCAL_CONTEXTS.includes(input.localContext)) {
    errors.push('Please select a valid care / facility context.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local-only follow-up log entry.
 */
export function validateFollowUpEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Follow-up entry must be an object.'] };
  }
  const label = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (label.length < 3) {
    errors.push('Short label must be at least 3 characters (do not include patient names).');
  }
  if (label.length > 100) {
    errors.push('Short label must be 100 characters or fewer.');
  }
  if (!ALLOWED_DISPUTE_TYPES.includes(entry.disputeType)) {
    errors.push('Select a valid dispute type.');
  }
  if (!ALLOWED_SCHEME_TIERS.includes(entry.schemeTier)) {
    errors.push('Select a valid scheme tier.');
  }
  if (!ALLOWED_FOLLOW_UP_STAGES.includes(entry.stage)) {
    errors.push('Select a valid process stage.');
  }
  if (entry.eventDate && !isValidIsoDate(entry.eventDate)) {
    errors.push('Event date must be a valid YYYY-MM-DD date.');
  }
  if (entry.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.push('Next review date must be a valid YYYY-MM-DD date.');
  }
  if (
    entry.eventDate &&
    entry.nextReviewDate &&
    isValidIsoDate(entry.eventDate) &&
    isValidIsoDate(entry.nextReviewDate) &&
    parseIsoDateUtc(entry.nextReviewDate) < parseIsoDateUtc(entry.eventDate)
  ) {
    errors.push('Next review date cannot be earlier than the event date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a sanitized source-correction report draft.
 */
export function validateCorrectionInput(input) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Correction details are required.'] };
  }
  if (!ALLOWED_CORRECTION_TYPES.includes(input.issueType)) {
    errors.push('Please select an issue type.');
  }
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length < 10) {
    errors.push('Description must be at least 10 characters (exclude personal or medical data).');
  }
  if (input.suggestedUrl && typeof input.suggestedUrl === 'string' && input.suggestedUrl.trim()) {
    if (!/^https:\/\/[^\s]+$/i.test(input.suggestedUrl.trim())) {
      errors.push('Suggested official URL must start with https://.');
    }
  }
  if (input.verifiedOn && !isValidIsoDate(input.verifiedOn)) {
    errors.push('Date checked must be a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * @file schema.js
 * @description Validation constants, strict calendar ISO date validation, and
 * input validators for the Ambulance Service Access, Referral Transfer and
 * Complaint Navigator (#6933).
 */

import { safeHttpsUrl } from './privacy.js';

export const SCHEMA_VERSION = 1;
export const RULE_VERSION = '2026.12.1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_THRESHOLD_DAYS = 90;
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_LOCAL_RECORDS = 50;

export const SERVICE_TIERS = [
  'emergency_108_112',
  'maternal_infant_102',
  'inter_facility_referral',
  'private_or_paid',
  'municipal_fleet',
];

export const ISSUE_TYPES = [
  'no_dispatch_or_delay',
  'refusal_or_denial',
  'referral_transfer_gap',
  'overcharging_or_cash_demand',
  'staff_conduct_or_equipment',
  'wrong_drop_or_routing',
];

export const LOCAL_CONTEXTS = [
  'rural_phc_chc',
  'district_hospital',
  'urban_municipal',
  'private_hospital',
  'highway_or_transit',
];

export const TRACKING_STAGES = [
  'draft_prepared',
  'submitted_to_operator',
  'escalated_district_cmo',
  'escalated_state_nhm',
  'escalated_portal_or_commission',
  'resolved_or_closed',
];

export const GEOGRAPHY_LEVELS = ['central', 'state', 'district', 'local_body'];

export const DATA_KINDS = [
  'official_reference',
  'illustrative_edge_case',
  'local_draft_unverified',
];

export const CORRECTION_CATEGORIES = [
  'stale_source',
  'broken_or_moved_url',
  'helpline_or_operator_change',
  'jurisdiction_mismatch',
  'tariff_or_rule_update',
  'accessibility_or_copy',
];

export const FRESHNESS_STATUSES = [
  'fresh',
  'aging',
  'stale',
  'future_dated',
  'unverified',
  'conflicting',
  'unavailable',
  'superseded',
];

/**
 * Validates strict YYYY-MM-DD real calendar dates (rejects 2026-02-30, etc.).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [year, month, day] = trimmed.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Computes whole calendar-day difference (referenceDate - dateStr).
 */
export function daysBetweenIsoDates(dateStr, referenceDate) {
  if (!isValidIsoDate(dateStr) || !isValidIsoDate(referenceDate)) return null;
  const [y1, m1, d1] = dateStr.split('-').map(Number);
  const [y2, m2, d2] = referenceDate.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

/**
 * Validates a catalog source record's structural integrity and provenance metadata.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') errors.push('Missing source id.');
  if (!source.title || typeof source.title !== 'string') errors.push('Missing source title.');
  if (!source.authority || typeof source.authority !== 'string') errors.push('Missing authority name.');
  if (!source.geography || typeof source.geography !== 'string') errors.push('Missing geography.');
  if (!GEOGRAPHY_LEVELS.includes(source.level)) errors.push('Invalid geography level.');
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') errors.push('Missing ruleVersion.');
  if (!DATA_KINDS.includes(source.dataKind)) errors.push('Invalid dataKind.');
  if (source.lastVerifiedDate !== null && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD date or null.');
  }
  if (source.status !== 'unavailable' && source.url) {
    if (!safeHttpsUrl(source.url)) {
      errors.push('Active source URL must use https:// with no embedded credentials.');
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates user decision-flow routing input.
 */
export function validateRouteInput(input, validStateIds = []) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Routing selections are missing.'] };
  }
  if (validStateIds.length > 0 && !validStateIds.includes(input.stateId)) {
    errors.push('Select a valid State or Union Territory.');
  }
  if (!SERVICE_TIERS.includes(input.serviceTier)) {
    errors.push('Select a valid ambulance service type.');
  }
  if (!ISSUE_TYPES.includes(input.issueType)) {
    errors.push('Select a valid issue or request type.');
  }
  if (!LOCAL_CONTEXTS.includes(input.localContext)) {
    errors.push('Select a valid pickup or hospital context.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local follow-up log entry before storage.
 */
export function validateFollowUpEntry(entry, validStateIds = []) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Entry data is missing.'] };
  }
  const label = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (label.length < 3) {
    errors.push('Enter a short non-personal label (at least 3 characters).');
  }
  if (label.length > 100) {
    errors.push('Short label must be 100 characters or fewer.');
  }
  if (validStateIds.length > 0 && !validStateIds.includes(entry.stateId)) {
    errors.push('Select a valid State or Union Territory.');
  }
  if (!SERVICE_TIERS.includes(entry.serviceTier)) {
    errors.push('Select a valid ambulance service type.');
  }
  if (!ISSUE_TYPES.includes(entry.issueType)) {
    errors.push('Select a valid issue type.');
  }
  if (!LOCAL_CONTEXTS.includes(entry.localContext)) {
    errors.push('Select a valid pickup/facility context.');
  }
  if (!TRACKING_STAGES.includes(entry.stage)) {
    errors.push('Select a valid follow-up stage.');
  }
  if (!isValidIsoDate(entry.eventDate)) {
    errors.push('Enter a valid incident date (YYYY-MM-DD).');
  }
  if (entry.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.push('Next follow-up date must be blank or a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a privacy-safe source correction report draft.
 */
export function validateCorrectionReport(report) {
  const errors = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, errors: ['Correction report is missing.'] };
  }
  if (!CORRECTION_CATEGORIES.includes(report.category)) {
    errors.push('Select a valid correction category.');
  }
  const summary = typeof report.summary === 'string' ? report.summary.trim() : '';
  if (summary.length < 10) {
    errors.push('Describe the issue or outdated rule in at least 10 characters.');
  }
  const suggestedUrl = typeof report.suggestedUrl === 'string' ? report.suggestedUrl.trim() : '';
  if (suggestedUrl && !safeHttpsUrl(suggestedUrl)) {
    errors.push('Suggested official URL must start with https:// and contain no credentials.');
  }
  if (report.observedDate && !isValidIsoDate(report.observedDate)) {
    errors.push('Observed date must be blank or a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

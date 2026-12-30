/**
 * @file schema.js
 * @description Schema constants, scope boundaries, strict real-calendar ISO
 * date validation, and data validators for Public Hospital Patient Rights,
 * Medical Records and Referral Escalation (#6930).
 */

export const SCHEMA_VERSION = '1.0.0';
export const RULE_VERSION = '2026.12.1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_THRESHOLD_DAYS = 90;
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_CASE_LOG_ENTRIES = 50;

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  central: 'Central / Union Government',
  state: 'State / UT Government',
  district: 'District Authority',
  local: 'Local Body / Facility Administration',
});

export const DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_edge_case',
]);

export const RECORD_PROVENANCE_TYPES = Object.freeze({
  USER_ENTERED: 'user_entered_local_only',
  ILLUSTRATIVE_SAMPLE: 'illustrative_sample',
});

export const FRESHNESS_STATUSES = Object.freeze([
  'fresh',
  'aging',
  'stale',
  'future_dated',
  'unverified',
  'conflicting',
  'unavailable',
  'superseded',
]);

export const HOSPITAL_TIERS = Object.freeze([
  'district_hospital',
  'medical_college_tertiary',
  'chc_phc_subcentre',
  'municipal_corporation_hospital',
  'central_autonomous',
  'cantonment_board_hospital',
]);

export const ISSUE_CATEGORIES = Object.freeze([
  'rights_violation',
  'medical_records_delay',
  'referral_transfer',
  'billing_free_care',
  'consent_second_opinion',
  'grievance_escalation',
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  'municipal_corporation',
  'municipality_nagar_panchayat',
  'gram_panchayat_rural',
  'cantonment_board',
]);

export const RECORD_REQUEST_TYPES = Object.freeze([
  'indoor_ipd_case_papers',
  'discharge_summary',
  'opd_prescription_reports',
  'mlc_or_postmortem_info',
  'referral_transfer_note',
  'billing_itemised_statement',
]);

export const CASE_LOG_STATUSES = Object.freeze([
  'preparing_documents',
  'requested_at_hospital_desk',
  'awaiting_written_response',
  'escalated_externally_unverified',
  'referral_transfer_logged',
  'closed_locally',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'broken_link',
  'outdated_rule',
  'missing_state_profile',
  'conflicting_source',
  'accessibility_or_translation',
  'other_factual_gap',
]);

export const SCOPE_BOUNDARIES = Object.freeze([
  'Civic Help Setu is an independent information and navigation aid only — not a government agency, hospital authority, or health regulator.',
  'It does not deliver healthcare, approve medical record requests, arrange hospital beds or referrals, submit official grievances, or track government case status.',
  'It does not make legal determinations (such as negligence, liability, or statutory violation), provide clinical advice, or guarantee any outcome.',
  'It is not an emergency dispatch system. For life-threatening emergencies, call 112 (or 108 ambulance) or go directly to the nearest emergency department immediately.',
  'Document preparation covers safe organization of resident-held copies and written requests only — never covert recording, trespass, or obstructing clinical care.',
]);

/**
 * Validates that a string is a strictly real calendar date in YYYY-MM-DD format
 * (e.g. rejects '2026-02-30' and '2026-13-01').
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Returns whole calendar days from fromIso to toIso (positive when toIso is later).
 * Returns null if either input is not a valid ISO date.
 */
export function diffIsoDays(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const [y1, m1, d1] = fromIso.trim().split('-').map(Number);
  const [y2, m2, d2] = toIso.trim().split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86_400_000);
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') {
    errors.push('Missing source id.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push('Missing source title.');
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push('Missing governing authority.');
  }
  if (!Object.prototype.hasOwnProperty.call(GOVERNANCE_TIER_LABELS, source.tier)) {
    errors.push('Invalid governance tier.');
  }
  if (!source.geography || typeof source.geography !== 'string') {
    errors.push('Missing geography scope.');
  }
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') {
    errors.push('Missing ruleVersion.');
  }
  if (!DATA_KINDS.includes(source.dataKind)) {
    errors.push('Invalid dataKind.');
  }
  if (source.lastVerified !== null && source.lastVerified !== '' && !isValidIsoDate(source.lastVerified)) {
    errors.push('lastVerified must be a valid YYYY-MM-DD date or null.');
  }
  if (source.statusOverride && !FRESHNESS_STATUSES.includes(source.statusOverride)) {
    errors.push('Invalid statusOverride.');
  }
  if (source.url !== null && source.url !== '' && (typeof source.url !== 'string' || !source.url.startsWith('https://'))) {
    errors.push('Official source URL must use HTTPS or be empty.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateDecisionInput(input) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Decision input must be an object.'] };
  }
  if (!input.stateId || typeof input.stateId !== 'string') {
    errors.push('Select a State or Union Territory.');
  }
  if (!HOSPITAL_TIERS.includes(input.hospitalTier)) {
    errors.push('Select a valid public hospital / facility type.');
  }
  if (!ISSUE_CATEGORIES.includes(input.issueCategory)) {
    errors.push('Select a valid issue category.');
  }
  if (!LOCAL_BODY_TYPES.includes(input.localBodyType)) {
    errors.push('Select a valid local-body / geographic context.');
  }
  if (input.referenceDate && !isValidIsoDate(input.referenceDate)) {
    errors.push('Reference date must be a valid calendar date (YYYY-MM-DD).');
  }
  return { valid: errors.length === 0, errors };
}

export function validateCaseLogEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Entry must be an object.'] };
  }
  if (!entry.id || typeof entry.id !== 'string') {
    errors.push('Missing entry id.');
  }
  if (!entry.shortLabel || typeof entry.shortLabel !== 'string' || entry.shortLabel.trim().length < 3) {
    errors.push('Short label must be at least 3 characters (avoid personal or patient details).');
  }
  if (!entry.stateId || typeof entry.stateId !== 'string') {
    errors.push('Missing stateId.');
  }
  if (!HOSPITAL_TIERS.includes(entry.hospitalTier)) {
    errors.push('Invalid hospitalTier.');
  }
  if (!ISSUE_CATEGORIES.includes(entry.issueCategory)) {
    errors.push('Invalid issueCategory.');
  }
  if (!LOCAL_BODY_TYPES.includes(entry.localBodyType)) {
    errors.push('Invalid localBodyType.');
  }
  if (!CASE_LOG_STATUSES.includes(entry.statusId)) {
    errors.push('Invalid statusId.');
  }
  if (!isValidIsoDate(entry.eventDate)) {
    errors.push('Event date must be a valid YYYY-MM-DD date.');
  }
  if (entry.followUpDate && !isValidIsoDate(entry.followUpDate)) {
    errors.push('Follow-up date must be blank or a valid YYYY-MM-DD date.');
  }
  if (entry.officiallyConfirmed === true) {
    errors.push('Local entries cannot be marked as officially confirmed by Civic Help Setu.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateCorrectionReport(report) {
  const errors = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, errors: ['Report must be an object.'] };
  }
  if (!CORRECTION_ISSUE_TYPES.includes(report.issueType)) {
    errors.push('Select a valid correction issue type.');
  }
  if (!report.summary || typeof report.summary !== 'string' || report.summary.trim().length < 10) {
    errors.push('Provide at least 10 characters describing the factual gap (no personal or health data).');
  }
  if (report.suggestedOfficialUrl && (typeof report.suggestedOfficialUrl !== 'string' || !report.suggestedOfficialUrl.startsWith('https://'))) {
    errors.push('Suggested official URL must start with https://.');
  }
  return { valid: errors.length === 0, errors };
}

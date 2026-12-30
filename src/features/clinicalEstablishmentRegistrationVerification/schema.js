/**
 * @file schema.js
 * @description Schema constants, domain boundaries, real calendar ISO date
 * validation, and strict validators for Clinical Establishment Registration
 * Verification and Complaint Evidence (#6931).
 */

export const SCHEMA_VERSION = '1.0.0';
export const RULE_VERSION = '2026.12.1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_THRESHOLD_DAYS = 90;
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_EVIDENCE_ENTRIES = 50;

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  central: 'Central / Union Government',
  state: 'State / UT Government',
  district: 'District Authority',
  local: 'Local Body (ULB / Rural / Cantonment)',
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

export const FACILITY_TYPES = Object.freeze([
  'hospital_nursing_home',
  'outpatient_clinic',
  'diagnostic_lab_imaging',
  'ayush_centre',
  'dental_daycare',
  'central_govt_cantt',
]);

export const ISSUE_CATEGORIES = Object.freeze([
  'verify_registration',
  'missing_rate_display',
  'suspected_unregistered',
  'billing_receipt_dispute',
  'qualification_scope_concern',
  'record_evidence_prep',
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  'municipal_corporation',
  'municipality_nagar_panchayat',
  'gram_panchayat_rural',
  'cantonment_board',
]);

export const EVIDENCE_STATUSES = Object.freeze([
  'preparing_evidence',
  'checked_official_portal',
  'ready_to_file_externally',
  'filed_externally_unverified',
  'response_awaited',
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
  'Civic Help Setu is an independent information and navigation aid only — not a government agency or licensing authority.',
  'It does not verify live clinical establishment registration status, issue or cancel licences, or submit complaints.',
  'It does not make legal determinations of negligence, fraud, or statutory violation, nor guarantee inspection outcomes.',
  'It does not provide medical advice, diagnosis, or emergency dispatch. For life-threatening emergencies, call 112 (or 108 ambulance) or go to the nearest emergency department immediately.',
  'Complaint evidence guidance covers safe organization of resident-held documents only — never covert recording, trespass, or interference with patient care.',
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
  if (year < 1990 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Computes whole calendar days from `fromIso` to `toIso` using UTC midnight.
 * Returns null if either input is not a valid ISO date.
 */
export function diffIsoDays(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * Validates a source catalog record's structure and provenance fields.
 */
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
    errors.push('Source authority is required.');
  }
  if (!source.geography || typeof source.geography !== 'string') {
    errors.push('Source geography is required.');
  }
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') {
    errors.push('Source ruleVersion is required.');
  }
  if (!DATA_KINDS.includes(source.dataKind)) {
    errors.push('Source dataKind must be official_reference or illustrative_edge_case.');
  }
  if (source.lastVerifiedDate && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('Source lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates guided workflow decision inputs.
 */
export function validateDecisionInput(input, validStateIds = []) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Decision input must be an object.'] };
  }
  if (
    !input.stateId ||
    (validStateIds.length > 0 && !validStateIds.includes(input.stateId))
  ) {
    errors.push('Select a valid State or Union Territory (or Other State / UT fallback).');
  }
  if (!FACILITY_TYPES.includes(input.facilityType)) {
    errors.push('Select a valid clinical establishment type.');
  }
  if (!ISSUE_CATEGORIES.includes(input.issueCategory)) {
    errors.push('Select a valid verification or complaint evidence topic.');
  }
  if (!LOCAL_BODY_TYPES.includes(input.localBodyType)) {
    errors.push('Select a valid local body area type.');
  }
  if (!isValidIsoDate(input.observedDate)) {
    errors.push('Enter a valid observation date in YYYY-MM-DD format.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local resident evidence / follow-up log entry.
 */
export function validateEvidenceEntry(entry) {
  const errors = {};
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: { form: 'Entry must be an object.' } };
  }
  const label = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (label.length < 4 || label.length > 140) {
    errors.shortLabel = 'Provide a brief label (4–140 characters) without patient names or IDs.';
  }
  if (!entry.stateId || typeof entry.stateId !== 'string') {
    errors.stateId = 'Select a State/UT.';
  }
  if (!FACILITY_TYPES.includes(entry.facilityType)) {
    errors.facilityType = 'Select a valid establishment type.';
  }
  if (!ISSUE_CATEGORIES.includes(entry.issueCategory)) {
    errors.issueCategory = 'Select a valid issue category.';
  }
  if (!LOCAL_BODY_TYPES.includes(entry.localBodyType)) {
    errors.localBodyType = 'Select a valid local body type.';
  }
  if (!EVIDENCE_STATUSES.includes(entry.statusId)) {
    errors.statusId = 'Select a valid local tracking status.';
  }
  if (!isValidIsoDate(entry.observedDate)) {
    errors.observedDate = 'Enter a real calendar date (YYYY-MM-DD).';
  }
  if (entry.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.nextReviewDate = 'Leave blank or enter a real calendar date (YYYY-MM-DD).';
  }
  if (
    entry.nextReviewDate &&
    isValidIsoDate(entry.observedDate) &&
    isValidIsoDate(entry.nextReviewDate) &&
    diffIsoDays(entry.observedDate, entry.nextReviewDate) < 0
  ) {
    errors.nextReviewDate = 'Next review date cannot be earlier than the observation date.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validates a privacy-sanitized correction / data-gap report draft.
 */
export function validateCorrectionReport(report) {
  const errors = {};
  if (!report || typeof report !== 'object') {
    return { valid: false, errors: { form: 'Report must be an object.' } };
  }
  if (!CORRECTION_ISSUE_TYPES.includes(report.issueType)) {
    errors.issueType = 'Select the type of source gap or issue.';
  }
  const summary = typeof report.summary === 'string' ? report.summary.trim() : '';
  if (summary.length < 10 || summary.length > 500) {
    errors.summary = 'Describe the factual gap in 10–500 characters (without personal data).';
  }
  const suggestedUrl =
    typeof report.suggestedUrl === 'string' ? report.suggestedUrl.trim() : '';
  if (suggestedUrl) {
    if (!suggestedUrl.startsWith('https://')) {
      errors.suggestedUrl = 'Suggested official URL must start with https://.';
    } else {
      try {
        const parsed = new URL(suggestedUrl);
        if (parsed.username || parsed.password || !parsed.hostname.includes('.')) {
          errors.suggestedUrl = 'Enter a clean official HTTPS URL without credentials.';
        }
      } catch {
        errors.suggestedUrl = 'Enter a valid HTTPS URL.';
      }
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

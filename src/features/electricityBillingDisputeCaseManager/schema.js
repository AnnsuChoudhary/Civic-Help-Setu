/**
 * @file schema.js
 * @description Constants, enums, and strict validators for the Electricity
 * Billing Dispute and Meter Testing Case Manager (#7283).
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_LOCAL_RECORDS = 50;

export const DISPUTE_TYPES = Object.freeze([
  'abnormal_bill',
  'defective_meter',
  'security_deposit',
  'disconnection_notice',
  'grievance_escalation',
  'unauthorised_use_sec126',
  'theft_allegation_sec135',
]);

export const METER_TYPES = Object.freeze([
  'postpaid_electronic',
  'smart_postpaid',
  'prepaid_smart',
  'electromechanical_or_legacy',
  'unknown_meter',
]);

export const READING_TYPES = Object.freeze([
  'actual',
  'estimated_or_provisional',
  'door_locked',
  'average_billed',
  'missing_on_bill',
]);

export const CONSUMER_CATEGORIES = Object.freeze([
  'domestic',
  'commercial_lt',
  'agricultural',
  'industrial_lt_ht',
  'unknown_category',
]);

export const RULE_LAYERS = Object.freeze([
  'central_act',
  'central_rules',
  'supreme_court_precedent',
  'state_regulation',
  'utility_portal',
  'illustrative_edge_case',
]);

export const DATA_STATUSES = Object.freeze([
  'verified',
  'partial',
  'stale',
  'expired',
  'missing',
  'conflicting',
  'unavailable',
  'superseded',
]);

export const DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_edge_case',
  'local_case_note',
]);

export const CASE_STAGES = Object.freeze([
  'bill_review_draft',
  'utility_complaint_filed',
  'check_meter_or_test_pending',
  'cgrf_petition_pending',
  'ombudsman_appeal_pending',
  'sec127_appeal_pending',
  'special_court_track',
  'resolved_or_closed',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'broken_official_link',
  'outdated_regulation_or_deadline',
  'wrong_discom_or_cgrf_routing',
  'missing_state_profile',
  'conflicting_rule_value',
  'accessibility_or_clarity_issue',
]);

export const ARREAR_CONTINUITY_OPTIONS = Object.freeze([
  'not_applicable',
  'continuously_shown',
  'not_continuously_shown',
  'unknown',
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
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Validates that a URL uses HTTPS strictly with no embedded credentials.
 */
export function isValidHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates a non-negative finite number string or number (returns null when blank).
 */
export function parseOptionalNonNegativeNumber(raw) {
  if (raw === null || raw === undefined) return { value: null, valid: true };
  const text = String(raw).trim();
  if (text === '') return { value: null, valid: true };
  const num = Number(text);
  if (!Number.isFinite(num) || num < 0 || num > 100000000) {
    return { value: null, valid: false };
  }
  return { value: num, valid: true };
}

/**
 * Validates bill-comparison inputs and returns field-level errors without inventing values.
 */
export function validateBillComparisonInput(input = {}) {
  const errors = {};

  const currentAmount = parseOptionalNonNegativeNumber(input.currentBillAmount);
  if (!currentAmount.valid) {
    errors.currentBillAmount = 'Enter a valid non-negative bill amount (numbers only).';
  }

  const currentUnits = parseOptionalNonNegativeNumber(input.currentUnitsKwh);
  if (!currentUnits.valid) {
    errors.currentUnitsKwh = 'Enter valid non-negative units (kWh).';
  }

  const cycleDays = parseOptionalNonNegativeNumber(input.billingCycleDays);
  if (!cycleDays.valid || (cycleDays.value !== null && (cycleDays.value < 1 || cycleDays.value > 400))) {
    errors.billingCycleDays = 'Billing cycle days must be between 1 and 400.';
  }

  if (input.readingType && !READING_TYPES.includes(input.readingType)) {
    errors.readingType = 'Select a recognised reading type.';
  }

  const histRaw = Array.isArray(input.previousMonthlyAmounts) ? input.previousMonthlyAmounts : [];
  const histUnitsRaw = Array.isArray(input.previousMonthlyUnits) ? input.previousMonthlyUnits : [];

  histRaw.slice(0, 6).forEach((val, idx) => {
    const parsed = parseOptionalNonNegativeNumber(val);
    if (!parsed.valid) {
      errors[`previousMonthlyAmounts_${idx}`] = `Month ${idx + 1} paid amount must be a non-negative number.`;
    }
  });

  histUnitsRaw.slice(0, 6).forEach((val, idx) => {
    const parsed = parseOptionalNonNegativeNumber(val);
    if (!parsed.valid) {
      errors[`previousMonthlyUnits_${idx}`] = `Month ${idx + 1} units must be a non-negative number.`;
    }
  });

  if (input.arrearFirstDueDate && !isValidIsoDate(input.arrearFirstDueDate)) {
    errors.arrearFirstDueDate = 'Enter a valid arrear first-due date (YYYY-MM-DD).';
  }

  if (input.noticeReceivedDate && !isValidIsoDate(input.noticeReceivedDate)) {
    errors.noticeReceivedDate = 'Enter a valid disconnection notice date (YYYY-MM-DD).';
  }

  if (input.proposedDisconnectionDate && !isValidIsoDate(input.proposedDisconnectionDate)) {
    errors.proposedDisconnectionDate = 'Enter a valid proposed disconnection date (YYYY-MM-DD).';
  }

  if (
    input.noticeReceivedDate &&
    input.proposedDisconnectionDate &&
    isValidIsoDate(input.noticeReceivedDate) &&
    isValidIsoDate(input.proposedDisconnectionDate) &&
    input.proposedDisconnectionDate < input.noticeReceivedDate
  ) {
    errors.proposedDisconnectionDate = 'Proposed disconnection date cannot be before notice date.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates a local follow-up case note entry.
 */
export function validateCaseLogEntry(entry = {}) {
  const errors = {};
  const title = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (title.length < 3 || title.length > 100) {
    errors.shortLabel = 'Enter a short label between 3 and 100 characters (no personal details).';
  }
  if (!DISPUTE_TYPES.includes(entry.disputeType)) {
    errors.disputeType = 'Select a valid dispute type.';
  }
  if (!CASE_STAGES.includes(entry.stage)) {
    errors.stage = 'Select a valid case stage.';
  }
  if (!isValidIsoDate(entry.triggerDate)) {
    errors.triggerDate = 'Enter a valid complaint or notice date (YYYY-MM-DD).';
  }
  if (entry.nextDeadlineDate && !isValidIsoDate(entry.nextDeadlineDate)) {
    errors.nextDeadlineDate = 'Next review date must be a valid YYYY-MM-DD date or left blank.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates a source correction / data-gap draft.
 */
export function validateCorrectionDraft(draft = {}) {
  const errors = {};
  if (!CORRECTION_ISSUE_TYPES.includes(draft.issueType)) {
    errors.issueType = 'Select an issue type.';
  }
  const summary = typeof draft.summary === 'string' ? draft.summary.trim() : '';
  if (summary.length < 10 || summary.length > 500) {
    errors.summary = 'Provide a summary between 10 and 500 characters.';
  }
  if (draft.officialReferenceUrl && !isValidHttpsUrl(draft.officialReferenceUrl)) {
    errors.officialReferenceUrl = 'Provide an https:// official URL or leave blank.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates an entry from OFFICIAL_SOURCES catalog for contract tests.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') return ['Source must be an object'];
  if (!source.id || typeof source.id !== 'string') errors.push('Missing id');
  if (!source.title || typeof source.title !== 'string') errors.push('Missing title');
  if (!source.authority || typeof source.authority !== 'string') errors.push('Missing authority');
  if (!RULE_LAYERS.includes(source.ruleLayer)) errors.push(`Invalid ruleLayer: ${source.ruleLayer}`);
  if (!DATA_STATUSES.includes(source.dataStatus)) errors.push(`Invalid dataStatus: ${source.dataStatus}`);
  if (!DATA_KINDS.includes(source.dataKind)) errors.push(`Invalid dataKind: ${source.dataKind}`);

  if (source.sourceUrl !== null && !isValidHttpsUrl(source.sourceUrl)) {
    errors.push(`sourceUrl must be https:// or null, got: ${source.sourceUrl}`);
  }
  if (source.dataStatus === 'unavailable' && source.sourceUrl !== null) {
    errors.push('Unavailable source records must set sourceUrl to null');
  }
  if (source.lastVerifiedDate !== null && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push(`Invalid lastVerifiedDate: ${source.lastVerifiedDate}`);
  }
  if (source.publishedDate !== null && !isValidIsoDate(source.publishedDate)) {
    errors.push(`Invalid publishedDate: ${source.publishedDate}`);
  }
  return errors;
}

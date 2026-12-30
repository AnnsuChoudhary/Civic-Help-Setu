/**
 * @file schema.js
 * @description Strict validators and constants for the Food Safety Complaint
 * Investigation and FSSAI Licence Verification Guide (#6935).
 */

export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const STALE_THRESHOLD_DAYS = 180;

export const ALLOWED_SOURCE_STATUSES = Object.freeze([
  'active',
  'stale',
  'unavailable',
  'conflicting',
  'expired',
  'superseded',
]);

export const ALLOWED_DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_edge_case',
  'local_draft_unverified',
]);

export const ALLOWED_JURISDICTION_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'local_body',
]);

export const ALLOWED_FOLLOWUP_STAGES = Object.freeze([
  'draft_prepared',
  'submitted_official_portal',
  'do_scrutiny',
  'fso_inspection_sample',
  'lab_analysis_pending',
  'adjudication_or_court',
  'appeal_fsat',
  'closed_archived',
]);

export const ALLOWED_CORRECTION_TYPES = Object.freeze([
  'broken_or_moved_link',
  'authority_mismatch',
  'state_portal_outdated',
  'conflicting_guidance',
  'missing_state_or_local_info',
  'accessibility_or_translation',
  'other',
]);

/**
 * Validates strict ISO calendar date strings (YYYY-MM-DD) and prevents
 * impossible dates such as 2026-02-31.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1950 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates an official source entry before rendering or maintenance checks.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') {
    errors.push('Missing source id.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push('Missing source title.');
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push('Missing responsible authority.');
  }
  if (!source.geography || typeof source.geography !== 'string') {
    errors.push('Missing geography label.');
  }
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') {
    errors.push('Missing ruleVersion.');
  }
  if (!ALLOWED_SOURCE_STATUSES.includes(source.dataStatus)) {
    errors.push(`Unsupported dataStatus: ${String(source.dataStatus)}`);
  }
  if (!ALLOWED_DATA_KINDS.includes(source.dataKind)) {
    errors.push(`Unsupported dataKind: ${String(source.dataKind)}`);
  }
  if (source.url && typeof source.url === 'string' && !source.url.startsWith('https://')) {
    errors.push('Source URL must use HTTPS.');
  }
  if (source.lastVerifiedDate !== null && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be null or a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates input to the local FSSAI 14-digit structural format checker.
 * Accepts strings containing optional spaces/hyphens for user comfort, while
 * rejecting unsafe lengths or empty values cleanly.
 */
export function validateFssaiInput(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return { valid: false, reason: 'empty', message: 'Enter a 14-digit FSSAI licence or registration number to inspect its structure.' };
  }
  const str = String(rawValue).trim();
  if (!str) {
    return { valid: false, reason: 'empty', message: 'Enter a 14-digit FSSAI licence or registration number to inspect its structure.' };
  }
  if (str.length > 40) {
    return { valid: false, reason: 'too_long', message: 'Input is too long. Enter only the 14-digit public business number.' };
  }
  return { valid: true, raw: str };
}

/**
 * Validates a follow-up entry saved strictly in the user's browser.
 */
export function validateFollowUpDraft(entry) {
  const errors = {};
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: { form: 'Follow-up entry must be an object.' } };
  }
  const label = typeof entry.shortLabel === 'string' ? entry.shortLabel.trim() : '';
  if (label.length < 3) {
    errors.shortLabel = 'Provide a short non-personal label (at least 3 characters), e.g., "Packaged milk near station".';
  }
  if (label.length > 100) {
    errors.shortLabel = 'Keep the short label under 100 characters.';
  }
  if (entry.observedDate && !isValidIsoDate(entry.observedDate)) {
    errors.observedDate = 'Use a valid calendar date (YYYY-MM-DD).';
  }
  if (entry.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.nextReviewDate = 'Use a valid calendar date (YYYY-MM-DD).';
  }
  if (
    entry.observedDate &&
    entry.nextReviewDate &&
    isValidIsoDate(entry.observedDate) &&
    isValidIsoDate(entry.nextReviewDate) &&
    entry.nextReviewDate < entry.observedDate
  ) {
    errors.nextReviewDate = 'Next review date cannot be earlier than the observation date.';
  }
  if (entry.stage && !ALLOWED_FOLLOWUP_STAGES.includes(entry.stage)) {
    errors.stage = 'Select a valid process stage.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validates a source-correction / gap report draft.
 */
export function validateCorrectionDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Correction draft must be an object.' } };
  }
  if (!ALLOWED_CORRECTION_TYPES.includes(draft.correctionType)) {
    errors.correctionType = 'Select a valid correction category.';
  }
  const summary = typeof draft.summary === 'string' ? draft.summary.trim() : '';
  if (summary.length < 10) {
    errors.summary = 'Describe the issue or missing information in at least 10 characters (without personal data).';
  }
  if (draft.suggestedUrl && String(draft.suggestedUrl).trim()) {
    const candidate = String(draft.suggestedUrl).trim();
    if (!candidate.startsWith('https://')) {
      errors.suggestedUrl = 'Suggested official links must start with https://';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

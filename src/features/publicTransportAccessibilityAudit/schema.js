/**
 * @file schema.js
 * @description Constants, enums, and strict validators for the Public
 * Transport Accessibility Audit and Complaint Workflow (#7285).
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const STALE_THRESHOLD_DAYS = 180;
export const MAX_LOCAL_RECORDS = 50;
export const MAX_EVIDENCE_ITEMS = 12;

export const GOVERNANCE_TIERS = Object.freeze([
  'national',
  'railway_zone',
  'state',
  'metro_or_city_operator',
  'municipal_local_body',
]);

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  national: 'National Statutory Body (DEPwD / CCPD / CPGRAMS)',
  railway_zone: 'Indian Railways Zone / Division (RailMadad 139)',
  state: 'State Transport Department / State Commissioner (SCPD)',
  metro_or_city_operator: 'City Bus / Metro Rail Operator',
  municipal_local_body: 'Municipal Corporation / PWD / Road-Owning Agency',
});

export const ASSET_TYPES = Object.freeze([
  'station',
  'bus',
  'bus_stop',
  'ticket_counter',
  'lift_escalator',
  'passenger_info_system',
]);

export const OPERATOR_MODES = Object.freeze([
  'city_bus',
  'metro_rail',
  'indian_railways',
  'state_intercity_bus',
  'unknown_operator',
]);

export const BARRIER_SEVERITIES = Object.freeze([
  'access_blocked',
  'partial_barrier',
  'intermittent_outage',
  'information_gap',
]);

export const EVIDENCE_MODALITIES = Object.freeze([
  'plain_text_log',
  'photo_with_alt_text',
  'audio_note_with_transcript',
  'structured_checklist',
  'signage_or_pis_text',
  'offline_paper_or_ivrs',
]);

export const EVIDENCE_DATA_SOURCES = Object.freeze([
  'metadata_only',
  'local_file_reference',
]);

export const RECORD_DATA_STATUSES = Object.freeze([
  'verified',
  'stale',
  'expired',
  'missing',
  'conflicting',
  'unavailable',
  'superseded',
  'incomplete',
]);

export const FOLLOW_UP_STAGES = Object.freeze([
  'draft_prepared',
  'submitted_externally',
  'acknowledgement_received',
  'operator_review_pending',
  'repair_or_action_promised',
  'escalated_to_authority',
  'escalated_to_scpd_or_ccpd',
  'resolved_verified',
  'closed_unresolved',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  'broken_official_link',
  'stale_source_verification',
  'wrong_operator_or_owner_routing',
  'missing_jurisdiction_portal',
  'conflicting_official_guidance',
  'accessibility_or_screen_reader_issue',
]);

export const ALLOWED_LOCAL_FILE_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'audio/ogg',
  'text/plain',
  'application/pdf',
]);

export const MAX_LOCAL_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB local reference check only

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Strictly validates an ISO calendar date (`YYYY-MM-DD`).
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

/**
 * Parses an ISO date string into UTC midnight milliseconds, or returns `null`.
 */
export function parseIsoDateUtc(value) {
  if (!isValidIsoDate(value)) return null;
  const [year, month, day] = value.trim().split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * Calculates whole-day difference (`targetDate - baseDate`).
 * Returns `null` if either date is invalid.
 */
export function daysBetweenIsoDates(baseDate, targetDate) {
  const baseMs = parseIsoDateUtc(baseDate);
  const targetMs = parseIsoDateUtc(targetDate);
  if (baseMs === null || targetMs === null) return null;
  return Math.floor((targetMs - baseMs) / 86400000);
}

/**
 * Validates an official source entry structure.
 */
export function validateOfficialSource(source) {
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
    errors.push('Missing issuing authority.');
  }
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') {
    errors.push('Missing jurisdiction scope.');
  }
  if (!GOVERNANCE_TIERS.includes(source.tier)) {
    errors.push('Invalid governance tier.');
  }
  if (!RECORD_DATA_STATUSES.includes(source.dataStatus)) {
    errors.push('Invalid source data status.');
  }
  if (source.lastVerifiedDate !== '' && source.lastVerifiedDate !== null && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('Invalid lastVerifiedDate format (expected YYYY-MM-DD).');
  }
  if (source.expiresOn && !isValidIsoDate(source.expiresOn)) {
    errors.push('Invalid expiresOn date format (expected YYYY-MM-DD).');
  }
  if (source.url && (typeof source.url !== 'string' || !source.url.startsWith('https://'))) {
    errors.push('Official source URL must use https:// when provided.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local file reference for accessible evidence checks WITHOUT
 * reading, storing, or uploading raw file contents.
 */
export function validateLocalEvidenceFileMeta(fileMeta) {
  const errors = [];
  if (!fileMeta || typeof fileMeta !== 'object') {
    return { valid: false, errors: ['Select a valid file reference or switch to metadata-only mode.'] };
  }
  const type = typeof fileMeta.type === 'string' ? fileMeta.type.trim().toLowerCase() : '';
  const size = typeof fileMeta.size === 'number' ? fileMeta.size : -1;
  const name = typeof fileMeta.name === 'string' ? fileMeta.name.trim() : '';

  if (!name) errors.push('File name is missing.');
  if (!ALLOWED_LOCAL_FILE_TYPES.includes(type)) {
    errors.push(
      'Unsupported file type. Use JPEG, PNG, WebP images, MP3/MP4/WAV/OGG audio, plain text, or PDF.'
    );
  }
  if (size <= 0) {
    errors.push('Selected file appears empty.');
  } else if (size > MAX_LOCAL_FILE_SIZE_BYTES) {
    errors.push('File exceeds the 10 MB guidance limit. Attach a smaller copy or describe it in plain text.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates a citizen gap/correction report input.
 */
export function validateCorrectionDraft(input) {
  const errors = {};
  if (!CORRECTION_ISSUE_TYPES.includes(input?.issueType)) {
    errors.issueType = 'Select the type of gap or correction.';
  }
  if (!input?.jurisdictionId || typeof input.jurisdictionId !== 'string') {
    errors.jurisdictionId = 'Select the jurisdiction affected.';
  }
  const summary = typeof input?.summary === 'string' ? input.summary.trim() : '';
  if (summary.length < 15) {
    errors.summary = 'Describe the issue in at least 15 characters without personal data.';
  }
  if (input?.officialUrl && (typeof input.officialUrl !== 'string' || !input.officialUrl.trim().startsWith('https://'))) {
    errors.officialUrl = 'Provide an https:// official URL or leave this field blank.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validates a follow-up tracker entry.
 */
export function validateFollowUpEntry(entry) {
  const errors = {};
  if (!entry?.shortLabel || String(entry.shortLabel).trim().length < 5) {
    errors.shortLabel = 'Enter a short non-personal label (at least 5 characters).';
  }
  if (!ASSET_TYPES.includes(entry?.assetType)) {
    errors.assetType = 'Select a valid transport asset type.';
  }
  if (!FOLLOW_UP_STAGES.includes(entry?.stage)) {
    errors.stage = 'Select a valid follow-up stage.';
  }
  if (!isValidIsoDate(entry?.observedDate)) {
    errors.observedDate = 'Enter a valid observation date (YYYY-MM-DD).';
  }
  if (entry?.nextReviewDate && !isValidIsoDate(entry.nextReviewDate)) {
    errors.nextReviewDate = 'Enter a valid next-check date (YYYY-MM-DD) or leave blank.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

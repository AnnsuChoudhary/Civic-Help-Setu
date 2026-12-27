/**
 * Validation, source-freshness, duplicate detection, change-management,
 * and permission-checked review controls (#6093).
 */

import { VERIFICATION_STATUSES } from './catalog.js';
import { cleanPlainText, detectSensitiveData } from './privacy.js';

export const FRESHNESS_MAX_AGE_DAYS = 180;

export const ALLOWED_STATUS_SET = new Set(Object.values(VERIFICATION_STATUSES));

export const ALLOWED_JURISDICTION_LEVELS = new Set([
  'national',
  'board',
  'state',
  'district',
  'school',
]);

export const REVIEWER_ROLES = Object.freeze({
  CITIZEN: 'citizen',
  REVIEWER: 'reviewer',
  ADMIN: 'admin',
});

export function isValidIsoDate(value) {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function isValidHttpsUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Evaluates source freshness against a reference ISO date (default: today UTC).
 * Flags missing dates, invalid dates, and records older than 180 days.
 */
export function evaluateSourceFreshness(record, referenceDate = new Date().toISOString().slice(0, 10)) {
  if (!record || typeof record !== 'object') {
    return { state: 'invalid', ageDays: null, isStale: true, reason: 'Missing record object.' };
  }
  if (record.verificationStatus === VERIFICATION_STATUSES.UNAVAILABLE) {
    return { state: 'unavailable', ageDays: null, isStale: true, reason: 'Official source is currently unavailable or not linked.' };
  }
  if (record.verificationStatus === VERIFICATION_STATUSES.SUPERSEDED) {
    return { state: 'superseded', ageDays: null, isStale: true, reason: 'This record has been superseded by a newer version.' };
  }
  if (record.verificationStatus === VERIFICATION_STATUSES.CONFLICTING) {
    return { state: 'conflicting', ageDays: null, isStale: true, reason: 'Conflicting guidance requires human review.' };
  }
  if (!record.lastVerified) {
    return { state: 'missing_date', ageDays: null, isStale: true, reason: 'Last-verified date is missing.' };
  }
  if (!isValidIsoDate(record.lastVerified) || !isValidIsoDate(referenceDate)) {
    return { state: 'invalid_date', ageDays: null, isStale: true, reason: 'Invalid verification or reference date format.' };
  }

  const verifiedMs = Date.parse(`${record.lastVerified}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verifiedMs) / 86400000);

  if (ageDays < 0) {
    return { state: 'future_date', ageDays, isStale: true, reason: 'Last-verified date is in the future.' };
  }
  if (ageDays > FRESHNESS_MAX_AGE_DAYS) {
    return {
      state: 'stale',
      ageDays,
      isStale: true,
      reason: `Last verified ${ageDays} days ago (exceeds ${FRESHNESS_MAX_AGE_DAYS}-day threshold).`,
    };
  }
  return {
    state: 'fresh',
    ageDays,
    isStale: false,
    reason: `Verified ${ageDays} days ago.`,
  };
}

/**
 * Validates a new or edited public source record before review/addition.
 */
export function validatePublicRecord(record = {}) {
  const errors = [];
  const title = cleanPlainText(record.title);
  const issuingAuthority = cleanPlainText(record.issuingAuthority);
  const summary = cleanPlainText(record.summary);
  const status = record.verificationStatus || VERIFICATION_STATUSES.INCOMPLETE;
  const level = record.jurisdiction?.level || '';
  const state = cleanPlainText(record.jurisdiction?.state);
  const sourceUrl = cleanPlainText(record.sourceUrl);

  if (title.length < 8) {
    errors.push('Title must be at least 8 characters.');
  }
  if (issuingAuthority.length < 4) {
    errors.push('Issuing authority is required.');
  }
  if (!ALLOWED_JURISDICTION_LEVELS.has(level)) {
    errors.push('Select a valid jurisdiction level (national, board, state, district, or school).');
  }
  if (!state) {
    errors.push('Jurisdiction state/scope is required.');
  }
  if (!ALLOWED_STATUS_SET.has(status)) {
    errors.push('Select a valid verification status.');
  }
  if (summary.length < 15) {
    errors.push('Plain-language summary must be at least 15 characters.');
  }

  if (status !== VERIFICATION_STATUSES.UNAVAILABLE && sourceUrl && !isValidHttpsUrl(sourceUrl)) {
    errors.push('Official source URL must use https://.');
  }
  if (status === VERIFICATION_STATUSES.VERIFIED && !isValidHttpsUrl(sourceUrl)) {
    errors.push('Verified records require a valid https:// official source URL.');
  }
  if (record.publicationDate && !isValidIsoDate(record.publicationDate)) {
    errors.push('Publication date must use YYYY-MM-DD format.');
  }
  if (record.effectiveDate && !isValidIsoDate(record.effectiveDate)) {
    errors.push('Effective date must use YYYY-MM-DD format.');
  }
  if (record.lastVerified && !isValidIsoDate(record.lastVerified)) {
    errors.push('Last-verified date must use YYYY-MM-DD format.');
  }
  if (status === VERIFICATION_STATUSES.VERIFIED && !isValidIsoDate(record.lastVerified)) {
    errors.push('Verified records require a valid last-verified date.');
  }

  const combinedText = `${title} ${issuingAuthority} ${summary} ${record.reviewerNotes || ''}`;
  const sensitive = detectSensitiveData(combinedText);
  if (sensitive.length > 0) {
    errors.push(
      `Blocked sensitive information (${sensitive.map((s) => s.label).join(', ')}). Remove personal data before submitting.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function normalizeKey(value) {
  return cleanPlainText(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function normalizeUrl(value) {
  if (!value) return '';
  try {
    const parsed = new URL(String(value).trim());
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return cleanPlainText(value).toLowerCase();
  }
}

/**
 * Detects duplicate public source records by normalized title+jurisdiction
 * or normalized URL+authority+jurisdiction.
 */
export function detectDuplicateRecord(candidate = {}, existingRecords = []) {
  const candidateTitle = normalizeKey(candidate.title);
  const candidateAuthority = normalizeKey(candidate.issuingAuthority);
  const candidateLevel = normalizeKey(candidate.jurisdiction?.level);
  const candidateState = normalizeKey(candidate.jurisdiction?.state);
  const candidateUrl = normalizeUrl(candidate.sourceUrl);

  for (const existing of existingRecords) {
    if (!existing || existing.id === candidate.id) continue;
    const sameJurisdiction =
      normalizeKey(existing.jurisdiction?.level) === candidateLevel &&
      normalizeKey(existing.jurisdiction?.state) === candidateState;

    if (sameJurisdiction && candidateTitle && normalizeKey(existing.title) === candidateTitle) {
      return {
        isDuplicate: true,
        matchedRecordId: existing.id,
        reason: `Matches existing title "${existing.title}" in the same jurisdiction.`,
      };
    }

    if (
      sameJurisdiction &&
      candidateUrl &&
      normalizeUrl(existing.sourceUrl) === candidateUrl &&
      candidateAuthority &&
      normalizeKey(existing.issuingAuthority) === candidateAuthority
    ) {
      return {
        isDuplicate: true,
        matchedRecordId: existing.id,
        reason: `Matches existing source URL and authority in record "${existing.id}".`,
      };
    }
  }

  return { isDuplicate: false, matchedRecordId: null, reason: '' };
}

/**
 * Checks whether a role is permitted to publish or amend official source records.
 */
export function canPerformReviewAction(role) {
  return role === REVIEWER_ROLES.REVIEWER || role === REVIEWER_ROLES.ADMIN;
}

/**
 * Applies a permission-checked review decision without silently overwriting history.
 */
export function applyReviewDecision({
  role,
  record,
  newStatus,
  reviewerNotes,
  reviewedBy = 'local-review-preview',
  reviewedAt = new Date().toISOString().slice(0, 10),
  existingRecords = [],
}) {
  if (!canPerformReviewAction(role)) {
    return {
      allowed: false,
      error: 'Permission denied: only Reviewer or Admin roles may change source verification status.',
    };
  }
  if (!ALLOWED_STATUS_SET.has(newStatus)) {
    return {
      allowed: false,
      error: 'Invalid target verification status.',
    };
  }
  const cleanNotes = cleanPlainText(reviewerNotes);
  if (cleanNotes.length < 10) {
    return {
      allowed: false,
      error: 'Reviewer notes (minimum 10 characters) are required for auditability.',
    };
  }
  const sensitive = detectSensitiveData(cleanNotes);
  if (sensitive.length > 0) {
    return {
      allowed: false,
      error: `Reviewer notes blocked due to sensitive content (${sensitive.map((s) => s.label).join(', ')}).`,
    };
  }

  const validation = validatePublicRecord({ ...record, verificationStatus: newStatus });
  if (!validation.valid) {
    return {
      allowed: false,
      error: validation.errors.join(' '),
    };
  }

  const duplicate = detectDuplicateRecord({ ...record, verificationStatus: newStatus }, existingRecords);
  if (duplicate.isDuplicate) {
    return {
      allowed: false,
      error: `Duplicate detected: ${duplicate.reason}`,
    };
  }

  const previousVersion = Number(record.version) || 1;
  const nextVersion = previousVersion + 1;
  const previousStatus = record.verificationStatus;

  const amendment = {
    version: nextVersion,
    date: reviewedAt,
    previousStatus,
    newStatus,
    summary: `Status changed from ${previousStatus} to ${newStatus}.`,
    changeType: newStatus === VERIFICATION_STATUSES.SUPERSEDED ? 'superseded' : 'reviewed',
    reviewedBy: cleanPlainText(reviewedBy) || 'reviewer',
    reason: cleanNotes,
  };

  const updatedRecord = {
    ...record,
    version: nextVersion,
    verificationStatus: newStatus,
    lastVerified: newStatus === VERIFICATION_STATUSES.VERIFIED ? reviewedAt : record.lastVerified,
    amendmentHistory: [...(Array.isArray(record.amendmentHistory) ? record.amendmentHistory : []), amendment],
  };

  const auditEntry = {
    id: `audit-${Date.now()}-${nextVersion}`,
    timestamp: reviewedAt,
    targetRecordId: record.id,
    jurisdiction: `${record.jurisdiction?.level || 'unknown'}:${record.jurisdiction?.state || 'unknown'}`,
    previousStatus,
    newStatus,
    version: nextVersion,
    actorRole: role,
    reviewedBy: amendment.reviewedBy,
    reviewerNotes: cleanNotes,
  };

  return {
    allowed: true,
    updatedRecord,
    auditEntry,
  };
}

/**
 * Always tags user-entered chronology entries as non-official notes.
 */
export function createUserFollowUpEntry({ text, entryDate, channel = 'note' }) {
  const cleaned = cleanPlainText(text);
  if (!cleaned) {
    return { valid: false, error: 'Write a short follow-up note before adding it.' };
  }
  if (cleaned.length > 220) {
    return { valid: false, error: 'Keep each follow-up note under 220 characters.' };
  }
  const sensitive = detectSensitiveData(cleaned);
  if (sensitive.length > 0) {
    return {
      valid: false,
      error: `Note blocked to protect privacy (${sensitive.map((s) => s.label).join(', ')}). Remove sensitive details and try again.`,
    };
  }
  const date = isValidIsoDate(entryDate) ? entryDate : new Date().toISOString().slice(0, 10);

  return {
    valid: true,
    entry: {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date,
      channel: ['visit', 'written_request', 'phone', 'portal', 'note'].includes(channel) ? channel : 'note',
      text: cleaned,
      recordOrigin: 'user_note',
      officialStatusConfirmed: false,
      statusLabel: 'User-entered note — NOT an official status',
    },
  };
}

/**
 * Validates the citizen case-preparation form.
 */
export function validateDraftForm(form = {}) {
  const errors = {};
  const dateFields = ['requestDate', 'followUpDate'];

  for (const field of dateFields) {
    const val = form[field];
    if (val && !isValidIsoDate(val)) {
      errors[field] = 'Enter a valid calendar date (YYYY-MM-DD).';
    }
  }

  if (form.requestDate && form.followUpDate && isValidIsoDate(form.requestDate) && isValidIsoDate(form.followUpDate)) {
    if (form.followUpDate < form.requestDate) {
      errors.followUpDate = 'Follow-up date cannot be earlier than the request date.';
    }
  }

  if (form.officialProcedureUrl && !isValidHttpsUrl(form.officialProcedureUrl)) {
    errors.officialProcedureUrl = 'Enter a valid https:// official URL or leave blank.';
  }

  for (const [key, val] of Object.entries(form)) {
    if (typeof val !== 'string' || !val.trim()) continue;
    if (val.length > 240) {
      errors[key] = 'Keep this entry under 240 characters.';
      continue;
    }
    const sensitive = detectSensitiveData(val);
    if (sensitive.length > 0) {
      errors[key] = `Privacy guard: remove ${sensitive.map((s) => s.label).join(', ')}.`;
    }
  }

  return errors;
}

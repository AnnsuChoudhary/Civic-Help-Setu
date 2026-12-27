/**
 * @file schema.js
 * @description Strict validation schemas for official sources, meal menu items,
 * inspection/observation records, and user-entered complaint tracker drafts (#6490).
 */

import { ISSUE_CATEGORIES, SCHOOL_TYPES, VERIFICATION_STATUS_META } from './catalog.js';
import { detectSensitiveData, isSafeHttpUrl } from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = new Set(Object.keys(VERIFICATION_STATUS_META));
const VALID_RECORD_TYPES = new Set(['official_record', 'official_reference', 'community_observation']);
const VALID_SCHOOL_TYPES = new Set(SCHOOL_TYPES.map((s) => s.id));
const VALID_CATEGORIES = new Set(ISSUE_CATEGORIES.map((c) => c.id));

/**
 * Checks whether a value is a strict valid calendar ISO date (YYYY-MM-DD).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Validates an official source entry for provenance, HTTPS safety, date integrity,
 * and absence of live-submission / fabricated claims.
 */
export function validateOfficialSource(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing stable source id.');
  if (!record.title || typeof record.title !== 'string') errors.push('Missing source title.');
  if (!record.authority || typeof record.authority !== 'string') errors.push('Missing issuing authority.');
  if (!record.jurisdiction || typeof record.jurisdiction !== 'string') errors.push('Missing jurisdiction.');

  if (!isSafeHttpUrl(record.url) || !String(record.url).startsWith('https://')) {
    errors.push('Source URL must be a valid HTTPS URL.');
  }
  if (!VALID_STATUSES.has(record.verificationStatus)) {
    errors.push(`Invalid verificationStatus: ${String(record.verificationStatus)}`);
  }
  if (record.publicationDate !== null && record.publicationDate !== undefined && !isValidIsoDate(record.publicationDate)) {
    errors.push(`Invalid publicationDate: ${String(record.publicationDate)}`);
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push(`Invalid or missing lastVerifiedAt: ${String(record.lastVerifiedAt)}`);
  }
  if (record.dataKind !== 'official_reference') {
    errors.push('Official sources must have dataKind "official_reference".');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates an inspection summary or community observation record, ensuring
 * official records and community observations cannot be conflated.
 */
export function validateInspectionRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Inspection record must be an object.'] };
  }
  if (!record.id) errors.push('Missing record id.');
  if (!VALID_RECORD_TYPES.has(record.recordType)) {
    errors.push(`Invalid recordType: ${String(record.recordType)}`);
  }
  if (record.recordType === 'community_observation' && record.sourceUrl) {
    errors.push('Community observations must not attach an official government sourceUrl as provenance.');
  }
  if (record.recordType === 'official_record' && (!record.sourceUrl || !isSafeHttpUrl(record.sourceUrl))) {
    errors.push('Official records require a valid HTTP/HTTPS sourceUrl.');
  }
  if (record.observedDate !== null && record.observedDate !== undefined && !isValidIsoDate(record.observedDate)) {
    errors.push(`Invalid observedDate: ${String(record.observedDate)}`);
  }
  if (record.lastVerifiedAt && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push(`Invalid lastVerifiedAt: ${String(record.lastVerifiedAt)}`);
  }
  const piiCheck = detectSensitiveData(record.summary || '');
  if (!piiCheck.safe) {
    errors.push(`Record summary contains sensitive data: ${piiCheck.findings.join(', ')}`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a user-entered complaint/observation draft and optional reference code.
 * Enforces privacy protection, rejects future dates, and blocks missing required fields.
 */
export function validateComplaintDraft(draft, { asOfDate } = {}) {
  const errors = {};
  const warnings = [];

  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Draft details are missing.' }, warnings };
  }

  if (!draft.state || !String(draft.state).trim()) {
    errors.state = 'Select a State or UT.';
  }
  if (!draft.schoolType || !VALID_SCHOOL_TYPES.has(draft.schoolType)) {
    errors.schoolType = 'Select a valid school management type.';
  }
  if (!draft.categoryId || !VALID_CATEGORIES.has(draft.categoryId)) {
    errors.categoryId = 'Select an issue category.';
  }
  if (!draft.observedDate || !isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Enter a valid date (YYYY-MM-DD).';
  } else if (asOfDate && isValidIsoDate(asOfDate) && draft.observedDate > asOfDate) {
    errors.observedDate = 'Observed date cannot be in the future.';
  }

  const summary = String(draft.summary || '').trim();
  if (summary.length < 15) {
    errors.summary = 'Write at least 15 characters describing the general issue without naming any child.';
  } else if (summary.length > 600) {
    errors.summary = 'Keep the summary under 600 characters.';
  }

  const piiSummary = detectSensitiveData(summary);
  if (!piiSummary.safe) {
    warnings.push(
      `Sensitive data detected and will be redacted locally: ${piiSummary.findings.join(', ')}.`,
    );
  }

  const piiSchool = detectSensitiveData(draft.schoolLabel || '');
  if (!piiSchool.safe) {
    warnings.push(
      `Remove personal identifiers from school label (${piiSchool.findings.join(', ')}).`,
    );
  }

  const refCode = String(draft.referenceCode || '').trim();
  if (refCode) {
    if (refCode.length > 50) {
      errors.referenceCode = 'Reference code must be 50 characters or fewer.';
    } else if (!/^[A-Za-z0-9/_-]{3,50}$/.test(refCode)) {
      errors.referenceCode = 'Use only letters, numbers, dashes, underscores, or slashes for a reference code.';
    } else {
      const piiRef = detectSensitiveData(refCode);
      if (!piiRef.safe) {
        errors.referenceCode =
          'Do not enter phone numbers, Aadhaar, student IDs, or passwords as a complaint reference.';
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

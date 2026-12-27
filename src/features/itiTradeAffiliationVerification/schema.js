/**
 * @file schema.js
 * @description Strict provenance, date, URL, record, and report draft validators
 * for District ITI Trade Affiliation, Workshop Equipment and Apprenticeship Seat
 * Verification (#6492).
 */

import { REPORT_CATEGORIES, VERIFICATION_STATUSES } from './catalog.js';
import { isSafeHttpUrl, validateInstituteCodeInput } from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = new Set(VERIFICATION_STATUSES.map((s) => s.id));
const VALID_DATA_KINDS = new Set(['official_reference', 'illustrative_demo']);
const VALID_REPORT_CATEGORIES = new Set(REPORT_CATEGORIES.map((c) => c.id));

/**
 * Returns true if value is a valid calendar YYYY-MM-DD date string.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Validates an official source reference entry.
 */
export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }
  if (!VALID_DATA_KINDS.has(source.dataKind)) {
    errors.push('dataKind must be official_reference or illustrative_demo.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push('Source title is required.');
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push('Issuing authority is required.');
  }
  if (!isSafeHttpUrl(source.url)) {
    errors.push('Source URL must be a valid http(s) URL.');
  }
  if (!isValidIsoDate(source.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date.');
  }
  if (source.isLiveFeedConnected === true) {
    errors.push('Static reference sources must not claim isLiveFeedConnected: true.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates an ITI trade affiliation & workshop disclosure record.
 */
export function validateItiRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record must be an object.'] };
  }
  if (!record.id || !record.instituteName || !record.tradeName) {
    errors.push('Record requires id, instituteName, and tradeName.');
  }
  if (!VALID_DATA_KINDS.has(record.dataKind)) {
    errors.push('Invalid dataKind.');
  }
  if (!VALID_STATUSES.has(record.verificationStatus)) {
    errors.push('Invalid verificationStatus.');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date.');
  }
  if (record.affiliatedUnits !== null && (!Number.isInteger(record.affiliatedUnits) || record.affiliatedUnits < 0)) {
    errors.push('affiliatedUnits must be a non-negative integer or null.');
  }
  if (record.seatsPerUnit !== null && (!Number.isInteger(record.seatsPerUnit) || record.seatsPerUnit < 0)) {
    errors.push('seatsPerUnit must be a non-negative integer or null.');
  }
  if (!record.workshopEquipment || typeof record.workshopEquipment !== 'object') {
    errors.push('workshopEquipment object is required.');
  } else {
    const { essentialItemsReported, essentialItemsRequired } = record.workshopEquipment;
    if (
      essentialItemsReported !== null &&
      essentialItemsRequired !== null &&
      essentialItemsReported > essentialItemsRequired
    ) {
      errors.push('essentialItemsReported cannot exceed essentialItemsRequired.');
    }
  }
  if (!record.apprenticeship || typeof record.apprenticeship !== 'object') {
    errors.push('apprenticeship object is required.');
  } else if (!isSafeHttpUrl(record.apprenticeship.portalUrl)) {
    errors.push('apprenticeship.portalUrl must be a valid http(s) URL.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a user-entered discrepancy report draft before local save.
 */
export function validateReportDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Report draft is missing.' } };
  }
  if (!draft.recordId) {
    errors.recordId = 'Select the ITI trade record this report refers to.';
  }
  if (!VALID_REPORT_CATEGORIES.has(draft.categoryId)) {
    errors.categoryId = 'Choose a discrepancy category.';
  }
  if (!isValidIsoDate(draft.observedAt)) {
    errors.observedAt = 'Enter a valid observation date (YYYY-MM-DD).';
  }
  const summary = typeof draft.summary === 'string' ? draft.summary.trim() : '';
  if (summary.length < 15) {
    errors.summary = 'Describe the mismatch in at least 15 characters.';
  }
  const codeCheck = validateInstituteCodeInput(draft.instituteCode);
  if (!codeCheck.valid) {
    errors.instituteCode = codeCheck.warning;
  }
  if (draft.officialStatus && draft.officialStatus !== 'not_submitted_local_draft') {
    errors.officialStatus = 'Local drafts cannot claim official government submission.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * @file schema.js
 * @description Strict validators for ISO dates, official source URLs, disclosure
 * records, and local complaint note drafts.
 */

import { safeHttpUrl } from './privacy.js';
import {
  DISCLOSURE_STATUS_META,
  JURISDICTION_TIERS,
  POLLUTION_CATEGORIES,
} from './catalog.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_TIERS = new Set(JURISDICTION_TIERS.map((t) => t.id));
const VALID_CATEGORIES = new Set(POLLUTION_CATEGORIES.map((c) => c.id));
const VALID_STATUSES = new Set(Object.keys(DISCLOSURE_STATUS_META));
const VALID_DATA_KINDS = new Set(['official_reference', 'illustrative_demo']);

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD format.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Validates an official source entry.
 * @param {object} source
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!source.id) errors.push('Missing source id.');
  if (!source.title) errors.push('Missing source title.');
  if (!source.authority) errors.push('Missing issuing authority.');
  if (!source.jurisdiction) errors.push('Missing jurisdiction.');
  if (!VALID_DATA_KINDS.has(source.dataKind)) errors.push('Invalid dataKind.');
  if (!safeHttpUrl(source.url)) errors.push('Source URL must be a valid http(s) URL without credentials.');
  if (!isValidIsoDate(source.lastVerifiedAt)) errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date.');
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a disclosure record (demo or official).
 * @param {object} record
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateDisclosureRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Disclosure record must be an object.'] };
  }
  if (!record.id) errors.push('Missing record id.');
  if (!record.unitCode) errors.push('Missing unitCode.');
  if (!record.state) errors.push('Missing state.');
  if (!record.district) errors.push('Missing district.');
  if (!VALID_DATA_KINDS.has(record.dataKind)) errors.push('Invalid dataKind.');
  if (!VALID_CATEGORIES.has(record.category)) errors.push('Invalid pollution category.');
  if (!VALID_TIERS.has(record.authorityTier)) errors.push('Invalid authorityTier.');
  if (!VALID_STATUSES.has(record.status)) errors.push('Invalid disclosure status.');
  if (record.sourceUrl && !safeHttpUrl(record.sourceUrl)) {
    errors.push('sourceUrl must be empty or a valid http(s) URL.');
  }
  if (record.lastVerifiedAt && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be empty or a valid YYYY-MM-DD date.');
  }
  if (record.complaintDate && !isValidIsoDate(record.complaintDate)) {
    errors.push('complaintDate must be empty or a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a user-entered local complaint note draft.
 * @param {object} draft
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateComplaintDraft(draft = {}, referenceDate = '2026-12-28') {
  const errors = {};

  if (!draft.state || !String(draft.state).trim()) {
    errors.state = 'Select the state or UT where the pollution was observed.';
  }
  if (!draft.district || !String(draft.district).trim()) {
    errors.district = 'Select or enter the district.';
  }
  if (!VALID_CATEGORIES.has(draft.category)) {
    errors.category = 'Choose a pollution category.';
  }
  if (!isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Enter a valid observation date (YYYY-MM-DD).';
  } else if (isValidIsoDate(referenceDate) && draft.observedDate > referenceDate) {
    errors.observedDate = 'Observation date cannot be in the future.';
  }

  const summary = String(draft.observationSummary || '').trim();
  if (summary.length < 15) {
    errors.observationSummary =
      'Describe what you observed in at least 15 characters (e.g., smoke colour, time window, odour).';
  }

  if (draft.evidenceSafetyConfirmed !== true) {
    errors.evidenceSafetyConfirmed =
      'Confirm that observations were noted from a safe public vantage point without trespassing.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

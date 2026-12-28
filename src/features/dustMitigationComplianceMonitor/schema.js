/**
 * @file schema.js
 * @description Strict validators for ISO dates, official source references,
 * ward-level monitor records (enforcing strict separation between unverified
 * citizen reports and official findings), and local complaint-preparation drafts.
 */

import { DATA_KINDS, RECORD_CATEGORIES, VERIFICATION_STATUSES } from './catalog.js';
import { safeHttpUrl } from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const parsed = new Date(`${value.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value.trim();
}

export function validateSourceReference(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Source reference must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing source id.');
  if (!record.title || typeof record.title !== 'string') errors.push('Missing source title.');
  if (!record.authority || typeof record.authority !== 'string') errors.push('Missing issuing authority.');
  if (!record.jurisdictionTier) errors.push('Missing jurisdictionTier.');
  if (!Object.values(DATA_KINDS).includes(record.dataKind)) {
    errors.push('Invalid dataKind provenance tag.');
  }
  if (!VERIFICATION_STATUSES[record.verificationStatus]) {
    errors.push('Unknown verificationStatus.');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('Official references require a valid lastVerifiedAt ISO date.');
  }
  if (record.dataKind === DATA_KINDS.OFFICIAL_REFERENCE && !safeHttpUrl(record.url)) {
    errors.push('Official references must include a valid http(s) URL.');
  } else if (record.url && !safeHttpUrl(record.url)) {
    errors.push('URL must use http(s) with no credentials.');
  }
  if (record.publishedAt && !isValidIsoDate(record.publishedAt)) {
    errors.push('publishedAt must be a valid ISO date when provided.');
  }
  if (record.effectiveAt && !isValidIsoDate(record.effectiveAt)) {
    errors.push('effectiveAt must be a valid ISO date when provided.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateWardRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Ward record must be an object.'] };
  }
  if (!record.id) errors.push('Missing record id.');
  if (!record.title) errors.push('Missing record title.');
  if (!record.state) errors.push('Missing state.');
  if (!record.district) errors.push('Missing district.');
  if (!record.ward) errors.push('Missing ward.');
  if (!Object.values(DATA_KINDS).includes(record.dataKind)) {
    errors.push('Invalid dataKind provenance tag.');
  }
  if (!RECORD_CATEGORIES[String(record.recordCategory || '').toUpperCase()]) {
    errors.push('Unknown recordCategory.');
  }
  if (!VERIFICATION_STATUSES[record.verificationStatus]) {
    errors.push('Unknown verificationStatus.');
  }
  // Crucial integrity rule: unverified citizen reports can NEVER be tagged verified or official finding
  if (record.recordCategory === 'citizen_report') {
    if (record.verificationStatus === 'verified') {
      errors.push('Unverified citizen reports cannot carry verified official status.');
    }
    if (record.isOfficialFinding === true) {
      errors.push('Unverified citizen reports cannot be marked as official findings.');
    }
  }
  if (record.sourceUrl && !safeHttpUrl(record.sourceUrl)) {
    errors.push('Invalid sourceUrl protocol.');
  }
  if (record.publishedAt && !isValidIsoDate(record.publishedAt)) {
    errors.push('publishedAt must be a valid ISO date when present.');
  }
  if (record.lastVerifiedAt && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid ISO date when present.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local-only, non-submitting complaint-preparation draft.
 */
export function validateComplaintDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Draft data is missing.' } };
  }

  if (!draft.state || !String(draft.state).trim()) {
    errors.state = 'Select a State / UT so the right authority channels are shown.';
  }
  if (!draft.department || !String(draft.department).trim()) {
    errors.department = 'Select a target department or agency type.';
  }
  if (!draft.wardOrCorridor || String(draft.wardOrCorridor).trim().length < 4) {
    errors.wardOrCorridor = 'Enter a ward/sector and public road corridor or landmark (at least 4 characters).';
  }
  if (!draft.observedDate || !isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Enter a valid observation date (YYYY-MM-DD).';
  }
  if (!draft.observationSummary || String(draft.observationSummary).trim().length < 15) {
    errors.observationSummary =
      'Provide a brief factual observation (at least 15 characters) describing visible dust-control conditions.';
  }
  if (!draft.privacyConfirmed) {
    errors.privacyConfirmed =
      'Confirm that home addresses, personal contacts, faces, and vehicle number plates are excluded.';
  }
  if (draft.externalUrl && !safeHttpUrl(draft.externalUrl)) {
    errors.externalUrl = 'Use a valid https:// or http:// link, or leave blank.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

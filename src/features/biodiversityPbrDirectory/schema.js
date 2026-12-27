/**
 * @file schema.js
 * @description Strict validators for ISO dates, official source URLs, directory
 * record provenance, and user-entered access/correction drafts.
 */

import { DATA_KINDS, VERIFICATION_STATUSES } from './catalog.js';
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
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing source id.');
  if (!record.title || typeof record.title !== 'string') errors.push('Missing source title.');
  if (!record.authority || typeof record.authority !== 'string') errors.push('Missing issuing authority.');
  if (!Object.values(DATA_KINDS).includes(record.dataKind)) {
    errors.push('Invalid dataKind provenance tag.');
  }
  if (!VERIFICATION_STATUSES[record.verificationStatus]) {
    errors.push('Unknown verificationStatus.');
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('Invalid or missing lastVerifiedAt ISO date.');
  }
  if (record.dataKind === DATA_KINDS.OFFICIAL_REFERENCE) {
    if (!safeHttpUrl(record.url)) {
      errors.push('Official references must include a valid http(s) URL.');
    }
  } else if (record.url && !safeHttpUrl(record.url)) {
    errors.push('Source URL must be a valid http(s) URL when present.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateDirectoryRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Directory record must be an object.'] };
  }
  if (!record.id) errors.push('Missing record id.');
  if (!record.committeeName) errors.push('Missing committee name.');
  if (!record.state) errors.push('Missing state.');
  if (!record.district) errors.push('Missing district.');
  if (!Object.values(DATA_KINDS).includes(record.dataKind)) {
    errors.push('Invalid dataKind provenance tag.');
  }
  if (record.sourceUrl && !safeHttpUrl(record.sourceUrl)) {
    errors.push('Invalid sourceUrl protocol.');
  }
  if (record.lastVerifiedAt && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('Invalid lastVerifiedAt ISO date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local-only citizen request/correction draft before saving or previewing.
 */
export function validateRequestDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Draft data is missing.' } };
  }

  if (!['inspect_pbr', 'correct_pbr', 'missing_bmc'].includes(draft.requestType)) {
    errors.requestType = 'Choose the type of civic request you are preparing.';
  }
  if (!draft.state || !String(draft.state).trim()) {
    errors.state = 'Select a State / UT so the right SBB pathway is shown.';
  }
  if (!draft.committeeRef || String(draft.committeeRef).trim().length < 3) {
    errors.committeeRef = 'Enter a local body or BMC name (at least 3 characters).';
  }
  if (!draft.observedDate || !isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Enter a valid date (YYYY-MM-DD).';
  }
  if (!draft.requestSummary || String(draft.requestSummary).trim().length < 12) {
    errors.requestSummary = 'Describe what you want to view or correct (at least 12 characters).';
  }
  if (draft.involvesCommunityKnowledge && !draft.communityConsentConfirmed) {
    errors.communityConsentConfirmed =
      'Confirm that community knowledge holders gave Prior Informed Consent (PIC) or omit traditional knowledge details from this draft.';
  }
  if (draft.externalUrl && !safeHttpUrl(draft.externalUrl)) {
    errors.externalUrl = 'Use a valid https:// or http:// reference link, or leave blank.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

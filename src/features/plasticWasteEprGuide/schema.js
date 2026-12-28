/**
 * @file schema.js
 * @description Strict validators for ISO dates, official source references,
 * sample EPR records, and local-only verification note drafts.
 */

import { DATA_KINDS, ENTITY_ROLES, RECORD_TYPES, VERIFICATION_STATUSES } from './catalog.js';
import { safeHttpUrl } from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_ROLES = new Set(ENTITY_ROLES.map((item) => item.id));
const VALID_RECORD_TYPES = new Set(RECORD_TYPES.map((item) => item.id));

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

export function validateEprRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record must be an object.'] };
  }
  if (!record.id) errors.push('Missing record id.');
  if (!record.entityName) errors.push('Missing entityName.');
  if (!VALID_ROLES.has(record.entityRole)) errors.push('Invalid entityRole.');
  if (!VALID_RECORD_TYPES.has(record.recordType)) errors.push('Invalid recordType.');
  if (!record.state) errors.push('Missing state.');
  if (!VERIFICATION_STATUSES[record.verificationStatus]) {
    errors.push('Unknown verificationStatus.');
  }
  if (!Object.values(DATA_KINDS).includes(record.dataKind)) {
    errors.push('Invalid dataKind provenance tag.');
  }
  if (record.sourceUrl && !safeHttpUrl(record.sourceUrl)) {
    errors.push('Invalid sourceUrl protocol.');
  }
  if (record.lastVerifiedAt && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('Invalid lastVerifiedAt ISO date.');
  }
  if (record.publishedAt && !isValidIsoDate(record.publishedAt)) {
    errors.push('Invalid publishedAt ISO date.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateVerificationDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Draft data is missing.' } };
  }
  if (!VALID_ROLES.has(draft.role)) {
    errors.role = 'Choose the role pathway you are following.';
  }
  if (!VALID_RECORD_TYPES.has(draft.recordType)) {
    errors.recordType = 'Choose the type of EPR disclosure you are checking.';
  }
  if (!draft.state || !String(draft.state).trim()) {
    errors.state = 'Select a State / UT so the correct authority pathway can be displayed.';
  }
  if (!['single_state', 'two_states', 'multi_state', 'unsure'].includes(draft.footprint)) {
    errors.footprint = 'Choose the operational footprint (1, 2, 3+ States/UTs, or unsure).';
  }
  if (draft.customSourceUrl && String(draft.customSourceUrl).trim() && !safeHttpUrl(draft.customSourceUrl)) {
    errors.customSourceUrl = 'Enter a valid http:// or https:// URL without embedded credentials.';
  }
  if (draft.checkedDate && String(draft.checkedDate).trim() && !isValidIsoDate(draft.checkedDate)) {
    errors.checkedDate = 'Use YYYY-MM-DD format for the date checked.';
  }
  if (!draft.observationNote || String(draft.observationNote).trim().length < 10) {
    errors.observationNote = 'Add a short factual note (at least 10 characters) describing what you checked.';
  }
  if (!draft.privacyAck) {
    errors.privacyAck = 'Confirm this note is local-only and contains no unredacted personal details or live credentials.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * @file schema.js
 * @description Strict validation schemas for ISO dates, official URLs,
 * collection route records, and local misleading-claim report drafts (#6478).
 */

import { parseStrictIsoDate } from '../../services/ewasteCollectionService.js';
import {
  DATA_KINDS,
  MISLEADING_CLAIM_CATEGORIES,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import { findSensitiveDataIssues, hasDisallowedUpload, safeHttpUrl } from './privacy.js';

const VALID_CLAIM_IDS = new Set(MISLEADING_CLAIM_CATEGORIES.map((item) => item.id));
const VALID_STATUS_IDS = new Set(Object.keys(VERIFICATION_STATUSES));
const VALID_DATA_KINDS = new Set(Object.values(DATA_KINDS));

export function isValidIsoDate(value) {
  return !Number.isNaN(parseStrictIsoDate(value));
}

export function isOfficialGovtUrl(value) {
  const safe = safeHttpUrl(value);
  if (!safe || !safe.startsWith('https://')) return false;
  try {
    const hostname = new URL(safe).hostname.toLowerCase();
    return (
      hostname.endsWith('.gov.in') ||
      hostname.endsWith('.nic.in') ||
      hostname === 'eprewastecpcb.in' ||
      hostname.endsWith('.eprewastecpcb.in')
    );
  } catch {
    return false;
  }
}

export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record must be an object.'] };
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing record id.');
  if (!record.title && !record.name) errors.push('Missing record title or name.');
  if (!VALID_DATA_KINDS.has(record.dataKind)) errors.push('Invalid dataKind provenance tag.');
  if (!VALID_STATUS_IDS.has(record.verificationStatus)) {
    errors.push('Invalid verificationStatus value.');
  }
  const url = record.url || record.sourceUrl;
  if (!safeHttpUrl(url)) {
    errors.push('Source URL must be a valid http(s) URL.');
  }
  if (record.dataKind === DATA_KINDS.OFFICIAL_REFERENCE && !isOfficialGovtUrl(url)) {
    errors.push('Official reference must use a verified HTTPS government/statutory domain.');
  }
  if (record.lastVerifiedAt !== null && record.lastVerifiedAt !== undefined && !isValidIsoDate(record.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date or null.');
  }
  if (record.publishedAt !== null && record.publishedAt !== undefined && !isValidIsoDate(record.publishedAt)) {
    errors.push('publishedAt must be a valid YYYY-MM-DD date or null.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateMisleadingClaimDraft(input = {}) {
  const fieldErrors = {};
  const privacyWarnings = [];

  if (hasDisallowedUpload(input)) {
    fieldErrors.attachments =
      'File uploads and identity-document attachments are disabled in this local workspace.';
  }

  const category = String(input.category || '').trim();
  if (!VALID_CLAIM_IDS.has(category)) {
    fieldErrors.category = 'Choose the type of misleading collection claim.';
  }

  const state = String(input.state || '').trim();
  if (!state || !STATE_OPTIONS.includes(state) || state === 'All India') {
    fieldErrors.state = 'Select the State or UT where the claim appeared.';
  }

  const district = String(input.district || '').trim();
  if (!district || district.length < 2) {
    fieldErrors.district = 'Enter the district or city (at least 2 characters).';
  }

  const observedDate = String(input.observedDate || '').trim();
  if (!isValidIsoDate(observedDate)) {
    fieldErrors.observedDate = 'Enter a valid date (YYYY-MM-DD).';
  }

  const claimedEntity = String(input.claimedEntity || '').trim();
  if (!claimedEntity || claimedEntity.length < 3) {
    fieldErrors.claimedEntity = 'Enter the organisation or flyer claim name (at least 3 characters).';
  }

  const summary = String(input.summary || '').trim();
  if (!summary || summary.length < 15) {
    fieldErrors.summary = 'Describe the claim clearly in at least 15 characters.';
  }

  for (const field of ['district', 'claimedEntity', 'referenceNote', 'summary']) {
    const val = input[field];
    if (typeof val === 'string' && val.trim()) {
      const issues = findSensitiveDataIssues(val);
      if (issues.length > 0) {
        privacyWarnings.push(...issues);
      }
    }
  }

  const claimUrl = String(input.claimUrl || '').trim();
  if (claimUrl && !safeHttpUrl(claimUrl)) {
    fieldErrors.claimUrl = 'Enter a valid http:// or https:// URL, or leave blank.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    privacyWarnings: Array.from(new Set(privacyWarnings)),
  };
}

/**
 * Schema validators for official sources, shelter records, and local
 * authority correction drafts (#6486).
 */

import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

export const ALLOWED_STATUSES = [
  'verified',
  'stale',
  'conflicting',
  'incomplete',
  'unavailable',
  'superseded',
];

export const ALLOWED_PET_POLICIES = [
  'pets_allowed_kennel_zone',
  'pets_allowed_separated',
  'service_animals_only',
  'companion_referrals_only',
  'unknown',
];

export const ALLOWED_DATA_KINDS = ['official_reference', 'illustrative_demo'];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks whether a value is a valid calendar YYYY-MM-DD date string.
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
 * Validates one official government/statutory source entry.
 */
export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') errors.push('Missing source id.');
  if (!source.title || typeof source.title !== 'string') errors.push('Missing source title.');
  if (!safeHttpUrl(source.url)) errors.push(`Invalid or unsafe URL for source ${source.id || '(unknown)'}.`);
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') errors.push('Missing jurisdiction.');
  if (!isValidIsoDate(source.lastVerifiedAt)) errors.push('Invalid lastVerifiedAt ISO date.');
  if (!ALLOWED_DATA_KINDS.includes(source.dataKind)) errors.push('Invalid dataKind.');
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a shelter directory record for schema integrity and source linkage.
 */
export function validateShelterRecord(shelter, sourceIdSet = null) {
  const errors = [];
  if (!shelter || typeof shelter !== 'object') {
    return { valid: false, errors: ['Shelter must be an object.'] };
  }
  if (!shelter.id) errors.push('Missing shelter id.');
  if (!shelter.name) errors.push('Missing shelter name.');
  if (!shelter.stateId || !shelter.districtId || !shelter.departmentId) {
    errors.push('Shelter must include stateId, districtId, and departmentId.');
  }
  if (!ALLOWED_STATUSES.includes(shelter.status)) {
    errors.push(`Invalid shelter status: ${shelter.status}.`);
  }
  if (!ALLOWED_DATA_KINDS.includes(shelter.dataKind)) {
    errors.push(`Invalid shelter dataKind: ${shelter.dataKind}.`);
  }
  if (shelter.lastVerifiedAt && !isValidIsoDate(shelter.lastVerifiedAt)) {
    errors.push(`Invalid lastVerifiedAt for ${shelter.id}.`);
  }
  if (shelter.status === 'verified' && !isValidIsoDate(shelter.lastVerifiedAt)) {
    errors.push(`Verified shelter ${shelter.id} must have a valid lastVerifiedAt date.`);
  }
  if (shelter.status === 'superseded' && !shelter.supersededById) {
    errors.push(`Superseded shelter ${shelter.id} must link supersededById.`);
  }
  if (!shelter.petPolicy || !ALLOWED_PET_POLICIES.includes(shelter.petPolicy.policy)) {
    errors.push(`Invalid pet policy for ${shelter.id}.`);
  }
  if (!Array.isArray(shelter.sourceIds) || shelter.sourceIds.length === 0) {
    errors.push(`Shelter ${shelter.id} must reference at least one official source.`);
  } else if (sourceIdSet) {
    for (const sid of shelter.sourceIds) {
      if (!sourceIdSet.has(sid)) {
        errors.push(`Shelter ${shelter.id} references unknown source id: ${sid}.`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates the local authority correction draft form.
 * Returns field-level plain-language messages for accessible inline feedback.
 */
export function validateCorrectionDraft(draft = {}) {
  const fieldErrors = {};
  const shelterId = sanitizePlainText(draft.shelterId || '', { max: 80, multiline: false });
  const role = sanitizePlainText(draft.submitterRole || '', { max: 60, multiline: false });
  const section = sanitizePlainText(draft.section || '', { max: 60, multiline: false });
  const currentIssue = sanitizePlainText(draft.currentIssue || '', { max: 1200, multiline: true });
  const proposedCorrection = sanitizePlainText(draft.proposedCorrection || '', { max: 1200, multiline: true });
  const evidenceUrl = sanitizePlainText(draft.evidenceUrl || '', { max: 500, multiline: false });
  const observedDate = sanitizePlainText(draft.observedDate || '', { max: 20, multiline: false });

  if (!shelterId) {
    fieldErrors.shelterId = 'Select the shelter record that needs a correction.';
  }
  if (!role) {
    fieldErrors.submitterRole = 'Choose whether you are an authorized official, volunteer coordinator, or citizen.';
  }
  if (!section) {
    fieldErrors.section = 'Select which section (accessibility, water, medical, pet policy, etc.) needs updating.';
  }
  if (currentIssue.length < 12) {
    fieldErrors.currentIssue = 'Describe what is outdated or conflicting in at least 12 characters.';
  }
  if (proposedCorrection.length < 12) {
    fieldErrors.proposedCorrection = 'Provide the corrected detail or what should be verified (at least 12 characters).';
  }
  if (evidenceUrl && !safeHttpUrl(evidenceUrl)) {
    fieldErrors.evidenceUrl = 'Enter a valid http:// or https:// official notice URL (or leave blank).';
  }
  if (observedDate && !isValidIsoDate(observedDate)) {
    fieldErrors.observedDate = 'Use YYYY-MM-DD format for the observation or notice date.';
  }
  if (!draft.privacyConfirmed) {
    fieldErrors.privacyConfirmed =
      'Confirm that this draft contains no resident names, personal phone numbers, Aadhaar, or medical identities.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

/**
 * Validates the complete directory dataset (used in automated tests & integrity checks).
 */
export function validateDirectoryDataset({ sources = [], shelters = [] } = {}) {
  const sourceErrors = [];
  const shelterErrors = [];
  const sourceIds = new Set();

  for (const s of sources) {
    const res = validateOfficialSource(s);
    if (!res.valid) sourceErrors.push({ id: s?.id, errors: res.errors });
    if (s?.id) sourceIds.add(s.id);
  }
  for (const sh of shelters) {
    const res = validateShelterRecord(sh, sourceIds);
    if (!res.valid) shelterErrors.push({ id: sh?.id, errors: res.errors });
  }

  return {
    valid: sourceErrors.length === 0 && shelterErrors.length === 0,
    sourceErrors,
    shelterErrors,
  };
}

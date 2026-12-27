/**
 * Validation schemas and safety checks for the District Relief Material Donation
 * Acceptance and Inventory Disclosure Portal (#6489).
 */

import { safeHttpUrl } from '../../utils/safeContent.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_VERIFICATION_STATUSES = new Set([
  'verified',
  'stale',
  'incomplete',
  'conflicting',
  'unavailable',
  'superseded',
]);
const ALLOWED_DATA_KINDS = new Set(['official_reference', 'illustrative_demo']);

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function validateOfficialSource(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!entry.id || typeof entry.id !== 'string') errors.push('Missing source id.');
  if (!entry.title || typeof entry.title !== 'string') errors.push('Missing source title.');
  if (!entry.issuingAuthority) errors.push('Missing issuingAuthority.');
  if (!entry.jurisdictionLevel) errors.push('Missing jurisdictionLevel.');
  if (!safeHttpUrl(entry.sourceUrl)) errors.push('Invalid or unsafe sourceUrl.');
  if (!isValidIsoDate(entry.lastVerifiedAt)) errors.push('Invalid lastVerifiedAt ISO date.');
  if (!ALLOWED_VERIFICATION_STATUSES.has(entry.verificationStatus)) {
    errors.push(`Unsupported verificationStatus: ${entry.verificationStatus}`);
  }
  if (!ALLOWED_DATA_KINDS.has(entry.dataKind)) {
    errors.push(`Unsupported dataKind: ${entry.dataKind}`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateCollectionPoint(point) {
  const errors = [];
  if (!point || typeof point !== 'object') {
    return { valid: false, errors: ['Collection point must be an object.'] };
  }
  if (!point.id) errors.push('Missing collection point id.');
  if (!point.name) errors.push('Missing collection point name.');
  if (!point.state) errors.push('Missing state.');
  if (!point.district) errors.push('Missing district.');
  if (!point.sourceId) errors.push('Missing sourceId reference.');
  if (!isValidIsoDate(point.lastVerifiedAt)) errors.push('Invalid lastVerifiedAt date.');
  if (!ALLOWED_VERIFICATION_STATUSES.has(point.verificationStatus)) {
    errors.push(`Invalid verificationStatus: ${point.verificationStatus}`);
  }
  if (point.dataKind !== 'illustrative_demo' && point.dataKind !== 'official_reference') {
    errors.push('Invalid dataKind.');
  }
  if (point.verificationStatus === 'verified') {
    if (!point.intakeHours) errors.push('Verified collection point requires intakeHours.');
    if (!point.receiptPractice) errors.push('Verified collection point requires receiptPractice.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateInventoryNeed(need) {
  const errors = [];
  if (!need || typeof need !== 'object') {
    return { valid: false, errors: ['Inventory need must be an object.'] };
  }
  if (!need.id) errors.push('Missing inventory id.');
  if (!need.itemName) errors.push('Missing itemName.');
  if (!need.unit) errors.push('Missing unit.');
  if (!need.sourceId) errors.push('Missing sourceId.');
  if (!isValidIsoDate(need.lastVerifiedAt)) errors.push('Invalid lastVerifiedAt.');
  if (typeof need.targetQty !== 'number' || need.targetQty < 0) {
    errors.push('targetQty must be a non-negative number.');
  }
  if (typeof need.receivedQty !== 'number' || need.receivedQty < 0) {
    errors.push('receivedQty must be a non-negative number.');
  }
  if (typeof need.dispatchedQty !== 'number' || need.dispatchedQty < 0) {
    errors.push('dispatchedQty must be a non-negative number.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates the citizen's local preparation draft (never submitted to any server).
 */
export function validatePrepDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: ['Draft must be an object.'] };
  }
  if (!draft.district || draft.district === 'All Districts') {
    errors.push('Select a specific district before generating a local prep sheet.');
  }
  if (!draft.materialId) {
    errors.push('Choose a material category to check acceptance rules.');
  }
  const qty = Number(draft.estimatedUnits);
  if (!Number.isFinite(qty) || qty <= 0 || qty > 10000) {
    errors.push('Enter an estimated unit count between 1 and 10,000.');
  }
  if (draft.notes && draft.notes.length > 500) {
    errors.push('Notes must be 500 characters or fewer.');
  }
  return { valid: errors.length === 0, errors };
}

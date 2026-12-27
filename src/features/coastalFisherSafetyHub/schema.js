/**
 * @file schema.js
 * @description Domain constants and strict validators for the State Coastal Fisher
 * Safety Alert, Weather Advisory and Harbour Closure Information Hub (#6484).
 */

import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

export const DATA_KINDS = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
});

export const NOTICE_CATEGORIES = Object.freeze({
  COASTAL_SAFETY_ALERT: 'coastal_safety_alert',
  WEATHER_ADVISORY: 'weather_advisory',
  HARBOUR_CLOSURE: 'harbour_closure',
  FISHERIES_ADVISORY: 'fisheries_advisory',
});

export const SEVERITY_LEVELS = Object.freeze({
  WARNING: 'warning',
  WATCH: 'watch',
  ADVISORY: 'advisory',
  NOTICE: 'notice',
  INFO: 'info',
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  PARTIAL: 'partial',
  UNCONFIRMED: 'unconfirmed',
  UNAVAILABLE: 'unavailable',
});

export const FRESHNESS_WINDOWS_DAYS = Object.freeze({
  coastal_safety_alert: 1,
  weather_advisory: 1,
  harbour_closure: 3,
  fisheries_advisory: 30,
  official_source: 90,
  emergency_contact: 90,
});

export const AUTHORITY_TYPES = Object.freeze({
  FISHERIES_DEPT: 'fisheries_department',
  PORT_HARBOUR: 'port_harbour_authority',
  DISASTER_MGMT: 'disaster_management',
  COAST_GUARD: 'coast_guard_sar',
  MET_OCEAN: 'weather_ocean_agency',
});

export const SITUATION_TYPES = Object.freeze([
  'weather_ocean_alert',
  'harbour_closure_enquiry',
  'sea_emergency_distress',
  'seasonal_ban_vs_advisory',
  'incident_vessel_loss',
  'registration_licence_check',
]);

export const DOCUMENT_REQUIREMENTS = Object.freeze({
  REQUIRED: 'required',
  OPTIONAL: 'optional',
  NOT_NEEDED: 'not_needed',
});

export const OFFICIAL_HOST_ALLOWLIST = Object.freeze([
  'gov.in',
  'nic.in',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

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

export function isValidIsoDateTime(value) {
  if (typeof value !== 'string' || !ISO_DATETIME_RE.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

export function isOfficialGovernmentUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_HOST_ALLOWLIST.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!sanitizePlainText(source.id, { max: 80, multiline: false })) {
    errors.push('Source id is required.');
  }
  if (!sanitizePlainText(source.name, { max: 180, multiline: false })) {
    errors.push('Source name is required.');
  }
  if (!sanitizePlainText(source.issuingAuthority, { max: 180, multiline: false })) {
    errors.push('Issuing authority is required.');
  }
  if (!sanitizePlainText(source.jurisdiction, { max: 160, multiline: false })) {
    errors.push('Jurisdiction is required.');
  }
  if (!isOfficialGovernmentUrl(source.url)) {
    errors.push('Official source URL must use https:// on a .gov.in or .nic.in domain.');
  }
  if (!isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  if (source.dataKind !== DATA_KINDS.OFFICIAL_REFERENCE) {
    errors.push('Official source must carry dataKind "official_reference".');
  }
  return { valid: errors.length === 0, errors };
}

export function validateNoticeRecord(notice) {
  const errors = [];
  if (!notice || typeof notice !== 'object') {
    return { valid: false, errors: ['Notice record must be an object.'] };
  }
  if (!sanitizePlainText(notice.id, { max: 100, multiline: false })) {
    errors.push('Notice id is required.');
  }
  if (!Object.values(NOTICE_CATEGORIES).includes(notice.category)) {
    errors.push('Notice category is invalid.');
  }
  if (!Object.values(DATA_KINDS).includes(notice.dataKind)) {
    errors.push('Notice dataKind must be official_reference or illustrative_demo.');
  }
  if (!sanitizePlainText(notice.title, { max: 200, multiline: false })) {
    errors.push('Notice title is required.');
  }
  if (!sanitizePlainText(notice.state, { max: 80, multiline: false })) {
    errors.push('State or UT is required.');
  }
  if (!sanitizePlainText(notice.issuingAuthority, { max: 180, multiline: false })) {
    errors.push('Issuing authority is required.');
  }
  if (!isOfficialGovernmentUrl(notice.sourceUrl)) {
    errors.push('Notice sourceUrl must point to an official https:// .gov.in or .nic.in source.');
  }
  if (notice.issuedAt !== null && notice.issuedAt !== undefined) {
    if (!isValidIsoDateTime(notice.issuedAt)) {
      errors.push('issuedAt must be a valid ISO-8601 timestamp with timezone.');
    }
  } else {
    errors.push('issuedAt is required for time-sensitive coastal notices.');
  }
  if (notice.expiresAt !== null && notice.expiresAt !== undefined) {
    if (!isValidIsoDateTime(notice.expiresAt)) {
      errors.push('expiresAt must be null or a valid ISO-8601 timestamp with timezone.');
    } else if (
      isValidIsoDateTime(notice.issuedAt) &&
      Date.parse(notice.expiresAt) < Date.parse(notice.issuedAt)
    ) {
      errors.push('expiresAt cannot be earlier than issuedAt.');
    }
  }
  if (!isValidIsoDate(notice.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateEmergencyContact(contact) {
  const errors = [];
  if (!contact || typeof contact !== 'object') {
    return { valid: false, errors: ['Contact record must be an object.'] };
  }
  if (!sanitizePlainText(contact.id, { max: 80, multiline: false })) {
    errors.push('Contact id is required.');
  }
  if (!sanitizePlainText(contact.label, { max: 160, multiline: false })) {
    errors.push('Contact label is required.');
  }
  if (!isOfficialGovernmentUrl(contact.sourceUrl)) {
    errors.push('Contact sourceUrl must point to an official https:// .gov.in or .nic.in source.');
  }
  if (!isValidIsoDate(contact.lastVerifiedDate)) {
    errors.push('Contact lastVerifiedDate must be a valid YYYY-MM-DD date.');
  }
  if (contact.validUntil !== null && contact.validUntil !== undefined && !isValidIsoDate(contact.validUntil)) {
    errors.push('Contact validUntil must be null or a valid YYYY-MM-DD date.');
  }
  if (contact.number !== null && contact.number !== undefined) {
    if (!/^\+?[\d\s()-]{3,20}$/.test(String(contact.number).trim())) {
      errors.push('Contact number contains unsupported characters.');
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateTrackerDraft(draft) {
  const fieldErrors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, fieldErrors: { form: 'Please complete the required fields.' } };
  }
  const state = sanitizePlainText(draft.state, { max: 80, multiline: false });
  const situation = sanitizePlainText(draft.situation, { max: 80, multiline: false });
  const note = sanitizePlainText(draft.note, { max: 600, multiline: true });
  const referenceCode = sanitizePlainText(draft.referenceCode, { max: 80, multiline: false });
  const checkedDate = sanitizePlainText(draft.checkedDate, { max: 20, multiline: false });

  if (!state) {
    fieldErrors.state = 'Select a coastal state or union territory.';
  }
  if (!SITUATION_TYPES.includes(situation)) {
    fieldErrors.situation = 'Select the reason you are checking.';
  }
  if (!checkedDate || !isValidIsoDate(checkedDate)) {
    fieldErrors.checkedDate = 'Enter a valid date (YYYY-MM-DD).';
  }
  if (note && note.length < 5) {
    fieldErrors.note = 'Add at least 5 characters or leave the note blank.';
  }
  if (referenceCode && referenceCode.length < 4) {
    fieldErrors.referenceCode = 'Reference code must be at least 4 characters (or leave blank).';
  }
  if (referenceCode && /\s{2,}/.test(referenceCode)) {
    fieldErrors.referenceCode = 'Remove extra spaces from the reference code.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

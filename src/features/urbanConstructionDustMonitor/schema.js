/**
 * @file schema.js
 * @description Domain enums, strict ISO date/URL guards, and record validators
 * for the Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 *
 * Non-submission & provenance contract:
 * - Official government references are tagged `dataKind: 'official_reference'`.
 * - Sample ward notices, inspections, corrective actions, and citizen reports are
 *   explicitly tagged `dataKind: 'illustrative_demo'`.
 * - Unverified citizen reports NEVER convert into official findings.
 */

export const DATA_KINDS = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
  LOCAL_USER_NOTE: 'local_user_note',
});

export const RECORD_CLASSES = Object.freeze({
  OFFICIAL_INSPECTION: 'official_inspection',
  SITE_NOTICE: 'site_notice',
  CORRECTIVE_ACTION: 'corrective_action',
  CITIZEN_REPORT: 'citizen_report',
});

export const DEPARTMENT_ROLES = Object.freeze({
  MUNICIPAL_ULB: 'municipal_ulb',
  POLLUTION_CONTROL: 'pollution_control',
  BUILDING_WORKS: 'building_works',
  GRIEVANCE_ESCALATION: 'grievance_escalation',
});

export const JURISDICTION_TIERS = Object.freeze({
  NATIONAL: 'national',
  STATE: 'state',
  DISTRICT: 'district',
  WARD: 'ward',
  DEPARTMENT: 'department',
});

export const FRESHNESS_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  EFFECTIVE_LATER: 'effective_later',
  STALE: 'stale',
  REVOKED: 'revoked',
  SUPERSEDED: 'superseded',
  CONFLICTING: 'conflicting',
  INCOMPLETE: 'incomplete',
  UNAVAILABLE: 'unavailable',
});

export const CORRECTIVE_STATUSES = Object.freeze({
  PUBLISHED_OPEN: 'published_open',
  PARTIALLY_ADDRESSED: 'partially_addressed',
  PUBLISHED_CLOSED: 'published_closed',
  OVERDUE_REPORTED: 'overdue_reported',
  STATUS_UNAVAILABLE: 'status_unavailable',
});

export const DUST_ISSUE_TYPES = Object.freeze([
  'uncovered_stockpile',
  'missing_perimeter_screen',
  'excavation_demolition_dust',
  'roadside_debris_silt',
  'uncovered_haulage_mud_tracking',
  'suspected_waste_burning',
]);

export const OFFICIAL_HOST_SUFFIXES = Object.freeze([
  '.gov.in',
  '.nic.in',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a strict calendar ISO date (`YYYY-MM-DD`).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const [yearStr, monthStr, dayStr] = value.trim().split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
  );
}

/**
 * Returns true only for HTTPS URLs hosted on approved Indian government domains
 * (`.gov.in` / `.nic.in`) with no embedded credentials.
 */
export function isAllowedOfficialUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_HOST_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix),
    );
  } catch {
    return false;
  }
}

/**
 * Validates an official source reference entry.
 */
export function validateOfficialSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') errors.push('Missing source id.');
  if (!source.title || typeof source.title !== 'string') errors.push('Missing source title.');
  if (!source.authority || typeof source.authority !== 'string') errors.push('Missing issuing authority.');
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') errors.push('Missing jurisdiction.');
  if (source.dataKind !== DATA_KINDS.OFFICIAL_REFERENCE) {
    errors.push('Official source must carry dataKind "official_reference".');
  }
  if (source.url && !isAllowedOfficialUrl(source.url)) {
    errors.push('Source URL must be an HTTPS .gov.in or .nic.in link.');
  }
  if (!isValidIsoDate(source.lastVerifiedAt)) {
    errors.push('lastVerifiedAt must be a valid YYYY-MM-DD date.');
  }
  if (source.publishedDate !== null && source.publishedDate !== undefined && !isValidIsoDate(source.publishedDate)) {
    errors.push('publishedDate must be null or a valid YYYY-MM-DD date.');
  }
  if (source.effectiveDate !== null && source.effectiveDate !== undefined && !isValidIsoDate(source.effectiveDate)) {
    errors.push('effectiveDate must be null or a valid YYYY-MM-DD date.');
  }
  if (source.revokedDate !== null && source.revokedDate !== undefined && !isValidIsoDate(source.revokedDate)) {
    errors.push('revokedDate must be null or a valid YYYY-MM-DD date.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a local citizen observation / complaint reference note draft.
 * Strictly refuses to mark a draft as submitted or verified.
 */
export function validateLocalNoteDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { form: 'Enter valid observation details.' } };
  }

  if (!draft.stateId || typeof draft.stateId !== 'string') {
    errors.stateId = 'Select a state / UT.';
  }
  const wardText = String(draft.wardLabel || '').trim();
  if (!wardText || wardText.length < 2) {
    errors.wardLabel = 'Enter a ward, zone, or locality label (at least 2 characters).';
  } else if (wardText.length > 80) {
    errors.wardLabel = 'Keep the ward or zone label within 80 characters.';
  }

  const corridorText = String(draft.corridorLabel || '').trim();
  if (!corridorText || corridorText.length < 3) {
    errors.corridorLabel = 'Enter a public road or landmark description (at least 3 characters).';
  } else if (corridorText.length > 120) {
    errors.corridorLabel = 'Keep the corridor/landmark label within 120 characters.';
  }

  if (!DUST_ISSUE_TYPES.includes(draft.issueType)) {
    errors.issueType = 'Select a dust or roadside compliance category.';
  }

  if (!isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Choose a valid observation date (YYYY-MM-DD).';
  }

  const summaryText = String(draft.summary || '').trim();
  if (!summaryText || summaryText.length < 10) {
    errors.summary = 'Add a short factual observation from a public area (at least 10 characters).';
  } else if (summaryText.length > 800) {
    errors.summary = 'Keep your note under 800 characters.';
  }

  const refInput = String(draft.externalRefCode || '').trim();
  if (refInput.length > 60) {
    errors.externalRefCode = 'Reference code must be 60 characters or fewer.';
  }

  if (draft.sourceUrl && String(draft.sourceUrl).trim() !== '' && !isAllowedOfficialUrl(draft.sourceUrl)) {
    errors.sourceUrl = 'Optional official notice URL must be an HTTPS .gov.in or .nic.in link.';
  }

  if (!draft.unverifiedAcknowledged) {
    errors.unverifiedAcknowledged =
      'Confirm that this note stays local in your browser and is not an official finding or submitted complaint.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

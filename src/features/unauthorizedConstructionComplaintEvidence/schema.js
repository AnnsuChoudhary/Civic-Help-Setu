/**
 * @file schema.js
 * @description Constants, enums, strict date/coordinate validators, and local
 * record schemas for Issue #7279: Unauthorized Construction Complaint Evidence
 * and Follow-Up System.
 */

export const SCHEMA_VERSION = 1;
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const AGING_AFTER_DAYS = 90;
export const STALE_AFTER_DAYS = 180;
export const EXPIRED_AFTER_DAYS = 365;

export const GOVERNANCE_TIERS = Object.freeze([
  'national',
  'state',
  'municipal',
  'development_authority',
  'special_zone',
  'transparency_rti',
]);

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  national: 'National Framework / Model Rules',
  state: 'State / UT Grievance Portal',
  municipal: 'Municipal Corporation / ULB',
  development_authority: 'Development / Planning Authority',
  special_zone: 'Cantonment / Heritage / Special Body',
  transparency_rti: 'RTI / Public Grievance Escalation',
});

export const SOURCE_KINDS = Object.freeze([
  'model_bye_laws',
  'statute_repository',
  'grievance_portal',
  'enforcement_portal',
  'planning_authority',
  'special_zone_authority',
  'property_records',
  'transparency_rti',
]);

export const DATA_QUALITY_STATUSES = Object.freeze([
  'verified',
  'aging',
  'stale',
  'expired',
  'conflicting',
  'missing',
  'unavailable',
]);

export const AREA_GOVERNANCE_TYPES = Object.freeze([
  'municipal_corporation',
  'development_authority',
  'special_ndmc_cantonment',
  'panchayat_rural',
  'unknown_mixed',
]);

export const SANCTION_CERTAINTY_LEVELS = Object.freeze([
  'confirmed_no_public_record',
  'partial_or_disputed_record',
  'unknown_uncertain',
]);

export const URGENCY_LEVELS = Object.freeze([
  'immediate_collapse_hazard',
  'active_ongoing_work',
  'completed_or_historical',
]);

export const FOLLOW_UP_STAGES = Object.freeze([
  'observation_logged',
  'sanction_check',
  'evidence_ready',
  'submitted_external',
  'acknowledgement_recorded',
  'followup_pending',
  'escalated_external',
  'closed_external',
]);

export const FOLLOW_UP_STAGE_LABELS = Object.freeze({
  observation_logged: '1. Observation Logged Locally',
  sanction_check: '2. Sanction / Plan Record Check',
  evidence_ready: '3. Privacy-Safe Evidence Ready',
  submitted_external: '4. Submitted Externally (User-Recorded)',
  acknowledgement_recorded: '5. Acknowledgement Recorded (Unverified)',
  followup_pending: '6. Follow-Up / RTI Pending (Unverified)',
  escalated_external: '7. Escalated via Official Channel',
  closed_external: '8. Closed / Disposed (User-Recorded)',
});

export const EVIDENCE_CATEGORIES = Object.freeze([
  'exterior_photo',
  'permit_board_note',
  'site_plan_extract',
  'public_record_copy',
  'written_timeline',
  'other_metadata',
]);

export const RECORD_PROVENANCE_TYPES = Object.freeze({
  USER_ENTERED: 'user_entered',
  ILLUSTRATIVE_SAMPLE: 'illustrative_sample',
});

export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a strict YYYY-MM-DD calendar date (rejects e.g. 2026-02-31).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value.trim())) {
    return false;
  }
  const [y, m, d] = value.trim().split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Computes integer days between two ISO dates (referenceDate - targetDate).
 * Returns null if either date is invalid.
 */
export function daysBetweenIsoDates(targetDate, referenceDate) {
  if (!isValidIsoDate(targetDate) || !isValidIsoDate(referenceDate)) {
    return null;
  }
  const [ty, tm, td] = targetDate.trim().split('-').map(Number);
  const [ry, rm, rd] = referenceDate.trim().split('-').map(Number);
  const targetMs = Date.UTC(ty, tm - 1, td);
  const refMs = Date.UTC(ry, rm - 1, rd);
  return Math.round((refMs - targetMs) / 86_400_000);
}

/**
 * Validates optional approximate public-area coordinates rounded to at most
 * 3 decimal places (~110 m precision) to avoid pinpointing private residences.
 */
export function validateApproximateCoords(rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return { valid: true, value: '', error: null };
  const match = value.match(/^([-+]?\d{1,2}(?:\.\d{1,6})?)\s*,\s*([-+]?\d{1,3}(?:\.\d{1,6})?)$/);
  if (!match) {
    return {
      valid: false,
      value,
      error: 'Enter optional approximate coordinates as "lat, lon" (e.g., 28.61, 77.21) or leave blank.',
    };
  }
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  if (lat < 6 || lat > 38 || lon < 68 || lon > 98) {
    return {
      valid: false,
      value,
      error: 'Approximate coordinates must lie within India bounds (lat 6–38, lon 68–98).',
    };
  }
  const decimals = (part) => (part.includes('.') ? part.split('.')[1].length : 0);
  if (decimals(match[1]) > 3 || decimals(match[2]) > 3) {
    return {
      valid: false,
      value,
      error:
        'For privacy, round optional coordinates to at most 3 decimal places (approx. 110 m). Avoid pinpointing private homes.',
    };
  }
  return { valid: true, value: `${match[1]}, ${match[2]}`, error: null };
}

/**
 * Validates a local complaint/follow-up record before persisting.
 * Civic Help Setu never declares violations or marks records officially confirmed.
 */
export function validateComplaintEntrySchema(entry) {
  const errors = {};
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: { form: 'Record payload must be an object.' } };
  }

  if (!entry.maskedRef || typeof entry.maskedRef !== 'string' || !entry.maskedRef.trim()) {
    errors.maskedRef = 'Provide a short masked local reference (e.g., UC-DL-2026-01).';
  }
  if (!entry.stateCode || typeof entry.stateCode !== 'string' || entry.stateCode.trim().length < 2) {
    errors.stateCode = 'Select a state or union territory jurisdiction.';
  }
  if (!AREA_GOVERNANCE_TYPES.includes(entry.areaGovernanceType)) {
    errors.areaGovernanceType = 'Select an area governance type (or Uncertain if unknown).';
  }
  if (!entry.issueTypeId || typeof entry.issueTypeId !== 'string') {
    errors.issueTypeId = 'Select an observed construction concern type.';
  }
  if (!SANCTION_CERTAINTY_LEVELS.includes(entry.sanctionCertainty)) {
    errors.sanctionCertainty = 'Select sanction-plan record certainty (use Uncertain if unknown).';
  }
  if (!FOLLOW_UP_STAGES.includes(entry.stageId)) {
    errors.stageId = 'Select a valid follow-up stage.';
  }
  if (!isValidIsoDate(entry.observedDate)) {
    errors.observedDate = 'Enter a valid observation date (YYYY-MM-DD).';
  }
  if (entry.submittedDate && !isValidIsoDate(entry.submittedDate)) {
    errors.submittedDate = 'External submission date must be YYYY-MM-DD or blank.';
  }
  if (entry.followUpDueDate && !isValidIsoDate(entry.followUpDueDate)) {
    errors.followUpDueDate = 'Follow-up reminder date must be YYYY-MM-DD or blank.';
  }
  if (!entry.publicLocationLabel || entry.publicLocationLabel.trim().length < 3) {
    errors.publicLocationLabel =
      'Enter a brief public road/ward/landmark label (at least 3 characters).';
  }
  if (entry.approxCoords) {
    const coordCheck = validateApproximateCoords(entry.approxCoords);
    if (!coordCheck.valid) errors.approxCoords = coordCheck.error;
  }
  if (entry.acknowledgementRef && !/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(entry.acknowledgementRef)) {
    errors.acknowledgementRef =
      'Mask acknowledgement refs to 3–32 uppercase letters, digits, or hyphens (e.g., ACK-MCD-XX42).';
  }
  if (entry.officiallyConfirmed === true) {
    errors.officiallyConfirmed =
      'Civic Help Setu cannot mark a local note as officially confirmed.';
  }
  if (entry.violationDeclared === true) {
    errors.violationDeclared =
      'Civic Help Setu cannot declare a construction violation; only the competent authority can inspect and decide.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

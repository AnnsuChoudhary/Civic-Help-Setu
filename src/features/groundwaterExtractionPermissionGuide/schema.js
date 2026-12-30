/**
 * @file schema.js
 * @description Constants, enums, strict ISO calendar date validation,
 * approximate-coordinate bounds checks, and local record schema validators for
 * the Groundwater Extraction Permission and Borewell Compliance Guide (#7282).
 */

export const GUIDE_VERSION = '2026.12.29-v1';
export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const MAX_LOCAL_ENTRIES = 50;
export const MAX_NOTE_LENGTH = 700;
export const MAX_LABEL_LENGTH = 120;
export const MAX_REF_LENGTH = 48;

export const FRESHNESS_THRESHOLDS = Object.freeze({
  VERIFIED_MAX_DAYS: 90,
  AGING_MAX_DAYS: 180,
  STALE_MAX_DAYS: 365,
});

export const SOURCE_STATUSES = Object.freeze([
  'verified',
  'aging',
  'stale',
  'expired',
  'conflicting',
  'missing',
  'unavailable',
]);

export const ENTRY_KINDS = Object.freeze([
  'compliance_check',
  'illegal_extraction_note',
]);

export const FOLLOW_UP_STAGES = Object.freeze([
  'draft_prepared',
  'submitted_officially_by_user',
  'acknowledgement_noted',
  'inspection_or_reply_pending',
  'escalated_higher_authority',
  'closed_by_authority',
]);

export const USAGE_CATEGORY_IDS = Object.freeze([
  'domestic_individual',
  'residential_society',
  'agriculture',
  'msme_small',
  'industry',
  'infrastructure',
  'mining',
  'bulk_water_tanker',
  'commercial_bottled_packaged',
  'institutional_public',
]);

export const STRESS_ZONE_IDS = Object.freeze([
  'unknown',
  'safe',
  'semi_critical',
  'critical',
  'over_exploited',
  'saline',
  'notified_area',
]);

export const BOREWELL_STATUS_IDS = Object.freeze([
  'unknown_status',
  'proposed_new',
  'existing_unregistered',
  'existing_registered',
  'renewal_due',
]);

export const COMPLAINT_ISSUE_IDS = Object.freeze([
  'unpermitted_drilling',
  'commercial_extraction_in_residential',
  'unlicensed_tanker_filling',
  'expired_noc_continuation',
  'missing_flow_meter_or_rwh',
  'open_abandoned_borewell',
  'groundwater_contamination_concern',
]);

export const PERMISSION_OUTCOME_IDS = Object.freeze([
  'required_check_portal',
  'conditional_verify_exemption',
  'cautious_general_exemption',
  'restricted_verify_ban_or_noc',
  'unknown_needs_official_check',
]);

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MASKED_REF_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_./-]{2,47}$/;

/**
 * Validates that a string is a real Gregorian ISO date (`YYYY-MM-DD`).
 * Rejects impossible dates like `2026-02-30` or `2026-13-01`.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_PATTERN.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1950 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Converts a validated ISO date into UTC epoch days for deterministic diffs.
 */
export function toUtcDayNumber(isoDate) {
  if (!isValidIsoDate(isoDate)) return null;
  const [y, m, d] = isoDate.trim().split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/**
 * Computes signed day delta: `laterIso - earlierIso`.
 * Returns `null` if either date is invalid.
 */
export function daysBetweenIsoDates(earlierIso, laterIso) {
  const start = toUtcDayNumber(earlierIso);
  const end = toUtcDayNumber(laterIso);
  if (start === null || end === null) return null;
  return end - start;
}

/**
 * Validates optional approximate coordinates within India bounds (`6..38`, `68..98`)
 * capped strictly at 3 decimal places (~110 m precision) to avoid exposing private plots.
 */
export function validateApproximateCoords(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return { valid: true, value: '', error: '' };
  const match = /^(\d{1,2}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)$/.exec(trimmed);
  if (!match) {
    return {
      valid: false,
      value: '',
      error: 'Use rounded decimal format "lat, lon" (for example 28.61, 77.20) or leave blank.',
    };
  }
  const latStr = match[1];
  const lonStr = match[2];
  const latDecimals = latStr.includes('.') ? latStr.split('.')[1].length : 0;
  const lonDecimals = lonStr.includes('.') ? lonStr.split('.')[1].length : 0;
  if (latDecimals > 3 || lonDecimals > 3) {
    return {
      valid: false,
      value: '',
      error:
        'Limit coordinates to at most 3 decimal places (~110 m) so private premises are not pinpointed.',
    };
  }
  const lat = Number(latStr);
  const lon = Number(lonStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 6 || lat > 38 || lon < 68 || lon > 98) {
    return {
      valid: false,
      value: '',
      error: 'Approximate coordinates must fall within India bounds (latitude 6–38, longitude 68–98).',
    };
  }
  return { valid: true, value: `${lat}, ${lon}`, error: '' };
}

/**
 * Validates a masked local reference label (must not resemble phone/Aadhaar/PAN/email).
 */
export function validateMaskedReference(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'Enter a masked local label (for example GW-KA-2026-01).' };
  }
  if (trimmed.length > MAX_REF_LENGTH) {
    return { valid: false, value: '', error: `Keep the masked reference under ${MAX_REF_LENGTH} characters.` };
  }
  if (!MASKED_REF_PATTERN.test(trimmed)) {
    return {
      valid: false,
      value: '',
      error: 'Use only letters, digits, hyphens, underscores, slashes, or dots (3–48 chars).',
    };
  }
  if (/\d{10,}/.test(trimmed.replace(/[-_./]/g, ''))) {
    return {
      valid: false,
      value: '',
      error: 'Avoid 10+ consecutive digits (do not enter phone, Aadhaar, or bank numbers).',
    };
  }
  if (/[A-Z]{5}\d{4}[A-Z]/i.test(trimmed)) {
    return {
      valid: false,
      value: '',
      error: 'Do not enter a PAN-like identifier in the reference label.',
    };
  }
  return { valid: true, value: trimmed, error: '' };
}

/**
 * Validates a local follow-up / compliance note draft.
 * Always forbids asserting `officiallyConfirmed: true` or `submittedByPlatform: true`.
 */
export function validateLocalEntryInput(input, { referenceDate = DEFAULT_REFERENCE_DATE } = {}) {
  const errors = {};
  const raw = input && typeof input === 'object' ? input : {};

  if (raw.officiallyConfirmed === true) {
    errors.officiallyConfirmed =
      'Local citizen notes cannot be marked as officially confirmed by this platform.';
  }
  if (raw.submittedByPlatform === true) {
    errors.submittedByPlatform =
      'This platform does not submit applications or complaints on a citizen’s behalf.';
  }

  const refCheck = validateMaskedReference(raw.maskedRef);
  if (!refCheck.valid) errors.maskedRef = refCheck.error;

  const entryKind = ENTRY_KINDS.includes(raw.entryKind) ? raw.entryKind : 'illegal_extraction_note';
  const label = String(raw.publicLabel ?? '').trim();
  if (label.length < 4) {
    errors.publicLabel = 'Enter a short public landmark or unit label (at least 4 characters).';
  } else if (label.length > MAX_LABEL_LENGTH) {
    errors.publicLabel = `Keep the label under ${MAX_LABEL_LENGTH} characters.`;
  }

  const stateId = String(raw.stateId ?? '').trim();
  if (!stateId) errors.stateId = 'Select a state or Union Territory (or Unverified / Other).';

  if (entryKind === 'illegal_extraction_note' && !COMPLAINT_ISSUE_IDS.includes(raw.issueType)) {
    errors.issueType = 'Select the suspected issue category.';
  }
  if (!USAGE_CATEGORY_IDS.includes(raw.usageCategory)) {
    errors.usageCategory = 'Select a usage category.';
  }
  if (!FOLLOW_UP_STAGES.includes(raw.stage)) {
    errors.stage = 'Select a valid local tracking stage.';
  }

  const observedDate = String(raw.observedDate ?? '').trim();
  if (!isValidIsoDate(observedDate)) {
    errors.observedDate = 'Enter a valid calendar date in YYYY-MM-DD format.';
  } else if (isValidIsoDate(referenceDate)) {
    const delta = daysBetweenIsoDates(referenceDate, observedDate);
    if (delta !== null && delta > 0) {
      errors.observedDate = 'Observation date cannot be after the selected reference date.';
    }
  }

  const coordsCheck = validateApproximateCoords(raw.approxCoords);
  if (!coordsCheck.valid) errors.approxCoords = coordsCheck.error;

  const notes = String(raw.notes ?? '').trim();
  if (notes.length < 10) {
    errors.notes = 'Add at least 10 characters of factual, public-vantage notes.';
  } else if (notes.length > MAX_NOTE_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTE_LENGTH} characters.`;
  }

  if (entryKind === 'illegal_extraction_note' && raw.safePublicVantageConfirmed !== true) {
    errors.safePublicVantageConfirmed =
      'Confirm the observation was noted safely from a public area without trespassing or confrontation.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      maskedRef: refCheck.value,
      entryKind,
      publicLabel: label,
      stateId,
      usageCategory: raw.usageCategory,
      issueType: COMPLAINT_ISSUE_IDS.includes(raw.issueType) ? raw.issueType : 'unpermitted_drilling',
      stage: raw.stage,
      observedDate,
      approxCoords: coordsCheck.value,
      notes,
      safePublicVantageConfirmed: Boolean(raw.safePublicVantageConfirmed),
    },
  };
}

/**
 * Validates a local source-correction / gap report draft.
 */
export function validateGapReportInput(input) {
  const errors = {};
  const raw = input && typeof input === 'object' ? input : {};
  const sourceId = String(raw.sourceId ?? '').trim();
  const stateId = String(raw.stateId ?? '').trim();
  const summary = String(raw.summary ?? '').trim();
  const officialUrlHint = String(raw.officialUrlHint ?? '').trim();

  if (!sourceId && !stateId) {
    errors.sourceId = 'Choose an existing source record or state jurisdiction to review.';
  }
  if (summary.length < 12) {
    errors.summary = 'Describe the broken link, date issue, conflict, or missing rule (at least 12 characters).';
  }
  if (officialUrlHint && !/^https:\/\//i.test(officialUrlHint)) {
    errors.officialUrlHint = 'Only HTTPS official portal URLs may be referenced.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

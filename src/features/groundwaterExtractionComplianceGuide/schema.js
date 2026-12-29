/**
 * Strict schema validators for the Groundwater Extraction Permission
 * and Borewell Compliance Guide (#6856).
 *
 * Pure functions only — safe for Node, browser, and SSR.
 */

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ALLOWED_SOURCE_STATUSES = new Set([
  'verified',
  'stale',
  'incomplete',
  'conflicting',
  'unavailable',
  'superseded',
]);

export const ALLOWED_DATA_KINDS = new Set([
  'official_reference',
  'illustrative_edge_case',
]);

export const ALLOWED_JURISDICTION_LEVELS = new Set([
  'national',
  'state',
  'ut',
  'district',
  'illustrative',
]);

export const ALLOWED_ASSESSMENT_UNITS = new Set([
  'safe',
  'semi_critical',
  'critical',
  'over_exploited',
  'saline',
  'unknown',
]);

export const ALLOWED_NOTIFIED_STATES = new Set([
  'notified',
  'non_notified',
  'unknown',
]);

export const ALLOWED_WELL_TYPES = new Set([
  'existing_borewell',
  'proposed_borewell',
  'open_well_or_dugwell',
  'not_sure',
]);

export const ALLOWED_LOG_CATEGORIES = new Set([
  'noc_application',
  'noc_renewal',
  'meter_calibration',
  'telemetry_check',
  'water_audit',
  'rwh_maintenance',
  'annual_compliance',
  'authority_query',
]);

export const ALLOWED_LOG_STATUSES = new Set([
  'planned',
  'in_progress',
  'submitted_officially',
  'awaiting_authority',
  'verified_on_portal',
  'needs_recheck',
]);

export const ALLOWED_ISSUE_TYPES = new Set([
  'broken_link',
  'outdated_notification',
  'conflicting_rule',
  'missing_state_or_district',
  'incorrect_threshold_or_timeline',
  'accessibility_or_clarity',
]);

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const trimmed = value.trim();
  const [year, month, day] = trimmed.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Parses an ISO YYYY-MM-DD date string to a UTC midnight timestamp, or null if invalid.
 */
export function parseIsoDateUtc(value) {
  if (!isValidIsoDate(value)) return null;
  const [year, month, day] = value.trim().split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * Validates an official source catalog record.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!String(source.id || '').trim()) errors.push('Source id is required.');
  if (!String(source.title || '').trim()) errors.push('Source title is required.');
  if (!String(source.authority || '').trim()) errors.push('Issuing authority is required.');
  if (!String(source.jurisdiction || '').trim()) errors.push('Jurisdiction is required.');
  if (!String(source.applicableVersion || '').trim()) {
    errors.push('Applicable version or notification label is required.');
  }
  if (!ALLOWED_JURISDICTION_LEVELS.has(source.level)) {
    errors.push('Jurisdiction level must be national, state, ut, district, or illustrative.');
  }
  if (!ALLOWED_DATA_KINDS.has(source.dataKind)) {
    errors.push('dataKind must be official_reference or illustrative_edge_case.');
  }
  if (!ALLOWED_SOURCE_STATUSES.has(source.dataStatus)) {
    errors.push('dataStatus must be verified, stale, incomplete, conflicting, unavailable, or superseded.');
  }
  if (source.lastVerifiedDate && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD date.');
  }
  if (source.url) {
    try {
      const parsed = new URL(source.url);
      if (parsed.protocol !== 'https:') {
        errors.push('Source URL must use https://.');
      }
      if (parsed.username || parsed.password) {
        errors.push('Source URL must not contain embedded credentials.');
      }
    } catch {
      errors.push('Source URL is malformed.');
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates the guided pathway finder inputs before resolving regulators.
 */
export function validatePathwayInput(input, validStateCodes = [], validUseIds = []) {
  const fieldErrors = {};
  const stateCode = String(input?.stateCode || '').trim();
  const useCategory = String(input?.useCategory || '').trim();
  const assessmentUnit = String(input?.assessmentUnit || 'unknown').trim();
  const notifiedArea = String(input?.notifiedArea || 'unknown').trim();
  const wellType = String(input?.wellType || 'not_sure').trim();
  const extractionKldRaw = input?.extractionKld;
  const districtLabel = String(input?.districtLabel || '').trim();

  if (!stateCode) {
    fieldErrors.stateCode = 'Select a State or Union Territory (or "Other / Not listed").';
  } else if (validStateCodes.length > 0 && !validStateCodes.includes(stateCode)) {
    fieldErrors.stateCode = 'Selected State or Union Territory is not recognized.';
  }

  if (!useCategory) {
    fieldErrors.useCategory = 'Select a groundwater use category.';
  } else if (validUseIds.length > 0 && !validUseIds.includes(useCategory)) {
    fieldErrors.useCategory = 'Selected groundwater use category is not recognized.';
  }

  if (!ALLOWED_ASSESSMENT_UNITS.has(assessmentUnit)) {
    fieldErrors.assessmentUnit = 'Select a valid assessment-unit category.';
  }

  if (!ALLOWED_NOTIFIED_STATES.has(notifiedArea)) {
    fieldErrors.notifiedArea = 'Select whether the area is notified, non-notified, or unknown.';
  }

  if (!ALLOWED_WELL_TYPES.has(wellType)) {
    fieldErrors.wellType = 'Select a valid borewell/well status.';
  }

  if (extractionKldRaw !== '' && extractionKldRaw !== null && extractionKldRaw !== undefined) {
    const kld = Number(extractionKldRaw);
    if (!Number.isFinite(kld) || kld < 0 || kld > 100000) {
      fieldErrors.extractionKld = 'Enter an estimated volume between 0 and 100,000 KLD, or leave blank.';
    }
  }

  if (districtLabel.length > 80) {
    fieldErrors.districtLabel = 'Keep district/block label to 80 characters or fewer.';
  }

  const messages = Object.values(fieldErrors);
  return { valid: messages.length === 0, fieldErrors, errors: messages };
}

/**
 * Validates the renewal window calculator input.
 */
export function validateRenewalInput(input) {
  const fieldErrors = {};
  const expiryDate = String(input?.expiryDate || '').trim();
  const submissionDate = String(input?.submissionDate || '').trim();
  const advanceDays = Number(input?.advanceDays ?? 90);

  if (!expiryDate) {
    fieldErrors.expiryDate = 'Enter your existing NOC or permit expiry date (YYYY-MM-DD).';
  } else if (!isValidIsoDate(expiryDate)) {
    fieldErrors.expiryDate = 'Expiry date must be a valid calendar date in YYYY-MM-DD format.';
  }

  if (submissionDate && !isValidIsoDate(submissionDate)) {
    fieldErrors.submissionDate = 'Submission date must be a valid calendar date in YYYY-MM-DD format.';
  }

  if (!Number.isInteger(advanceDays) || advanceDays < 1 || advanceDays > 365) {
    fieldErrors.advanceDays = 'Advance filing window must be a whole number between 1 and 365 days.';
  }

  const messages = Object.values(fieldErrors);
  return { valid: messages.length === 0, fieldErrors, errors: messages };
}

/**
 * Validates a local compliance tracking log entry.
 */
export function validateComplianceLogEntry(input) {
  const fieldErrors = {};
  const label = String(input?.label || '').trim();
  const category = String(input?.category || '').trim();
  const status = String(input?.status || '').trim();
  const dueDate = String(input?.dueDate || '').trim();
  const notes = String(input?.notes || '').trim();

  if (label.length < 3 || label.length > 100) {
    fieldErrors.label = 'Enter a short non-personal label (3–100 characters), e.g., "Unit A meter calibration".';
  }
  if (!ALLOWED_LOG_CATEGORIES.has(category)) {
    fieldErrors.category = 'Choose a valid compliance task category.';
  }
  if (!ALLOWED_LOG_STATUSES.has(status)) {
    fieldErrors.status = 'Choose a valid task status.';
  }
  if (dueDate && !isValidIsoDate(dueDate)) {
    fieldErrors.dueDate = 'Target or due date must be a valid YYYY-MM-DD date.';
  }
  if (notes.length > 500) {
    fieldErrors.notes = 'Keep notes within 500 characters and omit personal or plot identifiers.';
  }

  const messages = Object.values(fieldErrors);
  return { valid: messages.length === 0, fieldErrors, errors: messages };
}

/**
 * Validates an outdated-information / data-gap report draft.
 */
export function validateGapReportInput(input) {
  const fieldErrors = {};
  const issueType = String(input?.issueType || '').trim();
  const jurisdiction = String(input?.jurisdiction || '').trim();
  const description = String(input?.description || '').trim();
  const suggestedUrl = String(input?.suggestedUrl || '').trim();

  if (!ALLOWED_ISSUE_TYPES.has(issueType)) {
    fieldErrors.issueType = 'Select the type of issue you noticed.';
  }
  if (jurisdiction.length < 2 || jurisdiction.length > 100) {
    fieldErrors.jurisdiction = 'Specify the affected State, UT, or district (2–100 characters).';
  }
  if (description.length < 15 || description.length > 1000) {
    fieldErrors.description = 'Describe what looks outdated, missing, or conflicting (15–1000 characters).';
  }
  if (suggestedUrl) {
    try {
      const parsed = new URL(suggestedUrl);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        fieldErrors.suggestedUrl = 'Suggested official link must start with https:// and contain no credentials.';
      }
    } catch {
      fieldErrors.suggestedUrl = 'Suggested official link is not a valid URL.';
    }
  }

  const messages = Object.values(fieldErrors);
  return { valid: messages.length === 0, fieldErrors, errors: messages };
}

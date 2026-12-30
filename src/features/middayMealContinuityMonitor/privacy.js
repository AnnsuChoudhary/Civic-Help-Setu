/**
 * Privacy minimization and PII redaction utilities for the
 * Public School Mid-Day Meal Quality and Service Continuity Monitor (#6936).
 *
 * Design principles:
 *  - Collect only institutional/school-level continuity & quality metadata
 *    (never student, parent, or cook personal data).
 *  - Automatically redact Indian identifiers, phone numbers, emails, PAN, IFSC,
 *    ration card IDs, bank account numbers, student/child/staff name cues,
 *    roll numbers, dates of birth, and overly precise GPS coordinates.
 *  - Neutralize spreadsheet formula prefixes during CSV export.
 *  - Strip control characters and sanitize runtime error messages.
 */

const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const MOBILE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PAN_REGEX = /\b[A-Z]{5}\d{4}[A-Z]\b/gi;
const IFSC_REGEX = /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi;
const RATION_CARD_REGEX = /\b(?:ration|rc|bpl|aay|phh)\s*(?:no\.?|number|#|:)?\s*[A-Z0-9/-]{6,18}\b/gi;
const BANK_ACCOUNT_REGEX = /\b(?:a\/c|acct|account)\s*(?:no\.?|number|#|:)?\s*\d{9,18}\b/gi;
const PERSON_NAME_CUE_REGEX =
  /\b(?:child|student|pupil|minor|kid|parent|guardian|cook|helper|teacher|beneficiary)\s*(?:name)?\s*[:=-]\s*[A-Za-z][A-Za-z\s.]{1,35}/gi;
const ROLL_NO_REGEX = /\b(?:roll|admission|sr\.?\s*no|enrol(?:l)?ment)\s*(?:no\.?|number|#|:)?\s*[A-Z0-9/-]{2,18}\b/gi;
const DOB_REGEX = /\b(?:dob|date of birth|born)\s*[:=-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi;
const PRECISE_GPS_REGEX = /(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})/g;

function stripControlChars(value) {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      (code >= 0 && code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127
    ) {
      continue;
    }
    out += value[i];
  }
  return out;
}

export function roundCoordinatePair(latStr, lonStr) {
  const lat = Number(latStr);
  const lon = Number(lonStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '[REDACTED-GPS]';
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return '[REDACTED-GPS]';
  return `${lat.toFixed(2)}, ${lon.toFixed(2)} (~1km approx)`;
}

/**
 * Redacts personal data, student/staff-identifying cues, roll numbers, and
 * high-precision coordinates from free text before storage, display, or export.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') {
    return { text: '', redactions: [], hadSensitiveData: false };
  }

  let text = stripControlChars(input).trim();
  const redactions = [];

  const applyRule = (regex, label, replacer) => {
    let matched = false;
    text = text.replace(regex, (...args) => {
      matched = true;
      return typeof replacer === 'function' ? replacer(...args) : replacer;
    });
    if (matched) redactions.push(label);
  };

  applyRule(RATION_CARD_REGEX, 'ration_card_id', '[REDACTED-RATION-ID]');
  applyRule(BANK_ACCOUNT_REGEX, 'bank_account', '[REDACTED-ACCOUNT]');
  applyRule(AADHAAR_REGEX, 'aadhaar_number', '[REDACTED-AADHAAR]');
  applyRule(MOBILE_REGEX, 'phone_number', '[REDACTED-PHONE]');
  applyRule(EMAIL_REGEX, 'email_address', '[REDACTED-EMAIL]');
  applyRule(PAN_REGEX, 'pan_number', '[REDACTED-PAN]');
  applyRule(IFSC_REGEX, 'ifsc_code', '[REDACTED-IFSC]');
  applyRule(PERSON_NAME_CUE_REGEX, 'person_or_minor_name', '[REDACTED-NAME]');
  applyRule(ROLL_NO_REGEX, 'student_identifier', '[REDACTED-STUDENT-ID]');
  applyRule(DOB_REGEX, 'date_of_birth', '[REDACTED-DOB]');
  applyRule(PRECISE_GPS_REGEX, 'precise_gps_rounded', (_, lat, lon) =>
    roundCoordinatePair(lat, lon),
  );

  return {
    text,
    redactions,
    hadSensitiveData: redactions.length > 0,
  };
}

/**
 * Sanitizes a user-created continuity/quality logbook entry before storing or exporting.
 */
export function sanitizeMonitorEntry(raw) {
  const titleRes = redactSensitiveText(raw?.title || '');
  const schoolRes = redactSensitiveText(raw?.schoolLabel || '');
  const wardRes = redactSensitiveText(raw?.wardOrBlock || '');
  const notesRes = redactSensitiveText(raw?.notes || '');

  const combinedRedactions = Array.from(
    new Set([
      ...titleRes.redactions,
      ...schoolRes.redactions,
      ...wardRes.redactions,
      ...notesRes.redactions,
    ]),
  );

  const missedDaysNum = Number(raw?.missedMealDays ?? 0);
  const safeMissedDays = Number.isFinite(missedDaysNum)
    ? Math.max(0, Math.min(366, Math.round(missedDaysNum)))
    : 0;

  const sanitized = {
    id: String(raw?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
    title: titleRes.text.slice(0, 120),
    schoolLabel: schoolRes.text.slice(0, 48),
    wardOrBlock: wardRes.text.slice(0, 64),
    stateCode: String(raw?.stateCode || 'GENERIC').toUpperCase().slice(0, 12),
    schoolType: String(raw?.schoolType || 'government'),
    kitchenModel: String(raw?.kitchenModel || 'school_based_kitchen'),
    localBodyType: String(raw?.localBodyType || 'gram_panchayat'),
    areaContext: String(raw?.areaContext || 'general_rural'),
    domain: String(raw?.domain || 'service_continuity'),
    categoryId: String(raw?.categoryId || 'foodgrain_supply_break'),
    interruptionDuration: String(raw?.interruptionDuration || 'one_to_two_days'),
    missedMealDays: safeMissedDays,
    severity: String(raw?.severity || 'medium'),
    status: String(raw?.status || 'observed'),
    dataQuality: String(raw?.dataQuality || 'incomplete'),
    observationDate:
      typeof raw?.observationDate === 'string' ? raw.observationDate.trim().slice(0, 10) : '',
    notes: notesRes.text.slice(0, 500),
    photoSafetyConfirmed: Boolean(raw?.photoSafetyConfirmed),
    redactionCount: combinedRedactions.length,
    redactedTypes: combinedRedactions,
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt.slice(0, 32) : '',
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt.slice(0, 32) : '',
  };

  return {
    entry: sanitized,
    redactions: combinedRedactions,
    hadSensitiveData: combinedRedactions.length > 0,
  };
}

/**
 * Neutralizes spreadsheet formula injection prefixes and redacts PII in CSV cells.
 */
export function sanitizeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const redacted = redactSensitiveText(raw).text;
  const formulaSafe = /^[=+\-@\t\r]/.test(redacted) ? `'${redacted}` : redacted;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildSanitizedCsvExport(entries) {
  const headers = [
    'id',
    'title',
    'schoolLabel',
    'wardOrBlock',
    'stateCode',
    'schoolType',
    'kitchenModel',
    'localBodyType',
    'areaContext',
    'domain',
    'categoryId',
    'interruptionDuration',
    'missedMealDays',
    'severity',
    'status',
    'dataQuality',
    'observationDate',
    'notes',
    'redactionCount',
  ];
  const rows = [headers.join(',')];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const { entry: safe } = sanitizeMonitorEntry(entry);
    rows.push(headers.map((key) => sanitizeCsvCell(safe[key])).join(','));
  }
  return rows.join('\n');
}

export function buildSanitizedJsonExport(state, metadata = {}) {
  const safeEntries = (Array.isArray(state?.entries) ? state.entries : []).map(
    (item) => sanitizeMonitorEntry(item).entry,
  );
  const safeCorrections = (Array.isArray(state?.correctionDrafts)
    ? state.correctionDrafts
    : []
  ).map((draft) => ({
    id: String(draft?.id || '').slice(0, 64),
    sourceId: String(draft?.sourceId || '').slice(0, 80),
    issueType: String(draft?.issueType || '').slice(0, 40),
    summary: redactSensitiveText(draft?.summary || '').text.slice(0, 500),
    suggestedUrl:
      typeof draft?.suggestedUrl === 'string' ? draft.suggestedUrl.trim().slice(0, 240) : '',
    createdAt: String(draft?.createdAt || '').slice(0, 32),
    submittedExternally: false,
  }));

  return JSON.stringify(
    {
      exportedAt: metadata.exportedAt || new Date().toISOString(),
      schemaVersion: state?.schemaVersion || '1.0.0',
      notice:
        'Local export only. Civic Help Setu does not upload, submit, or verify these records with any government authority. Sensitive identifiers, student references, and precise GPS coordinates are automatically redacted.',
      privacyMinimization: {
        childPiiAllowed: false,
        preciseGpsRounding: '~1km (2 decimal places)',
        automaticRedactionEnabled: true,
      },
      checkedDocs: Array.isArray(state?.checkedDocs) ? state.checkedDocs : [],
      checkedSafetySteps: Array.isArray(state?.checkedSafetySteps) ? state.checkedSafetySteps : [],
      entries: safeEntries,
      correctionDrafts: safeCorrections,
    },
    null,
    2,
  );
}

export function sanitizeRuntimeError(error) {
  if (!error) return 'An unexpected local error occurred.';
  const msg = typeof error === 'string' ? error : String(error.message || 'Unexpected error.');
  const { text } = redactSensitiveText(msg);
  return text.slice(0, 220) || 'An unexpected local error occurred.';
}

export const DEFAULT_REFERENCE_DATE = '2026-12-29';
export const STALE_AFTER_DAYS = 180;

export const ALLOWED_SOURCE_STATUSES = Object.freeze([
  'verified',
  'stale',
  'expired',
  'conflicting',
  'unavailable',
]);

export const ALLOWED_DATA_KINDS = Object.freeze([
  'official_reference',
  'illustrative_edge_case',
]);

export const ALLOWED_JURISDICTIONS = Object.freeze([
  'indian_railways_national',
  'zonal_divisional_railway',
  'metro_or_state_rail',
  'statutory_disability_body',
  'consumer_and_administrative',
  'international_non_scope',
]);

export const ALLOWED_TICKET_CHANNELS = Object.freeze([
  'e_ticket',
  'counter_ticket',
]);

export const ALLOWED_BOOKING_STATES = Object.freeze([
  'confirmed',
  'tatkal',
  'rac',
  'waitlisted',
  'partially_used',
]);

export const ALLOWED_DISRUPTION_REASONS = Object.freeze([
  'normal_cancel',
  'train_cancelled',
  'train_late_gt_3h',
  'ac_failure',
  'lower_class',
  'partially_confirmed_party',
  'accessibility_or_berth_issue',
]);

export const ALLOWED_RAIL_CLASSES = Object.freeze([
  '1A',
  'EC',
  'FC',
  '2A',
  '3A',
  '3E',
  'CC',
  'SL',
  '2S',
]);

export const ALLOWED_FOLLOW_UP_STAGES = Object.freeze([
  'planned',
  'requested_officially',
  'escalated_railmadad_or_drm',
  'tdr_submitted_officially',
  'resolved_verified',
]);

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isOfficialHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host === 'localhost') return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string' || source.id.trim().length < 3) {
    errors.push('Source id must be at least 3 characters.');
  }
  if (!source.title || typeof source.title !== 'string' || source.title.trim().length < 5) {
    errors.push('Source title must be at least 5 characters.');
  }
  if (!source.authority || typeof source.authority !== 'string' || !source.authority.trim()) {
    errors.push('Source authority is required.');
  }
  if (!ALLOWED_JURISDICTIONS.includes(source.jurisdiction)) {
    errors.push(`Unsupported jurisdiction: ${String(source.jurisdiction)}`);
  }
  if (!ALLOWED_SOURCE_STATUSES.includes(source.dataStatus)) {
    errors.push(`Unsupported dataStatus: ${String(source.dataStatus)}`);
  }
  if (!ALLOWED_DATA_KINDS.includes(source.dataKind)) {
    errors.push(`Unsupported dataKind: ${String(source.dataKind)}`);
  }
  if (source.url && !isOfficialHttpsUrl(source.url)) {
    errors.push('Source url must be a valid public HTTPS URL.');
  }
  if (source.lastVerifiedDate && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  if (source.expiresOn && !isValidIsoDate(source.expiresOn)) {
    errors.push('expiresOn must be a valid YYYY-MM-DD calendar date.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateAssistancePlanInput(input = {}) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Invalid assistance planner input.' } };
  }
  if (!ALLOWED_JURISDICTIONS.includes(input.jurisdiction)) {
    errors.jurisdiction = 'Select a valid rail jurisdiction.';
  }
  if (input.journeyDate && !isValidIsoDate(input.journeyDate)) {
    errors.journeyDate = 'Enter a valid journey date in YYYY-MM-DD format.';
  }
  if (input.ticketChannel && !ALLOWED_TICKET_CHANNELS.includes(input.ticketChannel)) {
    errors.ticketChannel = 'Select either IRCTC e-ticket or PRS counter ticket.';
  }
  if (
    input.needs !== undefined &&
    (!Array.isArray(input.needs) || input.needs.some((item) => typeof item !== 'string'))
  ) {
    errors.needs = 'Assistance needs must be a list of service identifiers.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRefundCheckerInput(input = {}) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Invalid refund checker input.' } };
  }
  if (!ALLOWED_JURISDICTIONS.includes(input.jurisdiction)) {
    errors.jurisdiction = 'Select a valid rail jurisdiction.';
  }
  if (input.jurisdiction === 'indian_railways_national' || input.jurisdiction === 'zonal_divisional_railway') {
    if (!ALLOWED_TICKET_CHANNELS.includes(input.ticketChannel)) {
      errors.ticketChannel = 'Select whether you hold an e-ticket or a PRS counter ticket.';
    }
    if (!ALLOWED_BOOKING_STATES.includes(input.bookingState)) {
      errors.bookingState = 'Select a valid booking state (Confirmed, Tatkal, RAC, Waitlisted, or Partially Used).';
    }
    if (!ALLOWED_DISRUPTION_REASONS.includes(input.disruptionReason)) {
      errors.disruptionReason = 'Select a valid cancellation or disruption reason.';
    }
    if (input.railClass && !ALLOWED_RAIL_CLASSES.includes(input.railClass)) {
      errors.railClass = 'Select a supported railway travel class.';
    }
    if (
      input.disruptionReason === 'normal_cancel' &&
      (input.bookingState === 'confirmed' || input.bookingState === 'rac' || input.bookingState === 'waitlisted')
    ) {
      if (input.hoursBeforeDeparture === '' || input.hoursBeforeDeparture === null || input.hoursBeforeDeparture === undefined) {
        errors.hoursBeforeDeparture = 'Enter approximate hours remaining before scheduled departure.';
      } else {
        const hrs = Number(input.hoursBeforeDeparture);
        if (!Number.isFinite(hrs) || hrs < -72 || hrs > 2880) {
          errors.hoursBeforeDeparture = 'Hours before departure must be a valid number between -72 and 2880.';
        }
      }
    }
    if (input.farePaidInr !== '' && input.farePaidInr !== null && input.farePaidInr !== undefined) {
      const fare = Number(input.farePaidInr);
      if (!Number.isFinite(fare) || fare < 0 || fare > 200000) {
        errors.farePaidInr = 'Fare paid must be a number between ₹0 and ₹2,00,000.';
      }
    }
    if (input.passengerCount !== '' && input.passengerCount !== null && input.passengerCount !== undefined) {
      const count = Number(input.passengerCount);
      if (!Number.isInteger(count) || count < 1 || count > 6) {
        errors.passengerCount = 'Passenger count must be a whole number between 1 and 6.';
      }
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFollowUpEntry(entry = {}) {
  const errors = {};
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: { form: 'Follow-up entry must be an object.' } };
  }
  if (!entry.title || typeof entry.title !== 'string' || entry.title.trim().length < 4) {
    errors.title = 'Enter a short non-sensitive summary (at least 4 characters).';
  }
  if (!ALLOWED_FOLLOW_UP_STAGES.includes(entry.stage)) {
    errors.stage = 'Select a valid tracking stage.';
  }
  if (!isValidIsoDate(entry.date)) {
    errors.date = 'Enter a valid date (YYYY-MM-DD).';
  }
  if (entry.nextActionDate && !isValidIsoDate(entry.nextActionDate)) {
    errors.nextActionDate = 'Next follow-up date must be YYYY-MM-DD.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateGapReportInput(input = {}) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Gap report must be an object.' } };
  }
  if (!input.sourceId || typeof input.sourceId !== 'string' || !input.sourceId.trim()) {
    errors.sourceId = 'Choose the affected source or policy topic.';
  }
  if (!input.issueType || !['broken_link', 'outdated_rule', 'conflicting_info', 'missing_station_info', 'translation_issue'].includes(input.issueType)) {
    errors.issueType = 'Select the type of discrepancy observed.';
  }
  if (!input.summary || typeof input.summary !== 'string' || input.summary.trim().length < 10) {
    errors.summary = 'Describe what needs checking (at least 10 characters, without personal data).';
  }
  if (input.proposedOfficialUrl && !isOfficialHttpsUrl(input.proposedOfficialUrl)) {
    errors.proposedOfficialUrl = 'Proposed source link must be a valid public HTTPS URL.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

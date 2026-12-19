/**
 * Government Office Queue Token Fairness and Accessibility Feedback (#3589)
 *
 * Privacy-by-design civic feedback service:
 * - Anonymous submissions only: no login, names, faces/photos, or token numbers required or accepted.
 * - Rejects accidental PII (Aadhaar, PAN, phone, email) and token/slip numbers.
 * - Aggregates wait-band, token-process, and accessibility-barrier trends ONLY when
 *   the minimum privacy threshold (k >= 5) is met, never exposing individual visits.
 * - Generates a printable visit note paired with official feedback channels from CIVIC_OFFICES
 *   and national grievance portals (CPGRAMS, DEPwD).
 */

import { CIVIC_OFFICES } from '../data/locationOffices.js';
import { SERVICE_COUNTERS } from './civicOfficeQueueStatusBoardService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const MIN_PRIVACY_THRESHOLD = 5;
export const MAX_BARRIER_NOTE_LENGTH = 240;
export const MAX_CUSTOM_OFFICE_LENGTH = 100;
export const MAX_HISTORY_DAYS = 365;
export const STORAGE_KEY = 'civic_help_setu_queue_fairness_feedback_v1';

export const QUEUE_SERVICE_COUNTERS = Object.freeze(
  SERVICE_COUNTERS.filter((counter) => counter.id !== 'all')
);

export const WAIT_BANDS = Object.freeze([
  { id: 'under_15', label: 'Under 15 minutes' },
  { id: '15_30', label: '15-30 minutes' },
  { id: '30_60', label: '30-60 minutes' },
  { id: '60_120', label: '1-2 hours' },
  { id: 'over_120', label: 'Over 2 hours' },
  { id: 'turned_away', label: 'Tokens exhausted / turned away' },
]);

export const TOKEN_PROCESS_OPTIONS = Object.freeze([
  { id: 'digital_display_fair', label: 'Digital or paper token issued and called in order' },
  { id: 'manual_slip_unclear', label: 'Manual slip/register without visible queue order' },
  { id: 'first_come_no_token', label: 'Standing queue only — no tokens issued' },
  { id: 'token_exhausted_early', label: 'Tokens exhausted before posted counter hours' },
  { id: 'priority_bypass_concern', label: 'Unannounced bypass or queue-jumping concern' },
  { id: 'online_slot_not_honored', label: 'Online appointment or e-token not honored' },
  { id: 'system_offline', label: 'Token dispenser or display screen offline' },
]);

export const ACCESSIBILITY_BARRIERS = Object.freeze([
  {
    id: 'missing_priority_seating',
    label: 'Missing or occupied priority seating (seniors, pregnant visitors, persons with disabilities)',
  },
  {
    id: 'unclear_announcements',
    label: 'Unclear or inaudible token announcements / missing visual display',
  },
  {
    id: 'no_priority_counter',
    label: 'No accessible or priority queue counter available',
  },
  {
    id: 'step_or_ramp_barrier',
    label: 'Steps without ramp, narrow queue rail, or non-working lift',
  },
  {
    id: 'no_shade_water_rest',
    label: 'Missing shade, drinking water, or rest area during wait',
  },
  {
    id: 'no_assistance_or_signage',
    label: 'Missing helpdesk assistance, Braille/tactile signage, or clear counter signage',
  },
  {
    id: 'none_observed',
    label: 'No accessibility barriers observed during this visit',
  },
]);

export const OFFICIAL_GRIEVANCE_CHANNELS = Object.freeze([
  {
    id: 'cpgrams',
    name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    url: 'https://pgportal.gov.in/',
    scope: 'Central & State government department service-delivery grievances',
  },
  {
    id: 'depwd',
    name: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    url: 'https://disabilityaffairs.gov.in/',
    scope: 'Public building and counter accessibility barrier complaints (RPwD Act)',
  },
]);

export const PRIVACY_BOUNDARY_NOTICE =
  'Anonymous feedback only: do not enter names, upload photos/faces, or enter token, Aadhaar, PAN, or phone numbers. Trends stay hidden until at least 5 anonymous reports exist.';

const DISALLOWED_PAYLOAD_KEYS = new Set([
  'name',
  'fullName',
  'citizenName',
  'visitorName',
  'face',
  'faceImage',
  'photo',
  'selfie',
  'avatar',
  'image',
  'tokenNumber',
  'tokenNo',
  'slipNumber',
  'receiptNumber',
  'aadhaar',
  'pan',
  'phone',
  'mobile',
  'email',
  'userId',
  'actorId',
  'ip',
  'ipAddress',
  'otp',
  'biometric',
]);

const SENSITIVE_TEXT_PATTERNS = [
  {
    id: 'aadhaar',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    message: 'Possible 12-digit Aadhaar or identity number detected. Remove personal ID numbers.',
  },
  {
    id: 'pan',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Possible PAN number detected. Remove personal tax identifiers.',
  },
  {
    id: 'phone',
    regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    message: 'Possible 10-digit phone number detected. Do not include personal contact numbers.',
  },
  {
    id: 'email',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    message: 'Email address detected. Submit feedback anonymously without contact details.',
  },
  {
    id: 'token_number',
    regex: /\b(?:token|slip|queue)\s*(?:no\.?|number|#|:)\s*[A-Z0-9-]*\d+\b/i,
    message: 'Token or slip number detected. Never include your personal token number.',
  },
  {
    id: 'self_identification',
    regex: /\b(?:my\s+name\s+is|i\s+am)\s+[A-Za-z]{2,}\b/i,
    message: 'Possible personal name detected. Keep feedback strictly anonymous.',
  },
];

export const FEEDBACK_WORKFLOW_STATES = Object.freeze({
  IDLE: 'idle',
  EDITING: 'editing',
  SUBMITTING: 'submitting',
  VALIDATION_ERROR: 'validation_error',
  PII_REJECTED: 'pii_rejected',
  STORAGE_ERROR: 'storage_error',
  SUBMITTED: 'submitted',
});

export const WORKFLOW_TRANSITIONS = Object.freeze({
  [FEEDBACK_WORKFLOW_STATES.IDLE]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
    FEEDBACK_WORKFLOW_STATES.VALIDATION_ERROR,
    FEEDBACK_WORKFLOW_STATES.PII_REJECTED,
  ],
  [FEEDBACK_WORKFLOW_STATES.EDITING]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
    FEEDBACK_WORKFLOW_STATES.VALIDATION_ERROR,
    FEEDBACK_WORKFLOW_STATES.PII_REJECTED,
    FEEDBACK_WORKFLOW_STATES.IDLE,
  ],
  [FEEDBACK_WORKFLOW_STATES.SUBMITTING]: [
    FEEDBACK_WORKFLOW_STATES.SUBMITTED,
    FEEDBACK_WORKFLOW_STATES.VALIDATION_ERROR,
    FEEDBACK_WORKFLOW_STATES.PII_REJECTED,
    FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR,
  ],
  [FEEDBACK_WORKFLOW_STATES.VALIDATION_ERROR]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
    FEEDBACK_WORKFLOW_STATES.IDLE,
  ],
  [FEEDBACK_WORKFLOW_STATES.PII_REJECTED]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
    FEEDBACK_WORKFLOW_STATES.IDLE,
  ],
  [FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
    FEEDBACK_WORKFLOW_STATES.SUBMITTED,
    FEEDBACK_WORKFLOW_STATES.IDLE,
  ],
  [FEEDBACK_WORKFLOW_STATES.SUBMITTED]: [
    FEEDBACK_WORKFLOW_STATES.EDITING,
    FEEDBACK_WORKFLOW_STATES.IDLE,
    FEEDBACK_WORKFLOW_STATES.SUBMITTING,
  ],
});

export const AGGREGATE_VISIBILITY_STATES = Object.freeze({
  EMPTY: 'empty',
  SUPPRESSED_BELOW_THRESHOLD: 'suppressed_below_threshold',
  VISIBLE: 'visible',
});

export function canTransitionWorkflowState(fromState, toState) {
  const allowed = WORKFLOW_TRANSITIONS[fromState];
  return Array.isArray(allowed) && allowed.includes(toState);
}

export function createInitialWorkflowState() {
  return {
    status: FEEDBACK_WORKFLOW_STATES.IDLE,
    errors: [],
    fieldErrors: {},
    submittedNote: null,
    officialChannel: null,
    storageWarning: '',
  };
}

export function feedbackWorkflowReducer(state, action) {
  const current = state || createInitialWorkflowState();

  switch (action?.type) {
    case 'FIELD_CHANGED': {
      if (!canTransitionWorkflowState(current.status, FEEDBACK_WORKFLOW_STATES.EDITING)) {
        return current;
      }
      return {
        ...current,
        status: FEEDBACK_WORKFLOW_STATES.EDITING,
        errors: [],
        fieldErrors: {},
        storageWarning: '',
      };
    }
    case 'SUBMIT_START': {
      if (!canTransitionWorkflowState(current.status, FEEDBACK_WORKFLOW_STATES.SUBMITTING)) {
        return current;
      }
      return {
        ...current,
        status: FEEDBACK_WORKFLOW_STATES.SUBMITTING,
        errors: [],
        fieldErrors: {},
        storageWarning: '',
      };
    }
    case 'SUBMIT_VALIDATION_FAILED': {
      const target = action.isPii
        ? FEEDBACK_WORKFLOW_STATES.PII_REJECTED
        : FEEDBACK_WORKFLOW_STATES.VALIDATION_ERROR;
      if (!canTransitionWorkflowState(current.status, target)) {
        return current;
      }
      return {
        ...current,
        status: target,
        errors: Array.isArray(action.errors) ? action.errors : ['Please check your entries.'],
        fieldErrors: action.fieldErrors || {},
      };
    }
    case 'SUBMIT_STORAGE_FAILED': {
      if (!canTransitionWorkflowState(current.status, FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR)) {
        return current;
      }
      return {
        ...current,
        status: FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR,
        errors: [action.error || 'Could not save to local browser storage.'],
        submittedNote: action.printableNote || null,
        officialChannel: action.officialChannel || null,
        storageWarning:
          action.error ||
          'Local storage unavailable; your printable visit note is still ready below.',
      };
    }
    case 'SUBMIT_SUCCEEDED': {
      if (!canTransitionWorkflowState(current.status, FEEDBACK_WORKFLOW_STATES.SUBMITTED)) {
        return current;
      }
      return {
        ...current,
        status: FEEDBACK_WORKFLOW_STATES.SUBMITTED,
        errors: [],
        fieldErrors: {},
        submittedNote: action.printableNote || null,
        officialChannel: action.officialChannel || null,
        storageWarning: '',
      };
    }
    case 'RESET': {
      if (!canTransitionWorkflowState(current.status, FEEDBACK_WORKFLOW_STATES.IDLE)) {
        return current;
      }
      return createInitialWorkflowState();
    }
    default:
      return current;
  }
}

export function detectQueueFeedbackPII(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitiveData: false, issues: [] };
  }
  const issues = [];
  for (const rule of SENSITIVE_TEXT_PATTERNS) {
    if (rule.regex.test(text)) {
      issues.push(rule.message);
    }
  }
  return {
    hasSensitiveData: issues.length > 0,
    issues: [...new Set(issues)],
  };
}

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateQueueFeedbackInput(payload, referenceDate = new Date()) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      isPii: false,
      errors: ['Feedback payload must be an object.'],
      fieldErrors: {},
      sanitized: null,
    };
  }

  for (const key of Object.keys(payload)) {
    if (DISALLOWED_PAYLOAD_KEYS.has(key)) {
      return {
        valid: false,
        isPii: true,
        errors: [`Personal or identifying field "${key}" is not allowed.`],
        fieldErrors: {},
        sanitized: null,
      };
    }
  }

  const errors = [];
  const fieldErrors = {};
  let isPii = false;

  const officeId = typeof payload.officeId === 'string' ? payload.officeId.trim() : '';
  const knownOffice = CIVIC_OFFICES.find((office) => office.id === officeId) || null;
  const customOfficeName = sanitizePlainText(payload.customOfficeName || '', {
    max: MAX_CUSTOM_OFFICE_LENGTH,
    multiline: false,
  });

  if (!officeId) {
    const msg = 'Select a public office or choose "Other public office".';
    errors.push(msg);
    fieldErrors.officeId = msg;
  } else if (officeId === 'other') {
    if (customOfficeName.length < 3) {
      const msg = 'Enter an office name (at least 3 characters) without personal details.';
      errors.push(msg);
      fieldErrors.customOfficeName = msg;
    } else {
      const officePii = detectQueueFeedbackPII(customOfficeName);
      if (officePii.hasSensitiveData) {
        isPii = true;
        errors.push(...officePii.issues);
        fieldErrors.customOfficeName = officePii.issues[0];
      }
    }
  } else if (!knownOffice) {
    const msg = 'Selected office was not found in the directory.';
    errors.push(msg);
    fieldErrors.officeId = msg;
  }

  const serviceCounter =
    typeof payload.serviceCounter === 'string' ? payload.serviceCounter.trim() : '';
  const validCounter = QUEUE_SERVICE_COUNTERS.find((c) => c.id === serviceCounter);
  if (!validCounter) {
    const msg = 'Select a valid service counter.';
    errors.push(msg);
    fieldErrors.serviceCounter = msg;
  }

  const visitDate = typeof payload.visitDate === 'string' ? payload.visitDate.trim() : '';
  if (!isValidCalendarDate(visitDate)) {
    const msg = 'Enter a valid visit date (YYYY-MM-DD).';
    errors.push(msg);
    fieldErrors.visitDate = msg;
  } else {
    const visitUtcMs = Date.parse(`${visitDate}T00:00:00Z`);
    const refTodayStr = referenceDate.toISOString().slice(0, 10);
    const refTodayMs = Date.parse(`${refTodayStr}T00:00:00Z`);
    const minDateMs = refTodayMs - MAX_HISTORY_DAYS * 24 * 60 * 60 * 1000;
    if (visitUtcMs > refTodayMs) {
      const msg = 'Visit date cannot be in the future.';
      errors.push(msg);
      fieldErrors.visitDate = msg;
    } else if (visitUtcMs < minDateMs) {
      const msg = `Visit date must be within the last ${MAX_HISTORY_DAYS} days.`;
      errors.push(msg);
      fieldErrors.visitDate = msg;
    }
  }

  const waitBand = typeof payload.waitBand === 'string' ? payload.waitBand.trim() : '';
  if (!WAIT_BANDS.some((band) => band.id === waitBand)) {
    const msg = 'Select an approximate wait band.';
    errors.push(msg);
    fieldErrors.waitBand = msg;
  }

  const tokenProcess = typeof payload.tokenProcess === 'string' ? payload.tokenProcess.trim() : '';
  if (!TOKEN_PROCESS_OPTIONS.some((option) => option.id === tokenProcess)) {
    const msg = 'Select the token or queue process observed.';
    errors.push(msg);
    fieldErrors.tokenProcess = msg;
  }

  const rawBarriers = Array.isArray(payload.accessibilityIssues)
    ? [...new Set(payload.accessibilityIssues.map((item) => String(item).trim()))]
    : [];
  const validBarrierIds = new Set(ACCESSIBILITY_BARRIERS.map((b) => b.id));
  const filteredBarriers = rawBarriers.filter((id) => validBarrierIds.has(id));

  if (filteredBarriers.length === 0) {
    const msg = 'Select at least one accessibility observation (or "No accessibility barriers observed").';
    errors.push(msg);
    fieldErrors.accessibilityIssues = msg;
  } else if (filteredBarriers.includes('none_observed') && filteredBarriers.length > 1) {
    const msg = '"No accessibility barriers observed" cannot be combined with specific barrier issues.';
    errors.push(msg);
    fieldErrors.accessibilityIssues = msg;
  }

  const rawNote = typeof payload.barrierNote === 'string' ? payload.barrierNote : '';
  const sanitizedNote = sanitizePlainText(rawNote, {
    max: MAX_BARRIER_NOTE_LENGTH + 50,
    multiline: false,
  });

  if (sanitizedNote.length > MAX_BARRIER_NOTE_LENGTH) {
    const msg = `Optional note must be ${MAX_BARRIER_NOTE_LENGTH} characters or fewer.`;
    errors.push(msg);
    fieldErrors.barrierNote = msg;
  }

  const notePii = detectQueueFeedbackPII(rawNote);
  if (notePii.hasSensitiveData) {
    isPii = true;
    errors.push(...notePii.issues);
    fieldErrors.barrierNote = notePii.issues[0];
  }

  if (errors.length > 0) {
    return {
      valid: false,
      isPii,
      errors: [...new Set(errors)],
      fieldErrors,
      sanitized: null,
    };
  }

  const resolvedOfficeName = knownOffice ? knownOffice.name : customOfficeName;

  return {
    valid: true,
    isPii: false,
    errors: [],
    fieldErrors: {},
    sanitized: {
      officeId,
      officeName: resolvedOfficeName,
      district: knownOffice?.district || 'Public Office',
      state: knownOffice?.state || 'Unspecified',
      serviceCounter,
      visitDate,
      visitMonth: visitDate.slice(0, 7),
      waitBand,
      tokenProcess,
      accessibilityIssues: filteredBarriers,
      barrierNote: sanitizedNote,
      anonymous: true,
    },
  };
}

export function getOfficialFeedbackChannel(officeId, customOfficeName = '') {
  const office = CIVIC_OFFICES.find((item) => item.id === officeId) || null;
  const portalUrl = safeHttpUrl(office?.contact?.portalUrl || '') || null;
  const auditSourceUrl = safeHttpUrl(office?.auditMetadata?.sourceUrl || '') || null;

  return {
    officeId: office?.id || 'other',
    officeName:
      office?.name ||
      sanitizePlainText(customOfficeName || 'Public Service Office', {
        max: MAX_CUSTOM_OFFICE_LENGTH,
        multiline: false,
      }),
    jurisdiction: office ? `${office.district}, ${office.state}` : 'Check state or district portal',
    helpline: office?.contact?.helpline || office?.contact?.phone || '1076 (State Civic Helpline)',
    officePhone: office?.contact?.phone || 'Not recorded — check official portal',
    portalUrl,
    officeHours: office?.officeHours?.hours || 'Confirm official counter hours before visiting',
    lunchBreak: office?.officeHours?.lunchBreak || 'Not specified',
    sourceAttribution: office
      ? `${office.auditMetadata?.verifiedBy || 'Civic Help Setu Office Directory'} (Verified ${office.auditMetadata?.reviewDate || 'unverified'})`
      : 'General national grievance channels (unlisted office)',
    auditSourceUrl,
    nationalChannels: OFFICIAL_GRIEVANCE_CHANNELS,
  };
}

export function buildPrintableVisitNote(sanitizedRecord, officialChannel) {
  const channel =
    officialChannel || getOfficialFeedbackChannel(sanitizedRecord.officeId, sanitizedRecord.officeName);
  const counterLabel =
    QUEUE_SERVICE_COUNTERS.find((c) => c.id === sanitizedRecord.serviceCounter)?.label ||
    sanitizedRecord.serviceCounter;
  const waitLabel =
    WAIT_BANDS.find((w) => w.id === sanitizedRecord.waitBand)?.label || sanitizedRecord.waitBand;
  const tokenLabel =
    TOKEN_PROCESS_OPTIONS.find((t) => t.id === sanitizedRecord.tokenProcess)?.label ||
    sanitizedRecord.tokenProcess;
  const barrierLabels = (sanitizedRecord.accessibilityIssues || []).map(
    (id) => ACCESSIBILITY_BARRIERS.find((b) => b.id === id)?.label || id
  );

  const lines = [
    'ANONYMOUS PUBLIC OFFICE VISIT & QUEUE BARRIER NOTE',
    '===================================================',
    'Privacy: No personal names, photos/faces, contact numbers, or token numbers are included.',
    '',
    `Office: ${channel.officeName} (${channel.jurisdiction})`,
    `Service Counter: ${counterLabel}`,
    `Visit Date: ${sanitizedRecord.visitDate}`,
    `Approximate Wait Band: ${waitLabel}`,
    `Token Process Observed: ${tokenLabel}`,
    'Accessibility Observations:',
    ...barrierLabels.map((label) => `  - ${label}`),
  ];

  if (sanitizedRecord.barrierNote) {
    lines.push(`Additional Note: ${sanitizedRecord.barrierNote}`);
  }

  lines.push(
    '',
    'Official Feedback & Grievance Channels:',
    `  - Office Helpline: ${channel.helpline}`,
    `  - Office Phone: ${channel.officePhone}`,
    `  - Office Portal: ${channel.portalUrl || 'Not listed — confirm via state portal'}`,
    ...channel.nationalChannels.map((ch) => `  - ${ch.name}: ${ch.url}`),
    '',
    `Source Attribution: ${channel.sourceAttribution}`
  );

  return {
    title: 'Anonymous Queue Fairness & Accessibility Visit Note',
    officeName: channel.officeName,
    jurisdiction: channel.jurisdiction,
    counterLabel,
    visitDate: sanitizedRecord.visitDate,
    waitLabel,
    tokenLabel,
    barrierLabels,
    barrierNote: sanitizedRecord.barrierNote || '',
    officialChannel: channel,
    plainText: lines.join('\n'),
  };
}

export function evaluateTrendVisibilityState(count, minThreshold = MIN_PRIVACY_THRESHOLD) {
  const safeThreshold = Math.max(MIN_PRIVACY_THRESHOLD, Number(minThreshold) || MIN_PRIVACY_THRESHOLD);
  if (!Number.isFinite(count) || count <= 0) {
    return AGGREGATE_VISIBILITY_STATES.EMPTY;
  }
  if (count < safeThreshold) {
    return AGGREGATE_VISIBILITY_STATES.SUPPRESSED_BELOW_THRESHOLD;
  }
  return AGGREGATE_VISIBILITY_STATES.VISIBLE;
}

function buildBreakdown(records, items, extractor) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item.id, 0);
  }
  for (const record of records) {
    const keys = extractor(record);
    for (const key of keys) {
      if (counts.has(key)) {
        counts.set(key, counts.get(key) + 1);
      }
    }
  }
  const total = records.length;
  return items
    .map((item) => {
      const count = counts.get(item.id) || 0;
      return {
        id: item.id,
        label: item.label,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    })
    .filter((entry) => entry.count > 0);
}

/**
 * Computes privacy-preserving aggregated trends.
 * Never exposes individual visit rows, visit dates, or free-text notes.
 * Enforces a hard floor of MIN_PRIVACY_THRESHOLD (5) before showing any breakdown.
 */
export function computeAggregatedTrends(
  records = [],
  filters = {},
  requestedThreshold = MIN_PRIVACY_THRESHOLD
) {
  const minThreshold = Math.max(
    MIN_PRIVACY_THRESHOLD,
    Number(requestedThreshold) || MIN_PRIVACY_THRESHOLD
  );
  const safeRecords = Array.isArray(records) ? records : [];
  const officeFilter = filters.officeId && filters.officeId !== 'all' ? filters.officeId : null;
  const counterFilter =
    filters.serviceCounter && filters.serviceCounter !== 'all' ? filters.serviceCounter : null;

  const matching = safeRecords.filter((rec) => {
    if (!rec || typeof rec !== 'object') return false;
    if (officeFilter && rec.officeId !== officeFilter) return false;
    if (counterFilter && rec.serviceCounter !== counterFilter) return false;
    return true;
  });

  const visibilityState = evaluateTrendVisibilityState(matching.length, minThreshold);

  if (visibilityState === AGGREGATE_VISIBILITY_STATES.EMPTY) {
    return {
      visibilityState,
      thresholdMet: false,
      suppressed: true,
      minThreshold,
      totalReports: 0,
      reportCountDisplay: '0 reports',
      waitBandBreakdown: [],
      tokenProcessBreakdown: [],
      barrierBreakdown: [],
      notice: `No anonymous feedback reports recorded yet for this selection. At least ${minThreshold} reports are required before trends appear.`,
    };
  }

  if (visibilityState === AGGREGATE_VISIBILITY_STATES.SUPPRESSED_BELOW_THRESHOLD) {
    return {
      visibilityState,
      thresholdMet: false,
      suppressed: true,
      minThreshold,
      // Omit exact count below threshold to avoid small-cell differencing leakage
      totalReports: null,
      reportCountDisplay: `< ${minThreshold} (suppressed)`,
      waitBandBreakdown: [],
      tokenProcessBreakdown: [],
      barrierBreakdown: [],
      notice: `Aggregated trends are hidden until at least ${minThreshold} anonymous reports are recorded for this selection so no individual visit can be inferred.`,
    };
  }

  return {
    visibilityState,
    thresholdMet: true,
    suppressed: false,
    minThreshold,
    totalReports: matching.length,
    reportCountDisplay: `${matching.length} anonymous reports`,
    waitBandBreakdown: buildBreakdown(matching, WAIT_BANDS, (r) => [r.waitBand]),
    tokenProcessBreakdown: buildBreakdown(matching, TOKEN_PROCESS_OPTIONS, (r) => [r.tokenProcess]),
    barrierBreakdown: buildBreakdown(matching, ACCESSIBILITY_BARRIERS, (r) =>
      Array.isArray(r.accessibilityIssues) ? r.accessibilityIssues : []
    ),
    notice: `Showing aggregated patterns across ${matching.length} anonymous reports (minimum privacy threshold ${minThreshold} met). Individual visits and dates are never displayed.`,
  };
}

function resolveStorage(storageArg) {
  if (storageArg !== undefined) return storageArg;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadStoredFeedbackRecords(storageArg) {
  const store = resolveStorage(storageArg);
  if (!store) {
    return { ok: true, records: [], storageAvailable: false };
  }
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) {
      return { ok: true, records: [], storageAvailable: true };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        records: [],
        storageAvailable: true,
        error: 'Stored feedback data was unreadable and has been isolated.',
      };
    }
    // Strip any unexpected fields when reading from storage
    const sanitized = parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        officeId: String(item.officeId || ''),
        officeName: sanitizePlainText(item.officeName || '', {
          max: MAX_CUSTOM_OFFICE_LENGTH,
          multiline: false,
        }),
        serviceCounter: String(item.serviceCounter || ''),
        visitMonth: String(item.visitMonth || ''),
        waitBand: String(item.waitBand || ''),
        tokenProcess: String(item.tokenProcess || ''),
        accessibilityIssues: Array.isArray(item.accessibilityIssues)
          ? item.accessibilityIssues.map((x) => String(x))
          : [],
      }));
    return { ok: true, records: sanitized, storageAvailable: true };
  } catch {
    return {
      ok: false,
      records: [],
      storageAvailable: false,
      error: 'Unable to read locally saved feedback.',
    };
  }
}

export function saveAnonymousFeedbackRecord(sanitizedRecord, storageArg) {
  const store = resolveStorage(storageArg);
  // Store only aggregate-safe fields (omit exact visitDate & free-text note from shared trend store)
  const aggregateSafeRecord = {
    officeId: sanitizedRecord.officeId,
    officeName: sanitizedRecord.officeName,
    serviceCounter: sanitizedRecord.serviceCounter,
    visitMonth: sanitizedRecord.visitMonth,
    waitBand: sanitizedRecord.waitBand,
    tokenProcess: sanitizedRecord.tokenProcess,
    accessibilityIssues: sanitizedRecord.accessibilityIssues,
  };

  if (!store) {
    return {
      ok: false,
      records: [],
      error: 'Browser storage is unavailable; report was not saved to local trends.',
    };
  }

  const current = loadStoredFeedbackRecords(store);
  const nextRecords = [...(current.ok ? current.records : []), aggregateSafeRecord];
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(nextRecords));
    return { ok: true, records: nextRecords };
  } catch {
    return {
      ok: false,
      records: current.records,
      error: 'Unable to save to browser storage (storage full or blocked).',
    };
  }
}

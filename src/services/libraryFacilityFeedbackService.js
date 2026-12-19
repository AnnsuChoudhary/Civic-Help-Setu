/**
 * Public Library Facility Repair and Accessible-Service Feedback Service (#3615).
 *
 * Scope:
 * - Covers lighting, drinking water, toilets, ramps, lifts, seating, and reading-room access.
 * - Links verified library-authority channels from VERIFIED_LIBRARY_FACILITIES.
 * - Tracks acknowledgement and repair lifecycle with chronological audit history.
 * - Supports anonymous reports by default.
 * - Strictly prohibits collecting borrowing history, reading preferences, or personal identifiers.
 * - Explicitly labels unknown fields; never fabricates fees, deadlines, contacts, or legal requirements.
 */

import { VERIFIED_LIBRARY_FACILITIES } from '../data/libraryFacilities.js';
import { formatVerificationDate, getVerificationFreshness } from './sourceVerificationService.js';
import { sanitizePlainText, safeHttpUrl, safeMailtoHref, safeTelHref } from '../utils/safeContent.js';

export const SCHEMA_VERSION = 1;

export const UNKNOWN_LABEL = 'Unknown (not recorded in verified source)';

export const NON_FABRICATION_NOTICE =
  'Only verified library-authority channels, official portal links, and published accessibility baselines are shown. Unrecorded repair deadlines, local desk extensions, fee waivers, or statutory turnaround times are labelled Unknown and never fabricated.';

export const PRIVACY_PLEDGE_TEXT =
  'Anonymous by default. Never enter your name, phone number, email, Aadhaar, library card ID, borrowing history, or reading preferences.';

export const FACILITY_CATEGORIES = [
  {
    id: 'lighting',
    label: 'Lighting & Illumination',
    shortLabel: 'Lighting',
    examples: 'Dim reading tables, flickering bulbs, dark corridors or stairwells',
  },
  {
    id: 'drinking_water',
    label: 'Drinking Water',
    shortLabel: 'Drinking Water',
    examples: 'Dry water cooler, unhygienic dispenser, inaccessible tap height',
  },
  {
    id: 'toilets',
    label: 'Toilets & Accessible Restrooms',
    shortLabel: 'Toilets',
    examples: 'Locked accessible toilet, missing grab bars, broken flush or water supply',
  },
  {
    id: 'ramps',
    label: 'Ramps & Step-Free Access',
    shortLabel: 'Ramps',
    examples: 'Missing ramp, steep gradient, blocked kerb or absent handrail',
  },
  {
    id: 'lifts',
    label: 'Lifts & Elevators',
    shortLabel: 'Lifts',
    examples: 'Lift out of service, missing audio floor announcements or Braille buttons',
  },
  {
    id: 'seating',
    label: 'Seating & Study Desks',
    shortLabel: 'Seating',
    examples: 'Broken chairs, insufficient wheelchair-height desks, damaged study benches',
  },
  {
    id: 'reading_room_access',
    label: 'Reading-Room Access & Assistive Zones',
    shortLabel: 'Reading-Room Access',
    examples: 'Blocked reading-room entry, screen-reader workstation downtime, Braille section locked',
  },
];

export const FACILITY_CATEGORY_MAP = Object.fromEntries(
  FACILITY_CATEGORIES.map((category) => [category.id, category]),
);

export const SEVERITY_LEVELS = [
  { id: 'high', label: 'High — Safety hazard or blocks accessible entry/use' },
  { id: 'medium', label: 'Medium — Impairs reading-room comfort or essential utility' },
  { id: 'low', label: 'Low — Minor repair or routine maintenance needed' },
];

export const VISITOR_CONTEXT_ROLES = [
  { id: 'anonymous_resident', label: 'Anonymous Resident (No role shared)' },
  { id: 'reader_student', label: 'Reader / Student' },
  { id: 'person_with_disability', label: 'Visitor needing accessible facilities' },
  { id: 'senior_citizen', label: 'Senior Citizen' },
  { id: 'caregiver', label: 'Caregiver / Companion' },
];

export const REPORT_STATUSES = [
  'submitted',
  'channel_linked',
  'acknowledged',
  'repair_scheduled',
  'repaired_verified',
  'cannot_verify',
];

export const STATUS_LABELS = {
  submitted: 'Submitted (Saved Locally)',
  channel_linked: 'Authority Channel Linked',
  acknowledged: 'Acknowledged by Library Authority',
  repair_scheduled: 'Repair Scheduled',
  repaired_verified: 'Repair Verified',
  cannot_verify: 'Closed / Unable to Verify',
};

export const ALLOWED_STATUS_TRANSITIONS = {
  submitted: ['channel_linked', 'acknowledged', 'cannot_verify'],
  channel_linked: ['acknowledged', 'repair_scheduled', 'cannot_verify'],
  acknowledged: ['repair_scheduled', 'repaired_verified', 'cannot_verify'],
  repair_scheduled: ['repaired_verified', 'acknowledged', 'cannot_verify'],
  repaired_verified: [],
  cannot_verify: [],
};

export const OFFICIAL_ACCESSIBILITY_REFERENCES = [
  {
    id: 'rpwd-act-2016',
    title: 'Rights of Persons with Disabilities (RPwD) Act, 2016 — Public Building Accessibility',
    authority: 'Legislative Department & Dept. of Empowerment of Persons with Disabilities, Govt. of India',
    jurisdiction: 'National (India)',
    sourceUrl: 'https://www.indiacode.nic.in',
    verificationDate: '2026-10-15',
    note: 'Establishes accessibility obligations for public buildings; specific municipal library repair deadlines vary by state library rules and are marked Unknown unless officially published.',
  },
  {
    id: 'accessible-india-campaign',
    title: 'Sugamya Bharat Abhiyan (Accessible India Campaign) Built Environment Standards',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    jurisdiction: 'National (India)',
    sourceUrl: 'https://accessibleindia.gov.in',
    verificationDate: '2026-10-15',
    note: 'Reference guidance for ramps, lifts, accessible toilets, and tactile signage in public facilities.',
  },
  {
    id: 'rrrlf-public-libraries',
    title: 'Raja Rammohun Roy Library Foundation (RRRLF) — Public Library Governance Portal',
    authority: 'Ministry of Culture, Government of India',
    jurisdiction: 'National (India)',
    sourceUrl: 'https://rrrlf.nic.in',
    verificationDate: '2026-09-30',
    note: 'Central nodal agency supporting state and district public library boards; individual library repair contacts are shown from verified directory records.',
  },
  {
    id: 'cpgrams-grievance-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG)',
    jurisdiction: 'National / State Escalation Portal',
    sourceUrl: 'https://pgportal.gov.in',
    verificationDate: '2026-10-20',
    note: 'Official portal for escalating unresolved public facility grievances when a central/state library authority channel is unresponsive or unrecorded.',
  },
];

const CUSTOM_LIBRARY_ID = 'custom-unlisted-library';
export { CUSTOM_LIBRARY_ID };

const PERSONAL_IDENTIFIER_PATTERNS = [
  { label: 'email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { label: 'phone number', regex: /(?:\+?91[\s-]?)?[6-9]\d{9}\b|\b\d{3}[\s-]\d{3}[\s-]\d{4}\b/ },
  { label: 'Aadhaar number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  {
    label: 'library card or member ID',
    regex: /\b(?:library\s*card|member(?:ship)?\s*(?:id|no|number)|borrower\s*(?:id|no|number)|reader\s*(?:id|card))\b/i,
  },
];

const BORROWING_OR_READING_PRIVACY_PATTERNS = [
  {
    label: 'borrowing history',
    regex: /\b(?:borrow(?:ed|ing)\s*(?:history|record|list|book|books)|issued\s*book|overdue\s*book|loan\s*history|checkout\s*history|book\s*issue\s*date)\b/i,
  },
  {
    label: 'reading preferences or book titles',
    regex: /\b(?:reading\s*(?:preference|preferences|history|habit|habits|list)|books?\s*i\s*(?:read|borrow)|favorite\s*(?:author|genre|book)|favourite\s*(?:author|genre|book)|isbn[-\s]*\d{9,13})\b/i,
  },
];

export class LibraryFeedbackError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'LibraryFeedbackError';
    this.fieldErrors = fieldErrors;
  }
}

function cleanStr(val, max = 300) {
  return sanitizePlainText(val, { max, multiline: false });
}

function cleanMultiline(val, max = 500) {
  return sanitizePlainText(val, { max, multiline: true });
}

function formatBooleanBaseline(value) {
  if (value === true) return 'available';
  if (value === false) return 'not_available';
  return 'unknown';
}

function buildJurisdictionLabel(lib) {
  const parts = [];
  if (lib.district) parts.push(lib.district);
  if (lib.state) parts.push(lib.state);
  const base = parts.join(', ');
  const level = lib.jurisdiction?.level ? ` (${lib.jurisdiction.level} jurisdiction)` : '';
  return base ? `${base}${level}` : UNKNOWN_LABEL;
}

/**
 * Normalizes verified library facilities into directory entries with
 * explicit jurisdiction, verified authority channels, verification dates,
 * and Unknown labels for unrecorded metadata.
 */
export function buildLibraryDirectory(rawLibraries = VERIFIED_LIBRARY_FACILITIES) {
  if (!Array.isArray(rawLibraries)) return [];
  return rawLibraries
    .filter((lib) => lib && typeof lib === 'object' && lib.id && lib.name)
    .map((lib) => {
      const phones = Array.isArray(lib.officialContact?.phone)
        ? lib.officialContact.phone.filter((p) => Boolean(safeTelHref(p)))
        : [];
      const email = safeMailtoHref(lib.officialContact?.email) ? lib.officialContact.email.trim() : null;
      const portalUrl = safeHttpUrl(lib.officialContact?.portalUrl) || null;
      const opacUrl = safeHttpUrl(lib.officialContact?.opacCatalogueUrl) || null;
      const sourceUrl = safeHttpUrl(lib.auditMetadata?.sourceUrl) || null;
      const lastVerified = lib.auditMetadata?.lastVerified || null;
      const freshness = getVerificationFreshness(lastVerified);
      const formattedLastVerified = formatVerificationDate(lastVerified) || UNKNOWN_LABEL;

      const hasVerifiedChannel = Boolean(portalUrl || email || phones.length > 0);

      return {
        id: String(lib.id),
        name: cleanStr(lib.name, 160),
        libraryType: cleanStr(lib.libraryType || 'public_library', 60),
        managingAuthority: lib.managingAuthority ? cleanStr(lib.managingAuthority, 200) : null,
        jurisdictionLabel: buildJurisdictionLabel(lib),
        jurisdictionLevel: lib.jurisdiction?.level || null,
        state: lib.state ? cleanStr(lib.state, 80) : null,
        district: lib.district ? cleanStr(lib.district, 80) : null,
        address: lib.address ? cleanStr(lib.address, 220) : null,
        pincode: lib.pincode ? cleanStr(lib.pincode, 12) : null,
        operatingHours: lib.operatingHours?.hours ? cleanStr(lib.operatingHours.hours, 140) : null,
        readingRoomHours: lib.operatingHours?.readingRoomHours
          ? cleanStr(lib.operatingHours.readingRoomHours, 160)
          : null,
        authorityChannels: {
          channelStatus: hasVerifiedChannel ? 'verified_channel' : 'unknown_channel',
          portalUrl,
          opacUrl,
          email,
          phones,
        },
        officialSource: {
          sourceUrl,
          verifiedBy: lib.auditMetadata?.verifiedBy ? cleanStr(lib.auditMetadata.verifiedBy, 160) : null,
          effectiveDate: lib.auditMetadata?.effectiveDate || null,
          lastVerified,
          formattedLastVerified,
          freshness,
        },
        accessibilityBaseline: {
          wheelchairAccessible: formatBooleanBaseline(lib.accessibility?.wheelchairAccessible),
          accessibleRestrooms: formatBooleanBaseline(lib.accessibility?.accessibleRestrooms),
          brailleSection: formatBooleanBaseline(lib.accessibility?.brailleSection),
          screenReaderWorkstations: formatBooleanBaseline(lib.accessibility?.screenReaderWorkstations),
          audioBooksAvailable: formatBooleanBaseline(lib.accessibility?.audioBooksAvailable),
          // These facility items are not tracked per-floor in libraryFacilities.js -> explicitly Unknown.
          drinkingWaterStatus: 'unknown',
          liftStatus: 'unknown',
          lightingStatus: 'unknown',
          seatingStatus: 'unknown',
        },
        // Explicit Unknown fields — never fabricate SLAs, repair fees, or local desk contacts
        repairTurnaroundSla: null,
        feedbackFee: null,
        localMaintenanceDeskPhone: null,
      };
    });
}

/**
 * Filters directory libraries by state jurisdiction and text search.
 */
export function filterLibraryDirectory(directory = [], { state = '', query = '' } = {}) {
  const targetState = cleanStr(state, 80).toLowerCase();
  const targetQuery = cleanStr(query, 120).toLowerCase();

  return directory.filter((lib) => {
    if (targetState && (lib.state || '').toLowerCase() !== targetState) {
      return false;
    }
    if (targetQuery) {
      const haystack = [lib.name, lib.district, lib.state, lib.managingAuthority, lib.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(targetQuery)) return false;
    }
    return true;
  });
}

/**
 * Detects personal identifiers, library card numbers, borrowing history,
 * or reading preferences in free-text input.
 * @returns {string[]} human-readable violation labels
 */
export function detectProhibitedPrivacyData(text) {
  if (!text || typeof text !== 'string') return [];
  const found = [];
  for (const rule of [...PERSONAL_IDENTIFIER_PATTERNS, ...BORROWING_OR_READING_PRIVACY_PATTERNS]) {
    if (rule.regex.test(text)) {
      found.push(rule.label);
    }
  }
  return found;
}

function generateTrackingCode(seedText = '') {
  const base = `${Date.now().toString(36)}${seedText.length.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const cleaned = base.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(-6).padStart(6, '0');
  return `LIB-${cleaned}`;
}

function isIsoDate(val) {
  if (!val || typeof val !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val.trim())) return false;
  const parsed = new Date(`${val.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

/**
 * Validates feedback submission or edit input.
 * @returns {{ valid: boolean, errors: Record<string, string>, sanitized: Object }}
 */
export function validateFeedbackInput(input = {}, directory = []) {
  const errors = {};
  const libraryId = cleanStr(input.libraryId || '', 100);
  const selectedLibrary = directory.find((item) => item.id === libraryId) || null;
  const isCustomLibrary = libraryId === CUSTOM_LIBRARY_ID;

  if (!libraryId || (!selectedLibrary && !isCustomLibrary)) {
    errors.libraryId = 'Select a verified public library or choose Custom / Unlisted Public Library.';
  }

  const customLibraryName = cleanStr(input.customLibraryName || '', 140);
  const customJurisdiction = cleanStr(input.customJurisdiction || '', 120);

  if (isCustomLibrary) {
    if (customLibraryName.length < 3) {
      errors.customLibraryName = 'Enter the public library name (at least 3 characters).';
    }
    if (customJurisdiction.length < 3) {
      errors.customJurisdiction = 'Enter the city, district, or state jurisdiction (at least 3 characters).';
    }
  }

  const facilityCategory = cleanStr(input.facilityCategory || '', 40);
  if (!FACILITY_CATEGORY_MAP[facilityCategory]) {
    errors.facilityCategory =
      'Select a valid facility category (lighting, drinking water, toilets, ramps, lifts, seating, or reading-room access).';
  }

  const locationZone = cleanStr(input.locationZone || '', 100);
  if (locationZone.length < 2) {
    errors.locationZone = 'Specify the floor or zone inside the library (e.g., Ground Floor Entrance, 1st Floor Reading Hall).';
  }

  const severity = SEVERITY_LEVELS.some((s) => s.id === input.severity) ? input.severity : 'medium';

  const description = cleanMultiline(input.description || '', 400);
  if (description.length < 10) {
    errors.description = 'Describe the facility repair or accessibility barrier in at least 10 characters.';
  }

  const communicatedAckRef = cleanStr(input.communicatedAckRef || '', 60);
  const communicatedScheduledDate = cleanStr(input.communicatedScheduledDate || '', 20);
  if (communicatedScheduledDate && !isIsoDate(communicatedScheduledDate)) {
    errors.communicatedScheduledDate = 'Enter a valid YYYY-MM-DD date if the authority communicated one, or leave blank.';
  }

  const visitorRole = VISITOR_CONTEXT_ROLES.some((r) => r.id === input.visitorRole)
    ? input.visitorRole
    : 'anonymous_resident';
  const isAnonymous = input.isAnonymous !== false;

  // Enforce zero personal data & zero borrowing/reading history across all text inputs
  const combinedText = [
    customLibraryName,
    customJurisdiction,
    locationZone,
    description,
    communicatedAckRef,
  ]
    .filter(Boolean)
    .join(' ');

  const privacyViolations = detectProhibitedPrivacyData(combinedText);
  if (privacyViolations.length > 0) {
    const joined = privacyViolations.join(', ');
    errors.description = `Removed or blocked to protect privacy: detected ${joined}. Do not include personal identifiers, library card IDs, borrowing history, or reading preferences.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      libraryId,
      selectedLibrary,
      isCustomLibrary,
      customLibraryName,
      customJurisdiction,
      facilityCategory,
      locationZone,
      severity,
      description,
      isAnonymous,
      visitorRole: isAnonymous ? 'anonymous_resident' : visitorRole,
      communicatedAckRef,
      communicatedScheduledDate,
    },
  };
}

function buildAuthorityRoutingSnapshot(selectedLibrary, customLibraryName, customJurisdiction) {
  if (!selectedLibrary) {
    return {
      libraryName: customLibraryName,
      jurisdictionLabel: customJurisdiction,
      managingAuthority: null,
      channelStatus: 'unknown_channel',
      portalUrl: null,
      email: null,
      phones: [],
      officialSourceUrl: null,
      lastVerified: null,
      formattedLastVerified: UNKNOWN_LABEL,
      isSourceStale: false,
      repairTurnaroundSla: null,
      personalDataShared: false,
      borrowingHistoryCollected: false,
    };
  }

  return {
    libraryName: selectedLibrary.name,
    jurisdictionLabel: selectedLibrary.jurisdictionLabel,
    managingAuthority: selectedLibrary.managingAuthority,
    channelStatus: selectedLibrary.authorityChannels.channelStatus,
    portalUrl: selectedLibrary.authorityChannels.portalUrl,
    email: selectedLibrary.authorityChannels.email,
    phones: selectedLibrary.authorityChannels.phones,
    officialSourceUrl: selectedLibrary.officialSource.sourceUrl,
    lastVerified: selectedLibrary.officialSource.lastVerified,
    formattedLastVerified: selectedLibrary.officialSource.formattedLastVerified,
    isSourceStale: selectedLibrary.officialSource.freshness?.status === 'overdue',
    repairTurnaroundSla: null,
    personalDataShared: false,
    borrowingHistoryCollected: false,
  };
}

/**
 * Creates a privacy-minimised library facility feedback record.
 */
export function createFacilityFeedbackReport(input, directory = [], nowIso = new Date().toISOString()) {
  const { valid, errors, sanitized } = validateFeedbackInput(input, directory);
  if (!valid) {
    throw new LibraryFeedbackError('Please fix the highlighted feedback fields.', errors);
  }

  const routing = buildAuthorityRoutingSnapshot(
    sanitized.selectedLibrary,
    sanitized.customLibraryName,
    sanitized.customJurisdiction,
  );

  const initialStatus =
    routing.channelStatus === 'verified_channel' ? 'channel_linked' : 'submitted';

  const id = `libfb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const trackingCode = cleanStr(input.trackingCode || '', 20) || generateTrackingCode(sanitized.description);

  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    trackingCode,
    libraryId: sanitized.libraryId,
    isCustomLibrary: sanitized.isCustomLibrary,
    customLibraryName: sanitized.customLibraryName,
    customJurisdiction: sanitized.customJurisdiction,
    libraryName: routing.libraryName,
    jurisdictionLabel: routing.jurisdictionLabel,
    facilityCategory: sanitized.facilityCategory,
    locationZone: sanitized.locationZone,
    severity: sanitized.severity,
    description: sanitized.description,
    isAnonymous: sanitized.isAnonymous,
    visitorRole: sanitized.visitorRole,
    authorityRouting: routing,
    acknowledgement: {
      ackRef: sanitized.communicatedAckRef || null,
      acknowledgedAt: null,
    },
    repairTracking: {
      scheduledDate: sanitized.communicatedScheduledDate || null,
      verifiedAt: null,
    },
    status: initialStatus,
    createdAt: nowIso,
    updatedAt: nowIso,
    history: [
      {
        at: nowIso,
        status: initialStatus,
        actor: sanitized.isAnonymous ? 'anonymous_reporter' : sanitized.visitorRole,
        note:
          initialStatus === 'channel_linked'
            ? 'Feedback recorded on-device and linked to verified library authority channel.'
            : 'Feedback recorded on-device; authority contact unverified in directory (marked Unknown).',
      },
    ],
  };
}

/**
 * Corrects an existing stored feedback record after re-running validation and privacy checks.
 */
export function correctFacilityFeedbackReport(
  existingReport,
  patch = {},
  directory = [],
  nowIso = new Date().toISOString(),
) {
  if (!existingReport || typeof existingReport !== 'object') {
    throw new LibraryFeedbackError('Cannot correct a missing feedback record.');
  }

  const mergedInput = {
    libraryId: patch.libraryId ?? existingReport.libraryId,
    customLibraryName: patch.customLibraryName ?? existingReport.customLibraryName,
    customJurisdiction: patch.customJurisdiction ?? existingReport.customJurisdiction,
    facilityCategory: patch.facilityCategory ?? existingReport.facilityCategory,
    locationZone: patch.locationZone ?? existingReport.locationZone,
    severity: patch.severity ?? existingReport.severity,
    description: patch.description ?? existingReport.description,
    isAnonymous: patch.isAnonymous ?? existingReport.isAnonymous,
    visitorRole: patch.visitorRole ?? existingReport.visitorRole,
    communicatedAckRef: patch.communicatedAckRef ?? existingReport.acknowledgement?.ackRef ?? '',
    communicatedScheduledDate:
      patch.communicatedScheduledDate ?? existingReport.repairTracking?.scheduledDate ?? '',
  };

  const { valid, errors, sanitized } = validateFeedbackInput(mergedInput, directory);
  if (!valid) {
    throw new LibraryFeedbackError('Please fix the highlighted correction fields.', errors);
  }

  const routing = buildAuthorityRoutingSnapshot(
    sanitized.selectedLibrary,
    sanitized.customLibraryName,
    sanitized.customJurisdiction,
  );

  return {
    ...existingReport,
    libraryId: sanitized.libraryId,
    isCustomLibrary: sanitized.isCustomLibrary,
    customLibraryName: sanitized.customLibraryName,
    customJurisdiction: sanitized.customJurisdiction,
    libraryName: routing.libraryName,
    jurisdictionLabel: routing.jurisdictionLabel,
    facilityCategory: sanitized.facilityCategory,
    locationZone: sanitized.locationZone,
    severity: sanitized.severity,
    description: sanitized.description,
    isAnonymous: sanitized.isAnonymous,
    visitorRole: sanitized.visitorRole,
    authorityRouting: routing,
    acknowledgement: {
      ...existingReport.acknowledgement,
      ackRef: sanitized.communicatedAckRef || null,
    },
    repairTracking: {
      ...existingReport.repairTracking,
      scheduledDate: sanitized.communicatedScheduledDate || null,
    },
    updatedAt: nowIso,
    history: [
      ...(Array.isArray(existingReport.history) ? existingReport.history : []),
      {
        at: nowIso,
        status: existingReport.status,
        actor: 'reporter_correction',
        note: 'Record details corrected by reporter.',
      },
    ],
  };
}

/**
 * Transitions acknowledgement / repair status with strict transition and privacy checks.
 */
export function transitionFeedbackStatus(
  existingReport,
  nextStatus,
  { note = '', ackRef = '', scheduledDate = '' } = {},
  nowIso = new Date().toISOString(),
) {
  if (!existingReport || typeof existingReport !== 'object') {
    throw new LibraryFeedbackError('Feedback record not found.');
  }
  if (!REPORT_STATUSES.includes(nextStatus)) {
    throw new LibraryFeedbackError(`Invalid feedback status: ${nextStatus}`);
  }
  const allowed = ALLOWED_STATUS_TRANSITIONS[existingReport.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new LibraryFeedbackError(
      `Cannot move status from "${STATUS_LABELS[existingReport.status] || existingReport.status}" to "${STATUS_LABELS[nextStatus]}".`,
    );
  }

  const cleanNote = cleanStr(note, 240);
  const cleanAckRef = cleanStr(ackRef, 60);
  const cleanScheduled = cleanStr(scheduledDate, 20);

  if (cleanScheduled && !isIsoDate(cleanScheduled)) {
    throw new LibraryFeedbackError('Scheduled repair date must be in YYYY-MM-DD format.', {
      scheduledDate: 'Use YYYY-MM-DD format or leave blank.',
    });
  }

  const violations = detectProhibitedPrivacyData(`${cleanNote} ${cleanAckRef}`);
  if (violations.length > 0) {
    throw new LibraryFeedbackError(
      `Status update blocked to protect privacy: detected ${violations.join(', ')}.`,
      { note: `Remove ${violations.join(', ')} before saving.` },
    );
  }

  const dateStamp = nowIso.slice(0, 10);

  return {
    ...existingReport,
    status: nextStatus,
    updatedAt: nowIso,
    acknowledgement: {
      ackRef: cleanAckRef || existingReport.acknowledgement?.ackRef || null,
      acknowledgedAt:
        nextStatus === 'acknowledged'
          ? dateStamp
          : existingReport.acknowledgement?.acknowledgedAt || null,
    },
    repairTracking: {
      scheduledDate: cleanScheduled || existingReport.repairTracking?.scheduledDate || null,
      verifiedAt:
        nextStatus === 'repaired_verified'
          ? dateStamp
          : existingReport.repairTracking?.verifiedAt || null,
    },
    history: [
      ...(Array.isArray(existingReport.history) ? existingReport.history : []),
      {
        at: nowIso,
        status: nextStatus,
        actor: 'status_tracker',
        note: cleanNote || `Status updated to ${STATUS_LABELS[nextStatus]}.`,
      },
    ],
  };
}

/**
 * Formats a privacy-minimised plain-text feedback slip for sharing with the
 * verified library authority or escalating via CPGRAMS.
 */
export function formatAuthorityFeedbackSlip(report) {
  if (!report) return '';
  const categoryLabel = FACILITY_CATEGORY_MAP[report.facilityCategory]?.label || report.facilityCategory;
  const routing = report.authorityRouting || {};
  const channelLines = [
    `Authority: ${routing.managingAuthority || UNKNOWN_LABEL}`,
    `Portal: ${routing.portalUrl || UNKNOWN_LABEL}`,
    `Email: ${routing.email || UNKNOWN_LABEL}`,
    `Phone: ${Array.isArray(routing.phones) && routing.phones.length ? routing.phones.join(', ') : UNKNOWN_LABEL}`,
    `Official Source: ${routing.officialSourceUrl || UNKNOWN_LABEL}`,
    `Source Last Verified: ${routing.formattedLastVerified || UNKNOWN_LABEL}`,
  ];

  return [
    `PUBLIC LIBRARY FACILITY & ACCESSIBILITY FEEDBACK SLIP`,
    `Tracking Code: ${report.trackingCode}`,
    `Status: ${STATUS_LABELS[report.status] || report.status}`,
    `Reporter Mode: ${report.isAnonymous ? 'Anonymous (no personal data collected)' : report.visitorRole}`,
    `Library: ${report.libraryName}`,
    `Jurisdiction: ${report.jurisdictionLabel || UNKNOWN_LABEL}`,
    `Facility / Service Area: ${categoryLabel}`,
    `Floor / Zone: ${report.locationZone}`,
    `Severity: ${report.severity}`,
    `Issue Summary: ${report.description}`,
    `Acknowledgement Ref: ${report.acknowledgement?.ackRef || UNKNOWN_LABEL}`,
    `Scheduled Repair Date: ${report.repairTracking?.scheduledDate || UNKNOWN_LABEL}`,
    `--- Verified Authority Channel ---`,
    ...channelLines,
    `--- Privacy & Verification Note ---`,
    `No personal contact details, borrowing history, or reading preferences were collected.`,
    `Repair Turnaround SLA: ${UNKNOWN_LABEL}`,
  ].join('\n');
}

/**
 * Public Toilet Cleanliness and Essential-Amenities Reporter Service (#3586)
 *
 * Supports anonymous civic reporting without account creation for dirty, locked,
 * waterless, unlit, unsafe, or inaccessible public toilets:
 *  - Mapped facility selection or manual location entry
 *  - Six standardized issue types (cleanliness, water, lighting, lock, accessibility, safety)
 *  - Optional photo evidence (metadata-stripped metadata-only summary; raw EXIF never stored)
 *  - Routing to verified local authority contacts with freshness verification
 *  - Reference number issuance, state-machine validated follow-up log, and zero-PII public masking
 */

import {
  TICKET_CATEGORIES,
  containsPII,
  sanitizeText,
  maskPublicFacility,
} from '../data/publicToiletContract.js';
import { loadFacilities } from './publicToiletStorage.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';
import { METADATA_REMOVAL_STATUS } from '../utils/imageMetadataStripper.js';

export const REPORTER_STORAGE_KEY = 'civic_toilet_reporter_logs_v1';
export const REPORTER_SCHEMA_VERSION = 1;
export const VERIFIED_CONTACT_MAX_AGE_DAYS = 180;

export const LOCATION_MODES = Object.freeze({
  MAPPED: 'mapped',
  MANUAL: 'manual',
});

export const REPORTER_ISSUE_TYPES = Object.freeze([
  {
    id: 'cleanliness',
    label: 'Cleanliness & Hygiene',
    description: 'Dirty floor or commode, overflowing waste, foul odour, or missing soap.',
    ticketCategory: TICKET_CATEGORIES.HYGIENE_CLEANLINESS,
    defaultSeverity: 'medium',
  },
  {
    id: 'water',
    label: 'Water & Handwashing',
    description: 'No running water, dry taps, non-working flush, or empty cistern.',
    ticketCategory: TICKET_CATEGORIES.WATER_OUTAGE,
    defaultSeverity: 'high',
  },
  {
    id: 'lighting',
    label: 'Lighting & Visibility',
    description: 'Broken or missing interior, corridor, or entrance lights.',
    ticketCategory: TICKET_CATEGORIES.LIGHTING_ELECTRICAL,
    defaultSeverity: 'high',
  },
  {
    id: 'lock',
    label: 'Lock & Access Hours',
    description: 'Broken stall latch/door lock or facility locked during listed open hours.',
    ticketCategory: TICKET_CATEGORIES.DOOR_LOCK_BROKEN,
    defaultSeverity: 'high',
  },
  {
    id: 'accessibility',
    label: 'Accessibility & Barrier',
    description: 'Blocked ramp, locked or unusable accessible stall, missing grab bars, or step hazard.',
    ticketCategory: TICKET_CATEGORIES.STRUCTURAL_DAMAGE,
    defaultSeverity: 'high',
  },
  {
    id: 'safety',
    label: 'Safety & Structural Hazard',
    description: 'Unsafe wiring, broken floor/door, dark unlit approach, or urgent safety concern.',
    ticketCategory: TICKET_CATEGORIES.STRUCTURAL_DAMAGE,
    defaultSeverity: 'critical',
  },
]);

export const REPORTER_SEVERITY_LEVELS = Object.freeze([
  { id: 'low', label: 'Low — Minor inconvenience' },
  { id: 'medium', label: 'Medium — Needs attention today' },
  { id: 'high', label: 'High — Essential amenity unusable' },
  { id: 'critical', label: 'Critical — Unsafe, locked, or total outage' },
]);

export const REPORT_STATUS = Object.freeze({
  ROUTED: 'routed',
  QUEUED_OFFLINE: 'queued_offline',
  ACKNOWLEDGED: 'acknowledged',
  IN_PROGRESS: 'in_progress',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  REOPENED: 'reopened',
  CLOSED: 'closed',
  FAILED: 'failed',
});

export const REPORT_STATUS_LABELS = Object.freeze({
  [REPORT_STATUS.ROUTED]: 'Routed to Local Authority',
  [REPORT_STATUS.QUEUED_OFFLINE]: 'Saved Offline (Pending Sync)',
  [REPORT_STATUS.ACKNOWLEDGED]: 'Acknowledged by Authority',
  [REPORT_STATUS.IN_PROGRESS]: 'Maintenance in Progress',
  [REPORT_STATUS.ESCALATED]: 'Escalated for Urgent Action',
  [REPORT_STATUS.RESOLVED]: 'Resolved / Restored',
  [REPORT_STATUS.REOPENED]: 'Reopened by Resident Follow-up',
  [REPORT_STATUS.CLOSED]: 'Closed',
  [REPORT_STATUS.FAILED]: 'Delivery Failed (Retry Available)',
});

export const REPORT_STATE_TRANSITIONS = Object.freeze({
  [REPORT_STATUS.QUEUED_OFFLINE]: [
    REPORT_STATUS.ROUTED,
    REPORT_STATUS.FAILED,
    REPORT_STATUS.ESCALATED,
    REPORT_STATUS.RESOLVED,
  ],
  [REPORT_STATUS.FAILED]: [REPORT_STATUS.ROUTED, REPORT_STATUS.QUEUED_OFFLINE],
  [REPORT_STATUS.ROUTED]: [
    REPORT_STATUS.ACKNOWLEDGED,
    REPORT_STATUS.IN_PROGRESS,
    REPORT_STATUS.ESCALATED,
    REPORT_STATUS.RESOLVED,
  ],
  [REPORT_STATUS.ACKNOWLEDGED]: [
    REPORT_STATUS.IN_PROGRESS,
    REPORT_STATUS.ESCALATED,
    REPORT_STATUS.RESOLVED,
  ],
  [REPORT_STATUS.IN_PROGRESS]: [
    REPORT_STATUS.RESOLVED,
    REPORT_STATUS.ESCALATED,
    REPORT_STATUS.ACKNOWLEDGED,
  ],
  [REPORT_STATUS.ESCALATED]: [
    REPORT_STATUS.IN_PROGRESS,
    REPORT_STATUS.RESOLVED,
  ],
  [REPORT_STATUS.RESOLVED]: [
    REPORT_STATUS.CLOSED,
    REPORT_STATUS.REOPENED,
  ],
  [REPORT_STATUS.REOPENED]: [
    REPORT_STATUS.IN_PROGRESS,
    REPORT_STATUS.ESCALATED,
    REPORT_STATUS.RESOLVED,
  ],
  [REPORT_STATUS.CLOSED]: [],
});

export const FOLLOW_UP_OUTCOMES = Object.freeze([
  { id: 'still_unresolved', label: 'Issue still unresolved', targetStatus: REPORT_STATUS.ESCALATED },
  { id: 'work_underway', label: 'Cleaning or repair underway', targetStatus: REPORT_STATUS.IN_PROGRESS },
  { id: 'resolved_verified', label: 'Cleaned / amenity restored', targetStatus: REPORT_STATUS.RESOLVED },
  { id: 'reopen_issue', label: 'Problem returned (reopen)', targetStatus: REPORT_STATUS.REOPENED },
  { id: 'close_confirmed', label: 'Confirm fixed & close log', targetStatus: REPORT_STATUS.CLOSED },
]);

const FORBIDDEN_IDENTITY_FIELDS = Object.freeze([
  'reporterName',
  'reporterEmail',
  'reporterPhone',
  'reporterId',
  'reporterUserId',
  'reporterIp',
  'reporterIdentity',
  'userLocationHistory',
  'reporterLocationHistory',
  'deviceInfo',
]);

/**
 * Verified municipal sanitation routing contacts.
 * Public portal URLs point to official municipal/national portals; sample ward
 * desk addresses are clearly marked `synthetic: true` for safe civic demo use.
 */
export const VERIFIED_AUTHORITY_CONTACTS = Object.freeze([
  {
    id: 'auth-bbmp-sanitation',
    authorityName: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Solid Waste & Public Sanitation',
    department: 'Public Health & Sanitation Cell',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    matchKeywords: ['bbmp', 'bengaluru', 'bangalore', 'koramangala', 'bellandur'],
    helpline: '1533',
    email: 'sanitation-desk@example.org',
    portalUrl: 'https://bbmp.gov.in/',
    sourceName: 'BBMP Official Citizen Portal',
    sourceUrl: 'https://bbmp.gov.in/',
    lastVerifiedAt: '2026-11-15',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: 'Daily, 6:00 AM – 10:00 PM',
  },
  {
    id: 'auth-bmrcl-stations',
    authorityName: 'Bangalore Metro Rail Corporation Ltd (BMRCL) — Station Operations',
    department: 'Station Facilities & Commuter Safety',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    matchKeywords: ['bmrcl', 'metro'],
    helpline: '1800-425-12345',
    email: 'station-sanitation@example.org',
    portalUrl: 'https://english.bmrc.co.in/',
    sourceName: 'BMRCL Official Commuter Portal',
    sourceUrl: 'https://english.bmrc.co.in/',
    lastVerifiedAt: '2026-11-10',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: 'Metro operating hours (5:00 AM – 11:30 PM)',
  },
  {
    id: 'auth-ndmc-sanitation',
    authorityName: 'New Delhi Municipal Council (NDMC) — Public Health Department',
    department: 'Sanitation & She-Toilet Maintenance Desk',
    state: 'Delhi',
    district: 'New Delhi',
    matchKeywords: ['ndmc', 'new delhi', 'connaught place', 'delhi'],
    helpline: '1533',
    email: 'ndmc-sanitation@example.org',
    portalUrl: 'https://www.ndmc.gov.in/',
    sourceName: 'NDMC Official Portal',
    sourceUrl: 'https://www.ndmc.gov.in/',
    lastVerifiedAt: '2026-11-20',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: '24x7 Control Room',
  },
  {
    id: 'auth-bmc-swm',
    authorityName: 'Brihanmumbai Municipal Corporation (BMC) — Solid Waste Management',
    department: 'Ward Sanitation & Public Conveniences Cell',
    state: 'Maharashtra',
    district: 'Mumbai',
    matchKeywords: ['bmc', 'mcgm', 'brihanmumbai', 'mumbai', 'dadar'],
    helpline: '1916',
    email: 'bmc-toilets@example.org',
    portalUrl: 'https://portal.mcgm.gov.in/',
    sourceName: 'BMC Municipal Citizen Services',
    sourceUrl: 'https://portal.mcgm.gov.in/',
    lastVerifiedAt: '2026-11-18',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: '24x7 Disaster & Civic Helpline',
  },
  {
    id: 'auth-ghmc-sanitation',
    authorityName: 'Greater Hyderabad Municipal Corporation (GHMC) — Sanitation Wing',
    department: 'Urban Sanitation & Smart Toilets Unit',
    state: 'Telangana',
    district: 'Hyderabad',
    matchKeywords: ['ghmc', 'hyderabad', 'gachibowli', 'serilingampally'],
    helpline: '040-21111111',
    email: 'ghmc-sanitation@example.org',
    portalUrl: 'https://www.ghmc.gov.in/',
    sourceName: 'GHMC Official Portal',
    sourceUrl: 'https://www.ghmc.gov.in/',
    lastVerifiedAt: '2026-11-12',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: 'Mon–Sat, 8:00 AM – 8:00 PM',
  },
  {
    id: 'auth-swachhata-national',
    authorityName: 'Swachh Bharat Urban / Municipal Sanitation Escalation Helpline',
    department: 'National Urban Sanitation Grievance Routing',
    state: 'National',
    district: 'All Urban Local Bodies',
    matchKeywords: ['swachh', 'national', 'india'],
    helpline: '1969',
    email: 'swachhata-routing@example.org',
    portalUrl: 'https://mohua.gov.in/',
    sourceName: 'Ministry of Housing and Urban Affairs (MoHUA)',
    sourceUrl: 'https://mohua.gov.in/',
    lastVerifiedAt: '2026-12-01',
    verificationMethod: 'official_portal_registry',
    synthetic: true,
    hours: 'Daily, 6:00 AM – 10:00 PM',
    isFallback: true,
  },
]);

const memoryStore = new Map();

const safeGetItem = (key) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // fallback to in-memory store
  }
  return memoryStore.get(key) || null;
};

const safeSetItem = (key, value) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // fallback to in-memory store
  }
  memoryStore.set(key, value);
};

export const resetReporterStorage = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(REPORTER_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  memoryStore.clear();
};

const clean = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

export const canTransitionReportStatus = (currentStatus, targetStatus) => {
  if (!currentStatus || !targetStatus) return false;
  if (currentStatus === targetStatus) return true;
  const allowed = REPORT_STATE_TRANSITIONS[currentStatus] || [];
  return allowed.includes(targetStatus);
};

/**
 * Evaluates whether a verified contact record is current, stale, or unverified.
 */
export const evaluateContactVerification = (contact, referenceDate = new Date()) => {
  if (!contact || typeof contact !== 'object') {
    return { status: 'unverified', ageDays: null, label: 'Unverified contact' };
  }
  const sourceHref = safeHttpUrl(contact.sourceUrl);
  if (!sourceHref || !contact.lastVerifiedAt) {
    return { status: 'unverified', ageDays: null, label: 'Missing official source or verification date' };
  }
  const verifiedDate = new Date(`${contact.lastVerifiedAt}T00:00:00Z`);
  if (Number.isNaN(verifiedDate.getTime())) {
    return { status: 'unverified', ageDays: null, label: 'Invalid verification date' };
  }
  const ageDays = Math.floor((referenceDate.getTime() - verifiedDate.getTime()) / 86400000);
  if (ageDays < 0) {
    return { status: 'unverified', ageDays, label: 'Future verification date rejected' };
  }
  if (ageDays > VERIFIED_CONTACT_MAX_AGE_DAYS) {
    return {
      status: 'stale',
      ageDays,
      label: `Needs re-verification (last checked ${ageDays} days ago)`,
    };
  }
  return {
    status: 'verified',
    ageDays,
    label: `Verified on ${contact.lastVerifiedAt}`,
  };
};

/**
 * Resolves the relevant local authority contact for either a mapped facility or
 * a manually entered location. Falls back to the national Swachhata helpline
 * when no local municipal entry matches.
 */
export const resolveVerifiedAuthorityContact = (
  { facility = null, manualLocation = null } = {},
  { contacts = VERIFIED_AUTHORITY_CONTACTS, referenceDate = new Date() } = {},
) => {
  const haystackParts = [];
  if (facility) {
    haystackParts.push(
      facility.managingAuthority,
      facility.jurisdiction?.district,
      facility.jurisdiction?.state,
      facility.jurisdiction?.ward,
      facility.name,
    );
  }
  if (manualLocation) {
    haystackParts.push(
      manualLocation.cityOrDistrict,
      manualLocation.state,
      manualLocation.ward,
      manualLocation.streetOrArea,
      manualLocation.placeOrLandmark,
    );
  }
  const haystack = haystackParts.filter(Boolean).join(' ').toLowerCase();

  let matched = null;
  let matchType = 'fallback_national_helpline';

  if (haystack.trim()) {
    // Prefer non-fallback local ULB contacts first
    const localMatch = contacts.find(
      (c) => !c.isFallback && Array.isArray(c.matchKeywords) && c.matchKeywords.some((kw) => haystack.includes(kw.toLowerCase())),
    );
    if (localMatch) {
      matched = localMatch;
      matchType = facility ? 'mapped_ulb_authority' : 'manual_jurisdiction_match';
    }
  }

  if (!matched) {
    matched = contacts.find((c) => c.isFallback) || contacts[contacts.length - 1];
    matchType = 'fallback_national_helpline';
  }

  const verification = evaluateContactVerification(matched, referenceDate);
  const portalUrl = safeHttpUrl(matched?.portalUrl);
  const sourceUrl = safeHttpUrl(matched?.sourceUrl);

  return {
    matched: matchType !== 'fallback_national_helpline',
    matchType,
    verificationStatus: verification.status,
    verificationLabel: verification.label,
    stalenessWarning: verification.status !== 'verified'
      ? 'This routing contact needs re-verification; confirm via the official portal link before relying on phone/email.'
      : null,
    contact: {
      id: matched.id,
      authorityName: matched.authorityName,
      department: matched.department,
      district: matched.district,
      state: matched.state,
      // Only expose direct phone/email when verified or stale (with warning), never when unverified
      helpline: verification.status === 'unverified' ? '' : matched.helpline,
      email: verification.status === 'unverified' ? '' : matched.email,
      portalUrl,
      sourceName: matched.sourceName,
      sourceUrl,
      lastVerifiedAt: matched.lastVerifiedAt,
      hours: matched.hours,
      synthetic: Boolean(matched.synthetic),
    },
  };
};

/**
 * Validates a civic toilet issue submission without requiring any account or login.
 */
export const validateReporterSubmission = (input, { facilities } = {}) => {
  const fieldErrors = {};
  const errors = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, fieldErrors: { form: 'Report payload must be an object.' }, errors: ['Report payload must be an object.'] };
  }

  // Enforce zero reporter identity / location history
  const presentIdentityKeys = FORBIDDEN_IDENTITY_FIELDS.filter((k) => input[k] !== undefined);
  if (presentIdentityKeys.length > 0) {
    const msg = 'Reports must remain anonymous and cannot include reporter identity or location history fields.';
    fieldErrors.privacy = msg;
    errors.push(msg);
  }

  const mode = input.locationMode || LOCATION_MODES.MAPPED;
  if (![LOCATION_MODES.MAPPED, LOCATION_MODES.MANUAL].includes(mode)) {
    fieldErrors.locationMode = 'Choose either a mapped facility or manual location entry.';
    errors.push(fieldErrors.locationMode);
  }

  const facilityList = Array.isArray(facilities) ? facilities : loadFacilities();

  if (mode === LOCATION_MODES.MAPPED) {
    const facilityId = typeof input.facilityId === 'string' ? input.facilityId.trim() : '';
    const found = facilityList.find((f) => f.id === facilityId);
    if (!facilityId || !found) {
      fieldErrors.facilityId = 'Select a mapped public toilet from the list, or switch to manual location.';
      errors.push(fieldErrors.facilityId);
    }
  } else if (mode === LOCATION_MODES.MANUAL) {
    const manual = input.manualLocation || {};
    const place = sanitizePlainText(manual.placeOrLandmark || '', { max: 140, multiline: false });
    const area = sanitizePlainText(manual.streetOrArea || '', { max: 160, multiline: false });
    const city = sanitizePlainText(manual.cityOrDistrict || '', { max: 80, multiline: false });
    const ward = sanitizePlainText(manual.ward || '', { max: 60, multiline: false });
    const state = sanitizePlainText(manual.state || '', { max: 60, multiline: false });

    if (place.length < 3) {
      fieldErrors.placeOrLandmark = 'Enter a toilet name or nearby landmark (at least 3 characters).';
      errors.push(fieldErrors.placeOrLandmark);
    }
    if (city.length < 2) {
      fieldErrors.cityOrDistrict = 'Enter the city or district so the report can be routed.';
      errors.push(fieldErrors.cityOrDistrict);
    }
    if ([place, area, city, ward, state].some((v) => containsPII(v))) {
      fieldErrors.manualLocation = 'Remove phone numbers, Aadhaar, PAN, or email addresses from location fields.';
      errors.push(fieldErrors.manualLocation);
    }
  }

  const issueIds = REPORTER_ISSUE_TYPES.map((t) => t.id);
  if (!issueIds.includes(input.issueType)) {
    fieldErrors.issueType = 'Select an issue type (cleanliness, water, lighting, lock, accessibility, or safety).';
    errors.push(fieldErrors.issueType);
  }

  const severityIds = REPORTER_SEVERITY_LEVELS.map((s) => s.id);
  if (input.severity && !severityIds.includes(input.severity)) {
    fieldErrors.severity = 'Select a valid severity level.';
    errors.push(fieldErrors.severity);
  }

  const description = sanitizeText(input.description || '', 600);
  if (description.length < 5) {
    fieldErrors.description = 'Describe the issue in at least 5 characters.';
    errors.push(fieldErrors.description);
  } else if (containsPII(description)) {
    fieldErrors.description = 'Remove personal info (phone number, Aadhaar, PAN, or email) before submitting.';
    errors.push(fieldErrors.description);
  }

  if (input.photoEvidence) {
    const p = input.photoEvidence;
    const validStrippedStatuses = [
      METADATA_REMOVAL_STATUS.STRIPPED_VIA_CANVAS,
      METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY,
    ];
    if (!validStrippedStatuses.includes(p.metadataStatus)) {
      fieldErrors.photoEvidence = 'Photo evidence can only be attached after metadata removal succeeds.';
      errors.push(fieldErrors.photoEvidence);
    }
    if (p.exif !== undefined || p.rawBytes !== undefined) {
      fieldErrors.photoEvidence = 'Unstripped photo metadata cannot be stored on a report.';
      errors.push(fieldErrors.photoEvidence);
    }
  }

  return {
    valid: errors.length === 0,
    fieldErrors,
    errors,
  };
};

export const generateReferenceNumber = (now = new Date(), randomSuffix = null) => {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = randomSuffix;
  if (!suffix) {
    suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `PTR-${datePart}-${suffix}`;
};

/**
 * Strips any accidental reporter identity or unstripped photo data before rendering or storing.
 */
export const maskReportForPublicView = (report) => {
  if (!report || typeof report !== 'object') return null;
  const clone = JSON.parse(JSON.stringify(report));
  for (const key of FORBIDDEN_IDENTITY_FIELDS) {
    delete clone[key];
  }
  if (clone.photoSummary && typeof clone.photoSummary === 'object') {
    delete clone.photoSummary.exif;
    delete clone.photoSummary.rawBytes;
    delete clone.photoSummary.originalFilename;
  }
  return clone;
};

export const loadSubmittedReports = () => {
  const raw = safeGetItem(REPORTER_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(maskReportForPublicView).filter(Boolean) : [];
  } catch {
    return [];
  }
};

export const saveSubmittedReports = (reports) => {
  const safeList = (Array.isArray(reports) ? reports : [])
    .slice(0, 100)
    .map(maskReportForPublicView)
    .filter(Boolean);
  safeSetItem(REPORTER_STORAGE_KEY, JSON.stringify(safeList));
  return safeList;
};

export const getReportByReference = (referenceNumber) => {
  const target = clean(referenceNumber);
  if (!target) return null;
  return loadSubmittedReports().find((r) => clean(r.referenceNumber) === target) || null;
};

/**
 * Submits an anonymous toilet cleanliness / essential-amenities report.
 * Works with zero login/account creation and gracefully records offline/sync failure states.
 */
export async function submitToiletIncidentReport(
  input,
  {
    facilities,
    isOnline = true,
    apiSubmit,
    now = new Date(),
    referenceNumber: explicitRef,
  } = {},
) {
  const facilityList = Array.isArray(facilities) ? facilities : loadFacilities();
  const validation = validateReporterSubmission(input, { facilities: facilityList });
  if (!validation.valid) {
    return {
      ok: false,
      errorCode: 'validation_failed',
      fieldErrors: validation.fieldErrors,
      errors: validation.errors,
    };
  }

  const mode = input.locationMode || LOCATION_MODES.MAPPED;
  const matchedFacility = mode === LOCATION_MODES.MAPPED
    ? maskPublicFacility(facilityList.find((f) => f.id === input.facilityId.trim()))
    : null;

  const manualLocation = mode === LOCATION_MODES.MANUAL
    ? {
        placeOrLandmark: sanitizePlainText(input.manualLocation.placeOrLandmark, { max: 140, multiline: false }),
        streetOrArea: sanitizePlainText(input.manualLocation.streetOrArea || '', { max: 160, multiline: false }),
        ward: sanitizePlainText(input.manualLocation.ward || '', { max: 60, multiline: false }),
        cityOrDistrict: sanitizePlainText(input.manualLocation.cityOrDistrict, { max: 80, multiline: false }),
        state: sanitizePlainText(input.manualLocation.state || '', { max: 60, multiline: false }),
      }
    : null;

  const issueMeta = REPORTER_ISSUE_TYPES.find((t) => t.id === input.issueType);
  const severity = input.severity || issueMeta.defaultSeverity || 'medium';
  const description = sanitizeText(input.description, 600);
  const routing = resolveVerifiedAuthorityContact(
    { facility: matchedFacility, manualLocation },
    { referenceDate: now },
  );

  const referenceNumber = explicitRef || generateReferenceNumber(now);
  const timestamp = now.toISOString();

  const photoSummary = input.photoEvidence
    ? {
        attached: true,
        sanitizedFilename: sanitizePlainText(input.photoEvidence.sanitizedFilename || 'sanitized-evidence.jpg', { max: 80, multiline: false }),
        mimeType: input.photoEvidence.mimeType || 'image/jpeg',
        byteLength: Number(input.photoEvidence.byteLength) || 0,
        metadataStatus: input.photoEvidence.metadataStatus,
        removedSegments: Array.isArray(input.photoEvidence.removedSegments)
          ? input.photoEvidence.removedSegments.slice(0, 12)
          : [],
      }
    : { attached: false, metadataStatus: METADATA_REMOVAL_STATUS.NONE, removedSegments: [] };

  let initialStatus = isOnline ? REPORT_STATUS.ROUTED : REPORT_STATUS.QUEUED_OFFLINE;
  let syncState = isOnline ? 'routed_local' : 'queued_offline';
  let serverReceiptSeal = null;
  let failureNotice = null;

  if (isOnline && typeof apiSubmit === 'function' && matchedFacility) {
    try {
      const apiRes = await apiSubmit({
        facilityId: matchedFacility.id,
        reportType: 'maintenance_issue',
        category: issueMeta.ticketCategory,
        severity,
        description: `[${issueMeta.label}] ${description}`,
      });
      if (apiRes && apiRes.receiptSeal) {
        serverReceiptSeal = apiRes.receiptSeal;
        syncState = 'synced_with_server';
      }
    } catch {
      syncState = 'api_sync_unavailable';
      failureNotice = 'Server sync was unavailable; your report is saved locally with a reference number so you can follow up or retry.';
    }
  } else if (!isOnline) {
    failureNotice = 'You appear to be offline. Your report is queued locally with a reference number and routing contact.';
  }

  const locationSummary = matchedFacility
    ? `${matchedFacility.name} (${matchedFacility.jurisdiction?.ward}, ${matchedFacility.jurisdiction?.district})`
    : `${manualLocation.placeOrLandmark}${manualLocation.ward ? `, ${manualLocation.ward}` : ''}, ${manualLocation.cityOrDistrict}`;

  const followUpLog = [
    {
      id: `log-${Date.now()}-1`,
      at: timestamp,
      status: REPORT_STATUS.ROUTED,
      actor: 'Anonymous Resident',
      summary: `${issueMeta.label} (${severity}) reported at ${locationSummary}.`,
      details: photoSummary.attached
        ? `Photo evidence attached (${photoSummary.metadataStatus}; ${photoSummary.removedSegments.length} metadata item(s) stripped).`
        : 'Submitted without photo attachment.',
    },
    {
      id: `log-${Date.now()}-2`,
      at: timestamp,
      status: initialStatus,
      actor: 'Routing Engine',
      summary: initialStatus === REPORT_STATUS.QUEUED_OFFLINE
        ? `Queued offline for ${routing.contact.authorityName}.`
        : `Routed to ${routing.contact.authorityName} (${routing.verificationLabel}).`,
      details: routing.stalenessWarning || `Reference ${referenceNumber} issued without requiring an account.`,
    },
  ];

  const record = maskReportForPublicView({
    schemaVersion: REPORTER_SCHEMA_VERSION,
    referenceNumber,
    serverReceiptSeal,
    locationMode: mode,
    facilityId: matchedFacility?.id || null,
    locationSummary,
    manualLocation,
    issueType: issueMeta.id,
    issueLabel: issueMeta.label,
    ticketCategory: issueMeta.ticketCategory,
    severity,
    description,
    photoSummary,
    routing,
    status: initialStatus,
    syncState,
    failureNotice,
    anonymousSubmission: true,
    createdAt: timestamp,
    updatedAt: timestamp,
    followUpLog,
  });

  const existing = loadSubmittedReports();
  saveSubmittedReports([record, ...existing]);

  return {
    ok: true,
    referenceNumber,
    serverReceiptSeal,
    report: record,
    routing,
    syncState,
    failureNotice,
  };
}

/**
 * Transitions report status and appends an anonymous entry to the follow-up log.
 */
export const transitionReportStatus = (
  report,
  targetStatus,
  { note = '', actor = 'Anonymous Resident', now = new Date() } = {},
) => {
  if (!report || typeof report !== 'object') {
    throw new Error('Report record is required.');
  }
  if (!Object.values(REPORT_STATUS).includes(targetStatus)) {
    throw new Error(`Unsupported report status: ${targetStatus}`);
  }
  if (!canTransitionReportStatus(report.status, targetStatus)) {
    throw new Error(`Invalid status transition from ${report.status} to ${targetStatus}.`);
  }

  const cleanNote = sanitizeText(note || '', 300);
  if (cleanNote && containsPII(cleanNote)) {
    throw new Error('Follow-up notes must not contain phone numbers, Aadhaar, PAN, or email addresses.');
  }

  const timestamp = now.toISOString();
  const nextLogEntry = {
    id: `log-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    at: timestamp,
    status: targetStatus,
    actor: sanitizePlainText(actor, { max: 50, multiline: false }) || 'Anonymous Resident',
    summary: REPORT_STATUS_LABELS[targetStatus] || targetStatus,
    details: cleanNote || 'Status updated in follow-up log.',
  };

  return maskReportForPublicView({
    ...report,
    status: targetStatus,
    updatedAt: timestamp,
    followUpLog: [...(report.followUpLog || []), nextLogEntry],
  });
};

/**
 * Persists a follow-up update by reference number.
 */
export const addFollowUpLogEntry = (referenceNumber, { outcomeId, note = '' } = {}, { now = new Date() } = {}) => {
  const reports = loadSubmittedReports();
  const idx = reports.findIndex((r) => clean(r.referenceNumber) === clean(referenceNumber));
  if (idx < 0) {
    return { ok: false, error: `No report found for reference number "${referenceNumber}".` };
  }

  const outcome = FOLLOW_UP_OUTCOMES.find((o) => o.id === outcomeId);
  if (!outcome) {
    return { ok: false, error: 'Select a valid follow-up update option.' };
  }

  try {
    const updated = transitionReportStatus(reports[idx], outcome.targetStatus, {
      note: note ? `${outcome.label}: ${note}` : outcome.label,
      actor: 'Anonymous Resident',
      now,
    });
    reports[idx] = updated;
    saveSubmittedReports(reports);
    return { ok: true, report: updated };
  } catch (err) {
    return { ok: false, error: err.message || 'Unable to update follow-up log.' };
  }
};

/**
 * Domain service for Municipal Animal Carcass Removal Request and Completion Receipt (#3592).
 *
 * Guarantees:
 * - No login required (`noLogin: true`).
 * - Rejects personal identifiers (phone, email, Aadhaar, PAN, tokens) and precise reporter
 *   locations (house/flat/door numbers and high-precision GPS coordinates).
 * - Never shares precise reporter location publicly (`publicPreciseLocationShared: false`).
 * - Enforces structured lifecycle transitions:
 *   submitted -> acknowledged -> (removal_dispatched) -> removed_confirmed <-> reopened
 * - Generates verifiable local Completion Receipts upon removal confirmation.
 */

import {
  CARCASS_ANIMAL_CATEGORIES,
  PUBLIC_SPACE_TYPES,
  ROAD_SAFETY_RISK_LEVELS,
  UNVERIFIED_AUTHORITY_ID,
  VERIFICATION_STALE_DAYS,
  VERIFIED_CARCASS_REMOVAL_AUTHORITIES,
} from '../data/animalCarcassAuthorities.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const CARCASS_STATUSES = Object.freeze({
  SUBMITTED: 'submitted',
  ACKNOWLEDGED: 'acknowledged',
  REMOVAL_DISPATCHED: 'removal_dispatched',
  REMOVED_CONFIRMED: 'removed_confirmed',
  REOPENED: 'reopened',
});

export const ALLOWED_CARCASS_TRANSITIONS = Object.freeze({
  [CARCASS_STATUSES.SUBMITTED]: Object.freeze([
    CARCASS_STATUSES.ACKNOWLEDGED,
    CARCASS_STATUSES.REMOVAL_DISPATCHED,
  ]),
  [CARCASS_STATUSES.ACKNOWLEDGED]: Object.freeze([
    CARCASS_STATUSES.REMOVAL_DISPATCHED,
    CARCASS_STATUSES.REMOVED_CONFIRMED,
    CARCASS_STATUSES.REOPENED,
  ]),
  [CARCASS_STATUSES.REMOVAL_DISPATCHED]: Object.freeze([
    CARCASS_STATUSES.REMOVED_CONFIRMED,
    CARCASS_STATUSES.REOPENED,
  ]),
  [CARCASS_STATUSES.REMOVED_CONFIRMED]: Object.freeze([
    CARCASS_STATUSES.REOPENED,
  ]),
  [CARCASS_STATUSES.REOPENED]: Object.freeze([
    CARCASS_STATUSES.ACKNOWLEDGED,
    CARCASS_STATUSES.REMOVAL_DISPATCHED,
    CARCASS_STATUSES.REMOVED_CONFIRMED,
  ]),
});

export const DISPOSAL_CONFIRMATION_METHODS = Object.freeze([
  { id: 'municipal_sanitation_van', label: 'Municipal sanitation / veterinary van pickup' },
  { id: 'hydraulic_cattle_squad', label: 'Municipal hydraulic / large-animal squad' },
  { id: 'forest_wildlife_unit', label: 'Joint Municipal & Forest / Wildlife unit' },
  { id: 'authorised_contractor', label: 'Authorised municipal carcass-rendering contractor' },
]);

const VALID_ANIMAL_CATEGORY_IDS = new Set(CARCASS_ANIMAL_CATEGORIES.map((c) => c.id));
const VALID_RISK_IDS = new Set(ROAD_SAFETY_RISK_LEVELS.map((r) => r.id));
const VALID_SPACE_IDS = new Set(PUBLIC_SPACE_TYPES.map((s) => s.id));

const PROHIBITED_OBJECT_KEYS = new Set([
  'reporterphone',
  'reporteremail',
  'reporteraddress',
  'housenumber',
  'flatnumber',
  'doornumber',
  'exactcoordinates',
  'latitude',
  'longitude',
  'gpslat',
  'gpslng',
  'aadhaar',
  'pan',
  'phone',
  'mobile',
  'email',
]);

const PROHIBITED_PATTERNS = [
  {
    code: 'PHONE_NUMBER',
    label: 'phone number',
    regex: /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
  },
  {
    code: 'EMAIL_ADDRESS',
    label: 'email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  },
  {
    code: 'AADHAAR_NUMBER',
    label: '12-digit Aadhaar-like number',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
  },
  {
    code: 'PAN_NUMBER',
    label: 'PAN identifier',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
  },
  {
    code: 'AUTH_TOKEN',
    label: 'auth token or credential',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i,
  },
  {
    code: 'SECRET_KEYWORD',
    label: 'secret or OTP keyword',
    regex: /\b(?:otp|password|passcode|secretKey|auth_token)\s*[:=]/i,
  },
  {
    code: 'RESIDENTIAL_ADDRESS',
    label: 'precise residential unit/house number',
    regex: /\b(?:flat|apartment|apt|house|h\.?\s*no|door|plot|bungalow|villa|floor)\s*(?:no\.?|number|#|:)?\s*[A-Za-z0-9/-]{1,8}\b/i,
  },
  {
    code: 'PRECISE_GPS_COORDINATES',
    label: 'precise GPS coordinates (use approximate ward and public landmark instead)',
    regex: /(?:^|[\s(,])[-+]?\d{1,2}\.\d{3,}\s*,\s*[-+]?\d{1,3}\.\d{3,}(?:$|[\s),])/,
  },
];

function generateId(prefix = 'acr') {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function generateTrackingCode(now = new Date()) {
  const year = now.getFullYear();
  const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X');
  return `ACR-${year}-${suffix}`;
}

function generateReceiptId(trackingCode, now = new Date()) {
  const compact = String(trackingCode || '').replace(/[^A-Z0-9]/g, '').slice(-6) || 'RECEIPT';
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `RCP-${stamp}-${compact}`;
}

function normalizeIsoTimestamp(value, fallbackNow = new Date()) {
  if (!value) return fallbackNow.toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function detectProhibitedCarcassData(input) {
  const findings = [];

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const key of Object.keys(input)) {
      if (PROHIBITED_OBJECT_KEYS.has(key.toLowerCase())) {
        findings.push({ code: 'PROHIBITED_FIELD', label: `prohibited personal/precise field (${key})` });
      }
    }
  }

  const textValues =
    typeof input === 'string'
      ? [input]
      : input && typeof input === 'object'
        ? Object.values(input).filter((v) => typeof v === 'string')
        : [];

  for (const text of textValues) {
    for (const pattern of PROHIBITED_PATTERNS) {
      if (pattern.regex.test(text) && !findings.some((f) => f.code === pattern.code)) {
        findings.push({ code: pattern.code, label: pattern.label });
      }
    }
  }

  return {
    hasProhibited: findings.length > 0,
    findings,
  };
}

export function getAuthorityById(jurisdictionId, authorities = VERIFIED_CARCASS_REMOVAL_AUTHORITIES) {
  const found = authorities.find((item) => item.id === jurisdictionId);
  return found || authorities.find((item) => item.id === UNVERIFIED_AUTHORITY_ID) || authorities[0];
}

export function evaluateAuthorityVerification(authority, referenceDate = new Date()) {
  if (!authority || authority.verificationStatus !== 'verified') {
    return {
      status: 'unverified',
      label: 'Unverified / Unknown Municipality',
      daysSinceVerified: null,
    };
  }
  const sourceHref = safeHttpUrl(authority.officialSource?.url || '');
  const verifiedDate = authority.officialSource?.lastVerified
    ? new Date(`${authority.officialSource.lastVerified}T00:00:00Z`)
    : null;

  if (!sourceHref || !verifiedDate || Number.isNaN(verifiedDate.getTime())) {
    return {
      status: 'unverified',
      label: 'Unverified Source Metadata',
      daysSinceVerified: null,
    };
  }

  const diffDays = Math.floor((referenceDate.getTime() - verifiedDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > VERIFICATION_STALE_DAYS) {
    return {
      status: 'needs_reverification',
      label: `Needs Re-verification (${diffDays}d old)`,
      daysSinceVerified: diffDays,
    };
  }

  return {
    status: 'verified',
    label: 'Verified Municipal Source',
    daysSinceVerified: Math.max(0, diffDays),
  };
}

export function validateCarcassRemovalInput(rawInput = {}, now = new Date()) {
  const errors = [];

  if (!rawInput || typeof rawInput !== 'object') {
    return { valid: false, errors: ['Request payload must be an object.'], cleaned: null };
  }

  const prohibited = detectProhibitedCarcassData(rawInput);
  if (prohibited.hasProhibited) {
    errors.push(
      `Remove personal identifiers or precise reporter location (${prohibited.findings.map((f) => f.label).join(', ')}). Only enter approximate ward/locality and a public road or landmark.`
    );
  }

  const jurisdictionId = sanitizePlainText(rawInput.jurisdictionId || '', { max: 80, multiline: false });
  const customJurisdiction = sanitizePlainText(rawInput.customJurisdiction || '', { max: 140, multiline: false });
  const wardOrLocality = sanitizePlainText(rawInput.wardOrLocality || '', { max: 140, multiline: false });
  const publicLandmark = sanitizePlainText(rawInput.publicLandmark || '', { max: 200, multiline: false });
  const spaceType = sanitizePlainText(rawInput.spaceType || '', { max: 60, multiline: false });
  const animalCategory = sanitizePlainText(rawInput.animalCategory || '', { max: 60, multiline: false });
  const roadSafetyRisk = sanitizePlainText(rawInput.roadSafetyRisk || '', { max: 60, multiline: false });
  const observationNotes = sanitizePlainText(rawInput.observationNotes || '', { max: 400, multiline: true });
  const nonContactAcknowledged = rawInput.nonContactAcknowledged === true;

  if (!nonContactAcknowledged) {
    errors.push(
      'Please confirm the safety pledge: you will NOT touch, lift, or move the carcass.'
    );
  }

  if (!jurisdictionId) {
    errors.push('Select a municipal authority or "Other / Unverified Municipality".');
  }

  if (jurisdictionId === UNVERIFIED_AUTHORITY_ID && customJurisdiction.length < 3) {
    errors.push('Enter the municipality or local body name (at least 3 characters) when selecting Other / Unverified.');
  }

  if (wardOrLocality.length < 2) {
    errors.push('Enter an approximate ward number, zone, or locality name (at least 2 characters).');
  }

  if (publicLandmark.length < 5) {
    errors.push('Enter a public road, intersection, or civic landmark near the spot (at least 5 characters).');
  }

  if (!VALID_SPACE_IDS.has(spaceType)) {
    errors.push('Select a valid public space type.');
  }

  if (!VALID_ANIMAL_CATEGORY_IDS.has(animalCategory)) {
    errors.push('Select a valid animal category.');
  }

  if (!VALID_RISK_IDS.has(roadSafetyRisk)) {
    errors.push('Select the immediate road-safety risk level.');
  }

  const observedAtIso = normalizeIsoTimestamp(rawInput.observedAt, now);
  if (!observedAtIso) {
    errors.push('Observation date and time must be valid.');
  } else if (new Date(observedAtIso).getTime() > now.getTime() + 5 * 60 * 1000) {
    errors.push('Observation time cannot be in the future.');
  }

  return {
    valid: errors.length === 0,
    errors,
    cleaned: {
      jurisdictionId,
      customJurisdiction,
      wardOrLocality,
      publicLandmark,
      spaceType,
      animalCategory,
      roadSafetyRisk,
      observedAt: observedAtIso || now.toISOString(),
      observationNotes,
      nonContactAcknowledged,
    },
  };
}

export function createCarcassRemovalRequest(
  rawInput,
  { authorities = VERIFIED_CARCASS_REMOVAL_AUTHORITIES, now = new Date() } = {}
) {
  const validation = validateCarcassRemovalInput(rawInput, now);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, request: null };
  }

  const { cleaned } = validation;
  const authority = getAuthorityById(cleaned.jurisdictionId, authorities);
  const verification = evaluateAuthorityVerification(authority, now);
  const trackingCode = generateTrackingCode(now);
  const createdAt = now.toISOString();

  const request = {
    id: generateId('acr'),
    trackingCode,
    noLogin: true,
    publicPreciseLocationShared: false,
    nonContactAcknowledged: true,
    jurisdictionId: authority.id,
    jurisdictionName:
      authority.id === UNVERIFIED_AUTHORITY_ID && cleaned.customJurisdiction
        ? cleaned.customJurisdiction
        : authority.name,
    customJurisdiction: cleaned.customJurisdiction,
    approximateLocation: {
      wardOrLocality: cleaned.wardOrLocality,
      publicLandmark: cleaned.publicLandmark,
      spaceType: cleaned.spaceType,
      preciseLocationOmitted: true,
    },
    animalCategory: cleaned.animalCategory,
    roadSafetyRisk: cleaned.roadSafetyRisk,
    observedAt: cleaned.observedAt,
    observationNotes: cleaned.observationNotes,
    authoritySnapshot: {
      id: authority.id,
      name: authority.name,
      shortCode: authority.shortCode,
      managingAuthority: authority.managingAuthority,
      jurisdiction: authority.jurisdiction,
      verificationStatus: verification.status,
      officialSource: {
        name: authority.officialSource?.name || '',
        url: safeHttpUrl(authority.officialSource?.url || ''),
        lastVerified: authority.officialSource?.lastVerified || '',
      },
      primaryHelpline: authority.channels?.[0]?.phone || '',
      slaDisclosure: authority.slaDisclosure,
      feeDisclosure: authority.feeDisclosure,
    },
    stage: CARCASS_STATUSES.SUBMITTED,
    milestones: {
      submittedAt: createdAt,
      acknowledged: null,
      removalDispatched: null,
      removalConfirmed: null,
    },
    completionReceipt: null,
    history: [
      {
        id: generateId('evt'),
        at: createdAt,
        stage: CARCASS_STATUSES.SUBMITTED,
        summary: `Request logged without sign-in (${cleaned.wardOrLocality} — ${cleaned.publicLandmark}); precise reporter location omitted.`,
      },
    ],
  };

  return { ok: true, errors: [], request };
}

function assertTransitionAllowed(currentStage, targetStage) {
  const allowed = ALLOWED_CARCASS_TRANSITIONS[currentStage] || [];
  if (!allowed.includes(targetStage)) {
    return `Cannot transition request from "${currentStage}" to "${targetStage}".`;
  }
  return null;
}

export function recordCarcassAcknowledgement(request, payload = {}, now = new Date()) {
  if (!request || typeof request !== 'object') {
    return { ok: false, errors: ['Missing carcass removal request.'], request: null };
  }

  const transitionErr = assertTransitionAllowed(request.stage, CARCASS_STATUSES.ACKNOWLEDGED);
  if (transitionErr) {
    return { ok: false, errors: [transitionErr], request };
  }

  const prohibited = detectProhibitedCarcassData(payload);
  if (prohibited.hasProhibited) {
    return {
      ok: false,
      errors: [`Acknowledgement details must not contain personal identifiers or precise addresses (${prohibited.findings.map((f) => f.label).join(', ')}).`],
      request,
    };
  }

  const docketReference = sanitizePlainText(payload.docketReference || '', { max: 80, multiline: false });
  const channelUsed = sanitizePlainText(payload.channelUsed || '', { max: 100, multiline: false });
  const note = sanitizePlainText(payload.note || '', { max: 300, multiline: true });
  const acknowledgedAt = normalizeIsoTimestamp(payload.acknowledgedAt, now);

  const errors = [];
  if (docketReference.length < 3) {
    errors.push('Enter the municipal complaint / docket reference (at least 3 characters).');
  }
  if (channelUsed.length < 2) {
    errors.push('Enter the control room or portal channel used (at least 2 characters).');
  }
  if (!acknowledgedAt) {
    errors.push('Acknowledgement timestamp is invalid.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, request };
  }

  const updated = {
    ...request,
    stage: CARCASS_STATUSES.ACKNOWLEDGED,
    milestones: {
      ...request.milestones,
      acknowledged: {
        docketReference,
        channelUsed,
        acknowledgedAt,
        note,
      },
    },
    history: [
      ...(request.history || []),
      {
        id: generateId('evt'),
        at: now.toISOString(),
        stage: CARCASS_STATUSES.ACKNOWLEDGED,
        summary: `Acknowledged via ${channelUsed} (Docket: ${docketReference}).`,
      },
    ],
  };

  return { ok: true, errors: [], request: updated };
}

export function recordRemovalDispatch(request, payload = {}, now = new Date()) {
  if (!request || typeof request !== 'object') {
    return { ok: false, errors: ['Missing carcass removal request.'], request: null };
  }

  const transitionErr = assertTransitionAllowed(request.stage, CARCASS_STATUSES.REMOVAL_DISPATCHED);
  if (transitionErr) {
    return { ok: false, errors: [transitionErr], request };
  }

  const prohibited = detectProhibitedCarcassData(payload);
  if (prohibited.hasProhibited) {
    return {
      ok: false,
      errors: [`Dispatch details must not contain personal identifiers or precise addresses (${prohibited.findings.map((f) => f.label).join(', ')}).`],
      request,
    };
  }

  const crewReference = sanitizePlainText(payload.crewReference || '', { max: 100, multiline: false });
  const dispatchNote = sanitizePlainText(payload.dispatchNote || '', { max: 300, multiline: true });
  const dispatchedAt = normalizeIsoTimestamp(payload.dispatchedAt, now);

  if (crewReference.length < 2 && dispatchNote.length < 3) {
    return {
      ok: false,
      errors: ['Enter a municipal crew/van reference or dispatch status note.'],
      request,
    };
  }

  const updated = {
    ...request,
    stage: CARCASS_STATUSES.REMOVAL_DISPATCHED,
    milestones: {
      ...request.milestones,
      removalDispatched: {
        crewReference: crewReference || 'Municipal sanitation unit',
        dispatchNote,
        dispatchedAt: dispatchedAt || now.toISOString(),
      },
    },
    history: [
      ...(request.history || []),
      {
        id: generateId('evt'),
        at: now.toISOString(),
        stage: CARCASS_STATUSES.REMOVAL_DISPATCHED,
        summary: `Removal crew dispatched (${crewReference || 'Municipal sanitation unit'}).`,
      },
    ],
  };

  return { ok: true, errors: [], request: updated };
}

export function confirmCarcassRemoval(request, payload = {}, now = new Date()) {
  if (!request || typeof request !== 'object') {
    return { ok: false, errors: ['Missing carcass removal request.'], request: null };
  }

  const transitionErr = assertTransitionAllowed(request.stage, CARCASS_STATUSES.REMOVED_CONFIRMED);
  if (transitionErr) {
    return {
      ok: false,
      errors: [
        `${transitionErr} Record authority acknowledgement or crew dispatch before issuing a removal completion receipt.`,
      ],
      request,
    };
  }

  const prohibited = detectProhibitedCarcassData(payload);
  if (prohibited.hasProhibited) {
    return {
      ok: false,
      errors: [`Removal confirmation must not contain personal identifiers or precise addresses (${prohibited.findings.map((f) => f.label).join(', ')}).`],
      request,
    };
  }

  const crewOrUnitRef = sanitizePlainText(payload.crewOrUnitRef || '', { max: 100, multiline: false });
  const disposalMethod = sanitizePlainText(payload.disposalMethod || 'municipal_sanitation_van', { max: 80, multiline: false });
  const sanitizationConfirmed = payload.sanitizationConfirmed === true;
  const confirmationNotes = sanitizePlainText(payload.confirmationNotes || '', { max: 350, multiline: true });
  const confirmedAt = normalizeIsoTimestamp(payload.confirmedAt, now);

  const errors = [];
  if (payload.removalVerified !== true) {
    errors.push('Confirm that the carcass has been physically removed from the public space.');
  }
  if (!confirmedAt) {
    errors.push('Removal confirmation timestamp is invalid.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, request };
  }

  const receiptId = generateReceiptId(request.trackingCode, now);
  const disposalLabel =
    DISPOSAL_CONFIRMATION_METHODS.find((m) => m.id === disposalMethod)?.label || 'Authorised municipal pickup';

  const completionReceipt = {
    receiptId,
    trackingCode: request.trackingCode,
    issuedAt: now.toISOString(),
    confirmedAt,
    noLogin: true,
    publicPreciseLocationShared: false,
    jurisdictionName: request.jurisdictionName,
    approximateLocationSummary: `${request.approximateLocation.wardOrLocality} — ${request.approximateLocation.publicLandmark}`,
    animalCategory: request.animalCategory,
    roadSafetyRisk: request.roadSafetyRisk,
    docketReference: request.milestones?.acknowledged?.docketReference || 'Not recorded',
    crewOrUnitRef: crewOrUnitRef || request.milestones?.removalDispatched?.crewReference || 'Municipal sanitation unit',
    disposalMethod: disposalLabel,
    sanitizationConfirmed,
    confirmationNotes,
    officialSourceUrl: request.authoritySnapshot?.officialSource?.url || '',
    privacyNotice: 'Precise reporter address and contact details are omitted and never shared publicly.',
  };

  const updated = {
    ...request,
    stage: CARCASS_STATUSES.REMOVED_CONFIRMED,
    milestones: {
      ...request.milestones,
      removalConfirmed: {
        confirmedAt,
        crewOrUnitRef: completionReceipt.crewOrUnitRef,
        disposalMethod,
        sanitizationConfirmed,
        confirmationNotes,
      },
    },
    completionReceipt,
    history: [
      ...(request.history || []),
      {
        id: generateId('evt'),
        at: now.toISOString(),
        stage: CARCASS_STATUSES.REMOVED_CONFIRMED,
        summary: `Removal confirmed & Completion Receipt ${receiptId} issued (${sanitizationConfirmed ? 'spot sanitized' : 'sanitization not confirmed'}).`,
      },
    ],
  };

  return { ok: true, errors: [], request: updated };
}

export function reopenCarcassRequest(request, payload = {}, now = new Date()) {
  if (!request || typeof request !== 'object') {
    return { ok: false, errors: ['Missing carcass removal request.'], request: null };
  }

  const transitionErr = assertTransitionAllowed(request.stage, CARCASS_STATUSES.REOPENED);
  if (transitionErr) {
    return { ok: false, errors: [transitionErr], request };
  }

  const prohibited = detectProhibitedCarcassData(payload);
  if (prohibited.hasProhibited) {
    return {
      ok: false,
      errors: [`Reopen reason must not contain personal identifiers or precise addresses (${prohibited.findings.map((f) => f.label).join(', ')}).`],
      request,
    };
  }

  const reason = sanitizePlainText(payload.reason || '', { max: 300, multiline: true });
  if (reason.length < 5) {
    return {
      ok: false,
      errors: ['Describe why the request is being reopened (at least 5 characters, e.g., carcass still on road or spot requires disinfection).'],
      request,
    };
  }

  const updated = {
    ...request,
    stage: CARCASS_STATUSES.REOPENED,
    completionReceipt: request.completionReceipt
      ? { ...request.completionReceipt, supersededAt: now.toISOString(), supersededReason: reason }
      : null,
    history: [
      ...(request.history || []),
      {
        id: generateId('evt'),
        at: now.toISOString(),
        stage: CARCASS_STATUSES.REOPENED,
        summary: `Reopened: ${reason}`,
      },
    ],
  };

  return { ok: true, errors: [], request: updated };
}

export function correctCarcassRemovalRequest(request, patch = {}, now = new Date()) {
  if (!request || typeof request !== 'object') {
    return { ok: false, errors: ['Missing carcass removal request.'], request: null };
  }

  const mergedInput = {
    jurisdictionId: request.jurisdictionId,
    customJurisdiction: request.customJurisdiction || '',
    wardOrLocality: patch.wardOrLocality ?? request.approximateLocation.wardOrLocality,
    publicLandmark: patch.publicLandmark ?? request.approximateLocation.publicLandmark,
    spaceType: patch.spaceType ?? request.approximateLocation.spaceType,
    animalCategory: patch.animalCategory ?? request.animalCategory,
    roadSafetyRisk: patch.roadSafetyRisk ?? request.roadSafetyRisk,
    observedAt: patch.observedAt ?? request.observedAt,
    observationNotes: patch.observationNotes ?? request.observationNotes,
    nonContactAcknowledged: true,
  };

  const validation = validateCarcassRemovalInput(mergedInput, now);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, request };
  }

  const { cleaned } = validation;
  const updated = {
    ...request,
    approximateLocation: {
      wardOrLocality: cleaned.wardOrLocality,
      publicLandmark: cleaned.publicLandmark,
      spaceType: cleaned.spaceType,
      preciseLocationOmitted: true,
    },
    animalCategory: cleaned.animalCategory,
    roadSafetyRisk: cleaned.roadSafetyRisk,
    observedAt: cleaned.observedAt,
    observationNotes: cleaned.observationNotes,
    history: [
      ...(request.history || []),
      {
        id: generateId('evt'),
        at: now.toISOString(),
        stage: request.stage,
        summary: `Approximate public details updated (${cleaned.wardOrLocality} — ${cleaned.publicLandmark}).`,
      },
    ],
  };

  if (updated.completionReceipt && !updated.completionReceipt.supersededAt) {
    updated.completionReceipt = {
      ...updated.completionReceipt,
      approximateLocationSummary: `${cleaned.wardOrLocality} — ${cleaned.publicLandmark}`,
      animalCategory: cleaned.animalCategory,
      roadSafetyRisk: cleaned.roadSafetyRisk,
    };
  }

  return { ok: true, errors: [], request: updated };
}

export function filterCarcassRequests(requests = [], filters = {}) {
  const query = sanitizePlainText(filters.query || '', { max: 100, multiline: false }).toLowerCase();
  const stage = filters.stage || 'all';
  const risk = filters.roadSafetyRisk || 'all';

  return (Array.isArray(requests) ? requests : []).filter((req) => {
    if (stage !== 'all' && req.stage !== stage) return false;
    if (risk !== 'all' && req.roadSafetyRisk !== risk) return false;
    if (!query) return true;
    const haystack = [
      req.trackingCode,
      req.jurisdictionName,
      req.approximateLocation?.wardOrLocality,
      req.approximateLocation?.publicLandmark,
      req.milestones?.acknowledged?.docketReference,
      req.completionReceipt?.receiptId,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function summarizeCarcassRequests(requests = []) {
  const list = Array.isArray(requests) ? requests : [];
  return {
    total: list.length,
    criticalHazards: list.filter((r) => r.roadSafetyRisk === 'active_traffic_obstruction' && r.stage !== CARCASS_STATUSES.REMOVED_CONFIRMED).length,
    awaitingRemoval: list.filter((r) => r.stage !== CARCASS_STATUSES.REMOVED_CONFIRMED).length,
    receiptsIssued: list.filter((r) => r.stage === CARCASS_STATUSES.REMOVED_CONFIRMED && r.completionReceipt).length,
  };
}

export function buildCompletionReceiptText(request) {
  if (!request) return '';
  const animalLabel = CARCASS_ANIMAL_CATEGORIES.find((c) => c.id === request.animalCategory)?.label || request.animalCategory;
  const riskLabel = ROAD_SAFETY_RISK_LEVELS.find((r) => r.id === request.roadSafetyRisk)?.label || request.roadSafetyRisk;
  const spaceLabel = PUBLIC_SPACE_TYPES.find((s) => s.id === request.approximateLocation?.spaceType)?.label || request.approximateLocation?.spaceType;
  const receipt = request.completionReceipt;

  const lines = [
    'MUNICIPAL ANIMAL CARCASS REMOVAL — STATUS & COMPLETION RECEIPT',
    '============================================================',
    `Tracking Code: ${request.trackingCode}`,
    `Current Stage: ${request.stage}`,
    `Receipt ID: ${receipt ? receipt.receiptId : 'Pending removal confirmation'}`,
    ...(receipt?.supersededAt ? [`Receipt Status: SUPERSEDED (${receipt.supersededReason})`] : []),
    '',
    'SAFETY & PRIVACY BOUNDARY',
    '- Resident Handling Rule: DO NOT TOUCH, LIFT, OR MOVE THE CARCASS.',
    '- Precise Reporter Location: OMITTED (not collected or shared publicly).',
    `- Sign-In Required: No (noLogin=${String(request.noLogin)})`,
    '',
    'APPROXIMATE PUBLIC LOCATION',
    `- Municipal Authority: ${request.jurisdictionName}`,
    `- Ward / Locality: ${request.approximateLocation?.wardOrLocality || ''}`,
    `- Public Road / Landmark: ${request.approximateLocation?.publicLandmark || ''}`,
    `- Public Space Type: ${spaceLabel}`,
    `- Animal Category: ${animalLabel}`,
    `- Immediate Road-Safety Risk: ${riskLabel}`,
    '',
    'ACKNOWLEDGEMENT & REMOVAL TIMELINE',
    `- Request Logged At: ${request.milestones?.submittedAt || ''}`,
    `- Authority Acknowledged: ${request.milestones?.acknowledged ? `${request.milestones.acknowledged.docketReference} via ${request.milestones.acknowledged.channelUsed} (${request.milestones.acknowledged.acknowledgedAt})` : 'Pending'}`,
    `- Removal Dispatched: ${request.milestones?.removalDispatched ? `${request.milestones.removalDispatched.crewReference} (${request.milestones.removalDispatched.dispatchedAt})` : 'Not recorded'}`,
    `- Removal Confirmed: ${receipt ? `${receipt.confirmedAt} by ${receipt.crewOrUnitRef} (${receipt.disposalMethod})` : 'Pending'}`,
    `- Spot Sanitization Confirmed: ${receipt ? (receipt.sanitizationConfirmed ? 'Yes' : 'Not confirmed') : 'Pending'}`,
    '',
    `Official Authority Source: ${request.authoritySnapshot?.officialSource?.url || 'Unverified / check local .gov.in or .nic.in portal'}`,
  ];

  return lines.join('\n');
}

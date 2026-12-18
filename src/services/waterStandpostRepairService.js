/**
 * Domain service for Public Drinking-Water Standpost Repair Request and Service Status (#3604).
 *
 * Design guarantees:
 * - No-login workflow: residents can log, track, correct, confirm, and delete reports without an account.
 * - Privacy & Data Minimisation: blocks Aadhaar, PAN, phone numbers, emails, JWTs, and residential door/flat numbers.
 * - Zero Household Consumption Data: explicitly rejects meter readings, consumer K-No/RR/CAN numbers,
 *   household water usage volumes, family size, or domestic billing fields.
 * - Anti-hallucination: preserves official source links, jurisdiction, and verification date;
 *   clearly labels unverified jurisdictions and unknown deadlines/fees.
 */

import {
  ACCESSIBILITY_BARRIERS,
  REPAIR_MILESTONE_STAGES,
  STANDPOST_ASSET_TYPES,
  STANDPOST_ISSUE_TYPES,
  UNVERIFIED_AUTHORITY_ID,
  VERIFICATION_STALE_DAYS,
  VERIFIED_WATER_STANDPOST_AUTHORITIES,
  buildUnknownAuthorityRecord,
} from '../data/waterStandpostAuthorities.js';
import { redactPersonalData } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

const ISSUE_TYPE_IDS = new Set(STANDPOST_ISSUE_TYPES.map((item) => item.id));
const ASSET_TYPE_IDS = new Set(STANDPOST_ASSET_TYPES.map((item) => item.id));
const BARRIER_IDS = new Set(ACCESSIBILITY_BARRIERS.map((item) => item.id));
const STAGE_IDS = new Set(REPAIR_MILESTONE_STAGES.map((item) => item.id));

export const VISIT_OUTCOMES = Object.freeze([
  { id: 'repaired', label: 'Tap / standpost repaired on site' },
  { id: 'parts_ordered', label: 'Inspected — replacement parts awaited' },
  { id: 'inspection_only', label: 'Inspection completed — follow-up scheduled' },
  { id: 'unable_to_locate', label: 'Crew could not locate asset — location clarification needed' },
]);

export const CONFIRMATION_OUTCOMES = Object.freeze([
  { id: 'confirmed_working', label: 'Confirmed working & accessible' },
  { id: 'still_broken', label: 'Still broken or leaking — reopen report' },
  { id: 'still_inaccessible', label: 'Still physically inaccessible — reopen report' },
]);

const VISIT_OUTCOME_IDS = new Set(VISIT_OUTCOMES.map((item) => item.id));
const CONFIRMATION_OUTCOME_IDS = new Set(CONFIRMATION_OUTCOMES.map((item) => item.id));

const PII_PATTERNS = [
  { code: 'PHONE', label: 'phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'EMAIL', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'AADHAAR', label: 'Aadhaar-like 12-digit ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', label: 'PAN number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'JWT', label: 'auth token', regex: /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){0,2}/ },
  {
    code: 'RESIDENTIAL_UNIT',
    label: 'residential house/flat/door number',
    regex: /\b(?:flat|house|door|apt|apartment|plot)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[a-z0-9/-]{1,12}\b/i,
  },
];

const HOUSEHOLD_CONSUMPTION_PATTERNS = [
  {
    code: 'CONSUMER_NUMBER',
    label: 'domestic consumer / K-No / RR / CAN number',
    regex: /\b(?:k[\s-]?no|rr[\s-]?no|can[\s-]?no|consumer\s*(?:id|no|number|account)|water\s*account\s*no)\b/i,
  },
  {
    code: 'METER_READING',
    label: 'household water meter number or reading',
    regex: /\b(?:meter\s*(?:no|number|id|reading)|sub[\s-]?meter|kilolitre\s*reading)\b/i,
  },
  {
    code: 'CONSUMPTION_VOLUME',
    label: 'household water consumption or domestic bill data',
    regex: /\b(?:household\s*(?:consumption|usage|supply|members|size)|litres\s*(?:per\s*day|consumed|used)|monthly\s*water\s*bill|domestic\s*tariff)\b/i,
  },
];

/**
 * Inspects free text for personal identity data, residential unit addresses,
 * or prohibited household consumption data.
 */
export function detectProhibitedData(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasProhibited: false, piiMatches: [], consumptionMatches: [] };
  }
  const piiMatches = [];
  const consumptionMatches = [];

  for (const pattern of PII_PATTERNS) {
    if (pattern.regex.test(text)) {
      piiMatches.push({ code: pattern.code, label: pattern.label });
    }
  }

  for (const pattern of HOUSEHOLD_CONSUMPTION_PATTERNS) {
    if (pattern.regex.test(text)) {
      consumptionMatches.push({ code: pattern.code, label: pattern.label });
    }
  }

  return {
    hasProhibited: piiMatches.length > 0 || consumptionMatches.length > 0,
    piiMatches,
    consumptionMatches,
  };
}

/**
 * Resolves a verified water-authority entry or returns an explicitly labelled unverified record.
 */
export function resolveAuthorityForReport(jurisdictionId, customJurisdiction = '') {
  if (jurisdictionId && jurisdictionId !== UNVERIFIED_AUTHORITY_ID) {
    const match = VERIFIED_WATER_STANDPOST_AUTHORITIES.find((item) => item.id === jurisdictionId);
    if (match) return match;
  }
  return buildUnknownAuthorityRecord(customJurisdiction);
}

/**
 * Evaluates verification freshness for an authority record relative to referenceDate.
 */
export function evaluateAuthorityVerification(authority, referenceDate = new Date()) {
  if (!authority || authority.verificationStatus !== 'verified' || !authority.officialSource?.lastVerified) {
    return {
      status: 'unverified',
      ageDays: null,
      lastVerified: null,
      label: 'Unverified jurisdiction',
      needsReverification: true,
    };
  }

  const verifiedMs = Date.parse(`${authority.officialSource.lastVerified}T00:00:00Z`);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);
  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return {
      status: 'unverified',
      ageDays: null,
      lastVerified: authority.officialSource.lastVerified,
      label: 'Verification date unknown',
      needsReverification: true,
    };
  }

  const ageDays = Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24));
  if (ageDays < 0 || ageDays > VERIFICATION_STALE_DAYS) {
    return {
      status: 'needs_reverification',
      ageDays,
      lastVerified: authority.officialSource.lastVerified,
      label: `Verified ${authority.officialSource.lastVerified} (re-verify link)`,
      needsReverification: true,
    };
  }

  return {
    status: 'verified',
    ageDays,
    lastVerified: authority.officialSource.lastVerified,
    label: `Verified ${authority.officialSource.lastVerified}`,
    needsReverification: false,
  };
}

function checkTextField(value, fieldName, fieldErrors, errors) {
  const check = detectProhibitedData(value);
  if (check.consumptionMatches.length > 0) {
    const labels = check.consumptionMatches.map((m) => m.label).join(', ');
    const msg = `Do not enter household consumption data (${labels}). Report public standpost assets only.`;
    fieldErrors[fieldName] = msg;
    errors.push(msg);
    return false;
  }
  if (check.piiMatches.length > 0) {
    const labels = check.piiMatches.map((m) => m.label).join(', ');
    const msg = `Remove personal data (${labels}) to protect resident privacy.`;
    fieldErrors[fieldName] = msg;
    errors.push(msg);
    return false;
  }
  return true;
}

/**
 * Validates report creation or correction input.
 */
export function validateStandpostReportInput(input, now = new Date()) {
  const errors = [];
  const fieldErrors = {};

  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Report input must be an object.'], fieldErrors: { form: 'Report input must be an object.' } };
  }

  // Explicitly reject any caller-supplied household consumption keys
  const forbiddenKeys = ['householdConsumption', 'litresConsumed', 'meterReading', 'meterNumber', 'consumerNumber', 'kNo', 'householdMembers'];
  for (const key of forbiddenKeys) {
    if (Object.prototype.hasOwnProperty.call(input, key) && input[key] !== undefined && input[key] !== '') {
      const msg = 'Household consumption, meter, and domestic consumer fields are prohibited.';
      fieldErrors.form = msg;
      errors.push(msg);
      break;
    }
  }

  const jurisdictionId = sanitizePlainText(input.jurisdictionId || '', { max: 80, multiline: false });
  const customJurisdiction = sanitizePlainText(input.customJurisdiction || '', { max: 120, multiline: false });
  const knownAuthority = VERIFIED_WATER_STANDPOST_AUTHORITIES.some((a) => a.id === jurisdictionId);

  if (!jurisdictionId) {
    fieldErrors.jurisdictionId = 'Select a municipal water authority or Unverified / Other municipality.';
    errors.push(fieldErrors.jurisdictionId);
  } else if (jurisdictionId === UNVERIFIED_AUTHORITY_ID) {
    if (!customJurisdiction || customJurisdiction.length < 3) {
      fieldErrors.customJurisdiction = 'Enter the city, town, or panchayat name (at least 3 characters).';
      errors.push(fieldErrors.customJurisdiction);
    } else {
      checkTextField(customJurisdiction, 'customJurisdiction', fieldErrors, errors);
    }
  } else if (!knownAuthority) {
    fieldErrors.jurisdictionId = 'Unknown jurisdiction selection.';
    errors.push(fieldErrors.jurisdictionId);
  }

  const wardOrLocality = sanitizePlainText(input.wardOrLocality || '', { max: 120, multiline: false });
  if (!wardOrLocality || wardOrLocality.length < 2) {
    fieldErrors.wardOrLocality = 'Enter the ward number, sector, or public locality name.';
    errors.push(fieldErrors.wardOrLocality);
  } else {
    checkTextField(wardOrLocality, 'wardOrLocality', fieldErrors, errors);
  }

  const publicLandmark = sanitizePlainText(input.publicLandmark || '', { max: 160, multiline: false });
  if (!publicLandmark || publicLandmark.length < 5) {
    fieldErrors.publicLandmark = 'Describe the public asset location (street intersection, park, market, or bus stop; min 5 characters).';
    errors.push(fieldErrors.publicLandmark);
  } else {
    checkTextField(publicLandmark, 'publicLandmark', fieldErrors, errors);
  }

  const assetCode = sanitizePlainText(input.assetCode || '', { max: 50, multiline: false });
  if (assetCode) {
    checkTextField(assetCode, 'assetCode', fieldErrors, errors);
  }

  const assetType = sanitizePlainText(input.assetType || '', { max: 50, multiline: false });
  if (!ASSET_TYPE_IDS.has(assetType)) {
    fieldErrors.assetType = 'Select a valid public water asset type.';
    errors.push(fieldErrors.assetType);
  }

  const issueType = sanitizePlainText(input.issueType || '', { max: 50, multiline: false });
  if (!ISSUE_TYPE_IDS.has(issueType)) {
    fieldErrors.issueType = 'Select the issue type (broken tap, leaking standpost, or inaccessible water point).';
    errors.push(fieldErrors.issueType);
  }

  const accessibilityBarrier = sanitizePlainText(input.accessibilityBarrier || 'none', { max: 60, multiline: false });
  if (!BARRIER_IDS.has(accessibilityBarrier)) {
    fieldErrors.accessibilityBarrier = 'Select a valid accessibility barrier option.';
    errors.push(fieldErrors.accessibilityBarrier);
  } else if (issueType === 'inaccessible_point' && accessibilityBarrier === 'none') {
    fieldErrors.accessibilityBarrier = 'Select the physical accessibility barrier observed at this water point.';
    errors.push(fieldErrors.accessibilityBarrier);
  }

  const observedAtRaw = input.observedAt ? String(input.observedAt).trim() : '';
  const observedMs = Date.parse(observedAtRaw);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!observedAtRaw || Number.isNaN(observedMs)) {
    fieldErrors.observedAt = 'Enter a valid date and time when the issue was observed.';
    errors.push(fieldErrors.observedAt);
  } else if (!Number.isNaN(nowMs) && observedMs - nowMs > 15 * 60 * 1000) {
    fieldErrors.observedAt = 'Observation time cannot be in the future.';
    errors.push(fieldErrors.observedAt);
  }

  const observationNotes = sanitizePlainText(input.observationNotes || '', { max: 300, multiline: true });
  if (observationNotes) {
    checkTextField(observationNotes, 'observationNotes', fieldErrors, errors);
  }

  return {
    valid: errors.length === 0,
    errors,
    fieldErrors,
  };
}

export function generateTrackingCode(now = new Date(), randomSuffix = null) {
  const d = now instanceof Date ? now : new Date(now);
  const year = Number.isNaN(d.getTime()) ? new Date().getUTCFullYear() : d.getUTCFullYear();
  const suffix = randomSuffix || Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `WSP-${year}-${suffix}`;
}

/**
 * Creates a normalized, no-login public standpost repair report.
 */
export function createStandpostReport(input, { now = new Date(), trackingCode = null } = {}) {
  const validation = validateStandpostReportInput(input, now);
  if (!validation.valid) {
    const err = new Error(validation.errors[0] || 'Invalid standpost report input.');
    err.code = 'VALIDATION_ERROR';
    err.fieldErrors = validation.fieldErrors;
    throw err;
  }

  const stamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const authority = resolveAuthorityForReport(input.jurisdictionId, input.customJurisdiction);
  const verification = evaluateAuthorityVerification(authority, now);
  const code = trackingCode || generateTrackingCode(now);

  const sanitizedNotes = sanitizePlainText(input.observationNotes || '', { max: 300, multiline: true });

  return {
    id: `standpost-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    trackingCode: code,
    issueNumber: 3604,
    noLogin: true,
    collectsHouseholdConsumption: false,
    jurisdictionId: authority.id,
    jurisdictionName: authority.name,
    customJurisdiction: authority.id === UNVERIFIED_AUTHORITY_ID
      ? sanitizePlainText(input.customJurisdiction || '', { max: 120, multiline: false })
      : '',
    wardOrLocality: sanitizePlainText(input.wardOrLocality, { max: 120, multiline: false }),
    publicLandmark: sanitizePlainText(input.publicLandmark, { max: 160, multiline: false }),
    assetCode: sanitizePlainText(input.assetCode || '', { max: 50, multiline: false }),
    assetType: input.assetType,
    issueType: input.issueType,
    accessibilityBarrier: input.accessibilityBarrier || 'none',
    observedAt: new Date(input.observedAt).toISOString(),
    observationNotes: sanitizedNotes,
    authoritySnapshot: {
      authorityId: authority.id,
      name: authority.name,
      managingAuthority: authority.managingAuthority,
      jurisdiction: authority.jurisdiction,
      verificationStatus: verification.status,
      officialSourceName: authority.officialSource?.name || 'Unverified',
      officialSourceUrl: safeHttpUrl(authority.officialSource?.url || ''),
      lastVerified: authority.officialSource?.lastVerified || null,
    },
    stage: 'submitted',
    milestones: {
      submittedAt: stamp,
      acknowledged: null,
      repairVisit: null,
      residentConfirmation: null,
    },
    history: [
      {
        id: `hist-${Date.now()}-1`,
        at: stamp,
        action: 'submitted',
        summary: 'Public water standpost issue logged (no login).',
      },
    ],
    createdAt: stamp,
    updatedAt: stamp,
    correctedAt: null,
  };
}

/**
 * Corrects public asset location, issue type, or notes on an existing report.
 */
export function correctStandpostReport(existing, patch, now = new Date()) {
  if (!existing || typeof existing !== 'object') {
    throw new Error('Existing report is required for correction.');
  }

  const mergedInput = {
    jurisdictionId: patch.jurisdictionId ?? existing.jurisdictionId,
    customJurisdiction: patch.customJurisdiction ?? existing.customJurisdiction,
    wardOrLocality: patch.wardOrLocality ?? existing.wardOrLocality,
    publicLandmark: patch.publicLandmark ?? existing.publicLandmark,
    assetCode: patch.assetCode ?? existing.assetCode,
    assetType: patch.assetType ?? existing.assetType,
    issueType: patch.issueType ?? existing.issueType,
    accessibilityBarrier: patch.accessibilityBarrier ?? existing.accessibilityBarrier,
    observedAt: patch.observedAt ?? existing.observedAt,
    observationNotes: patch.observationNotes ?? existing.observationNotes,
  };

  const validation = validateStandpostReportInput(mergedInput, now);
  if (!validation.valid) {
    const err = new Error(validation.errors[0] || 'Invalid correction details.');
    err.code = 'VALIDATION_ERROR';
    err.fieldErrors = validation.fieldErrors;
    throw err;
  }

  const stamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const authority = resolveAuthorityForReport(mergedInput.jurisdictionId, mergedInput.customJurisdiction);
  const verification = evaluateAuthorityVerification(authority, now);

  return {
    ...existing,
    jurisdictionId: authority.id,
    jurisdictionName: authority.name,
    customJurisdiction: authority.id === UNVERIFIED_AUTHORITY_ID
      ? sanitizePlainText(mergedInput.customJurisdiction || '', { max: 120, multiline: false })
      : '',
    wardOrLocality: sanitizePlainText(mergedInput.wardOrLocality, { max: 120, multiline: false }),
    publicLandmark: sanitizePlainText(mergedInput.publicLandmark, { max: 160, multiline: false }),
    assetCode: sanitizePlainText(mergedInput.assetCode || '', { max: 50, multiline: false }),
    assetType: mergedInput.assetType,
    issueType: mergedInput.issueType,
    accessibilityBarrier: mergedInput.accessibilityBarrier || 'none',
    observedAt: new Date(mergedInput.observedAt).toISOString(),
    observationNotes: sanitizePlainText(mergedInput.observationNotes || '', { max: 300, multiline: true }),
    authoritySnapshot: {
      authorityId: authority.id,
      name: authority.name,
      managingAuthority: authority.managingAuthority,
      jurisdiction: authority.jurisdiction,
      verificationStatus: verification.status,
      officialSourceName: authority.officialSource?.name || 'Unverified',
      officialSourceUrl: safeHttpUrl(authority.officialSource?.url || ''),
      lastVerified: authority.officialSource?.lastVerified || null,
    },
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        id: `hist-${Date.now()}-${(existing.history?.length || 0) + 1}`,
        at: stamp,
        action: 'corrected',
        summary: 'Report location or issue details corrected by resident.',
      },
    ],
    correctedAt: stamp,
    updatedAt: stamp,
  };
}

/**
 * Records official authority acknowledgement (docket/reference number, channel, and date).
 */
export function recordAuthorityAcknowledgement(existing, payload = {}, now = new Date()) {
  if (!existing || typeof existing !== 'object') {
    throw new Error('Existing report is required.');
  }
  const errors = [];
  const fieldErrors = {};

  const docketReference = sanitizePlainText(payload.docketReference || '', { max: 60, multiline: false });
  if (!docketReference || docketReference.length < 3) {
    fieldErrors.docketReference = 'Enter the authority acknowledgement or docket reference (min 3 characters).';
    errors.push(fieldErrors.docketReference);
  } else {
    checkTextField(docketReference, 'docketReference', fieldErrors, errors);
  }

  const channelUsed = sanitizePlainText(payload.channelUsed || '', { max: 80, multiline: false });
  if (!channelUsed || channelUsed.length < 2) {
    fieldErrors.channelUsed = 'Specify the channel used (e.g. 1916 Helpline, Official Grievance Portal, Ward Depot).';
    errors.push(fieldErrors.channelUsed);
  } else {
    checkTextField(channelUsed, 'channelUsed', fieldErrors, errors);
  }

  const ackDateRaw = payload.acknowledgedAt ? String(payload.acknowledgedAt).trim() : '';
  const ackMs = Date.parse(ackDateRaw);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!ackDateRaw || Number.isNaN(ackMs)) {
    fieldErrors.acknowledgedAt = 'Enter a valid acknowledgement date/time.';
    errors.push(fieldErrors.acknowledgedAt);
  } else if (!Number.isNaN(nowMs) && ackMs - nowMs > 15 * 60 * 1000) {
    fieldErrors.acknowledgedAt = 'Acknowledgement time cannot be in the future.';
    errors.push(fieldErrors.acknowledgedAt);
  }

  const note = sanitizePlainText(payload.note || '', { max: 240, multiline: true });
  if (note) {
    checkTextField(note, 'note', fieldErrors, errors);
  }

  if (errors.length > 0) {
    const err = new Error(errors[0]);
    err.code = 'VALIDATION_ERROR';
    err.fieldErrors = fieldErrors;
    throw err;
  }

  const stamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const nextStage = existing.stage === 'submitted' || existing.stage === 'reopened' ? 'acknowledged' : existing.stage;

  return {
    ...existing,
    stage: nextStage,
    milestones: {
      ...existing.milestones,
      acknowledged: {
        docketReference,
        channelUsed,
        acknowledgedAt: new Date(ackDateRaw).toISOString(),
        note,
        recordedAt: stamp,
      },
    },
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        id: `hist-${Date.now()}-${(existing.history?.length || 0) + 1}`,
        at: stamp,
        action: 'acknowledged',
        summary: `Acknowledgement recorded via ${channelUsed} (Ref: ${docketReference}).`,
      },
    ],
    updatedAt: stamp,
  };
}

/**
 * Records a municipal maintenance / inspection repair visit.
 */
export function recordRepairVisit(existing, payload = {}, now = new Date()) {
  if (!existing || typeof existing !== 'object') {
    throw new Error('Existing report is required.');
  }
  const errors = [];
  const fieldErrors = {};

  const visitOutcome = sanitizePlainText(payload.visitOutcome || '', { max: 40, multiline: false });
  if (!VISIT_OUTCOME_IDS.has(visitOutcome)) {
    fieldErrors.visitOutcome = 'Select a valid repair visit outcome.';
    errors.push(fieldErrors.visitOutcome);
  }

  const visitedAtRaw = payload.visitedAt ? String(payload.visitedAt).trim() : '';
  const visitedMs = Date.parse(visitedAtRaw);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!visitedAtRaw || Number.isNaN(visitedMs)) {
    fieldErrors.visitedAt = 'Enter a valid repair visit date/time.';
    errors.push(fieldErrors.visitedAt);
  } else if (!Number.isNaN(nowMs) && visitedMs - nowMs > 15 * 60 * 1000) {
    fieldErrors.visitedAt = 'Repair visit time cannot be in the future.';
    errors.push(fieldErrors.visitedAt);
  }

  const crewNotes = sanitizePlainText(payload.crewNotes || '', { max: 240, multiline: true });
  if (crewNotes) {
    checkTextField(crewNotes, 'crewNotes', fieldErrors, errors);
  }

  if (errors.length > 0) {
    const err = new Error(errors[0]);
    err.code = 'VALIDATION_ERROR';
    err.fieldErrors = fieldErrors;
    throw err;
  }

  const stamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const outcomeLabel = VISIT_OUTCOMES.find((v) => v.id === visitOutcome)?.label || visitOutcome;

  return {
    ...existing,
    stage: 'repair_visit',
    milestones: {
      ...existing.milestones,
      repairVisit: {
        visitOutcome,
        visitedAt: new Date(visitedAtRaw).toISOString(),
        crewNotes,
        recordedAt: stamp,
      },
    },
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        id: `hist-${Date.now()}-${(existing.history?.length || 0) + 1}`,
        at: stamp,
        action: 'repair_visit',
        summary: `Repair visit logged: ${outcomeLabel}.`,
      },
    ],
    updatedAt: stamp,
  };
}

/**
 * Records resident confirmation of restored water flow/accessibility or reopens if unresolved.
 */
export function recordResidentConfirmation(existing, payload = {}, now = new Date()) {
  if (!existing || typeof existing !== 'object') {
    throw new Error('Existing report is required.');
  }
  const errors = [];
  const fieldErrors = {};

  const outcome = sanitizePlainText(payload.outcome || '', { max: 40, multiline: false });
  if (!CONFIRMATION_OUTCOME_IDS.has(outcome)) {
    fieldErrors.outcome = 'Select whether service and access are confirmed working or still unresolved.';
    errors.push(fieldErrors.outcome);
  }

  const confirmedAtRaw = payload.confirmedAt ? String(payload.confirmedAt).trim() : '';
  const confirmedMs = Date.parse(confirmedAtRaw);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!confirmedAtRaw || Number.isNaN(confirmedMs)) {
    fieldErrors.confirmedAt = 'Enter a valid confirmation date/time.';
    errors.push(fieldErrors.confirmedAt);
  } else if (!Number.isNaN(nowMs) && confirmedMs - nowMs > 15 * 60 * 1000) {
    fieldErrors.confirmedAt = 'Confirmation time cannot be in the future.';
    errors.push(fieldErrors.confirmedAt);
  }

  const note = sanitizePlainText(payload.note || '', { max: 240, multiline: true });
  if (note) {
    checkTextField(note, 'note', fieldErrors, errors);
  }

  if (errors.length > 0) {
    const err = new Error(errors[0]);
    err.code = 'VALIDATION_ERROR';
    err.fieldErrors = fieldErrors;
    throw err;
  }

  const stamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const nextStage = outcome === 'confirmed_working' ? 'resident_confirmed' : 'reopened';
  const outcomeLabel = CONFIRMATION_OUTCOMES.find((c) => c.id === outcome)?.label || outcome;

  return {
    ...existing,
    stage: nextStage,
    milestones: {
      ...existing.milestones,
      residentConfirmation: {
        outcome,
        confirmedAt: new Date(confirmedAtRaw).toISOString(),
        note,
        recordedAt: stamp,
      },
    },
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        id: `hist-${Date.now()}-${(existing.history?.length || 0) + 1}`,
        at: stamp,
        action: nextStage,
        summary: `Resident confirmation: ${outcomeLabel}.`,
      },
    ],
    updatedAt: stamp,
  };
}

/**
 * Filters reports by search query, issue type, repair stage, or jurisdiction.
 */
export function filterStandpostReports(reports = [], criteria = {}) {
  if (!Array.isArray(reports)) return [];
  const q = typeof criteria.query === 'string' ? criteria.query.trim().toLowerCase() : '';
  const issueType = criteria.issueType && criteria.issueType !== 'all' ? criteria.issueType : '';
  const stage = criteria.stage && STAGE_IDS.has(criteria.stage) ? criteria.stage : '';
  const jurisdictionId = criteria.jurisdictionId && criteria.jurisdictionId !== 'all' ? criteria.jurisdictionId : '';

  return reports.filter((rep) => {
    if (!rep || typeof rep !== 'object') return false;
    if (issueType && rep.issueType !== issueType) return false;
    if (stage && rep.stage !== stage) return false;
    if (jurisdictionId && rep.jurisdictionId !== jurisdictionId) return false;
    if (q) {
      const hay = [
        rep.trackingCode,
        rep.jurisdictionName,
        rep.customJurisdiction,
        rep.wardOrLocality,
        rep.publicLandmark,
        rep.assetCode,
        rep.milestones?.acknowledged?.docketReference,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Computes summary counters across logged reports.
 */
export function summarizeStandpostReports(reports = []) {
  const list = Array.isArray(reports) ? reports : [];
  const byStage = {
    submitted: 0,
    acknowledged: 0,
    repair_visit: 0,
    resident_confirmed: 0,
    reopened: 0,
  };
  const byIssueType = {
    broken_tap: 0,
    leaking_standpost: 0,
    inaccessible_point: 0,
  };

  for (const rep of list) {
    if (rep && Object.prototype.hasOwnProperty.call(byStage, rep.stage)) {
      byStage[rep.stage] += 1;
    }
    if (rep && Object.prototype.hasOwnProperty.call(byIssueType, rep.issueType)) {
      byIssueType[rep.issueType] += 1;
    }
  }

  return {
    total: list.length,
    openCount: byStage.submitted + byStage.acknowledged + byStage.repair_visit + byStage.reopened,
    confirmedCount: byStage.resident_confirmed,
    byStage,
    byIssueType,
  };
}

/**
 * Builds a privacy-safe, plain-text summary residents can copy to submit via verified municipal channels.
 * Never includes personal data, household consumption data, or fabricated fees/deadlines.
 */
export function buildAuthoritySubmissionSummary(report, authority) {
  if (!report) return '';
  const auth = authority || resolveAuthorityForReport(report.jurisdictionId, report.customJurisdiction);
  const issueLabel = STANDPOST_ISSUE_TYPES.find((t) => t.id === report.issueType)?.label || report.issueType;
  const assetLabel = STANDPOST_ASSET_TYPES.find((t) => t.id === report.assetType)?.label || report.assetType;
  const barrierLabel = report.accessibilityBarrier && report.accessibilityBarrier !== 'none'
    ? ACCESSIBILITY_BARRIERS.find((b) => b.id === report.accessibilityBarrier)?.label || report.accessibilityBarrier
    : 'None reported';

  const safeNotes = report.observationNotes ? redactPersonalData(report.observationNotes) : 'None';
  const sourceLine = auth.verificationStatus === 'verified'
    ? `${auth.officialSource?.name} (${auth.officialSource?.url || 'No URL'}) — Verified ${auth.officialSource?.lastVerified || 'Unknown'}`
    : 'Unverified / Unknown municipal source — confirm directly with local water board or municipal office';

  return [
    'PUBLIC DRINKING-WATER STANDPOST REPAIR REQUEST (NO-LOGIN SUMMARY)',
    `Local Tracking Code : ${report.trackingCode}`,
    `Jurisdiction        : ${auth.name}`,
    `Ward / Locality     : ${report.wardOrLocality}`,
    `Public Landmark     : ${report.publicLandmark}`,
    `Public Asset Type   : ${assetLabel}${report.assetCode ? ` (Asset ID: ${report.assetCode})` : ''}`,
    `Issue Reported      : ${issueLabel}`,
    `Accessibility Note  : ${barrierLabel}`,
    `Observed At         : ${report.observedAt}`,
    `Observation Notes   : ${safeNotes}`,
    'Privacy Guardrail   : No personal identity or household consumption data collected.',
    `Authority Source    : ${sourceLine}`,
    `Repair SLA Notice   : ${auth.repairDeadlineDisclosure}`,
  ].join('\n');
}

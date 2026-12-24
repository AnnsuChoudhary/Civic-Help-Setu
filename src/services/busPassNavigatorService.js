/**
 * @file busPassNavigatorService.js
 * @description Core domain service for the Government Bus Pass Eligibility, Renewal
 * and Concession Dispute Navigator (#4348).
 *
 * Guarantees:
 * - Strict PII minimization & neutral-language enforcement (rejects Aadhaar, PAN,
 *   phones, emails, IFSC/bank accounts, OTPs, JWTs, unmasked pass serials, and
 *   accusatory phrasing).
 * - Full validation of pass categories, operators, journey stages, renewal statuses,
 *   date formats & ranges, URLs, and authority-level mappings.
 * - Multi-tier (Central, State, District, Municipal, Institutional) source governance:
 *   review intervals, staleness, conflicts, missing fields, awaiting-verification
 *   notices, and separation of binding requirements vs notes vs unverified claims.
 * - Accessible multi-filter search, sorting, one-step reset, and transparent
 *   match/order reasoning without unsupported eligibility conclusions.
 * - Local attachment validation & metadata stripping via attachmentSafeUploadService
 *   (#2845) gated behind explicit pre-upload privacy disclosure.
 * - Registration-free Markdown checklist & JSON evidence index exports preserving
 *   source citations and verification timestamps, plus mandatory user-review gate.
 * - Source review queue (awaiting_verification, approved, needs_correction, rejected,
 *   retired), appeals, duplicate prevention, and hash-chained RBAC audit log.
 * - Safe schema migration & rollback.
 */

import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  BUS_OPERATORS,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STAGES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PASS_CATEGORIES,
  PREP_CHECKLIST_ITEMS,
  RAILWAY_SEPARATION_NOTICE,
  REJECTION_OR_DISPUTE_REASONS,
  RENEWAL_STATUSES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
} from '../data/busPassNavigatorData.js';
import { requirePermission } from './accessControl.js';
import { DEFAULT_POLICY, prepareAttachment } from './attachmentSafeUploadService.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  BUS_OPERATORS,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STAGES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PASS_CATEGORIES,
  PREP_CHECKLIST_ITEMS,
  RAILWAY_SEPARATION_NOTICE,
  REJECTION_OR_DISPUTE_REASONS,
  RENEWAL_STATUSES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
};

const VALID_CATEGORY_IDS = new Set(PASS_CATEGORIES.map((c) => c.id));
const VALID_OPERATOR_IDS = new Set(BUS_OPERATORS.map((o) => o.id));
const VALID_STAGE_IDS = new Set(JOURNEY_STAGES.map((s) => s.id));
const VALID_RENEWAL_IDS = new Set(RENEWAL_STATUSES.map((r) => r.id));
const VALID_REASON_IDS = new Set(REJECTION_OR_DISPUTE_REASONS.map((r) => r.id));
const VALID_AUTHORITY_LEVELS = new Set(AUTHORITY_LEVELS.map((a) => a.id));
const VALID_BINDING_NATURES = new Set(Object.values(BINDING_NATURE));
const VALID_REVIEW_STATES = new Set(Object.values(SOURCE_REVIEW_STATES));

const MODERATION_DECISIONS = new Set([
  SOURCE_REVIEW_STATES.APPROVED,
  SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
  SOURCE_REVIEW_STATES.REJECTED,
  SOURCE_REVIEW_STATES.RETIRED,
]);

const PII_PATTERNS = Object.freeze([
  { id: 'email', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { id: 'phone', label: 'phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { id: 'aadhaar', label: '12-digit Aadhaar number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { id: 'ifsc', label: 'IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  { id: 'bank_account', label: 'bank/account number', regex: /\b(?![6-9]\d{9}\b)\d{9,18}\b/ },
  { id: 'otp', label: 'OTP/PIN/password reference', regex: /\b(?:otp|pin\s*code|passcode|password)\s*[:=]?\s*\S+/i },
  { id: 'jwt', label: 'access token', regex: /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+/ },
  { id: 'self_name', label: 'personal name declaration', regex: /\b(?:my name is|i am|s\/o|d\/o|w\/o)\s+[A-Z][a-z]{1,25}\b/i },
]);

const ACCUSATORY_TERMS = Object.freeze([
  { term: 'fraud', regex: /\bfraud(?:ulent|ster)?\b/i, replacement: 'concession rule discrepancy' },
  { term: 'cheat', regex: /\bcheat(?:ing|ed|s|er)?\b/i, replacement: 'fare calculation difference' },
  { term: 'scam', regex: /\bscam(?:mer|ming|s)?\b/i, replacement: 'unverified pass processing concern' },
  { term: 'corrupt', regex: /\bcorrupt(?:ion)?\b/i, replacement: 'procedural compliance question' },
  { term: 'bribe', regex: /\bbrib(?:e|ery|ing|ed)?\b/i, replacement: 'irregular demand allegation requiring review' },
  { term: 'extort', regex: /\bextort(?:ion|ed|ing)?\b/i, replacement: 'excess fare collection report' },
  { term: 'stole / theft', regex: /\b(?:thief|thieves|stealing|stole|stolen)\b/i, replacement: 'excess fare / pass withholding report' },
]);

function flattenStrings(value, depth = 0, out = []) {
  if (depth > 8 || value === null || value === undefined) return out;
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) flattenStrings(item, depth + 1, out);
    return out;
  }
  if (typeof value === 'object') {
    for (const v of Object.values(value)) flattenStrings(v, depth + 1, out);
  }
  return out;
}

export function detectBusPassPII(value) {
  const strings = flattenStrings(value);
  const hits = new Set();
  for (const str of strings) {
    for (const pattern of PII_PATTERNS) {
      if (pattern.regex.test(str)) hits.add(pattern.label);
    }
  }
  return [...hits];
}

export function hasForbiddenBusPassPII(value) {
  return detectBusPassPII(value).length > 0;
}

export function detectAccusatoryTerms(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return ACCUSATORY_TERMS.filter((t) => t.regex.test(text)).map((t) => t.term);
}

export function neutralizeObservationText(text) {
  const clean = sanitizePlainText(minimizeForExternal(text || ''), { max: 900, multiline: true });
  if (!clean) return '';
  let neutralized = clean;
  for (const entry of ACCUSATORY_TERMS) {
    neutralized = neutralized.replace(new RegExp(entry.regex.source, 'gi'), entry.replacement);
  }
  return neutralized;
}

function stableSortObject(value) {
  if (Array.isArray(value)) return value.map(stableSortObject);
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, k) => {
        acc[k] = stableSortObject(value[k]);
        return acc;
      }, {});
  }
  return value;
}

/**
 * Deterministic 64-bit hex fingerprint usable synchronously in browser and Node.
 */
export function computeRecordFingerprint(payload) {
  const serialized = JSON.stringify(stableSortObject(payload));
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < serialized.length; i += 1) {
    const code = serialized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + ((h1 << 5) >>> 0);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function computeStableId(prefix = 'bpn', seed = {}) {
  return `${prefix}-${computeRecordFingerprint(seed)}`;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function parseIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function toDayString(value) {
  if (isValidIsoDate(value)) return value;
  const ms = parseIsoTimestamp(value);
  if (ms !== null) return new Date(ms).toISOString().slice(0, 10);
  return DEFAULT_REFERENCE_DATE;
}

function diffDays(laterDay, earlierDay) {
  const t1 = Date.parse(`${toDayString(laterDay)}T00:00:00.000Z`);
  const t2 = Date.parse(`${toDayString(earlierDay)}T00:00:00.000Z`);
  return Math.floor((t1 - t2) / (1000 * 60 * 60 * 24));
}

function parseOptionalInt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : Number.NaN;
}

export function validateCaseIntake(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const fieldErrors = {};
  const errors = [];
  const today = toDayString(referenceDate);

  const addErr = (field, message) => {
    if (!fieldErrors[field]) fieldErrors[field] = message;
    errors.push(message);
  };

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Case details must be an object.'], fieldErrors: { _root: 'Invalid input' } };
  }

  const piiHits = detectBusPassPII(input);
  if (piiHits.length > 0) {
    addErr(
      'observationNotes',
      `Remove personal or sensitive data (${piiHits.join(', ')}) before checking or saving.`
    );
  }

  if (!VALID_CATEGORY_IDS.has(input.passCategory)) {
    addErr('passCategory', 'Select a valid bus pass category.');
  }
  if (!VALID_OPERATOR_IDS.has(input.operatorId)) {
    addErr('operatorId', 'Select a State Road-Transport operator or Other SRTC.');
  }
  if (!VALID_STAGE_IDS.has(input.journeyStage)) {
    addErr('journeyStage', 'Select a valid journey stage.');
  }
  if (!VALID_RENEWAL_IDS.has(input.renewalStatus)) {
    addErr('renewalStatus', 'Select a valid current pass or renewal status.');
  }
  if (input.rejectionReasonCode && !VALID_REASON_IDS.has(input.rejectionReasonCode)) {
    addErr('rejectionReasonCode', 'Select a recognized rejection or dispute category.');
  }

  const jurisdiction = sanitizePlainText(input.jurisdiction || '', { max: 80, multiline: false });
  if (!jurisdiction) {
    addErr('jurisdiction', 'Select or enter the State / Union Territory jurisdiction.');
  }

  const maskedRef = sanitizePlainText(input.maskedPassRef || '', { max: 40, multiline: false });
  if (maskedRef && !/^[A-Za-z0-9*._-]{2,40}$/.test(maskedRef)) {
    addErr('maskedPassRef', 'Masked pass/application reference may only use letters, digits, *, ., _, or -.');
  }

  const hasAppDate = Boolean(input.applicationDate && String(input.applicationDate).trim());
  const hasExpDate = Boolean(input.passExpiryDate && String(input.passExpiryDate).trim());
  const hasDisputeDate = Boolean(input.disputeDate && String(input.disputeDate).trim());

  if (hasAppDate && !isValidIsoDate(input.applicationDate)) {
    addErr('applicationDate', 'Application date must be a valid calendar date (YYYY-MM-DD).');
  } else if (hasAppDate && input.applicationDate > today) {
    addErr('applicationDate', 'Application date cannot be in the future.');
  }

  if (hasExpDate && !isValidIsoDate(input.passExpiryDate)) {
    addErr('passExpiryDate', 'Pass expiry date must be a valid calendar date (YYYY-MM-DD).');
  } else if (hasAppDate && hasExpDate && isValidIsoDate(input.applicationDate) && input.passExpiryDate < input.applicationDate) {
    addErr('passExpiryDate', 'Pass expiry date cannot be earlier than application date.');
  }

  if (
    ['active', 'expiring_soon', 'expired'].includes(input.renewalStatus) &&
    !hasExpDate
  ) {
    addErr('passExpiryDate', 'Provide your pass expiry date to evaluate renewal or expiry status.');
  }

  if (input.journeyStage === 'concession_dispute' && !hasDisputeDate) {
    addErr('disputeDate', 'Provide the incident or refusal date for a concession dispute.');
  } else if (hasDisputeDate && !isValidIsoDate(input.disputeDate)) {
    addErr('disputeDate', 'Incident / dispute date must be a valid calendar date (YYYY-MM-DD).');
  } else if (hasDisputeDate && input.disputeDate > today) {
    addErr('disputeDate', 'Incident / dispute date cannot be in the future.');
  } else if (
    hasAppDate &&
    hasDisputeDate &&
    isValidIsoDate(input.applicationDate) &&
    input.disputeDate < input.applicationDate
  ) {
    addErr('disputeDate', 'Incident / dispute date cannot precede the application date.');
  }

  const age = parseOptionalInt(input.ageYears);
  if (age !== null && (Number.isNaN(age) || age < 1 || age > 120)) {
    addErr('ageYears', 'Age must be between 1 and 120 years.');
  }

  const pct = parseOptionalInt(input.disabilityPercent);
  if (pct !== null && (Number.isNaN(pct) || pct < 0 || pct > 100)) {
    addErr('disabilityPercent', 'Disability percentage must be between 0 and 100.');
  }

  const notes = sanitizePlainText(input.observationNotes || '', { max: 900, multiline: true });
  if (input.journeyStage === 'concession_dispute' && notes.length < 10) {
    addErr('observationNotes', 'Briefly describe the refusal, overcharge, or card issue (at least 10 characters, no PII).');
  }

  return { ok: errors.length === 0, errors, fieldErrors };
}

export function analyzeBusPassCase(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateCaseIntake(input, referenceDate);
  if (!validation.ok) {
    return {
      ok: false,
      errors: validation.errors,
      fieldErrors: validation.fieldErrors,
    };
  }

  const today = toDayString(referenceDate);
  const operator = BUS_OPERATORS.find((o) => o.id === input.operatorId) || BUS_OPERATORS[BUS_OPERATORS.length - 1];
  const category = PASS_CATEGORIES.find((c) => c.id === input.passCategory);
  const stage = JOURNEY_STAGES.find((s) => s.id === input.journeyStage);
  const renewalState = RENEWAL_STATUSES.find((r) => r.id === input.renewalStatus);
  const reason =
    REJECTION_OR_DISPUTE_REASONS.find((r) => r.id === (input.rejectionReasonCode || 'none_preventive')) ||
    REJECTION_OR_DISPUTE_REASONS[0];

  const findings = [];
  const cautions = [];
  const nextSteps = [];

  findings.push(`Operator & Scope: ${operator.name} (${operator.jurisdiction} — ${operator.cityOrDistrict}).`);
  findings.push(`Category & Stage: ${category?.label || input.passCategory} | Journey: ${stage?.label || input.journeyStage}.`);
  findings.push(`Renewal Status: ${renewalState?.label || input.renewalStatus}.`);

  let daysUntilExpiry = null;
  let computedRenewalWindow = 'not_provided';
  if (input.passExpiryDate && isValidIsoDate(input.passExpiryDate)) {
    daysUntilExpiry = diffDays(input.passExpiryDate, today);
    if (daysUntilExpiry < 0) {
      computedRenewalWindow = 'expired';
      cautions.push(
        `Pass expired ${Math.abs(daysUntilExpiry)} day(s) ago (${input.passExpiryDate}). Carrying an expired pass risks full ticket fare or penalty until renewed.`
      );
    } else if (daysUntilExpiry <= 15) {
      computedRenewalWindow = 'due_soon';
      cautions.push(
        `Pass expires in ${daysUntilExpiry} day(s) (${input.passExpiryDate}). Initiate renewal and annual attestation (if student/temporary UDID) immediately.`
      );
    } else {
      computedRenewalWindow = 'valid_window';
      findings.push(`Pass validity has ${daysUntilExpiry} day(s) remaining until ${input.passExpiryDate}.`);
    }
  }

  const age = parseOptionalInt(input.ageYears);
  if (input.passCategory === 'senior_citizen' && age !== null && age < 60) {
    cautions.push(
      `Entered age (${age}) is below the standard 60-year senior citizen threshold; verify operator-specific minimum age (60+, 65+, or 75+) on the official portal.`
    );
  }

  const pct = parseOptionalInt(input.disabilityPercent);
  if (input.passCategory === 'disability' && pct !== null && pct < 40) {
    cautions.push(
      `Entered disability percentage (${pct}%) is below the 40% benchmark disability standard under RPwD Act / UDID; confirm whether state concessions require >=40% UDID.`
    );
  }

  if (reason.id === 'railway_vs_bus_confusion') {
    cautions.push(RAILWAY_SEPARATION_NOTICE);
  }

  if (operator.routeClassExclusions) {
    findings.push(`Service-Class Exclusions: ${operator.routeClassExclusions}`);
  }
  findings.push(`Corrective Guidance (${reason.label}): ${reason.correctiveGuidance}`);

  const accusatoryTermsDetected = detectAccusatoryTerms(input.observationNotes || '');
  const sanitizedObservation = neutralizeObservationText(input.observationNotes || '');
  if (accusatoryTermsDetected.length > 0) {
    cautions.push(
      `Neutral wording adjustment applied (${accusatoryTermsDetected.join(', ')}) so your record states verifiable facts rather than conclusions.`
    );
  }

  const matchedAuthorities = RESPONSIBLE_AUTHORITIES.filter((auth) => {
    const opMatch = auth.operatorIds.includes(operator.id);
    const catMatch = auth.passCategories.includes(input.passCategory);
    const jurisMatch =
      auth.jurisdiction === 'All India' ||
      auth.jurisdiction.toLowerCase() === String(input.jurisdiction || '').trim().toLowerCase();
    return opMatch && catMatch && jurisMatch;
  }).sort((a, b) => a.escalationOrder - b.escalationOrder);

  const matchedSources = OFFICIAL_SOURCES.map((s) => evaluateSourceGovernance(s, referenceDate)).filter((s) => {
    const opMatch = s.operatorCode === 'ALL' || s.operatorCode === operator.code;
    const catMatch = s.passCategory === 'all' || s.passCategory === input.passCategory;
    const jurisMatch =
      s.jurisdiction === 'All India' ||
      s.jurisdiction.toLowerCase() === String(input.jurisdiction || '').trim().toLowerCase();
    return (opMatch || jurisMatch) && catMatch;
  });

  const governanceAlerts = [];
  for (const s of matchedSources) {
    if (s.isStale) governanceAlerts.push(`Stale source alert: "${s.sourceName}" (${s.ageDays}d > ${s.reviewIntervalDays}d interval).`);
    if (s.hasConflict) governanceAlerts.push(`Conflicting rule alert: "${s.sourceName}" — ${s.conflictNote}`);
    if (s.hasMissingFields) governanceAlerts.push(`Incomplete record alert: "${s.sourceName}" is missing ${s.missingFields.join(', ')}.`);
    if (s.isAwaitingVerification) governanceAlerts.push(`Awaiting verification: "${s.sourceName}" is not yet verified.`);
  }

  nextSteps.push(`Step 1 — Verify current tariff & pass portal directly at ${operator.passPortalUrl} (${operator.code}).`);
  nextSteps.push(`Step 2 — For counter or attestation bottlenecks, contact Depot Pass Section / Institution Desk (${operator.depotCounterRequiredFor.join('; ')}).`);
  nextSteps.push(`Step 3 — Escalate unresolved denials/refund delays with your ticket & docket via ${operator.grievancePortalUrl}, then NCH 1915 / CPGRAMS / e-Daakhil.`);

  return {
    ok: true,
    indicativeOnly: true,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    handoffNotice: OFFICIAL_HANDOFF_NOTICE,
    operator,
    daysUntilExpiry,
    computedRenewalWindow,
    reason,
    sanitizedObservation,
    accusatoryTermsDetected,
    findings,
    cautions,
    governanceAlerts,
    nextSteps,
    matchedAuthorities,
    matchedSources,
  };
}

export function validateSourceRecordPayload(payload = {}) {
  const fieldErrors = {};
  const errors = [];
  const addErr = (f, m) => {
    if (!fieldErrors[f]) fieldErrors[f] = m;
    errors.push(m);
  };

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, errors: ['Source payload must be an object.'], fieldErrors: { _root: 'Invalid' } };
  }

  const sourceName = sanitizePlainText(payload.sourceName || '', { max: 220, multiline: false });
  const authority = sanitizePlainText(payload.authority || '', { max: 160, multiline: false });
  const jurisdiction = sanitizePlainText(payload.jurisdiction || '', { max: 80, multiline: false });
  const url = safeHttpUrl(payload.url || '');

  if (sourceName.length < 5) addErr('sourceName', 'Source name must be at least 5 characters.');
  if (authority.length < 3) addErr('authority', 'Authority name is required.');
  if (!jurisdiction) addErr('jurisdiction', 'Jurisdiction is required.');
  if (!url || !url.startsWith('https://')) addErr('url', 'Source URL must be a valid https:// official URL.');
  if (!VALID_AUTHORITY_LEVELS.has(payload.authorityLevel)) {
    addErr('authorityLevel', 'Authority level must be central, state, district, municipal, or institutional.');
  }
  if (!isValidIsoDate(payload.issueDate)) {
    addErr('issueDate', 'Issue date must be a valid YYYY-MM-DD calendar date.');
  }
  const checkedMs = parseIsoTimestamp(payload.lastCheckedAt);
  if (checkedMs === null) {
    addErr('lastCheckedAt', 'Last-checked timestamp must be a valid ISO date/timestamp.');
  } else if (isValidIsoDate(payload.issueDate)) {
    const issueDay = payload.issueDate;
    const checkedDay = new Date(checkedMs).toISOString().slice(0, 10);
    if (issueDay > checkedDay) {
      addErr('issueDate', 'Issue date cannot be later than last-checked timestamp.');
    }
  }
  const interval = Number(payload.reviewIntervalDays);
  if (!Number.isInteger(interval) || interval < 14 || interval > 365) {
    addErr('reviewIntervalDays', 'Review interval must be an integer between 14 and 365 days.');
  }
  if (payload.bindingNature && !VALID_BINDING_NATURES.has(payload.bindingNature)) {
    addErr('bindingNature', 'Binding nature must be binding_requirement, explanatory_note, or unverified_submission.');
  }
  if (payload.reviewStatus && !VALID_REVIEW_STATES.has(payload.reviewStatus)) {
    addErr('reviewStatus', 'Invalid review status.');
  }
  if (hasForbiddenBusPassPII(payload)) {
    addErr('sourceName', 'Source records must not contain personal data.');
  }

  return { ok: errors.length === 0, errors, fieldErrors };
}

export function evaluateSourceGovernance(source = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const checkedDay = toDayString(source.lastCheckedAt || referenceDate);
  const ageDays = Math.max(0, diffDays(toDayString(referenceDate), checkedDay));
  const interval = Number(source.reviewIntervalDays) > 0 ? Number(source.reviewIntervalDays) : 90;
  const isStale = ageDays > interval;
  const missingFields = Array.isArray(source.missingFields) ? source.missingFields.filter(Boolean) : [];
  const conflictsWith = Array.isArray(source.conflictsWith) ? source.conflictsWith.filter(Boolean) : [];
  const hasConflict = Boolean(conflictsWith.length > 0 || (source.conflictNote && String(source.conflictNote).trim()));
  const hasMissingFields = missingFields.length > 0;
  const isAwaitingVerification = source.reviewStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
  const isRetired = source.reviewStatus === SOURCE_REVIEW_STATES.RETIRED;
  const isRejected = source.reviewStatus === SOURCE_REVIEW_STATES.REJECTED;
  const needsCorrection = source.reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION;

  const uncertaintyWarnings = [];
  if (isStale) uncertaintyWarnings.push(`Stale (${ageDays}d since check; interval ${interval}d)`);
  if (hasConflict) uncertaintyWarnings.push(`Conflict: ${source.conflictNote || conflictsWith.join(', ')}`);
  if (hasMissingFields) uncertaintyWarnings.push(`Missing fields: ${missingFields.join(', ')}`);
  if (isAwaitingVerification) uncertaintyWarnings.push('Awaiting reviewer verification');
  if (needsCorrection) uncertaintyWarnings.push('Marked needs correction');
  if (isRejected) uncertaintyWarnings.push('Rejected in moderation');
  if (isRetired) uncertaintyWarnings.push('Retired source (historical reference only)');

  return {
    ...source,
    ageDays,
    reviewIntervalDays: interval,
    isStale,
    hasConflict,
    hasMissingFields,
    missingFields,
    conflictsWith,
    isAwaitingVerification,
    isRetired,
    isRejected,
    needsCorrection,
    uncertaintyWarnings,
    requiresCautionBanner: isStale || hasConflict || hasMissingFields || isAwaitingVerification || needsCorrection,
  };
}

export function projectPublicSources(sources = OFFICIAL_SOURCES, submissions = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const evaluated = (Array.isArray(sources) ? sources : [])
    .filter((s) => s.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED)
    .map((s) => evaluateSourceGovernance(s, referenceDate));

  const unverifiedSubmissions = (Array.isArray(submissions) ? submissions : [])
    .filter((sub) => sub && sub.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED)
    .map((sub) => ({
      id: sub.id,
      sourceId: sub.sourceId || 'general',
      jurisdiction: sanitizePlainText(sub.jurisdiction || 'All India', { max: 80, multiline: false }),
      issueType: sanitizePlainText(sub.issueType || 'stale_or_conflict', { max: 40, multiline: false }),
      reportedIssue: neutralizeObservationText(sub.reportedIssue || ''),
      suggestedUrl: safeHttpUrl(sub.suggestedUrl || ''),
      bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
      reviewStatus: sub.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      submittedAt: sub.submittedAt || '',
    }));

  return { sources: evaluated, unverifiedSubmissions };
}

export function createDefaultFilters() {
  return {
    query: '',
    jurisdiction: 'all',
    authorityLevel: 'all',
    operatorCode: 'all',
    passCategory: 'all',
    disputeTopic: 'all',
    bindingNature: 'all',
    reviewStatus: 'all',
    dateFrom: '',
    dateTo: '',
    sortBy: 'relevance',
  };
}

const AUTHORITY_ORDER_MAP = Object.fromEntries(AUTHORITY_LEVELS.map((a) => [a.id, a.order]));

export function searchAndFilterNavigatorSources(
  sources = OFFICIAL_SOURCES,
  rawFilters = {},
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const filters = { ...createDefaultFilters(), ...(rawFilters || {}) };
  const query = sanitizePlainText(filters.query || '', { max: 120, multiline: false }).trim().toLowerCase();
  const terms = query ? query.split(/\s+/).filter(Boolean) : [];

  const evaluated = (Array.isArray(sources) ? sources : []).map((s) => evaluateSourceGovernance(s, referenceDate));
  const results = [];

  for (const src of evaluated) {
    if (filters.jurisdiction !== 'all' && src.jurisdiction.toLowerCase() !== filters.jurisdiction.toLowerCase()) {
      continue;
    }
    if (filters.authorityLevel !== 'all' && src.authorityLevel !== filters.authorityLevel) {
      continue;
    }
    if (filters.operatorCode !== 'all' && src.operatorCode !== 'ALL' && src.operatorCode !== filters.operatorCode) {
      continue;
    }
    if (filters.passCategory !== 'all' && src.passCategory !== 'all' && src.passCategory !== filters.passCategory) {
      continue;
    }
    if (filters.disputeTopic !== 'all' && src.disputeTopic !== filters.disputeTopic) {
      continue;
    }
    if (filters.bindingNature !== 'all' && src.bindingNature !== filters.bindingNature) {
      continue;
    }
    if (filters.reviewStatus !== 'all' && src.reviewStatus !== filters.reviewStatus) {
      continue;
    }
    if (filters.dateFrom && isValidIsoDate(filters.dateFrom) && src.issueDate < filters.dateFrom) {
      continue;
    }
    if (filters.dateTo && isValidIsoDate(filters.dateTo) && src.issueDate > filters.dateTo) {
      continue;
    }

    const matchReasons = [];
    let matchScore = 0;

    if (terms.length > 0) {
      const haystack = {
        sourceName: String(src.sourceName || '').toLowerCase(),
        authority: String(src.authority || '').toLowerCase(),
        jurisdiction: String(src.jurisdiction || '').toLowerCase(),
        operatorCode: String(src.operatorCode || '').toLowerCase(),
        excerpt: String(src.authoritativeExcerpt || '').toLowerCase(),
        plain: String(src.plainExplanation || '').toLowerCase(),
      };
      let allMatched = true;
      for (const term of terms) {
        let hitTerm = false;
        if (haystack.sourceName.includes(term)) {
          matchScore += 3;
          matchReasons.push(`title matched "${term}"`);
          hitTerm = true;
        }
        if (haystack.authority.includes(term) || haystack.operatorCode.includes(term)) {
          matchScore += 2;
          matchReasons.push(`authority/operator matched "${term}"`);
          hitTerm = true;
        }
        if (haystack.jurisdiction.includes(term)) {
          matchScore += 2;
          matchReasons.push(`place matched "${term}"`);
          hitTerm = true;
        }
        if (haystack.excerpt.includes(term) || haystack.plain.includes(term)) {
          matchScore += 1;
          matchReasons.push(`rule text matched "${term}"`);
          hitTerm = true;
        }
        if (!hitTerm) {
          allMatched = false;
          break;
        }
      }
      if (!allMatched) continue;
    } else {
      matchScore = src.reviewStatus === SOURCE_REVIEW_STATES.APPROVED ? 2 : 1;
      matchReasons.push('matched active filters');
    }

    if (src.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT) matchScore += 1;
    if (src.isStale) matchScore -= 0.5;

    results.push({
      ...src,
      matchScore,
      matchReasons: [...new Set(matchReasons)],
    });
  }

  let orderingExplanation;
  switch (filters.sortBy) {
    case 'newest_checked':
      results.sort((a, b) => String(b.lastCheckedAt).localeCompare(String(a.lastCheckedAt)));
      orderingExplanation = 'Ordered by most recent Last-Checked timestamp (newest verified first).';
      break;
    case 'newest_issued':
      results.sort((a, b) => String(b.issueDate).localeCompare(String(a.issueDate)));
      orderingExplanation = 'Ordered by official Issue Date (newest circular first).';
      break;
    case 'authority_tier':
      results.sort(
        (a, b) =>
          (AUTHORITY_ORDER_MAP[a.authorityLevel] || 99) - (AUTHORITY_ORDER_MAP[b.authorityLevel] || 99) ||
          a.sourceName.localeCompare(b.sourceName)
      );
      orderingExplanation = 'Ordered by Authority Tier (Central -> State -> District -> Municipal -> Institutional).';
      break;
    case 'stale_first':
      results.sort((a, b) => Number(b.isStale) - Number(a.isStale) || b.ageDays - a.ageDays);
      orderingExplanation = 'Ordered with stale and longest-unchecked records first for review priority.';
      break;
    default:
      results.sort(
        (a, b) =>
          b.matchScore - a.matchScore ||
          Number(a.isStale) - Number(b.isStale) ||
          String(b.lastCheckedAt).localeCompare(String(a.lastCheckedAt))
      );
      orderingExplanation = terms.length
        ? 'Ordered by transparent field match score (title > authority/place > rule text), non-stale priority, and last-checked date.'
        : 'Ordered by verified binding status, non-stale priority, and last-checked date.';
      break;
  }

  const summary = {
    total: results.length,
    staleCount: results.filter((r) => r.isStale).length,
    conflictCount: results.filter((r) => r.hasConflict).length,
    awaitingVerificationCount: results.filter((r) => r.isAwaitingVerification).length,
    missingFieldsCount: results.filter((r) => r.hasMissingFields).length,
  };

  return { results, orderingExplanation, summary, appliedFilters: filters };
}

export async function validateAndPrepareEvidenceFile({
  file,
  disclosureConfirmed = false,
  existingHashes = [],
  policy = DEFAULT_POLICY,
  encoder,
  now = () => new Date(),
} = {}) {
  if (!disclosureConfirmed) {
    return {
      ok: false,
      error: {
        code: 'disclosure_required',
        message: 'Confirm the storage, retention, and privacy disclosure before selecting evidence files.',
        fix: 'Tick the pre-upload disclosure checkbox first.',
      },
    };
  }

  if (!file || !file.bytes) {
    return {
      ok: false,
      error: {
        code: 'invalid_input',
        message: 'Select an image (JPEG/PNG/WebP) or PDF file.',
        fix: 'Choose a valid evidence document from your device.',
      },
    };
  }

  const prepared = await prepareAttachment(file, policy, { encoder, now });
  if (!prepared.ok) {
    return { ok: false, error: prepared.error };
  }

  const att = prepared.attachment;
  if (Array.isArray(existingHashes) && existingHashes.includes(att.sha256)) {
    return {
      ok: false,
      error: {
        code: 'duplicate',
        message: 'This file is already attached in your local evidence index.',
        fix: 'Nothing to do — identical SHA-256 content is already listed.',
      },
    };
  }

  return {
    ok: true,
    summary: {
      id: att.id,
      displayName: att.displayName,
      mime: att.mime,
      originalBytes: att.originalBytes,
      finalBytes: att.finalBytes,
      sha256: att.sha256,
      removed: att.metadata?.removed || [],
      warnings: att.warnings || [],
      reviewRequired: Boolean(att.reviewRequired),
      preparedAt: att.preparedAt,
    },
  };
}

export function buildStructuredDisputeSummary({
  intake = {},
  analysis = null,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const today = toDayString(referenceDate);
  const operator = BUS_OPERATORS.find((o) => o.id === intake.operatorId) || BUS_OPERATORS[BUS_OPERATORS.length - 1];
  const category = PASS_CATEGORIES.find((c) => c.id === intake.passCategory);
  const renewal = RENEWAL_STATUSES.find((r) => r.id === intake.renewalStatus);
  const reason = REJECTION_OR_DISPUTE_REASONS.find((r) => r.id === intake.rejectionReasonCode);

  const safeNotes = neutralizeObservationText(intake.observationNotes || '');
  const safeCity = sanitizePlainText(intake.cityOrDepot || '', { max: 140, multiline: false });
  const safeMaskedRef = sanitizePlainText(minimizeForExternal(intake.maskedPassRef || ''), { max: 40, multiline: false });

  const citedSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES)
    .map((s) => evaluateSourceGovernance(s, today))
    .slice(0, 6);

  const lines = [
    '# Government Bus Pass / Concession Dispute Summary (Editable Draft)',
    `Generated Reference Date: ${today}`,
    `Notice: ${OFFICIAL_HANDOFF_NOTICE}`,
    '',
    '## 1. Case Context (Privacy-Minimized)',
    `- Pass Category: ${category?.label || intake.passCategory || 'Not specified'}`,
    `- Transport Operator: ${operator.name} (${operator.code})`,
    `- Jurisdiction / Depot: ${sanitizePlainText(intake.jurisdiction || operator.jurisdiction, { max: 80, multiline: false })}${safeCity ? ` — ${safeCity}` : ''}`,
    `- Renewal / Pass Status: ${renewal?.label || intake.renewalStatus || 'Not specified'}`,
    `- Rejection / Dispute Category: ${reason?.label || 'Preventive check'}`,
    `- Masked Pass / Application Ref: ${safeMaskedRef || 'Not entered'}`,
    `- Key Dates: Application=${intake.applicationDate || 'N/A'} | Expiry=${intake.passExpiryDate || 'N/A'} | Dispute=${intake.disputeDate || 'N/A'}`,
    '',
    '## 2. Neutral Factual Description',
    safeNotes || 'No factual notes recorded.',
    '',
  ];

  if (analysis?.findings?.length) {
    lines.push('## 3. Rule & Renewal Findings (Indicative Only)');
    for (const f of analysis.findings) lines.push(`- ${f}`);
    if (analysis.cautions?.length) {
      lines.push('', '### Important Cautions');
      for (const c of analysis.cautions) lines.push(`- ${c}`);
    }
    lines.push('');
  }

  lines.push('## 4. Preparation Checklist Progress');
  for (const item of PREP_CHECKLIST_ITEMS) {
    const mark = Array.isArray(checkedIds) && checkedIds.includes(item.id) ? 'x' : ' ';
    lines.push(`- [${mark}] Step ${item.step}: ${item.title}`);
  }
  lines.push('');

  lines.push('## 5. Sanitized Evidence Attachments Index (Local Only — No Raw Binaries Uploaded)');
  if (Array.isArray(attachmentSummaries) && attachmentSummaries.length > 0) {
    for (const a of attachmentSummaries) {
      lines.push(
        `- ${a.displayName} (${a.mime}, ${a.finalBytes} bytes, SHA-256: ${a.sha256}, Stripped: ${(a.removed || []).join(', ') || 'none'})`
      );
    }
  } else {
    lines.push('- No sanitized local files indexed.');
  }
  lines.push('');

  lines.push('## 6. Official Next-Step Portals & Source Citations');
  lines.push(`- Official Pass Portal: ${safeHttpUrl(operator.passPortalUrl)}`);
  lines.push(`- Official State / Operator Grievance Portal: ${safeHttpUrl(operator.grievancePortalUrl)}`);
  for (const src of citedSources) {
    const flags = src.uncertaintyWarnings.length ? ` [WARNING: ${src.uncertaintyWarnings.join('; ')}]` : '';
    lines.push(
      `- ${src.sourceName} | ${src.authority} | ${safeHttpUrl(src.url)} | Issue: ${src.issueDate} | Last Checked: ${String(src.lastCheckedAt).slice(0, 10)}${flags}`
    );
  }
  lines.push('', `_${NO_GUARANTEE_DISCLAIMER}_`);

  return lines.join('\n');
}

export function prepareSummarySharePayload({
  summaryText = '',
  userReviewed = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  if (!userReviewed) {
    return {
      ok: false,
      code: 'review_required',
      error: 'Review and edit the generated summary text, then tick the confirmation checkbox before copying or sharing.',
    };
  }
  const clean = sanitizePlainText(summaryText, { max: 12000, multiline: true });
  if (clean.length < 20) {
    return {
      ok: false,
      code: 'summary_empty',
      error: 'Summary text is too short. Generate or write your summary before copying.',
    };
  }
  if (hasForbiddenBusPassPII(clean)) {
    return {
      ok: false,
      code: 'pii_detected',
      error: 'Personal identifiers (Aadhaar, PAN, phone, email, bank/IFSC, OTP) detected in summary text. Remove them before sharing.',
    };
  }
  return {
    ok: true,
    reviewedAt: toDayString(referenceDate),
    text: clean,
  };
}

export function exportChecklistMarkdown({
  intake = {},
  analysis = null,
  checkedIds = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  return buildStructuredDisputeSummary({
    intake,
    analysis,
    checkedIds,
    attachmentSummaries: [],
    sources,
    referenceDate,
  });
}

export function exportEvidenceIndexJson({
  intake = {},
  analysis = null,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const today = toDayString(referenceDate);
  const sanitizedSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES).map((s) => {
    const gov = evaluateSourceGovernance(s, today);
    return {
      id: gov.id,
      sourceName: gov.sourceName,
      authority: gov.authority,
      authorityLevel: gov.authorityLevel,
      jurisdiction: gov.jurisdiction,
      url: safeHttpUrl(gov.url),
      issueDate: gov.issueDate,
      lastCheckedAt: gov.lastCheckedAt,
      reviewStatus: gov.reviewStatus,
      bindingNature: gov.bindingNature,
      isStale: gov.isStale,
      hasConflict: gov.hasConflict,
      hasMissingFields: gov.hasMissingFields,
    };
  });

  const payload = {
    schemaVersion: SCHEMA_VERSION,
    sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
    exportedAt: `${today}T00:00:00.000Z`,
    handoffNotice: OFFICIAL_HANDOFF_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    railwayBoundaryNotice: RAILWAY_SEPARATION_NOTICE,
    caseMetadata: {
      passCategory: intake.passCategory || 'student',
      operatorId: intake.operatorId || 'all_india_srtc',
      jurisdiction: sanitizePlainText(intake.jurisdiction || 'All India', { max: 80, multiline: false }),
      cityOrDepot: neutralizeObservationText(intake.cityOrDepot || ''),
      journeyStage: intake.journeyStage || 'eligibility_check',
      renewalStatus: intake.renewalStatus || 'not_applied',
      rejectionReasonCode: intake.rejectionReasonCode || 'none_preventive',
      maskedPassRef: sanitizePlainText(minimizeForExternal(intake.maskedPassRef || ''), { max: 40, multiline: false }),
      applicationDate: isValidIsoDate(intake.applicationDate) ? intake.applicationDate : '',
      passExpiryDate: isValidIsoDate(intake.passExpiryDate) ? intake.passExpiryDate : '',
      disputeDate: isValidIsoDate(intake.disputeDate) ? intake.disputeDate : '',
    },
    analysisFindings: Array.isArray(analysis?.findings) ? analysis.findings : [],
    checklistCompletedIds: Array.isArray(checkedIds) ? [...new Set(checkedIds)] : [],
    evidenceAttachmentsIndex: (Array.isArray(attachmentSummaries) ? attachmentSummaries : []).map((a) => ({
      id: a.id,
      displayName: a.displayName,
      mime: a.mime,
      finalBytes: a.finalBytes,
      sha256: a.sha256,
      metadataStripped: Array.isArray(a.removed) ? a.removed : [],
      preparedAt: a.preparedAt,
    })),
    officialCitations: sanitizedSources,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * In-process governance engine for source moderation, duplicate prevention,
 * appeals, and hash-chained RBAC audit log.
 */
export function createSourceGovernanceEngine({
  initialSources = OFFICIAL_SOURCES,
  initialSubmissions = [],
  initialAuditLog = [],
  now = () => new Date().toISOString(),
} = {}) {
  const sources = (Array.isArray(initialSources) ? initialSources : []).map((s) => ({ ...s }));
  const submissions = (Array.isArray(initialSubmissions) ? initialSubmissions : []).map((s) => ({ ...s }));
  const auditLog = (Array.isArray(initialAuditLog) ? initialAuditLog : []).map((a) => ({ ...a }));

  function appendAudit({ actorId, action, targetId, previousStatus, nextStatus, reason }) {
    const prevHash = auditLog.length > 0 ? auditLog[auditLog.length - 1].entryHash : 'GENESIS';
    const timestamp = now();
    const core = {
      id: `aud-${auditLog.length + 1}-${computeRecordFingerprint({ targetId, action, timestamp }).slice(0, 8)}`,
      timestamp,
      actorId: sanitizePlainText(actorId || 'system', { max: 80, multiline: false }),
      action,
      targetId,
      previousStatus,
      nextStatus,
      reason: neutralizeObservationText(reason || ''),
      prevHash,
    };
    const entryHash = computeRecordFingerprint(core);
    const entry = { ...core, entryHash };
    auditLog.push(entry);
    return entry;
  }

  function submitFlag(payload = {}) {
    const sourceId = sanitizePlainText(payload.sourceId || '', { max: 80, multiline: false });
    const jurisdiction = sanitizePlainText(payload.jurisdiction || 'All India', { max: 80, multiline: false });
    const issueType = sanitizePlainText(payload.issueType || 'stale_or_conflict', { max: 40, multiline: false });
    const reportedIssue = sanitizePlainText(payload.reportedIssue || '', { max: 500, multiline: true });
    const suggestedUrlRaw = typeof payload.suggestedUrl === 'string' ? payload.suggestedUrl.trim() : '';

    if (reportedIssue.length < 10) {
      return {
        ok: false,
        code: 'invalid_input',
        error: 'Describe the stale link, conflict, or missing bus pass detail in at least 10 characters.',
      };
    }
    if (hasForbiddenBusPassPII({ reportedIssue, suggestedUrlRaw })) {
      return {
        ok: false,
        code: 'pii_rejected',
        error: 'Remove personal identifiers (phone, email, Aadhaar, PAN, bank account) before submitting.',
      };
    }
    if (suggestedUrlRaw && (!safeHttpUrl(suggestedUrlRaw) || !suggestedUrlRaw.startsWith('https://'))) {
      return { ok: false, code: 'invalid_url', error: 'Suggested URL must be a valid https:// official address.' };
    }

    const fingerprint = computeRecordFingerprint({
      sourceId: sourceId.toLowerCase(),
      jurisdiction: jurisdiction.toLowerCase(),
      issueType: issueType.toLowerCase(),
      issue: reportedIssue.toLowerCase().replace(/\s+/g, ' '),
    });

    const duplicate = submissions.find((s) => s.fingerprint === fingerprint);
    if (duplicate) {
      return {
        ok: false,
        code: 'duplicate_submission',
        error: 'A matching source correction or staleness flag is already recorded.',
        existingId: duplicate.id,
      };
    }

    const record = {
      id: `sub-${fingerprint.slice(0, 12)}`,
      fingerprint,
      sourceId: sourceId || 'general',
      jurisdiction,
      issueType,
      reportedIssue: neutralizeObservationText(reportedIssue),
      suggestedUrl: suggestedUrlRaw ? safeHttpUrl(suggestedUrlRaw) : '',
      bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
      reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      submittedAt: now(),
      moderationReason: '',
    };
    submissions.unshift(record);
    appendAudit({
      actorId: 'public_reporter',
      action: 'submission_created',
      targetId: record.id,
      previousStatus: 'none',
      nextStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: `Flagged ${record.issueType} on ${record.sourceId}`,
    });

    return { ok: true, submission: { ...record } };
  }

  function ingestSource(payload, actor) {
    requirePermission('busPassNavigator.review', actor);
    const check = validateSourceRecordPayload(payload);
    if (!check.ok) {
      return { ok: false, code: 'invalid_input', errors: check.errors, fieldErrors: check.fieldErrors };
    }
    const id = payload.id
      ? sanitizePlainText(payload.id, { max: 80, multiline: false })
      : computeStableId('src', {
          sourceName: payload.sourceName.toLowerCase(),
          url: payload.url.toLowerCase(),
          jurisdiction: payload.jurisdiction.toLowerCase(),
        });

    const duplicate = sources.find(
      (s) =>
        s.id === id ||
        (s.sourceName.toLowerCase() === payload.sourceName.trim().toLowerCase() &&
          s.url.toLowerCase() === payload.url.trim().toLowerCase())
    );
    if (duplicate) {
      return { ok: false, code: 'duplicate_ingestion', error: `Source "${duplicate.id}" already exists.` };
    }

    const record = {
      ...payload,
      id,
      schemaVersion: SOURCE_SCHEMA_VERSION,
      sourceName: sanitizePlainText(payload.sourceName, { max: 220, multiline: false }),
      authority: sanitizePlainText(payload.authority, { max: 160, multiline: false }),
      jurisdiction: sanitizePlainText(payload.jurisdiction, { max: 80, multiline: false }),
      operatorCode: sanitizePlainText(payload.operatorCode || 'ALL', { max: 40, multiline: false }),
      passCategory: payload.passCategory || 'all',
      disputeTopic: payload.disputeTopic || 'eligibility_and_status',
      url: safeHttpUrl(payload.url),
      bindingNature: payload.bindingNature || BINDING_NATURE.EXPLANATORY_NOTE,
      reviewStatus: payload.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      authoritativeExcerpt: sanitizePlainText(payload.authoritativeExcerpt || '', { max: 800, multiline: true }),
      plainExplanation: sanitizePlainText(payload.plainExplanation || '', { max: 500, multiline: true }),
      conflictsWith: Array.isArray(payload.conflictsWith) ? payload.conflictsWith : [],
      missingFields: Array.isArray(payload.missingFields) ? payload.missingFields : [],
      conflictNote: sanitizePlainText(payload.conflictNote || '', { max: 300, multiline: false }),
    };
    sources.push(record);
    appendAudit({
      actorId: actor?.id || 'admin',
      action: 'source_ingested',
      targetId: record.id,
      previousStatus: 'none',
      nextStatus: record.reviewStatus,
      reason: 'Ingested new bus pass source into governance registry',
    });
    return { ok: true, source: { ...record } };
  }

  function getReviewQueue(actor) {
    requirePermission('busPassNavigator.review', actor);
    return {
      sources: sources.map((s) => ({ ...s })),
      submissions: submissions.map((s) => ({ ...s })),
    };
  }

  function reviewItem({ id, decision, reason, actor } = {}) {
    requirePermission('busPassNavigator.review', actor);
    if (!MODERATION_DECISIONS.has(decision)) {
      return { ok: false, code: 'invalid_decision', error: 'Decision must be approved, needs_correction, rejected, or retired.' };
    }
    const cleanReason = sanitizePlainText(reason || '', { max: 400, multiline: false });
    if (cleanReason.length < 5) {
      return { ok: false, code: 'reason_required', error: 'Provide a neutral moderation reason (at least 5 characters).' };
    }
    if (hasForbiddenBusPassPII(cleanReason)) {
      return { ok: false, code: 'pii_rejected', error: 'Remove personal identifiers from moderation reason.' };
    }

    const srcTarget = sources.find((s) => s.id === id);
    const subTarget = submissions.find((s) => s.id === id);
    const target = srcTarget || subTarget;
    if (!target) {
      return { ok: false, code: 'not_found', error: 'Record not found in source or submission queue.' };
    }
    if (target.reviewStatus === SOURCE_REVIEW_STATES.RETIRED && decision !== SOURCE_REVIEW_STATES.RETIRED) {
      return {
        ok: false,
        code: 'retired_record',
        error: 'Retired sources cannot be reinstated directly; ingest a fresh dated source version instead.',
      };
    }

    const previousStatus = target.reviewStatus;
    target.reviewStatus = decision;
    target.moderationReason = neutralizeObservationText(cleanReason);
    if (srcTarget && decision === SOURCE_REVIEW_STATES.APPROVED) {
      target.lastCheckedAt = now();
      if (target.bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION) {
        target.bindingNature = BINDING_NATURE.EXPLANATORY_NOTE;
      }
    }

    const auditEntry = appendAudit({
      actorId: actor?.id || 'admin',
      action: `moderation_${decision}`,
      targetId: target.id,
      previousStatus,
      nextStatus: decision,
      reason: target.moderationReason,
    });

    return { ok: true, item: { ...target }, auditEntry };
  }

  function appealItem({ id, rationale, actorId = 'citizen' } = {}) {
    const cleanRationale = sanitizePlainText(rationale || '', { max: 400, multiline: false });
    if (cleanRationale.length < 8) {
      return { ok: false, code: 'invalid_input', error: 'Appeal rationale must be at least 8 characters.' };
    }
    if (hasForbiddenBusPassPII(cleanRationale)) {
      return { ok: false, code: 'pii_rejected', error: 'Remove personal identifiers from appeal rationale.' };
    }

    const target = sources.find((s) => s.id === id) || submissions.find((s) => s.id === id);
    if (!target) {
      return { ok: false, code: 'not_found', error: 'Target record not found.' };
    }
    if (
      target.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED &&
      target.reviewStatus !== SOURCE_REVIEW_STATES.NEEDS_CORRECTION
    ) {
      return {
        ok: false,
        code: 'invalid_transition',
        error: 'Only rejected or needs_correction records can be appealed.',
      };
    }

    const previousStatus = target.reviewStatus;
    target.reviewStatus = SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
    target.appealRationale = neutralizeObservationText(cleanRationale);

    const auditEntry = appendAudit({
      actorId: sanitizePlainText(actorId, { max: 80, multiline: false }),
      action: 'appeal_submitted',
      targetId: target.id,
      previousStatus,
      nextStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: target.appealRationale,
    });

    return { ok: true, item: { ...target }, auditEntry };
  }

  function getAuditLog(actor) {
    requirePermission('busPassNavigator.audit', actor);
    return auditLog.map((e) => ({ ...e }));
  }

  return {
    getSources: () => sources.map((s) => ({ ...s })),
    getSubmissions: () => submissions.map((s) => ({ ...s })),
    submitFlag,
    ingestSource,
    getReviewQueue,
    reviewItem,
    appealItem,
    getAuditLog,
  };
}

/**
 * Upgrades legacy/v0 state into SCHEMA_VERSION with rollback snapshot preservation.
 */
export function migrateBusPassNavigatorState(raw) {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: false,
    intake: {
      passCategory: 'student',
      operatorId: 'karnataka_bmtc',
      jurisdiction: 'Karnataka',
      cityOrDepot: '',
      journeyStage: 'eligibility_check',
      renewalStatus: 'not_applied',
      rejectionReasonCode: 'none_preventive',
      maskedPassRef: '',
      applicationDate: '',
      passExpiryDate: '',
      disputeDate: '',
      ageYears: '',
      disabilityPercent: '',
      observationNotes: '',
    },
    checkedChecklistIds: [],
    attachmentSummaries: [],
    savedDrafts: [],
    summaryDraftText: '',
    userReviewedSummary: false,
    previousVersionSnapshot: null,
  };

  if (!raw || typeof raw !== 'object') return base;

  const isLegacy = raw.schemaVersion !== SCHEMA_VERSION;
  const legacyIntake = raw.intake && typeof raw.intake === 'object' ? raw.intake : raw;
  const rawChecked = Array.isArray(raw.checkedChecklistIds)
    ? raw.checkedChecklistIds
    : Array.isArray(raw.checkedIds)
      ? raw.checkedIds
      : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: Boolean(raw.consentGranted),
    intake: {
      ...base.intake,
      passCategory: VALID_CATEGORY_IDS.has(legacyIntake.passCategory)
        ? legacyIntake.passCategory
        : base.intake.passCategory,
      operatorId: VALID_OPERATOR_IDS.has(legacyIntake.operatorId)
        ? legacyIntake.operatorId
        : base.intake.operatorId,
      jurisdiction:
        typeof legacyIntake.jurisdiction === 'string' && legacyIntake.jurisdiction
          ? sanitizePlainText(legacyIntake.jurisdiction, { max: 80, multiline: false })
          : base.intake.jurisdiction,
      cityOrDepot: sanitizePlainText(legacyIntake.cityOrDepot || legacyIntake.depot || '', {
        max: 140,
        multiline: false,
      }),
      journeyStage: VALID_STAGE_IDS.has(legacyIntake.journeyStage)
        ? legacyIntake.journeyStage
        : base.intake.journeyStage,
      renewalStatus: VALID_RENEWAL_IDS.has(legacyIntake.renewalStatus)
        ? legacyIntake.renewalStatus
        : base.intake.renewalStatus,
      rejectionReasonCode: VALID_REASON_IDS.has(legacyIntake.rejectionReasonCode)
        ? legacyIntake.rejectionReasonCode
        : base.intake.rejectionReasonCode,
      maskedPassRef: sanitizePlainText(legacyIntake.maskedPassRef || '', { max: 40, multiline: false }),
      applicationDate: isValidIsoDate(legacyIntake.applicationDate) ? legacyIntake.applicationDate : '',
      passExpiryDate: isValidIsoDate(legacyIntake.passExpiryDate) ? legacyIntake.passExpiryDate : '',
      disputeDate: isValidIsoDate(legacyIntake.disputeDate) ? legacyIntake.disputeDate : '',
      ageYears: legacyIntake.ageYears ?? '',
      disabilityPercent: legacyIntake.disabilityPercent ?? '',
      observationNotes: sanitizePlainText(legacyIntake.observationNotes || '', { max: 900, multiline: true }),
    },
    checkedChecklistIds: [...new Set(rawChecked.filter((x) => typeof x === 'string'))],
    attachmentSummaries: Array.isArray(raw.attachmentSummaries)
      ? raw.attachmentSummaries.map((a) => ({
          id: a.id,
          displayName: a.displayName,
          mime: a.mime || a.mimeType,
          finalBytes: Number(a.finalBytes) || 0,
          sha256: a.sha256,
          removed: Array.isArray(a.removed) ? a.removed : [],
          preparedAt: a.preparedAt || '',
        }))
      : [],
    savedDrafts: Array.isArray(raw.savedDrafts) ? raw.savedDrafts.slice(0, 25) : [],
    summaryDraftText: sanitizePlainText(raw.summaryDraftText || '', { max: 12000, multiline: true }),
    userReviewedSummary: Boolean(raw.userReviewedSummary),
    previousVersionSnapshot: isLegacy
      ? {
          schemaVersion: raw.schemaVersion || 'v0',
          migratedAt: DEFAULT_REFERENCE_DATE,
          payload: {
            passCategory: legacyIntake.passCategory || '',
            operatorId: legacyIntake.operatorId || '',
            jurisdiction: legacyIntake.jurisdiction || '',
            observationNotes: legacyIntake.observationNotes || '',
            checkedIds: rawChecked,
          },
        }
      : raw.previousVersionSnapshot || null,
  };
}

export function rollbackBusPassNavigatorState(state) {
  if (!state || typeof state !== 'object' || !state.previousVersionSnapshot) {
    return { ok: false, reason: 'no_snapshot_available', state: migrateBusPassNavigatorState(state) };
  }
  const snap = state.previousVersionSnapshot;
  return {
    ok: true,
    restoredSchemaVersion: snap.schemaVersion || 'v0',
    payload: { ...snap.payload },
  };
}

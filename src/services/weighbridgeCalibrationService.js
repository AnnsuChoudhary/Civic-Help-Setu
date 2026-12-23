/**
 * @file weighbridgeCalibrationService.js
 * @description Core domain service for the Public Weighbridge Calibration and Market
 * Measurement Complaint Guide (#4349).
 *
 * Responsibilities:
 * - Strict PII minimization & non-inference / neutral wording checks.
 * - Weighment slip validation & transparent gross/tare/net & certificate-date math.
 * - Multi-tier (Central, State, District, Municipal, Institutional) source governance,
 *   staleness, conflict, missing-field, and awaiting-verification detection.
 * - Multi-filter search, sorting, one-step reset, and transparent match/order reasoning.
 * - Source review queue (approved, needs_correction, rejected, retired, awaiting_verification),
 *   appeals, duplicate-ingestion prevention, and hash-chained audit trail with RBAC enforcement.
 * - Pre-upload disclosure gate + local attachment validation/metadata stripping via
 *   attachmentSafeUploadService (#2845).
 * - Registration-free Markdown checklist & JSON evidence index exports preserving official
 *   citations & verification dates, plus mandatory user-review gate for structured summaries.
 * - Versioned state migration and safe rollback.
 */

import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SETTING_TYPES,
  SLIP_PRESERVATION_CHECKLIST,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
  VERIFICATION_MARK_STATUSES,
} from '../data/weighbridgeCalibrationData.js';
import { requirePermission } from './accessControl.js';
import { DEFAULT_POLICY, prepareAttachment } from './attachmentSafeUploadService.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SETTING_TYPES,
  SLIP_PRESERVATION_CHECKLIST,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
  VERIFICATION_MARK_STATUSES,
};

const VALID_SETTING_IDS = new Set(SETTING_TYPES.map((s) => s.id));
const VALID_MARK_IDS = new Set(VERIFICATION_MARK_STATUSES.map((m) => m.id));
const VALID_AUTHORITY_LEVELS = new Set(AUTHORITY_LEVELS.map((a) => a.id));
const VALID_BINDING_NATURES = new Set(Object.values(BINDING_NATURE));
const VALID_REVIEW_STATES = new Set(Object.values(SOURCE_REVIEW_STATES));

const MODERATION_DECISIONS = new Set([
  SOURCE_REVIEW_STATES.APPROVED,
  SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
  SOURCE_REVIEW_STATES.REJECTED,
  SOURCE_REVIEW_STATES.RETIRED,
]);

const EXTRA_PII_PATTERNS = Object.freeze([
  { id: 'email', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { id: 'phone', label: 'phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { id: 'aadhaar', label: '12-digit Aadhaar number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { id: 'ifsc', label: 'IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  { id: 'bank_account', label: 'bank/account number', regex: /\b(?![6-9]\d{9}\b)\d{9,18}\b/ },
  { id: 'otp', label: 'OTP/PIN reference', regex: /\b(?:otp|pin\s*code|passcode|password)\s*[:=]?\s*\S+/i },
  { id: 'jwt', label: 'access token', regex: /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+/ },
  { id: 'self_name', label: 'personal name declaration', regex: /\b(?:my name is|i am|s\/o|d\/o|w\/o)\s+[A-Z][a-z]{1,25}\b/i },
]);

const ACCUSATORY_TERMS = Object.freeze([
  { term: 'fraud', regex: /\bfraud(?:ulent|ster)?\b/i, replacement: 'measurement discrepancy concern' },
  { term: 'cheat', regex: /\bcheat(?:ing|ed|s|er)?\b/i, replacement: 'possible weight difference' },
  { term: 'scam', regex: /\bscam(?:mer|ming|s)?\b/i, replacement: 'unverified weighing concern' },
  { term: 'rigged', regex: /\brigged\b/i, replacement: 'reading discrepancy requiring verification' },
  { term: 'tampered', regex: /\btamper(?:ed|ing)?\b/i, replacement: 'seal/verification inspection requested' },
  { term: 'corrupt', regex: /\bcorrupt(?:ion)?\b/i, replacement: 'procedural compliance question' },
  { term: 'theft / stole', regex: /\b(?:thief|thieves|stealing|stole|stolen)\b/i, replacement: 'observed weight shortfall' },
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

export function detectWeighbridgePII(value) {
  const strings = flattenStrings(value);
  const hits = new Set();
  for (const str of strings) {
    if (!str) continue;
    for (const pattern of EXTRA_PII_PATTERNS) {
      if (pattern.regex.test(str)) {
        hits.add(pattern.label);
      }
    }
  }
  return [...hits];
}

export function hasForbiddenWeighbridgePII(value) {
  return detectWeighbridgePII(value).length > 0;
}

export function detectAccusatoryTerms(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return ACCUSATORY_TERMS.filter((item) => item.regex.test(text)).map((item) => item.term);
}

export function neutralizeObservationText(text) {
  if (typeof text !== 'string') return '';
  let clean = sanitizePlainText(minimizeForExternal(text), { max: 1200, multiline: true });
  for (const item of ACCUSATORY_TERMS) {
    clean = clean.replace(new RegExp(item.regex.source, 'gi'), item.replacement);
  }
  return clean.trim();
}

function fnv1aHex(str, seed = 0x811c9dc5) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function computeRecordFingerprint(payload) {
  const serialized = JSON.stringify(payload ?? {});
  return `${fnv1aHex(serialized, 0x811c9dc5)}${fnv1aHex(`${serialized.length}|${serialized}`, 0x9e3779b1)}`;
}

export function computeStableId(prefix = 'wbc', seed = {}) {
  const safePrefix = String(prefix || 'wbc').replace(/[^a-z0-9_-]/gi, '').slice(0, 16) || 'wbc';
  return `${safePrefix}-${computeRecordFingerprint(seed)}`;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    if (!isValidIsoDate(value.trim())) return null;
    return new Date(`${value.trim()}T00:00:00.000Z`);
  }
  const dt = new Date(value);
  return Number.isNaN(dt.valueOf()) ? null : dt;
}

function toDayString(referenceDate = DEFAULT_REFERENCE_DATE) {
  if (referenceDate instanceof Date && !Number.isNaN(referenceDate.valueOf())) {
    return referenceDate.toISOString().slice(0, 10);
  }
  if (typeof referenceDate === 'string' && isValidIsoDate(referenceDate.slice(0, 10))) {
    return referenceDate.slice(0, 10);
  }
  return DEFAULT_REFERENCE_DATE;
}

function daysBetweenDates(earlierDateLike, laterDateLike) {
  const d1 = parseIsoTimestamp(earlierDateLike);
  const d2 = parseIsoTimestamp(laterDateLike);
  if (!d1 || !d2) return null;
  return Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

function parseOptionalNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Validates weighment slip intake and visual verification-mark observation fields.
 */
export function validateSlipIntake(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const fieldErrors = {};
  const errors = [];
  const todayIso = toDayString(referenceDate);

  if (!input || typeof input !== 'object') {
    return {
      ok: false,
      fieldErrors: { form: 'Slip intake details are required.' },
      errors: ['Slip intake details are required.'],
      hasPII: false,
      hasAccusatoryTerms: false,
    };
  }

  if (!VALID_SETTING_IDS.has(input.settingType)) {
    fieldErrors.settingType = 'Select a valid weighing setting.';
    errors.push(fieldErrors.settingType);
  }

  const jurisdiction = sanitizePlainText(input.jurisdiction || '', { max: 80, multiline: false });
  if (jurisdiction.length < 2) {
    fieldErrors.jurisdiction = 'Select or enter a State/UT jurisdiction.';
    errors.push(fieldErrors.jurisdiction);
  }

  const districtOrMarket = sanitizePlainText(input.districtOrMarket || '', { max: 140, multiline: false });
  if (districtOrMarket.length < 4 || districtOrMarket.length > 140) {
    fieldErrors.districtOrMarket = 'Enter a general district, market yard, or weighbridge area (4–140 chars).';
    errors.push(fieldErrors.districtOrMarket);
  }

  const maskedSlipRef = sanitizePlainText(input.maskedSlipRef || '', { max: 40, multiline: false });
  if (maskedSlipRef.length > 40) {
    fieldErrors.maskedSlipRef = 'Masked slip reference must be 40 characters or fewer.';
    errors.push(fieldErrors.maskedSlipRef);
  }

  if (!isValidIsoDate(input.weighmentDate)) {
    fieldErrors.weighmentDate = 'Enter a valid weighment date (YYYY-MM-DD).';
    errors.push(fieldErrors.weighmentDate);
  } else if (input.weighmentDate > todayIso) {
    fieldErrors.weighmentDate = 'Weighment date cannot be in the future.';
    errors.push(fieldErrors.weighmentDate);
  }

  if (!VALID_MARK_IDS.has(input.verificationMarkStatus)) {
    fieldErrors.verificationMarkStatus = 'Select what was visible for the Verification Certificate & seal.';
    errors.push(fieldErrors.verificationMarkStatus);
  }

  const certDue = typeof input.certificateNextDueDate === 'string' ? input.certificateNextDueDate.trim() : '';
  if (certDue && !isValidIsoDate(certDue)) {
    fieldErrors.certificateNextDueDate = 'Enter certificate next-due date in YYYY-MM-DD format or leave blank.';
    errors.push(fieldErrors.certificateNextDueDate);
  }

  const gross = parseOptionalNumber(input.grossWeightKg);
  const tare = parseOptionalNumber(input.tareWeightKg);
  const net = parseOptionalNumber(input.netWeightKg);
  const secondary = parseOptionalNumber(input.secondaryComparisonNetKg);

  if (gross !== null && (Number.isNaN(gross) || gross <= 0 || gross > 500000)) {
    fieldErrors.grossWeightKg = 'Gross weight must be a positive number up to 500,000 kg.';
    errors.push(fieldErrors.grossWeightKg);
  }
  if (tare !== null && (Number.isNaN(tare) || tare < 0 || tare > 500000)) {
    fieldErrors.tareWeightKg = 'Tare weight must be 0 or greater up to 500,000 kg.';
    errors.push(fieldErrors.tareWeightKg);
  }
  if (gross !== null && tare !== null && !Number.isNaN(gross) && !Number.isNaN(tare) && tare > gross) {
    fieldErrors.tareWeightKg = 'Tare weight cannot exceed gross weight.';
    errors.push(fieldErrors.tareWeightKg);
  }
  if (net !== null && (Number.isNaN(net) || net < 0 || net > 500000)) {
    fieldErrors.netWeightKg = 'Printed net weight must be 0 or greater up to 500,000 kg.';
    errors.push(fieldErrors.netWeightKg);
  }
  if (secondary !== null && (Number.isNaN(secondary) || secondary < 0 || secondary > 500000)) {
    fieldErrors.secondaryComparisonNetKg = 'Secondary reference weight must be 0 or greater up to 500,000 kg.';
    errors.push(fieldErrors.secondaryComparisonNetKg);
  }

  const notes = sanitizePlainText(input.observationNotes || '', { max: 800, multiline: true });
  if (notes.length < 10 || notes.length > 800) {
    fieldErrors.observationNotes = 'Enter factual observations (10–800 characters).';
    errors.push(fieldErrors.observationNotes);
  }

  let hasPII = false;
  for (const [field, val] of [
    ['districtOrMarket', districtOrMarket],
    ['maskedSlipRef', maskedSlipRef],
    ['certificateNumberMasked', input.certificateNumberMasked || ''],
    ['observationNotes', notes],
  ]) {
    const piiHits = detectWeighbridgePII(val);
    if (piiHits.length > 0) {
      hasPII = true;
      const msg = `Remove personal data (${piiHits.join(', ')}) to stay privacy-minimised.`;
      fieldErrors[field] = fieldErrors[field] ? `${fieldErrors[field]} ${msg}` : msg;
      errors.push(msg);
    }
  }

  const accusatory = [
    ...detectAccusatoryTerms(districtOrMarket),
    ...detectAccusatoryTerms(notes),
  ];
  const hasAccusatoryTerms = accusatory.length > 0;
  if (hasAccusatoryTerms) {
    const msg = `Use neutral wording instead of alleging intent or fraud (flagged: ${[...new Set(accusatory)].join(', ')}).`;
    fieldErrors.observationNotes = fieldErrors.observationNotes ? `${fieldErrors.observationNotes} ${msg}` : msg;
    errors.push(msg);
  }

  return {
    ok: errors.length === 0,
    fieldErrors,
    errors,
    hasPII,
    hasAccusatoryTerms,
  };
}

/**
 * Computes transparent weighment slip arithmetic and verification-mark checks
 * without inferring defect or fraud.
 */
export function analyzeWeighmentSlip(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateSlipIntake(input, referenceDate);
  if (!validation.ok) {
    return {
      ok: false,
      hasComparison: false,
      fieldErrors: validation.fieldErrors,
      errors: validation.errors,
      findings: [],
      matchedAuthorities: [],
    };
  }

  const gross = parseOptionalNumber(input.grossWeightKg);
  const tare = parseOptionalNumber(input.tareWeightKg);
  const printedNet = parseOptionalNumber(input.netWeightKg);
  const secondaryNet = parseOptionalNumber(input.secondaryComparisonNetKg);

  const expectedNetKg = gross !== null && tare !== null ? Number((gross - tare).toFixed(3)) : null;
  const arithmeticMismatchKg =
    expectedNetKg !== null && printedNet !== null ? Number(Math.abs(expectedNetKg - printedNet).toFixed(3)) : null;
  const secondaryDifferenceKg =
    (printedNet !== null ? printedNet : expectedNetKg) !== null && secondaryNet !== null
      ? Number(((printedNet !== null ? printedNet : expectedNetKg) - secondaryNet).toFixed(3))
      : null;

  const findings = [];

  if (expectedNetKg !== null) {
    findings.push({
      id: 'finding-net-formula',
      severity: arithmeticMismatchKg !== null && arithmeticMismatchKg > 0.001 ? 'caution' : 'info',
      label: 'Transparent Slip Formula (Gross − Tare = Net)',
      detail:
        arithmeticMismatchKg !== null && arithmeticMismatchKg > 0.001
          ? `Gross (${gross} kg) − Tare (${tare} kg) = ${expectedNetKg} kg, whereas printed net weight is ${printedNet} kg (arithmetic difference: ${arithmeticMismatchKg} kg).`
          : `Gross (${gross} kg) − Tare (${tare} kg) = ${expectedNetKg} kg.`,
      formula: 'expectedNetKg = grossWeightKg - tareWeightKg',
    });
  }

  if (secondaryDifferenceKg !== null) {
    findings.push({
      id: 'finding-secondary-comparison',
      severity: 'unverified_reference',
      label: 'Secondary / Re-Weighment Reference Difference (Unverified)',
      detail: `Difference between recorded net (${printedNet !== null ? printedNet : expectedNetKg} kg) and secondary reference (${secondaryNet} kg) is ${secondaryDifferenceKg > 0 ? '+' : ''}${secondaryDifferenceKg} kg. This is an unverified reference only and does not prove instrument defect or breach of Maximum Permissible Error (MPE).`,
      formula: 'secondaryDifferenceKg = recordedNetKg - secondaryComparisonNetKg',
    });
  }

  const certDue = typeof input.certificateNextDueDate === 'string' ? input.certificateNextDueDate.trim() : '';
  if (certDue && isValidIsoDate(certDue) && input.weighmentDate > certDue) {
    const overdueDays = daysBetweenDates(certDue, input.weighmentDate);
    findings.push({
      id: 'finding-certificate-past-due',
      severity: 'caution',
      label: 'Displayed Verification Certificate Date Appears Past Due',
      detail: `Weighment date (${input.weighmentDate}) is ${overdueDays} day(s) after the noted certificate due date (${certDue}). Verify whether a newer certificate is held on site via the Legal Metrology Officer.`,
      formula: 'weighmentDate > certificateNextDueDate',
    });
  }

  if (
    input.verificationMarkStatus === 'not_visible_from_public_area' ||
    input.verificationMarkStatus === 'unclear_or_damaged_mark' ||
    input.verificationMarkStatus === 'expired_or_past_due'
  ) {
    const markObj = VERIFICATION_MARK_STATUSES.find((m) => m.id === input.verificationMarkStatus);
    findings.push({
      id: 'finding-verification-mark',
      severity: 'caution',
      label: 'Verification Mark / Display Observation',
      detail: `Observed mark status: "${markObj?.label}". Request routine verification inspection through official channels without touching seals.`,
      formula: 'verificationMarkStatus check',
    });
  }

  const jurisdictionLower = String(input.jurisdiction || '').toLowerCase();
  const matchedAuthorities = RESPONSIBLE_AUTHORITIES.filter((auth) => {
    const authJur = auth.jurisdiction.toLowerCase();
    const matchesJurisdiction = authJur === 'all india' || authJur === jurisdictionLower;
    if (!matchesJurisdiction) return false;
    if (input.settingType === 'public_weighbridge' && auth.level === 'municipal') return false;
    return true;
  }).sort((a, b) => {
    const orderA = AUTHORITY_LEVELS.find((l) => l.id === a.level)?.order || 99;
    const orderB = AUTHORITY_LEVELS.find((l) => l.id === b.level)?.order || 99;
    return orderA - orderB;
  });

  return {
    ok: true,
    hasComparison: true,
    expectedNetKg,
    arithmeticMismatchKg,
    secondaryDifferenceKg,
    findings,
    matchedAuthorities,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Validates new or edited source records for schema compliance, URLs, date ordering, and authority levels.
 */
export function validateSourceRecordPayload(payload) {
  const errors = [];
  const fieldErrors = {};

  if (!payload || typeof payload !== 'object') {
    return { ok: false, fieldErrors: { form: 'Source payload must be an object.' }, errors: ['Source payload must be an object.'] };
  }

  const sourceName = sanitizePlainText(payload.sourceName || '', { max: 220, multiline: false });
  if (sourceName.length < 8) {
    fieldErrors.sourceName = 'Source name must be at least 8 characters.';
    errors.push(fieldErrors.sourceName);
  }

  const authority = sanitizePlainText(payload.authority || '', { max: 160, multiline: false });
  if (authority.length < 3) {
    fieldErrors.authority = 'Authority name is required.';
    errors.push(fieldErrors.authority);
  }

  if (!VALID_AUTHORITY_LEVELS.has(payload.authorityLevel)) {
    fieldErrors.authorityLevel = 'Authority level must be one of central, state, district, municipal, or institutional.';
    errors.push(fieldErrors.authorityLevel);
  }

  const jurisdiction = sanitizePlainText(payload.jurisdiction || '', { max: 80, multiline: false });
  if (jurisdiction.length < 2) {
    fieldErrors.jurisdiction = 'Jurisdiction is required.';
    errors.push(fieldErrors.jurisdiction);
  }

  const safeUrl = safeHttpUrl(payload.url);
  if (!safeUrl || !safeUrl.startsWith('https://')) {
    fieldErrors.url = 'Provide a valid https:// official source URL.';
    errors.push(fieldErrors.url);
  }

  if (!isValidIsoDate(payload.issueDate)) {
    fieldErrors.issueDate = 'Issue date must be a valid YYYY-MM-DD calendar date.';
    errors.push(fieldErrors.issueDate);
  }

  const checkedDt = parseIsoTimestamp(payload.lastCheckedAt);
  if (!checkedDt) {
    fieldErrors.lastCheckedAt = 'Last checked timestamp must be a valid ISO-8601 date/time.';
    errors.push(fieldErrors.lastCheckedAt);
  } else if (isValidIsoDate(payload.issueDate)) {
    const issueDt = parseIsoTimestamp(payload.issueDate);
    if (issueDt && checkedDt.getTime() < issueDt.getTime()) {
      fieldErrors.lastCheckedAt = 'Last checked timestamp cannot be earlier than the issue date.';
      errors.push(fieldErrors.lastCheckedAt);
    }
  }

  const interval = Number(payload.reviewIntervalDays);
  if (!Number.isInteger(interval) || interval < 15 || interval > 365) {
    fieldErrors.reviewIntervalDays = 'Review interval must be an integer between 15 and 365 days.';
    errors.push(fieldErrors.reviewIntervalDays);
  }

  if (payload.bindingNature && !VALID_BINDING_NATURES.has(payload.bindingNature)) {
    fieldErrors.bindingNature = 'Invalid binding nature classification.';
    errors.push(fieldErrors.bindingNature);
  }

  if (hasForbiddenWeighbridgePII(payload)) {
    fieldErrors.pii = 'Source records must never contain personal identifiers.';
    errors.push(fieldErrors.pii);
  }

  return { ok: errors.length === 0, fieldErrors, errors };
}

/**
 * Evaluates source staleness, uncertainty, conflicts, missing fields, and awaiting verification status.
 */
export function evaluateSourceGovernance(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const todayIso = toDayString(referenceDate);
  const ageDays = daysBetweenDates(source?.lastCheckedAt, todayIso);
  const interval = Number.isFinite(Number(source?.reviewIntervalDays)) ? Number(source.reviewIntervalDays) : 90;
  const isStale = ageDays === null || ageDays > interval;
  const reviewStatus = VALID_REVIEW_STATES.has(source?.reviewStatus)
    ? source.reviewStatus
    : SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
  const isAwaitingVerification = reviewStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
  const conflicts = Array.isArray(source?.conflicts) ? source.conflicts.filter(Boolean) : [];
  const missingFields = Array.isArray(source?.missingFields) ? source.missingFields.filter(Boolean) : [];
  const hasUncertainty = Boolean(source?.uncertainty && String(source.uncertainty).trim());
  const hasConflicts = conflicts.length > 0;
  const hasMissingFields = missingFields.length > 0;

  const cautionReasons = [];
  if (isStale) {
    cautionReasons.push(
      ageDays === null
        ? 'Missing or invalid last-checked timestamp.'
        : `Source check is ${ageDays} days old (exceeds ${interval}-day review interval).`
    );
  }
  if (isAwaitingVerification) {
    cautionReasons.push('Record is awaiting human reviewer verification and is not yet binding.');
  }
  if (reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION) {
    cautionReasons.push('Marked as needing correction by reviewer.');
  }
  if (hasConflicts) {
    cautionReasons.push(`Conflicting guidance noted (${conflicts.length}).`);
  }
  if (hasMissingFields) {
    cautionReasons.push(`Missing fields noted: ${missingFields.join(', ')}.`);
  }
  if (hasUncertainty) {
    cautionReasons.push(String(source.uncertainty));
  }

  return {
    ...source,
    reviewStatus,
    ageDays,
    reviewIntervalDays: interval,
    isStale,
    isAwaitingVerification,
    hasConflicts,
    hasMissingFields,
    hasUncertainty,
    cautionReasons,
    needsCautionWarning:
      isStale ||
      isAwaitingVerification ||
      reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION ||
      hasConflicts ||
      hasMissingFields ||
      hasUncertainty,
  };
}

/**
 * Projects public-safe sources and separates unverified user flags from verified requirements.
 */
export function projectPublicSources(
  sources = OFFICIAL_SOURCES,
  submissions = [],
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const evaluatedSources = (Array.isArray(sources) ? sources : [])
    .filter((src) => src && src.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED && src.reviewStatus !== SOURCE_REVIEW_STATES.RETIRED)
    .map((src) => {
      const gov = evaluateSourceGovernance(src, referenceDate);
      return {
        id: gov.id,
        schemaVersion: gov.schemaVersion || SOURCE_SCHEMA_VERSION,
        sourceName: gov.sourceName,
        authority: gov.authority,
        authorityLevel: gov.authorityLevel,
        jurisdiction: gov.jurisdiction,
        settingScope: Array.isArray(gov.settingScope) ? [...gov.settingScope] : [],
        url: safeHttpUrl(gov.url),
        issueDate: gov.issueDate,
        lastCheckedAt: gov.lastCheckedAt,
        reviewIntervalDays: gov.reviewIntervalDays,
        bindingNature: gov.bindingNature,
        reviewStatus: gov.reviewStatus,
        authoritativeExcerpt: gov.authoritativeExcerpt,
        plainLanguageSummary: gov.plainLanguageSummary,
        uncertainty: gov.uncertainty || null,
        conflicts: gov.conflicts || [],
        missingFields: gov.missingFields || [],
        ageDays: gov.ageDays,
        isStale: gov.isStale,
        isAwaitingVerification: gov.isAwaitingVerification,
        hasConflicts: gov.hasConflicts,
        hasMissingFields: gov.hasMissingFields,
        cautionReasons: gov.cautionReasons,
        needsCautionWarning: gov.needsCautionWarning,
      };
    });

  const publicUnverifiedFlags = (Array.isArray(submissions) ? submissions : [])
    .filter(
      (sub) =>
        sub &&
        sub.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED &&
        sub.reviewStatus !== SOURCE_REVIEW_STATES.RETIRED
    )
    .map((sub) => ({
      id: sub.id,
      sourceId: sub.sourceId,
      jurisdiction: sub.jurisdiction,
      issueType: sub.issueType,
      reportedIssue: neutralizeObservationText(sub.reportedIssue),
      suggestedUrl: safeHttpUrl(sub.suggestedUrl || ''),
      bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
      reviewStatus: sub.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      submittedAt: sub.submittedAt,
    }));

  return {
    sources: evaluatedSources,
    unverifiedSubmissions: publicUnverifiedFlags,
  };
}

export function createDefaultFilters() {
  return {
    query: '',
    jurisdiction: 'all',
    authorityLevel: 'all',
    settingType: 'all',
    bindingNature: 'all',
    reviewStatus: 'all',
    dateFrom: '',
    dateTo: '',
    sortBy: 'relevance',
  };
}

/**
 * Multi-filter search and transparent sorting over sources.
 */
export function searchAndFilterCalibrationGuide(
  sources = OFFICIAL_SOURCES,
  filtersInput = {},
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const filters = { ...createDefaultFilters(), ...(filtersInput || {}) };
  const evaluated = (Array.isArray(sources) ? sources : []).map((s) =>
    evaluateSourceGovernance(s, referenceDate)
  );

  const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : '';
  const queryTerms = query ? query.split(/\s+/).filter(Boolean) : [];

  const matched = [];
  for (const item of evaluated) {
    const matchReasons = [];

    if (filters.jurisdiction !== 'all') {
      const jur = String(item.jurisdiction || '').toLowerCase();
      const target = String(filters.jurisdiction).toLowerCase();
      if (jur !== target && jur !== 'all india') continue;
      matchReasons.push(jur === target ? `Exact jurisdiction (${item.jurisdiction})` : 'National (All India) applicability');
    }

    if (filters.authorityLevel !== 'all') {
      if (item.authorityLevel !== filters.authorityLevel) continue;
      matchReasons.push(`Authority level: ${item.authorityLevel}`);
    }

    if (filters.settingType !== 'all') {
      const scopes = Array.isArray(item.settingScope) ? item.settingScope : [];
      if (!scopes.includes(filters.settingType)) continue;
      matchReasons.push(`Setting match: ${filters.settingType}`);
    }

    if (filters.bindingNature !== 'all') {
      if (item.bindingNature !== filters.bindingNature) continue;
      matchReasons.push(`Classification: ${item.bindingNature}`);
    }

    if (filters.reviewStatus !== 'all') {
      if (filters.reviewStatus === 'stale_only') {
        if (!item.isStale) continue;
        matchReasons.push(`Stale (${item.ageDays}d > ${item.reviewIntervalDays}d)`);
      } else if (filters.reviewStatus === 'conflicts_only') {
        if (!item.hasConflicts) continue;
        matchReasons.push('Contains reported conflict');
      } else {
        if (item.reviewStatus !== filters.reviewStatus) continue;
        matchReasons.push(`Review state: ${item.reviewStatus}`);
      }
    }

    const checkedDay = String(item.lastCheckedAt || '').slice(0, 10);
    if (filters.dateFrom && isValidIsoDate(filters.dateFrom)) {
      if (!checkedDay || checkedDay < filters.dateFrom) continue;
      matchReasons.push(`Checked >= ${filters.dateFrom}`);
    }
    if (filters.dateTo && isValidIsoDate(filters.dateTo)) {
      if (!checkedDay || checkedDay > filters.dateTo) continue;
      matchReasons.push(`Checked <= ${filters.dateTo}`);
    }

    let termScore = 0;
    if (queryTerms.length > 0) {
      const haystack = [
        item.sourceName,
        item.authority,
        item.jurisdiction,
        item.authoritativeExcerpt,
        item.plainLanguageSummary,
        ...(item.conflicts || []),
        ...(item.missingFields || []),
      ]
        .join(' ')
        .toLowerCase();

      const allFound = queryTerms.every((t) => haystack.includes(t));
      if (!allFound) continue;

      for (const term of queryTerms) {
        if (String(item.sourceName || '').toLowerCase().includes(term)) termScore += 3;
        if (String(item.authority || '').toLowerCase().includes(term)) termScore += 2;
        if (String(item.plainLanguageSummary || '').toLowerCase().includes(term)) termScore += 1;
      }
      matchReasons.push(`Keyword match (${queryTerms.join(', ')})`);
    }

    if (matchReasons.length === 0) {
      matchReasons.push('Included in full verified & monitored registry');
    }

    const bindingBonus =
      item.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT
        ? 4
        : item.bindingNature === BINDING_NATURE.EXPLANATORY_NOTE
          ? 2
          : 0;
    const statusPenalty = item.isAwaitingVerification ? -3 : 0;
    const relevanceScore = termScore + bindingBonus + statusPenalty;

    matched.push({
      ...item,
      relevanceScore,
      matchReasons,
    });
  }

  let orderingExplanation;
  const sortBy = filters.sortBy || 'relevance';
  if (sortBy === 'newest_checked') {
    matched.sort((a, b) => String(b.lastCheckedAt || '').localeCompare(String(a.lastCheckedAt || '')));
    orderingExplanation = 'Sorted strictly by newest Last-Checked timestamp descending.';
  } else if (sortBy === 'oldest_checked') {
    matched.sort((a, b) => String(a.lastCheckedAt || '').localeCompare(String(b.lastCheckedAt || '')));
    orderingExplanation = 'Sorted strictly by oldest Last-Checked timestamp ascending so stale items surface first.';
  } else if (sortBy === 'authority_level') {
    matched.sort((a, b) => {
      const ordA = AUTHORITY_LEVELS.find((l) => l.id === a.authorityLevel)?.order || 99;
      const ordB = AUTHORITY_LEVELS.find((l) => l.id === b.authorityLevel)?.order || 99;
      return ordA - ordB || String(a.sourceName).localeCompare(String(b.sourceName));
    });
    orderingExplanation = 'Sorted by authority hierarchy (Central -> State -> District -> Municipal -> Institutional).';
  } else if (sortBy === 'staleness_risk') {
    matched.sort((a, b) => {
      const scoreA = (a.isStale ? 10 : 0) + (a.isAwaitingVerification ? 5 : 0) + (a.hasConflicts ? 3 : 0);
      const scoreB = (b.isStale ? 10 : 0) + (b.isAwaitingVerification ? 5 : 0) + (b.hasConflicts ? 3 : 0);
      return scoreB - scoreA || String(a.lastCheckedAt || '').localeCompare(String(b.lastCheckedAt || ''));
    });
    orderingExplanation = 'Sorted by governance caution priority (stale, awaiting verification, conflicts first).';
  } else {
    matched.sort((a, b) => b.relevanceScore - a.relevanceScore || String(b.lastCheckedAt || '').localeCompare(String(a.lastCheckedAt || '')));
    orderingExplanation =
      'Transparent relevance score = keyword match weight (title +3, authority +2, summary +1) + binding requirement priority (+4 binding, +2 note, -3 awaiting verification).';
  }

  const activeFilterCount = [
    filters.query.trim() !== '',
    filters.jurisdiction !== 'all',
    filters.authorityLevel !== 'all',
    filters.settingType !== 'all',
    filters.bindingNature !== 'all',
    filters.reviewStatus !== 'all',
    filters.dateFrom !== '',
    filters.dateTo !== '',
    sortBy !== 'relevance',
  ].filter(Boolean).length;

  const summary = {
    totalCount: evaluated.length,
    filteredCount: matched.length,
    staleCount: matched.filter((s) => s.isStale).length,
    awaitingVerificationCount: matched.filter((s) => s.isAwaitingVerification).length,
    conflictCount: matched.filter((s) => s.hasConflicts).length,
    missingFieldCount: matched.filter((s) => s.hasMissingFields).length,
  };

  return {
    results: matched,
    orderingExplanation,
    activeFilterCount,
    summary,
  };
}

/**
 * Validates pre-upload disclosure consent, runs byte-level magic-byte check and metadata stripping,
 * and rejects duplicates or dangerous files without retaining raw binary bytes in persistent storage.
 */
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
        message: 'Confirm that you reviewed the pre-upload storage, retention, and residual pixel risk notice before checking files.',
        fix: 'Tick the pre-upload privacy disclosure checkbox first.',
      },
    };
  }

  const prep = await prepareAttachment(file, policy, { encoder, now });
  if (!prep.ok) {
    return prep;
  }

  const att = prep.attachment;
  const normalizedHashes = new Set(Array.isArray(existingHashes) ? existingHashes : []);
  if (normalizedHashes.has(att.sha256)) {
    return {
      ok: false,
      error: {
        code: 'duplicate',
        message: 'This identical file (matching SHA-256 hash) is already in your evidence index.',
        fix: 'Keep the existing entry to avoid duplicate attachments.',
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
      removed: att.metadata.removed,
      gpsFound: att.metadata.gpsFound,
      warnings: att.warnings,
      reviewRequired: att.reviewRequired,
      preparedAt: att.preparedAt,
      residualRiskReminder: UPLOAD_PRIVACY_DISCLOSURE.residualRisk,
    },
  };
}

/**
 * Creates an editable neutral structured summary including dates, evidence references, and citations.
 */
export function buildStructuredComplaintSummary({
  intake,
  analysis,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const validation = validateSlipIntake(intake, referenceDate);
  if (!validation.ok) {
    return {
      ok: false,
      fieldErrors: validation.fieldErrors,
      errors: validation.errors,
    };
  }

  const computedAnalysis = analysis?.hasComparison ? analysis : analyzeWeighmentSlip(intake, referenceDate);
  const settingObj = SETTING_TYPES.find((s) => s.id === intake.settingType);
  const markObj = VERIFICATION_MARK_STATUSES.find((m) => m.id === intake.verificationMarkStatus);
  const cleanLocation = neutralizeObservationText(intake.districtOrMarket);
  const cleanNotes = neutralizeObservationText(intake.observationNotes);
  const cleanSlipRef = sanitizePlainText(intake.maskedSlipRef || 'Not provided', { max: 40, multiline: false });
  const cleanCertRef = sanitizePlainText(intake.certificateNumberMasked || 'Not recorded', { max: 40, multiline: false });

  const citedSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES)
    .filter((s) => s.reviewStatus === SOURCE_REVIEW_STATES.APPROVED)
    .slice(0, 6);

  const lines = [
    `SUBJECT: Request for Routine Legal Metrology Verification / Inspection (${settingObj?.label || intake.settingType})`,
    `JURISDICTION & LOCATION: ${intake.jurisdiction} — ${cleanLocation}`,
    `WEIGHMENT / OBSERVATION DATE: ${intake.weighmentDate}`,
    `MASKED SLIP REFERENCE: ${cleanSlipRef}`,
    `VERIFICATION MARK OBSERVATION: ${markObj?.label || intake.verificationMarkStatus} (Cert Ref: ${cleanCertRef}${intake.certificateNextDueDate ? `, Next Due Noted: ${intake.certificateNextDueDate}` : ''})`,
    '',
    'RECORDED WEIGHMENT PARAMETERS & ARITHMETIC:',
    `- Gross Weight: ${intake.grossWeightKg !== '' && intake.grossWeightKg !== undefined && intake.grossWeightKg !== null ? `${intake.grossWeightKg} kg` : 'Not recorded'}`,
    `- Tare Weight: ${intake.tareWeightKg !== '' && intake.tareWeightKg !== undefined && intake.tareWeightKg !== null ? `${intake.tareWeightKg} kg` : 'Not recorded'}`,
    `- Printed Net Weight: ${intake.netWeightKg !== '' && intake.netWeightKg !== undefined && intake.netWeightKg !== null ? `${intake.netWeightKg} kg` : 'Not recorded'}`,
    ...(computedAnalysis.expectedNetKg !== null ? [`- Formula Check (Gross − Tare): ${computedAnalysis.expectedNetKg} kg`] : []),
    ...(computedAnalysis.secondaryDifferenceKg !== null
      ? [`- Secondary Reference Net (UNVERIFIED): ${intake.secondaryComparisonNetKg} kg (Difference: ${computedAnalysis.secondaryDifferenceKg} kg; does not establish defect or fraud)`]
      : []),
    '',
    'NEUTRAL OBSERVATIONS (FACTUAL ONLY):',
    `- ${cleanNotes}`,
    '',
    `SAFE OBSERVATION CHECKLIST COMPLETED: ${checkedIds.length} of ${SLIP_PRESERVATION_CHECKLIST.length} steps`,
    'EVIDENCE INDEX (LOCAL METADATA-STRIPPED SUMMARIES ONLY):',
    ...(attachmentSummaries.length > 0
      ? attachmentSummaries.map(
          (a) =>
            `- ${a.displayName} (${a.mime}, ${a.finalBytes} bytes, SHA-256: ${a.sha256.slice(0, 16)}…, stripped: ${
              (a.removed || []).join(', ') || 'none needed'
            })`
        )
      : ['- No digital attachments indexed']),
    '',
    'REQUESTED ROUTINE ACTION:',
    '- Kindly verify whether valid Legal Metrology stamping, Verification Certificate display, customer-facing zero readout, and tolerance compliance (MPE) are satisfied.',
    '- No allegation of intent, tampering, or fraud is inferred by this summary.',
    '',
    'OFFICIAL CITATIONS & VERIFICATION DATES:',
    ...citedSources.map(
      (s) => `- ${s.sourceName} (${s.url}) — Issue Date: ${s.issueDate}, Last Checked: ${String(s.lastCheckedAt).slice(0, 10)}`
    ),
    '',
    `NOTICE: ${OFFICIAL_HANDOFF_NOTICE}`,
  ];

  return {
    ok: true,
    summaryText: lines.join('\n'),
    citedSources,
  };
}

/**
 * Requires explicit user review confirmation before copying or sharing generated summary text.
 */
export function prepareSummarySharePayload({ summaryText, userReviewed = false, referenceDate = DEFAULT_REFERENCE_DATE } = {}) {
  if (!userReviewed) {
    return {
      ok: false,
      code: 'review_required',
      error: 'Confirm that you have reviewed the generated dates, neutral wording, masked references, and unverified labels before copying or sharing.',
    };
  }
  const clean = neutralizeObservationText(summaryText || '');
  if (clean.length < 20) {
    return {
      ok: false,
      code: 'empty_summary',
      error: 'Generate or write a complete summary before copying or sharing.',
    };
  }
  if (hasForbiddenWeighbridgePII(clean)) {
    return {
      ok: false,
      code: 'pii_detected',
      error: 'Remove personal identifiers (phone, email, Aadhaar, PAN, bank account, or password) from the edited summary before sharing.',
    };
  }
  return {
    ok: true,
    text: `${clean}\n\nPrepared: ${toDayString(referenceDate)} | ${NO_GUARANTEE_DISCLAIMER}`,
  };
}

/**
 * Registration-free Markdown checklist export preserving source citations and verification dates.
 */
export function exportChecklistMarkdown({
  intake = {},
  checkedIds = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const activeSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES).map((s) =>
    evaluateSourceGovernance(s, referenceDate)
  );
  const safeLocation = sanitizePlainText(minimizeForExternal(intake.districtOrMarket || 'Not specified'), {
    max: 140,
    multiline: false,
  });

  const lines = [
    '# Public Weighbridge & Market Measurement Preparation Checklist',
    `- Schema Version: \`${SCHEMA_VERSION}\``,
    `- Export Date: ${toDayString(referenceDate)}`,
    `- Jurisdiction: ${sanitizePlainText(intake.jurisdiction || 'All India', { max: 80, multiline: false })}`,
    `- General Location: ${safeLocation}`,
    '',
    `> **Handoff Notice:** ${OFFICIAL_HANDOFF_NOTICE}`,
    '',
    '## Evidence & Safety Checklist',
    ...SLIP_PRESERVATION_CHECKLIST.map(
      (item) => `- [${checkedSet.has(item.id) ? 'x' : ' '}] ${item.label}`
    ),
    '',
    '## Official Sources & Verification Dates',
    ...activeSources.map(
      (s) =>
        `- **${s.sourceName}** (${s.authority} — ${s.authorityLevel}) | [${s.url}](${s.url}) | Classification: \`${s.bindingNature}\` | Status: \`${s.reviewStatus}\`${s.isStale ? ' (STALE)' : ''} | Issue Date: ${s.issueDate} | Last Checked: ${String(s.lastCheckedAt).slice(0, 10)}`
    ),
    '',
    `_${NO_GUARANTEE_DISCLAIMER}_`,
  ];

  return lines.join('\n');
}

/**
 * Registration-free JSON evidence index export (no raw file bytes, full citations & verification timestamps).
 */
export function exportEvidenceIndexJson({
  intake = {},
  analysis = null,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const sanitizedSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES).map((s) => {
    const gov = evaluateSourceGovernance(s, referenceDate);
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
    };
  });

  const payload = {
    schemaVersion: SCHEMA_VERSION,
    sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
    exportedAt: `${toDayString(referenceDate)}T00:00:00.000Z`,
    handoffNotice: OFFICIAL_HANDOFF_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    caseMetadata: {
      settingType: intake.settingType || 'public_weighbridge',
      jurisdiction: sanitizePlainText(intake.jurisdiction || 'All India', { max: 80, multiline: false }),
      districtOrMarket: neutralizeObservationText(intake.districtOrMarket || ''),
      maskedSlipRef: sanitizePlainText(minimizeForExternal(intake.maskedSlipRef || ''), { max: 40, multiline: false }),
      weighmentDate: isValidIsoDate(intake.weighmentDate) ? intake.weighmentDate : '',
      verificationMarkStatus: intake.verificationMarkStatus || 'not_visible_from_public_area',
      grossWeightKg: parseOptionalNumber(intake.grossWeightKg),
      tareWeightKg: parseOptionalNumber(intake.tareWeightKg),
      netWeightKg: parseOptionalNumber(intake.netWeightKg),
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
 * In-process governance engine for source moderation, duplicate prevention, appeals, and RBAC audit log.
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
      return { ok: false, code: 'invalid_input', error: 'Describe the stale link, conflict, or missing detail in at least 10 characters.' };
    }
    if (hasForbiddenWeighbridgePII({ reportedIssue, suggestedUrlRaw })) {
      return { ok: false, code: 'pii_rejected', error: 'Remove personal identifiers (phone, email, Aadhaar, PAN, bank account) before submitting.' };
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
    requirePermission('weighbridgeCalibration.review', actor);
    const check = validateSourceRecordPayload(payload);
    if (!check.ok) {
      return { ok: false, code: 'invalid_input', errors: check.errors, fieldErrors: check.fieldErrors };
    }
    const id = payload.id
      ? sanitizePlainText(payload.id, { max: 80, multiline: false })
      : computeStableId('src', { sourceName: payload.sourceName.toLowerCase(), url: payload.url.toLowerCase() });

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
      url: safeHttpUrl(payload.url),
      bindingNature: payload.bindingNature || BINDING_NATURE.EXPLANATORY_NOTE,
      reviewStatus: payload.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      conflicts: Array.isArray(payload.conflicts) ? payload.conflicts : [],
      missingFields: Array.isArray(payload.missingFields) ? payload.missingFields : [],
    };
    sources.push(record);
    appendAudit({
      actorId: actor?.id || 'admin',
      action: 'source_ingested',
      targetId: record.id,
      previousStatus: 'none',
      nextStatus: record.reviewStatus,
      reason: 'Ingested new source into governance registry',
    });
    return { ok: true, source: { ...record } };
  }

  function getReviewQueue(actor) {
    requirePermission('weighbridgeCalibration.review', actor);
    return {
      sources: sources.map((s) => ({ ...s })),
      submissions: submissions.map((s) => ({ ...s })),
    };
  }

  function reviewItem({ id, decision, reason, actor } = {}) {
    requirePermission('weighbridgeCalibration.review', actor);
    if (!MODERATION_DECISIONS.has(decision)) {
      return { ok: false, code: 'invalid_decision', error: 'Decision must be approved, needs_correction, rejected, or retired.' };
    }
    const cleanReason = sanitizePlainText(reason || '', { max: 400, multiline: false });
    if (cleanReason.length < 5) {
      return { ok: false, code: 'reason_required', error: 'Provide a neutral moderation reason (at least 5 characters).' };
    }
    if (hasForbiddenWeighbridgePII(cleanReason)) {
      return { ok: false, code: 'pii_rejected', error: 'Remove personal identifiers from moderation reason.' };
    }

    const srcTarget = sources.find((s) => s.id === id);
    const subTarget = submissions.find((s) => s.id === id);
    const target = srcTarget || subTarget;
    if (!target) {
      return { ok: false, code: 'not_found', error: 'Record not found in source or submission queue.' };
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
    if (hasForbiddenWeighbridgePII(cleanRationale)) {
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
      actorId,
      action: 'appeal_submitted',
      targetId: target.id,
      previousStatus,
      nextStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: target.appealRationale,
    });

    return { ok: true, item: { ...target }, auditEntry };
  }

  function getAuditLog(actor) {
    requirePermission('weighbridgeCalibration.audit', actor);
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
export function migrateWeighbridgeState(raw) {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: false,
    intake: {
      settingType: 'public_weighbridge',
      jurisdiction: 'Maharashtra',
      districtOrMarket: '',
      maskedSlipRef: '',
      weighmentDate: DEFAULT_REFERENCE_DATE,
      verificationMarkStatus: 'not_visible_from_public_area',
      certificateNumberMasked: '',
      certificateNextDueDate: '',
      grossWeightKg: '',
      tareWeightKg: '',
      netWeightKg: '',
      secondaryComparisonNetKg: '',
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

  return {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: Boolean(raw.consentGranted),
    intake: {
      ...base.intake,
      settingType: VALID_SETTING_IDS.has(legacyIntake.settingType)
        ? legacyIntake.settingType
        : VALID_SETTING_IDS.has(legacyIntake.instrumentSetting)
          ? legacyIntake.instrumentSetting
          : base.intake.settingType,
      jurisdiction: typeof legacyIntake.jurisdiction === 'string' && legacyIntake.jurisdiction
        ? legacyIntake.jurisdiction
        : base.intake.jurisdiction,
      districtOrMarket: sanitizePlainText(legacyIntake.districtOrMarket || legacyIntake.facilityLocation || '', {
        max: 140,
        multiline: false,
      }),
      maskedSlipRef: sanitizePlainText(legacyIntake.maskedSlipRef || '', { max: 40, multiline: false }),
      weighmentDate: isValidIsoDate(legacyIntake.weighmentDate || legacyIntake.observationDate)
        ? legacyIntake.weighmentDate || legacyIntake.observationDate
        : base.intake.weighmentDate,
      verificationMarkStatus: VALID_MARK_IDS.has(legacyIntake.verificationMarkStatus)
        ? legacyIntake.verificationMarkStatus
        : base.intake.verificationMarkStatus,
      certificateNumberMasked: sanitizePlainText(legacyIntake.certificateNumberMasked || '', {
        max: 40,
        multiline: false,
      }),
      certificateNextDueDate: isValidIsoDate(legacyIntake.certificateNextDueDate)
        ? legacyIntake.certificateNextDueDate
        : '',
      grossWeightKg: legacyIntake.grossWeightKg ?? '',
      tareWeightKg: legacyIntake.tareWeightKg ?? '',
      netWeightKg: legacyIntake.netWeightKg ?? '',
      secondaryComparisonNetKg: legacyIntake.secondaryComparisonNetKg ?? '',
      observationNotes: sanitizePlainText(
        legacyIntake.observationNotes || legacyIntake.observationDetails || '',
        { max: 800, multiline: true }
      ),
    },
    checkedChecklistIds: Array.isArray(raw.checkedChecklistIds)
      ? [...new Set(raw.checkedChecklistIds.filter((x) => typeof x === 'string'))]
      : [],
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
    summaryDraftText: sanitizePlainText(raw.summaryDraftText || '', { max: 6000, multiline: true }),
    userReviewedSummary: Boolean(raw.userReviewedSummary),
    previousVersionSnapshot: isLegacy
      ? {
          schemaVersion: raw.schemaVersion || 'v0',
          migratedAt: DEFAULT_REFERENCE_DATE,
          payload: {
            settingType: legacyIntake.settingType || legacyIntake.instrumentSetting || '',
            districtOrMarket: legacyIntake.districtOrMarket || legacyIntake.facilityLocation || '',
          },
        }
      : raw.previousVersionSnapshot || null,
  };
}

/**
 * Safely rolls back migrated state to its pre-migration snapshot if available.
 */
export function rollbackWeighbridgeState(state) {
  if (!state || typeof state !== 'object' || !state.previousVersionSnapshot) {
    return { ok: false, reason: 'no_snapshot_available', state: migrateWeighbridgeState(state) };
  }
  const snap = state.previousVersionSnapshot;
  return {
    ok: true,
    restoredSchemaVersion: snap.schemaVersion || 'v0',
    payload: { ...snap.payload },
  };
}

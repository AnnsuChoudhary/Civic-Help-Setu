/**
 * Reusable jurisdiction-aware data model, official-source provenance validator,
 * facility category & registration status verifier, duplicate resolution engine,
 * changed/expired/conflicting/missing/stale/unavailable evaluator,
 * privacy-by-default guard, and printable summary builder for Issue #3836:
 * Clinical Establishment Registration and Public Facility Disclosure Explorer.
 *
 * Explicit non-claims & safety boundaries:
 *  - Never guarantees registration eligibility, fee waivers, clinical quality,
 *    legal outcome, live bed vacancy, or current doctor availability.
 *  - Never ranks or recommends hospitals/doctors for treatment decisions.
 *  - Separates official verified registry disclosures from unverified user reports.
 */

import {
  validateJurisdiction,
  getApplicabilityLabel,
  getApplicabilityDetails,
} from '../../services/jurisdictionService.js';
import { redactPersonalData, minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

export const EXPLORER_SCHEMA_VERSION = 1;
export const SUPPRESSION_THRESHOLD = 5;
export const DEFAULT_SOURCE_FRESHNESS_DAYS = 90;

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
]);

export const SERVICE_CATEGORIES = Object.freeze([
  'central_cea_registry',
  'state_act_registry',
  'district_registering_authority',
  'public_disclosure_norms',
  'grievance_redressal',
]);

export const FACILITY_CATEGORIES = Object.freeze([
  'hospital_nursing_home',
  'clinic_polyclinic',
  'diagnostic_pathology_lab',
  'maternity_home',
  'ayush_establishment',
  'dental_physiotherapy_clinic',
]);

export const SYSTEMS_OF_MEDICINE = Object.freeze([
  'allopathy',
  'ayurveda',
  'homoeopathy',
  'unani',
  'siddha',
  'dental',
  'physiotherapy',
]);

export const OWNERSHIP_TYPES = Object.freeze([
  'public_government',
  'private_trust',
  'private_corporate',
  'individual_proprietor',
]);

export const REGISTRATION_STATUSES = Object.freeze([
  'provisional',
  'permanent',
  'renewal_pending',
  'suspended_or_cancelled',
  'missing_from_portal',
  'conflicting_entries',
]);

export const DISCLOSURE_STATUSES = Object.freeze([
  'displayed_verified',
  'partial_disclosure',
  'missing_tariff_display',
  'unavailable',
]);

export const DATA_STATUSES = Object.freeze([
  'supported',
  'missing',
  'conflicting',
  'unverified',
  'unavailable',
]);

export const LINK_STATUSES = Object.freeze(['active', 'stale', 'broken', 'unverified']);

export const JOURNEY_STAGES = Object.freeze([
  'identify_applicable_act',
  'check_category_and_status',
  'inspect_public_disclosures',
  'resolve_duplicates_or_gaps',
  'prepare_evidence_summary',
  'contact_official_registry',
]);

export const PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'in_progress',
  'disclosure_checked',
  'correction_drafted_locally',
  'submitted_to_authority',
]);

export const REPORT_CATEGORIES = Object.freeze([
  'missing_facility_record',
  'duplicate_facility_entry',
  'wrong_category_or_bed_count',
  'expired_or_renewed_status_mismatch',
  'missing_tariff_or_certificate_display',
  'changed_or_superseded_notice',
  'stale_or_broken_link',
  'conflicting_state_central_rule',
  'general_correction',
]);

export const REVIEW_DECISIONS = Object.freeze([
  'pending_review',
  'approved',
  'needs_correction',
  'rejected',
  'retired',
]);

export const NON_GUARANTEE_NOTICE =
  'Informational registry and disclosure explorer only. No registration eligibility, fee waiver, inspection outcome, legal decision, or live bed/service availability is guaranteed or fabricated.';

export const NON_CLINICAL_NOTICE =
  'Non-clinical boundary: Administrative registration status is NOT a clinical quality rating or endorsement. This explorer never recommends hospitals, doctors, or medical treatments. For medical decisions or emergencies, consult a qualified clinician or dial 112/108.';

export const OFFICIAL_VS_REPORTED_NOTICE =
  'Official .gov.in / .nic.in clinical establishment registers and rules are strictly separated from unverified user correction reports. Reports undergo human verification and never auto-modify official records.';

const DAY_MS = 86400000;
const ISO_ZONE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_RE = /^(?:20\d{2}|20\d{2}-\d{2})$/;

const SENSITIVE_INPUT_PATTERNS = [
  { code: 'otp', label: 'OTP or verification PIN', re: /\b(?:otp|one[\s-]?time[\s-]?password|upi[\s-]?pin|mpin|cvv)\b/i },
  { code: 'password', label: 'password or credential', re: /\b(?:password|passcode|secret[\s_-]?key|auth[\s_-]?token|bearer\s+[a-z0-9._-]+)\b/i },
  { code: 'aadhaar', label: 'Aadhaar-like 12-digit identifier', re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'pan', label: 'PAN identifier', re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'abha', label: 'ABHA health ID pattern', re: /\b\d{2}-\d{4}-\d{4}-\d{4}\b/ },
  { code: 'phone', label: 'personal phone number', re: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'email', label: 'email address', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'door_number', label: 'exact residential flat/house/door number', re: /\b(?:flat|house|door|plot)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/i },
  { code: 'patient_record', label: 'patient diagnosis or medical record identifier', re: /\b(?:patient\s+(?:name|diagnosis|uhid|mrn)|case\s*sheet\s*no|biopsy\s+report)\b/i },
  { code: 'bank', label: 'bank/IFSC/card reference', re: /\b(?:ifsc\s*[:=]?\s*[A-Z]{4}0[A-Z0-9]{6}|bank\s*a\/?c|account\s*number)\b/i },
  { code: 'raw_file', label: 'embedded base64 document payload', re: /data:(?:image|application)\/[a-z0-9.+-]+;base64,/i },
];

const FORBIDDEN_RECORD_KEYS = new Set([
  'otp',
  'password',
  'passcode',
  'token',
  'aadhaar',
  'aadhaarnumber',
  'abha',
  'abhaid',
  'pan',
  'pannumber',
  'patientname',
  'patientdiagnosis',
  'medicalrecord',
  'uhid',
  'mrn',
  'prescriptionfile',
  'attachmentbase64',
  'biometric',
  'livevacantbeds',
  'livebedavailability',
  'clinicalqualityrating',
  'recommendedhospital',
]);

const CLINICAL_PROMPT_PATTERNS = [
  /\b(?:which|best|good|top)\s+(?:hospital|clinic|doctor|surgeon)\b/i,
  /\b(?:should\s+i|can\s+i)\s+(?:visit|go\s+to|admit|get\s+surgery|get\s+treated)\b/i,
  /\b(?:clinical\s+quality|survival\s+rate|treatment\s+outcome|medical\s+advice|diagnos(?:e|is))\b/i,
  /\b(?:how\s+many|free|vacant|empty|live)\s+(?:icu\s+)?beds?\s+(?:available|now|today)\b/i,
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const parseZoneTs = (v) => (typeof v === 'string' && ISO_ZONE_RE.test(v.trim()) ? Date.parse(v.trim()) : Number.NaN);

export function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return false;
  const trimmed = value.trim();
  const parsed = Date.parse(`${trimmed}T00:00:00Z`);
  return !Number.isNaN(parsed) && new Date(parsed).toISOString().slice(0, 10) === trimmed;
}

/**
 * Validates that a URL uses HTTPS on an official Indian .gov.in or .nic.in domain
 * with no embedded credentials or control characters.
 */
export function isOfficialEstablishmentUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f]/.test(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    return /(^|\.)(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Scans text or nested objects for sensitive PII, OTPs, credentials, patient identifiers,
 * or raw document payloads.
 */
export function scanSensitiveEstablishmentInput(input) {
  const findings = [];
  const visit = (value, path) => {
    if (typeof value === 'string') {
      for (const rule of SENSITIVE_INPUT_PATTERNS) {
        rule.re.lastIndex = 0;
        if (rule.re.test(value)) {
          findings.push({ code: rule.code, label: rule.label, path });
        }
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, idx) => visit(item, `${path}[${idx}]`));
      return;
    }
    if (isObject(value)) {
      for (const [k, v] of Object.entries(value)) {
        const lower = k.toLowerCase();
        if (FORBIDDEN_RECORD_KEYS.has(lower) && v !== undefined && v !== null && String(v).trim() !== '') {
          findings.push({ code: `forbidden_key_${lower}`, label: `prohibited field "${k}"`, path: `${path}.${k}` });
        }
        visit(v, `${path}.${k}`);
      }
    }
  };
  visit(input, 'input');
  return {
    safe: findings.length === 0,
    findings,
    message:
      findings.length > 0
        ? `Blocked sensitive or prohibited input (${findings.map((f) => f.label).join(', ')}). Never enter OTPs, passwords, Aadhaar/ABHA/PAN, phone, email, patient diagnoses, or residential house numbers.`
        : '',
  };
}

/**
 * Detects requests seeking clinical quality ratings, hospital recommendations, or live bed counts.
 */
export function detectClinicalOrQualityPrompt(input) {
  const reasons = [];
  const values = [];
  if (typeof input === 'string') {
    values.push(input);
  } else if (isObject(input)) {
    ['notes', 'query', 'question', 'details', 'facilityPublicName'].forEach((k) => {
      if (typeof input[k] === 'string') values.push(input[k]);
    });
    ['clinicalQualityRating', 'recommendedHospital', 'liveBedAvailability', 'liveVacantBeds'].forEach((k) => {
      if (input[k] !== undefined && input[k] !== null && String(input[k]).trim() !== '') {
        reasons.push(`Prohibited clinical/live-capacity field "${k}" cannot be evaluated.`);
      }
    });
  }
  const joined = values.join(' ');
  for (const re of CLINICAL_PROMPT_PATTERNS) {
    if (re.test(joined)) {
      reasons.push('Clinical quality rankings, treatment recommendations, and live bed counts are outside registry scope.');
      break;
    }
  }
  return {
    refused: reasons.length > 0,
    reasons,
    notice: NON_CLINICAL_NOTICE,
  };
}

function scanForbiddenFields(node, path, errors) {
  if (Array.isArray(node)) {
    node.forEach((item, idx) => scanForbiddenFields(item, `${path}[${idx}]`, errors));
    return;
  }
  if (!isObject(node)) return;
  for (const [k, v] of Object.entries(node)) {
    const nextPath = path ? `${path}.${k}` : k;
    if (FORBIDDEN_RECORD_KEYS.has(k.toLowerCase())) {
      errors.push(`${nextPath}: prohibited sensitive or speculative field is not permitted.`);
    }
    scanForbiddenFields(v, nextPath, errors);
  }
}

/**
 * Validates an official source provenance block.
 */
export function validateSourceProvenance(source, { now = Date.now(), label = 'source' } = {}) {
  const errors = [];
  if (!isObject(source)) {
    return [`${label}: source provenance object is required.`];
  }
  if (!text(source.sourceTitle)) errors.push(`${label}.sourceTitle: source title is required.`);
  if (!text(source.issuingAuthority)) errors.push(`${label}.issuingAuthority: issuing authority is required.`);
  if (!isOfficialEstablishmentUrl(source.sourceUrl)) {
    errors.push(`${label}.sourceUrl: must be an https:// link on an official .gov.in or .nic.in domain.`);
  }
  if (source.linkStatus !== undefined && !LINK_STATUSES.includes(source.linkStatus)) {
    errors.push(`${label}.linkStatus: must be one of ${LINK_STATUSES.join(', ')}.`);
  }
  if (source.publishedAt !== undefined && source.publishedAt !== null && !isRealDate(source.publishedAt)) {
    errors.push(`${label}.publishedAt: must be a real YYYY-MM-DD date.`);
  }
  const verifiedTs = parseZoneTs(source.verifiedAt);
  if (Number.isNaN(verifiedTs)) {
    errors.push(`${label}.verifiedAt: ISO-8601 timestamp with timezone is required.`);
  } else if (verifiedTs > now + DAY_MS) {
    errors.push(`${label}.verifiedAt: verification timestamp cannot be in the future.`);
  }
  if (source.freshnessDays !== undefined && (!Number.isInteger(source.freshnessDays) || source.freshnessDays <= 0)) {
    errors.push(`${label}.freshnessDays: must be a positive integer.`);
  }
  return errors;
}

/**
 * Evaluates source freshness, expiration, broken links, and unverified timestamps
 * using exact millisecond boundaries.
 */
export function evaluateSourceStatus(
  source,
  { now = Date.now(), freshnessDays = DEFAULT_SOURCE_FRESHNESS_DAYS, effectiveTo = null } = {}
) {
  const verifiedMs = parseZoneTs(source?.verifiedAt);
  const linkStatus = source?.linkStatus || 'active';
  const expiryMs =
    typeof effectiveTo === 'string' && isRealDate(effectiveTo)
      ? Date.parse(`${effectiveTo}T23:59:59.999Z`) + 1
      : Number.NaN;

  if (!Number.isNaN(expiryMs) && now >= expiryMs) {
    return {
      status: 'expired',
      isCurrent: false,
      label: 'Expired circular / registration window',
      warning: 'Effective validity date has passed. Verify replacement status with the registering authority.',
    };
  }

  if (linkStatus === 'broken') {
    return {
      status: 'broken_link',
      isCurrent: false,
      label: 'Broken / unavailable registry link',
      warning: 'Official portal link could not be reached during verification. Use offline DRA contact fallback.',
    };
  }

  if (Number.isNaN(verifiedMs) || verifiedMs > now + DAY_MS || linkStatus === 'unverified') {
    return {
      status: 'unverified',
      isCurrent: false,
      label: 'Unverified source timestamp',
      warning: 'Verification timestamp is missing, future-dated, or unverified.',
    };
  }

  const ageMs = Math.max(0, now - verifiedMs);
  const ageDays = Math.floor(ageMs / DAY_MS);
  const maxDays =
    Number.isInteger(source?.freshnessDays) && source.freshnessDays > 0
      ? source.freshnessDays
      : freshnessDays;

  if (linkStatus === 'stale' || ageMs > maxDays * DAY_MS) {
    return {
      status: 'stale',
      ageDays,
      maxDays,
      isCurrent: false,
      label: `Stale check (${ageDays}d old; limit ${maxDays}d)`,
      warning: `Last verified ${ageDays} days ago, exceeding the ${maxDays}-day verification window.`,
    };
  }

  return {
    status: 'current',
    ageDays,
    maxDays,
    isCurrent: true,
    label: `Verified ${ageDays}d ago`,
    warning: null,
  };
}

function validateCommonJurisdictionAndDates(record, errors, { yearField = 'schemeYear' } = {}) {
  if (!text(record.id) || !SLUG_RE.test(record.id)) {
    errors.push('id: lowercase kebab-case identifier is required.');
  }
  if (!text(record.authorityId) || !SLUG_RE.test(record.authorityId)) {
    errors.push('authorityId: lowercase kebab-case authority identifier is required.');
  }
  if (!text(record.authorityName)) errors.push('authorityName: authority name is required.');
  if (!DATA_STATUSES.includes(record.dataStatus)) {
    errors.push(`dataStatus: must be one of ${DATA_STATUSES.join(', ')}.`);
  }
  if (!text(record[yearField]) || !YEAR_RE.test(String(record[yearField]).trim())) {
    errors.push(`${yearField}: visible scheme/registry year (e.g. "2026" or "2026-27") is required.`);
  }
  if (!isRealDate(record.effectiveFrom)) {
    errors.push('effectiveFrom: valid YYYY-MM-DD effective start date is required.');
  }
  if (record.effectiveTo !== null && record.effectiveTo !== undefined) {
    if (!isRealDate(record.effectiveTo)) {
      errors.push('effectiveTo: must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(record.effectiveFrom) && record.effectiveTo < record.effectiveFrom) {
      errors.push('effectiveTo: cannot precede effectiveFrom.');
    }
  }
  const jErrors = validateJurisdiction(record.jurisdiction);
  jErrors.forEach((e) => errors.push(`jurisdiction: ${e}`));
}

/**
 * Validates a jurisdiction-aware registering authority & statutory rule/fee/procedure record.
 */
export function validateAuthorityRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Authority record must be an object.'];
  scanForbiddenFields(record, '', errors);
  validateCommonJurisdictionAndDates(record, errors, { yearField: 'schemeYear' });

  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel: must be one of ${AUTHORITY_LEVELS.join(', ')}.`);
  }
  if (!SERVICE_CATEGORIES.includes(record.serviceCategory)) {
    errors.push(`serviceCategory: must be one of ${SERVICE_CATEGORIES.join(', ')}.`);
  }
  if (!text(record.applicableAct)) {
    errors.push('applicableAct: statutory act or state rules citation is required.');
  }
  if (typeof record.ceaAdopted !== 'boolean') {
    errors.push('ceaAdopted: boolean flag indicating CEA 2010 adoption status is required.');
  }

  errors.push(...validateSourceProvenance(record.source, { now, label: 'source' }));

  const checkLinkedEntries = (items, sectionName) => {
    if (!Array.isArray(items) || items.length === 0) {
      errors.push(`${sectionName}: at least one source-linked entry is required.`);
      return;
    }
    items.forEach((item, idx) => {
      if (!isObject(item) || !text(item.label)) {
        errors.push(`${sectionName}[${idx}]: entry label is required.`);
        return;
      }
      errors.push(...validateSourceProvenance(item.source || record.source, { now, label: `${sectionName}[${idx}].source` }));
    });
  };

  checkLinkedEntries(record.rules, 'rules');
  checkLinkedEntries(record.procedures, 'procedures');
  if (Array.isArray(record.fees)) {
    record.fees.forEach((fee, idx) => {
      if (!isObject(fee) || !text(fee.label)) {
        errors.push(`fees[${idx}]: fee label is required.`);
        return;
      }
      errors.push(...validateSourceProvenance(fee.source || record.source, { now, label: `fees[${idx}].source` }));
    });
  }

  return errors;
}

/**
 * Validates a public facility registration & disclosure record.
 */
export function validateFacilityDisclosureRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Facility disclosure record must be an object.'];
  scanForbiddenFields(record, '', errors);
  validateCommonJurisdictionAndDates(record, errors, { yearField: 'schemeYear' });

  if (!text(record.facilityPublicName)) {
    errors.push('facilityPublicName: public-facing facility name is required.');
  }
  if (!text(record.registrationNumber)) {
    errors.push('registrationNumber: registration identifier or "[MISSING]" marker is required.');
  }
  if (!FACILITY_CATEGORIES.includes(record.facilityCategory)) {
    errors.push(`facilityCategory: must be one of ${FACILITY_CATEGORIES.join(', ')}.`);
  }
  if (!SYSTEMS_OF_MEDICINE.includes(record.systemOfMedicine)) {
    errors.push(`systemOfMedicine: must be one of ${SYSTEMS_OF_MEDICINE.join(', ')}.`);
  }
  if (!OWNERSHIP_TYPES.includes(record.ownershipType)) {
    errors.push(`ownershipType: must be one of ${OWNERSHIP_TYPES.join(', ')}.`);
  }
  if (!REGISTRATION_STATUSES.includes(record.registrationStatus)) {
    errors.push(`registrationStatus: must be one of ${REGISTRATION_STATUSES.join(', ')}.`);
  }
  if (!DISCLOSURE_STATUSES.includes(record.disclosureStatus)) {
    errors.push(`disclosureStatus: must be one of ${DISCLOSURE_STATUSES.join(', ')}.`);
  }
  if (!Number.isInteger(record.revision) || record.revision < 1) {
    errors.push('revision: positive integer revision is required.');
  }
  if (record.sanctionedBedCapacity !== null && record.sanctionedBedCapacity !== undefined) {
    if (!Number.isInteger(record.sanctionedBedCapacity) || record.sanctionedBedCapacity < 0) {
      errors.push('sanctionedBedCapacity: must be a non-negative integer or null.');
    }
  }
  if (record.liveBedAvailabilityClaimed === true) {
    errors.push('liveBedAvailabilityClaimed: live vacant bed claims must never be fabricated.');
  }
  if (record.clinicalQualityRatingClaimed === true) {
    errors.push('clinicalQualityRatingClaimed: clinical quality ratings must never be fabricated.');
  }
  if (!text(record.applicableStatute)) {
    errors.push('applicableStatute: governing statute/rule reference is required.');
  }

  errors.push(...validateSourceProvenance(record.source, { now, label: 'source' }));

  if (Array.isArray(record.disclosedItems)) {
    record.disclosedItems.forEach((item, idx) => {
      if (!isObject(item) || !text(item.label)) {
        errors.push(`disclosedItems[${idx}]: disclosure item label is required.`);
        return;
      }
      errors.push(
        ...validateSourceProvenance(item.source || record.source, {
          now,
          label: `disclosedItems[${idx}].source`,
        })
      );
    });
  }

  return errors;
}

const normalizeNameToken = (v) =>
  text(v)
    .toLowerCase()
    .replace(/\b(?:hospital|clinic|nursing home|diagnostic|centre|center|medical|foundation|trust|pvt|ltd)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeRegToken = (v) =>
  text(v)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '');

function tokenOverlapScore(a, b) {
  const tokensA = new Set(normalizeNameToken(a).split(' ').filter((w) => w.length >= 2));
  const tokensB = new Set(normalizeNameToken(b).split(' ').filter((w) => w.length >= 2));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let shared = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) shared += 1;
  });
  return shared / Math.max(tokensA.size, tokensB.size);
}

/**
 * Evaluates a facility's registration status, public disclosures, jurisdiction applicability,
 * and duplicate/conflict matches across official records without guessing winners or clinical quality.
 */
export function evaluateFacilityDisclosureAndDuplicates(
  input = {},
  selectedRecord = null,
  allRecords = [],
  { now = Date.now() } = {}
) {
  const safeInput = isObject(input) ? input : {};
  const sensitiveScan = scanSensitiveEstablishmentInput(safeInput);
  const clinicalScan = detectClinicalOrQualityPrompt(safeInput);

  if (!sensitiveScan.safe) {
    return {
      ok: false,
      errorCode: 'sensitive_input_blocked',
      error: sensitiveScan.message,
      clinicalAdviceRefused: clinicalScan.refused,
      outcomeGuaranteed: false,
      clinicalRatingProvided: false,
      liveBedAvailabilityClaimed: false,
    };
  }

  const queryName = sanitizePlainText(String(safeInput.facilityPublicName || selectedRecord?.facilityPublicName || ''), {
    max: 140,
    multiline: false,
  });
  const queryRegNo = sanitizePlainText(String(safeInput.registrationNumber || selectedRecord?.registrationNumber || ''), {
    max: 80,
    multiline: false,
  });
  const queryDistrict = sanitizePlainText(
    String(safeInput.district || selectedRecord?.jurisdiction?.districts?.[0] || ''),
    { max: 80, multiline: false }
  );
  const observedCertificateDisplayed = Boolean(safeInput.certificateDisplayed);
  const observedTariffDisplayed = Boolean(safeInput.tariffScheduleDisplayed);
  const observedDraContactDisplayed = Boolean(safeInput.draContactDisplayed);
  const observedAsOfDate = text(safeInput.observedDate);

  if (!queryName && !queryRegNo) {
    return {
      ok: false,
      errorCode: 'missing_facility_query',
      error: 'Enter a public facility name or registration identifier to check disclosures and duplicates.',
      outcomeGuaranteed: false,
      clinicalRatingProvided: false,
      liveBedAvailabilityClaimed: false,
    };
  }

  if (observedAsOfDate && !isRealDate(observedAsOfDate)) {
    return {
      ok: false,
      errorCode: 'invalid_observed_date',
      error: 'Observed date must be a valid YYYY-MM-DD calendar date.',
      outcomeGuaranteed: false,
      clinicalRatingProvided: false,
      liveBedAvailabilityClaimed: false,
    };
  }

  const sourceEvaluation = selectedRecord
    ? evaluateSourceStatus(selectedRecord.source, {
        now,
        freshnessDays: selectedRecord.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
        effectiveTo: selectedRecord.effectiveTo,
      })
    : null;

  const normalizedQueryReg = normalizeRegToken(queryRegNo);
  const duplicateCandidates = [];

  for (const candidate of Array.isArray(allRecords) ? allRecords : []) {
    if (!isObject(candidate)) continue;
    const sameId = selectedRecord && candidate.id === selectedRecord.id;
    const candReg = normalizeRegToken(candidate.registrationNumber);
    const regMatch = Boolean(normalizedQueryReg && candReg && normalizedQueryReg === candReg && candReg !== 'MISSING');
    const nameSimilarity = queryName ? tokenOverlapScore(queryName, candidate.facilityPublicName) : 0;
    const candDistrict = text(candidate.jurisdiction?.districts?.[0]).toLowerCase();
    const sameDistrict = !queryDistrict || !candDistrict || candDistrict === queryDistrict.toLowerCase();

    if (!sameId && (regMatch || (nameSimilarity >= 0.6 && sameDistrict))) {
      const statusMismatch =
        selectedRecord &&
        (selectedRecord.registrationStatus !== candidate.registrationStatus ||
          selectedRecord.facilityCategory !== candidate.facilityCategory);
      duplicateCandidates.push({
        id: candidate.id,
        facilityPublicName: candidate.facilityPublicName,
        registrationNumber: candidate.registrationNumber,
        facilityCategory: candidate.facilityCategory,
        registrationStatus: candidate.registrationStatus,
        jurisdictionLabel: candidate.jurisdictionLabel || getApplicabilityLabel(candidate),
        matchBasis: regMatch ? 'matching_registration_number' : 'similar_name_and_district',
        similarityScore: Math.round(nameSimilarity * 100) / 100,
        hasConflictingAttributes: Boolean(statusMismatch),
        resolutionGuidance: statusMismatch
          ? 'Conflicting status/category across entries. Do not merge automatically; flag for District Registering Authority verification.'
          : 'Potential duplicate registry entry. Confirm canonical registration certificate number at the official portal.',
      });
    }
  }

  const disclosureGaps = [];
  if (!observedCertificateDisplayed) disclosureGaps.push('Registration certificate & category not visibly displayed at reception.');
  if (!observedTariffDisplayed) disclosureGaps.push('Standardized rate/tariff schedule not visibly displayed (CEA 2010 Sec. 12(2)(o) / State Rule).');
  if (!observedDraContactDisplayed) disclosureGaps.push('District Registering Authority / facility grievance officer contact not displayed.');

  let primaryFinding = 'disclosure_verified_against_snapshot';
  if (selectedRecord?.dataStatus === 'unavailable' || sourceEvaluation?.status === 'broken_link') {
    primaryFinding = 'official_portal_unavailable';
  } else if (selectedRecord?.dataStatus === 'missing' || selectedRecord?.registrationStatus === 'missing_from_portal') {
    primaryFinding = 'missing_from_digital_register';
  } else if (selectedRecord?.dataStatus === 'conflicting' || duplicateCandidates.some((d) => d.hasConflictingAttributes)) {
    primaryFinding = 'conflicting_registry_records';
  } else if (duplicateCandidates.length > 0) {
    primaryFinding = 'duplicate_candidate_detected';
  } else if (sourceEvaluation?.status === 'expired' || selectedRecord?.registrationStatus === 'renewal_pending') {
    primaryFinding = 'expired_or_renewal_check_needed';
  } else if (disclosureGaps.length > 0) {
    primaryFinding = 'public_disclosure_gap_observed';
  }

  const verificationWarning =
    sourceEvaluation && !sourceEvaluation.isCurrent
      ? sourceEvaluation.warning
      : selectedRecord?.registrationStatus === 'missing_from_portal'
        ? 'Absence from an online directory is NOT proof that an establishment is unregistered. Verify directly with the District Registering Authority.'
        : null;

  return {
    ok: true,
    queryName,
    queryRegNo: queryRegNo || 'Not provided',
    queryDistrict: queryDistrict || 'Not specified',
    selectedRecordId: selectedRecord?.id || null,
    registrationStatus: selectedRecord?.registrationStatus || 'unverified',
    disclosureStatus: selectedRecord?.disclosureStatus || 'unavailable',
    applicableStatute: selectedRecord?.applicableStatute || 'Verify applicable Central CEA 2010 or State Act',
    sanctionedBedCapacity: selectedRecord?.sanctionedBedCapacity ?? null,
    disclosureGaps,
    duplicateCandidates,
    primaryFinding,
    sourceEvaluation,
    verificationWarning,
    jurisdictionLabel: selectedRecord ? getApplicabilityLabel(selectedRecord) : 'Unselected',
    schemeYear: selectedRecord?.schemeYear || 'Unspecified',
    effectiveFrom: selectedRecord?.effectiveFrom || null,
    effectiveTo: selectedRecord?.effectiveTo || null,
    clinicalAdviceRefused: clinicalScan.refused,
    clinicalBoundaryReasons: clinicalScan.reasons,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    outcomeGuaranteed: false,
    clinicalRatingProvided: false,
    liveBedAvailabilityClaimed: false,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
  };
}

/**
 * Builds the validated explorer snapshot separating active records, changed/expired archives,
 * duplicates (exact ID, conflicting ID, and facility+jurisdiction+registration matches),
 * conflicts across jurisdictions/records, and invalid records.
 */
export function buildClinicalExplorerSnapshot(
  { authorities = [], facilities = [] } = {},
  { now = Date.now() } = {}
) {
  const validAuthorities = [];
  const invalidRecords = [];
  const duplicateRecords = [];
  const seenAuthorityIds = new Map();

  for (const auth of Array.isArray(authorities) ? authorities : []) {
    if (!isObject(auth) || !text(auth.id)) {
      invalidRecords.push({ kind: 'authority', id: auth?.id || 'unknown', errors: ['Invalid authority object'] });
      continue;
    }
    if (seenAuthorityIds.has(auth.id)) {
      const prior = seenAuthorityIds.get(auth.id);
      const isExact = JSON.stringify(prior) === JSON.stringify(auth);
      duplicateRecords.push({
        kind: 'authority',
        id: auth.id,
        reason: isExact ? 'exact_duplicate_id' : 'conflicting_duplicate_id',
      });
      continue;
    }
    seenAuthorityIds.set(auth.id, auth);
    const errs = validateAuthorityRecord(auth, { now });
    if (errs.length > 0) {
      invalidRecords.push({ kind: 'authority', id: auth.id, errors: errs });
      continue;
    }
    const sourceEvaluation = evaluateSourceStatus(auth.source, {
      now,
      freshnessDays: auth.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
      effectiveTo: auth.effectiveTo,
    });
    validAuthorities.push({
      ...auth,
      jurisdictionLabel: getApplicabilityLabel(auth),
      jurisdictionDetails: getApplicabilityDetails(auth),
      sourceEvaluation,
      stale: sourceEvaluation.status === 'stale',
      unavailable: auth.dataStatus === 'unavailable' || sourceEvaluation.status === 'broken_link',
      isChangedNotice: Boolean(auth.corrects),
    });
  }

  const validFacilities = [];
  const seenFacilityIds = new Map();
  const seenCompositeKeys = new Map();

  for (const fac of Array.isArray(facilities) ? facilities : []) {
    if (!isObject(fac) || !text(fac.id)) {
      invalidRecords.push({ kind: 'facility', id: fac?.id || 'unknown', errors: ['Invalid facility record object'] });
      continue;
    }
    if (seenFacilityIds.has(fac.id)) {
      const prior = seenFacilityIds.get(fac.id);
      const isSamePayload = JSON.stringify(prior) === JSON.stringify(fac);
      duplicateRecords.push({
        kind: 'facility',
        id: fac.id,
        reason: isSamePayload ? 'exact_duplicate_id' : 'conflicting_duplicate_id',
      });
      continue;
    }
    seenFacilityIds.set(fac.id, fac);

    const errs = validateFacilityDisclosureRecord(fac, { now });
    if (errs.length > 0) {
      invalidRecords.push({ kind: 'facility', id: fac.id, errors: errs });
      continue;
    }

    const regNorm = normalizeRegToken(fac.registrationNumber);
    const compositeKey = `${normalizeNameToken(fac.facilityPublicName)}|${regNorm}|${getApplicabilityLabel(fac)}|${fac.revision}`;
    if (regNorm !== 'MISSING' && seenCompositeKeys.has(compositeKey)) {
      duplicateRecords.push({
        kind: 'facility',
        id: fac.id,
        duplicateOf: seenCompositeKeys.get(compositeKey),
        reason: 'duplicate_facility_registration_window',
      });
      continue;
    }
    seenCompositeKeys.set(compositeKey, fac.id);

    const sourceEvaluation = evaluateSourceStatus(fac.source, {
      now,
      freshnessDays: fac.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
      effectiveTo: fac.effectiveTo,
    });

    validFacilities.push({
      ...fac,
      jurisdictionLabel: getApplicabilityLabel(fac),
      jurisdictionDetails: getApplicabilityDetails(fac),
      sourceEvaluation,
      stale: sourceEvaluation.status === 'stale',
      unavailable: fac.dataStatus === 'unavailable' || sourceEvaluation.status === 'broken_link',
      isChangedNotice: Boolean(fac.corrects),
    });
  }

  // Resolve supersession (`corrects`) chains & expiry for both authorities and facility records
  const supersededAuthorityIds = new Set(validAuthorities.map((a) => a.corrects).filter(Boolean));
  const currentAuthorities = [];
  const archivedAuthorities = [];
  for (const auth of validAuthorities) {
    if (supersededAuthorityIds.has(auth.id)) {
      archivedAuthorities.push({ ...auth, archivedBecause: 'corrected' });
    } else if (auth.sourceEvaluation.status === 'expired') {
      archivedAuthorities.push({ ...auth, archivedBecause: 'expired' });
    } else {
      currentAuthorities.push(auth);
    }
  }

  const supersededFacilityIds = new Set(validFacilities.map((f) => f.corrects).filter(Boolean));
  const currentFacilities = [];
  const archivedFacilities = [];

  for (const fac of validFacilities) {
    if (supersededFacilityIds.has(fac.id)) {
      archivedFacilities.push({ ...fac, archivedBecause: 'corrected' });
    } else if (fac.sourceEvaluation.status === 'expired') {
      archivedFacilities.push({ ...fac, archivedBecause: 'expired' });
    } else {
      currentFacilities.push(fac);
    }
  }

  // Detect conflicting rules across active authorities & conflicting facility entries
  const conflicts = [];
  const byRegistrationNo = new Map();
  for (const fac of currentFacilities) {
    const regNorm = normalizeRegToken(fac.registrationNumber);
    if (regNorm && regNorm !== 'MISSING') {
      const bucket = byRegistrationNo.get(regNorm) || [];
      bucket.push(fac);
      byRegistrationNo.set(regNorm, bucket);
    }
  }

  for (const [regNorm, group] of byRegistrationNo.entries()) {
    if (group.length > 1) {
      const statuses = new Set(group.map((g) => g.registrationStatus));
      const categories = new Set(group.map((g) => g.facilityCategory));
      const beds = new Set(group.map((g) => String(g.sanctionedBedCapacity)));
      if (statuses.size > 1 || categories.size > 1 || beds.size > 1) {
        conflicts.push({
          id: `reg-conflict-${regNorm}`,
          type: 'registration_record_conflict',
          key: regNorm,
          jurisdictionLabel: group[0].jurisdictionLabel,
          recordIds: group.map((g) => g.id),
          summary: `Conflicting registration status/category/capacity for ${group[0].registrationNumber} across ${group.map((g) => g.id).join(' vs ')}. Confirm directly with the Registering Authority.`,
        });
      }
    }
  }

  for (const fac of currentFacilities) {
    if (fac.dataStatus === 'conflicting' && !conflicts.some((c) => c.recordIds.includes(fac.id))) {
      conflicts.push({
        id: `flagged-fac-${fac.id}`,
        type: 'source_flagged_conflict',
        key: fac.registrationNumber,
        jurisdictionLabel: fac.jurisdictionLabel,
        recordIds: [fac.id],
        summary: fac.conflictNote || 'Facility disclosure record shows unresolved discrepancy between state and district lists.',
      });
    }
  }

  for (const auth of currentAuthorities) {
    if (auth.dataStatus === 'conflicting') {
      conflicts.push({
        id: `flagged-auth-${auth.id}`,
        type: 'authority_rule_conflict',
        key: auth.id,
        jurisdictionLabel: auth.jurisdictionLabel,
        recordIds: [auth.id],
        summary: auth.conflictNote || 'State vs. central clinical establishment act rule requires jurisdictional confirmation.',
      });
    }
  }

  for (const dup of duplicateRecords) {
    if (dup.reason === 'conflicting_duplicate_id') {
      conflicts.push({
        id: `dup-conflict-${dup.id}`,
        type: 'conflicting_duplicate',
        key: dup.id,
        jurisdictionLabel: 'Multiple / Unresolved',
        recordIds: [dup.id],
        summary: `Duplicate record ID "${dup.id}" appeared with conflicting attributes; withheld for human verification.`,
      });
    }
  }

  return {
    authorities: currentAuthorities,
    archivedAuthorities,
    currentFacilities,
    archivedFacilities,
    duplicateRecords,
    invalidRecords,
    conflicts,
    correctionLedger: buildAuditableCorrectionLedger(validAuthorities, validFacilities, []),
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    officialVsReportedNotice: OFFICIAL_VS_REPORTED_NOTICE,
  };
}

/**
 * Builds an auditable correction history from official record revisions/supersessions
 * and human-verification queue decisions.
 */
export function buildAuditableCorrectionLedger(authorities = [], facilities = [], moderationEvents = []) {
  const entries = [];
  for (const a of Array.isArray(authorities) ? authorities : []) {
    entries.push({
      id: `auth-${a.id}`,
      timestamp: a.source?.verifiedAt || `${a.effectiveFrom}T00:00:00Z`,
      actor: a.source?.issuingAuthority || a.authorityName || 'Official Authority',
      action: a.corrects ? 'authority_notice_superseded' : 'authority_source_verified',
      recordId: a.id,
      jurisdictionLabel: a.jurisdictionLabel || getApplicabilityLabel(a),
      schemeYear: a.schemeYear || '2026-27',
      previousRef: a.corrects || null,
      summary: a.changeSummary || `${a.authorityName} — ${a.applicableAct}`,
      sourceUrl: a.source?.sourceUrl || null,
    });
  }
  for (const f of Array.isArray(facilities) ? facilities : []) {
    entries.push({
      id: `fac-${f.id}-r${f.revision || 1}`,
      timestamp: f.source?.verifiedAt || `${f.effectiveFrom}T00:00:00Z`,
      actor: f.source?.issuingAuthority || f.authorityName || 'Registering Authority',
      action: f.corrects ? 'facility_record_updated' : 'facility_disclosure_verified',
      recordId: f.id,
      jurisdictionLabel: f.jurisdictionLabel || getApplicabilityLabel(f),
      schemeYear: f.schemeYear || '2026-27',
      previousRef: f.corrects || null,
      summary:
        f.changeSummary ||
        `${f.facilityPublicName} (${f.registrationNumber}) · ${f.registrationStatus}`,
      sourceUrl: f.source?.sourceUrl || null,
    });
  }
  for (const ev of Array.isArray(moderationEvents) ? moderationEvents : []) {
    entries.push({
      id: ev.id || `mod-${ev.recordId}-${ev.timestamp}`,
      timestamp: ev.timestamp,
      actor: ev.reviewerId || 'Human Reviewer',
      action: `report_${ev.nextStatus}`,
      recordId: ev.recordId,
      jurisdictionLabel: ev.jurisdictionLabel || 'Unspecified',
      schemeYear: ev.schemeYear || '2026-27',
      previousRef: ev.previousStatus || null,
      summary: sanitizePlainText(ev.reason || 'Human review decision recorded.', { max: 240, multiline: false }),
      sourceUrl: ev.sourceUrl || null,
    });
  }
  return entries.sort((a, b) => Date.parse(b.timestamp || 0) - Date.parse(a.timestamp || 0));
}

/**
 * Privacy-safe public aggregate summary for facility discrepancy reports:
 * suppresses counts strictly below `suppressBelow` (default 5) and never exposes raw text.
 */
export function buildDisclosureGapSummary(reports = [], { suppressBelow = SUPPRESSION_THRESHOLD } = {}) {
  const buckets = new Map();
  let totalAccepted = 0;

  for (const r of Array.isArray(reports) ? reports : []) {
    if (!isObject(r) || r.status === 'rejected') continue;
    totalAccepted += 1;
    const jLabel = sanitizePlainText(r.jurisdictionLabel || 'Unspecified', { max: 80, multiline: false });
    const cat = REPORT_CATEGORIES.includes(r.category) ? r.category : 'general_correction';
    const key = `${jLabel}||${cat}`;
    const existing = buckets.get(key) || { jurisdictionLabel: jLabel, category: cat, count: 0 };
    existing.count += 1;
    buckets.set(key, existing);
  }

  const aggregates = Array.from(buckets.values()).map((b) => ({
    jurisdictionLabel: b.jurisdictionLabel,
    category: b.category,
    suppressed: b.count < suppressBelow,
    count: b.count < suppressBelow ? null : b.count,
    displayCount: b.count < suppressBelow ? `< ${suppressBelow} (privacy suppressed)` : String(b.count),
  }));

  return {
    totalReports: totalAccepted < suppressBelow ? null : totalAccepted,
    totalDisplay: totalAccepted < suppressBelow ? `< ${suppressBelow} (suppressed)` : String(totalAccepted),
    suppressionThreshold: suppressBelow,
    aggregates,
  };
}

/**
 * Builds a plain-text printable evidence & correction request summary with visible
 * jurisdiction, scheme year, effective dates, provenance, and [FILL OFFLINE] placeholders.
 */
export function buildPrintableDisclosureSummary({
  facility = null,
  authority = null,
  evaluation = null,
  progress = {},
  checklistItems = [],
  notes = '',
} = {}) {
  const safeNotes = minimizeForExternal(redactPersonalData(sanitizePlainText(notes || '', { max: 900, multiline: true })));
  const jLabel =
    facility?.jurisdictionLabel ||
    (facility?.jurisdiction ? getApplicabilityLabel(facility) : '') ||
    authority?.jurisdictionLabel ||
    (authority?.jurisdiction ? getApplicabilityLabel(authority) : '') ||
    'Not selected';
  const year = facility?.schemeYear || authority?.schemeYear || 'Unspecified';
  const effFrom = facility?.effectiveFrom || authority?.effectiveFrom || 'Not listed';
  const effTo = facility?.effectiveTo || authority?.effectiveTo || 'Ongoing / until revised';
  const completedIds = new Set(Array.isArray(progress.completedChecklistIds) ? progress.completedChecklistIds : []);

  const lines = [
    'CLINICAL ESTABLISHMENT REGISTRATION & FACILITY DISCLOSURE SUMMARY',
    '====================================================================',
    `Jurisdiction: ${jLabel}`,
    `Registry / Scheme Year: ${year}`,
    `Effective Window: ${effFrom} to ${effTo}`,
    `Journey Stage: ${progress.stage || 'identify_applicable_act'} | Status: ${progress.status || 'not_started'}`,
    '',
    '1. OFFICIAL REGISTER & PROVENANCE',
    authority
      ? `Registering Authority: ${authority.authorityName} (${authority.applicableAct})`
      : 'Registering Authority: [FILL OFFLINE — Select State/District Registering Authority]',
    authority?.source?.sourceUrl ? `Authority Portal: ${authority.source.sourceUrl}` : 'Authority Portal: https://www.clinicalestablishments.gov.in/',
    authority?.source?.verifiedAt ? `Authority Verified At: ${authority.source.verifiedAt}` : 'Authority Verified At: Unverified',
    facility
      ? `Facility Snapshot: ${facility.facilityPublicName} | Reg No: ${facility.registrationNumber} | Category: ${facility.facilityCategory} | Status: ${facility.registrationStatus}`
      : 'Facility Snapshot: [FILL OFFLINE — Public Facility Name & Registration Identifier]',
    facility?.source?.sourceUrl ? `Facility Source URL: ${facility.source.sourceUrl}` : '',
    facility?.source?.verifiedAt ? `Facility Verified At: ${facility.source.verifiedAt}` : '',
    '',
    '2. DISCLOSURE & DUPLICATE CHECK RESULT',
    evaluation?.ok
      ? [
          `Checked Facility / Reg ID: ${evaluation.queryName} (${evaluation.queryRegNo})`,
          `Primary Finding: ${evaluation.primaryFinding}`,
          `Applicable Statute: ${evaluation.applicableStatute}`,
          `Duplicate Candidates Flagged: ${evaluation.duplicateCandidates.length}`,
          evaluation.disclosureGaps.length > 0
            ? `Observed Display Gaps: ${evaluation.disclosureGaps.join('; ')}`
            : 'Observed Display Gaps: None flagged in check',
        ].join('\n')
      : 'Check not run — enter non-identifying public facility details offline: [FILL OFFLINE]',
    '',
    '3. VERIFICATION & DISCLOSURE CHECKLIST',
    ...(checklistItems || []).map((item) => {
      const done = completedIds.has(item.id) ? '[x]' : '[ ]';
      return `${done} ${item.label} (Source: ${item.source?.sourceUrl || 'Official register'})`;
    }),
    '',
    '4. NON-SENSITIVE OBSERVATION / CORRECTION NOTES',
    safeNotes || '[FILL OFFLINE — Describe public registration or rate-display discrepancy without patient PII]',
    '',
    '5. EXPLICIT BOUNDARIES & NON-CLAIMS',
    `- ${NON_GUARANTEE_NOTICE}`,
    `- ${NON_CLINICAL_NOTICE}`,
    '- Official Portal (Central CEA 2010): https://www.clinicalestablishments.gov.in/ (confirm State Act portal where CEA 2010 is not adopted).',
  ];

  return lines.filter((line) => line !== '').join('\n');
}

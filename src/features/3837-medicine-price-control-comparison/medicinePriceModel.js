/**
 * Reusable jurisdiction-aware data model, official-source provenance validator,
 * equivalent formulation/strength/pack price comparator, overcharge-evidence
 * discrepancy helper, changed/expired/conflicting/duplicate/unavailable evaluator,
 * privacy-by-default guard, and printable summary builder for Issue #3837:
 * Medicine Price-Control and Essential Drug Availability Source Comparison.
 *
 * Explicit non-claims & safety boundaries:
 *  - Never guarantees eligibility, refund, legal/statutory penalty, or live stock availability.
 *  - Never recommends medicine substitutions (brand-to-generic or cross-salt),
 *    dosage changes, or clinical treatment decisions.
 *  - Separates official verified notifications/sources from user-submitted reports.
 */

import {
  validateJurisdiction,
  getApplicabilityLabel,
  getApplicabilityDetails,
} from '../../services/jurisdictionService.js';
import { redactPersonalData, minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

export const BOARD_SCHEMA_VERSION = 1;
export const SUPPRESSION_THRESHOLD = 5;
export const DEFAULT_SOURCE_FRESHNESS_DAYS = 90;

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'facility_tier',
]);

export const SERVICE_CATEGORIES = Object.freeze([
  'price_ceiling_notification',
  'jan_aushadhi_benchmark',
  'essential_drug_list',
  'public_facility_formulary',
  'grievance_redressal',
]);

export const DATA_STATUSES = Object.freeze([
  'supported',
  'missing',
  'conflicting',
  'unverified',
  'unavailable',
]);

export const LINK_STATUSES = Object.freeze(['active', 'stale', 'broken', 'unverified']);

export const DOSAGE_FORMS = Object.freeze([
  'tablet',
  'capsule',
  'sr_er_tablet',
  'syrup_suspension',
  'injection_vial',
  'inhaler',
  'drops',
]);

export const COMBINATION_TYPES = Object.freeze(['single', 'fdc']);

export const JOURNEY_STAGES = Object.freeze([
  'verify_label_and_batch',
  'check_price_and_pack',
  'compare_essential_sources',
  'prepare_evidence_checklist',
  'draft_summary_or_report',
  'submit_official_portal',
]);

export const PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'in_progress',
  'evidence_ready',
  'report_queued_locally',
  'submitted_externally',
]);

export const REPORT_CATEGORIES = Object.freeze([
  'overcharge_above_mrp',
  'above_nppa_ceiling',
  'gst_added_on_mrp',
  'cut_strip_pro_rata_error',
  'tampered_or_missing_mrp',
  'essential_drug_unavailability',
  'changed_or_superseded_notice',
  'stale_or_broken_link',
  'conflicting_rule_discrepancy',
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
  'Informational source comparison and evidence-preparation guide only. No eligibility, reimbursement, refund, legal penalty, or live pharmacy stock availability is guaranteed or fabricated.';

export const NON_CLINICAL_NOTICE =
  'Non-clinical boundary: This tool NEVER recommends medicine substitutions, brand/generic switches, dosage changes, or stopping prescribed treatment. Consult your prescribing doctor for any clinical question.';

export const OFFICIAL_VS_REPORTED_NOTICE =
  'Official .gov.in / .nic.in notifications and Essential Medicine Lists are separated from unverified user reports. User reports require human review and never mutate official records.';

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
  { code: 'door_number', label: 'exact house/flat/door number', re: /\b(?:flat|house|door|plot)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/i },
  { code: 'bank', label: 'bank/IFSC/card reference', re: /\b(?:ifsc\s*[:=]?\s*[A-Z]{4}0[A-Z0-9]{6}|bank\s*account)\b/i },
  { code: 'biometric', label: 'biometric marker', re: /\b(?:fingerprint|iris\s*scan|biometric\s*template)\b/i },
  { code: 'raw_attachment', label: 'raw base64 upload payload', re: /data:(?:application|image)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/i },
];

const FORBIDDEN_RECORD_KEYS = new Set([
  'otp',
  'password',
  'passcode',
  'pin',
  'cvv',
  'aadhaar',
  'abhaid',
  'pan',
  'phonenumber',
  'patientname',
  'prescriptionimagebase64',
  'guaranteedoutcome',
  'guaranteedstock',
  'substitutemedicine',
  'recommendedsubstitute',
  'dosagechange',
  'treatmentdecision',
  'clinicaldiagnosis',
]);

const CLINICAL_PROMPT_PATTERNS = [
  /\b(substitut|switch\s+(brand|medicine|drug|tablet)|which\s+alternative\s+brand\s+should\s+i\s+take)\b/i,
  /\b(dosage|dose\s+change|increase\s+dose|reduce\s+dose|skip\s+dose|stop\s+taking)\b/i,
  /\b(prescribe|diagnos|should\s+i\s+take|what\s+medicine\s+for)\b/i,
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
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
export function isOfficialMedicineUrl(rawUrl) {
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
 * Scans text or nested objects for sensitive PII, OTPs, credentials, raw uploads,
 * or disallowed biometric markers.
 */
export function scanSensitiveMedicineInput(input) {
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
        ? `Blocked sensitive or prohibited input (${findings.map((f) => f.label).join(', ')}). Never enter OTPs, passwords, Aadhaar/ABHA/PAN, phone, email, or exact house numbers.`
        : '',
  };
}

/**
 * Detects requests seeking clinical substitution, dosage changes, or treatment advice.
 */
export function detectClinicalAdvicePrompt(input) {
  const reasons = [];
  const values = [];
  if (typeof input === 'string') {
    values.push(input);
  } else if (isObject(input)) {
    ['notes', 'query', 'question', 'details'].forEach((k) => {
      if (typeof input[k] === 'string') values.push(input[k]);
    });
    ['substituteMedicine', 'recommendedSubstitute', 'dosageChange', 'treatmentDecision', 'clinicalDiagnosis'].forEach(
      (k) => {
        if (input[k] !== undefined && input[k] !== null && String(input[k]).trim() !== '') {
          reasons.push(`Prohibited clinical field "${k}" is outside price-control scope.`);
        }
      }
    );
  }
  const joined = values.join(' ');
  for (const re of CLINICAL_PROMPT_PATTERNS) {
    if (re.test(joined)) {
      reasons.push('Clinical substitution, dosage, or treatment guidance cannot be provided.');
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
  if (!isOfficialMedicineUrl(source.sourceUrl)) {
    errors.push(`${label}.sourceUrl: must be an https:// link on an official .gov.in or .nic.in domain.`);
  }
  if (source.linkStatus !== undefined && !LINK_STATUSES.includes(source.linkStatus)) {
    errors.push(`${label}.linkStatus: must be one of ${LINK_STATUSES.join(', ')}.`);
  }
  if (source.publishedAt !== undefined && source.publishedAt !== null) {
    const pubMs = parseZoneTs(source.publishedAt);
    if (Number.isNaN(pubMs) && !isRealDate(source.publishedAt)) {
      errors.push(`${label}.publishedAt: must be a valid YYYY-MM-DD or timezone-aware ISO timestamp.`);
    }
  }
  const verifiedMs = parseZoneTs(source.verifiedAt);
  if (Number.isNaN(verifiedMs)) {
    errors.push(`${label}.verifiedAt: timezone-aware ISO verification timestamp is required.`);
  } else if (verifiedMs > now + DAY_MS) {
    errors.push(`${label}.verifiedAt: verification timestamp cannot be in the future.`);
  }
  return errors;
}

/**
 * Evaluates source freshness, expiry window, and link status using explicit boundary semantics.
 * Boundary: now >= effectiveToEnd is expired; ageMs > maxDays * DAY_MS is stale.
 */
export function evaluateSourceStatus(
  source,
  { now = Date.now(), freshnessDays = DEFAULT_SOURCE_FRESHNESS_DAYS, effectiveTo = null } = {}
) {
  const linkStatus = source?.linkStatus || 'active';
  const verifiedMs = parseZoneTs(source?.verifiedAt);

  let expiryMs = Number.NaN;
  if (effectiveTo) {
    expiryMs = isRealDate(effectiveTo)
      ? Date.parse(`${effectiveTo.trim()}T23:59:59.999Z`) + 1
      : parseZoneTs(effectiveTo);
  }

  if (Number.isFinite(expiryMs) && now >= expiryMs) {
    return {
      status: 'expired',
      isCurrent: false,
      label: 'Expired notification / rule window',
      warning: 'Effective end date has passed. Check the official portal for replacement notifications.',
    };
  }

  if (linkStatus === 'broken') {
    return {
      status: 'broken_link',
      isCurrent: false,
      label: 'Broken / unavailable source link',
      warning: 'Official URL could not be reached during verification. Do not rely on cached details alone.',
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
    errors.push(`${yearField}: visible scheme/notification year (e.g. "2026" or "2026-27") is required.`);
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
 * Validates a jurisdiction-aware authority & civic service/procedure record.
 * Every rule, fee, status, and procedure carries an official source link and verification timestamp.
 */
export function validateAuthorityServiceRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Authority/service record must be an object.'];
  scanForbiddenFields(record, '', errors);
  validateCommonJurisdictionAndDates(record, errors, { yearField: 'schemeYear' });

  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel: must be one of ${AUTHORITY_LEVELS.join(', ')}.`);
  }
  if (!SERVICE_CATEGORIES.includes(record.serviceCategory)) {
    errors.push(`serviceCategory: must be one of ${SERVICE_CATEGORIES.join(', ')}.`);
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
 * Validates an official medicine price notification / essential-drug availability record.
 */
export function validatePriceNotificationRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Price notification record must be an object.'];
  scanForbiddenFields(record, '', errors);
  validateCommonJurisdictionAndDates(record, errors, { yearField: 'schemeYear' });

  if (!text(record.formulationKey) || !SLUG_RE.test(record.formulationKey)) {
    errors.push('formulationKey: lowercase kebab-case key is required.');
  }
  if (!text(record.saltName)) errors.push('saltName: generic INN salt composition is required.');
  if (!text(record.strength)) errors.push('strength: exact dosage strength is required.');
  if (!DOSAGE_FORMS.includes(record.dosageForm)) {
    errors.push(`dosageForm: must be one of ${DOSAGE_FORMS.join(', ')}.`);
  }
  if (!COMBINATION_TYPES.includes(record.combinationType)) {
    errors.push(`combinationType: must be one of ${COMBINATION_TYPES.join(', ')}.`);
  }
  if (!Number.isInteger(record.revision) || record.revision < 1) {
    errors.push('revision: positive integer revision is required.');
  }
  if (!Number.isFinite(record.packSizeUnits) || record.packSizeUnits <= 0) {
    errors.push('packSizeUnits: positive unit count is required.');
  }
  if (typeof record.isScheduledNlem !== 'boolean') {
    errors.push('isScheduledNlem: boolean flag required.');
  }
  if (record.ceilingPricePerUnitExclGst !== null && record.ceilingPricePerUnitExclGst !== undefined) {
    if (!Number.isFinite(record.ceilingPricePerUnitExclGst) || record.ceilingPricePerUnitExclGst <= 0) {
      errors.push('ceilingPricePerUnitExclGst: must be a positive number or null.');
    }
  }
  if (!Number.isFinite(record.gstRatePercent) || record.gstRatePercent < 0 || record.gstRatePercent > 28) {
    errors.push('gstRatePercent: must be between 0 and 28.');
  }
  if (record.availabilityLayers?.liveStockClaimed === true) {
    errors.push('availabilityLayers.liveStockClaimed: live stock claims must never be fabricated.');
  }
  errors.push(...validateSourceProvenance(record.source, { now, label: 'source' }));

  if (record.availabilitySources && Array.isArray(record.availabilitySources)) {
    record.availabilitySources.forEach((avail, idx) => {
      errors.push(...validateSourceProvenance(avail.source, { now, label: `availabilitySources[${idx}].source` }));
    });
  }

  return errors;
}

const normalizeToken = (v) => text(v).toLowerCase().replace(/\s+/g, ' ');

/**
 * Compares user-entered pack MRP, billed amount, and optional candidate pack formulation
 * against an official NPPA / Essential Drug notification record.
 * Handles pack-size pro-rata math, tax-inclusive MRP vs ex-GST ceiling math,
 * exact equivalence checks, and strict non-clinical/non-guarantee guardrails.
 */
export function compareFormulationAndPrice(input = {}, notification = null, { now = Date.now() } = {}) {
  const safeInput = isObject(input) ? input : {};
  const sensitiveScan = scanSensitiveMedicineInput(safeInput);
  const clinicalScan = detectClinicalAdvicePrompt(safeInput);

  if (!sensitiveScan.safe) {
    return {
      ok: false,
      errorCode: 'sensitive_input_blocked',
      error: sensitiveScan.message,
      clinicalAdviceRefused: clinicalScan.refused,
      outcomeGuaranteed: false,
    };
  }

  const printedPackMrp = Number(safeInput.printedPackMrp);
  const printedPackUnits = Number(safeInput.printedPackUnits ?? 1);
  const purchasedUnits = Number(safeInput.purchasedUnits ?? printedPackUnits);
  const amountCharged = Number(safeInput.amountCharged);
  const extraTaxAddedOnTopOfMrp = Boolean(safeInput.extraTaxAddedOnTopOfMrp);
  const mrpTamperedOrMissing = Boolean(safeInput.mrpTamperedOrMissing);

  if (!Number.isFinite(printedPackMrp) || printedPackMrp <= 0) {
    return { ok: false, errorCode: 'invalid_mrp', error: 'Printed pack MRP must be a positive number.', outcomeGuaranteed: false };
  }
  if (!Number.isFinite(printedPackUnits) || printedPackUnits <= 0) {
    return { ok: false, errorCode: 'invalid_pack_units', error: 'Printed pack unit count must be a positive number.', outcomeGuaranteed: false };
  }
  if (!Number.isFinite(purchasedUnits) || purchasedUnits <= 0) {
    return { ok: false, errorCode: 'invalid_purchased_units', error: 'Purchased units must be a positive number.', outcomeGuaranteed: false };
  }
  if (!Number.isFinite(amountCharged) || amountCharged < 0) {
    return { ok: false, errorCode: 'invalid_charged', error: 'Amount charged must be zero or greater.', outcomeGuaranteed: false };
  }

  const printedPerUnitMrp = round2(printedPackMrp / printedPackUnits);
  const expectedProRataMrp = round2((printedPackMrp / printedPackUnits) * purchasedUnits);
  const retailExcessOverMrp = round2(Math.max(0, amountCharged - expectedProRataMrp));
  const billedAbovePrintedMrp = amountCharged > expectedProRataMrp + 0.01;
  const isCutStripOrLoosePurchase = purchasedUnits !== printedPackUnits;

  let equivalenceStatus = 'missing_notification';
  let equivalenceReasons = [];
  let sourceEvaluation = null;
  let ceilingAnalysis = null;
  let janAushadhiReference = null;

  if (notification && isObject(notification)) {
    sourceEvaluation = evaluateSourceStatus(notification.source, {
      now,
      freshnessDays: notification.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
      effectiveTo: notification.effectiveTo,
    });

    const userSalt = normalizeToken(safeInput.saltName);
    const userStrength = normalizeToken(safeInput.strength);
    const userDosageForm = normalizeToken(safeInput.dosageForm);
    const userCombination = normalizeToken(safeInput.combinationType);

    if (userSalt && userSalt !== normalizeToken(notification.saltName)) {
      equivalenceReasons.push(`Salt differs ("${safeInput.saltName}" vs "${notification.saltName}").`);
    }
    if (userStrength && userStrength !== normalizeToken(notification.strength)) {
      equivalenceReasons.push(`Strength differs ("${safeInput.strength}" vs "${notification.strength}").`);
    }
    if (userDosageForm && userDosageForm !== normalizeToken(notification.dosageForm)) {
      equivalenceReasons.push(`Dosage form differs ("${safeInput.dosageForm}" vs "${notification.dosageForm}").`);
    }
    if (userCombination && userCombination !== normalizeToken(notification.combinationType)) {
      equivalenceReasons.push(`Combination type differs ("${safeInput.combinationType}" vs "${notification.combinationType}").`);
    }

    if (equivalenceReasons.length > 0) {
      equivalenceStatus = 'mismatch_do_not_compare';
    } else if (notification.dataStatus === 'missing' || notification.dataStatus === 'unavailable') {
      equivalenceStatus = 'unavailable_or_unverified';
      equivalenceReasons.push(`Selected source record status is "${notification.dataStatus}". Do not assume ceiling exemption or coverage.`);
    } else {
      equivalenceStatus = 'exact_match';
    }

    if (
      equivalenceStatus === 'exact_match' &&
      notification.isScheduledNlem &&
      Number.isFinite(notification.ceilingPricePerUnitExclGst)
    ) {
      const gst = Number(notification.gstRatePercent ?? 0);
      const ceilingPerUnitInclGst = round2(notification.ceilingPricePerUnitExclGst * (1 + gst / 100));
      const ceilingForPrintedPackInclGst = round2(ceilingPerUnitInclGst * printedPackUnits);
      const ceilingForPurchasedUnitsInclGst = round2(ceilingPerUnitInclGst * purchasedUnits);
      const packMrpExceedsCeiling = printedPackMrp > ceilingForPrintedPackInclGst + 0.01;
      const packMrpExcessAmount = round2(Math.max(0, printedPackMrp - ceilingForPrintedPackInclGst));

      ceilingAnalysis = {
        soNumber: notification.soNumber,
        ceilingPricePerUnitExclGst: notification.ceilingPricePerUnitExclGst,
        gstRatePercent: gst,
        ceilingPerUnitInclGst,
        ceilingForPrintedPackInclGst,
        ceilingForPurchasedUnitsInclGst,
        packMrpExceedsCeiling,
        packMrpExcessAmount,
        packNormalizationNote:
          printedPackUnits !== notification.packSizeUnits
            ? `Normalized per unit across pack sizes (entered ${printedPackUnits}-unit pack vs notified ${notification.packSizeUnits}-unit reference).`
            : `Matched ${printedPackUnits}-unit pack size directly.`,
      };
    }

    if (
      equivalenceStatus === 'exact_match' &&
      Number.isFinite(notification.janAushadhiPackMrpInclGst) &&
      Number.isFinite(notification.janAushadhiPackUnits) &&
      notification.janAushadhiPackUnits > 0
    ) {
      janAushadhiReference = {
        packMrpInclGst: notification.janAushadhiPackMrpInclGst,
        packUnits: notification.janAushadhiPackUnits,
        perUnitInclGst: round2(notification.janAushadhiPackMrpInclGst / notification.janAushadhiPackUnits),
        informationalNote:
          'Public procurement generic benchmark for price awareness only. Does not recommend switching brands without your prescribing doctor.',
      };
    }
  }

  let primaryScenario = 'no_arithmetic_overcharge_detected';
  if (mrpTamperedOrMissing) {
    primaryScenario = 'tampered_or_missing_mrp';
  } else if (extraTaxAddedOnTopOfMrp && billedAbovePrintedMrp) {
    primaryScenario = 'gst_added_on_mrp';
  } else if (billedAbovePrintedMrp && isCutStripOrLoosePurchase) {
    primaryScenario = 'cut_strip_pro_rata_error';
  } else if (billedAbovePrintedMrp) {
    primaryScenario = 'overcharge_above_mrp';
  } else if (ceilingAnalysis?.packMrpExceedsCeiling) {
    primaryScenario = 'above_nppa_ceiling';
  }

  const verificationWarning =
    sourceEvaluation && !sourceEvaluation.isCurrent
      ? sourceEvaluation.warning
      : notification?.dataStatus === 'conflicting'
        ? 'Conflicting official rules or prices detected for this entry. Confirm directly on Pharma Sahi Daam.'
        : null;

  return {
    ok: true,
    equivalenceStatus,
    equivalenceReasons,
    printedPackMrp,
    printedPackUnits,
    purchasedUnits,
    isCutStripOrLoosePurchase,
    printedPerUnitMrp,
    expectedProRataMrp,
    amountCharged,
    billedAbovePrintedMrp,
    retailExcessOverMrp,
    extraTaxAddedOnTopOfMrp,
    mrpTamperedOrMissing,
    ceilingAnalysis,
    janAushadhiReference,
    primaryScenario,
    sourceEvaluation,
    verificationWarning,
    jurisdictionLabel: notification ? getApplicabilityLabel(notification) : 'Unselected',
    schemeYear: notification?.schemeYear || 'Unspecified',
    effectiveFrom: notification?.effectiveFrom || null,
    effectiveTo: notification?.effectiveTo || null,
    clinicalAdviceRefused: clinicalScan.refused,
    clinicalBoundaryReasons: clinicalScan.reasons,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    outcomeGuaranteed: false,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
  };
}

/**
 * Resolves duplicates, supersession (`corrects`) chains, expired records, stale/broken
 * sources, missing/unavailable records, and cross-source rule conflicts cleanly.
 */
export function buildMedicineBoardSnapshot(
  { authorities = [], notifications = [] } = {},
  { now = Date.now() } = {}
) {
  const validAuthorities = [];
  const invalidRecords = [];
  const duplicateRecords = [];
  const seenAuthorityIds = new Set();

  for (const auth of Array.isArray(authorities) ? authorities : []) {
    if (!isObject(auth) || !text(auth.id)) {
      invalidRecords.push({ kind: 'authority', id: auth?.id || 'unknown', errors: ['Invalid authority object'] });
      continue;
    }
    if (seenAuthorityIds.has(auth.id)) {
      duplicateRecords.push({ kind: 'authority', id: auth.id, reason: 'duplicate_id' });
      continue;
    }
    seenAuthorityIds.add(auth.id);
    const errs = validateAuthorityServiceRecord(auth, { now });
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
    });
  }

  const validNotifications = [];
  const seenNotificationIds = new Map();
  const seenCompositeKeys = new Map();

  for (const note of Array.isArray(notifications) ? notifications : []) {
    if (!isObject(note) || !text(note.id)) {
      invalidRecords.push({ kind: 'notification', id: note?.id || 'unknown', errors: ['Invalid notification object'] });
      continue;
    }
    if (seenNotificationIds.has(note.id)) {
      const prior = seenNotificationIds.get(note.id);
      const isSamePayload = JSON.stringify(prior) === JSON.stringify(note);
      duplicateRecords.push({
        kind: 'notification',
        id: note.id,
        reason: isSamePayload ? 'exact_duplicate_id' : 'conflicting_duplicate_id',
      });
      continue;
    }
    seenNotificationIds.set(note.id, note);

    const errs = validatePriceNotificationRecord(note, { now });
    if (errs.length > 0) {
      invalidRecords.push({ kind: 'notification', id: note.id, errors: errs });
      continue;
    }

    const compositeKey = `${note.formulationKey}|${getApplicabilityLabel(note)}|${note.effectiveFrom}|${note.revision}`;
    if (seenCompositeKeys.has(compositeKey)) {
      duplicateRecords.push({
        kind: 'notification',
        id: note.id,
        duplicateOf: seenCompositeKeys.get(compositeKey),
        reason: 'duplicate_formulation_jurisdiction_window',
      });
      continue;
    }
    seenCompositeKeys.set(compositeKey, note.id);

    const sourceEvaluation = evaluateSourceStatus(note.source, {
      now,
      freshnessDays: note.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
      effectiveTo: note.effectiveTo,
    });

    validNotifications.push({
      ...note,
      jurisdictionLabel: getApplicabilityLabel(note),
      jurisdictionDetails: getApplicabilityDetails(note),
      sourceEvaluation,
      stale: sourceEvaluation.status === 'stale',
      unavailable: note.dataStatus === 'unavailable' || sourceEvaluation.status === 'broken_link',
      isChangedNotice: Boolean(note.corrects),
    });
  }

  // Resolve supersession (`corrects`) chains and expiry
  const supersededIds = new Set(validNotifications.map((n) => n.corrects).filter(Boolean));
  const currentNotifications = [];
  const archivedNotifications = [];

  for (const note of validNotifications) {
    if (supersededIds.has(note.id)) {
      archivedNotifications.push({ ...note, archivedBecause: 'corrected' });
    } else if (note.sourceEvaluation.status === 'expired') {
      archivedNotifications.push({ ...note, archivedBecause: 'expired' });
    } else {
      currentNotifications.push(note);
    }
  }

  // Detect active cross-source rule/price conflicts and duplicate-conflicts
  const conflicts = [];
  const byFormulationAndJurisdiction = new Map();
  for (const note of currentNotifications) {
    const key = `${note.formulationKey}|${note.jurisdictionLabel}`;
    const bucket = byFormulationAndJurisdiction.get(key) || [];
    bucket.push(note);
    byFormulationAndJurisdiction.set(key, bucket);
  }

  for (const [key, group] of byFormulationAndJurisdiction.entries()) {
    if (group.length > 1) {
      const prices = new Set(group.map((g) => String(g.ceilingPricePerUnitExclGst)));
      const gstRates = new Set(group.map((g) => String(g.gstRatePercent)));
      const scheduledFlags = new Set(group.map((g) => String(g.isScheduledNlem)));
      if (prices.size > 1 || gstRates.size > 1 || scheduledFlags.size > 1) {
        conflicts.push({
          id: `conflict-${key}`,
          type: 'price_or_schedule_conflict',
          key,
          jurisdictionLabel: group[0].jurisdictionLabel,
          formulationKey: group[0].formulationKey,
          recordIds: group.map((g) => g.id),
          summary: `Conflicting official price/GST/scheduled figures across ${group.map((g) => g.soNumber || g.id).join(' vs ')}. Confirm directly on Pharma Sahi Daam.`,
        });
      }
    }
    for (const note of group) {
      if (note.dataStatus === 'conflicting' && !conflicts.some((c) => c.recordIds.includes(note.id))) {
        conflicts.push({
          id: `flagged-${note.id}`,
          type: 'source_flagged_conflict',
          key,
          jurisdictionLabel: note.jurisdictionLabel,
          formulationKey: note.formulationKey,
          recordIds: [note.id],
          summary: note.conflictNote || 'Source notice contains unresolved contradiction across portals.',
        });
      }
    }
  }

  for (const dup of duplicateRecords) {
    if (dup.reason === 'conflicting_duplicate_id') {
      conflicts.push({
        id: `dup-conflict-${dup.id}`,
        type: 'conflicting_duplicate',
        key: dup.id,
        jurisdictionLabel: 'Multiple / Unresolved',
        formulationKey: dup.id,
        recordIds: [dup.id],
        summary: `Duplicate record ID "${dup.id}" appeared with conflicting values; duplicate withheld for maintainer review.`,
      });
    }
  }

  return {
    authorities: validAuthorities,
    currentNotifications,
    archivedNotifications,
    duplicateRecords,
    invalidRecords,
    conflicts,
    correctionLedger: buildAuditableCorrectionLedger(validNotifications, []),
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    officialVsReportedNotice: OFFICIAL_VS_REPORTED_NOTICE,
  };
}

/**
 * Builds an auditable correction history from notification revisions/supersessions
 * and human-verification decisions.
 */
export function buildAuditableCorrectionLedger(notifications = [], moderationEvents = []) {
  const entries = [];
  for (const n of Array.isArray(notifications) ? notifications : []) {
    entries.push({
      id: `notif-${n.id}-r${n.revision || 1}`,
      timestamp: n.source?.verifiedAt || `${n.effectiveFrom}T00:00:00Z`,
      actor: n.source?.issuingAuthority || n.authorityName || 'Official Authority',
      action: n.corrects ? 'notice_updated_superseded' : 'official_notice_verified',
      recordId: n.id,
      jurisdictionLabel: n.jurisdictionLabel || getApplicabilityLabel(n),
      schemeYear: n.schemeYear || '2026',
      previousRef: n.corrects || null,
      summary: n.changeSummary || `${n.saltName} ${n.strength} (${n.soNumber || n.id})`,
      sourceUrl: n.source?.sourceUrl || null,
    });
  }
  for (const ev of Array.isArray(moderationEvents) ? moderationEvents : []) {
    entries.push({
      id: ev.id || `mod-${ev.recordId}-${ev.timestamp}`,
      timestamp: ev.timestamp,
      actor: ev.reviewerId || 'moderator',
      action: `review_${ev.nextStatus || ev.status || 'updated'}`,
      recordId: ev.recordId || ev.id,
      jurisdictionLabel: ev.jurisdictionLabel || 'Reported Jurisdiction',
      schemeYear: ev.schemeYear || '2026',
      previousRef: ev.previousStatus || 'pending_review',
      summary: sanitizePlainText(ev.reason || 'Human verification decision recorded', { max: 240 }),
      sourceUrl: ev.sourceUrl || null,
    });
  }
  return entries.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
}

/**
 * Builds privacy-safe public aggregates by jurisdiction & category, suppressing counts < 5.
 */
export function buildAvailabilityGapSummary(reports = [], { suppressBelow = SUPPRESSION_THRESHOLD } = {}) {
  const buckets = new Map();
  let pendingCount = 0;

  for (const item of Array.isArray(reports) ? reports : []) {
    if (item?.status === 'pending_review') pendingCount += 1;
    const jurisdictionLabel = text(item?.jurisdictionLabel) || 'Unspecified jurisdiction';
    const category = text(item?.category) || 'general_correction';
    const key = `${jurisdictionLabel}|${category}`;
    const bucket = buckets.get(key) || { jurisdictionLabel, category, count: 0 };
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  let suppressedBuckets = 0;
  const aggregates = Array.from(buckets.values()).map((entry) => {
    const suppressed = entry.count < suppressBelow;
    if (suppressed) suppressedBuckets += 1;
    return {
      jurisdictionLabel: entry.jurisdictionLabel,
      category: entry.category,
      suppressed,
      countDisplay: suppressed ? `fewer than ${suppressBelow}` : String(entry.count),
      originLabel: 'Unverified user report aggregate (not official verification)',
    };
  });

  return {
    totalReports: Array.isArray(reports) ? reports.length : 0,
    pendingCount,
    suppressBelow,
    suppressedBuckets,
    aggregates,
    disclaimer: `Citizen-reported observations only. Counts under ${suppressBelow} are suppressed for privacy.`,
  };
}

/**
 * Builds a sanitized, plain-text printable evidence & request summary.
 * Leaves sensitive bill/pharmacy/batch fields as offline fill-in blanks.
 */
export function buildPrintableEvidenceSummary({
  notification = null,
  comparison = null,
  progress = {},
  checklistItems = [],
  notes = '',
} = {}) {
  const safeNotes = minimizeForExternal(sanitizePlainText(notes || '', { max: 800 }));
  const completedIds = new Set(Array.isArray(progress.completedChecklistIds) ? progress.completedChecklistIds : []);
  const checkedItems = checklistItems.filter((item) => completedIds.has(item.id));
  const pendingItems = checklistItems.filter((item) => !completedIds.has(item.id));

  const lines = [
    'CIVIC HELP SETU — MEDICINE PRICE-CONTROL & ESSENTIAL DRUG EVIDENCE SUMMARY',
    '========================================================================',
    `Generated: ${new Date().toISOString().slice(0, 10)} (Citizen-prepared local summary)`,
    `Disclaimer: ${NON_GUARANTEE_NOTICE}`,
    `Clinical Guardrail: ${NON_CLINICAL_NOTICE}`,
    '',
    '1. JURISDICTION, SCHEME YEAR & OFFICIAL SOURCE PROVENANCE',
    `   Jurisdiction: ${notification ? getApplicabilityLabel(notification) : progress.jurisdictionLabel || 'Unspecified'}`,
    `   Scheme / Notification Year: ${notification?.schemeYear || 'Unspecified'}`,
    `   Effective Window: ${notification?.effectiveFrom || 'N/A'} to ${notification?.effectiveTo || 'Ongoing / Until Superseded'}`,
    `   Issuing Authority: ${notification?.source?.issuingAuthority || notification?.authorityName || 'Confirm from official portal'}`,
    `   Gazette / Order Ref: ${notification?.soNumber || 'N/A'} (Revision ${notification?.revision || 1})`,
    `   Official Source URL: ${notification?.source?.sourceUrl || 'https://nppaipdms.gov.in/'}`,
    `   Source Verified At: ${notification?.source?.verifiedAt || 'Unverified'}`,
    '',
    '2. MEDICINE FORMULATION & PRICE COMPARISON SNAPSHOT',
    `   Generic Composition (INN): ${notification ? `${notification.saltName} ${notification.strength} (${notification.dosageForm})` : 'Not selected'}`,
  ];

  if (comparison?.ok) {
    lines.push(
      `   Equivalence Status: ${comparison.equivalenceStatus}`,
      `   Printed Pack MRP (incl. all taxes): Rs. ${comparison.printedPackMrp} for ${comparison.printedPackUnits} unit(s) (Rs. ${comparison.printedPerUnitMrp}/unit)`,
      `   Expected Pro-Rata MRP for ${comparison.purchasedUnits} unit(s): Rs. ${comparison.expectedProRataMrp}`,
      `   Amount Charged: Rs. ${comparison.amountCharged} (Excess over printed pro-rata MRP: Rs. ${comparison.retailExcessOverMrp})`,
      `   Observed Discrepancy Type: ${comparison.primaryScenario}`
    );
    if (comparison.ceilingAnalysis) {
      lines.push(
        `   NPPA Ceiling (excl. GST): Rs. ${comparison.ceilingAnalysis.ceilingPricePerUnitExclGst}/unit + ${comparison.ceilingAnalysis.gstRatePercent}% GST = Rs. ${comparison.ceilingAnalysis.ceilingPerUnitInclGst}/unit (Pack ceiling: Rs. ${comparison.ceilingAnalysis.ceilingForPrintedPackInclGst})`
      );
    }
  } else {
    lines.push('   Price Comparison: Not calculated in this draft.');
  }

  lines.push(
    '',
    '3. OFFLINE EVIDENCE FIELDS (FILL BY HAND OR LOCALLY BEFORE OFFICIAL FILING)',
    '   Pharmacy / Hospital Store Name & Drug Licence No.: [FILL OFFLINE]',
    '   Bill / Invoice Number & Date: [FILL OFFLINE]',
    '   Batch Number, Mfg. Date & Expiry Date (from pack): [FILL OFFLINE]',
    '',
    `4. PROGRESS & DOCUMENT CHECKLIST (Stage: ${progress.stage || 'verify_label_and_batch'} | Status: ${progress.status || 'not_started'})`,
    `   Completed items (${checkedItems.length}):`,
    ...(checkedItems.length ? checkedItems.map((i) => `   [x] ${i.title}`) : ['   (none checked yet)']),
    `   Remaining items (${pendingItems.length}):`,
    ...(pendingItems.length ? pendingItems.map((i) => `   [ ] ${i.title}`) : ['   (all items checked)']),
    '',
    '5. SANITIZED CITIZEN NOTES (NO PII / NO OTPs / NO CLINICAL ADVICE)',
    `   ${safeNotes || 'None entered.'}`,
    '',
    '6. OFFICIAL EXTERNAL FILING & HELPLINE CHANNELS',
    '   - NPPA Pharma Jan Samadhan / Pharma Sahi Daam: https://nppaipdms.gov.in/ | Toll-Free: 1800-111-255',
    '   - National Consumer Helpline (NCH): https://consumerhelpline.gov.in/ | Helpline: 1915',
    '   - CDSCO / State Drug Control (tampered MRP / missing batch): https://cdsco.gov.in/',
    `   - Note: ${redactPersonalData('Civic Help Setu never submits complaints or guarantees outcomes on your behalf.')}`
  );

  return lines.join('\n');
}

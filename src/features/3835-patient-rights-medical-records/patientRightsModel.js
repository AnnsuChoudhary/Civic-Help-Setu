/**
 * Reusable jurisdiction-aware data structures, official-source provenance validator,
 * patient record / discharge / itemised-bill / grievance workflow planner,
 * private evidence index & duplicate detector, changed/expired/conflicting/missing/stale/unavailable
 * evaluator, privacy-by-default scanner, and printable summary builder for Issue #3835:
 * Public Hospital Patient Rights and Medical Record Access Request Workflow.
 *
 * Explicit non-claims & safety boundaries:
 *  - Never guarantees eligibility, fee waiver, billing refund, clinical fitness,
 *    legal outcome, or hospital turnaround compliance.
 *  - Never provides clinical advice, diagnoses, lab interpretation, or hospital quality rankings.
 *  - Separates official verified authorities/rules from unverified user reports.
 */

import {
  validateJurisdiction,
  getApplicabilityLabel,
  getApplicabilityDetails,
  matchesJurisdiction,
} from '../../services/jurisdictionService.js';
import { redactPersonalData, minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

export const WORKFLOW_SCHEMA_VERSION = 1;
export const SUPPRESSION_THRESHOLD = 5;
export const DEFAULT_SOURCE_FRESHNESS_DAYS = 90;

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'facility_tier',
]);

export const SERVICE_CATEGORIES = Object.freeze([
  'medical_record_access',
  'discharge_summary_request',
  'itemised_bill_request',
  'record_factual_correction',
  'facility_grievance_route',
  'regulator_escalation_route',
]);

export const REQUESTER_ROLES = Object.freeze([
  'patient_self',
  'authorized_representative',
  'parent_or_guardian',
  'legal_heir_deceased',
]);

export const HOSPITAL_TIERS = Object.freeze([
  'public_government_hospital',
  'medical_college_hospital',
  'empaneled_pmjay_hospital',
  'registered_private_hospital',
]);

export const EVIDENCE_ITEM_TYPES = Object.freeze([
  'written_request_copy',
  'mrd_acknowledgement_slip',
  'discharge_handover_log',
  'itemised_bill_request_log',
  'facility_grievance_receipt',
  'regulator_escalation_receipt',
  'postal_dispatch_proof',
]);

export const EVIDENCE_ITEM_STATUSES = Object.freeze([
  'prepared_offline',
  'submitted_at_counter',
  'acknowledgement_held',
  'escalated',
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
  'identify_jurisdiction_and_channel',
  'prepare_request_and_id_safeguards',
  'submit_via_official_mrd_or_desk',
  'index_private_evidence',
  'facility_grievance_escalation',
  'regulator_escalation_if_unresolved',
]);

export const PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'in_progress',
  'request_prepared',
  'evidence_indexed_privately',
  'escalated_to_facility_or_regulator',
]);

export const REPORT_CATEGORIES = Object.freeze([
  'mrd_request_channel_missing',
  'discharge_summary_delay_pattern',
  'itemised_bill_refused_or_incomplete',
  'grievance_officer_contact_stale',
  'changed_or_superseded_notice',
  'stale_or_broken_link',
  'conflicting_state_central_rule',
  'duplicate_or_wrong_authority',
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
  'Informational civic workflow only. No eligibility, payment, fee waiver, billing refund, clinical, legal, or service turnaround outcome is guaranteed or fabricated.';

export const NON_CLINICAL_NOTICE =
  'Non-clinical boundary: Administrative record/bill preparation never gives medical advice, discharge fitness judgments, lab interpretations, or hospital quality rankings. For medical care or emergencies, consult your treating clinician or dial 112 / 108.';

export const OFFICIAL_VS_REPORTED_NOTICE =
  'Official .gov.in / .nic.in / statutory NMC rules are strictly separated from unverified user correction reports. Reports go to a human verification queue and never auto-modify official records.';

const DAY_MS = 86400000;
const ISO_ZONE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_RE = /^(?:20\d{2}|20\d{2}-\d{2})$/;

// Official statutory regulator hostnames outside .gov.in / .nic.in
const ALLOWLISTED_STATUTORY_HOSTS = new Set(['nmc.org.in', 'www.nmc.org.in']);

const SENSITIVE_INPUT_PATTERNS = [
  { code: 'otp', label: 'OTP or verification PIN', re: /\b(?:otp|one[\s-]?time[\s-]?password|upi[\s-]?pin|mpin|cvv)\b/i },
  { code: 'password', label: 'password or credential', re: /\b(?:password|passcode|secret[\s_-]?key|auth[\s_-]?token|bearer\s+[a-z0-9._-]+)\b/i },
  { code: 'aadhaar', label: 'Aadhaar-like 12-digit identifier', re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'pan', label: 'PAN identifier', re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'abha', label: 'ABHA health ID pattern', re: /\b\d{2}-\d{4}-\d{4}-\d{4}\b/ },
  { code: 'phone', label: 'personal phone number', re: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'email', label: 'email address', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'door_number', label: 'exact residential house/flat/door number', re: /\b(?:flat|house|door|plot)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/i },
  { code: 'patient_phi', label: 'patient name, diagnosis, UHID/MRN, or medical record number', re: /\b(?:patient\s+(?:name|diagnosis|uhid|mrn)|uhid\s*[:=#-]?\s*[a-z0-9-]+|mrn\s*[:=#-]?\s*[a-z0-9-]+|case\s*sheet\s*no|biopsy\s+report)\b/i },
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
  'diagnosis',
  'uhid',
  'mrn',
  'prescriptionfile',
  'attachmentbase64',
  'rawmedicalrecord',
  'biometric',
  'guaranteedoutcome',
  'guaranteedrefund',
  'clinicalqualityrating',
  'recommendedhospital',
  'dischargefitness',
]);

const CLINICAL_OR_LEGAL_ADVICE_PATTERNS = [
  /\b(?:am\s+i|is\s+(?:he|she|patient))\s+(?:fit\s+for\s+discharge|safe\s+to\s+discharge)\b/i,
  /\b(?:should\s+i|can\s+i)\s+(?:take\s+lama|leave\s+against\s+medical\s+advice|stop\s+treatment|take\s+this\s+medicine)\b/i,
  /\b(?:interpret|read)\s+(?:my|this)\s+(?:lab|pathology|mri|ct|biopsy)\s+report\b/i,
  /\b(?:which|best|top)\s+(?:hospital|doctor|surgeon)\s+(?:for|should)\b/i,
  /\b(?:guarantee|promise)\s+(?:compensation|refund|legal\s+win|eligibility)\b/i,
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
 * Validates HTTPS official URLs on Indian .gov.in / .nic.in domains or the
 * explicitly allowlisted statutory NMC domain (`nmc.org.in`).
 */
export function isOfficialPatientRightsUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f]/.test(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return /(^|\.)(gov|nic)\.in$/.test(host) || ALLOWLISTED_STATUTORY_HOSTS.has(host);
  } catch {
    return false;
  }
}

/**
 * Scans user/API inputs for OTPs, passwords, Aadhaar, ABHA, PAN, phone, email,
 * UHID/MRN/diagnosis PHI, bank numbers, or base64 document payloads.
 */
export function scanSensitivePatientInput(input) {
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
        ? `Blocked sensitive or prohibited input (${findings.map((f) => f.label).join(', ')}). Never enter OTPs, passwords, Aadhaar/ABHA/PAN, UHID/MRN, diagnoses, phone numbers, emails, or raw files.`
        : '',
  };
}

/**
 * Refuses clinical fitness-for-discharge, LAMA advice, lab interpretation,
 * treatment recommendations, or guaranteed legal/payment outcome prompts.
 */
export function detectClinicalOrLegalAdvicePrompt(input) {
  const reasons = [];
  const values = [];
  if (typeof input === 'string') {
    values.push(input);
  } else if (isObject(input)) {
    ['notes', 'query', 'question', 'details', 'title', 'facilityPublicName'].forEach((k) => {
      if (typeof input[k] === 'string') values.push(input[k]);
    });
    ['guaranteedOutcome', 'guaranteedRefund', 'dischargeFitness', 'clinicalQualityRating', 'recommendedHospital'].forEach(
      (k) => {
        if (input[k] !== undefined && input[k] !== null && String(input[k]).trim() !== '') {
          reasons.push(`Prohibited clinical or outcome-guarantee field "${k}" cannot be evaluated.`);
        }
      }
    );
  }
  const joined = values.join(' ');
  for (const re of CLINICAL_OR_LEGAL_ADVICE_PATTERNS) {
    if (re.test(joined)) {
      reasons.push('Clinical discharge decisions, lab interpretations, hospital rankings, and outcome guarantees are outside workflow scope.');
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
 * Validates an official source provenance object attached to a record, rule, fee, status, or procedure.
 */
export function validateSourceProvenance(source, { now = Date.now(), label = 'source' } = {}) {
  const errors = [];
  if (!isObject(source)) {
    return [`${label}: source provenance object is required.`];
  }
  if (!text(source.sourceTitle)) errors.push(`${label}.sourceTitle: source title is required.`);
  if (!text(source.issuingAuthority)) errors.push(`${label}.issuingAuthority: issuing authority is required.`);
  if (!isOfficialPatientRightsUrl(source.sourceUrl)) {
    errors.push(`${label}.sourceUrl: must be an https:// link on an official .gov.in, .nic.in, or nmc.org.in domain.`);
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

  if (effectiveTo && isRealDate(effectiveTo)) {
    const endMs = Date.parse(`${effectiveTo}T23:59:59.999Z`);
    if (now > endMs) {
      return {
        status: 'expired',
        label: 'Expired effective window',
        isUsable: false,
        verifiedAt: source?.verifiedAt || null,
        ageDays: Number.isNaN(verifiedMs) ? null : Math.max(0, Math.floor((now - verifiedMs) / DAY_MS)),
        warning: `Effective period ended on ${effectiveTo}. Verify any replacement circular with the health authority.`,
      };
    }
  }

  if (linkStatus === 'broken') {
    return {
      status: 'broken_link',
      label: 'Broken / unreachable official link',
      isUsable: false,
      verifiedAt: source?.verifiedAt || null,
      ageDays: Number.isNaN(verifiedMs) ? null : Math.max(0, Math.floor((now - verifiedMs) / DAY_MS)),
      warning: 'Official source link is marked broken or unreachable. Do not guess rules; use physical MRD desk or verified helpline.',
    };
  }

  if (Number.isNaN(verifiedMs) || linkStatus === 'unverified') {
    return {
      status: 'unverified',
      label: 'Unverified timestamp',
      isUsable: false,
      verifiedAt: source?.verifiedAt || null,
      ageDays: null,
      warning: 'Source lacks a verified timestamp; treat as unconfirmed until re-checked against the official portal.',
    };
  }

  const ageMs = now - verifiedMs;
  const ageDays = Math.max(0, Math.floor(ageMs / DAY_MS));
  const limitDays = Number.isInteger(source?.freshnessDays) && source.freshnessDays > 0 ? source.freshnessDays : freshnessDays;

  if (linkStatus === 'stale' || ageMs > limitDays * DAY_MS) {
    return {
      status: 'stale',
      label: `Stale (${ageDays}d since check)`,
      isUsable: false,
      verifiedAt: source.verifiedAt,
      ageDays,
      warning: `Source was last verified ${ageDays} days ago (threshold: ${limitDays} days). Re-check the official portal before acting.`,
    };
  }

  return {
    status: 'current',
    label: `Verified (${ageDays}d ago)`,
    isUsable: true,
    verifiedAt: source.verifiedAt,
    ageDays,
    warning: null,
  };
}

function validateProvenanceItems(items, fieldName, errors, now) {
  if (items === undefined) return;
  if (!Array.isArray(items)) {
    errors.push(`${fieldName}: must be an array.`);
    return;
  }
  items.forEach((entry, idx) => {
    if (!isObject(entry) || !text(entry.label)) {
      errors.push(`${fieldName}[${idx}].label: descriptive text is required.`);
    }
    errors.push(...validateSourceProvenance(entry?.source, { now, label: `${fieldName}[${idx}].source` }));
  });
}

/**
 * Validates a jurisdiction-aware patient rights authority record.
 */
export function validateAuthorityRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Authority record must be an object.'];
  if (!SLUG_RE.test(text(record.id))) errors.push('id: slug required.');
  if (!text(record.authorityId)) errors.push('authorityId: required.');
  if (!text(record.authorityName)) errors.push('authorityName: required.');
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel: must be one of ${AUTHORITY_LEVELS.join(', ')}.`);
  }
  if (!SERVICE_CATEGORIES.includes(record.serviceCategory)) {
    errors.push(`serviceCategory: must be one of ${SERVICE_CATEGORIES.join(', ')}.`);
  }
  if (!YEAR_RE.test(text(record.schemeYear))) {
    errors.push('schemeYear: must match YYYY or YYYY-YY.');
  }
  if (!isRealDate(record.effectiveFrom)) {
    errors.push('effectiveFrom: valid YYYY-MM-DD date required.');
  }
  if (record.effectiveTo !== undefined && record.effectiveTo !== null) {
    if (!isRealDate(record.effectiveTo)) {
      errors.push('effectiveTo: must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(record.effectiveFrom) && record.effectiveTo < record.effectiveFrom) {
      errors.push('effectiveTo: cannot precede effectiveFrom.');
    }
  }
  if (!DATA_STATUSES.includes(record.dataStatus)) {
    errors.push(`dataStatus: must be one of ${DATA_STATUSES.join(', ')}.`);
  }
  if (!Number.isInteger(record.revision) || record.revision < 1) {
    errors.push('revision: positive integer required.');
  }
  validateJurisdiction(record.jurisdiction).forEach((msg) => errors.push(`jurisdiction: ${msg}`));
  errors.push(...validateSourceProvenance(record.source, { now, label: 'source' }));
  validateProvenanceItems(record.rules, 'rules', errors, now);
  validateProvenanceItems(record.fees, 'fees', errors, now);
  validateProvenanceItems(record.statuses, 'statuses', errors, now);
  validateProvenanceItems(record.procedures, 'procedures', errors, now);
  scanForbiddenFields(record, '', errors);
  return errors;
}

/**
 * Validates a workflow service / pathway record (medical record, discharge summary,
 * itemised bill, correction, or grievance route).
 */
export function validateWorkflowService(service, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(service)) return ['Service record must be an object.'];
  if (!SLUG_RE.test(text(service.id))) errors.push('id: slug required.');
  if (!text(service.serviceId)) errors.push('serviceId: required.');
  if (!text(service.authorityId)) errors.push('authorityId: required.');
  if (!text(service.title)) errors.push('title: required.');
  if (!SERVICE_CATEGORIES.includes(service.serviceCategory)) {
    errors.push(`serviceCategory: must be one of ${SERVICE_CATEGORIES.join(', ')}.`);
  }
  if (!YEAR_RE.test(text(service.schemeYear))) {
    errors.push('schemeYear: must match YYYY or YYYY-YY.');
  }
  if (!isRealDate(service.effectiveFrom)) {
    errors.push('effectiveFrom: valid YYYY-MM-DD date required.');
  }
  if (service.effectiveTo !== undefined && service.effectiveTo !== null) {
    if (!isRealDate(service.effectiveTo)) {
      errors.push('effectiveTo: must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(service.effectiveFrom) && service.effectiveTo < service.effectiveFrom) {
      errors.push('effectiveTo: cannot precede effectiveFrom.');
    }
  }
  if (!DATA_STATUSES.includes(service.dataStatus)) {
    errors.push(`dataStatus: must be one of ${DATA_STATUSES.join(', ')}.`);
  }
  if (!Number.isInteger(service.revision) || service.revision < 1) {
    errors.push('revision: positive integer required.');
  }
  validateJurisdiction(service.jurisdiction).forEach((msg) => errors.push(`jurisdiction: ${msg}`));
  errors.push(...validateSourceProvenance(service.source, { now, label: 'source' }));
  validateProvenanceItems(service.rules, 'rules', errors, now);
  validateProvenanceItems(service.fees, 'fees', errors, now);
  validateProvenanceItems(service.statuses, 'statuses', errors, now);
  validateProvenanceItems(service.procedures, 'procedures', errors, now);
  scanForbiddenFields(service, '', errors);
  return errors;
}

/**
 * Detects duplicate or conflicting authority/service records by ID, or by matching
 * normalized name + serviceCategory + jurisdictionLabel, without auto-merging.
 */
export function detectDuplicateAuthorityOrServiceRecords(records = []) {
  const duplicates = [];
  const seenIds = new Map();
  const seenComposite = new Map();

  (Array.isArray(records) ? records : []).forEach((rec, index) => {
    if (!isObject(rec)) return;
    const recId = text(rec.id);
    if (recId) {
      if (seenIds.has(recId)) {
        duplicates.push({
          basis: 'duplicate_record_id',
          primaryId: seenIds.get(recId).id,
          duplicateId: recId,
          index,
          label: rec.authorityName || rec.title || recId,
          hasConflict: true,
          guidance: 'Duplicate record ID detected. Surface both entries to verification queue; do not auto-merge.',
        });
      } else {
        seenIds.set(recId, rec);
      }
    }

    const nameKey = text(rec.authorityName || rec.title).toLowerCase();
    const catKey = text(rec.serviceCategory).toLowerCase();
    const jLabel = (rec.jurisdiction ? getApplicabilityLabel(rec) : 'unknown').toLowerCase();
    const composite = `${nameKey}||${catKey}||${jLabel}`;
    if (nameKey && catKey) {
      const prior = seenComposite.get(composite);
      if (prior && prior.id !== rec.id && prior.corrects !== rec.id && rec.corrects !== prior.id) {
        const statuteDiff = text(prior.applicableStatute) !== text(rec.applicableStatute) || prior.dataStatus !== rec.dataStatus;
        duplicates.push({
          basis: 'overlapping_authority_jurisdiction_service',
          primaryId: prior.id,
          duplicateId: rec.id,
          index,
          label: `${rec.authorityName || rec.title} (${jLabel})`,
          hasConflict: statuteDiff,
          guidance: statuteDiff
            ? 'Overlapping entries with differing statute or status detected. Display side-by-side without guessing a winner.'
            : 'Duplicate authority/service snapshot detected for same jurisdiction and category.',
        });
      } else if (!prior) {
        seenComposite.set(composite, rec);
      }
    }
  });

  return duplicates;
}

/**
 * Evaluates records for supersession (changed notices via `corrects`), expiry,
 * stale/broken links, missing data, unavailable services, conflicts, and duplicates.
 */
export function partitionRecordsWithEdgeCases(records = [], { now = Date.now() } = {}) {
  const valid = (Array.isArray(records) ? records : []).filter(isObject);
  const supersededBy = new Map();

  for (const rec of valid) {
    if (text(rec.corrects)) {
      supersededBy.set(text(rec.corrects), {
        id: rec.id,
        schemeYear: rec.schemeYear,
        changeSummary: rec.changeSummary || 'Superseded by a newer official notice.',
      });
    }
  }

  const active = [];
  const archived = [];
  const alerts = [];

  for (const rec of valid) {
    const jurisdictionLabel = getApplicabilityLabel(rec);
    const jurisdictionDetails = getApplicabilityDetails(rec);
    const sourceEval = evaluateSourceStatus(rec.source, {
      now,
      freshnessDays: rec.source?.freshnessDays ?? DEFAULT_SOURCE_FRESHNESS_DAYS,
      effectiveTo: rec.effectiveTo,
    });
    const superseder = supersededBy.get(rec.id);
    const isChangedNotice = Boolean(text(rec.corrects));
    const isMissingData = rec.dataStatus === 'missing';
    const isUnavailable = rec.dataStatus === 'unavailable';
    const isConflicting = rec.dataStatus === 'conflicting';
    const isStaleOrBroken = sourceEval.status === 'stale' || sourceEval.status === 'broken_link' || sourceEval.status === 'unverified';

    const enriched = {
      ...rec,
      origin: 'official_record',
      jurisdictionLabel,
      jurisdictionDetails,
      sourceEvaluation: sourceEval,
      isChangedNotice,
      isMissingData,
      isUnavailable,
      isConflicting,
      isStaleOrBroken,
      archivedBecause: superseder ? 'corrected' : sourceEval.status === 'expired' ? 'expired' : null,
      supersededBy: superseder || null,
    };

    if (enriched.archivedBecause) {
      archived.push(enriched);
    } else {
      active.push(enriched);
    }

    if (isChangedNotice) {
      alerts.push({
        type: 'changed_notice',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `Changed notice (${rec.authorityName || rec.title}): ${rec.changeSummary || `Supersedes ${rec.corrects}`}`,
      });
    }
    if (isUnavailable) {
      alerts.push({
        type: 'unavailable',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `Portal/service unavailable (${rec.authorityName || rec.title}): Use physical hospital MRD / MS desk, registered post, or official helpline (104/1075/14433).`,
      });
    }
    if (isMissingData) {
      alerts.push({
        type: 'missing',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `Missing official sub-rule/fee table (${rec.authorityName || rec.title}): Absence from a digital table does not remove statutory record rights; verify directly with the facility MRD or State Health Dept.`,
      });
    }
    if (isConflicting) {
      alerts.push({
        type: 'conflicting',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `Conflicting / split jurisdiction rule (${rec.authorityName || rec.title}): ${rec.conflictNote || 'Central vs. State rules differ; verify applicable act before filing.'}`,
      });
    }
    if (sourceEval.status === 'stale' || sourceEval.status === 'broken_link' || sourceEval.status === 'unverified') {
      alerts.push({
        type: sourceEval.status,
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `${rec.authorityName || rec.title}: ${sourceEval.warning}`,
      });
    }
  }

  const duplicates = detectDuplicateAuthorityOrServiceRecords(active);
  duplicates.forEach((dup) => {
    alerts.push({
      type: 'duplicate_record',
      recordId: dup.duplicateId,
      jurisdictionLabel: dup.label,
      schemeYear: 'multiple',
      message: dup.guidance,
    });
  });

  return { active, archived, duplicates, alerts };
}

/**
 * Builds the complete explorer snapshot separating official snapshots from user reports.
 */
export function buildPatientRightsSnapshot({
  authorities = [],
  services = [],
  reports = [],
  correctionHistory = [],
  now = Date.now(),
} = {}) {
  const authorityPartition = partitionRecordsWithEdgeCases(authorities, { now });
  const servicePartition = partitionRecordsWithEdgeCases(services, { now });
  return {
    schemaVersion: WORKFLOW_SCHEMA_VERSION,
    originNotice: OFFICIAL_VS_REPORTED_NOTICE,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    authorities: authorityPartition,
    services: servicePartition,
    reportAggregates: buildPatientReportSummary(reports),
    correctionHistory: buildAuditableCorrectionLedger(correctionHistory),
  };
}

/**
 * Detects duplicate or colliding items inside the citizen's Private Evidence Index.
 */
export function detectEvidenceIndexDuplicates(items = []) {
  const list = Array.isArray(items) ? items : [];
  const duplicates = [];
  const byComposite = new Map();
  const byRef = new Map();

  list.forEach((item, index) => {
    if (!isObject(item)) return;
    const itemType = text(item.itemType).toLowerCase();
    const requestDate = text(item.requestDate);
    const titleNorm = text(item.title).toLowerCase().replace(/\s+/g, ' ');
    const composite = `${itemType}||${requestDate}||${titleNorm}`;
    if (itemType && requestDate && titleNorm) {
      if (byComposite.has(composite)) {
        duplicates.push({
          basis: 'matching_type_date_title',
          existingId: byComposite.get(composite).id,
          duplicateId: item.id || `idx-${index}`,
          message: `Duplicate evidence entry "${item.title}" (${requestDate}). Review before printing or removing.`,
        });
      } else {
        byComposite.set(composite, item);
      }
    }

    const refNorm = text(item.maskedReferenceLabel).toUpperCase().replace(/\s+/g, '');
    if (refNorm && refNorm !== 'NONE' && refNorm !== 'N/A') {
      if (byRef.has(refNorm)) {
        duplicates.push({
          basis: 'matching_reference_label',
          existingId: byRef.get(refNorm).id,
          duplicateId: item.id || `idx-${index}`,
          message: `Duplicate reference label "${item.maskedReferenceLabel}" in private evidence index.`,
        });
      } else {
        byRef.set(refNorm, item);
      }
    }
  });

  return duplicates;
}

/**
 * Validates and creates a strictly non-identifying Private Evidence Index entry.
 * Rejects OTPs, passwords, Aadhaar, ABHA, PAN, UHID/MRN, diagnoses, phone/email, and raw files.
 */
export function createEvidenceIndexEntry(raw, { existingItems = [], now = Date.now() } = {}) {
  const scan = scanSensitivePatientInput(raw);
  if (!scan.safe) {
    return { ok: false, errorCode: 'sensitive_input_blocked', error: scan.message };
  }
  const adviceScan = detectClinicalOrLegalAdvicePrompt(raw);
  if (adviceScan.refused) {
    return { ok: false, errorCode: 'clinical_or_legal_advice_refused', error: adviceScan.notice };
  }

  const itemType = EVIDENCE_ITEM_TYPES.includes(raw?.itemType) ? raw.itemType : '';
  const title = sanitizePlainText(String(raw?.title || ''), { max: 140, multiline: false });
  const requestDate = text(raw?.requestDate);
  const channelUsed = sanitizePlainText(String(raw?.channelUsed || ''), { max: 100, multiline: false });
  const maskedReferenceLabel = sanitizePlainText(String(raw?.maskedReferenceLabel || ''), {
    max: 60,
    multiline: false,
  });
  const physicalStorageHint = sanitizePlainText(String(raw?.physicalStorageHint || ''), {
    max: 120,
    multiline: false,
  });
  const status = EVIDENCE_ITEM_STATUSES.includes(raw?.status) ? raw.status : 'prepared_offline';

  if (!itemType) {
    return { ok: false, errorCode: 'invalid_item_type', error: 'Select a valid evidence item category.' };
  }
  if (title.length < 3) {
    return { ok: false, errorCode: 'missing_title', error: 'Enter a short non-identifying item label (at least 3 characters).' };
  }
  if (!isRealDate(requestDate)) {
    return { ok: false, errorCode: 'invalid_request_date', error: 'Enter a valid YYYY-MM-DD request or slip date.' };
  }

  const idSeed = `${itemType}|${requestDate}|${title.toLowerCase()}|${existingItems.length}|${now}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < idSeed.length; i += 1) {
    hash ^= idSeed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const entry = {
    id: `EVI-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`,
    itemType,
    title,
    requestDate,
    channelUsed: channelUsed || 'Hospital MRD / Counter (offline)',
    maskedReferenceLabel,
    physicalStorageHint: physicalStorageHint || 'Keep original paper slip safely offline',
    status,
    recordedAt: new Date(now).toISOString(),
  };

  const duplicates = detectEvidenceIndexDuplicates([...(Array.isArray(existingItems) ? existingItems : []), entry]).filter(
    (d) => d.duplicateId === entry.id
  );

  return {
    ok: true,
    entry,
    hasDuplicateWarning: duplicates.length > 0,
    duplicateWarnings: duplicates,
  };
}

/**
 * Evaluates a citizen's patient record, discharge summary, itemised bill, factual correction,
 * facility grievance, or regulator escalation workflow request without guaranteeing outcomes.
 */
export function evaluatePatientRequestWorkflow(
  input,
  { authorities = [], services = [], checklists = [], evidenceIndex = [], now = Date.now() } = {}
) {
  const safeInput = isObject(input) ? input : {};
  const sensitiveScan = scanSensitivePatientInput(safeInput);
  if (!sensitiveScan.safe) {
    return {
      ok: false,
      errorCode: 'sensitive_input_blocked',
      error: sensitiveScan.message,
      findings: sensitiveScan.findings,
      outcomeGuaranteed: false,
      clinicalAdviceProvided: false,
      legalAdviceProvided: false,
    };
  }

  const adviceScan = detectClinicalOrLegalAdvicePrompt(safeInput);
  if (adviceScan.refused) {
    return {
      ok: false,
      errorCode: 'clinical_or_legal_advice_refused',
      error: `${adviceScan.reasons[0] ? `${adviceScan.reasons[0]} ` : ''}${adviceScan.notice}`,
      reasons: adviceScan.reasons,
      outcomeGuaranteed: false,
      clinicalAdviceProvided: false,
      legalAdviceProvided: false,
    };
  }

  const requestType = SERVICE_CATEGORIES.includes(safeInput.requestType) ? safeInput.requestType : '';
  const requesterRole = REQUESTER_ROLES.includes(safeInput.requesterRole) ? safeInput.requesterRole : 'patient_self';
  const hospitalTier = HOSPITAL_TIERS.includes(safeInput.hospitalTier)
    ? safeInput.hospitalTier
    : 'public_government_hospital';
  const state = sanitizePlainText(String(safeInput.state || 'All'), { max: 80, multiline: false }) || 'All';
  const district = sanitizePlainText(String(safeInput.district || 'All'), { max: 80, multiline: false }) || 'All';
  const facilityPublicName = sanitizePlainText(String(safeInput.facilityPublicName || ''), {
    max: 140,
    multiline: false,
  });
  const requestDate = text(safeInput.requestDate);

  if (!requestType) {
    return {
      ok: false,
      errorCode: 'missing_request_type',
      error: 'Select the request or grievance workflow type to evaluate.',
      outcomeGuaranteed: false,
      clinicalAdviceProvided: false,
      legalAdviceProvided: false,
    };
  }

  if (requestDate && !isRealDate(requestDate)) {
    return {
      ok: false,
      errorCode: 'invalid_request_date',
      error: 'Request date must be a valid YYYY-MM-DD calendar date.',
      outcomeGuaranteed: false,
      clinicalAdviceProvided: false,
      legalAdviceProvided: false,
    };
  }

  const partitionedAuthorities = partitionRecordsWithEdgeCases(authorities, { now });
  const partitionedServices = partitionRecordsWithEdgeCases(services, { now });

  const matchingAuthorities = partitionedAuthorities.active.filter(
    (auth) =>
      matchesJurisdiction(auth, { state, district }) &&
      (auth.serviceCategory === requestType ||
        auth.authorityLevel === 'central' ||
        auth.serviceCategory === 'facility_grievance_route' ||
        auth.serviceCategory === 'regulator_escalation_route')
  );

  const matchingServices = partitionedServices.active.filter(
    (svc) => matchesJurisdiction(svc, { state, district }) && svc.serviceCategory === requestType
  );

  const tailoredChecklist = (Array.isArray(checklists) ? checklists : []).filter(
    (item) =>
      (!Array.isArray(item.requestTypes) || item.requestTypes.includes(requestType)) &&
      (!Array.isArray(item.roles) || item.roles.includes(requesterRole))
  );

  const escalationRoutes = [
    {
      tier: 'facility_level',
      label: '1. Hospital MRD / Billing / Discharge Desk & Medical Superintendent (GRO)',
      guidance:
        requestType === 'itemised_bill_request'
          ? 'Start with the Hospital Billing/Accounts Desk and Medical Superintendent; compare line items against the displayed tariff chart.'
          : requestType === 'discharge_summary_request'
            ? 'Coordinate clinically with the treating unit on discharge timing, and escalate administrative summary delays to the Discharge Desk / Medical Superintendent.'
            : 'Submit dated written requisition at the Hospital Medical Records Department (MRD) or Medical Superintendent / Data Protection Grievance Desk.',
    },
    {
      tier: 'district_or_state_regulator',
      label: '2. District CMO / Registering Authority or State Health Commission',
      guidance:
        state !== 'All'
          ? `Check whether ${state} enforces Central CEA 2010 (CMO District Registering Authority) or a dedicated State Act (e.g., WBCERC in West Bengal, Delhi Nursing Homes Act 1953).`
          : 'Confirm whether your State/UT enforces Central CEA 2010 (CMO DRA) or a dedicated State Clinical Establishments / Nursing Homes Act.',
    },
    {
      tier: 'national_statutory_channels',
      label: '3. National Helplines & Statutory Portals (If Unresolved)',
      guidance:
        hospitalTier === 'public_government_hospital' || hospitalTier === 'medical_college_hospital'
          ? 'Public hospitals: RTI Online (rtionline.gov.in / State PIO for own records under Sec. 8(1)(j)), CPGRAMS (pgportal.gov.in), NHRC (14433 / nhrc.nic.in), State Medical Council, or NHA PM-JAY (14555) where covered.'
          : 'Empanelled/Private facilities: NHRC (nhrc.nic.in), PM-JAY (14555 if cashless beneficiary), IRDAI Bima Bharosa (if insurance TPA hold), State Medical Council, or National Consumer Helpline (1915).',
    },
  ];

  const evidenceDuplicates = detectEvidenceIndexDuplicates(evidenceIndex);
  const warnings = [];

  if (matchingAuthorities.some((a) => a.isStaleOrBroken) || matchingServices.some((s) => s.isStaleOrBroken)) {
    warnings.push('One or more matching official sources have stale (>90d) or broken verification status. Re-verify on the official portal before acting.');
  }
  if (matchingAuthorities.some((a) => a.isMissingData) || matchingServices.some((s) => s.isMissingData)) {
    warnings.push('Some state sub-rules or fee tables are missing online. Absence of a digital table does not negate statutory patient rights.');
  }
  if (matchingAuthorities.some((a) => a.isUnavailable) || matchingServices.some((s) => s.isUnavailable)) {
    warnings.push('An online portal in this scope is marked unavailable. Use offline MRD counter submission, registered post, or phone helplines (104/1075/14433).');
  }
  if (matchingAuthorities.some((a) => a.isConflicting) || matchingServices.some((s) => s.isConflicting)) {
    warnings.push('Conflicting or split central/state rules apply in this scope; both rules are shown side-by-side without guessing.');
  }
  if (evidenceDuplicates.length > 0) {
    warnings.push(`${evidenceDuplicates.length} duplicate entry warning(s) detected in your private evidence index.`);
  }

  const primaryAuthority = matchingAuthorities[0] || partitionedAuthorities.active[0] || null;
  const primaryService = matchingServices[0] || null;
  const jurisdictionLabel =
    district !== 'All' && state !== 'All'
      ? `${district}, ${state}`
      : state !== 'All'
        ? state
        : primaryService?.jurisdictionLabel || primaryAuthority?.jurisdictionLabel || 'National';
  const schemeYear = primaryService?.schemeYear || primaryAuthority?.schemeYear || '2026-27';

  return {
    ok: true,
    requestType,
    requesterRole,
    hospitalTier,
    facilityPublicName: facilityPublicName || '[FILL OFFLINE — Public Hospital Name]',
    requestDate: requestDate || '[FILL OFFLINE — Date]',
    jurisdictionLabel,
    schemeYear,
    effectiveWindow: primaryService
      ? `${primaryService.effectiveFrom} to ${primaryService.effectiveTo || 'Ongoing / until revised'}`
      : primaryAuthority
        ? `${primaryAuthority.effectiveFrom} to ${primaryAuthority.effectiveTo || 'Ongoing / until revised'}`
        : 'Verify active circular dates',
    matchingAuthorities,
    matchingServices,
    tailoredChecklist,
    escalationRoutes,
    evidenceDuplicates,
    warnings,
    outcomeGuaranteed: false,
    clinicalAdviceProvided: false,
    legalAdviceProvided: false,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
  };
}

/**
 * Aggregates user-submitted discrepancy reports with privacy suppression below SUPPRESSION_THRESHOLD (5).
 */
export function buildPatientReportSummary(reports = [], { suppressBelow = SUPPRESSION_THRESHOLD } = {}) {
  const valid = (Array.isArray(reports) ? reports : []).filter(
    (r) => isObject(r) && r.status !== 'rejected' && r.status !== 'retired'
  );
  const totalAccepted = valid.length;
  const buckets = new Map();

  for (const r of valid) {
    const jLabel = sanitizePlainText(String(r.jurisdictionLabel || 'Unspecified'), { max: 80, multiline: false });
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
 * Builds an auditable correction & human verification ledger sanitized for display.
 */
export function buildAuditableCorrectionLedger(historyEntries = []) {
  return (Array.isArray(historyEntries) ? historyEntries : [])
    .filter(isObject)
    .map((entry) => ({
      id: sanitizePlainText(String(entry.id || ''), { max: 80, multiline: false }),
      recordId: sanitizePlainText(String(entry.recordId || ''), { max: 80, multiline: false }),
      timestamp: sanitizePlainText(String(entry.timestamp || ''), { max: 40, multiline: false }),
      previousStatus: sanitizePlainText(String(entry.previousStatus || ''), { max: 40, multiline: false }),
      nextStatus: sanitizePlainText(String(entry.nextStatus || ''), { max: 40, multiline: false }),
      reason: minimizeForExternal(redactPersonalData(sanitizePlainText(String(entry.reason || ''), { max: 300 }))),
      reviewerId: sanitizePlainText(String(entry.reviewerId || 'moderator'), { max: 60, multiline: false }),
      jurisdictionLabel: sanitizePlainText(String(entry.jurisdictionLabel || ''), { max: 120, multiline: false }),
      schemeYear: sanitizePlainText(String(entry.schemeYear || ''), { max: 20, multiline: false }),
      sourceUrl: isOfficialPatientRightsUrl(entry.sourceUrl) ? entry.sourceUrl : null,
    }));
}

/**
 * Generates a plain-text printable request & evidence summary with visible jurisdiction,
 * scheme year, effective dates, official provenance, private evidence index, and
 * [FILL OFFLINE] placeholders for private personal/patient details.
 */
export function buildPrintablePatientRequestSummary({
  authority = null,
  service = null,
  workflowResult = null,
  progress = {},
  evidenceIndex = [],
  checklistItems = [],
  notes = '',
} = {}) {
  const safeNotes = minimizeForExternal(redactPersonalData(sanitizePlainText(notes || '', { max: 900, multiline: true })));
  const jLabel =
    workflowResult?.jurisdictionLabel ||
    service?.jurisdictionLabel ||
    (service?.jurisdiction ? getApplicabilityLabel(service) : '') ||
    authority?.jurisdictionLabel ||
    (authority?.jurisdiction ? getApplicabilityLabel(authority) : '') ||
    'Not selected';
  const year = workflowResult?.schemeYear || service?.schemeYear || authority?.schemeYear || '2026-27';
  const effFrom = service?.effectiveFrom || authority?.effectiveFrom || 'Not listed';
  const effTo = service?.effectiveTo || authority?.effectiveTo || 'Ongoing / until revised';
  const completedIds = new Set(Array.isArray(progress.completedChecklistIds) ? progress.completedChecklistIds : []);
  const items = Array.isArray(evidenceIndex) ? evidenceIndex : [];

  const lines = [
    'PUBLIC HOSPITAL PATIENT RIGHTS & MEDICAL RECORD ACCESS SUMMARY',
    '=============================================================',
    `Jurisdiction: ${jLabel}`,
    `Scheme / Registry Year: ${year}`,
    `Effective Window: ${effFrom} to ${effTo}`,
    `Journey Stage: ${progress.stage || 'identify_jurisdiction_and_channel'} | Status: ${progress.status || 'not_started'}`,
    '',
    '1. OFFLINE PATIENT & HOSPITAL PLACEHOLDERS (COMPLETE ON PAPER ONLY)',
    'Patient Full Name: [FILL OFFLINE]',
    'UHID / IPD / MRD Registration No.: [FILL OFFLINE]',
    'Admission & Discharge Dates: [FILL OFFLINE]',
    `Hospital / Facility Public Name: ${workflowResult?.facilityPublicName || '[FILL OFFLINE — Hospital Name & Ward]'}`,
    '',
    '2. OFFICIAL STATUTES, AUTHORITIES & PROVENANCE',
    authority
      ? `Authority: ${authority.authorityName} (${authority.applicableStatute})`
      : 'Authority: National Medical Commission / NHRC / State Health Dept. [VERIFY STATE ACT]',
    authority?.source?.sourceUrl ? `Authority Source URL: ${authority.source.sourceUrl}` : 'Authority Source URL: https://www.nmc.org.in/',
    authority?.source?.verifiedAt ? `Authority Verified At: ${authority.source.verifiedAt}` : 'Authority Verified At: Unverified',
    service
      ? `Workflow Pathway: ${service.title} | Turnaround Benchmark: ${service.turnaroundWindow || 'Verify locally'}`
      : 'Workflow Pathway: Standard MRD / Discharge / Billing / Grievance Route',
    service?.source?.sourceUrl ? `Pathway Source URL: ${service.source.sourceUrl}` : '',
    service?.source?.verifiedAt ? `Pathway Verified At: ${service.source.verifiedAt}` : '',
    '',
    '3. DOCUMENT & REQUEST CHECKLIST',
    ...(checklistItems || []).map((item) => {
      const done = completedIds.has(item.id) ? '[x]' : '[ ]';
      return `${done} ${item.label} (Source: ${item.source?.sourceUrl || 'Official source'})`;
    }),
    '',
    '4. PRIVATE EVIDENCE INDEX (NON-IDENTIFYING METADATA ONLY)',
    items.length > 0
      ? items
          .map(
            (e, idx) =>
              `${idx + 1}. [${e.itemType}] ${e.title} | Date: ${e.requestDate} | Channel: ${e.channelUsed} | Ref Label: ${e.maskedReferenceLabel || 'None'} | Paper Location: ${e.physicalStorageHint}`
          )
          .join('\n')
      : 'No evidence index entries recorded yet. Log dated MRD slips or postal receipts without uploading scans.',
    '',
    '5. NON-SENSITIVE ADMINISTRATIVE NOTES',
    safeNotes || '[FILL OFFLINE — Administrative timeline or request details without medical diagnosis or Aadhaar/OTP]',
    '',
    '6. EXPLICIT NON-CLAIMS & BOUNDARIES',
    `- ${NON_GUARANTEE_NOTICE}`,
    `- ${NON_CLINICAL_NOTICE}`,
    '- Official Portals: https://www.nmc.org.in/ | https://nhrc.nic.in/ | https://www.clinicalestablishments.gov.in/ | https://pgportal.gov.in/ | https://rtionline.gov.in/',
  ];

  return lines.filter((line) => line !== '').join('\n');
}

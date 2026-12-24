/**
 * Reusable jurisdiction-aware data structures, official-source provenance validator,
 * SGRC / University Ombudsperson / Regulator escalation planner, confidential chronology,
 * private evidence index & acknowledgement tracker with duplicate detection,
 * changed/expired/conflicting/missing/stale/unavailable evaluator, privacy-by-default scanner,
 * and printable [FILL OFFLINE] summary builder for Issue #3834:
 * Public University Student Grievance Ombudsperson Escalation Tracker.
 *
 * Explicit non-claims & safety boundaries:
 *  - Never guarantees eligibility, fee refund, scholarship payout, exam revaluation outcome,
 *    legal ruling, or institutional SGRC / Ombudsperson turnaround compliance.
 *  - Never provides legal advice or predicts disciplinary / tribunal outcomes.
 *  - Separates official verified authorities/rules from unverified user reports.
 */

import {
  validateJurisdiction,
  getApplicabilityLabel,
  getApplicabilityDetails,
  matchesJurisdiction,
} from '../../services/jurisdictionService.js';
import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

export const WORKFLOW_SCHEMA_VERSION = 1;
export const SUPPRESSION_THRESHOLD = 5;
export const DEFAULT_SOURCE_FRESHNESS_DAYS = 90;

export const AUTHORITY_LEVELS = Object.freeze([
  'central_regulator',
  'state_higher_education',
  'university_ombudsperson',
  'institution_sgrc',
  'district_authority',
]);

export const INSTITUTION_TYPES = Object.freeze([
  'central_university',
  'state_public_university',
  'deemed_university',
  'affiliated_public_college',
  'state_private_university',
]);

export const SERVICE_CATEGORIES = Object.freeze([
  'sgrc_institution_grievance',
  'ombudsperson_appeal',
  'regulator_escalation',
  'fee_refund_document_return',
  'exam_marksheet_revaluation',
  'scholarship_fellowship_delay',
  'campus_safety_harassment_discrimination',
]);

export const REQUESTER_ROLES = Object.freeze([
  'enrolled_student',
  'prospective_withdrawn_student',
  'research_scholar',
  'parent_or_authorized_representative',
]);

export const CHRONOLOGY_STAGES = Object.freeze([
  'department_nodal_officer',
  'institution_sgrc',
  'university_ombudsperson',
  'ugc_esamadhaan_or_council',
  'cpgrams_or_state_department',
  'rti_information_route',
]);

export const EVIDENCE_ITEM_TYPES = Object.freeze([
  'sgrc_complaint_copy',
  'sgrc_acknowledgement_receipt',
  'fee_receipt_or_refund_request',
  'exam_application_or_marksheet_log',
  'ombudsperson_appeal_copy',
  'ombudsperson_acknowledgement',
  'regulator_docket_receipt',
  'speed_post_dispatch_proof',
]);

export const EVIDENCE_ITEM_STATUSES = Object.freeze([
  'prepared_offline',
  'submitted_to_sgrc',
  'acknowledgement_held',
  'escalated_to_ombudsperson',
  'escalated_to_regulator',
]);

export const ACKNOWLEDGEMENT_STAGES = Object.freeze([
  'institution_sgrc',
  'university_ombudsperson',
  'regulator_portal',
]);

export const ACKNOWLEDGEMENT_STATUSES = Object.freeze([
  'pending_receipt',
  'acknowledged_in_review',
  'timeline_reference_elapsed',
  'decision_received_unsatisfied',
  'closed_or_resolved',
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
  'identify_university_type_and_jurisdiction',
  'build_confidential_chronology_and_checklist',
  'file_with_institution_sgrc_or_committee',
  'track_sgrc_acknowledgement',
  'appeal_to_university_ombudsperson',
  'escalate_to_regulator_portal',
]);

export const PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'identifying_route',
  'chronology_and_evidence_prepared',
  'submitted_with_acknowledgement',
  'escalated_to_ombudsperson_or_regulator',
]);

export const REPORT_CATEGORIES = Object.freeze([
  'sgrc_not_constituted_or_missing',
  'ombudsperson_not_appointed_or_stale',
  'fee_refund_or_certificate_rule_discrepancy',
  'changed_or_superseded_circular',
  'stale_or_broken_link',
  'conflicting_state_central_rule',
  'duplicate_or_wrong_authority',
  'portal_unavailable_or_broken',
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
  'Informational civic workflow only. No eligibility, fee refund, scholarship release, exam revaluation outcome, legal ruling, or SGRC / Ombudsperson turnaround compliance is guaranteed or fabricated.';

export const NON_LEGAL_ADVISORY_NOTICE =
  'Non-legal boundary: Organising a confidential chronology, evidence index, and regulator routing never constitutes legal advice or predicts disciplinary outcomes. For formal legal assistance, consult NALSA / State Legal Services Authorities.';

export const OFFICIAL_VS_REPORTED_NOTICE =
  'Official .gov.in / .nic.in / statutory UGC & higher-education rules are strictly separated from unverified user correction reports. Reports enter a human verification queue and never auto-modify official records.';

const DAY_MS = 86400000;
const ISO_ZONE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_RE = /^(?:20\d{2}|20\d{2}-\d{2})$/;

// Official statutory regulator hostnames outside .gov.in / .nic.in
const ALLOWLISTED_STATUTORY_HOSTS = new Set([
  'samadhaan.ugc.ac.in',
  'ugc.ac.in',
  'www.ugc.ac.in',
  'antiragging.in',
  'www.antiragging.in',
  'aicte-india.org',
  'www.aicte-india.org',
  'css.aicte-india.org',
]);

const SENSITIVE_INPUT_PATTERNS = [
  { code: 'otp', label: 'OTP or verification PIN', re: /\b(?:otp|one[\s-]?time[\s-]?password|upi[\s-]?pin|mpin|cvv)\b/i },
  { code: 'password', label: 'password or credential', re: /\b(?:password|passcode|secret[\s_-]?key|auth[\s_-]?token|bearer\s+[a-z0-9._-]+)\b/i },
  { code: 'aadhaar', label: 'Aadhaar / APAAR 12-digit identifier', re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'pan', label: 'PAN identifier', re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'phone', label: 'personal phone number', re: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'email', label: 'email address', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'door_number', label: 'exact residential house/flat/hostel room number', re: /\b(?:flat|house|door|plot|hostel\s*room)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/i },
  {
    code: 'student_direct_id',
    label: 'full roll, enrolment, PRN, or registration number',
    re: /\b(?:roll|enrolment|enrollment|prn|registration|hall\s*ticket)\s*(?:no\.?|number|id)?\s*[:=#-]?\s*[a-z0-9/-]{4,}\b/i,
  },
  { code: 'bank', label: 'bank/IFSC/card reference', re: /\b(?:ifsc\s*[:=]?\s*[A-Z]{4}0[A-Z0-9]{6}|bank\s*a\/?c|account\s*number)\b/i },
  { code: 'raw_file', label: 'embedded base64 document payload', re: /data:(?:image|application)\/[a-z0-9.+-]+;base64,/i },
];

const FORBIDDEN_RECORD_KEYS = new Set([
  'otp',
  'password',
  'passcode',
  'aadhaar',
  'aadhaarnumber',
  'apaarid',
  'abcid',
  'pan',
  'pannumber',
  'rollnumber',
  'enrolmentnumber',
  'enrollmentnumber',
  'phonenumber',
  'mobile',
  'email',
  'bankaccount',
  'ifsc',
  'documentbase64',
  'attachmentbase64',
  'rawfile',
]);

const OUTCOME_OR_LEGAL_ADVICE_PATTERNS = [
  /\b(?:guarantee|assure|promise)\s+(?:refund|fee\s+refund|scholarship|degree|marks|revaluation|passing|disciplinary\s+action)\b/i,
  /\b(?:legal\s+advice|file\s+writ\s+petition\s+for\s+me|win\s+(?:this|my)\s+(?:case|appeal|court))\b/i,
  /\b(?:force|compel)\s+(?:ombudsperson|sgrc|ugc)\s+to\s+(?:rule|pay|refund)\b/i,
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' ? v.trim() : '');

export function isRealDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const d = new Date(`${trimmed}T00:00:00.000Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === trimmed;
}

export function isValidIsoTimestamp(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!ISO_ZONE_RE.test(trimmed)) return false;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms);
}

export function toUtcDateString(now = Date.now()) {
  const ms = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now);
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return new Date(safeMs).toISOString().slice(0, 10);
}

export function diffDaysBetweenDates(startDate, endDate) {
  if (!isRealDate(startDate) || !isRealDate(endDate)) return null;
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.floor((endMs - startMs) / DAY_MS);
}

/**
 * Verifies an official higher-education / government URL:
 * requires https:// without embedded credentials on `.gov.in`, `.nic.in`,
 * or an allowlisted statutory higher-education regulator domain.
 */
export function isOfficialHigherEdUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return false;
    if (url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    return (
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in') ||
      ALLOWLISTED_STATUTORY_HOSTS.has(host)
    );
  } catch {
    return false;
  }
}

/**
 * Scans user-provided fields or objects for forbidden sensitive inputs
 * (OTPs, passwords, Aadhaar/APAAR, PAN, full roll/enrolment numbers, phone, email,
 * residential door/room numbers, bank/IFSC, and embedded base64 documents).
 */
export function scanSensitiveStudentInput(payload, depth = 0) {
  if (depth > 6 || payload === null || payload === undefined) {
    return { safe: true, findings: [], message: '' };
  }
  const findings = [];

  if (typeof payload === 'string') {
    for (const rule of SENSITIVE_INPUT_PATTERNS) {
      if (rule.re.test(payload)) {
        findings.push({ code: rule.code, label: rule.label });
      }
    }
  } else if (Array.isArray(payload)) {
    payload.forEach((item) => {
      const sub = scanSensitiveStudentInput(item, depth + 1);
      sub.findings.forEach((f) => findings.push(f));
    });
  } else if (isObject(payload)) {
    for (const [k, v] of Object.entries(payload)) {
      const normalizedKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (FORBIDDEN_RECORD_KEYS.has(normalizedKey) && String(v ?? '').trim() !== '') {
        findings.push({ code: `forbidden_key_${normalizedKey}`, label: `prohibited field "${k}"` });
      }
      const sub = scanSensitiveStudentInput(v, depth + 1);
      sub.findings.forEach((f) => findings.push(f));
    }
  }

  const deduped = [];
  const seen = new Set();
  for (const f of findings) {
    if (!seen.has(f.code)) {
      seen.add(f.code);
      deduped.push(f);
    }
  }

  return {
    safe: deduped.length === 0,
    findings: deduped,
    message:
      deduped.length > 0
        ? `Blocked privacy-sensitive data (${deduped.map((f) => f.label).join(', ')}). Never enter OTPs, passwords, Aadhaar/APAAR, PAN, full roll/enrolment numbers, phone, email, bank details, or document uploads.`
        : '',
  };
}

/**
 * Refuses prompts seeking legal advice or guaranteed refund/revaluation/disciplinary outcomes.
 */
export function detectOutcomeOrLegalAdvicePrompt(payload) {
  const combined =
    typeof payload === 'string'
      ? payload
      : isObject(payload)
        ? Object.values(payload)
            .filter((v) => typeof v === 'string')
            .join(' ')
        : '';
  const hit = OUTCOME_OR_LEGAL_ADVICE_PATTERNS.some((re) => re.test(combined));
  return {
    refused: hit,
    legalAdviceProvided: false,
    outcomeGuaranteed: false,
    notice: hit
      ? 'Request cannot be fulfilled: this civic tracker never gives legal advice or guarantees fee refunds, exam revaluation, or Ombudsperson rulings.'
      : '',
  };
}

/**
 * Validates source provenance metadata on an authority, service, or individual rule/fee/status/procedure.
 */
export function validateSourceProvenance(source) {
  const errors = [];
  if (!isObject(source)) {
    return ['source: Provenance object is required.'];
  }
  if (!text(source.sourceTitle)) errors.push('source.sourceTitle: Official source title is required.');
  if (!text(source.issuingAuthority)) errors.push('source.issuingAuthority: Issuing authority is required.');
  if (!isOfficialHigherEdUrl(source.sourceUrl)) {
    errors.push('source.sourceUrl: Must be an HTTPS URL on an official .gov.in, .nic.in, or statutory higher-education regulator domain.');
  }
  if (!isRealDate(source.publishedAt)) {
    errors.push('source.publishedAt: Must be a valid YYYY-MM-DD publication date.');
  }
  if (!isValidIsoTimestamp(source.verifiedAt)) {
    errors.push('source.verifiedAt: Must be an ISO-8601 timestamp with timezone.');
  }
  if (source.linkStatus !== undefined && !LINK_STATUSES.includes(source.linkStatus)) {
    errors.push(`source.linkStatus: Must be one of [${LINK_STATUSES.join(', ')}].`);
  }
  return errors;
}

/**
 * Evaluates source status: broken_link, unverified, stale (past freshnessDays), or current.
 */
export function evaluateSourceStatus(source, { now = Date.now(), freshnessDays } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now);
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const limit = Number.isInteger(freshnessDays) && freshnessDays > 0
    ? freshnessDays
    : Number.isInteger(source?.freshnessDays) && source.freshnessDays > 0
      ? source.freshnessDays
      : DEFAULT_SOURCE_FRESHNESS_DAYS;

  if (!isObject(source) || source.linkStatus === 'broken') {
    return {
      status: 'broken_link',
      label: 'Broken / Unavailable Portal',
      ageDays: null,
      stale: true,
      warning: 'Official source link is marked broken or unreachable. Re-verify via the University Registrar or UGC e-Samadhaan portal.',
    };
  }

  if (source.linkStatus === 'unverified' || !isValidIsoTimestamp(source.verifiedAt) || !isOfficialHigherEdUrl(source.sourceUrl)) {
    return {
      status: 'unverified',
      label: 'Unverified Timestamp',
      ageDays: null,
      stale: true,
      warning: 'Official verification timestamp or .gov.in / .nic.in / statutory domain provenance is missing or unverified.',
    };
  }

  const verifiedMs = Date.parse(source.verifiedAt);
  const ageDays = Math.max(0, Math.floor((safeNowMs - verifiedMs) / DAY_MS));
  const stale = source.linkStatus === 'stale' || ageDays > limit;

  if (stale) {
    return {
      status: 'stale',
      label: 'Stale Check — Re-verify',
      ageDays,
      stale: true,
      warning: `Source was verified ${ageDays} day(s) ago (exceeds ${limit}-day freshness threshold). Confirm current circular before acting.`,
    };
  }

  return {
    status: 'current',
    label: 'Verified Current Source',
    ageDays,
    stale: false,
    warning: '',
  };
}

function validateProvenanceItems(items, fieldName) {
  const errors = [];
  if (!Array.isArray(items) || items.length === 0) {
    return [`${fieldName}: At least one sourced entry is required.`];
  }
  items.forEach((entry, idx) => {
    if (!isObject(entry) || !text(entry.label)) {
      errors.push(`${fieldName}[${idx}].label: Non-empty text label is required.`);
    }
    const srcErrors = validateSourceProvenance(entry?.source);
    srcErrors.forEach((err) => errors.push(`${fieldName}[${idx}].${err}`));
  });
  return errors;
}

/**
 * Validates a reusable jurisdiction-aware authority record.
 * Every rule, fee, status, and procedure item must carry official source provenance.
 */
export function validateAuthorityRecord(record) {
  const errors = [];
  if (!isObject(record)) return ['Authority record must be an object.'];

  if (!text(record.id) || !SLUG_RE.test(record.id)) errors.push('id: Lowercase kebab-case ID is required.');
  if (!text(record.authorityId)) errors.push('authorityId: Authority identifier is required.');
  if (!text(record.authorityName)) errors.push('authorityName: Authority name is required.');
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel: Must be one of [${AUTHORITY_LEVELS.join(', ')}].`);
  }
  if (!SERVICE_CATEGORIES.includes(record.serviceCategory)) {
    errors.push(`serviceCategory: Must be one of [${SERVICE_CATEGORIES.join(', ')}].`);
  }
  if (record.dataStatus !== undefined && !DATA_STATUSES.includes(record.dataStatus)) {
    errors.push(`dataStatus: Must be one of [${DATA_STATUSES.join(', ')}].`);
  }
  if (!YEAR_RE.test(text(record.schemeYear))) {
    errors.push('schemeYear: Academic / scheme year (e.g. "2026-27") is required.');
  }
  if (!isRealDate(record.effectiveFrom)) {
    errors.push('effectiveFrom: Valid YYYY-MM-DD effective start date is required.');
  }
  if (record.effectiveTo !== null && record.effectiveTo !== undefined && record.effectiveTo !== '') {
    if (!isRealDate(record.effectiveTo)) {
      errors.push('effectiveTo: Must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(record.effectiveFrom) && record.effectiveTo < record.effectiveFrom) {
      errors.push('effectiveTo: Cannot precede effectiveFrom.');
    }
  }
  if (record.institutionTypes !== undefined) {
    if (!Array.isArray(record.institutionTypes) || record.institutionTypes.some((t) => !INSTITUTION_TYPES.includes(t))) {
      errors.push('institutionTypes: Entries must belong to INSTITUTION_TYPES.');
    }
  }

  const jErrors = validateJurisdiction(record.jurisdiction);
  jErrors.forEach((msg) => errors.push(`jurisdiction: ${msg}`));

  errors.push(...validateSourceProvenance(record.source));
  errors.push(...validateProvenanceItems(record.rules, 'rules'));
  errors.push(...validateProvenanceItems(record.fees, 'fees'));
  errors.push(...validateProvenanceItems(record.statuses, 'statuses'));
  errors.push(...validateProvenanceItems(record.procedures, 'procedures'));

  return errors;
}

/**
 * Validates a reusable jurisdiction-aware student grievance pathway service record.
 */
export function validateWorkflowService(service) {
  const errors = [];
  if (!isObject(service)) return ['Service record must be an object.'];

  if (!text(service.id) || !SLUG_RE.test(service.id)) errors.push('id: Lowercase kebab-case ID is required.');
  if (!text(service.title)) errors.push('title: Pathway title is required.');
  if (!text(service.authorityId)) errors.push('authorityId: Owning authorityId is required.');
  if (!SERVICE_CATEGORIES.includes(service.serviceCategory)) {
    errors.push(`serviceCategory: Must be one of [${SERVICE_CATEGORIES.join(', ')}].`);
  }
  if (service.dataStatus !== undefined && !DATA_STATUSES.includes(service.dataStatus)) {
    errors.push(`dataStatus: Must be one of [${DATA_STATUSES.join(', ')}].`);
  }
  if (!YEAR_RE.test(text(service.schemeYear))) {
    errors.push('schemeYear: Academic / scheme year (e.g. "2026-27") is required.');
  }
  if (!isRealDate(service.effectiveFrom)) {
    errors.push('effectiveFrom: Valid YYYY-MM-DD effective start date is required.');
  }
  if (service.effectiveTo !== null && service.effectiveTo !== undefined && service.effectiveTo !== '') {
    if (!isRealDate(service.effectiveTo)) {
      errors.push('effectiveTo: Must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(service.effectiveFrom) && service.effectiveTo < service.effectiveFrom) {
      errors.push('effectiveTo: Cannot precede effectiveFrom.');
    }
  }
  if (!Array.isArray(service.checklists) || service.checklists.length === 0) {
    errors.push('checklists: At least one checklist item is required.');
  }

  const jErrors = validateJurisdiction(service.jurisdiction);
  jErrors.forEach((msg) => errors.push(`jurisdiction: ${msg}`));

  errors.push(...validateSourceProvenance(service.source));
  errors.push(...validateProvenanceItems(service.rules, 'rules'));
  errors.push(...validateProvenanceItems(service.fees, 'fees'));
  errors.push(...validateProvenanceItems(service.statuses, 'statuses'));
  errors.push(...validateProvenanceItems(service.procedures, 'procedures'));

  return errors;
}

/**
 * Detects duplicate authority or service records across overlapping jurisdiction, category, and academic year.
 */
export function detectDuplicateAuthorityOrServiceRecords(records = []) {
  const list = Array.isArray(records) ? records : [];
  const duplicates = [];
  const seen = new Map();

  list.forEach((rec, index) => {
    if (!isObject(rec)) return;
    const normName = text(rec.authorityName || rec.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    const jLabel = getApplicabilityLabel(rec).toLowerCase();
    const key = `${normName}||${jLabel}||${text(rec.serviceCategory)}||${text(rec.schemeYear)}`;

    if (seen.has(key)) {
      const first = seen.get(key);
      duplicates.push({
        basis: 'matching_name_jurisdiction_category_year',
        firstId: first.id || `rec-${index}`,
        duplicateId: rec.id || `rec-${index}`,
        label: rec.authorityName || rec.title || rec.id,
        guidance: `Duplicate record detected for "${rec.authorityName || rec.title}" (${getApplicabilityLabel(rec)}, ${rec.schemeYear}). Keep only the verified authoritative notice.`,
      });
    } else {
      seen.set(key, rec);
    }
  });

  return duplicates;
}

/**
 * Partitions records into active vs archived (expired or corrected/superseded),
 * while computing explicit edge-case alerts (changed, missing, conflicting, stale, broken, unavailable, duplicate).
 */
export function partitionRecordsWithEdgeCases(records = [], { now = Date.now() } = {}) {
  const list = Array.isArray(records) ? records : [];
  const todayIso = toUtcDateString(now);

  const correctedTargets = new Set();
  list.forEach((rec) => {
    if (isObject(rec) && text(rec.corrects)) {
      correctedTargets.add(text(rec.corrects));
    }
  });

  const active = [];
  const archived = [];
  const alerts = [];

  for (const rec of list) {
    if (!isObject(rec)) continue;
    const sourceEval = evaluateSourceStatus(rec.source, { now });
    const jurisdictionLabel = getApplicabilityLabel(rec);
    const jurisdictionDetails = getApplicabilityDetails(rec);
    const expired = isRealDate(rec.effectiveTo) && rec.effectiveTo < todayIso;
    const superseded = correctedTargets.has(rec.id);
    const isChangedNotice = Boolean(text(rec.corrects));

    const enriched = {
      ...rec,
      jurisdictionLabel,
      jurisdictionDetails,
      sourceEvaluation: sourceEval,
      isChangedNotice,
      isExpired: expired,
      archivedBecause: superseded ? 'corrected' : expired ? 'expired' : null,
      origin: 'official_record',
    };

    if (superseded || expired) {
      archived.push(enriched);
      alerts.push({
        type: superseded ? 'changed_notice_archived' : 'expired_source',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: superseded
          ? `${rec.authorityName || rec.title} (${rec.schemeYear}) was superseded by a newer circular.`
          : `${rec.authorityName || rec.title} (${rec.schemeYear}) expired on ${rec.effectiveTo}.`,
      });
      continue;
    }

    active.push(enriched);

    if (isChangedNotice) {
      alerts.push({
        type: 'changed_notice',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `${rec.authorityName || rec.title} (${rec.schemeYear}) supersedes "${rec.corrects}". Confirm checklist changes before filing.`,
      });
    }
    if (rec.dataStatus === 'missing' || rec.dataStatus === 'unavailable') {
      alerts.push({
        type: rec.dataStatus,
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `${rec.authorityName || rec.title}: ${rec.unavailableFallback || 'Official portal data is currently missing or unavailable.'}`,
      });
    }
    if (rec.dataStatus === 'conflicting') {
      alerts.push({
        type: 'conflicting',
        recordId: rec.id,
        jurisdictionLabel,
        schemeYear: rec.schemeYear,
        message: `${rec.authorityName || rec.title}: ${rec.conflictSummary || 'Central / UGC and State / University rules conflict; both views are displayed side-by-side.'}`,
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
 * Builds the complete tracker snapshot strictly separating official records from user reports.
 */
export function buildOmbudspersonSnapshot({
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
    nonLegalAdvisoryNotice: NON_LEGAL_ADVISORY_NOTICE,
    authorities: authorityPartition,
    services: servicePartition,
    reportAggregates: buildGrievanceReportSummary(reports),
    correctionHistory: buildAuditableCorrectionLedger(correctionHistory),
  };
}

/**
 * Detects duplicate entries inside the student's Confidential Chronology.
 */
export function detectChronologyDuplicates(entries = []) {
  const list = Array.isArray(entries) ? entries : [];
  const duplicates = [];
  const seen = new Map();

  list.forEach((entry, index) => {
    if (!isObject(entry)) return;
    const dateKey = text(entry.eventDate);
    const stageKey = text(entry.stage).toLowerCase();
    const summaryNorm = text(entry.factualSummary).toLowerCase().replace(/\s+/g, ' ');
    const composite = `${dateKey}||${stageKey}||${summaryNorm}`;
    if (dateKey && stageKey && summaryNorm) {
      if (seen.has(composite)) {
        duplicates.push({
          basis: 'matching_date_stage_summary',
          existingId: seen.get(composite).id,
          duplicateId: entry.id || `chr-${index}`,
          message: `Duplicate chronology entry on ${dateKey} (${stageKey}). Merge or delete before printing.`,
        });
      } else {
        seen.set(composite, entry);
      }
    }
  });

  return duplicates;
}

/**
 * Creates a privacy-safe Confidential Chronology entry (device-local only).
 */
export function createChronologyEntry(raw, { existingEntries = [], now = Date.now() } = {}) {
  const scan = scanSensitiveStudentInput(raw);
  if (!scan.safe) {
    return { ok: false, errorCode: 'sensitive_input_blocked', error: scan.message };
  }
  const adviceScan = detectOutcomeOrLegalAdvicePrompt(raw);
  if (adviceScan.refused) {
    return { ok: false, errorCode: 'legal_or_outcome_advice_refused', error: adviceScan.notice };
  }

  const eventDate = text(raw?.eventDate);
  const stage = CHRONOLOGY_STAGES.includes(raw?.stage) ? raw.stage : '';
  const actorOrOffice = sanitizePlainText(String(raw?.actorOrOffice || ''), { max: 120, multiline: false });
  const factualSummary = sanitizePlainText(String(raw?.factualSummary || ''), { max: 320, multiline: true });
  const evidenceRefLabel = sanitizePlainText(String(raw?.evidenceRefLabel || ''), { max: 60, multiline: false });

  if (!isRealDate(eventDate)) {
    return { ok: false, errorCode: 'invalid_date', error: 'Enter a valid YYYY-MM-DD event date.' };
  }
  if (!stage) {
    return { ok: false, errorCode: 'invalid_stage', error: 'Select a valid institutional or regulator stage.' };
  }
  if (factualSummary.length < 8) {
    return {
      ok: false,
      errorCode: 'invalid_summary',
      error: 'Enter a neutral factual event summary (minimum 8 characters, no sensitive personal IDs).',
    };
  }

  const idSeed = `${eventDate}|${stage}|${factualSummary}|${existingEntries.length}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < idSeed.length; i += 1) {
    h ^= idSeed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const id = `CHR-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  const entry = {
    id,
    eventDate,
    stage,
    actorOrOffice: actorOrOffice || stage,
    factualSummary,
    evidenceRefLabel,
    confidentialityMode: 'private_local_only',
    recordedAt: new Date(now instanceof Date ? now.getTime() : Number(now) || Date.now()).toISOString(),
  };

  const nextEntries = [...(Array.isArray(existingEntries) ? existingEntries : []), entry].sort((a, b) =>
    String(a.eventDate || '').localeCompare(String(b.eventDate || ''))
  );
  const duplicates = detectChronologyDuplicates(nextEntries);
  return {
    ok: true,
    entry,
    entries: nextEntries,
    duplicates,
    hasDuplicate: duplicates.length > 0,
  };
}

/**
 * Detects duplicate or colliding items inside the Private Evidence Index.
 */
export function detectEvidenceIndexDuplicates(items = []) {
  const list = Array.isArray(items) ? items : [];
  const duplicates = [];
  const byComposite = new Map();
  const byRef = new Map();

  list.forEach((item, index) => {
    if (!isObject(item)) return;
    const itemType = text(item.itemType).toLowerCase();
    const evidenceDate = text(item.evidenceDate);
    const titleNorm = text(item.title).toLowerCase().replace(/\s+/g, ' ');
    const composite = `${itemType}||${evidenceDate}||${titleNorm}`;
    if (itemType && evidenceDate && titleNorm) {
      if (byComposite.has(composite)) {
        duplicates.push({
          basis: 'matching_type_date_title',
          existingId: byComposite.get(composite).id,
          duplicateId: item.id || `ev-${index}`,
          message: `Duplicate evidence entry "${item.title}" (${evidenceDate}). Review before printing or removing.`,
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
          duplicateId: item.id || `ev-${index}`,
          message: `Duplicate masked reference label "${item.maskedReferenceLabel}" in private evidence index.`,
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
 */
export function createEvidenceIndexEntry(raw, { existingItems = [], now = Date.now() } = {}) {
  const scan = scanSensitiveStudentInput(raw);
  if (!scan.safe) {
    return { ok: false, errorCode: 'sensitive_input_blocked', error: scan.message };
  }
  const adviceScan = detectOutcomeOrLegalAdvicePrompt(raw);
  if (adviceScan.refused) {
    return { ok: false, errorCode: 'legal_or_outcome_advice_refused', error: adviceScan.notice };
  }

  const itemType = EVIDENCE_ITEM_TYPES.includes(raw?.itemType) ? raw.itemType : '';
  const title = sanitizePlainText(String(raw?.title || ''), { max: 140, multiline: false });
  const evidenceDate = text(raw?.evidenceDate);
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
    return { ok: false, errorCode: 'invalid_title', error: 'Provide a descriptive evidence label (at least 3 characters).' };
  }
  if (!isRealDate(evidenceDate)) {
    return { ok: false, errorCode: 'invalid_date', error: 'Provide a valid YYYY-MM-DD evidence date.' };
  }

  const idSeed = `${itemType}|${title}|${evidenceDate}|${existingItems.length}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < idSeed.length; i += 1) {
    h ^= idSeed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const id = `EVD-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;

  const item = {
    id,
    itemType,
    title,
    evidenceDate,
    channelUsed: channelUsed || 'Institution SGRC / Regulator Portal',
    maskedReferenceLabel: maskedReferenceLabel || 'NONE',
    physicalStorageHint: physicalStorageHint || 'Student offline folder',
    status,
    recordedAt: new Date(now instanceof Date ? now.getTime() : Number(now) || Date.now()).toISOString(),
  };

  const nextItems = [...(Array.isArray(existingItems) ? existingItems : []), item];
  const duplicates = detectEvidenceIndexDuplicates(nextItems);
  return {
    ok: true,
    item,
    items: nextItems,
    duplicates,
    hasDuplicate: duplicates.length > 0,
  };
}

/**
 * Evaluates an acknowledgement window strictly as non-guaranteed statutory reference guidance.
 */
export function evaluateAcknowledgementWindow(record, { referenceDate } = {}) {
  const refDate = isRealDate(referenceDate) ? referenceDate : toUtcDateString(Date.now());
  const submittedDate = text(record?.submittedDate);
  const statutoryReferenceDays =
    Number.isInteger(record?.statutoryReferenceDays) && record.statutoryReferenceDays > 0
      ? record.statutoryReferenceDays
      : record?.stage === 'university_ombudsperson'
        ? 30
        : 21;

  const elapsedCalendarDays = isRealDate(submittedDate)
    ? Math.max(0, diffDaysBetweenDates(submittedDate, refDate) ?? 0)
    : null;

  const referenceWindowElapsed =
    elapsedCalendarDays !== null && elapsedCalendarDays >= statutoryReferenceDays;

  return {
    elapsedCalendarDays,
    statutoryReferenceDays,
    referenceWindowElapsed,
    outcomeGuaranteed: false,
    guidance:
      elapsedCalendarDays === null
        ? 'Enter a valid submission date to track elapsed days against statutory reference periods.'
        : referenceWindowElapsed
          ? `${elapsedCalendarDays} calendar day(s) elapsed since ${submittedDate} (statutory reference guidance: ${statutoryReferenceDays} days — not a guaranteed SLA). If unresolved, review next escalation tier.`
          : `${elapsedCalendarDays} calendar day(s) elapsed since ${submittedDate} (statutory reference guidance: ${statutoryReferenceDays} days — not a guaranteed SLA).`,
  };
}

/**
 * Detects duplicate acknowledgement tracking entries.
 */
export function detectAcknowledgementDuplicates(records = []) {
  const list = Array.isArray(records) ? records : [];
  const duplicates = [];
  const byDocket = new Map();
  const byStageDate = new Map();

  list.forEach((rec, index) => {
    if (!isObject(rec)) return;
    const stage = text(rec.stage).toLowerCase();
    const docketNorm = text(rec.maskedDocketLabel).toUpperCase().replace(/\s+/g, '');
    if (docketNorm && docketNorm !== 'NONE' && docketNorm !== 'PENDING') {
      const docketKey = `${stage}||${docketNorm}`;
      if (byDocket.has(docketKey)) {
        duplicates.push({
          basis: 'matching_stage_docket',
          existingId: byDocket.get(docketKey).id,
          duplicateId: rec.id || `ack-${index}`,
          message: `Duplicate acknowledgement docket "${rec.maskedDocketLabel}" for ${rec.stage}.`,
        });
      } else {
        byDocket.set(docketKey, rec);
      }
    }

    const bodyNorm = text(rec.authorityOrOfficeName).toLowerCase().replace(/\s+/g, ' ');
    const submittedDate = text(rec.submittedDate);
    if (stage && bodyNorm && submittedDate) {
      const stageKey = `${stage}||${submittedDate}||${bodyNorm}`;
      if (byStageDate.has(stageKey)) {
        duplicates.push({
          basis: 'matching_stage_date_office',
          existingId: byStageDate.get(stageKey).id,
          duplicateId: rec.id || `ack-${index}`,
          message: `Duplicate acknowledgement tracker entry for ${rec.authorityOrOfficeName} on ${submittedDate}.`,
        });
      } else {
        byStageDate.set(stageKey, rec);
      }
    }
  });

  return duplicates;
}

/**
 * Creates a privacy-safe Acknowledgement Tracker record.
 */
export function createAcknowledgementRecord(raw, { existingRecords = [], now = Date.now() } = {}) {
  const scan = scanSensitiveStudentInput(raw);
  if (!scan.safe) {
    return { ok: false, errorCode: 'sensitive_input_blocked', error: scan.message };
  }
  const adviceScan = detectOutcomeOrLegalAdvicePrompt(raw);
  if (adviceScan.refused) {
    return { ok: false, errorCode: 'legal_or_outcome_advice_refused', error: adviceScan.notice };
  }

  const stage = ACKNOWLEDGEMENT_STAGES.includes(raw?.stage) ? raw.stage : '';
  const authorityOrOfficeName = sanitizePlainText(String(raw?.authorityOrOfficeName || ''), {
    max: 140,
    multiline: false,
  });
  const submittedDate = text(raw?.submittedDate);
  const acknowledgementDate = text(raw?.acknowledgementDate);
  const maskedDocketLabel = sanitizePlainText(String(raw?.maskedDocketLabel || ''), {
    max: 60,
    multiline: false,
  });
  const status = ACKNOWLEDGEMENT_STATUSES.includes(raw?.status) ? raw.status : 'pending_receipt';
  const schemeYear = YEAR_RE.test(text(raw?.schemeYear)) ? text(raw.schemeYear) : '2026-27';
  const jurisdictionLabel = sanitizePlainText(String(raw?.jurisdictionLabel || 'National'), {
    max: 100,
    multiline: false,
  });

  if (!stage) {
    return { ok: false, errorCode: 'invalid_stage', error: 'Select a valid acknowledgement stage (SGRC, Ombudsperson, or Regulator).' };
  }
  if (authorityOrOfficeName.length < 3) {
    return { ok: false, errorCode: 'invalid_office', error: 'Enter the receiving committee, ombudsperson office, or portal name.' };
  }
  if (!isRealDate(submittedDate)) {
    return { ok: false, errorCode: 'invalid_submitted_date', error: 'Provide a valid YYYY-MM-DD submission date.' };
  }
  if (acknowledgementDate && (!isRealDate(acknowledgementDate) || acknowledgementDate < submittedDate)) {
    return {
      ok: false,
      errorCode: 'invalid_ack_date',
      error: 'Acknowledgement date must be a valid YYYY-MM-DD date on or after submission date.',
    };
  }

  const idSeed = `${stage}|${authorityOrOfficeName}|${submittedDate}|${existingRecords.length}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < idSeed.length; i += 1) {
    h ^= idSeed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const id = `ACK-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  const statutoryReferenceDays = stage === 'university_ombudsperson' ? 30 : stage === 'institution_sgrc' ? 21 : 30;
  const referenceEval = evaluateAcknowledgementWindow(
    { stage, submittedDate, statutoryReferenceDays },
    { referenceDate: toUtcDateString(now) }
  );

  const record = {
    id,
    stage,
    authorityOrOfficeName,
    schemeYear,
    jurisdictionLabel,
    submittedDate,
    acknowledgementDate: acknowledgementDate || '',
    maskedDocketLabel: maskedDocketLabel || 'PENDING',
    status,
    statutoryReferenceDays,
    windowEvaluation: referenceEval,
    recordedAt: new Date(now instanceof Date ? now.getTime() : Number(now) || Date.now()).toISOString(),
  };

  const nextRecords = [...(Array.isArray(existingRecords) ? existingRecords : []), record];
  const duplicates = detectAcknowledgementDuplicates(nextRecords);
  return {
    ok: true,
    record,
    records: nextRecords,
    duplicates,
    hasDuplicate: duplicates.length > 0,
  };
}

/**
 * Evaluates the Student Grievance & Ombudsperson escalation route for a given jurisdiction,
 * university type, service category, academic/scheme year, and current institutional status.
 * Explicitly avoids outcome guarantees or legal advice.
 */
export function evaluateEscalationRoute({
  state = 'All',
  institutionType = 'state_public_university',
  serviceCategory = 'sgrc_institution_grievance',
  requesterRole = 'enrolled_student',
  schemeYear = '2026-27',
  sgrcAvailable = true,
  sgrcDaysElapsed = 0,
  authorities = [],
  services = [],
  now = Date.now(),
} = {}) {
  const safeInstType = INSTITUTION_TYPES.includes(institutionType) ? institutionType : 'state_public_university';
  const safeCategory = SERVICE_CATEGORIES.includes(serviceCategory) ? serviceCategory : 'sgrc_institution_grievance';
  const safeRole = REQUESTER_ROLES.includes(requesterRole) ? requesterRole : 'enrolled_student';

  const authPartition = partitionRecordsWithEdgeCases(authorities, { now });
  const svcPartition = partitionRecordsWithEdgeCases(services, { now });

  const matchingAuthorities = authPartition.active.filter((auth) => {
    const jMatch = state === 'All' ? true : matchesJurisdiction(auth, { state });
    const cMatch =
      auth.serviceCategory === safeCategory ||
      auth.authorityLevel === 'central_regulator' ||
      (state !== 'All' && auth.authorityLevel === 'state_higher_education');
    const yMatch = !schemeYear || schemeYear === 'All' || auth.schemeYear === schemeYear;
    const iMatch = !Array.isArray(auth.institutionTypes) || auth.institutionTypes.includes(safeInstType);
    return jMatch && cMatch && yMatch && iMatch;
  });

  const matchingServices = svcPartition.active.filter((svc) => {
    const jMatch = state === 'All' ? true : matchesJurisdiction(svc, { state });
    const cMatch = svc.serviceCategory === safeCategory;
    const yMatch = !schemeYear || schemeYear === 'All' || svc.schemeYear === schemeYear;
    const iMatch = !Array.isArray(svc.institutionTypes) || svc.institutionTypes.includes(safeInstType);
    return jMatch && cMatch && yMatch && iMatch;
  });

  const primaryService = matchingServices[0] || svcPartition.active.find((s) => s.serviceCategory === safeCategory) || svcPartition.active[0] || null;
  const primaryAuthority =
    matchingAuthorities.find((a) => a.jurisdiction?.level === 'state' && a.serviceCategory === safeCategory) ||
    matchingAuthorities.find((a) => a.jurisdiction?.level === 'state') ||
    matchingAuthorities[0] ||
    authPartition.active[0] ||
    null;

  const warnings = [];
  if (!primaryService) {
    warnings.push('No exact active workflow pathway matched the selected filters. Showing fallback UGC / State guidance — confirm directly with the University Registrar.');
  }
  [...authPartition.alerts, ...svcPartition.alerts]
    .filter((a) => a.recordId === primaryService?.id || a.recordId === primaryAuthority?.id || a.type === 'duplicate_record')
    .forEach((a) => warnings.push(a.message));

  if (!sgrcAvailable) {
    warnings.push(
      'If the institution has not constituted an SGRC or its portal contact is missing, document the gap with screenshots/circular date and escalate directly to the University Ombudsperson and UGC e-Samadhaan.'
    );
  }
  if (Number(sgrcDaysElapsed) >= 21) {
    warnings.push(
      'More than ~15 working days (21 calendar days) have elapsed since SGRC filing. Under UGC Regulations 2023 guidance, check whether an appeal to the University Ombudsperson or UGC e-Samadhaan escalation is appropriate (turnaround is not guaranteed).'
    );
  }
  if (safeInstType === 'state_public_university' || safeInstType === 'state_private_university') {
    warnings.push(
      'Jurisdiction rule: CPGRAMS generally routes Central Government / Central University matters; for State Public or State Private Universities, check the University Ombudsperson, State Higher Education Department, and UGC e-Samadhaan.'
    );
  }

  const checklist = [
    ...(Array.isArray(primaryService?.checklists) ? primaryService.checklists : []),
    'Keep a dated copy of your SGRC complaint and stamped/digital diary acknowledgement.',
    'Maintain a neutral confidential chronology without pasting OTPs, passwords, Aadhaar/APAAR, or full bank numbers.',
    ...(safeRole === 'prospective_withdrawn_student'
      ? ['Include dated admission withdrawal / cancellation acknowledgement and fee-payment receipt copy for UGC fee-refund checks.']
      : []),
    ...(safeCategory === 'fee_refund_document_return'
      ? ['Do not surrender original certificates without an official itemized receipt; cite UGC fee-refund & certificate-retention rules with official circular year.']
      : []),
  ];

  const escalationLadder = [
    {
      step: 1,
      tier: 'Institution Nodal Officer / Head of Department / Proctor',
      guidance: 'Submit a neutral, dated written representation for clerical corrections, exam form errors, or fee-ledger clarifications and retain receipt.',
    },
    {
      step: 2,
      tier: 'Institution Student Grievance Redressal Committee (SGRC) — or ICC / Anti-Ragging Committee where specialized',
      guidance: 'File formal grievance with SGRC (UGC Regulations 2023 statutory reference: 15 working days for report; not guaranteed). Record diary number in Acknowledgement Tracker.',
    },
    {
      step: 3,
      tier: 'University Ombudsperson (Lokpal)',
      guidance: 'Appeal within 15 days of SGRC decision or institutional non-redressal (statutory reference: 30 days endeavour; Rs. 0 statutory appeal fee under UGC norms).',
    },
    {
      step: 4,
      tier: 'Statutory Regulator / Higher Education Department (UGC e-Samadhaan, State HED, AICTE, or CPGRAMS for Central Universities)',
      guidance: 'Escalate if SGRC/Ombudsperson is unconstituted, non-responsive, or violating published UGC Regulations; attach masked acknowledgement dockets only.',
    },
  ];

  return {
    outcomeGuaranteed: false,
    legalAdviceProvided: false,
    disciplinaryOutcomeGuaranteed: false,
    jurisdictionLabel: primaryAuthority?.jurisdictionLabel || (state === 'All' ? 'National' : state),
    schemeYear: primaryService?.schemeYear || primaryAuthority?.schemeYear || schemeYear,
    effectiveFrom: primaryService?.effectiveFrom || primaryAuthority?.effectiveFrom || '',
    effectiveTo: primaryService?.effectiveTo || primaryAuthority?.effectiveTo || null,
    institutionType: safeInstType,
    serviceCategory: safeCategory,
    requesterRole: safeRole,
    primaryAuthority,
    primaryService,
    matchingAuthorities,
    matchingServices,
    checklist: [...new Set(checklist)],
    escalationLadder,
    warnings: [...new Set(warnings)],
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    nonLegalAdvisoryNotice: NON_LEGAL_ADVISORY_NOTICE,
  };
}

/**
 * Builds a plain-text [FILL OFFLINE] printable evidence, chronology, and escalation summary.
 */
export function buildPrintableEscalationSummary({
  plan = null,
  chronology = [],
  evidenceItems = [],
  acknowledgements = [],
  completedChecklistIds = [],
  notes = '',
} = {}) {
  const safeNotes = minimizeForExternal(sanitizePlainText(String(notes || ''), { max: 400, multiline: true }));
  const sourceUrl = plan?.primaryService?.source?.sourceUrl || plan?.primaryAuthority?.source?.sourceUrl || 'Verify on ugc.gov.in / samadhaan.ugc.ac.in';
  const verifiedAt = plan?.primaryService?.source?.verifiedAt || plan?.primaryAuthority?.source?.verifiedAt || 'Unverified';
  const lines = [
    '=== PUBLIC UNIVERSITY STUDENT GRIEVANCE & OMBUDSPERSON ESCALATION SUMMARY ===',
    `Disclaimer: ${NON_GUARANTEE_NOTICE}`,
    `Boundary: ${NON_LEGAL_ADVISORY_NOTICE}`,
    '',
    `Jurisdiction: ${plan?.jurisdictionLabel || 'National'}`,
    `Academic / Scheme Year: ${plan?.schemeYear || '2026-27'}`,
    `Effective Window: ${plan?.effectiveFrom || 'N/A'} to ${plan?.effectiveTo || 'Active (no expiry listed)'}`,
    `Institution Type: ${plan?.institutionType || 'state_public_university'}`,
    `Grievance Pathway: ${plan?.primaryService?.title || plan?.serviceCategory || 'SGRC / Ombudsperson Route'}`,
    `Primary Authority: ${plan?.primaryAuthority?.authorityName || 'Verify University Registrar / UGC'}`,
    `Official Source: ${sourceUrl} (Verified: ${verifiedAt})`,
    '',
    '--- STUDENT DETAILS [FILL OFFLINE ON PAPER ONLY — NEVER STORE IN BROWSER] ---',
    'Student Name: [FILL OFFLINE]',
    'University / College Name & Campus: [FILL OFFLINE]',
    'Enrolment / Roll Number & Programme: [FILL OFFLINE]',
    'Contact Email / Phone: [FILL OFFLINE]',
    '',
    '--- CONFIDENTIAL CHRONOLOGY (FACTUAL, LOCAL ONLY) ---',
    ...(chronology.length > 0
      ? chronology.map(
          (c, i) =>
            `${i + 1}. ${c.eventDate} | ${c.stage} (${c.actorOrOffice}): ${c.factualSummary} [Ref: ${c.evidenceRefLabel || 'NONE'}]`
        )
      : ['No chronology entries recorded.']),
    '',
    '--- PRIVATE EVIDENCE INDEX (NON-IDENTIFYING METADATA) ---',
    ...(evidenceItems.length > 0
      ? evidenceItems.map(
          (e, i) =>
            `${i + 1}. [${e.status}] ${e.title} (${e.itemType}) — Date: ${e.evidenceDate} | Channel: ${e.channelUsed} | Masked Ref: ${e.maskedReferenceLabel} | Stored: ${e.physicalStorageHint}`
        )
      : ['No evidence items recorded yet.']),
    '',
    '--- ACKNOWLEDGEMENT & WINDOW TRACKER ---',
    ...(acknowledgements.length > 0
      ? acknowledgements.map(
          (a, i) =>
            `${i + 1}. ${a.stage} — ${a.authorityOrOfficeName} | Submitted: ${a.submittedDate} | Ack Date: ${a.acknowledgementDate || 'Pending'} | Docket: ${a.maskedDocketLabel} | Status: ${a.status} (${a.windowEvaluation?.guidance || ''})`
        )
      : ['No acknowledgements tracked yet.']),
    '',
    '--- PREPARATION CHECKLIST ---',
    ...(plan?.checklist || []).map((item, idx) => {
      const done = completedChecklistIds.includes(`chk-${idx}`) || completedChecklistIds.includes(item);
      return `[${done ? 'x' : ' '}] ${item}`;
    }),
  ];

  if (safeNotes) {
    lines.push('', '--- PRIVATE PREP NOTES (MINIMISED) ---', safeNotes);
  }

  return lines.join('\n');
}

/**
 * Aggregates user discrepancy reports by authority, jurisdiction, academic year, and category,
 * suppressing small counts (< SUPPRESSION_THRESHOLD = 5) to protect student privacy.
 */
export function buildGrievanceReportSummary(reports = [], { suppressBelow = SUPPRESSION_THRESHOLD } = {}) {
  const list = Array.isArray(reports) ? reports : [];
  const threshold = Number.isInteger(suppressBelow) && suppressBelow > 0 ? suppressBelow : SUPPRESSION_THRESHOLD;
  const groups = new Map();

  for (const r of list) {
    if (!isObject(r)) continue;
    const key = `${text(r.authorityId)}||${text(r.jurisdictionLabel)}||${text(r.schemeYear)}||${text(r.category)}`;
    if (!groups.has(key)) {
      groups.set(key, {
        authorityId: text(r.authorityId),
        jurisdictionLabel: text(r.jurisdictionLabel) || 'Unknown',
        schemeYear: text(r.schemeYear) || 'Unspecified',
        category: text(r.category) || 'general_correction',
        count: 0,
        pendingCount: 0,
        approvedCount: 0,
      });
    }
    const bucket = groups.get(key);
    bucket.count += 1;
    if (r.status === 'pending_review') bucket.pendingCount += 1;
    if (r.status === 'approved') bucket.approvedCount += 1;
  }

  const aggregates = [...groups.values()].map((g) => {
    const suppressed = g.count > 0 && g.count < threshold;
    return {
      authorityId: g.authorityId,
      jurisdictionLabel: g.jurisdictionLabel,
      schemeYear: g.schemeYear,
      category: g.category,
      count: suppressed ? null : g.count,
      displayCount: suppressed ? `Suppressed (<${threshold})` : String(g.count),
      suppressed,
      pendingCount: suppressed ? null : g.pendingCount,
      approvedCount: suppressed ? null : g.approvedCount,
      origin: 'user_report',
    };
  });

  return {
    totalReports: list.length,
    suppressionThreshold: threshold,
    aggregates,
    officialRecordsModified: false,
    origin: 'user_report',
  };
}

/**
 * Formats an immutable, auditable correction history ledger from review transitions.
 */
export function buildAuditableCorrectionLedger(history = []) {
  const list = Array.isArray(history) ? history : [];
  return list
    .filter((entry) => isObject(entry))
    .map((entry) => ({
      timestamp: text(entry.timestamp),
      reportId: text(entry.reportId),
      authorityId: text(entry.authorityId),
      jurisdictionLabel: text(entry.jurisdictionLabel),
      schemeYear: text(entry.schemeYear),
      previousStatus: text(entry.previousStatus) || 'none',
      nextStatus: text(entry.nextStatus) || 'pending_review',
      reviewerId: text(entry.reviewerId) || 'human-reviewer',
      reason: sanitizePlainText(String(entry.reason || ''), { max: 300, multiline: false }),
      officialRecordsUnchanged: true,
    }));
}

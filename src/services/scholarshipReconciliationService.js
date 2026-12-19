/**
 * @file scholarshipReconciliationService.js
 * @description Core domain engine for Scholarship Disbursement Reconciliation and
 * Institution Verification Workflow (#3832).
 *
 * Guarantees:
 * - Jurisdiction and scheme/exam year are preserved and surfaced on every evaluation.
 * - Every rule, fee cap, stage, and procedure links to an official source & verification timestamp.
 * - Stale (>90d), expired, missing, conflicting, changed, and unavailable states are surfaced explicitly.
 * - Official verified records are strictly separated from unverified user reports.
 * - Human verification queue produces an append-only auditable correction history.
 * - Privacy-by-default: rejects Aadhaar, PAN, IFSC, bank account numbers, phone, email, OTP, password, biometrics.
 * - No eligibility, payment, legal, or service outcome is ever guaranteed or fabricated.
 */

import {
  CONTEXTUAL_GLOSSARY,
  INITIAL_CORRECTION_HISTORY,
  INITIAL_USER_REPORTS,
  INSTITUTION_VERIFICATION_CHECKS,
  JURISDICTION_OPTIONS,
  MAX_VERIFICATION_AGE_DAYS,
  PAYMENT_RECONCILIATION_CASES,
  RECORD_STATUSES,
  SCHOLARSHIP_AUTHORITIES,
  SCHOLARSHIP_DOCUMENT_CHECKLIST,
  SCHOLARSHIP_WORKFLOW_RECORDS,
  SCHEME_YEARS,
  SCHEME_YEAR_STAGES,
} from '../data/scholarshipReconciliationData.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export {
  CONTEXTUAL_GLOSSARY,
  INITIAL_CORRECTION_HISTORY,
  INITIAL_USER_REPORTS,
  INSTITUTION_VERIFICATION_CHECKS,
  JURISDICTION_OPTIONS,
  MAX_VERIFICATION_AGE_DAYS,
  PAYMENT_RECONCILIATION_CASES,
  RECORD_STATUSES,
  SCHOLARSHIP_AUTHORITIES,
  SCHOLARSHIP_DOCUMENT_CHECKLIST,
  SCHOLARSHIP_WORKFLOW_RECORDS,
  SCHEME_YEARS,
  SCHEME_YEAR_STAGES,
};

export const NO_GUARANTEE_DISCLAIMER =
  'Informational Guidance Only — No Outcome Guaranteed: Civic Help Setu does not verify individual eligibility, approve institution KYC, or guarantee scholarship sanction or bank credit. Final verification and disbursement decisions rest solely with your Institution Nodal Officer, the State/Central Scholarship Authority, and PFMS/NPCI.';

export const PRIVACY_BY_DEFAULT_NOTICE =
  'Privacy-by-Default: Never enter OTPs, portal passwords, Aadhaar numbers, PAN, full bank account numbers, IFSC codes, phone numbers, email addresses, or biometric details. All progress is stored locally only with your consent using masked references.';

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'admin',
  'nodal_officer',
  'maintainer',
]);

const DEFAULT_OFFICIAL_DOMAINS = Object.freeze(['gov.in', 'nic.in', 'ac.in', 'edu.in']);
const SHORTENER_RE = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd)$/i;
const IPV4_RE = /^\d{1,3}(\.\d{1,3}){3}$/;
const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const PII_PATTERNS = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Aadhaar-like number
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN
  /\b[A-Z]{4}0[A-Z0-9]{6}\b/i, // IFSC code
  /\b\d{9,18}\b/, // Bank account / long sensitive numeric identifier
  /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/, // Indian mobile phone
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email address
  /\b(?:otp|password|passcode|mpin|pin|biometric|fingerprint|iris|cvv)\b\s*[:=#-]?\s*\S+/i,
  /\b(?:otp|password|biometric|fingerprint|iris)\b/i,
];

const SENSITIVE_KEY_RE = /\b(aadhaar|aadhar|pan|ifsc|bankaccount|accountnumber|phone|mobile|email|otp|password|passcode|pin|mpin|biometric)\b/i;

/**
 * Checks whether any string or nested payload contains forbidden PII or credentials.
 */
export function hasForbiddenScholarshipPII(payload) {
  if (payload === null || payload === undefined) return false;
  if (typeof payload === 'string') {
    return PII_PATTERNS.some((re) => re.test(payload));
  }
  if (Array.isArray(payload)) {
    return payload.some((item) => hasForbiddenScholarshipPII(item));
  }
  if (typeof payload === 'object') {
    return Object.entries(payload).some(([key, val]) => {
      if (SENSITIVE_KEY_RE.test(key) && val !== null && val !== undefined && String(val).trim() !== '') {
        return true;
      }
      return hasForbiddenScholarshipPII(val);
    });
  }
  return false;
}

/**
 * Parses a strict YYYY-MM-DD calendar day or returns null.
 */
export function parseIsoDay(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 10);
  const match = ISO_DAY_RE.exec(trimmed);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    return null;
  }
  return trimmed;
}

/**
 * Extracts calendar day (YYYY-MM-DD) in IST from a Date, ISO string, or timestamp.
 */
export function toIstCalendarDay(referenceDate = new Date()) {
  const ms = referenceDate instanceof Date ? referenceDate.getTime() : new Date(referenceDate).getTime();
  if (Number.isNaN(ms)) {
    throw new TypeError('Invalid referenceDate provided.');
  }
  return new Date(ms + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const dayDiff = (fromDay, toDay) => {
  const start = Date.parse(`${fromDay}T00:00:00Z`);
  const end = Date.parse(`${toDay}T00:00:00Z`);
  return Math.round((end - start) / 86400000);
};

/**
 * Validates that an official source URL uses HTTPS on an official Indian government/academic domain.
 */
export function validateOfficialSourceUrl(url) {
  if (!url || typeof url !== 'string') {
    return { ok: false, reason: 'missing_official_source_url', host: null };
  }
  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    return { ok: false, reason: 'invalid_url_syntax', host: null };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'source_not_https', host: parsed.hostname.toLowerCase() };
  }
  const host = parsed.hostname.toLowerCase();
  if (IPV4_RE.test(host) || SHORTENER_RE.test(host)) {
    return { ok: false, reason: 'shortener_or_ip_blocked', host };
  }
  const isOfficial = DEFAULT_OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  if (!isOfficial) {
    return { ok: false, reason: 'non_official_domain', host };
  }
  return { ok: true, reason: null, host };
}

/**
 * Evaluates a scholarship workflow record for provenance, freshness, expiry,
 * missing fields, changed notices, conflicting rules, and service unavailability.
 */
export function evaluateWorkflowRecord(
  record,
  referenceDate = new Date(),
  { maxVerificationAgeDays = MAX_VERIFICATION_AGE_DAYS } = {}
) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: RECORD_STATUSES.UNAVAILABLE,
      statusLabel: 'Unavailable',
      canRelyOnAsCurrent: false,
      isStale: false,
      isExpired: false,
      hasMissingData: true,
      hasConflict: false,
      hasChangedNotice: false,
      verificationAgeDays: null,
      provenanceValid: false,
      issues: ['missing_record'],
      transparencyNotices: ['Record missing or unreadable; no official rules can be displayed.'],
    };
  }

  const today = toIstCalendarDay(referenceDate);
  const issues = [];
  const transparencyNotices = [];

  if (!record.issuingAuthority || !String(record.issuingAuthority).trim()) {
    issues.push('missing_issuing_authority');
  }
  if (!record.jurisdictionCode || !String(record.jurisdictionCode).trim()) {
    issues.push('missing_jurisdiction');
  }
  if (!record.schemeYear || !String(record.schemeYear).trim()) {
    issues.push('missing_scheme_year');
  }

  const sourceCheck = validateOfficialSourceUrl(record.officialSourceUrl);
  if (!sourceCheck.ok) {
    issues.push(sourceCheck.reason);
  }

  const verifiedDay = parseIsoDay(record.lastVerifiedAt);
  let verificationAgeDays = null;
  let isStale = record.status === RECORD_STATUSES.STALE_LINK;

  if (!verifiedDay) {
    issues.push('missing_or_invalid_verification_timestamp');
    isStale = true;
  } else if (verifiedDay > today) {
    issues.push('verification_timestamp_in_future');
    isStale = true;
  } else {
    verificationAgeDays = dayDiff(verifiedDay, today);
    if (verificationAgeDays > maxVerificationAgeDays) {
      isStale = true;
      issues.push('stale_verification_timestamp');
    }
  }

  const effectiveUntilDay = record.effectiveUntil ? parseIsoDay(record.effectiveUntil) : null;
  const isExpired =
    record.status === RECORD_STATUSES.EXPIRED ||
    Boolean(effectiveUntilDay && effectiveUntilDay < today);

  if (isExpired) {
    issues.push('scheme_window_expired');
  }

  const hasMissingData =
    record.status === RECORD_STATUSES.MISSING_DATA ||
    (Array.isArray(record.missingFields) && record.missingFields.length > 0);

  const hasConflict =
    record.status === RECORD_STATUSES.CONFLICTING_RULES || Boolean(record.conflictDetails);

  const hasChangedNotice = record.status === RECORD_STATUSES.CHANGED_NOTICE;
  const isUnavailable = record.status === RECORD_STATUSES.UNAVAILABLE;

  let effectiveStatus = record.status || RECORD_STATUSES.AWAITING_VERIFICATION;
  let statusLabel = 'Verified Active';

  if (isUnavailable) {
    effectiveStatus = RECORD_STATUSES.UNAVAILABLE;
    statusLabel = 'Service Unavailable';
    transparencyNotices.push(
      'Official portal or scheme-year circular is currently unavailable; deadlines and amounts are withheld rather than guessed.'
    );
  } else if (isExpired) {
    effectiveStatus = RECORD_STATUSES.EXPIRED;
    statusLabel = 'Expired / Closed Cycle';
    transparencyNotices.push(
      `This scheme-year cycle (${record.schemeYear}) expired on ${effectiveUntilDay || 'record close'}. Use only for arrear payment reconciliation or grievance history.`
    );
  } else if (isStale || !sourceCheck.ok) {
    effectiveStatus = RECORD_STATUSES.STALE_LINK;
    statusLabel = 'Stale Link / Needs Re-verification';
    transparencyNotices.push(
      `Source verification is stale (${verificationAgeDays ?? 'unknown'} days old; limit ${maxVerificationAgeDays} days) or invalid. Do not treat as current without rechecking the official portal.`
    );
  } else if (hasConflict) {
    effectiveStatus = RECORD_STATUSES.CONFLICTING_RULES;
    statusLabel = 'Conflicting Official Rules';
    transparencyNotices.push(
      record.conflictDetails?.summary ||
        'Conflicting official circulars detected. Both cited official sources are shown side-by-side.'
    );
  } else if (hasChangedNotice) {
    effectiveStatus = RECORD_STATUSES.CHANGED_NOTICE;
    statusLabel = 'Changed Notice (Updated Circular)';
    transparencyNotices.push(
      `Updated official circular (${record.noticeReference || 'Revised Notice'}): ${record.changedRuleSummary || 'Rules updated for this scheme year.'}`
    );
  } else if (hasMissingData) {
    effectiveStatus = RECORD_STATUSES.MISSING_DATA;
    statusLabel = 'Active (Partial Data — Unlisted Fields Marked Missing)';
    transparencyNotices.push(
      'Some fields (e.g., district treasury release schedule) are not published on the official source and are explicitly shown as missing.'
    );
  } else if (record.status === RECORD_STATUSES.AWAITING_VERIFICATION) {
    effectiveStatus = RECORD_STATUSES.AWAITING_VERIFICATION;
    statusLabel = 'Awaiting Human Verification';
    transparencyNotices.push('Pending maintainer review against a dated official circular.');
  }

  const provenanceValid = sourceCheck.ok && Boolean(verifiedDay) && verifiedDay <= today && Boolean(record.issuingAuthority);
  const canRelyOnAsCurrent =
    provenanceValid && !isUnavailable && !isExpired && !isStale && effectiveStatus !== RECORD_STATUSES.AWAITING_VERIFICATION;

  return {
    ...record,
    effectiveStatus,
    statusLabel,
    canRelyOnAsCurrent,
    isStale,
    isExpired,
    isUnavailable,
    hasMissingData,
    hasConflict,
    hasChangedNotice,
    verificationAgeDays,
    provenanceValid,
    issues,
    transparencyNotices,
  };
}

/**
 * Detects duplicate records by id or by (schemeCode + jurisdictionCode + schemeYear).
 */
export function detectDuplicateRecords(records = SCHOLARSHIP_WORKFLOW_RECORDS) {
  const seenIds = new Map();
  const seenComposite = new Map();
  const duplicates = [];

  for (const rec of records) {
    if (!rec || typeof rec !== 'object') continue;
    if (rec.id) {
      if (seenIds.has(rec.id)) {
        duplicates.push({ type: 'duplicate_id', key: rec.id, recordId: rec.id });
      } else {
        seenIds.set(rec.id, true);
      }
    }
    const composite = `${rec.schemeCode || ''}::${rec.jurisdictionCode || ''}::${rec.schemeYear || ''}`;
    if (rec.schemeCode && rec.jurisdictionCode && rec.schemeYear) {
      if (seenComposite.has(composite)) {
        duplicates.push({
          type: 'duplicate_scheme_jurisdiction_year',
          key: composite,
          recordId: rec.id,
          firstRecordId: seenComposite.get(composite),
        });
      } else {
        seenComposite.set(composite, rec.id);
      }
    }
  }

  return duplicates;
}

/**
 * Filters evaluated workflow records by jurisdiction, schemeYear, effectiveStatus, and searchQuery.
 */
export function filterScholarshipWorkflows(
  filters = {},
  referenceDate = new Date(),
  records = SCHOLARSHIP_WORKFLOW_RECORDS,
  options = {}
) {
  const {
    jurisdictionCode = 'ALL',
    schemeYear = 'ALL',
    status = 'ALL',
    searchQuery = '',
  } = filters;

  const q = String(searchQuery || '').trim().toLowerCase();

  return records
    .map((rec) => evaluateWorkflowRecord(rec, referenceDate, options))
    .filter((rec) => {
      if (jurisdictionCode !== 'ALL' && rec.jurisdictionCode !== jurisdictionCode) return false;
      if (schemeYear !== 'ALL' && rec.schemeYear !== schemeYear) return false;
      if (status !== 'ALL' && rec.effectiveStatus !== status) return false;
      if (q) {
        const hay = [
          rec.schemeName,
          rec.schemeCode,
          rec.jurisdictionName,
          rec.jurisdictionCode,
          rec.schemeYear,
          rec.issuingAuthority,
          rec.plainLanguageSummary,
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
 * Evaluates Institution Verification Readiness (non-binding guidance).
 */
export function evaluateInstitutionVerification(input = {}) {
  const {
    jurisdictionCode = 'ALL_INDIA',
    schemeYear = '2026-27',
    instituteListed = 'yes',
    inoActive = 'yes',
    feeMasterLocked = 'yes',
    affiliationValid = 'yes',
    defectReturned = 'no',
    isPortalUnavailable = false,
  } = input;

  if (isPortalUnavailable) {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'unavailable',
      headline: 'Institution Registry Lookup Unavailable',
      plainLanguageSummary:
        'Live portal verification status is unavailable right now. Keep your bonafide certificate and fee receipt ready and verify directly with your college INO.',
      actionSteps: [
        'Ask your college scholarship desk for the active AISHE/U-DISE code and INO acknowledgement.',
        'Do not share portal passwords or OTPs with intermediaries.',
      ],
      authorityRole: 'Institute Nodal Officer (L1) / District Nodal Officer (L2)',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (instituteListed === 'no') {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'institution_not_listed',
      headline: 'Institution Not Listed on Scholarship Portal',
      plainLanguageSummary:
        'Students cannot register an unlisted college. Your Principal/INO must apply for AISHE/U-DISE mapping and KYC approval through the District Nodal Officer.',
      actionSteps: [
        'Collect your college AISHE/U-DISE code and recognition letter reference.',
        'Submit a written request to the college Principal/INO asking them to complete portal KYC with the District Nodal Officer.',
      ],
      authorityRole: 'Institute Principal & District Nodal Officer (L2)',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (defectReturned === 'yes') {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'defective_returned',
      headline: 'Application Returned as Defective — Resubmission Needed',
      plainLanguageSummary:
        'A "Defective" mark is reversible if corrected before the portal defect deadline. Check the exact INO/DNO remark (income certificate, bonafide stamp, or fee breakup) and re-upload.',
      actionSteps: [
        'Read the exact defect remark on the official scholarship portal.',
        'Upload the corrected document and obtain a dated re-submission receipt.',
      ],
      authorityRole: 'Applicant -> Institute Nodal Officer (L1)',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (inoActive === 'no') {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'pending_ino',
      headline: 'Stalled at Institute Nodal Officer (INO) Verification',
      plainLanguageSummary:
        'Your form cannot advance to the District Officer until an active INO completes biometric/face-auth verification on the portal.',
      actionSteps: [
        'Confirm who the current designated INO is at your institution.',
        'If the INO position is vacant, escalate to the Principal and District Welfare Office with your masked application reference.',
      ],
      authorityRole: 'Institute Nodal Officer (L1) / Principal',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (feeMasterLocked === 'no' || affiliationValid === 'no') {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'expired_affiliation',
      headline: 'Course Fee Master or Session Affiliation Pending Lock',
      plainLanguageSummary:
        'Unless your institution locks the current academic year course fee structure and valid affiliation, fee reimbursement claims may be trimmed or held.',
      actionSteps: [
        'Compare your fee receipt against the portal course master entry with your college accounts clerk.',
        'Keep the official non-refundable fee breakup slip ready for DNO scrutiny.',
      ],
      authorityRole: 'Institution Accounts / University Affiliation Cell',
      officialSourceUrl: 'https://socialjustice.gov.in/schemes/post-matric-sc',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (
    instituteListed === 'unsure' ||
    inoActive === 'unsure' ||
    feeMasterLocked === 'unsure' ||
    affiliationValid === 'unsure'
  ) {
    return {
      jurisdictionCode,
      schemeYear,
      verificationState: 'awaiting_verification',
      headline: 'Institution Checks Incomplete — Confirm Missing Items',
      plainLanguageSummary:
        'Some institution checks are marked "Unsure". Verify AISHE/U-DISE listing, active INO status, and locked course fee master directly with your college office.',
      actionSteps: [
        'Ask your college scholarship cell for confirmation of AISHE/U-DISE mapping and active INO KYC.',
        'Keep your bonafide certificate and current-year fee receipt safely stored locally.',
      ],
      authorityRole: 'Institute Nodal Officer (L1)',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  return {
    jurisdictionCode,
    schemeYear,
    verificationState: 'ready_for_nodal_forwarding',
    headline: 'Institution Verification Checklist Complete (Applicant-Reported)',
    plainLanguageSummary:
      'Based on your answers, the institution-side prerequisites look ready for L2 District/State Nodal scrutiny. Official approval still depends on the government portal review.',
    actionSteps: [
      'Save your INO verification date in the Grievance Chronology tracker.',
      'Monitor District/State Nodal Officer scrutiny SLA (published 21 days for standard cycles).',
    ],
    authorityRole: 'District / State Nodal Officer (L2)',
    officialSourceUrl: 'https://scholarships.gov.in/',
    lastVerifiedAt: '2026-12-01T10:00:00Z',
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Reconciles Scholarship Portal status vs PFMS status vs Bank Passbook Credit.
 */
export function reconcilePaymentVsBankCredit({
  portalStatus = 'sanctioned',
  pfmsStatus = 'not_found',
  bankCreditStatus = 'not_credited',
  jurisdictionCode = 'ALL_INDIA',
  schemeYear = '2026-27',
  centralSharePercent = 60,
  stateSharePercent = 40,
} = {}) {
  const exact = PAYMENT_RECONCILIATION_CASES.find(
    (c) =>
      c.portalStatus === portalStatus &&
      c.pfmsStatus === pfmsStatus &&
      c.bankCreditStatus === bankCreditStatus
  );

  if (exact) {
    return {
      ...exact,
      jurisdictionCode,
      schemeYear,
      shareBreakdownNote:
        centralSharePercent != null && stateSharePercent != null
          ? `Scheme split reference: ${centralSharePercent}% Central share / ${stateSharePercent}% State share (may arrive in separate tranches).`
          : 'Central/State split is not stated on the checked official record.',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  if (portalStatus === 'not_sanctioned' || portalStatus === 'pending_nodal') {
    return {
      id: 'pre_sanction_pending',
      portalStatus,
      pfmsStatus,
      bankCreditStatus,
      jurisdictionCode,
      schemeYear,
      diagnosisCode: 'PRE_SANCTION_PENDING',
      headline: 'Application has not reached Sanction Order yet',
      plainLanguageExplanation:
        'PFMS only receives records after your District/State Nodal Officer approves and generates a sanction order. Focus on INO/DNO verification first.',
      nextSafeSteps: [
        'Verify whether your form is awaiting INO (L1) or District/State Nodal Officer (L2) scrutiny.',
        'Check SLA elapsed days in the Grievance Chronology section below.',
      ],
      responsibleAuthority: 'Institute / District Nodal Officer',
      officialSourceUrl: 'https://scholarships.gov.in/',
      lastVerifiedAt: '2026-12-01T10:00:00Z',
      shareBreakdownNote: 'Payment file is not generated before sanction order issuance.',
      disclaimer: NO_GUARANTEE_DISCLAIMER,
    };
  }

  return {
    id: 'custom_mismatch_review',
    portalStatus,
    pfmsStatus,
    bankCreditStatus,
    jurisdictionCode,
    schemeYear,
    diagnosisCode: 'MANUAL_PORTAL_PFMS_RECONCILIATION',
    headline: 'Status combination requires direct PFMS & Portal status check',
    plainLanguageExplanation:
      'Your selected combination of portal status, PFMS status, and bank passbook does not match a standard pattern. Do not assume payment was lost or credited—check PFMS "Know Your Payment" and log the exact dated status.',
    nextSafeSteps: [
      'Take a note of the exact PFMS batch/transaction status date (without storing full account numbers or OTPs).',
      'Confirm Aadhaar-NPCI mapping at your home bank branch.',
      'Log the mismatch in your Grievance Chronology for an L2/PFMS inquiry.',
    ],
    responsibleAuthority: 'State Directorate / PFMS Helpdesk (1800-118-111)',
    officialSourceUrl: 'https://pfms.nic.in/SitePages/KnowYourPayment.aspx',
    lastVerifiedAt: '2026-12-05T09:30:00Z',
    shareBreakdownNote:
      centralSharePercent != null && stateSharePercent != null
        ? `Check Central (${centralSharePercent}%) and State (${stateSharePercent}%) tranches separately.`
        : 'Central/State split is not published for this record.',
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Evaluates SLA elapsed days for a specific stage in a grievance chronology.
 */
export function evaluateStageSla(stageId, eventDate, referenceDate = new Date()) {
  const stage = SCHEME_YEAR_STAGES.find((s) => s.id === stageId) || SCHEME_YEAR_STAGES[0];
  const validDay = parseIsoDay(eventDate);
  const today = toIstCalendarDay(referenceDate);

  const elapsedDays = validDay ? Math.max(0, dayDiff(validDay, today)) : 0;
  const expectedSlaDays = stage.expectedSlaDays;
  const isOverdue = stage.id !== 'bank_dbt_credit' && expectedSlaDays > 0 && elapsedDays > expectedSlaDays;
  const overdueDays = isOverdue ? elapsedDays - expectedSlaDays : 0;

  let escalationLevel = 'None (Within published stage timeline)';
  if (isOverdue) {
    if (stage.order <= 2) escalationLevel = 'L1: Institute Principal / INO Desk';
    else if (stage.order <= 3) escalationLevel = 'L2: District / State Scholarship Nodal Officer';
    else escalationLevel = 'L3: State Directorate / PFMS Helpdesk / CPGRAMS';
  }

  return {
    stageId: stage.id,
    stageTitle: stage.title,
    expectedSlaDays,
    elapsedDays,
    isOverdue,
    overdueDays,
    escalationLevel,
    responsibleRole: stage.responsibleRole,
    officialSourceUrl: stage.officialSourceUrl,
    lastVerifiedAt: stage.lastVerifiedAt,
  };
}

/**
 * Adds an applicant-recorded event to the grievance chronology after PII & duplicate checks.
 */
export function addGrievanceChronologyEvent(existingEvents = [], rawEvent = {}, referenceDate = new Date()) {
  if (!rawEvent || typeof rawEvent !== 'object') {
    throw new Error('Chronology event payload must be an object.');
  }
  if (hasForbiddenScholarshipPII(rawEvent)) {
    throw new Error(
      'Rejected: Do not enter Aadhaar, PAN, full bank account numbers, IFSC, phone numbers, emails, OTPs, passwords, or biometrics.'
    );
  }

  const stageId = String(rawEvent.stageId || '').trim();
  const stageExists = SCHEME_YEAR_STAGES.some((s) => s.id === stageId);
  if (!stageExists) {
    throw new Error('Select a valid scholarship workflow stage.');
  }

  const eventDate = parseIsoDay(rawEvent.eventDate);
  if (!eventDate) {
    throw new Error('Provide a valid event date (YYYY-MM-DD).');
  }

  const maskedRef = sanitizePlainText(String(rawEvent.maskedRef || ''), { max: 48 });
  if (!maskedRef) {
    throw new Error('Provide a masked application or grievance reference (e.g., NSP-2026-XXXX-419).');
  }

  const jurisdictionCode = String(rawEvent.jurisdictionCode || 'ALL_INDIA').trim();
  const schemeYear = String(rawEvent.schemeYear || '2026-27').trim();
  const note = sanitizePlainText(String(rawEvent.note || ''), { max: 240, multiline: false });
  const ticketRef = sanitizePlainText(String(rawEvent.ticketRef || ''), { max: 48 });

  const duplicate = existingEvents.find(
    (ev) =>
      ev.stageId === stageId &&
      ev.eventDate === eventDate &&
      ev.maskedRef.toLowerCase() === maskedRef.toLowerCase() &&
      ev.schemeYear === schemeYear
  );
  if (duplicate) {
    throw new Error('Duplicate chronology entry: this stage, date, scheme year, and masked reference already exist.');
  }

  const entry = {
    eventId: `chron_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    recordSource: 'user_recorded_unverified',
    stageId,
    eventDate,
    maskedRef,
    ticketRef,
    jurisdictionCode,
    schemeYear,
    note,
    createdAt: new Date(referenceDate).toISOString(),
  };

  const nextList = [...existingEvents, entry].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  return {
    entry,
    chronology: nextList.map((ev) => ({
      ...ev,
      sla: evaluateStageSla(ev.stageId, ev.eventDate, referenceDate),
    })),
  };
}

/**
 * Submits a user report for an incorrect, outdated, missing, or conflicting entry.
 * Strictly separated from official facts (`recordSource: 'user_reported_unverified'`).
 */
export function submitIncorrectEntryReport(existingReports = [], input = {}, referenceDate = new Date()) {
  if (!input || typeof input !== 'object') {
    throw new Error('Report input must be an object.');
  }
  if (hasForbiddenScholarshipPII(input)) {
    throw new Error(
      'Rejected: Do not include Aadhaar, PAN, bank account/IFSC, phone, email, OTPs, or passwords in issue reports.'
    );
  }

  const schemeRecordId = sanitizePlainText(String(input.schemeRecordId || ''), { max: 80 });
  const jurisdictionCode = sanitizePlainText(String(input.jurisdictionCode || 'ALL_INDIA'), { max: 24 });
  const schemeYear = sanitizePlainText(String(input.schemeYear || '2026-27'), { max: 16 });
  const issueCategory = sanitizePlainText(String(input.issueCategory || 'incorrect_rule'), { max: 40 });
  const summary = sanitizePlainText(String(input.summary || ''), { max: 300 });
  const proposedSourceUrl = String(input.proposedSourceUrl || '').trim();

  if (!schemeRecordId || !summary || summary.length < 8) {
    throw new Error('Provide the target scheme record and at least 8 characters describing the discrepancy.');
  }

  if (proposedSourceUrl) {
    const srcCheck = validateOfficialSourceUrl(proposedSourceUrl);
    if (!srcCheck.ok) {
      throw new Error(`Proposed official source URL rejected (${srcCheck.reason}). Use an https://*.gov.in or *.nic.in URL.`);
    }
  }

  const duplicate = existingReports.find(
    (rep) =>
      rep.verificationStatus === 'pending_human_review' &&
      rep.schemeRecordId === schemeRecordId &&
      rep.issueCategory === issueCategory &&
      rep.summary.toLowerCase() === summary.toLowerCase()
  );
  if (duplicate) {
    throw new Error('Duplicate report: a matching pending verification item is already in the queue.');
  }

  const report = {
    reportId: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    recordSource: 'user_reported_unverified',
    schemeRecordId,
    jurisdictionCode,
    schemeYear,
    issueCategory,
    summary,
    proposedSourceUrl: proposedSourceUrl || null,
    submittedAt: new Date(referenceDate).toISOString(),
    verificationStatus: 'pending_human_review',
    reviewedByRole: null,
    reviewedAt: null,
    reviewNote: null,
  };

  return {
    report,
    reports: [report, ...existingReports],
  };
}

/**
 * Processes a Human Verification Queue item and appends an immutable entry to correctionHistory.
 */
export function reviewHumanVerificationQueueItem(
  { reports = [], history = [] } = {},
  {
    reportId,
    decision,
    actorRole,
    officialSourceUrl = '',
    reviewNote = '',
    fieldChanged = 'status',
    previousValue = '',
    newValue = '',
  } = {},
  referenceDate = new Date()
) {
  const normalizedRole = String(actorRole || '').trim().toLowerCase();
  if (!ALLOWED_REVIEWER_ROLES.includes(normalizedRole)) {
    throw new Error('Unauthorized: human verification queue requires reviewer, admin, maintainer, or nodal_officer role.');
  }

  if (hasForbiddenScholarshipPII({ reviewNote, previousValue, newValue })) {
    throw new Error('Rejected: review notes and correction history entries must not contain personal identifiers.');
  }

  const targetIndex = reports.findIndex((r) => r.reportId === reportId);
  if (targetIndex === -1) {
    throw new Error('Report not found in human verification queue.');
  }
  const target = reports[targetIndex];
  if (target.verificationStatus !== 'pending_human_review') {
    throw new Error('This report has already been reviewed.');
  }

  const validDecisions = ['approve_correction', 'reject_report', 'mark_needs_reverification'];
  if (!validDecisions.includes(decision)) {
    throw new Error(`Unsupported review decision: ${decision}`);
  }

  const cleanedNote = sanitizePlainText(String(reviewNote || ''), { max: 240 });
  if (!cleanedNote) {
    throw new Error('Reviewer rationale note is required for the audit log.');
  }

  let verifiedSourceUrl = target.proposedSourceUrl || null;
  if (decision === 'approve_correction') {
    const candidateUrl = officialSourceUrl || target.proposedSourceUrl || '';
    const urlCheck = validateOfficialSourceUrl(candidateUrl);
    if (!urlCheck.ok) {
      throw new Error(
        `Approving an official correction requires a valid https://*.gov.in or *.nic.in source URL (${urlCheck.reason}).`
      );
    }
    verifiedSourceUrl = candidateUrl.trim();
  }

  const nowIso = new Date(referenceDate).toISOString();
  const nextStatus =
    decision === 'approve_correction'
      ? 'approved_official_correction'
      : decision === 'reject_report'
        ? 'rejected_unsubstantiated'
        : 'needs_official_reverification';

  const updatedReport = {
    ...target,
    verificationStatus: nextStatus,
    reviewedByRole: normalizedRole,
    reviewedAt: nowIso,
    reviewNote: cleanedNote,
  };

  const nextReports = reports.map((r, idx) => (idx === targetIndex ? updatedReport : r));

  const correctionEntry = {
    correctionId: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    reportId: target.reportId,
    schemeRecordId: target.schemeRecordId,
    jurisdictionCode: target.jurisdictionCode,
    schemeYear: target.schemeYear,
    action: nextStatus,
    fieldChanged: sanitizePlainText(String(fieldChanged || target.issueCategory), { max: 60 }),
    previousValue: sanitizePlainText(String(previousValue || 'Reported discrepancy'), { max: 160 }),
    newValue: sanitizePlainText(String(newValue || cleanedNote), { max: 200 }),
    actorRole: normalizedRole,
    officialSourceUrl: verifiedSourceUrl,
    rationale: cleanedNote,
    timestamp: nowIso,
  };

  return {
    updatedReport,
    reports: nextReports,
    correctionEntry,
    history: [correctionEntry, ...history],
  };
}

/**
 * Generates a printable, privacy-safe Evidence & Escalation Request Summary.
 */
export function buildPrintableEvidenceSummary({
  record,
  institutionEval,
  paymentReconciliation,
  chronology = [],
  completedChecklistIds = [],
  maskedReferenceNo = 'NSP-XXXX-0000',
  now = new Date(),
} = {}) {
  const safeMaskedRef = hasForbiddenScholarshipPII(maskedReferenceNo)
    ? '[REDACTED_FOR_PRIVACY]'
    : sanitizePlainText(String(maskedReferenceNo || 'NSP-XXXX-0000'), { max: 48 });

  const jurisdictionLabel = record?.jurisdictionName || record?.jurisdictionCode || 'Unspecified Jurisdiction';
  const schemeYear = record?.schemeYear || 'Unspecified Scheme Year';
  const generatedAt = new Date(now).toISOString();

  const lines = [
    '====================================================================',
    'CIVIC HELP SETU — SCHOLARSHIP RECONCILIATION & EVIDENCE SUMMARY',
    '====================================================================',
    `Generated At       : ${generatedAt}`,
    `Jurisdiction       : ${jurisdictionLabel} (${record?.jurisdictionCode || 'N/A'})`,
    `Scheme / Exam Year : ${schemeYear}`,
    `Scheme Name        : ${record?.schemeName || 'Not selected'}`,
    `Masked Ref No.     : ${safeMaskedRef} (Applicant-Recorded / Unverified)`,
    `Official Source    : ${record?.officialSourceUrl || 'Unavailable'}`,
    `Last Verified At   : ${record?.lastVerifiedAt || 'Unverified'}`,
    '',
    'DISCLAIMER: Informational summary only. No eligibility, approval, or',
    'payment outcome is guaranteed. Applicant-recorded milestones are',
    'unverified until confirmed on the official portal / PFMS.',
    '',
    '1. DOCUMENT CHECKLIST READINESS (PRIVATE LOCAL TRACKING)',
    `   Completed items : ${completedChecklistIds.length} / ${SCHOLARSHIP_DOCUMENT_CHECKLIST.length}`,
    '',
    '2. INSTITUTION VERIFICATION CHECK',
    `   State           : ${institutionEval?.verificationState || 'Not evaluated'}`,
    `   Headline        : ${institutionEval?.headline || 'N/A'}`,
    `   Authority       : ${institutionEval?.authorityRole || 'N/A'}`,
    '',
    '3. PAYMENT STATUS VS BANK CREDIT RECONCILIATION',
    `   Diagnosis       : ${paymentReconciliation?.diagnosisCode || 'N/A'}`,
    `   Headline        : ${paymentReconciliation?.headline || 'N/A'}`,
    `   Authority       : ${paymentReconciliation?.responsibleAuthority || 'N/A'}`,
    '',
    '4. GRIEVANCE & DISBURSEMENT CHRONOLOGY (APPLICANT-RECORDED)',
  ];

  if (chronology.length === 0) {
    lines.push('   No chronology entries recorded.');
  } else {
    chronology.forEach((ev, idx) => {
      const sla = ev.sla || evaluateStageSla(ev.stageId, ev.eventDate, now);
      lines.push(
        `   ${idx + 1}. [${ev.eventDate}] ${sla.stageTitle} | Ref: ${ev.maskedRef} | Elapsed: ${sla.elapsedDays}d (SLA ${sla.expectedSlaDays}d)${sla.isOverdue ? ` [OVERDUE ${sla.overdueDays}d -> ${sla.escalationLevel}]` : ''}`
      );
    });
  }

  lines.push('====================================================================');

  return {
    generatedAt,
    jurisdictionLabel,
    jurisdictionCode: record?.jurisdictionCode || 'N/A',
    schemeYear,
    safeMaskedRef,
    textSummary: lines.join('\n'),
  };
}

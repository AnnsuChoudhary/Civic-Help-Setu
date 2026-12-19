/**
 * schoolTransferEquivalenceService.js
 *
 * Issue #3831: Government School Transfer Certificate and Inter-State Admission
 * Equivalence Guide.
 *
 * Core capabilities:
 * - Jurisdiction-aware evaluation of rules, authorities, fees, and equivalence paths
 * - Explicit freshness (180-day threshold), stale-link, changed-notice, conflict,
 *   and coverage-gap detection
 * - Duplicate record & duplicate report detection
 * - Separation of official verified records from unverified user reports
 * - Auditable correction history entry construction
 * - Privacy-by-default guard rejecting OTPs, passwords, Aadhaar, student PII, etc.
 * - Printable evidence/request summary & non-PII shareable URL builders
 */

import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  BOARD_EQUIVALENCE_MATRIX,
  CONTEXTUAL_TERMINOLOGY,
  GRADE_BANDS,
  NON_GUARANTEE_NOTICE,
  PRIVACY_DEFAULT_NOTICE,
  RECORD_AVAILABILITY_SCENARIOS,
  RECORD_STATUSES,
  SCHOOL_BOARDS,
  SOURCE_VERSION_INFO,
  STALE_SOURCE_MAX_AGE_DAYS,
  TRANSFER_AUTHORITIES,
  TRANSFER_EQUIVALENCE_RULES,
  TRANSFER_TIMINGS,
} from '../data/schoolTransferEquivalenceData.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export const MAX_NOTE_LENGTH = 500;
export const MAX_REPORT_LENGTH = 600;

export const ALLOWED_REPORT_TYPES = Object.freeze([
  'incorrect_rule',
  'changed_notice',
  'conflicting_rules',
  'stale_link',
  'missing_coverage',
]);

export const REPORT_TYPE_LABELS = Object.freeze({
  incorrect_rule: 'Incorrect rule, fee, or procedure detail',
  changed_notice: 'Changed / superseded government circular',
  conflicting_rules: 'Conflicting rules between boards or states',
  stale_link: 'Broken / stale official link (404 or outdated URL)',
  missing_coverage: 'Missing state/district/board coverage gap',
});

const OFFICIAL_DOMAIN_SUFFIXES = [
  '.gov.in',
  '.nic.in',
  '.edu.in',
  '.ac.in',
  '.org.in',
];

const OFFICIAL_EXACT_HOSTS = new Set([
  'cisce.org',
  'www.cisce.org',
  'mahahsscboard.in',
  'www.mahahsscboard.in',
  'tnschools.gov.in',
  'upmsp.edu.in',
]);

const VALID_STATES_SET = new Set(INDIAN_STATES_AND_UTS);
const VALID_GRADE_IDS = new Set(GRADE_BANDS.map((g) => g.id));
const VALID_BOARD_IDS = new Set(SCHOOL_BOARDS.map((b) => b.id));
const VALID_TIMING_IDS = new Set(TRANSFER_TIMINGS.map((t) => t.id));
const VALID_SCENARIO_IDS = new Set(RECORD_AVAILABILITY_SCENARIOS.map((s) => s.id));

const PROHIBITED_SENSITIVE_PATTERNS = [
  { code: 'OTP_OR_PASSCODE', regex: /\b(?:otp|one[\s-]?time[\s-]?password|verification\s*code|passcode)\b/i },
  { code: 'PASSWORD_OR_CREDENTIAL', regex: /\b(?:password|passwd|pin\s*code|secret\s*key|auth\s*token|bearer\s+[A-Za-z0-9._-]+)\b/i },
  { code: 'AADHAAR', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'PHONE', regex: /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/ },
  { code: 'EMAIL', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  {
    code: 'STUDENT_PII',
    regex: /\b(?:student\s*name|child\s*name|pupil\s*name|father\s*name|mother\s*name|roll\s*no\.?|roll\s*number|admission\s*no\.?|apaar\s*id|pen\s*number|udise\s*student\s*id)\b\s*[:=-]?\s*[A-Za-z0-9]/i,
  },
  { code: 'RAW_BASE64', regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{32,}/i },
];

export function cleanSafeText(value, maxLength = MAX_NOTE_LENGTH) {
  return sanitizePlainText(value, { max: maxLength, multiline: false });
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function hasProhibitedSensitiveInput(text = '') {
  if (typeof text !== 'string' || !text.trim()) return false;
  return PROHIBITED_SENSITIVE_PATTERNS.some(({ regex }) => regex.test(text));
}

export function findSensitiveInputReasons(text = '') {
  if (typeof text !== 'string' || !text.trim()) return [];
  return PROHIBITED_SENSITIVE_PATTERNS
    .filter(({ regex }) => regex.test(text))
    .map(({ code }) => code);
}

export function isOfficialEducationUrl(urlString) {
  if (typeof urlString !== 'string') return false;
  const trimmed = urlString.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (OFFICIAL_EXACT_HOSTS.has(host)) return true;
    return OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function getDaysSinceIsoDate(isoDate, nowMs = Date.now()) {
  if (!isValidIsoDate(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetMs = Date.UTC(y, m - 1, d);
  return Math.floor((nowMs - targetMs) / (24 * 60 * 60 * 1000));
}

/**
 * Evaluates source freshness, stale links, expiry, conflicts, and verification state.
 * Boundary: ageDays <= STALE_SOURCE_MAX_AGE_DAYS (180) stays active; >180 becomes expired.
 */
export function evaluateSourceFreshness(record, nowMs = Date.now()) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: RECORD_STATUSES.UNAVAILABLE,
      isStale: true,
      ageDays: null,
      statusReason: 'Record payload unavailable.',
    };
  }

  if (record.linkHealth === 'unreachable_404' || record.status === RECORD_STATUSES.STALE_LINK) {
    return {
      effectiveStatus: RECORD_STATUSES.STALE_LINK,
      isStale: true,
      ageDays: getDaysSinceIsoDate(record.lastVerifiedDate, nowMs),
      statusReason: 'Official source link returned unreachable or was flagged as stale.',
    };
  }

  if (record.status === RECORD_STATUSES.UNAVAILABLE) {
    return {
      effectiveStatus: RECORD_STATUSES.UNAVAILABLE,
      isStale: false,
      ageDays: getDaysSinceIsoDate(record.lastVerifiedDate, nowMs),
      statusReason: 'Verified state/district circular data is currently unavailable.',
    };
  }

  const verifiedDate = record.lastVerifiedDate || record.verificationDate || null;
  if (!isValidIsoDate(verifiedDate)) {
    return {
      effectiveStatus: RECORD_STATUSES.AWAITING_VERIFICATION,
      isStale: true,
      ageDays: null,
      statusReason: 'Missing valid YYYY-MM-DD verification timestamp.',
    };
  }

  const ageDays = getDaysSinceIsoDate(verifiedDate, nowMs);
  if (ageDays > STALE_SOURCE_MAX_AGE_DAYS) {
    return {
      effectiveStatus: RECORD_STATUSES.EXPIRED,
      isStale: true,
      ageDays,
      statusReason: `Source verification is ${ageDays} days old (> ${STALE_SOURCE_MAX_AGE_DAYS} days); re-verify before relying on it.`,
    };
  }

  if (record.status === RECORD_STATUSES.CONFLICTING_RULES) {
    return {
      effectiveStatus: RECORD_STATUSES.CONFLICTING_RULES,
      isStale: false,
      ageDays,
      statusReason: 'Divergent rules detected across boards or states; verify both authorities.',
    };
  }

  if (record.status === RECORD_STATUSES.CHANGED_NOTICE) {
    return {
      effectiveStatus: RECORD_STATUSES.CHANGED_NOTICE,
      isStale: false,
      ageDays,
      statusReason: 'Circular recently updated/superseded; review change notice.',
    };
  }

  if (record.status === RECORD_STATUSES.EXPIRED) {
    return {
      effectiveStatus: RECORD_STATUSES.EXPIRED,
      isStale: true,
      ageDays,
      statusReason: 'Explicitly marked expired pending circular renewal.',
    };
  }

  if (record.status === RECORD_STATUSES.AWAITING_VERIFICATION) {
    return {
      effectiveStatus: RECORD_STATUSES.AWAITING_VERIFICATION,
      isStale: true,
      ageDays,
      statusReason: 'Awaiting human maintainer verification.',
    };
  }

  return {
    effectiveStatus: RECORD_STATUSES.ACTIVE,
    isStale: false,
    ageDays,
    statusReason: 'Verified within 180-day freshness window.',
  };
}

/**
 * Evaluates a record plus its fee metadata against current timestamp.
 */
export function evaluateRuleRecord(rule, nowMs = Date.now()) {
  const freshness = evaluateSourceFreshness(rule, nowMs);
  const feeFreshness = rule?.feeInfo
    ? evaluateSourceFreshness(
        {
          status: rule.feeInfo.status,
          lastVerifiedDate: rule.feeInfo.feeVerifiedDate,
        },
        nowMs
      )
    : { effectiveStatus: RECORD_STATUSES.UNAVAILABLE, isStale: false, ageDays: null };

  return {
    ...rule,
    recordOrigin: 'official_verified',
    verified: freshness.effectiveStatus === RECORD_STATUSES.ACTIVE ||
      freshness.effectiveStatus === RECORD_STATUSES.CHANGED_NOTICE ||
      freshness.effectiveStatus === RECORD_STATUSES.CONFLICTING_RULES,
    effectiveStatus: freshness.effectiveStatus,
    isStale: freshness.isStale,
    ageDays: freshness.ageDays,
    statusReason: freshness.statusReason,
    feeEffectiveStatus: feeFreshness.effectiveStatus,
  };
}

function normalizeUrlKey(url) {
  if (typeof url !== 'string') return '';
  try {
    const parsed = new URL(url.trim());
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return String(url).trim().toLowerCase();
  }
}

/**
 * Detects duplicate rule or authority records by ID or normalized (title + state + URL).
 */
export function detectDuplicateRecords(records = []) {
  if (!Array.isArray(records)) {
    return { uniqueRecords: [], duplicates: [], duplicateCount: 0 };
  }
  const seenIds = new Set();
  const seenSignatures = new Set();
  const uniqueRecords = [];
  const duplicates = [];

  for (const item of records) {
    if (!item || typeof item !== 'object') continue;
    const idKey = String(item.id || '').trim().toLowerCase();
    const stateKey = String(item.jurisdiction?.state || 'All India').trim().toLowerCase();
    const titleKey = String(item.title || item.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const urlKey = normalizeUrlKey(item.officialSourceUrl);
    const sigKey = `${stateKey}::${titleKey}::${urlKey}`;

    if ((idKey && seenIds.has(idKey)) || (titleKey && seenSignatures.has(sigKey))) {
      duplicates.push({
        recordId: item.id || null,
        title: item.title || item.name || '',
        reason: idKey && seenIds.has(idKey) ? 'duplicate_id' : 'duplicate_title_jurisdiction_url',
      });
      continue;
    }

    if (idKey) seenIds.add(idKey);
    if (titleKey) seenSignatures.add(sigKey);
    uniqueRecords.push(item);
  }

  return {
    uniqueRecords,
    duplicates,
    duplicateCount: duplicates.length,
  };
}

export function detectDuplicateCorrectionReport(candidate, existingReports = []) {
  if (!candidate || !Array.isArray(existingReports)) return null;
  const targetId = String(candidate.targetRecordId || '').trim().toLowerCase();
  const state = String(candidate.state || '').trim().toLowerCase();
  const type = String(candidate.reportType || '').trim().toLowerCase();
  const change = String(candidate.proposedChange || '').trim().toLowerCase().replace(/\s+/g, ' ');

  return (
    existingReports.find(
      (item) =>
        String(item.targetRecordId || '').trim().toLowerCase() === targetId &&
        String(item.state || '').trim().toLowerCase() === state &&
        String(item.reportType || '').trim().toLowerCase() === type &&
        String(item.proposedChange || '').trim().toLowerCase().replace(/\s+/g, ' ') === change
    ) || null
  );
}

/**
 * Strictly separates official verified records from unverified user reports.
 */
export function separateOfficialFromUserReports(officialRules = [], userReports = []) {
  const safeOfficial = (Array.isArray(officialRules) ? officialRules : []).map((r) => ({
    ...r,
    recordOrigin: 'official_verified',
  }));
  const safeReports = (Array.isArray(userReports) ? userReports : []).map((rep) => ({
    ...rep,
    recordOrigin: 'user_report',
    verified: rep.status === 'approved',
  }));

  return {
    officialRecords: safeOfficial,
    userReports: safeReports,
    pendingUserReports: safeReports.filter((r) => r.status === 'pending_review'),
  };
}

export function buildJourneyChecklist({
  gradeBand = 'elementary_1_8',
  transferTiming = 'mid_year',
  recordScenario = 'complete_records',
  isInterState = false,
  isInterBoard = false,
} = {}) {
  const items = [
    {
      id: 'confirm_jurisdiction_year',
      label: 'Confirm origin & destination State/UT, Board, and active Academic/Exam Year before withdrawing student from origin school.',
      category: 'preparation',
      mandatory: true,
    },
    {
      id: 'request_tc_ack',
      label: 'Submit written TC/SLC application and retain a dated acknowledgement receipt or portal screenshot.',
      category: 'tc_issuance',
      mandatory: true,
    },
  ];

  if (gradeBand === 'elementary_1_8') {
    items.push({
      id: 'rte_sec5_protection',
      label: 'Classes I–VIII (RTE Section 5): If TC is delayed or withheld over fees, seek provisional admission and escalate to BEO/DEO.',
      category: 'statutory_right',
      mandatory: true,
    });
  } else {
    items.push({
      id: 'board_reg_cutoff',
      label: 'Classes IX–XII: Verify receiving Board registration cutoff date and identical subject codes before leaving origin school.',
      category: 'board_equivalence',
      mandatory: true,
    });
  }

  if (isInterState || isInterBoard) {
    items.push({
      id: 'countersignature_check',
      label: 'Verify whether origin DEO/BEO countersignature and Board Migration / Equivalence Certificate are required by the receiving State Board.',
      category: 'countersignature',
      mandatory: true,
    });
  }

  if (transferTiming === 'mid_year' || transferTiming === 'urgent_relocation') {
    items.push({
      id: 'midyear_udise_release',
      label: 'Request origin school to release student status in UDISE+ / State EMIS / Shala Darpan portal for mid-year continuity.',
      category: 'mid_year_transfer',
      mandatory: true,
    });
  }

  if (recordScenario === 'lost_or_damaged' || recordScenario === 'missing_tc') {
    items.push({
      id: 'digilocker_or_duplicate',
      label: 'Fetch DigiLocker Migration/Marksheet (IT Rules Rule 9A parity) or apply for duplicate Admission Register extract.',
      category: 'missing_records',
      mandatory: true,
    });
  }

  if (recordScenario === 'name_dob_mismatch') {
    items.push({
      id: 'register_mismatch_fix',
      label: 'Obtain attested Admission & Withdrawal Register extract + Municipal Birth Certificate to align Name/DOB before Board registration.',
      category: 'correction_duplicate',
      mandatory: true,
    });
  }

  if (recordScenario === 'withheld_tc_fee_dispute') {
    items.push({
      id: 'fee_dispute_escalation',
      label: 'File written grievance with BEO/DEO citing RTE Section 5(3) prohibition on withholding TC for unpaid dues (Classes I–VIII) or State Fee Regulatory rules.',
      category: 'statutory_right',
      mandatory: true,
    });
  }

  return items;
}

/**
 * Evaluates a complete citizen school transfer & equivalence journey.
 */
export function evaluateTransferJourney(
  journey = {},
  {
    rules = TRANSFER_EQUIVALENCE_RULES,
    authorities = TRANSFER_AUTHORITIES,
    equivalenceMatrix = BOARD_EQUIVALENCE_MATRIX,
    nowMs = Date.now(),
  } = {}
) {
  const originState = journey.originState || 'all';
  const destState = journey.destState || 'all';
  const originBoard = journey.originBoard || 'state_board';
  const destBoard = journey.destBoard || 'state_board';
  const gradeBand = VALID_GRADE_IDS.has(journey.gradeBand) ? journey.gradeBand : 'elementary_1_8';
  const transferTiming = VALID_TIMING_IDS.has(journey.transferTiming)
    ? journey.transferTiming
    : 'mid_year';
  const recordScenario = VALID_SCENARIO_IDS.has(journey.recordScenario)
    ? journey.recordScenario
    : 'complete_records';

  const isInterState =
    originState !== 'all' && destState !== 'all' && originState !== destState;
  const isInterBoard = originBoard !== destBoard;

  const { uniqueRecords: dedupedRules, duplicateCount: duplicateRuleCount } =
    detectDuplicateRecords(rules);
  const { uniqueRecords: dedupedAuthorities } = detectDuplicateRecords(authorities);

  const evaluatedRules = dedupedRules.map((r) => evaluateRuleRecord(r, nowMs));
  const evaluatedAuthorities = dedupedAuthorities.map((a) => evaluateRuleRecord(a, nowMs));

  const matchingRules = evaluatedRules.filter((rule) => {
    const stateMatch =
      rule.jurisdiction?.level === 'national' ||
      originState === 'all' ||
      destState === 'all' ||
      rule.jurisdiction?.state === originState ||
      rule.jurisdiction?.state === destState;

    const gradeMatch =
      !Array.isArray(rule.applicableGradeBands) ||
      rule.applicableGradeBands.includes(gradeBand);

    const timingMatch =
      !Array.isArray(rule.transferTimings) ||
      rule.transferTimings.includes(transferTiming);

    const scenarioMatch =
      !Array.isArray(rule.recordScenarios) ||
      rule.recordScenarios.includes(recordScenario) ||
      recordScenario === 'complete_records';

    return stateMatch && gradeMatch && timingMatch && scenarioMatch;
  });

  const matchingAuthorities = evaluatedAuthorities.filter((auth) => {
    const stateMatch =
      auth.jurisdiction?.level === 'national' ||
      originState === 'all' ||
      destState === 'all' ||
      auth.jurisdiction?.state === originState ||
      auth.jurisdiction?.state === destState;
    const boardMatch =
      !Array.isArray(auth.boardScope) ||
      auth.boardScope.includes(originBoard) ||
      auth.boardScope.includes(destBoard);
    return stateMatch && boardMatch;
  });

  const matchingEquivalence = (Array.isArray(equivalenceMatrix) ? equivalenceMatrix : [])
    .filter((entry) => {
      const boardMatch =
        (entry.originBoard === originBoard && entry.destinationBoard === destBoard) ||
        (originBoard === destBoard && entry.originBoard === originBoard);
      const gradeMatch = entry.gradeBand === gradeBand;
      return boardMatch || (isInterBoard && gradeMatch);
    })
    .map((entry) => ({
      ...entry,
      freshness: evaluateSourceFreshness(
        { status: entry.equivalenceStatus, lastVerifiedDate: entry.lastVerifiedDate },
        nowMs
      ),
    }));

  const coverageGaps = [];
  if (
    originState !== 'all' &&
    !evaluatedRules.some((r) => r.jurisdiction?.state === originState)
  ) {
    coverageGaps.push(
      `No state-specific transfer circular verified for Origin State "${originState}"; national RTE/COBSE rules shown.`
    );
  }
  if (
    destState !== 'all' &&
    destState !== originState &&
    !evaluatedRules.some((r) => r.jurisdiction?.state === destState)
  ) {
    coverageGaps.push(
      `No state-specific transfer circular verified for Destination State "${destState}"; confirm local DEO/Board circular directly.`
    );
  }
  if (matchingEquivalence.length === 0) {
    coverageGaps.push(
      'Exact board-to-board equivalence entry for this class/board combination is not yet verified in static matrix; check COBSE & receiving State Board directly.'
    );
  }

  const conflicts = matchingRules.filter(
    (r) => r.effectiveStatus === RECORD_STATUSES.CONFLICTING_RULES
  );
  const changedNotices = matchingRules.filter(
    (r) => r.effectiveStatus === RECORD_STATUSES.CHANGED_NOTICE
  );
  const staleOrExpiredRules = matchingRules.filter(
    (r) =>
      r.effectiveStatus === RECORD_STATUSES.EXPIRED ||
      r.effectiveStatus === RECORD_STATUSES.STALE_LINK ||
      r.effectiveStatus === RECORD_STATUSES.AWAITING_VERIFICATION ||
      r.effectiveStatus === RECORD_STATUSES.UNAVAILABLE
  );

  const relevantContextTags = new Set(['tc_issuance']);
  if (isInterState || isInterBoard) relevantContextTags.add('countersignature');
  if (isInterBoard || gradeBand !== 'elementary_1_8') relevantContextTags.add('board_equivalence');
  if (transferTiming !== 'start_of_year') relevantContextTags.add('mid_year_transfer');
  if (recordScenario !== 'complete_records') relevantContextTags.add('missing_records');

  const contextualGlossary = CONTEXTUAL_TERMINOLOGY.filter((term) =>
    relevantContextTags.has(term.contextTag)
  );

  const checklistItems = buildJourneyChecklist({
    gradeBand,
    transferTiming,
    recordScenario,
    isInterState,
    isInterBoard,
  });

  const gradeMeta = GRADE_BANDS.find((g) => g.id === gradeBand);

  return {
    sourceVersion: SOURCE_VERSION_INFO.versionId,
    jurisdictionSummary: {
      originState,
      destState,
      originBoard,
      destBoard,
      isInterState,
      isInterBoard,
      gradeBand,
      gradeLabel: gradeMeta?.label || gradeBand,
      rteProtected: Boolean(gradeMeta?.rteProtected),
      transferTiming,
      recordScenario,
      activeExamCycle: '2026–27 Academic / Exam Cycle',
    },
    matchingRules,
    matchingAuthorities,
    matchingEquivalence,
    conflicts,
    changedNotices,
    staleOrExpiredRules,
    coverageGaps,
    contextualGlossary,
    checklistItems,
    duplicateRuleCount,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    privacyNotice: PRIVACY_DEFAULT_NOTICE,
  };
}

/**
 * Validates citizen correction, stale-link, conflict, or coverage-gap reports.
 * Never accepts OTPs, passwords, Aadhaar, PAN, phone, email, or student PII.
 */
export function validateCorrectionReport(payload = {}, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['Invalid submission payload.'];
  }

  if (typeof payload.website_trap === 'string' && payload.website_trap.trim() !== '') {
    return ['Automated submission rejected.'];
  }

  if (!VALID_STATES_SET.has(payload.state)) {
    errors.push('Select a valid State or Union Territory.');
  }

  if (!ALLOWED_REPORT_TYPES.includes(payload.reportType)) {
    errors.push('Select a valid report category.');
  }

  const changeText = cleanSafeText(payload.proposedChange || '', MAX_REPORT_LENGTH);
  if (changeText.length < 15) {
    errors.push('Describe the observed issue, circular change, or missing rule (at least 15 characters).');
  }

  const sensitiveReasons = findSensitiveInputReasons(payload.proposedChange || '');
  if (sensitiveReasons.length > 0) {
    errors.push(
      `Remove sensitive or personal details (${sensitiveReasons.join(', ')}): never enter OTPs, passwords, Aadhaar, phone numbers, emails, or student names/IDs.`
    );
  }

  const schemeOrExamYear = cleanSafeText(payload.schemeOrExamYear || '', 60);
  if (!schemeOrExamYear) {
    errors.push('Specify the applicable Academic / Exam Year (e.g., 2026–27).');
  } else if (hasProhibitedSensitiveInput(schemeOrExamYear)) {
    errors.push('Academic / Exam Year contains prohibited sensitive data.');
  }

  const url = typeof payload.officialSourceUrl === 'string' ? payload.officialSourceUrl.trim() : '';
  const noSourceConfirmed = Boolean(payload.sourceUnavailableConfirmed);

  if (url) {
    if (!isOfficialEducationUrl(url)) {
      errors.push('Official source URL must use HTTPS on an official domain (.gov.in, .nic.in, .edu.in, .ac.in, .org.in, or recognised board domain).');
    }
  } else if (!noSourceConfirmed) {
    errors.push('Provide an official source URL or confirm that no official URL is available yet (coverage gap).');
  }

  if (payload.sourceDate) {
    if (!isValidIsoDate(payload.sourceDate)) {
      errors.push('Circular / verification date must use YYYY-MM-DD format.');
    } else if (isValidIsoDate(todayIso) && payload.sourceDate > todayIso) {
      errors.push('Circular / verification date cannot be in the future.');
    }
  }

  return errors;
}

/**
 * Creates an immutable, privacy-minimized audit entry for human moderation review.
 */
export function createCorrectionHistoryEntry({
  report,
  decision,
  reviewerId = 'moderator',
  rationale = '',
  nowIso = new Date().toISOString(),
}) {
  const safeDecision = decision === 'approved' ? 'approved' : 'rejected';
  const safeRationale = minimizeForExternal(
    cleanSafeText(
      rationale ||
        (safeDecision === 'approved'
          ? 'Human moderator verified official source and queued rule update.'
          : 'Human moderator rejected report (insufficient or non-official source).'),
      300
    )
  );

  return {
    id: `hist-${nowIso.slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`,
    targetRecordId: cleanSafeText(report?.targetRecordId || 'coverage-gap', 100),
    targetType: 'user_report',
    jurisdiction: `${cleanSafeText(report?.state || 'All India', 80)}`,
    schemeOrExamYear: cleanSafeText(report?.schemeOrExamYear || '2026–27', 60),
    action: safeDecision === 'approved' ? 'report_approved_for_update' : 'report_rejected',
    previousStatus: String(report?.status || 'pending_review'),
    newStatus: safeDecision,
    rationale: safeRationale,
    officialSourceUrl: report?.officialSourceUrl || null,
    reviewedBy: cleanSafeText(String(reviewerId || 'moderator'), 60),
    reviewedAt: nowIso,
  };
}

/**
 * Builds a privacy-safe, printable evidence and request preparation summary.
 */
export function buildPrintableTransferSummary({
  journey = {},
  evaluation = {},
  completedChecklist = {},
  safeNote = '',
  generatedAt = new Date().toISOString(),
} = {}) {
  const cleanNote = hasProhibitedSensitiveInput(safeNote)
    ? '[REDACTED_FOR_PRIVACY: Remove OTP/password/Aadhaar/student PII]'
    : minimizeForExternal(cleanSafeText(safeNote, MAX_NOTE_LENGTH));

  const jSummary = evaluation.jurisdictionSummary || journey;
  const rules = Array.isArray(evaluation.matchingRules) ? evaluation.matchingRules : [];
  const checklist = Array.isArray(evaluation.checklistItems) ? evaluation.checklistItems : [];

  return {
    title: 'Government School Transfer & Equivalence Preparation Summary',
    generatedAt,
    sourceVersion: evaluation.sourceVersion || SOURCE_VERSION_INFO.versionId,
    jurisdiction: {
      originState: jSummary.originState || 'all',
      destState: jSummary.destState || 'all',
      originBoard: jSummary.originBoard || 'state_board',
      destBoard: jSummary.destBoard || 'state_board',
      gradeLabel: jSummary.gradeLabel || jSummary.gradeBand || '',
      activeExamCycle: jSummary.activeExamCycle || '2026–27 Academic / Exam Cycle',
    },
    checklist: checklist.map((item) => ({
      id: item.id,
      label: item.label,
      completed: Boolean(completedChecklist?.[item.id]),
    })),
    officialSources: rules.map((r) => ({
      id: r.id,
      title: r.title,
      jurisdiction: r.jurisdiction?.state || 'All India',
      schemeOrExamYear: r.schemeOrExamYear,
      effectiveStatus: r.effectiveStatus || r.status,
      officialSourceUrl: r.officialSourceUrl,
      lastVerifiedDate: r.lastVerifiedDate,
      feeText: r.feeInfo?.amountText || 'Unavailable',
    })),
    safePreparationNote: cleanNote,
    nonGuaranteeNotice: NON_GUARANTEE_NOTICE,
    privacyNotice: PRIVACY_DEFAULT_NOTICE,
  };
}

export function buildShareableTransferUrl(filters = {}, basePath = '/school-transfer-guide') {
  const params = new URLSearchParams();
  if (filters.originState && filters.originState !== 'all') params.set('originState', filters.originState);
  if (filters.destState && filters.destState !== 'all') params.set('destState', filters.destState);
  if (filters.originBoard) params.set('originBoard', filters.originBoard);
  if (filters.destBoard) params.set('destBoard', filters.destBoard);
  if (filters.gradeBand) params.set('gradeBand', filters.gradeBand);
  if (filters.transferTiming) params.set('timing', filters.transferTiming);
  if (filters.recordScenario) params.set('scenario', filters.recordScenario);

  const qs = params.toString();
  return {
    path: qs ? `${basePath}?${qs}` : basePath,
    omittedPrivateData: true,
  };
}

export function parseTransferSearchParams(searchParams) {
  const get = (k) => (searchParams && typeof searchParams.get === 'function' ? searchParams.get(k) : '') || '';
  const originState = get('originState');
  const destState = get('destState');
  const originBoard = get('originBoard');
  const destBoard = get('destBoard');
  const gradeBand = get('gradeBand');
  const timing = get('timing');
  const scenario = get('scenario');

  return {
    originState: VALID_STATES_SET.has(originState) ? originState : 'all',
    destState: VALID_STATES_SET.has(destState) ? destState : 'all',
    originBoard: VALID_BOARD_IDS.has(originBoard) ? originBoard : 'state_board',
    destBoard: VALID_BOARD_IDS.has(destBoard) ? destBoard : 'state_board',
    gradeBand: VALID_GRADE_IDS.has(gradeBand) ? gradeBand : 'elementary_1_8',
    transferTiming: VALID_TIMING_IDS.has(timing) ? timing : 'mid_year',
    recordScenario: VALID_SCENARIO_IDS.has(scenario) ? scenario : 'complete_records',
  };
}

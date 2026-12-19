/**
 * Domain service for the Public Examination Accommodation Request and Appeal
 * Journey Planner (#3833).
 *
 * Pure, deterministic helpers for:
 * - Privacy-by-default sanitization & refusal of OTPs, passwords, PII, roll numbers,
 *   and clinical diagnosis details
 * - Official URL verification & source freshness / expiry / stale-link evaluation
 * - Changed-notice, missing-data, and conflicting-rule detection
 * - Duplicate rule & duplicate community report detection
 * - Jurisdiction / board / exam-year / service-type filtering & coverage summary
 * - Plain-language journey building & printable request/evidence formatting
 * - Low-bandwidth compact plain-text directory generation
 * - Strict allowlist shareable URL parsing/building
 * - Community report validation for the human verification queue
 */

import {
  ACCOMMODATION_SERVICE_TYPES,
  EXAM_ACCOMMODATION_RULES,
  EXAM_AUTHORITIES,
  JOURNEY_STAGES,
  NON_GUARANTEE_DISCLAIMER,
  STALE_SOURCE_MAX_AGE_DAYS,
} from '../data/examAccommodationData.js';

export const MAX_QUERY_LENGTH = 100;
export const MAX_NOTE_LENGTH = 1000;
export const MAX_REPORT_LENGTH = 1200;

export const ALLOWED_REPORT_TYPES = Object.freeze([
  'incorrect_rule',
  'changed_notice',
  'stale_link',
  'conflicting_rule',
  'missing_board',
  'fee_discrepancy',
  'accessibility_issue',
]);

export const TRACKER_REQUEST_STAGES = Object.freeze([
  { id: 'drafting', label: 'Drafting Request & Checklist' },
  { id: 'submitted', label: 'Accommodation Request Submitted' },
  { id: 'decision_pending', label: 'Board / School Decision Pending' },
  { id: 'approved', label: 'Approved (Verify on Admit Card)' },
  { id: 'partial_approval', label: 'Partially Approved / Omission Found' },
  { id: 'refused', label: 'Refused / Denied' },
  { id: 'appeal_filed', label: 'Appeal / Grievance Filed' },
  { id: 'appeal_resolved', label: 'Appeal / Grievance Closed' },
]);

const OFFICIAL_DOMAIN_SUFFIXES = ['.gov.in', '.nic.in', '.ac.in', '.edu.in', '.org.in'];
const KNOWN_OFFICIAL_BOARD_HOSTS = ['mahahsscboard.in', 'secondary.biharboardonline.com'];

const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const CREDENTIAL_RE = /\b(?:otp|one[\s-]*time[\s-]*password|password|passcode|pin\s*code|secret\s*key|biometric|fingerprint|iris)\b/i;
const SENSITIVE_EXAM_OR_CLINICAL_RE = /\b(?:roll\s*(?:no|number)|admit\s*card\s*(?:no|number|id)|registration\s*(?:no|number|id)|udid\s*(?:no|number|id)|clinical\s*(?:diagnosis|report|history)|medical\s*(?:diagnosis|history|record)|iq\s*score|disability\s*(?:percentage|%)\s*[:=]?\s*\d{1,3})\b/i;

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

export function cleanSafeText(value, maxLength = MAX_QUERY_LENGTH) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKC')
    .replace(/<[^>]*>/g, ' ')
    .replace(CONTROL_CHARS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Blocks OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll/admit-card
 * numbers, and clinical diagnosis details from storage, URLs, and reports.
 */
export function hasForbiddenSensitiveData(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  return (
    AADHAAR_RE.test(text) ||
    PAN_RE.test(text) ||
    PHONE_RE.test(text) ||
    EMAIL_RE.test(text) ||
    CREDENTIAL_RE.test(text) ||
    SENSITIVE_EXAM_OR_CLINICAL_RE.test(text)
  );
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (isValidIsoDate(value)) return true;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.valueOf());
}

export function isOfficialHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return (
      OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix)) ||
      KNOWN_OFFICIAL_BOARD_HOSTS.includes(host)
    );
  } catch {
    return false;
  }
}

/**
 * Evaluates source provenance, verification age, effective window, stale links,
 * changed notices, conflicts, and missing data.
 */
export function evaluateRuleProvenanceAndStatus(rule, nowMs = Date.now()) {
  if (!rule || typeof rule !== 'object') {
    return {
      effectiveStatus: 'unavailable',
      isExpired: false,
      isStaleSource: true,
      isStaleLink: true,
      hasChangedNotice: false,
      hasConflict: false,
      hasMissingData: true,
      missingFields: ['Rule payload is missing'],
      ageDays: null,
      reason: 'missing_rule_object',
    };
  }

  const missingFields = Array.isArray(rule.unavailableFields) ? [...rule.unavailableFields] : [];
  if (!rule.officialSource?.url) missingFields.push('Official source URL');
  if (!rule.officialSource?.verifiedAt) missingFields.push('Verification timestamp');
  if (!rule.examYear) missingFields.push('Exam year');

  const hasOfficialUrl = isOfficialHttpsUrl(rule.officialSource?.url || '');
  const isStaleLink = Boolean(rule.staleLink) || (Boolean(rule.officialSource?.url) && !hasOfficialUrl);

  const verifiedAt = rule.officialSource?.verifiedAt;
  let ageDays = null;
  let isStaleSource = true;

  if (isValidIsoTimestamp(verifiedAt)) {
    const verifiedMs = new Date(verifiedAt).getTime();
    ageDays = Math.floor((nowMs - verifiedMs) / (1000 * 60 * 60 * 24));
    isStaleSource = ageDays > STALE_SOURCE_MAX_AGE_DAYS;
  }

  const todayIso = new Date(nowMs).toISOString().slice(0, 10);
  const pastEffectiveTo = isValidIsoDate(rule.effectiveTo) && todayIso > rule.effectiveTo;
  const beforeEffectiveFrom = isValidIsoDate(rule.effectiveFrom) && todayIso < rule.effectiveFrom;
  const isExpired = rule.status === 'expired' || isStaleSource || pastEffectiveTo;
  const hasChangedNotice = Boolean(rule.changedNotice) || rule.status === 'changed_notice';
  const hasConflict = Boolean(rule.conflictGroupId && rule.status === 'conflicting') || Boolean(rule.conflictSummary);
  const hasMissingData = missingFields.length > 0 || !Array.isArray(rule.procedureSteps) || rule.procedureSteps.length === 0;

  let effectiveStatus;
  if (rule.status === 'unavailable' || (!rule.officialSource?.url && !isValidIsoTimestamp(verifiedAt))) {
    effectiveStatus = 'unavailable';
  } else if (isExpired) {
    effectiveStatus = 'expired';
  } else if (isStaleLink) {
    effectiveStatus = 'stale_link';
  } else if (hasConflict) {
    effectiveStatus = 'conflicting';
  } else if (hasChangedNotice) {
    effectiveStatus = 'changed_notice';
  } else if (beforeEffectiveFrom) {
    effectiveStatus = 'changed_notice';
  } else {
    effectiveStatus = 'verified';
  }

  return {
    effectiveStatus,
    isExpired,
    isStaleSource,
    isStaleLink,
    hasChangedNotice,
    hasConflict,
    hasMissingData,
    beforeEffectiveFrom,
    missingFields: [...new Set(missingFields)],
    ageDays,
    reason: isExpired
      ? pastEffectiveTo
        ? 'effective_window_closed'
        : 'stale_over_180_days'
      : isStaleLink
        ? 'stale_or_non_official_link'
        : hasConflict
          ? 'conflicting_board_and_baseline_rule'
          : hasChangedNotice
            ? 'changed_official_notice'
            : effectiveStatus === 'unavailable'
              ? 'missing_official_source'
              : 'verified_within_window',
  };
}

/**
 * Deduplicates official rule records by canonical ID or identical
 * (authorityId, examYear, serviceType, circularRef) fingerprint.
 */
export function deduplicateRules(rules = []) {
  const seenIds = new Set();
  const seenFingerprints = new Set();
  const unique = [];
  const duplicates = [];

  for (const rule of rules) {
    if (!rule || typeof rule !== 'object') continue;
    const id = String(rule.id || '').trim();
    const fingerprint = [
      rule.authorityId || '',
      rule.examYear || '',
      rule.serviceType || '',
      rule.officialSource?.circularRef || rule.title || '',
    ]
      .join('|')
      .toLowerCase();

    if ((id && seenIds.has(id)) || seenFingerprints.has(fingerprint)) {
      duplicates.push({
        id: id || '(missing-id)',
        reason: id && seenIds.has(id) ? 'duplicate_id' : 'duplicate_circular_fingerprint',
      });
      continue;
    }

    if (id) seenIds.add(id);
    seenFingerprints.add(fingerprint);
    unique.push(rule);
  }

  return { unique, duplicates };
}

/**
 * Detects conflicting rules grouped by `conflictGroupId` or overlapping
 * `(jurisdiction.state, examYear, serviceType)` with differing statuses/notices.
 */
export function detectConflictingRules(rules = []) {
  const byGroup = new Map();
  for (const rule of rules) {
    if (!rule?.conflictGroupId) continue;
    const list = byGroup.get(rule.conflictGroupId) || [];
    list.push(rule);
    byGroup.set(rule.conflictGroupId, list);
  }

  const conflicts = [];
  for (const [groupId, items] of byGroup.entries()) {
    if (items.length > 1 || items.some((item) => item.status === 'conflicting' || item.conflictSummary)) {
      conflicts.push({
        conflictGroupId: groupId,
        ruleIds: items.map((item) => item.id),
        authorities: items.map((item) => item.jurisdiction?.examBoard || item.authorityId),
        advisory:
          items.find((item) => item.conflictSummary)?.conflictSummary ||
          'Multiple rules in this group differ; confirm the active circular with your Exam Controller.',
      });
    }
  }
  return conflicts;
}

export function listJurisdictionStates(authorities = EXAM_AUTHORITIES) {
  return [...new Set(authorities.map((a) => a.jurisdiction?.state).filter(Boolean))].sort((a, b) =>
    a === 'All India' ? -1 : b === 'All India' ? 1 : a.localeCompare(b)
  );
}

export function listExamYears(rules = EXAM_ACCOMMODATION_RULES) {
  return [...new Set(rules.map((r) => r.examYear).filter(Boolean))].sort((a, b) => b.localeCompare(a));
}

export function filterExamRules(
  filters = {},
  rules = EXAM_ACCOMMODATION_RULES,
  authorities = EXAM_AUTHORITIES,
  nowMs = Date.now()
) {
  const authorityById = new Map(authorities.map((a) => [a.id, a]));
  const jurisdictionState = cleanSafeText(filters.jurisdictionState || '', 80);
  const authorityId = cleanSafeText(filters.authorityId || '', 80);
  const examYear = cleanSafeText(filters.examYear || '', 20);
  const serviceType = cleanSafeText(filters.serviceType || '', 40);
  const status = cleanSafeText(filters.status || '', 40);
  const query = cleanSafeText(filters.query || '', MAX_QUERY_LENGTH).toLowerCase();

  const { unique } = deduplicateRules(rules);

  return unique
    .map((rule) => {
      const provenance = evaluateRuleProvenanceAndStatus(rule, nowMs);
      const authority = authorityById.get(rule.authorityId) || null;
      return {
        ...rule,
        authority,
        provenance,
        effectiveStatus: provenance.effectiveStatus,
      };
    })
    .filter((rule) => {
      if (jurisdictionState && jurisdictionState !== 'all') {
        const ruleState = rule.jurisdiction?.state || '';
        if (ruleState !== jurisdictionState && ruleState !== 'All India') {
          return false;
        }
        if (jurisdictionState === 'All India' && ruleState !== 'All India') {
          return false;
        }
      }
      if (authorityId && authorityId !== 'all' && rule.authorityId !== authorityId) {
        return false;
      }
      if (examYear && examYear !== 'all' && rule.examYear !== examYear) {
        return false;
      }
      if (serviceType && serviceType !== 'all' && rule.serviceType !== serviceType) {
        return false;
      }
      if (status && status !== 'all' && rule.effectiveStatus !== status) {
        return false;
      }
      if (query) {
        const haystack = [
          rule.title,
          rule.plainLanguageSummary,
          rule.jurisdiction?.examBoard,
          rule.jurisdiction?.state,
          rule.officialSource?.circularRef,
          rule.authority?.name,
          rule.authority?.shortName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
}

export function getAuthorityCoverageSummary(
  authorities = EXAM_AUTHORITIES,
  rules = EXAM_ACCOMMODATION_RULES,
  nowMs = Date.now()
) {
  const { unique, duplicates } = deduplicateRules(rules);
  const evaluated = unique.map((rule) => ({
    rule,
    provenance: evaluateRuleProvenanceAndStatus(rule, nowMs),
  }));

  const statusCounts = {
    verified: 0,
    changed_notice: 0,
    expired: 0,
    conflicting: 0,
    stale_link: 0,
    unavailable: 0,
  };

  for (const item of evaluated) {
    const key = item.provenance.effectiveStatus;
    if (Object.prototype.hasOwnProperty.call(statusCounts, key)) {
      statusCounts[key] += 1;
    }
  }

  return {
    totalAuthorities: authorities.length,
    totalUniqueRules: evaluated.length,
    duplicatesRemovedCount: duplicates.length,
    statusCounts,
    conflicts: detectConflictingRules(unique),
  };
}

export function buildJourneyPlan({ rule, stageId = 'discover_rules', isPlainLanguage = false } = {}) {
  const activeStage = JOURNEY_STAGES.find((s) => s.id === stageId) || JOURNEY_STAGES[0];
  if (!rule) {
    return {
      stage: activeStage,
      boardLabel: 'No board rule selected',
      examYear: 'Not selected',
      jurisdictionLabel: 'Not selected',
      checklist: [],
      stageSteps: activeStage.actions,
      nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
    };
  }

  const baseActions = [...activeStage.actions];
  if (stageId === 'discover_rules') {
    baseActions.unshift(
      isPlainLanguage
        ? `Check circular ${rule.officialSource?.circularRef || 'reference missing'} for ${rule.jurisdiction?.examBoard || 'selected board'} (${rule.examYear}).`
        : `Verify active circular ${rule.officialSource?.circularRef || 'unverified'} (${rule.jurisdiction?.state} · ${rule.examYear}).`
    );
  } else if (stageId === 'submit_request' && Array.isArray(rule.procedureSteps)) {
    rule.procedureSteps.forEach((step) => {
      baseActions.push(`Step ${step.stepNumber}: ${step.text}`);
    });
  } else if (stageId === 'file_appeal' && Array.isArray(rule.appealProcedure?.steps)) {
    rule.appealProcedure.steps.forEach((stepText) => {
      baseActions.push(stepText);
    });
  }

  return {
    stage: activeStage,
    boardLabel: rule.jurisdiction?.examBoard || rule.authority?.name || 'Unknown Board',
    examYear: rule.examYear || 'Unverified',
    jurisdictionLabel: `${rule.jurisdiction?.level || 'unknown'} · ${rule.jurisdiction?.state || 'Unknown'}`,
    checklist: Array.isArray(rule.documentChecklist) ? rule.documentChecklist : [],
    stageSteps: baseActions,
    nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Generates a deterministic printable evidence & request/appeal summary.
 * Contains zero OTPs, passwords, or sensitive IDs.
 */
export function formatPrintableRequestSummary({
  caseRecord = {},
  rule = null,
  nowIso = new Date().toISOString(),
} = {}) {
  const board = rule?.jurisdiction?.examBoard || caseRecord.examBoardLabel || 'Unspecified Exam Board';
  const jurisdiction = rule?.jurisdiction?.state || caseRecord.jurisdictionState || 'Unspecified Jurisdiction';
  const examYear = rule?.examYear || caseRecord.examYear || 'Unspecified Exam Year';
  const serviceMeta = ACCOMMODATION_SERVICE_TYPES.find(
    (s) => s.id === (caseRecord.serviceType || rule?.serviceType)
  );
  const serviceLabel = serviceMeta?.label || caseRecord.serviceType || 'Accommodation Request';
  const stageMeta = TRACKER_REQUEST_STAGES.find((s) => s.id === caseRecord.requestStage);

  const lines = [
    'PUBLIC EXAMINATION ACCOMMODATION REQUEST & EVIDENCE SUMMARY',
    `Generated: ${nowIso}`,
    `Jurisdiction: ${jurisdiction} | Exam Board: ${board} | Exam Year: ${examYear}`,
    `Accommodation Type: ${serviceLabel}`,
    `Current Request/Appeal Stage: ${stageMeta?.label || caseRecord.requestStage || 'Drafting'}`,
    '',
    '1. OFFICIAL CIRCULAR PROVENANCE',
    `   Circular Ref: ${rule?.officialSource?.circularRef || 'Unavailable — verify on official board portal'}`,
    `   Official Source URL: ${rule?.officialSource?.url || 'Unavailable'}`,
    `   Verified Timestamp: ${rule?.officialSource?.verifiedAt || 'Unverified'}`,
    `   Effective Window: ${rule?.effectiveFrom || 'Unknown'} to ${rule?.effectiveTo || 'Ongoing / Not specified'}`,
    `   Fee Note: ${rule?.feeRule?.summary || 'Unavailable'}`,
    '',
    '2. PRIVATE REQUEST & APPEAL TIMELINE (DEVICE-ONLY)',
    `   Request Submitted Date: ${caseRecord.requestDate || 'Not recorded'}`,
    `   Decision / Admit Card Check Date: ${caseRecord.decisionDate || 'Not recorded'}`,
    `   Appeal Deadline / Target Date: ${caseRecord.appealDeadlineDate || 'Not recorded'}`,
    `   Non-Sensitive Evidence Ref Labels: ${caseRecord.evidenceRefLabels || 'None listed'}`,
    `   Notes: ${cleanSafeText(caseRecord.notes || '', MAX_NOTE_LENGTH) || 'None'}`,
    '',
    '3. DOCUMENT CHECKLIST',
    ...(Array.isArray(rule?.documentChecklist) && rule.documentChecklist.length > 0
      ? rule.documentChecklist.map((item, idx) => {
          const checked = caseRecord.checklistCompleted?.[`doc_${idx}`] ? '[x]' : '[ ]';
          return `   ${checked} ${item}`;
        })
      : ['   [ ] Confirm required documents directly with the Exam Board circular.']),
    '',
    '4. APPEAL & ESCALATION CONTACTS',
    `   Appellate Authority: ${rule?.appealProcedure?.appellateAuthority || 'Controller of Examinations / CCPD / SCPD'}`,
    `   Appeal Source URL: ${rule?.appealProcedure?.sourceUrl || 'https://pgportal.gov.in'}`,
    '',
    `NOTICE: ${NON_GUARANTEE_DISCLAIMER}`,
  ];

  return lines.join('\n');
}

export function buildLowBandwidthDirectoryText(filteredRules = [], filters = {}) {
  const header = [
    `EXAM ACCOMMODATION DIRECTORY (LOW-BANDWIDTH TEXT) | Jurisdiction: ${filters.jurisdictionState || 'all'} | Exam Year: ${filters.examYear || 'all'}`,
    `Rules shown: ${filteredRules.length}`,
    NON_GUARANTEE_DISCLAIMER,
    '---',
  ];

  const rows = filteredRules.map((rule) => {
    const provenance = rule.provenance || evaluateRuleProvenanceAndStatus(rule);
    return [
      `[${provenance.effectiveStatus.toUpperCase()}] ${rule.title}`,
      `Board: ${rule.jurisdiction?.examBoard || rule.authorityId} | State: ${rule.jurisdiction?.state} | Year: ${rule.examYear}`,
      `Source: ${rule.officialSource?.url || 'Unavailable'} | Verified: ${rule.officialSource?.verifiedAt || 'Unverified'}`,
      `Fee: ${rule.feeRule?.summary || 'Unavailable'}`,
      `Summary: ${rule.plainLanguageSummary}`,
    ].join('\n');
  });

  return [...header, ...rows].join('\n\n');
}

export function parsePlannerSearchParams(searchParams) {
  const get = (k) => (searchParams && typeof searchParams.get === 'function' ? searchParams.get(k) || '' : '');
  const query = cleanSafeText(get('q'), MAX_QUERY_LENGTH);
  return {
    jurisdictionState: cleanSafeText(get('state'), 80) || 'all',
    authorityId: cleanSafeText(get('board'), 80) || 'all',
    examYear: cleanSafeText(get('year'), 20) || 'all',
    serviceType: cleanSafeText(get('service'), 40) || 'all',
    status: cleanSafeText(get('status'), 40) || 'all',
    query: hasForbiddenSensitiveData(query) ? '' : query,
  };
}

export function buildShareablePlannerUrl(filters = {}, basePath = '/exam-accommodation-planner') {
  const params = new URLSearchParams();
  let strippedSensitiveQuery = false;

  if (filters.jurisdictionState && filters.jurisdictionState !== 'all') {
    params.set('state', cleanSafeText(filters.jurisdictionState, 80));
  }
  if (filters.authorityId && filters.authorityId !== 'all') {
    params.set('board', cleanSafeText(filters.authorityId, 80));
  }
  if (filters.examYear && filters.examYear !== 'all') {
    params.set('year', cleanSafeText(filters.examYear, 20));
  }
  if (filters.serviceType && filters.serviceType !== 'all') {
    params.set('service', cleanSafeText(filters.serviceType, 40));
  }
  if (filters.status && filters.status !== 'all') {
    params.set('status', cleanSafeText(filters.status, 40));
  }
  const safeQuery = cleanSafeText(filters.query || '', MAX_QUERY_LENGTH);
  if (safeQuery) {
    if (hasForbiddenSensitiveData(safeQuery)) {
      strippedSensitiveQuery = true;
    } else {
      params.set('q', safeQuery);
    }
  }

  const qs = params.toString();
  return {
    path: qs ? `${basePath}?${qs}` : basePath,
    strippedSensitiveQuery,
  };
}

export function detectDuplicateCorrection(candidate = {}, existingReports = []) {
  const board = cleanSafeText(candidate.authorityId || '', 80).toLowerCase();
  const examYear = cleanSafeText(candidate.examYear || '', 20).toLowerCase();
  const reportType = cleanSafeText(candidate.reportType || '', 40).toLowerCase();
  const summary = cleanSafeText(candidate.proposedChange || '', MAX_REPORT_LENGTH).toLowerCase();

  return existingReports.find((item) => {
    if (!item || item.status === 'rejected') return false;
    return (
      String(item.authorityId || '').toLowerCase() === board &&
      String(item.examYear || '').toLowerCase() === examYear &&
      String(item.reportType || '').toLowerCase() === reportType &&
      cleanSafeText(item.proposedChange || '', MAX_REPORT_LENGTH).toLowerCase() === summary
    );
  }) || null;
}

export function validateCorrectionReport(payload = {}, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['Correction report payload must be an object.'];
  }
  if (payload.website_trap && String(payload.website_trap).trim().length > 0) {
    errors.push('Automated submission rejected.');
  }

  const jurisdictionState = cleanSafeText(payload.jurisdictionState || '', 80);
  const examBoard = cleanSafeText(payload.examBoard || '', 120);
  const examYear = cleanSafeText(payload.examYear || '', 20);
  const reportType = cleanSafeText(payload.reportType || '', 40);
  const proposedChange = cleanSafeText(payload.proposedChange || '', MAX_REPORT_LENGTH);
  const officialSourceUrl = typeof payload.officialSourceUrl === 'string' ? payload.officialSourceUrl.trim() : '';
  const sourceDate = typeof payload.sourceDate === 'string' ? payload.sourceDate.trim() : '';

  if (!jurisdictionState) errors.push('Jurisdiction (National / State) is required.');
  if (!examBoard) errors.push('Examination authority or board name is required.');
  if (!examYear || !/^\d{4}(?:-\d{2})?$/.test(examYear)) {
    errors.push('Exam year must be in YYYY or YYYY-YY format (e.g. 2026-27).');
  }
  if (!ALLOWED_REPORT_TYPES.includes(reportType)) {
    errors.push('Select a valid report category.');
  }
  if (proposedChange.length < 12) {
    errors.push('Describe the rule discrepancy, changed notice, or stale link in at least 12 characters.');
  }
  if (hasForbiddenSensitiveData(payload)) {
    errors.push(
      'Never include OTPs, passwords, Aadhaar, PAN, phone numbers, email addresses, roll numbers, or clinical diagnoses.'
    );
  }
  if (officialSourceUrl) {
    if (!isOfficialHttpsUrl(officialSourceUrl)) {
      errors.push('Official source URL must use HTTPS on an official government/board domain (.gov.in, .nic.in, .ac.in, .edu.in, .org.in).');
    }
  } else if (reportType !== 'missing_board' && reportType !== 'stale_link' && !payload.sourceUnavailableConfirmed) {
    errors.push('Provide an official source URL or confirm that no public circular link is available yet.');
  }
  if (sourceDate) {
    if (!isValidIsoDate(sourceDate)) {
      errors.push('Source publication date must use YYYY-MM-DD format.');
    } else if (sourceDate > todayIso) {
      errors.push('Source publication date cannot be in the future.');
    }
  }

  return errors;
}

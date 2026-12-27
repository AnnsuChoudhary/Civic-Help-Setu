/**
 * Pure domain logic for freshness evaluation, deadline urgency, authority
 * resolution, versioned notice filtering/linking, and redacted summary export.
 */

import {
  DEFAULT_REFERENCE_DATE,
  STALE_THRESHOLD_DAYS,
  EXAM_BODIES,
  OFFICIAL_SOURCES,
  VERSIONED_NOTICES,
  getExamBodyById,
  getWorkflowById,
  getSourceById,
} from './catalog.js';
import { redactExamText, maskReferenceCode } from './privacy.js';
import { isValidIsoDate } from './schema.js';

function toUtcMs(isoDate) {
  if (!isValidIsoDate(isoDate)) return null;
  return Date.parse(`${isoDate}T00:00:00Z`);
}

export function diffDays(fromIso, toIso) {
  const fromMs = toUtcMs(fromIso);
  const toMs = toUtcMs(toIso);
  if (fromMs === null || toMs === null) return null;
  return Math.round((toMs - fromMs) / (24 * 60 * 60 * 1000));
}

/**
 * Evaluates source/notice freshness relative to referenceDate (default 2026-12-27).
 */
export function evaluateFreshness(record, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!record || typeof record !== 'object') {
    return { status: 'unavailable', label: 'Unavailable', daysOld: null, warning: 'Record data is unavailable.' };
  }
  if (record.status === 'unavailable' || record.verificationStatus === 'unavailable') {
    return {
      status: 'unavailable',
      label: 'Source unavailable',
      daysOld: diffDays(record.lastVerifiedAt, referenceDate),
      warning: 'Upstream official notice could not be reached. Open the official portal directly before acting.',
    };
  }
  if (record.status === 'superseded') {
    return {
      status: 'superseded',
      label: 'Superseded',
      daysOld: diffDays(record.lastVerifiedAt, referenceDate),
      warning: 'Replaced by a newer notice version. Follow the latest active version linked below.',
    };
  }
  if (!isValidIsoDate(record.lastVerifiedAt)) {
    return {
      status: 'missing_date',
      label: 'Undated',
      daysOld: null,
      warning: 'No valid verification date is recorded. Verify directly on the official portal.',
    };
  }
  const daysOld = diffDays(record.lastVerifiedAt, referenceDate);
  if (daysOld !== null && (daysOld > STALE_THRESHOLD_DAYS || record.status === 'stale')) {
    return {
      status: 'stale',
      label: `Stale (${daysOld}d old)`,
      daysOld,
      warning: `Last verified ${daysOld} days ago (threshold: ${STALE_THRESHOLD_DAYS} days). Rules or deadlines may have changed.`,
    };
  }
  return {
    status: 'verified',
    label: 'Recently verified',
    daysOld: Math.max(0, daysOld ?? 0),
    warning: '',
  };
}

/**
 * Computes deadline warning anchored to an exam date and workflow rule offset.
 * Offset negative = days before exam (e.g., -10 means 10 days before exam).
 * Offset positive = days after exam (e.g., +15 for claim submission window).
 */
export function evaluateDeadline(examDate, offsetDays, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!isValidIsoDate(examDate) || typeof offsetDays !== 'number' || Number.isNaN(offsetDays)) {
    return {
      level: 'unknown',
      targetDate: null,
      daysRemaining: null,
      message: 'Enter an exam date to see an indicative deadline warning. Always verify exact dates in the official notice.',
    };
  }
  const examMs = toUtcMs(examDate);
  const refMs = toUtcMs(referenceDate);
  if (examMs === null || refMs === null) {
    return {
      level: 'unknown',
      targetDate: null,
      daysRemaining: null,
      message: 'Unable to calculate an indicative deadline from the provided date.',
    };
  }
  const targetMs = examMs + offsetDays * 24 * 60 * 60 * 1000;
  const targetDate = new Date(targetMs).toISOString().slice(0, 10);
  const daysRemaining = Math.round((targetMs - refMs) / (24 * 60 * 60 * 1000));

  if (daysRemaining < 0) {
    return {
      level: 'expired',
      targetDate,
      daysRemaining,
      message: `Indicative window may have passed (${Math.abs(daysRemaining)} day(s) before ${referenceDate}). Verify immediately on the official portal whether any late exception exists.`,
    };
  }
  if (daysRemaining <= 7) {
    return {
      level: 'urgent',
      targetDate,
      daysRemaining,
      message: `Urgent: indicative cutoff is in ${daysRemaining} day(s) (${targetDate}). Check the official notification right away.`,
    };
  }
  if (daysRemaining <= 30) {
    return {
      level: 'upcoming',
      targetDate,
      daysRemaining,
      message: `Upcoming: indicative cutoff is around ${targetDate} (${daysRemaining} days left). Confirm exact hours on the official notice.`,
    };
  }
  return {
    level: 'open',
    targetDate,
    daysRemaining,
    message: `Indicative planning marker: ~${targetDate} (${daysRemaining} days away). Not a binding official deadline.`,
  };
}

/**
 * Resolves the exact authority, variation, steps, documents, links, and
 * deadline guidance for a given selection.
 */
export function resolveGuidance({
  examBodyId = 'mpsc',
  districtId = 'all-state',
  departmentId = 'general-psc',
  workflowType = 'centre-change',
  examDate = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const body = getExamBodyById(examBodyId) || EXAM_BODIES[0];
  const workflow = getWorkflowById(workflowType);
  if (!workflow) return null;

  const district = body.districts.find((d) => d.id === districtId) || body.districts[0];
  const department = body.departments.find((d) => d.id === departmentId) || body.departments[0];
  const rule = body.rulesByWorkflow[workflow.id] || {
    allowed: 'Verify official notice',
    deadlineOffsetDays: -10,
    summary: 'Follow the specific examination notice for current rules.',
    channel: body.officialPortalUrl,
  };

  const sources = body.sourceIds
    .map((id) => getSourceById(id))
    .filter(Boolean);

  const deadline = evaluateDeadline(examDate, rule.deadlineOffsetDays, referenceDate);
  const freshness = evaluateFreshness(body, referenceDate);

  const relevantNotices = VERSIONED_NOTICES.filter(
    (n) => (n.examBodyId === body.id || n.examBodyId === 'national-ref') && n.workflowType === workflow.id,
  ).map((n) => ({
    ...n,
    freshness: evaluateFreshness(n, referenceDate),
    supersedes: n.supersedesId ? VERSIONED_NOTICES.find((x) => x.id === n.supersedesId) || null : null,
    supersededBy: n.supersededById ? VERSIONED_NOTICES.find((x) => x.id === n.supersededById) || null : null,
  }));

  return {
    examBody: body,
    district,
    department,
    workflow,
    rule,
    deadline,
    freshness,
    sources,
    relevantNotices,
    authorityLabel:
      district.id !== 'all-state'
        ? `${district.nodalOffice} (coordinated with ${body.hqAuthority})`
        : body.hqAuthority,
    departmentVariationNote:
      department.id !== 'general-psc'
        ? `Departmental variation (${department.name}): check whether the recruiting department issued a separate addendum alongside the main ${body.shortName} notice.`
        : `General ${body.shortName} cadre rules apply unless a post-specific addendum overrides them.`,
    disclaimer:
      'Informational guide only. Civic Help Setu does NOT submit requests, track live application status, or verify eligibility.',
  };
}

/**
 * Filters versioned notices with freshness enrichment and version chain links.
 */
export function filterNotices({
  examBodyId = 'all',
  workflowType = 'all',
  status = 'all',
  query = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  return VERSIONED_NOTICES.filter((notice) => {
    if (examBodyId !== 'all' && notice.examBodyId !== examBodyId) return false;
    if (workflowType !== 'all' && notice.workflowType !== workflowType) return false;
    const freshness = evaluateFreshness(notice, referenceDate);
    if (status !== 'all') {
      if (status === 'stale' && freshness.status !== 'stale') return false;
      else if (status !== 'stale' && notice.status !== status) return false;
    }
    if (normalizedQuery) {
      const haystack = `${notice.title} ${notice.summary} ${notice.jurisdiction} ${notice.version}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  })
    .map((notice) => ({
      ...notice,
      freshness: evaluateFreshness(notice, referenceDate),
      supersedes: notice.supersedesId ? VERSIONED_NOTICES.find((n) => n.id === notice.supersedesId) || null : null,
      supersededBy: notice.supersededById ? VERSIONED_NOTICES.find((n) => n.id === notice.supersededById) || null : null,
    }))
    .sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1));
}

export function getAllSourcesWithFreshness(referenceDate = DEFAULT_REFERENCE_DATE) {
  return OFFICIAL_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateFreshness(source, referenceDate),
  }));
}

export function normalizeDraft(raw = {}) {
  const body = getExamBodyById(raw.examBodyId) || EXAM_BODIES[0];
  const validDistrict = body.districts.some((d) => d.id === raw.districtId) ? raw.districtId : body.districts[0].id;
  const validDept = body.departments.some((d) => d.id === raw.departmentId) ? raw.departmentId : body.departments[0].id;
  const validWorkflow = getWorkflowById(raw.workflowType) ? raw.workflowType : 'centre-change';
  return {
    examBodyId: body.id,
    districtId: validDistrict,
    departmentId: validDept,
    workflowType: validWorkflow,
    examDate: isValidIsoDate(raw.examDate) ? raw.examDate : '',
    referenceLabel: maskReferenceCode(raw.referenceLabel || ''),
    candidateAlias: redactExamText(raw.candidateAlias || '').slice(0, 80),
    disabilityBand: String(raw.disabilityBand || ''),
    requestedAccommodation: redactExamText(raw.requestedAccommodation || '').slice(0, 300),
    admitCardField: redactExamText(raw.admitCardField || '').slice(0, 120),
    taClauseConfirmed: Boolean(raw.taClauseConfirmed),
    notes: redactExamText(raw.notes || ''),
    checkedDocIds: Array.isArray(raw.checkedDocIds) ? [...new Set(raw.checkedDocIds.filter(Boolean))] : [],
  };
}

/**
 * Generates a plain-text, redacted preparation summary safe for printing or local notes.
 */
export function buildPrintableSummary(draft, referenceDate = DEFAULT_REFERENCE_DATE) {
  const safeDraft = normalizeDraft(draft);
  const guidance = resolveGuidance({
    examBodyId: safeDraft.examBodyId,
    districtId: safeDraft.districtId,
    departmentId: safeDraft.departmentId,
    workflowType: safeDraft.workflowType,
    examDate: safeDraft.examDate,
    referenceDate,
  });

  if (!guidance) return '';

  const requiredDocs = guidance.workflow.typicalDocuments.filter((d) => d.required);
  const checkedRequired = requiredDocs.filter((d) => safeDraft.checkedDocIds.includes(d.id)).length;

  const lines = [
    'CIVIC HELP SETU — PERSONAL PREPARATION CHECKLIST (NOT AN OFFICIAL SUBMISSION)',
    '==============================================================================',
    `Prepared on: ${referenceDate}`,
    `Exam Body: ${guidance.examBody.name} (${guidance.examBody.state})`,
    `Jurisdiction / Nodal Authority: ${guidance.authorityLabel}`,
    `Department Variation: ${guidance.department.name}`,
    `Workflow: ${guidance.workflow.label}`,
    `Official Portal: ${guidance.examBody.officialPortalUrl}`,
    `Source Last Verified: ${guidance.examBody.lastVerifiedAt} (${guidance.freshness.label})`,
    safeDraft.referenceLabel ? `Masked Reference: ${safeDraft.referenceLabel}` : 'Masked Reference: (none entered)',
    safeDraft.candidateAlias ? `Label / Alias: ${safeDraft.candidateAlias}` : null,
    safeDraft.examDate ? `Exam Date Entered: ${safeDraft.examDate}` : null,
    `Deadline Guidance: ${guidance.deadline.message}`,
    `Required Documents Ready: ${checkedRequired} of ${requiredDocs.length} (checklist only — not eligibility verification)`,
    '',
    'DOCUMENTS TO VERIFY:',
    ...guidance.workflow.typicalDocuments.map((doc) => {
      const mark = safeDraft.checkedDocIds.includes(doc.id) ? '[x]' : '[ ]';
      const req = doc.required ? 'Required' : 'Optional/Conditional';
      return `${mark} ${doc.label} (${req})`;
    }),
    '',
    'STEPS:',
    ...guidance.workflow.baseSteps.map((step, i) => `${i + 1}. ${step}`),
    '',
    safeDraft.notes ? `REDACTED NOTES:\n${safeDraft.notes}` : null,
    '',
    'IMPORTANT DISCLAIMER:',
    guidance.disclaimer,
    'Always verify rules, annexures, fees, and exact cutoff dates on the official portal before submitting.',
  ].filter((line) => line !== null);

  return lines.join('\n');
}

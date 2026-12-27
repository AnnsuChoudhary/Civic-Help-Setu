/**
 * @file navigatorEngine.js
 * @description Pure domain logic for Issue #6491: source freshness evaluation,
 * board/state/district/department resolution, deadline version filtering,
 * workflow document readiness, escalation routing, privacy-safe draft generation,
 * and CWE-1236-safe CSV export.
 */

import {
  BOARD_PROFILES,
  CATALOG_REFERENCE_DATE,
  DEADLINE_VERSION_RECORDS,
  ESCALATION_TIERS,
  ISSUE_SCENARIOS,
  NATIONAL_REFERENCE_SOURCES,
  NON_SUBMISSION_GUARDRAIL,
  WORKFLOW_STAGES,
} from './catalog.js';
import {
  isSafeAuthorityUrl,
  maskReferenceCode,
  redactSensitiveText,
  sanitizeCsvCell,
  scanSensitiveInput,
  scanUnsafeClaims,
} from './privacy.js';

const FRESH_MAX_DAYS = 45;
const AGING_MAX_DAYS = 90;

function parseIsoUtc(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return null;
  }
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

/**
 * Evaluates source freshness relative to a reference ISO date.
 * - missing/invalid date or missing URL => 'unavailable'
 * - <= 45 days => 'fresh'
 * - 46..90 days => 'aging'
 * - > 90 days => 'stale'
 * - future date relative to referenceDate => 'fresh' (with ageDays = 0)
 */
export function evaluateSourceFreshness(
  lastVerifiedDate,
  referenceDate = CATALOG_REFERENCE_DATE,
  explicitStatus = null,
) {
  if (explicitStatus === 'unavailable') {
    return {
      status: 'unavailable',
      ageDays: null,
      label: 'Source unavailable — verify manually',
      needsManualCheck: true,
    };
  }
  const verified = parseIsoUtc(lastVerifiedDate);
  const ref = parseIsoUtc(referenceDate) ?? parseIsoUtc(CATALOG_REFERENCE_DATE);
  if (!verified || !ref) {
    return {
      status: 'unavailable',
      ageDays: null,
      label: 'Last-verified date unavailable',
      needsManualCheck: true,
    };
  }
  const rawDiff = Math.floor((ref.getTime() - verified.getTime()) / (1000 * 60 * 60 * 24));
  const ageDays = Math.max(0, rawDiff);

  if (explicitStatus === 'superseded') {
    return {
      status: 'stale',
      ageDays,
      label: `Superseded archive (${ageDays}d old)`,
      needsManualCheck: true,
    };
  }
  if (ageDays <= FRESH_MAX_DAYS) {
    return {
      status: 'fresh',
      ageDays,
      label: `Verified ${ageDays}d ago`,
      needsManualCheck: false,
    };
  }
  if (ageDays <= AGING_MAX_DAYS) {
    return {
      status: 'aging',
      ageDays,
      label: `Aging (${ageDays}d since check — re-verify)`,
      needsManualCheck: true,
    };
  }
  return {
    status: 'stale',
    ageDays,
    label: `Stale (${ageDays}d since check — verify official site)`,
    needsManualCheck: true,
  };
}

/**
 * Resolves matching boards for a selected State / UT.
 * Always includes NIOS (national option) and falls back to Other State / UT when no
 * specific state board exists in the catalog (e.g., Uttar Pradesh or uncatalogued UTs).
 */
export function resolveBoardsForState(selectedState) {
  if (!selectedState || selectedState === 'All States & UTs') {
    return [...BOARD_PROFILES];
  }
  const matches = BOARD_PROFILES.filter(
    (b) =>
      b.statesCovered.includes('All States & UTs') ||
      b.statesCovered.includes(selectedState),
  );
  if (!matches.some((b) => b.id === 'other_state_ut')) {
    const fallback = BOARD_PROFILES.find((b) => b.id === 'other_state_ut');
    if (fallback) matches.push(fallback);
  }
  return matches;
}

/**
 * Resolves a board profile enriched with URL safety status and freshness metadata.
 */
export function resolveBoardProfile(
  boardId,
  referenceDate = CATALOG_REFERENCE_DATE,
  { simulateUnavailable = false } = {},
) {
  const base =
    BOARD_PROFILES.find((b) => b.id === boardId) ??
    BOARD_PROFILES.find((b) => b.id === 'other_state_ut');

  if (simulateUnavailable) {
    return {
      ...base,
      freshness: evaluateSourceFreshness(null, referenceDate, 'unavailable'),
      officialUrlCheck: { valid: false, status: 'unavailable', normalizedUrl: '', host: '' },
      learnerPortalCheck: { valid: false, status: 'unavailable', normalizedUrl: '', host: '' },
      resultsUrlCheck: { valid: false, status: 'unavailable', normalizedUrl: '', host: '' },
      vocationalUrlCheck: { valid: false, status: 'unavailable', normalizedUrl: '', host: '' },
      canSubmitApplication: false,
      canVerifyEligibility: false,
    };
  }

  const effectiveStatus = base.sourceStatus === 'unavailable' ? 'unavailable' : null;
  return {
    ...base,
    freshness: evaluateSourceFreshness(base.lastVerifiedDate, referenceDate, effectiveStatus),
    officialUrlCheck: isSafeAuthorityUrl(base.officialUrl),
    learnerPortalCheck: isSafeAuthorityUrl(base.learnerPortalUrl),
    resultsUrlCheck: isSafeAuthorityUrl(base.resultsUrl),
    vocationalUrlCheck: isSafeAuthorityUrl(base.vocationalUrl),
    canSubmitApplication: false,
    canVerifyEligibility: false,
  };
}

/**
 * Filters and enriches deadline version records with live freshness calculations,
 * URL allowlist verification, and stale/unavailable flags.
 */
export function filterDeadlineVersions({
  boardId = 'all',
  stageId = 'all',
  freshness = 'all',
  versionStatus = 'all',
  search = '',
  referenceDate = CATALOG_REFERENCE_DATE,
  simulateUnavailable = false,
} = {}) {
  const query = String(search || '').trim().toLowerCase();

  return DEADLINE_VERSION_RECORDS.map((record) => {
    const isSimulatedDown = simulateUnavailable;
    const urlCheck = isSimulatedDown
      ? { valid: false, status: 'unavailable', normalizedUrl: '', host: '' }
      : isSafeAuthorityUrl(record.officialUrl);
    const freshnessInfo = isSimulatedDown
      ? evaluateSourceFreshness(null, referenceDate, 'unavailable')
      : evaluateSourceFreshness(
          record.lastVerifiedDate,
          referenceDate,
          record.versionStatus === 'superseded'
            ? 'superseded'
            : record.versionStatus === 'unavailable'
              ? 'unavailable'
              : null,
        );

    return {
      ...record,
      freshness: freshnessInfo,
      urlCheck,
      isSuperseded: record.versionStatus === 'superseded',
      isUnavailable: isSimulatedDown || record.versionStatus === 'unavailable' || !urlCheck.valid,
    };
  }).filter((item) => {
    if (boardId !== 'all' && item.boardId !== boardId) return false;
    if (stageId !== 'all' && item.stageId !== stageId) return false;
    if (versionStatus !== 'all' && item.versionStatus !== versionStatus) return false;
    if (freshness !== 'all' && item.freshness.status !== freshness) return false;
    if (query) {
      const hay = [
        item.boardLabel,
        item.jurisdiction,
        item.cycleLabel,
        item.versionLabel,
        item.windowSummary,
        item.sourceTitle,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Evaluates document checklist readiness for a given workflow stage.
 */
export function evaluateStageChecklist(stageId, checkedIds = []) {
  const stage = WORKFLOW_STAGES.find((s) => s.id === stageId) ?? WORKFLOW_STAGES[0];
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const requiredDocs = stage.documents.filter((d) => d.required);
  const completedRequired = requiredDocs.filter((d) => checkedSet.has(d.id));
  const missingRequired = requiredDocs.filter((d) => !checkedSet.has(d.id));
  const optionalDocs = stage.documents.filter((d) => !d.required);
  const completedOptional = optionalDocs.filter((d) => checkedSet.has(d.id));

  return {
    stageId: stage.id,
    stageTitle: stage.title,
    requiredTotal: requiredDocs.length,
    requiredCompleted: completedRequired.length,
    missingRequired,
    optionalTotal: optionalDocs.length,
    optionalCompleted: completedOptional.length,
    percentRequired:
      requiredDocs.length === 0
        ? 100
        : Math.round((completedRequired.length / requiredDocs.length) * 100),
    isReadyToPrepare: missingRequired.length === 0,
  };
}

/**
 * Builds escalation guidance for a selected scenario, board, and department.
 */
export function buildEscalationPlan({
  scenarioId,
  boardId = 'nios',
  district = '',
  referenceDate = CATALOG_REFERENCE_DATE,
  simulateUnavailable = false,
} = {}) {
  const scenario =
    ISSUE_SCENARIOS.find((s) => s.id === scenarioId) ?? ISSUE_SCENARIOS[0];
  const board = resolveBoardProfile(boardId, referenceDate, { simulateUnavailable });
  const stage = WORKFLOW_STAGES.find((s) => s.id === scenario.stageId) ?? WORKFLOW_STAGES[0];

  const departmentKey =
    scenario.stageId === 'subject_change'
      ? 'subjectChange'
      : scenario.stageId === 'practical_exam'
        ? 'practical'
        : scenario.stageId === 'fee_receipt'
          ? 'fees'
          : scenario.stageId === 'certificate_issuance'
            ? 'certificate'
            : 'admission';

  const primaryDepartmentContact =
    board.departmentContacts[departmentKey] ?? board.departmentContacts.admission;

  const tiers = ESCALATION_TIERS.map((tier) => ({
    ...tier,
    isRecommendedStart: tier.tier === scenario.recommendedTier,
  }));

  const externalChannels = NATIONAL_REFERENCE_SOURCES.filter((src) => {
    if (scenario.id === 'fake_portal_scam') {
      return ['cobse', 'cybercrime', 'nch'].includes(src.id);
    }
    if (scenario.id === 'study_centre_extra_fee') {
      return ['cpgrams', 'nch', 'cybercrime'].includes(src.id);
    }
    if (scenario.id === 'certificate_delayed') {
      return ['digilocker-nad', 'cpgrams'].includes(src.id);
    }
    return ['cpgrams', 'cobse'].includes(src.id);
  }).map((src) => ({
    ...src,
    urlCheck: isSafeAuthorityUrl(src.url),
  }));

  return {
    scenario,
    stage,
    board,
    districtLabel: district.trim() ? redactSensitiveText(district.trim()) : 'Your assigned district / regional zone',
    primaryDepartmentContact,
    tiers,
    externalChannels,
    freshnessWarning: board.freshness.needsManualCheck
      ? `Source freshness alert (${board.freshness.label}): confirm contact desk & active circular directly on the official website before filing.`
      : null,
    canSubmitApplication: false,
    canVerifyEligibility: false,
  };
}

/**
 * Validates user-entered enquiry/escalation draft inputs with strict privacy &
 * non-submission guardrails.
 */
export function validateDraftInput(input = {}) {
  const errors = {};
  const privacyWarnings = [];
  const unsafeClaimWarnings = [];

  const state = String(input.state || '').trim();
  const boardId = String(input.boardId || '').trim();
  const district = String(input.district || '').trim();
  const cycleLabel = String(input.cycleLabel || '').trim();
  const rawReference = String(input.reference || '').trim();
  const summary = String(input.summary || '').trim();

  if (!state) errors.state = 'Select a State / UT.';
  if (!boardId) errors.boardId = 'Select a recognised open-school board (or Other State / UT fallback).';
  if (!cycleLabel) errors.cycleLabel = 'Enter the admission block or exam session (for example, Stream 1 Block I).';
  if (summary.length < 15) {
    errors.summary = 'Describe the issue factually in at least 15 characters.';
  }

  const combinedText = [district, cycleLabel, rawReference, summary].join(' ');
  const piiScan = scanSensitiveInput(combinedText);
  if (piiScan.hasSensitive) {
    privacyWarnings.push(
      `Detected sensitive data (${piiScan.categories.join(', ')}). Generated drafts automatically redact sensitive details—store only masked last-4 references here.`,
    );
  }

  const refScan = scanSensitiveInput(rawReference);
  if (rawReference && (refScan.hasSensitive || /\d{5,}/.test(rawReference))) {
    privacyWarnings.push(
      'Long reference numbers are masked to last 4 characters in the generated draft (for example, XXXX-4821).',
    );
  }

  const claimScan = scanUnsafeClaims(combinedText);
  if (claimScan.hasUnsafeClaim) {
    unsafeClaimWarnings.push(...claimScan.reasons);
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    privacyWarnings,
    unsafeClaimWarnings,
  };
}

/**
 * Generates a structured, PII-redacted plain-text enquiry / grievance brief that
 * citizens can copy and submit themselves on the official board portal or by post.
 */
export function buildEnquiryDraft(
  input = {},
  referenceDate = CATALOG_REFERENCE_DATE,
  { simulateUnavailable = false } = {},
) {
  const validation = validateDraftInput(input);
  const plan = buildEscalationPlan({
    scenarioId: input.issueId || ISSUE_SCENARIOS[0].id,
    boardId: input.boardId || 'nios',
    district: input.district || '',
    referenceDate,
    simulateUnavailable,
  });

  const maskedRef = input.reference ? maskReferenceCode(String(input.reference)) : 'Not provided (add directly on official portal)';
  const safeDistrict = input.district ? redactSensitiveText(String(input.district).trim()) : 'Not specified';
  const safeCycle = input.cycleLabel ? redactSensitiveText(String(input.cycleLabel).trim()) : 'Not specified';
  const safeSummary = input.summary ? redactSensitiveText(String(input.summary).trim()) : 'Not specified';
  const isSample = Boolean(input.isSample);

  const lines = [
    isSample
      ? '[SAMPLE DATA — NON-PERSONAL DEMO DRAFT]'
      : 'CIVIC HELP SETU — LEARNER ENQUIRY / ESCALATION PREPARATION BRIEF',
    'DISCLAIMER: Prepared locally for manual submission. This tool does NOT submit forms or verify eligibility.',
    '',
    `To: ${plan.primaryDepartmentContact}`,
    `Board: ${plan.board.name} (${plan.board.shortName})`,
    `Jurisdiction: ${input.state || plan.board.jurisdictionType} | District / Zone: ${safeDistrict}`,
    `Official Portal: ${plan.board.officialUrlCheck.valid ? plan.board.officialUrlCheck.normalizedUrl : 'Unavailable offline — verify via COBSE (https://www.cobse.org.in/)'}`,
    `Source Freshness: ${plan.board.freshness.label}${plan.board.lastVerifiedDate ? ` (last verified ${plan.board.lastVerifiedDate})` : ''}`,
    `Admission / Exam Cycle: ${safeCycle}`,
    `Workflow Stage: ${plan.stage.title}`,
    `Issue Category: ${plan.scenario.label}`,
    `Masked Reference (last 4 only): ${maskedRef}`,
    '',
    'Factual Description:',
    safeSummary,
    '',
    'Recommended Starting Escalation Tier:',
    `${plan.tiers.find((t) => t.isRecommendedStart)?.title || ESCALATION_TIERS[1].title}`,
    '',
    'Attachments to Add Manually on the Official Channel (do NOT share passwords/OTPs):',
    ...plan.scenario.evidenceNeeded.map((ev, i) => `${i + 1}. ${ev}`),
    '',
    'Requested Written Clarification / Action:',
    'Please confirm the current rule/status in writing along with any diary/ticket number and applicable deadline.',
  ];

  return {
    validation,
    plan,
    maskedRef,
    text: lines.join('\n'),
    isSample,
    nonSubmissionNotice: NON_SUBMISSION_GUARDRAIL.headline,
  };
}

/**
 * Exports filtered deadline version records to CWE-1236-safe CSV text.
 */
export function exportDeadlinesToCsv(records = []) {
  const headers = [
    'Board',
    'Jurisdiction',
    'Stage',
    'Cycle',
    'Version',
    'Version Status',
    'Freshness Status',
    'Last Verified Date',
    'Official Source URL',
    'Summary',
  ];
  const rows = [headers.map(sanitizeCsvCell).join(',')];
  for (const r of records) {
    rows.push(
      [
        r.boardLabel,
        r.jurisdiction,
        r.stageId,
        r.cycleLabel,
        r.versionLabel,
        r.versionStatus,
        r.freshness?.status ?? 'unavailable',
        r.lastVerifiedDate ?? 'unavailable',
        r.urlCheck?.valid ? r.urlCheck.normalizedUrl : 'UNAVAILABLE',
        r.windowSummary,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    );
  }
  return rows.join('\n');
}

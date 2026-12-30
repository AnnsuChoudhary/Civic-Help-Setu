/**
 * @file engine.js
 * @description Deterministic guidance, freshness evaluation, source filtering,
 * privacy-safe preparation tracker CRUD, non-transmitted correction draft builder,
 * and safe export helpers for Issue #6939.
 */

import {
  DOCUMENT_CHECKLIST,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  neutralizeCsvCell,
  redactSensitiveText,
  safeHttpsUrl,
  sanitizePlainLine,
  scanSensitiveText,
} from './privacy.js';
import { validateMaskedReference } from './privacy.js';
import {
  ACCOMMODATION_CATEGORIES,
  AGING_AFTER_DAYS,
  CATALOG_RULE_VERSION,
  CORRECTION_ISSUE_TYPES,
  DATA_QUALITY_LABELS,
  DEFAULT_REFERENCE_DATE,
  DISABILITY_PATHWAYS,
  EXAM_FAMILIES,
  LOCAL_BODY_TYPES,
  STALE_AFTER_DAYS,
  TRACKER_STAGES,
  isValidIsoDate,
} from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysBetweenIsoDates(fromDate, toDate) {
  if (!isValidIsoDate(fromDate) || !isValidIsoDate(toDate)) return null;
  const fromMs = Date.parse(`${fromDate}T00:00:00Z`);
  const toMs = Date.parse(`${toDate}T00:00:00Z`);
  return Math.max(0, Math.floor((toMs - fromMs) / MS_PER_DAY));
}

export function evaluateSourceFreshness(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'unavailable',
      label: DATA_QUALITY_LABELS.unavailable,
      ageDays: null,
      caution: true,
      reason: 'Source metadata is unavailable.',
    };
  }

  const ageDays = source.lastVerifiedDate
    ? daysBetweenIsoDates(source.lastVerifiedDate, referenceDate)
    : null;

  if (source.qualityFlag === 'unavailable') {
    return {
      status: 'unavailable',
      label: DATA_QUALITY_LABELS.unavailable,
      ageDays,
      caution: true,
      reason:
        source.qualityNote ||
        'Verified structured information is currently unavailable for this source.',
    };
  }

  if (source.qualityFlag === 'conflicting') {
    return {
      status: 'conflicting',
      label: DATA_QUALITY_LABELS.conflicting,
      ageDays,
      caution: true,
      reason:
        source.qualityNote ||
        'Official circulars show conflicting instructions. Confirm against the active exam notice.',
    };
  }

  if (source.qualityFlag === 'incomplete' || !source.lastVerifiedDate || ageDays === null) {
    return {
      status: 'incomplete',
      label: DATA_QUALITY_LABELS.incomplete,
      ageDays: null,
      caution: true,
      reason:
        source.qualityNote ||
        'Last-verified date is missing or pending review.',
    };
  }

  if (source.qualityFlag === 'stale' || ageDays > STALE_AFTER_DAYS) {
    return {
      status: 'stale',
      label: DATA_QUALITY_LABELS.stale,
      ageDays,
      caution: true,
      reason:
        source.qualityNote ||
        `Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day review window).`,
    };
  }

  if (ageDays > AGING_AFTER_DAYS) {
    return {
      status: 'aging',
      label: DATA_QUALITY_LABELS.aging,
      ageDays,
      caution: true,
      reason: `Last verified ${ageDays} days ago; re-check the official portal for updates.`,
    };
  }

  return {
    status: 'verified',
    label: DATA_QUALITY_LABELS.verified,
    ageDays,
    caution: false,
    reason: `Verified within the last ${AGING_AFTER_DAYS} days (${ageDays} days ago).`,
  };
}

export function getEnrichedSource(
  sourceId,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const source = OFFICIAL_SOURCES.find((item) => item.id === sourceId);
  if (!source) return null;
  return {
    ...source,
    safeUrl: safeHttpsUrl(source.sourceUrl),
    freshness: evaluateSourceFreshness(source, referenceDate),
  };
}

export function filterSources({
  tier = 'all',
  status = 'all',
  query = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const needle = sanitizePlainLine(query, 80).toLowerCase();
  return OFFICIAL_SOURCES.map((source) => ({
    ...source,
    safeUrl: safeHttpsUrl(source.sourceUrl),
    freshness: evaluateSourceFreshness(source, referenceDate),
  })).filter((source) => {
    if (tier !== 'all' && source.tier !== tier) return false;
    if (status !== 'all' && source.freshness.status !== status) return false;
    if (needle) {
      const hay = [
        source.title,
        source.authority,
        source.geography,
        source.ruleVersion,
        source.summary,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

function getCentralSourceIdsForFamily(examFamily) {
  switch (examFamily) {
    case 'central_entrance':
      return ['src-central-nta', 'src-central-depwd-guidelines', 'src-central-indiacode-rpwd'];
    case 'state_psc_recruitment':
      return ['src-central-depwd-guidelines', 'src-central-indiacode-rpwd'];
    case 'district_local_selection':
      return ['src-central-depwd-guidelines', 'src-central-dopt'];
    case 'central_recruitment':
    default:
      return ['src-central-upsc', 'src-central-ssc', 'src-central-depwd-guidelines'];
  }
}

export function getDocumentsForSelection({
  pathwayId = 'benchmark_rpwd_40plus',
  categoryId = 'scribe_or_reader',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  return DOCUMENT_CHECKLIST.filter(
    (doc) =>
      doc.requiredFor.includes(pathwayId) && doc.categories.includes(categoryId),
  ).map((doc) => ({
    ...doc,
    source: getEnrichedSource(doc.sourceId, referenceDate),
  }));
}

export function buildGuidancePlan({
  examFamily = 'central_recruitment',
  stateCode = 'MH',
  pathwayId = 'benchmark_rpwd_40plus',
  localBodyType = 'municipal_corporation',
  categoryId = 'scribe_or_reader',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const safeFamily = EXAM_FAMILIES.some((f) => f.id === examFamily)
    ? examFamily
    : 'central_recruitment';
  const safePathway = DISABILITY_PATHWAYS.some((p) => p.id === pathwayId)
    ? pathwayId
    : 'benchmark_rpwd_40plus';
  const safeCategory = ACCOMMODATION_CATEGORIES.some((c) => c.id === categoryId)
    ? categoryId
    : 'scribe_or_reader';
  const safeLocalBody = LOCAL_BODY_TYPES.some((b) => b.id === localBodyType)
    ? localBodyType
    : 'municipal_corporation';

  const stateProfile =
    STATE_PROFILES.find((s) => s.code === stateCode) || STATE_PROFILES[0];

  const centralSourceIds = getCentralSourceIdsForFamily(safeFamily);
  const centralSources = centralSourceIds
    .map((id) => getEnrichedSource(id, referenceDate))
    .filter(Boolean);
  const stateSources = stateProfile.stateSourceIds
    .map((id) => getEnrichedSource(id, referenceDate))
    .filter(Boolean);
  const districtSources = [
    getEnrichedSource('src-central-udid-swavlamban', referenceDate),
    ...(stateProfile.code === 'KA'
      ? [getEnrichedSource('src-ka-dlsa', referenceDate)]
      : []),
    ...(stateProfile.code === 'BR'
      ? [getEnrichedSource('src-br-lokshikayat', referenceDate)]
      : []),
  ].filter(Boolean);
  const localBodySources = [
    getEnrichedSource('src-central-disabilityaffairs', referenceDate),
  ].filter(Boolean);

  const primaryAuthorityTier =
    safeFamily === 'state_psc_recruitment'
      ? 'state'
      : safeFamily === 'district_local_selection'
        ? 'district'
        : 'central';

  const decisionNotices = [];
  if (safePathway === 'specified_difficulty_writing_below40') {
    decisionNotices.push(
      'Candidates below 40% with a specified disability and difficulty in writing generally need the exam-specific prescribed medical appendix signed by a competent authority. Verify whether your exam accepts it for this cycle.',
    );
  }
  if (safePathway === 'pending_or_renewal_udid') {
    decisionNotices.push(
      'Some commissions require a valid certificate by the application closing date, while others review interim renewal slips. Confirm directly in the active notification before relying on an interim receipt.',
    );
  }
  if (safePathway === 'temporary_or_unsure') {
    decisionNotices.push(
      'Temporary injury or short-term medical accommodations are NOT uniform across Indian competitive exams. Contact the Controller of Examinations / Regional Helpdesk in writing immediately.',
    );
  }
  if (safeCategory === 'accessible_format_assistive') {
    decisionNotices.push(
      'Assistive tools (electronic aids, Braille, large print, screen-reader CBT) typically require advance approval; bringing unapproved devices on exam day may cause denial.',
    );
  }
  if (safeFamily === 'district_local_selection') {
    decisionNotices.push(
      'Local bodies (Municipal Corporations, Municipalities, Panchayats) often host exam venues, but accommodation approval rests strictly with the notified District/State Recruiting Authority.',
    );
  }

  const authorityChain = [
    {
      tier: 'central',
      isPrimary: primaryAuthorityTier === 'central',
      heading:
        safeFamily === 'central_entrance'
          ? 'National Testing Agency (NTA) & DEPwD Baseline'
          : 'Central Recruitment Body (UPSC / SSC / Railways) & DEPwD Baseline',
      responsibility:
        'Sets statutory RPwD Act / DEPwD baseline guidelines, annual exam-cycle scribe & extra-time rules, and final approval for central exams.',
      sources: centralSources,
    },
    {
      tier: 'state',
      isPrimary: primaryAuthorityTier === 'state',
      heading: `${stateProfile.statePscName} & State Disability Oversight`,
      responsibility: stateProfile.stateSpecificVariation,
      sources: stateSources,
    },
    {
      tier: 'district',
      isPrimary: primaryAuthorityTier === 'district',
      heading: stateProfile.districtAuthority,
      responsibility:
        'Issues disability certificates/UDID and prescribed writing-limitation appendices via District Medical Boards, and coordinates allotted exam centres through the Collectorate / DEO nodal officer.',
      sources: districtSources,
    },
    {
      tier: 'local_body',
      isPrimary: false,
      heading:
        LOCAL_BODY_TYPES.find((b) => b.id === safeLocalBody)?.label ||
        'Local Body / Venue Host',
      responsibility: stateProfile.localBodyNote,
      sources: localBodySources,
    },
  ];

  const allActiveSources = authorityChain.flatMap((step) => step.sources);
  const dataQualityWarnings = allActiveSources
    .filter((src) => src.freshness.caution)
    .map((src) => ({
      sourceId: src.id,
      authority: src.authority,
      status: src.freshness.status,
      label: src.freshness.label,
      reason: src.freshness.reason,
    }));

  const documents = getDocumentsForSelection({
    pathwayId: safePathway,
    categoryId: safeCategory,
    referenceDate,
  });

  return {
    ruleVersion: CATALOG_RULE_VERSION,
    referenceDate,
    examFamily: safeFamily,
    examFamilyLabel: EXAM_FAMILIES.find((f) => f.id === safeFamily)?.label || '',
    stateCode: stateProfile.code,
    stateName: stateProfile.name,
    pathwayId: safePathway,
    pathwayLabel:
      DISABILITY_PATHWAYS.find((p) => p.id === safePathway)?.label || '',
    localBodyType: safeLocalBody,
    localBodyLabel:
      LOCAL_BODY_TYPES.find((b) => b.id === safeLocalBody)?.label || '',
    categoryId: safeCategory,
    categoryLabel:
      ACCOMMODATION_CATEGORIES.find((c) => c.id === safeCategory)?.label || '',
    primaryAuthorityTier,
    offlineOffice: stateProfile.offlineOffice,
    authorityChain,
    documents,
    decisionNotices,
    dataQualityWarnings,
  };
}

export function createPreparationEntry(
  rawInput,
  { referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  const refCheck = validateMaskedReference(rawInput?.maskedRef);
  if (!refCheck.valid) {
    return { ok: false, error: refCheck.error, redactions: [] };
  }

  const examFamily = rawInput?.examFamily;
  if (!EXAM_FAMILIES.some((f) => f.id === examFamily)) {
    return { ok: false, error: 'Select a valid examination type.', redactions: [] };
  }

  const stateCode = rawInput?.stateCode;
  if (!STATE_PROFILES.some((s) => s.code === stateCode)) {
    return { ok: false, error: 'Select a valid state.', redactions: [] };
  }

  const categoryId = rawInput?.categoryId;
  if (!ACCOMMODATION_CATEGORIES.some((c) => c.id === categoryId)) {
    return {
      ok: false,
      error: 'Select a valid accommodation category.',
      redactions: [],
    };
  }

  const stage = TRACKER_STAGES.includes(rawInput?.stage)
    ? rawInput.stage
    : 'planning_rules';

  const rawDate = sanitizePlainLine(rawInput?.targetDate || '', 20);
  if (rawDate && !isValidIsoDate(rawDate)) {
    return {
      ok: false,
      error: 'Target date must be a valid YYYY-MM-DD date or left blank.',
      redactions: [],
    };
  }

  const noteResult = redactSensitiveText(rawInput?.notes || '', 320);

  const entry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    maskedRef: refCheck.value,
    examFamily,
    stateCode,
    categoryId,
    stage,
    targetDate: rawDate,
    notes: noteResult.sanitized,
    provenance: 'user_entered',
    officiallyConfirmed: false,
    updatedAt: isValidIsoDate(referenceDate)
      ? referenceDate
      : DEFAULT_REFERENCE_DATE,
  };

  return { ok: true, entry, redactions: noteResult.redactions };
}

export function updatePreparationEntryStage(
  entries,
  id,
  nextStage,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  if (!Array.isArray(entries) || !TRACKER_STAGES.includes(nextStage)) {
    return Array.isArray(entries) ? entries : [];
  }
  return entries.map((item) =>
    item.id === id
      ? {
          ...item,
          stage: nextStage,
          updatedAt: isValidIsoDate(referenceDate)
            ? referenceDate
            : DEFAULT_REFERENCE_DATE,
        }
      : item,
  );
}

export function removePreparationEntry(entries, id) {
  if (!Array.isArray(entries)) return [];
  return entries.filter((item) => item.id !== id);
}

export function isEntryOverdue(entry, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!entry || entry.stage === 'exam_completed') return false;
  if (!entry.targetDate || !isValidIsoDate(entry.targetDate)) return false;
  if (!isValidIsoDate(referenceDate)) return false;
  return entry.targetDate < referenceDate;
}

export function summarizePreparationTracker(
  entries,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const list = Array.isArray(entries) ? entries : [];
  const byStage = {};
  for (const stage of TRACKER_STAGES) byStage[stage] = 0;

  let overdueCount = 0;
  let userEnteredCount = 0;
  let sampleCount = 0;

  for (const item of list) {
    if (Object.prototype.hasOwnProperty.call(byStage, item.stage)) {
      byStage[item.stage] += 1;
    }
    if (isEntryOverdue(item, referenceDate)) overdueCount += 1;
    if (item.provenance === 'illustrative_sample') sampleCount += 1;
    else userEnteredCount += 1;
  }

  return {
    total: list.length,
    overdueCount,
    userEnteredCount,
    sampleCount,
    byStage,
  };
}

export function buildCorrectionDraft(
  rawDraft,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const sourceId = sanitizePlainLine(rawDraft?.sourceId || '', 80);
  const source = OFFICIAL_SOURCES.find((item) => item.id === sourceId);
  if (!source) {
    return {
      ok: false,
      error: 'Select a valid catalog source ID to report a correction.',
    };
  }

  const issueType = sanitizePlainLine(rawDraft?.issueType || '', 40);
  if (!CORRECTION_ISSUE_TYPES.some((t) => t.id === issueType)) {
    return { ok: false, error: 'Select a valid correction issue type.' };
  }

  const rawUrl = sanitizePlainLine(rawDraft?.suggestedUrl || '', 240);
  let validatedUrl = '';
  if (rawUrl) {
    const safe = safeHttpsUrl(rawUrl);
    if (!safe) {
      return {
        ok: false,
        error:
          'Replacement URL must be an allowlisted HTTPS official government (.gov.in / .nic.in / .ac.in) link with no credentials or shorteners.',
      };
    }
    validatedUrl = safe;
  }

  const rawDescription = rawDraft?.description || '';
  if (sanitizePlainLine(rawDescription, 500).length < 10) {
    return {
      ok: false,
      error: 'Provide a short factual description (at least 10 characters).',
    };
  }

  const scan = scanSensitiveText(rawDescription);
  const redacted = redactSensitiveText(rawDescription, 500);

  return {
    ok: true,
    draft: {
      schema: 'chs.source_correction_draft.v1',
      issueReference: '#6939',
      transmitted: false,
      generatedDate: isValidIsoDate(referenceDate)
        ? referenceDate
        : DEFAULT_REFERENCE_DATE,
      catalogRuleVersion: CATALOG_RULE_VERSION,
      sourceId: source.id,
      currentAuthority: source.authority,
      issueType,
      suggestedOfficialUrl: validatedUrl || null,
      description: redacted.sanitized,
      sensitiveInputDetected: scan.hasSensitiveData,
      redactionsApplied: redacted.redactions,
      reviewNote:
        'Manual review required: verify this draft contains zero personal or medical data before pasting into a public GitHub issue.',
    },
  };
}

export function exportEntriesAsCsv(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const header = [
    'maskedRef',
    'examFamily',
    'stateCode',
    'categoryId',
    'stage',
    'targetDate',
    'provenance',
    'officiallyConfirmed',
    'notes',
    'updatedAt',
  ];
  const rows = list.map((item) =>
    header
      .map((key) => neutralizeCsvCell(item?.[key] ?? ''))
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function exportEntriesAsJson(entries) {
  return JSON.stringify(
    {
      schema: 'chs.competitive_exam_accommodation_tracker.v1',
      notice:
        'Local preparation checklist only — NOT an official government application or approval.',
      entries: Array.isArray(entries) ? entries : [],
    },
    null,
    2,
  );
}

export function exportGuidanceSummaryText(plan) {
  if (!plan) return '';
  const lines = [
    'Competitive Examination Accommodation & Disability Support Summary',
    `Rule version: ${plan.ruleVersion} | Reference date: ${plan.referenceDate}`,
    `Exam type: ${plan.examFamilyLabel}`,
    `State: ${plan.stateName} (${plan.stateCode})`,
    `Certification pathway: ${plan.pathwayLabel}`,
    `Accommodation focus: ${plan.categoryLabel}`,
    `Local body context: ${plan.localBodyLabel}`,
    '',
    'NOTICE: Information & navigation aid only. Civic Help Setu does not approve accommodations or issue certificates.',
    '',
    'AUTHORITY CHAIN:',
    ...plan.authorityChain.map(
      (step) =>
        `- [${step.tier}] ${step.heading}${step.isPrimary ? ' (Primary)' : ''}: ${step.responsibility}`,
    ),
    '',
    'DOCUMENT CHECKLIST:',
    ...plan.documents.map((doc) => `- ${doc.title}: ${doc.note}`),
  ];

  if (plan.dataQualityWarnings.length > 0) {
    lines.push('', 'DATA QUALITY WARNINGS:');
    plan.dataQualityWarnings.forEach((w) => {
      lines.push(`- [${w.label}] ${w.authority}: ${w.reason}`);
    });
  }

  return lines.join('\n');
}

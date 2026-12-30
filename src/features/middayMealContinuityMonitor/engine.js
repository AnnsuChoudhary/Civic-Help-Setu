/**
 * Pure domain logic for the Public School Mid-Day Meal Quality and Service
 * Continuity Monitor (#6936). Zero side effects, zero network calls.
 */

import {
  AREA_CONTEXT_OPTIONS,
  EVIDENCE_CHECKLIST,
  INTERRUPTION_DURATION_OPTIONS,
  ISSUE_CATEGORIES,
  KITCHEN_MODEL_OPTIONS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  SCHOOL_TYPE_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import { redactSensitiveText, sanitizeMonitorEntry } from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  STALE_THRESHOLD_DAYS,
  evaluateFreshness,
  validateCorrectionReport,
} from './schema.js';

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function enrichSourceWithFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source) return null;
  const freshness = evaluateFreshness(
    source.lastVerified,
    referenceDate,
    STALE_THRESHOLD_DAYS,
  );
  const effectiveDataQuality =
    source.dataQuality === 'verified' && freshness.isStale
      ? 'outdated'
      : source.dataQuality;

  return {
    ...source,
    freshness,
    effectiveDataQuality,
  };
}

export function getCategoriesForDomain(domain) {
  return ISSUE_CATEGORIES.filter((cat) => cat.domain === domain);
}

/**
 * Resolves a transparent 4-tier authority chain (local body, district/block,
 * state/UT, central) along with data-quality notices, document checklists,
 * and process stages.
 */
export function buildContinuityMonitorPlan({
  stateCode = 'MH',
  schoolType = 'government',
  kitchenModel = 'school_based_kitchen',
  localBodyType = 'gram_panchayat',
  areaContext = 'general_rural',
  domain = 'service_continuity',
  categoryId = 'foodgrain_supply_break',
  interruptionDuration = 'one_to_two_days',
  acuteSafetyRisk = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const state = STATE_PROFILES[stateCode] || STATE_PROFILES.GENERIC;
  const schoolOption =
    SCHOOL_TYPE_OPTIONS.find((item) => item.id === schoolType) || SCHOOL_TYPE_OPTIONS[0];
  const kitchenOption =
    KITCHEN_MODEL_OPTIONS.find((item) => item.id === kitchenModel) || KITCHEN_MODEL_OPTIONS[0];
  const localBodyOption =
    LOCAL_BODY_OPTIONS.find((item) => item.id === localBodyType) || LOCAL_BODY_OPTIONS[0];
  const areaOption =
    AREA_CONTEXT_OPTIONS.find((item) => item.id === areaContext) || AREA_CONTEXT_OPTIONS[0];
  const category =
    ISSUE_CATEGORIES.find((item) => item.id === categoryId) ||
    getCategoriesForDomain(domain)[0] ||
    ISSUE_CATEGORIES[0];
  const durationOption =
    INTERRUPTION_DURATION_OPTIONS.find((item) => item.id === interruptionDuration) ||
    INTERRUPTION_DURATION_OPTIONS[0];

  const centralSource = enrichSourceWithFreshness(
    getSourceById(
      !schoolOption.coveredByPmPoshan
        ? 'src_fssai_eat_right'
        : category.id === 'fsa_substitution_gap' || interruptionDuration === 'three_or_more_days'
          ? 'src_nfsa_portal'
          : domain === 'meal_quality_safety'
            ? 'src_pmposhan_guidelines_2023'
            : 'src_pmposhan_portal',
    ),
    referenceDate,
  );
  const statePortalSource = enrichSourceWithFreshness(
    getSourceById(state.portalSourceId),
    referenceDate,
  );
  const stateGrievanceSource = enrichSourceWithFreshness(
    getSourceById(state.grievanceSourceId),
    referenceDate,
  );
  const localSource = enrichSourceWithFreshness(
    getSourceById('src_local_honorarium_incomplete'),
    referenceDate,
  );
  const fssaiSource = enrichSourceWithFreshness(
    getSourceById('src_fssai_foscos'),
    referenceDate,
  );

  let localAuthorityName = localBodyOption.authorityTemplate;
  if (localBodyType === 'tribal_autonomous' || areaContext === 'fifth_sixth_schedule') {
    localAuthorityName = 'ITDP / Autonomous District Council (ADC) / PESA Gram Sabha & SMC';
  } else if (kitchenModel === 'centralized_kitchen_ngo') {
    localAuthorityName = `${localBodyOption.authorityTemplate} + Receiving School Head Teacher (tasting & receipt)`;
  }

  let districtAuthorityName = state.districtAuthority;
  if (domain === 'meal_quality_safety' && kitchenModel === 'centralized_kitchen_ngo') {
    districtAuthorityName = `${state.districtAuthority} + District Food Safety Officer (FSSAI wing)`;
  }

  const authorityChain = [
    {
      tier: 'local_body',
      labelEn: 'Tier 1 — School & Local Body',
      authority: localAuthorityName,
      roleEn:
        kitchenModel === 'centralized_kitchen_ngo'
          ? 'School verifies delivery time, quantity, seal, and pre-serving tasting; contracted kitchen/NGO remains responsible for hygienic cooking and transport.'
          : localBodyOption.oversightNote,
      sourceUrl: localSource.sourceUrl,
      lastVerified: localSource.lastVerified,
      geography: `${state.nameEn} · ${localBodyOption.labelEn}`,
      ruleVersion: localSource.ruleVersion,
      dataQuality: localSource.effectiveDataQuality,
      freshness: localSource.freshness,
    },
    {
      tier: 'district',
      labelEn: 'Tier 2 — Block & District Nodal Authority',
      authority: districtAuthorityName,
      roleEn:
        'Coordinates foodgrain lifting, cooking-cost funds, inspection registers, alternate cooking arrangements, and centralized kitchen contract enforcement.',
      sourceUrl:
        kitchenModel === 'centralized_kitchen_ngo' && domain === 'meal_quality_safety'
          ? fssaiSource.sourceUrl
          : stateGrievanceSource.sourceUrl,
      lastVerified:
        kitchenModel === 'centralized_kitchen_ngo' && domain === 'meal_quality_safety'
          ? fssaiSource.lastVerified
          : stateGrievanceSource.lastVerified,
      geography: `${state.nameEn} (District / Block)`,
      ruleVersion:
        kitchenModel === 'centralized_kitchen_ngo' && domain === 'meal_quality_safety'
          ? fssaiSource.ruleVersion
          : stateGrievanceSource.ruleVersion,
      dataQuality: 'incomplete',
      freshness:
        kitchenModel === 'centralized_kitchen_ngo' && domain === 'meal_quality_safety'
          ? fssaiSource.freshness
          : stateGrievanceSource.freshness,
    },
    {
      tier: 'state',
      labelEn: 'Tier 3 — State / UT Education Authority',
      authority: state.stateAuthority,
      roleEn: state.notesEn,
      sourceUrl: statePortalSource.sourceUrl,
      lastVerified: statePortalSource.lastVerified,
      geography: state.nameEn,
      ruleVersion: state.ruleVersion,
      dataQuality: statePortalSource.effectiveDataQuality,
      freshness: statePortalSource.freshness,
    },
    {
      tier: 'central',
      labelEn: 'Tier 4 — Central Oversight & Statutory Framework',
      authority: centralSource.authority,
      roleEn: centralSource.summary,
      sourceUrl: centralSource.sourceUrl,
      lastVerified: centralSource.lastVerified,
      geography: centralSource.geography,
      ruleVersion: centralSource.ruleVersion,
      dataQuality: centralSource.effectiveDataQuality,
      freshness: centralSource.freshness,
    },
  ];

  const dataNotices = [
    {
      id: 'live-feed-unavailable',
      status: 'unavailable',
      titleEn: 'Live meal serving & stock status unavailable',
      bodyEn:
        'Civic Help Setu does not connect live to PM POSHAN AMS, district stock registers, or PFMS cooking-cost transfers. Verify daily continuity directly at the school or BEO office.',
    },
  ];

  if (!schoolOption.coveredByPmPoshan) {
    dataNotices.push({
      id: 'private-school-scope-boundary',
      status: 'conflicting',
      titleEn: 'Private unaided school — outside routine PM POSHAN',
      bodyEn: schoolOption.noteEn,
    });
  }

  if (!state.hasDedicatedPortal) {
    dataNotices.push({
      id: 'state-portal-incomplete',
      status: 'incomplete',
      titleEn: `Incomplete dedicated portal indexing for ${state.nameEn}`,
      bodyEn:
        'Only fallback or top-level state links are verified here. Verify local block/district MDM office contacts and grievance rules directly.',
    });
  }

  if (statePortalSource.effectiveDataQuality === 'conflicting') {
    dataNotices.push({
      id: 'state-jurisdiction-conflict',
      status: 'conflicting',
      titleEn: `Jurisdiction / rule variation noted for ${state.nameEn}`,
      bodyEn: statePortalSource.conflictNote,
    });
  }

  if (
    interruptionDuration === 'three_or_more_days' ||
    interruptionDuration === 'recurring_monthly' ||
    category.id === 'fsa_substitution_gap' ||
    areaContext === 'disaster_drought_affected'
  ) {
    dataNotices.push({
      id: 'fsa-variation-notice',
      status: 'conflicting',
      titleEn: 'Food Security Allowance (FSA) rules vary by state',
      bodyEn:
        'Do not assume an automatic cash or dry-ration payout formula from national summaries. States notify their own consecutive missed-day threshold, substitution rules, and school-closure continuity procedures.',
    });
  }

  if (kitchenModel === 'centralized_kitchen_ngo') {
    dataNotices.push({
      id: 'centralized-kitchen-split',
      status: 'conflicting',
      titleEn: 'Split responsibility: Centralized kitchen vs. receiving school',
      bodyEn:
        'Check whether the lapse occurred during preparation/transport (kitchen operator + FSSAI FoSCoS) or at receipt/serving (school/SMC). Document arrival time and seal condition.',
    });
  }

  if (localBodyType === 'tribal_autonomous' || areaContext === 'fifth_sixth_schedule') {
    dataNotices.push({
      id: 'special-governance-overlay',
      status: 'incomplete',
      titleEn: 'Fifth / Sixth Schedule or Tribal Governance overlay',
      bodyEn:
        'Autonomous District Councils, ITDP offices, and PESA Gram Sabhas may have distinct sanction and monitoring procedures not fully indexed here.',
    });
  }

  if (category.id === 'taste_test_hygiene') {
    const legacy = enrichSourceWithFreshness(
      getSourceById('src_parent_testing_circular'),
      referenceDate,
    );
    dataNotices.push({
      id: 'legacy-testing-circular',
      status: 'outdated',
      titleEn: 'Baseline parent-testing circular snapshot is outdated',
      bodyEn:
        legacy?.conflictNote ||
        'Verify whether your state issued an updated tasting-register circular.',
    });
  }

  const recommendedDocs = EVIDENCE_CHECKLIST.filter((doc) =>
    category.recommendedDocs.includes(doc.id),
  );
  const additionalDocs = EVIDENCE_CHECKLIST.filter(
    (doc) => !category.recommendedDocs.includes(doc.id),
  );

  return {
    state,
    schoolOption,
    kitchenOption,
    localBodyOption,
    areaOption,
    category,
    durationOption,
    acuteSafetyRisk: Boolean(acuteSafetyRisk),
    authorityChain,
    dataNotices,
    recommendedDocs,
    additionalDocs,
    processStages: PROCESS_STAGES,
    officialGrievanceUrl: stateGrievanceSource.sourceUrl,
    ruleVersion: state.ruleVersion,
    referenceDate,
    disclaimer:
      'Information and navigation aid only. Civic Help Setu does not deliver meals, submit complaints, issue legal determinations, dispatch emergency responders, or guarantee outcomes.',
  };
}

export function filterSources({
  tier = 'all',
  dataQuality = 'all',
  query = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  return OFFICIAL_SOURCES.map((source) =>
    enrichSourceWithFreshness(source, referenceDate),
  ).filter((source) => {
    if (tier !== 'all' && source.tier !== tier) return false;
    if (dataQuality !== 'all' && source.effectiveDataQuality !== dataQuality) return false;
    if (normalizedQuery) {
      const hay = `${source.title} ${source.authority} ${source.geography} ${source.ruleVersion} ${source.summary}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

export function buildRepresentationDraft({
  draftType = 'continuity_follow_up',
  schoolLabel = '',
  summary = '',
  plan,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeSchool = redactSensitiveText(schoolLabel || '[Public School Code / Ward / Block]');
  const safeSummary = redactSensitiveText(
    summary || '[Describe dates, observed meal status, and facts without student names or Aadhaar]',
  );

  const combinedRedactions = Array.from(
    new Set([...safeSchool.redactions, ...safeSummary.redactions]),
  );

  const recipient =
    plan?.authorityChain?.[1]?.authority ||
    'Block Education Officer / District Nodal Officer';
  const stateName = plan?.state?.nameEn || 'State / UT';
  const categoryLabel = plan?.category?.labelEn || 'Mid-Day Meal continuity/quality';
  const kitchenLabel = plan?.kitchenOption?.labelEn || 'Kitchen model not specified';
  const durationLabel = plan?.durationOption?.labelEn || 'Not specified';

  const subjectMap = {
    continuity_follow_up: `Request to review PM POSHAN meal continuity — ${safeSchool.text}`,
    quality_hygiene: `Request for meal quality / hygiene check — ${safeSchool.text}`,
    fsa_verification: `Clarification on missed meal days & state FSA rule — ${safeSchool.text}`,
    rti_records: `Draft request for public meal inspection & lifting records — ${safeSchool.text}`,
  };

  const subject = subjectMap[draftType] || subjectMap.continuity_follow_up;

  const bodyLines = [
    `Date: ${referenceDate}`,
    `To: ${recipient}`,
    `State / UT: ${stateName}`,
    `Subject: ${subject}`,
    '',
    'Respected Sir / Madam,',
    '',
    `This is a factual, privacy-safe note prepared for ${safeSchool.text} regarding "${categoryLabel}".`,
    `Kitchen model: ${kitchenLabel}.`,
    `Observed interruption duration: ${durationLabel}.`,
    '',
    'Observed facts (personal/student identifiers omitted):',
    safeSummary.text,
    '',
    draftType === 'rti_records'
      ? 'Kindly provide information under the applicable RTI Act regarding: (a) meal serving summary for the stated dates, (b) foodgrain/fuel lifting status, and (c) latest inspection or tasting-register compliance review (excluding any child personal data).'
      : 'Kindly verify the continuity/quality status for the stated dates, share the expected corrective timeline, and issue a dated acknowledgment number.',
    '',
    'Important note: This draft was generated locally using Civic Help Setu (an information aid only) and has NOT been submitted electronically by the tool.',
    '',
    'Sincerely,',
    '[Name / Role — add manually only when submitting on an official government channel]',
  ];

  return {
    subject,
    recipient,
    text: bodyLines.join('\n'),
    redactions: combinedRedactions,
    hadSensitiveData: combinedRedactions.length > 0,
  };
}

export function buildCorrectionReport(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateCorrectionReport(input);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors, draft: null };
  }
  const source = getSourceById(input.sourceId);
  const safeSummary = redactSensitiveText(input.summary);
  const draft = {
    id: `corr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    sourceId: input.sourceId,
    sourceTitle: source?.title || input.sourceId,
    issueType: input.issueType,
    summary: safeSummary.text,
    suggestedUrl: (input.suggestedUrl || '').trim(),
    referenceDate,
    submittedExternally: false,
    createdAt: new Date().toISOString(),
  };
  return {
    valid: true,
    errors: {},
    draft,
    redactions: safeSummary.redactions,
    hadSensitiveData: safeSummary.hadSensitiveData,
  };
}

export function computeMonitorSummary(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const summary = {
    total: list.length,
    totalMissedMealDays: 0,
    acuteSafetyCount: 0,
    continuityBreaksCount: 0,
    qualitySafetyCount: 0,
    fsaCheckCount: 0,
    resolvedCount: 0,
  };
  for (const raw of list) {
    const { entry } = sanitizeMonitorEntry(raw);
    summary.totalMissedMealDays += Number(entry.missedMealDays || 0);
    if (entry.severity === 'acute_safety') summary.acuteSafetyCount += 1;
    if (entry.domain === 'service_continuity') summary.continuityBreaksCount += 1;
    if (entry.domain === 'meal_quality_safety') summary.qualitySafetyCount += 1;
    if (
      entry.status === 'fsa_claim_tracked' ||
      entry.interruptionDuration === 'three_or_more_days' ||
      entry.missedMealDays >= 3
    ) {
      summary.fsaCheckCount += 1;
    }
    if (entry.status === 'resolved_reported') summary.resolvedCount += 1;
  }
  return summary;
}

/**
 * Pure decision, jurisdiction-resolution, source-freshness, draft-generation,
 * and gap-aggregation engine for Anganwadi Infrastructure and Nutrition Service
 * Gap Mapping (#6937).
 */

import {
  AREA_CONTEXT_OPTIONS,
  CATALOG_METADATA,
  DATA_QUALITY_EXPLANATIONS,
  DOCUMENT_CHECKLIST,
  ESCALATION_LADDER,
  GAP_CATEGORIES,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  STATE_PROFILES,
} from './catalog.js';
import {
  DEFAULT_REFERENCE_DATE,
  evaluateFreshness,
  validateCorrectionReport,
} from './schema.js';
import { redactSensitiveText } from './privacy.js';

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function getStateProfile(stateCode) {
  return (
    STATE_PROFILES.find((st) => st.code === stateCode) ||
    STATE_PROFILES.find((st) => st.code === 'GENERIC')
  );
}

export function getLocalBodyProfile(localBodyType) {
  return (
    LOCAL_BODY_OPTIONS.find((lb) => lb.id === localBodyType) ||
    LOCAL_BODY_OPTIONS[0]
  );
}

export function getAreaContextProfile(areaContext) {
  return (
    AREA_CONTEXT_OPTIONS.find((ctx) => ctx.id === areaContext) ||
    AREA_CONTEXT_OPTIONS[0]
  );
}

export function getGapCategory(categoryId) {
  return (
    GAP_CATEGORIES.find((cat) => cat.id === categoryId) || GAP_CATEGORIES[0]
  );
}

export function getCategoriesByDomain(domain) {
  if (!domain) return GAP_CATEGORIES;
  return GAP_CATEGORIES.filter((cat) => cat.domain === domain);
}

/**
 * Enriches an official source record with computed freshness relative to referenceDate.
 * If the source is past the stale threshold, its effectiveDataQuality promotes to 'outdated'
 * (preserving 'unavailable' or 'conflicting' signals explicitly in notices).
 */
export function enrichSourceWithFreshness(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  if (!source) return null;
  const freshness = evaluateFreshness(
    source.lastVerified,
    referenceDate,
    CATALOG_METADATA.staleThresholdDays,
  );

  let effectiveQuality = source.dataQuality;
  if (
    freshness.level === 'stale' &&
    source.dataQuality === 'verified'
  ) {
    effectiveQuality = 'outdated';
  } else if (freshness.level === 'unavailable' && source.dataQuality === 'verified') {
    effectiveQuality = 'unavailable';
  }

  return {
    ...source,
    freshness,
    effectiveQuality,
    qualityMeta: DATA_QUALITY_EXPLANATIONS[effectiveQuality] || DATA_QUALITY_EXPLANATIONS.incomplete,
  };
}

/**
 * Filters the official sources catalog by search query, tier, dataQuality, and freshness.
 */
export function filterSources(
  filters = {},
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : '';
  const tier = filters.tier || 'all';
  const quality = filters.quality || 'all';
  const enriched = OFFICIAL_SOURCES.map((src) =>
    enrichSourceWithFreshness(src, referenceDate),
  );

  return enriched.filter((src) => {
    if (tier !== 'all' && src.tier !== tier) return false;
    if (quality !== 'all' && src.effectiveQuality !== quality) return false;
    if (query) {
      const haystack = `${src.title} ${src.authority} ${src.geography} ${src.covers} ${src.ruleVersion}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function resolveLocalBodyAuthority(localBody, category) {
  if (category.id === 'drinking_water') return localBody.waterAuthority;
  if (category.id === 'sanitation_toilet') return localBody.sanitationAuthority;
  if (
    category.id === 'building_structural' ||
    category.id === 'accessibility_safety' ||
    category.id === 'kitchen_power_cooling'
  ) {
    return localBody.buildingAuthority;
  }
  return localBody.communityForum;
}

/**
 * Builds the complete jurisdiction-aware gap mapping plan across
 * central, state, district, and local-body tiers.
 */
export function buildGapMappingPlan({
  stateCode = 'MH',
  localBodyType = 'gram_panchayat',
  areaContext = 'general_rural',
  gapDomain = 'infrastructure',
  categoryId = 'drinking_water',
  acuteSafetyRisk = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const state = getStateProfile(stateCode);
  const localBody = getLocalBodyProfile(localBodyType);
  const context = getAreaContextProfile(areaContext);
  const category =
    GAP_CATEGORIES.find(
      (cat) => cat.id === categoryId && (!gapDomain || cat.domain === gapDomain),
    ) ||
    getCategoriesByDomain(gapDomain)[0] ||
    getGapCategory(categoryId);

  const centralSource = enrichSourceWithFreshness(
    getSourceById('mowcd-saksham'),
    referenceDate,
  );
  const nfsaSource = enrichSourceWithFreshness(
    getSourceById('nfsa-indiacode'),
    referenceDate,
  );
  const stateSource = enrichSourceWithFreshness(
    getSourceById(state.sourceId),
    referenceDate,
  );
  const convergenceSource = enrichSourceWithFreshness(
    localBody.id === 'urban_local_body'
      ? getSourceById('sbm-urban')
      : getSourceById('jjm-portal'),
    referenceDate,
  );
  const trackerSource = enrichSourceWithFreshness(
    getSourceById('poshan-tracker'),
    referenceDate,
  );

  const primaryLocalAuthority = resolveLocalBodyAuthority(localBody, category);

  const authorityChain = [
    {
      tier: 'local_body',
      labelEn: 'Local Body / Community',
      labelHi: 'स्थानीय निकाय / समुदाय',
      authority: primaryLocalAuthority,
      role: `First point for local verification, community agenda, and ${localBody.communityForum}.`,
      sourceUrl: convergenceSource?.sourceUrl || centralSource.sourceUrl,
      lastVerified: convergenceSource?.lastVerified || centralSource.lastVerified,
      geography: `${state.nameEn} — ${localBody.labelEn}`,
      ruleVersion: localBody.ruleVersionNote,
      dataQuality: convergenceSource?.effectiveQuality || 'incomplete',
      freshness: convergenceSource?.freshness || evaluateFreshness(null, referenceDate),
    },
    {
      tier: 'district',
      labelEn: 'District & Block Convergence',
      labelHi: 'जिला एवं ब्लॉक कन्वर्जेंस',
      authority: `${state.districtLead} (with CDPO & ${category.convergenceDepts.join(' / ')})`,
      role:
        category.id === 'thr_hcm_interruption'
          ? 'Statutory NFSA Section 15 DGRO escalation & supply verification alongside CDPO/DPO.'
          : 'Technical sanction, department convergence, equipment replacement, and written grievance diarying.',
      sourceUrl:
        category.id === 'thr_hcm_interruption'
          ? nfsaSource.sourceUrl
          : convergenceSource.sourceUrl,
      lastVerified:
        category.id === 'thr_hcm_interruption'
          ? nfsaSource.lastVerified
          : convergenceSource.lastVerified,
      geography: `${state.nameEn} (District/Block)`,
      ruleVersion:
        category.id === 'thr_hcm_interruption'
          ? nfsaSource.ruleVersion
          : CATALOG_METADATA.ruleVersion,
      dataQuality:
        category.id === 'thr_hcm_interruption'
          ? nfsaSource.effectiveQuality
          : category.dataQualityHint,
      freshness:
        category.id === 'thr_hcm_interruption'
          ? nfsaSource.freshness
          : convergenceSource.freshness,
    },
    {
      tier: 'state',
      labelEn: 'State / UT Directorate',
      labelHi: 'राज्य / केंद्र शासित प्रदेश निदेशालय',
      authority: state.stateDept,
      role: state.convergenceNote,
      sourceUrl: stateSource.sourceUrl,
      lastVerified: stateSource.lastVerified,
      geography: state.nameEn,
      ruleVersion: stateSource.ruleVersion,
      dataQuality: stateSource.effectiveQuality,
      freshness: stateSource.freshness,
    },
    {
      tier: 'central',
      labelEn: 'Central / National Framework',
      labelHi: 'केंद्रीय / राष्ट्रीय ढाँचा',
      authority: centralSource.authority,
      role: 'Policy norms under Saksham Anganwadi & Poshan 2.0, NFSA 2013 oversight, and CPGRAMS route (pgportal.gov.in).',
      sourceUrl: centralSource.sourceUrl,
      lastVerified: centralSource.lastVerified,
      geography: centralSource.geography,
      ruleVersion: centralSource.ruleVersion,
      dataQuality: centralSource.effectiveQuality,
      freshness: centralSource.freshness,
    },
  ];

  // Collect transparent data-quality notices (never hide conflicts, staleness, or missing data)
  const dataNotices = [];
  if (stateSource.effectiveQuality !== 'verified') {
    dataNotices.push({
      id: `state-${stateSource.effectiveQuality}`,
      status: stateSource.effectiveQuality,
      title: `${state.nameEn} state source: ${stateSource.qualityMeta.badgeEn}`,
      detail: stateSource.conflictNote || state.variationSummary,
      sourceUrl: stateSource.sourceUrl,
      lastVerified: stateSource.lastVerified,
    });
  }
  if (state.code === 'GENERIC') {
    dataNotices.push({
      id: 'state-generic-fallback',
      status: 'incomplete',
      title: 'State-specific rules not yet indexed',
      detail: state.variationSummary,
      sourceUrl: stateSource.sourceUrl,
      lastVerified: stateSource.lastVerified,
    });
  }
  if (category.dataQualityHint !== 'verified') {
    dataNotices.push({
      id: `category-${category.id}`,
      status: category.dataQualityHint,
      title: `Category notice: ${DATA_QUALITY_EXPLANATIONS[category.dataQualityHint].badgeEn}`,
      detail: category.dataQualityNote,
      sourceUrl: category.id === 'tracker_ground_mismatch' ? trackerSource.sourceUrl : centralSource.sourceUrl,
      lastVerified: category.id === 'tracker_ground_mismatch' ? trackerSource.lastVerified : centralSource.lastVerified,
    });
  }
  if (localBody.id === 'tribal_autonomous' || context.id === 'fifth_sixth_schedule') {
    dataNotices.push({
      id: 'special-governance-overlay',
      status: 'incomplete',
      title: 'Special Scheduled / Autonomous Area overlay applies',
      detail: `${context.overlayNote} Confirm local PESA Gram Sabha or Autonomous District Council (ADC) resolution rules before submitting repairs.`,
      sourceUrl: stateSource.sourceUrl,
      lastVerified: stateSource.lastVerified,
    });
  }
  if (localBody.id === 'urban_local_body' && convergenceSource.effectiveQuality !== 'verified') {
    dataNotices.push({
      id: 'urban-convergence-notice',
      status: convergenceSource.effectiveQuality,
      title: `Urban convergence source: ${convergenceSource.qualityMeta.badgeEn}`,
      detail: convergenceSource.conflictNote || convergenceSource.covers,
      sourceUrl: convergenceSource.sourceUrl,
      lastVerified: convergenceSource.lastVerified,
    });
  }

  // Always explicitly disclose absence of live centre feeds
  dataNotices.push({
    id: 'no-live-feed',
    status: 'unavailable',
    title: 'Live AWC stock, open-status & budget feed unavailable',
    detail:
      'Static informational rules only. Civic Help Setu cannot confirm whether this specific centre is currently open, stocked, or funded.',
    sourceUrl: trackerSource.sourceUrl,
    lastVerified: trackerSource.lastVerified,
  });

  const applicableDocs = DOCUMENT_CHECKLIST.filter((doc) =>
    doc.domains.includes(category.domain),
  );

  return {
    metadata: {
      ruleVersion: CATALOG_METADATA.ruleVersion,
      schemaVersion: CATALOG_METADATA.schemaVersion,
      referenceDate,
      geography: `${state.nameEn} · ${localBody.labelEn}`,
      sourceUrl: stateSource.sourceUrl,
      lastVerified: stateSource.lastVerified,
      feeNotice: '₹0 — Free of charge. Official government services and grievance filing do not charge a fee.',
    },
    state,
    localBody,
    context,
    category,
    authorityChain,
    dataNotices,
    applicableDocs,
    processStages: PROCESS_STAGES,
    escalationLadder: ESCALATION_LADDER,
    emergencyHandoffRequired: Boolean(acuteSafetyRisk),
    hasDataCaveats: dataNotices.some((n) =>
      ['outdated', 'conflicting', 'incomplete'].includes(n.status),
    ),
  };
}

/**
 * Computes summary counts for the local gap register.
 */
export function computeGapSummary(entries, referenceDate = DEFAULT_REFERENCE_DATE) {
  const list = Array.isArray(entries) ? entries : [];
  const byDomain = { infrastructure: 0, nutrition_service: 0, staffing_governance: 0 };
  const bySeverity = { low: 0, medium: 0, high: 0, acute_safety: 0 };
  const byStatus = {};
  const byQuality = {
    verified: 0,
    outdated: 0,
    conflicting: 0,
    incomplete: 0,
    unavailable: 0,
  };
  let staleObservationCount = 0;

  for (const item of list) {
    if (byDomain[item.domain] !== undefined) byDomain[item.domain] += 1;
    if (bySeverity[item.severity] !== undefined) bySeverity[item.severity] += 1;
    byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    if (byQuality[item.dataQuality] !== undefined) byQuality[item.dataQuality] += 1;
    if (item.observationDate) {
      const f = evaluateFreshness(item.observationDate, referenceDate, 180);
      if (f.isStale) staleObservationCount += 1;
    }
  }

  return {
    total: list.length,
    byDomain,
    bySeverity,
    byStatus,
    byQuality,
    staleObservationCount,
    openCount: list.filter((e) => e.status !== 'resolved_reported').length,
  };
}

/**
 * Generates a copyable, PII-redacted civic brief draft (never sent anywhere).
 */
export function buildGrievanceDraft({
  draftType = 'cdpo_report',
  plan,
  centreLabel = '[Public AWC Code / Ward / GP]',
  observationSummary = '[Describe observed gap and dates — no child names, Aadhaar, or home addresses]',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const safeCentre = redactSensitiveText(centreLabel).text || '[Public AWC Code]';
  const safeObs = redactSensitiveText(observationSummary).text || '[Observation summary]';
  const redactionList = Array.from(
    new Set([
      ...redactSensitiveText(centreLabel).redactions,
      ...redactSensitiveText(observationSummary).redactions,
    ]),
  );

  const safePlan = plan || buildGapMappingPlan({ referenceDate });
  const headingMap = {
    community_resolution: `Draft ${safePlan.localBody.communityForum} Agenda Note / Resolution`,
    cdpo_report: 'Draft Written Gap Report to CDPO / Block Office',
    rti_query: 'Draft RTI Request (Sanctioned Upgrade & Convergence Status)',
    cpgrams_summary: 'Draft Summary for Official CPGRAMS / State Portal',
  };

  const recipientMap = {
    community_resolution: `${safePlan.localBody.communityForum} (${safePlan.state.nameEn})`,
    cdpo_report: `Child Development Project Officer (CDPO) — copy to ${safePlan.localBody.waterAuthority}`,
    rti_query: `Public Information Officer (PIO), ${safePlan.state.stateDept} / District Office`,
    cpgrams_summary: 'Ministry of Women & Child Development via https://pgportal.gov.in/',
  };

  const lines = [
    `${headingMap[draftType] || headingMap.cdpo_report}`,
    `Prepared locally on: ${referenceDate} (Rule snapshot: ${safePlan.metadata.ruleVersion})`,
    `To: ${recipientMap[draftType] || recipientMap.cdpo_report}`,
    `Geography: ${safePlan.state.nameEn} | ${safePlan.localBody.labelEn} | ${safePlan.context.labelEn}`,
    `Public Centre Identifier: ${safeCentre}`,
    `Gap Domain / Category: ${safePlan.category.labelEn}`,
    '',
    'Observed Gap (privacy-safe, centre-level only):',
    safeObs,
    '',
    'Requested Information / Action:',
    draftType === 'rti_query'
      ? '1. Please provide copy of sanctioned work/convergence status and agency responsible for this AWC code.\n2. Please provide approved budget head, work order date, and expected completion timeline.\n3. Please share the latest inspection/compliance record for this centre (with any personal data redacted).'
      : '1. Please verify the gap on record and confirm which department/owner is responsible for remediation.\n2. Please provide a dated acknowledgement/diary number and indicative action schedule under applicable state rules.\n3. Please place any unresolved infrastructure requirement before the District Convergence Plan / ALMC review.',
    '',
    `Reference source: ${safePlan.metadata.sourceUrl} (Last verified: ${safePlan.metadata.lastVerified})`,
    'Note: Draft generated locally by Civic Help Setu (information aid only). Review and submit directly through official channels.',
  ];

  return {
    text: lines.join('\n'),
    redactions: redactionList,
    hadSensitiveData: redactionList.length > 0,
  };
}

/**
 * Validates and builds a sanitized source-correction report draft (local only).
 */
export function buildCorrectionReport(
  payload,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const validation = validateCorrectionReport(payload);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors, draft: null };
  }
  const source = getSourceById(payload.sourceId);
  const summaryClean = redactSensitiveText(payload.summary);
  const suggestedUrl = typeof payload.suggestedUrl === 'string' ? payload.suggestedUrl.trim() : '';

  const draft = {
    id: `corr-${Date.now()}`,
    sourceId: payload.sourceId,
    sourceTitle: source ? source.title : payload.sourceId,
    issueType: payload.issueType,
    summary: summaryClean.text,
    suggestedUrl,
    referenceDate,
    redactions: summaryClean.redactions,
    hadSensitiveData: summaryClean.hadSensitiveData,
    submittedExternally: false,
    createdAt: new Date().toISOString(),
  };

  const markdown = [
    '### Civic Help Setu — Source Correction Draft (#6937)',
    `- Source ID: ${draft.sourceId} (${draft.sourceTitle})`,
    `- Issue Type: ${draft.issueType}`,
    `- Reference Date: ${draft.referenceDate}`,
    draft.suggestedUrl ? `- Suggested Official URL: ${draft.suggestedUrl}` : '- Suggested Official URL: (none provided)',
    `- Summary: ${draft.summary}`,
    '',
    '_Local draft only — not transmitted by this page. Paste into the repository issue tracker after review._',
  ].join('\n');

  return { valid: true, errors: {}, draft, markdown };
}

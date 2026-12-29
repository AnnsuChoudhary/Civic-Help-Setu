/**
 * @file engine.js
 * @description Pure deterministic logic for source freshness checks,
 * jurisdiction-aware electricity connection guidance (strictly separating legal
 * requirements from utility practices and never promising eligibility),
 * verified-only document filtering, timeline comparisons, jurisdiction
 * comparisons, privacy-safe prep-note drafting, and formula-safe CSV/JSON exports
 * (#7284).
 */

import {
  AREA_TYPE_META,
  CONNECTION_SCENARIO_META,
  GRIEVANCE_STAGES,
  GUIDE_META,
  OCCUPANCY_DOCUMENTS,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
  TENANCY_SITUATION_META,
} from './catalog.js';
import { escapeCsvCell, redactResidentNote, safeShareableHttpsUrl } from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  STALE_THRESHOLD_DAYS,
  validateCorrectionDraft,
  validateNavigatorInput,
} from './schema.js';

const MS_PER_DAY = 86_400_000;

function parseIsoUtc(dateStr) {
  if (!isValidIsoDate(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Evaluates source freshness and data integrity status relative to `referenceDate`.
 * Transparently surfaces missing, invalid, future-dated, stale, expired,
 * superseded, conflicting, or unavailable sources instead of masking gaps.
 */
export function evaluateSourceFreshness(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
  staleThresholdDays = STALE_THRESHOLD_DAYS
) {
  if (!source || typeof source !== 'object') {
    return {
      sourceId: null,
      effectiveStatus: 'missing',
      daysSinceVerification: null,
      isStale: false,
      needsAttention: true,
      hasSafeUrl: false,
      safeUrl: '',
      statusNote: 'Source record is missing or malformed.',
    };
  }

  const rawUrl = typeof source.sourceUrl === 'string' ? source.sourceUrl.trim() : '';
  const safeUrl = rawUrl ? safeShareableHttpsUrl(rawUrl) : '';
  const hasInvalidNonHttps = Boolean(rawUrl) && !safeUrl;
  const baseStatus = source.dataStatus || 'unverified';
  const refMs = parseIsoUtc(referenceDate) ?? parseIsoUtc(DEFAULT_REFERENCE_DATE);
  const verMs = parseIsoUtc(source.lastVerifiedDate);

  let daysSinceVerification = null;
  let isStale = false;
  let futureAnomaly = false;

  if (verMs !== null && refMs !== null) {
    daysSinceVerification = Math.floor((refMs - verMs) / MS_PER_DAY);
    if (daysSinceVerification < 0) {
      futureAnomaly = true;
    } else if (daysSinceVerification > staleThresholdDays) {
      isStale = true;
    }
  }

  let effectiveStatus = baseStatus;
  let statusNote;

  if (baseStatus === 'unavailable') {
    statusNote = 'Source or live fee table is currently unavailable — do not guess values.';
  } else if (baseStatus === 'missing') {
    statusNote = 'Official clause-level source is missing from this catalog — verify directly with your SERC/DISCOM.';
  } else if (baseStatus === 'conflicting') {
    statusNote = 'Conflicting rule or field-desk claim flagged — request written official citation.';
  } else if (baseStatus === 'superseded' || baseStatus === 'expired') {
    statusNote = 'Superseded or expired reference — do NOT rely on this edition.';
  } else if (hasInvalidNonHttps) {
    effectiveStatus = 'unavailable';
    statusNote = 'Provided URL was blocked because it did not use a valid HTTPS origin.';
  } else if (futureAnomaly) {
    effectiveStatus = 'conflicting';
    statusNote = `Verification date (${source.lastVerifiedDate}) is after reference date (${referenceDate}) — check date accuracy.`;
  } else if (source.lastVerifiedDate && verMs === null) {
    effectiveStatus = 'conflicting';
    statusNote = 'Recorded last-verified date is not a valid calendar date — verify source directly.';
  } else if (!source.lastVerifiedDate) {
    if (baseStatus === 'verified' || baseStatus === 'partially_verified') {
      effectiveStatus = 'missing';
    }
    statusNote = 'No last-verified date recorded — treat as unverified until checked on official portal.';
  } else if (isStale) {
    effectiveStatus = 'stale';
    statusNote = `Last verified ${daysSinceVerification} days ago (> ${staleThresholdDays} days) — re-verify directly on the official portal.`;
  } else if (baseStatus === 'partially_verified') {
    statusNote = `Partially verified on ${source.lastVerifiedDate} — confirm missing clauses, fees, or forms locally.`;
  } else if (baseStatus === 'unverified') {
    statusNote = 'Not yet independently verified — verify on the official regulator or DISCOM portal.';
  } else {
    statusNote = `Last verified ${daysSinceVerification} days ago (${source.lastVerifiedDate}) — confirm current rules before submission.`;
  }

  return {
    sourceId: source.id || null,
    effectiveStatus,
    daysSinceVerification,
    isStale,
    hasInvalidNonHttps,
    hasSafeUrl: Boolean(safeUrl),
    safeUrl,
    needsAttention: effectiveStatus !== 'verified',
    statusNote,
  };
}

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function getStateProfile(stateId) {
  return (
    STATE_PROFILES.find((profile) => profile.id === stateId) ||
    STATE_PROFILES.find((profile) => profile.id === 'other_state_fallback')
  );
}

/**
 * Resolves the applicable new-connection timeline comparison while strictly
 * distinguishing the statutory 1-month cap, 2020 baseline, 2024 Amendment Rules,
 * and Section 43 mains-extension / un-electrified hamlet provisos.
 */
export function resolveTimelineGuidance({ areaType, hasExistingLine, tenancySituation }) {
  const area = AREA_TYPE_META[areaType] || AREA_TYPE_META.municipal;
  const needsExtension = hasExistingLine === false || tenancySituation === 'rural_unelectrified';

  if (needsExtension) {
    return {
      mode: 'extension_or_unelectrified_proviso',
      headline: 'Fixed 3/7/15/30-day timeline may NOT apply yet (mains extension / un-electrified proviso)',
      detail:
        'Under the first and second provisos to Section 43(1) of the Electricity Act, 2003, when supply requires extending distribution lines, commissioning a sub-station, or electrifying an un-electrified village/hamlet, the Appropriate Commission (SERC) sets the applicable timeline.',
      amendment2024Days: null,
      baseline2020Days: null,
      statutoryCapText: 'Period specified by SERC (post-extension / electrification)',
      conflictAlert:
        'Do not assume an immediate 3-day or 7-day release if no line exists near your premises; ask the DISCOM for a written technical feasibility & extension schedule.',
      sourceIds: ['src-ea2003-s43', 'src-mop-roc-2024'],
    };
  }

  return {
    mode: 'standard_existing_line',
    headline: `Up to ${area.amendment2024Days} days (2024 Amendment Rules — ${area.label})`,
    detail: `Ministry of Power 2024 Amendment Rules reduced limits from ${area.baseline2020Days} days (2020 baseline) to ${area.amendment2024Days} days for ${area.label.toLowerCase()} where an existing distribution line suffices. Underlying Act Sec. 43(1) statutory cap is 1 month.`,
    amendment2024Days: area.amendment2024Days,
    baseline2020Days: area.baseline2020Days,
    statutoryCapText: area.statutoryCapText,
    conflictAlert:
      'Conflict watch: some DISCOM desks or older web pages still quote 2020 timelines (7/15/30 days) or a flat 30-day wait. Verify whether your State SERC has aligned its Supply Code.',
    sourceIds: ['src-mop-roc-2024', 'src-mop-roc-2020', 'src-ea2003-s43'],
  };
}

/**
 * Separates verified occupancy document alternatives (for this exact State +
 * situation) from unverified items that must be checked directly with the DISCOM
 * and items that are insufficient alone.
 */
export function filterOccupancyDocuments({ stateId, tenancySituation }) {
  const verifiedDocuments = [];
  const checkWithUtility = [];
  const notSufficientAlone = [];

  for (const doc of OCCUPANCY_DOCUMENTS) {
    const matchesSituation = doc.situations.includes(tenancySituation);
    if (!matchesSituation) continue;

    if (doc.verificationStatus === 'not_sufficient_alone') {
      notSufficientAlone.push(doc);
      continue;
    }

    const appliesToState =
      doc.acceptedStates.includes(stateId) || doc.acceptedStates.includes('all_india');
    if (!appliesToState) continue;

    if (
      doc.verificationStatus === 'verified_statute_or_code' ||
      doc.verificationStatus === 'verified_utility_practice'
    ) {
      verifiedDocuments.push(doc);
    } else {
      checkWithUtility.push(doc);
    }
  }

  return { verifiedDocuments, checkWithUtility, notSufficientAlone };
}

/**
 * Main deterministic navigator resolver.
 * IMPORTANT: Never promises eligibility (`eligibilityPromise` is always `false`).
 */
export function resolveConnectionGuidance(input = {}) {
  const refDate = isValidIsoDate(input.referenceDate)
    ? input.referenceDate
    : DEFAULT_REFERENCE_DATE;

  const normalized = {
    stateId: input.stateId || 'delhi',
    tenancySituation: input.tenancySituation || 'tenant_no_noc',
    areaType: input.areaType || 'metro',
    connectionScenario: input.connectionScenario || 'new_domestic',
    hasExistingLine: input.hasExistingLine !== false,
    landlordWithholdingPower: Boolean(input.landlordWithholdingPower),
    hasPreviousArrears: Boolean(input.hasPreviousArrears),
    hasLiveHazard: Boolean(input.hasLiveHazard),
    referenceDate: refDate,
  };

  const validation = validateNavigatorInput(normalized);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
      eligibilityPromise: false,
    };
  }

  const stateProfile = getStateProfile(normalized.stateId);
  const situationMeta =
    TENANCY_SITUATION_META[normalized.tenancySituation] ||
    TENANCY_SITUATION_META.tenant_no_noc;
  const scenarioMeta =
    CONNECTION_SCENARIO_META[normalized.connectionScenario] ||
    CONNECTION_SCENARIO_META.new_domestic;

  const timeline = resolveTimelineGuidance({
    areaType: normalized.areaType,
    hasExistingLine: normalized.hasExistingLine,
    tenancySituation: normalized.tenancySituation,
  });

  const docs = filterOccupancyDocuments({
    stateId: stateProfile.id,
    tenancySituation: normalized.tenancySituation,
  });

  // Strictly separate Legal Requirements from Utility-Specific Practices
  const legalRequirements = [
    {
      id: 'leg-s43',
      title: 'Statutory duty to consider owner OR occupier request (Act Sec. 43(1))',
      detail:
        'Electricity Act, 2003 places a duty on the distribution licensee to supply an owner or occupier within 1 month (subject to mains-extension / un-electrified village provisos and payment of lawful charges).',
      sourceId: 'src-ea2003-s43',
    },
    {
      id: 'leg-safety',
      title: 'Mandatory electrical safety & competent wiring (CEA Regulations, 2023)',
      detail:
        'Wiring work must be done by qualified/licensed personnel, with shock-protection (RCD) and pre-connection testing. Unauthorized hooking/tapping is illegal under Section 135.',
      sourceId: 'src-cea-safety-2023',
    },
    {
      id: 'leg-grievance',
      title: 'Right to statutory escalation: CGRF & Ombudsman (Act Sec. 42(5)–(7))',
      detail:
        'If refused orally or delayed without lawful reason, request written refusal and escalate to the DISCOM’s CGRF, then the State Electricity Ombudsman.',
      sourceId: 'src-ea2003-s42',
    },
  ];

  if (situationMeta.needsLandlordBypass) {
    legalRequirements.push({
      id: 'leg-sc-noc',
      title: 'Landlord NOC refusal alone is not a bar — but NEVER forge documents',
      detail:
        'In Dilip v. Satish (2022), the Supreme Court reaffirmed electricity is a basic amenity for lawful occupants even without landlord NOC, while warning that forged/fabricated papers carry criminal liability.',
      sourceId: 'src-sc-dilip-satish-2022',
    });
  }

  if (normalized.landlordWithholdingPower || normalized.connectionScenario === 'reconnection_after_cutoff') {
    legalRequirements.push({
      id: 'leg-mta-conditional',
      title: 'Essential supply cutoff protection (Conditional on State law)',
      detail:
        'Model Tenancy Act, 2021 Section 20 bars landlords from withholding electricity — BUT only applies if your State/UT enacted equivalent tenancy law. Verify your local Rent Act before citing.',
      sourceId: 'src-mta-2021-s20',
    });
  }

  if (stateProfile.id === 'delhi') {
    legalRequirements.push({
      id: 'leg-delhi-title',
      title: 'Bill confers NO property ownership rights (DERC Reg. 10(1)(vii))',
      detail: stateProfile.titleDisclaimerClause,
      sourceId: 'src-derc-2017',
    });
    if (situationMeta.isInformalSettlement || normalized.tenancySituation === 'informal_tenancy_no_agreement') {
      legalRequirements.push({
        id: 'leg-delhi-jj',
        title: 'JJ cluster alternative occupancy proof (DERC Reg. 10(3)(ix))',
        detail: stateProfile.informalSettlementNote,
        sourceId: 'src-derc-2017',
      });
    }
  }

  if (stateProfile.id === 'tamil_nadu' && situationMeta.needsLandlordBypass) {
    legalRequirements.push({
      id: 'leg-tn-r27',
      title: 'Form-6 Indemnity Bond + 2× Security Deposit (TNERC Reg. 27)',
      detail: stateProfile.nocAbsentRoute,
      sourceId: 'src-tnerc-r27',
    });
  }

  if (stateProfile.id === 'uttar_pradesh' && situationMeta.needsLandlordBypass) {
    legalRequirements.push({
      id: 'leg-up-c44',
      title: 'Clause 4.4 / Annexure 4.2 Indemnity Bond (UPERC Supply Code 2005)',
      detail: stateProfile.nocAbsentRoute,
      sourceId: 'src-uperc-2005',
    });
  }

  if (stateProfile.id === 'gujarat' && situationMeta.needsLandlordBypass) {
    legalRequirements.push({
      id: 'leg-gj-gerc',
      title: 'Indemnity Bond permitted where NOC unavailable (GERC Supply Code)',
      detail: stateProfile.nocAbsentRoute,
      sourceId: 'src-gerc-code',
    });
  }

  if (stateProfile.id === 'odisha') {
    legalRequirements.push({
      id: 'leg-od-r14',
      title: 'OERC Reg. 14 Indemnity Bond & 2-month arrears caveat',
      detail: stateProfile.nocAbsentRoute,
      sourceId: 'src-oerc-2019',
    });
  }

  const utilityPractices = [
    {
      id: 'prac-state-noc',
      title: `${stateProfile.name} utility application practice`,
      detail: stateProfile.nocAbsentRoute,
      sourceId: stateProfile.sourceIds[0] || 'src-edge-missing-state-profile',
    },
    {
      id: 'prac-fees',
      title: 'Published charges, deposits & stamp-paper values',
      detail: stateProfile.feeAndDepositNote,
      sourceId:
        stateProfile.id === 'tamil_nadu' && situationMeta.needsLandlordBypass
          ? 'src-tnerc-r27'
          : 'src-edge-unavailable-fee-pdf',
    },
  ];

  if (stateProfile.requiresWayleaveCheck) {
    utilityPractices.push({
      id: 'prac-wb-wayleave',
      title: 'Physical cable routing / Wayleave check (WBSEDCL Annexure-B1)',
      detail:
        'Even with occupier proof, if wires, poles, or meters must cross a landlord’s common passage or neighbour’s land, the utility may ask for Wayleave Permission (separate from ownership title).',
      sourceId: 'src-wbsedcl-wb',
    });
  }

  if (normalized.connectionScenario === 'independent_floor_portion') {
    utilityPractices.push({
      id: 'prac-floor-subdiv',
      title: 'Separate meter / sub-divided floor inspection practice',
      detail:
        'Utilities commonly verify separate access/kitchen or safe independent wiring/meter mounting space during site inspection. Exact criteria vary by DISCOM.',
      sourceId: stateProfile.sourceIds[0] || 'src-edge-conflicting-desk',
    });
  }

  if (normalized.tenancySituation === 'shared_submeter_dispute') {
    utilityPractices.push({
      id: 'prac-submeter',
      title: 'Shared sub-meter disputes',
      detail:
        'Keep written bills/receipts you paid on a sub-meter and check whether your premises qualifies for a direct metered connection under your State Supply Code. DISCOMs do not usually audit private landlord sub-meters.',
      sourceId: stateProfile.sourceIds[0] || 'src-ea2003-s43',
    });
  }

  // Transparent caveats, conflicts, and unverified gaps
  const caveatsAndGaps = [
    ...stateProfile.unverifiedGaps.map((gap) => ({
      kind: 'unverified_gap',
      text: gap,
    })),
  ];

  if (normalized.hasPreviousArrears || normalized.tenancySituation === 'previous_arrears_dispute') {
    caveatsAndGaps.push({
      kind: 'arrears_caveat',
      text:
        stateProfile.id === 'rajasthan'
          ? 'Previous arrears dispute: under RERC amendments, DISCOM must issue prior written notice, allow reply/hearing, and pass a speaking order before recovering permanently disconnected arrears from another connection of the same owner/occupier. Ask for written breakdown — do not pay unreceipted cash.'
          : 'Previous arrears dispute: exact liability for a previous tenant/owner’s unpaid dues depends on your State Supply Code and Supreme Court/High Court precedents. Ask the DISCOM in writing for the specific clause and itemized arrears sheet before paying or escalating to CGRF.',
    });
  }

  if (normalized.tenancySituation === 'informal_settlement_cluster' && !stateProfile.supportsJjClusterAltProof) {
    caveatsAndGaps.push({
      kind: 'missing_local_rule',
      text: `No verified informal-settlement / JJ-cluster relaxed address-proof clause is stored for ${stateProfile.name} in this catalog. Do NOT assume Delhi’s DERC Reg. 10(3)(ix) rule applies here — verify directly with ${stateProfile.regulator}.`,
    });
  }

  if (normalized.landlordWithholdingPower) {
    caveatsAndGaps.push({
      kind: 'jurisdiction_check',
      text: 'Landlord power cutoff: Section 20 of the Model Tenancy Act, 2021 only applies where adopted by your State/UT. Check your State Rent Control / Tenancy Act or seek free legal aid (DLSA) guidance before assuming Rent Authority jurisdiction.',
    });
  }

  if (stateProfile.verificationStatus === 'missing') {
    caveatsAndGaps.push({
      kind: 'missing_profile',
      text: 'State-specific Supply Code clauses are not yet verified in this tool — only All-India statutory laws and 2024 Amendment Rules are shown as verified references.',
    });
  }

  // Gather and assess every linked official source
  const linkedSourceIdSet = new Set([
    ...stateProfile.sourceIds,
    ...legalRequirements.map((r) => r.sourceId),
    ...utilityPractices.map((p) => p.sourceId),
    ...timeline.sourceIds,
  ]);
  if (normalized.hasLiveHazard) linkedSourceIdSet.add('src-helpline-1912');

  const linkedSources = Array.from(linkedSourceIdSet)
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((source) => ({
      ...source,
      freshness: evaluateSourceFreshness(source, refDate),
    }));

  const staleOrGapSources = linkedSources.filter((s) => s.freshness.needsAttention);
  if (staleOrGapSources.length > 0) {
    caveatsAndGaps.push({
      kind: 'source_freshness',
      text: `${staleOrGapSources.length} linked source(s) are stale, partially verified, missing, conflicting, or unavailable — review Tab 7 (Sources & Gaps) before acting.`,
    });
  }

  // Determine overall outcome status (NEVER promises eligibility)
  let outcomeStatus = 'information_only_subject_to_verification';
  if (normalized.hasLiveHazard) {
    outcomeStatus = 'emergency_safety_first';
  } else if (timeline.mode === 'extension_or_unelectrified_proviso') {
    outcomeStatus = 'needs_mains_extension_timeline';
  } else if (stateProfile.verificationStatus !== 'verified') {
    outcomeStatus = 'jurisdiction_verification_required';
  }

  return {
    ok: true,
    outcomeStatus,
    eligibilityPromise: false,
    referenceDate: refDate,
    ruleVersion: GUIDE_META.ruleVersion,
    stateProfile,
    situationMeta,
    scenarioMeta,
    timeline,
    legalRequirements,
    utilityPractices,
    verifiedDocuments: docs.verifiedDocuments,
    checkWithUtilityDocuments: docs.checkWithUtility,
    notSufficientAloneDocuments: docs.notSufficientAlone,
    caveatsAndGaps,
    grievanceLadder: GRIEVANCE_STAGES,
    priorityEmergency: normalized.hasLiveHazard,
    linkedSources,
    staleOrGapCount: staleOrGapSources.length,
    feeTransparency: stateProfile.specialDepositMultiplier
      ? `Statutory rule noted: ${stateProfile.specialDepositMultiplier}. All other fees, deposits, and stamp duties are unverified.`
      : 'No rupee fees or stamp-paper amounts are asserted — obtain a written official DISCOM estimate before paying.',
  };
}

/**
 * Side-by-side comparison across up to 3 jurisdictions for a chosen tenancy situation.
 */
export function compareJurisdictions(
  stateIds = ['delhi', 'tamil_nadu', 'west_bengal'],
  tenancySituation = 'tenant_no_noc',
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const uniqueIds = Array.from(new Set((Array.isArray(stateIds) ? stateIds : []).slice(0, 3)));
  return uniqueIds.map((id) => {
    const profile = getStateProfile(id);
    const docs = filterOccupancyDocuments({ stateId: profile.id, tenancySituation });
    const assessedSources = profile.sourceIds
      .map(getSourceById)
      .filter(Boolean)
      .map((s) => evaluateSourceFreshness(s, referenceDate));

    return {
      stateId: profile.id,
      name: profile.name,
      regulator: profile.regulator,
      verificationStatus: profile.verificationStatus,
      nocAbsentRoute: profile.nocAbsentRoute,
      informalSettlementNote: profile.informalSettlementNote,
      feeAndDepositNote: profile.feeAndDepositNote,
      specialDepositMultiplier: profile.specialDepositMultiplier || null,
      supportsIndemnityBypass: Boolean(profile.supportsIndemnityBypass),
      supportsJjClusterAltProof: Boolean(profile.supportsJjClusterAltProof),
      requiresWayleaveCheck: Boolean(profile.requiresWayleaveCheck),
      verifiedDocCount: docs.verifiedDocuments.length,
      verifiedDocNames: docs.verifiedDocuments.map((d) => d.name),
      unverifiedGapCount: profile.unverifiedGaps.length,
      hasStaleSource: assessedSources.some((a) => a.effectiveStatus === 'stale'),
    };
  });
}

/**
 * Builds a plain-text, redacted preparation note for a citizen visiting an
 * official DISCOM office or portal. Explicitly states it is NOT an application.
 */
export function buildPrivacySafePrepDraft({
  guidance,
  customNote = '',
  checkedSafetyIds = [],
}) {
  if (!guidance || !guidance.ok) return '';

  const safeNote = redactResidentNote(customNote, { max: 500, multiline: true });
  const lines = [
    'ELECTRICITY CONNECTION PREPARATION NOTE (NOT AN OFFICIAL APPLICATION)',
    'Prepared using Civic Help Setu — independent informational guide (no government affiliation).',
    `Rule version: ${guidance.ruleVersion} | Freshness check date: ${guidance.referenceDate}`,
    `Jurisdiction: ${guidance.stateProfile.name} (${guidance.stateProfile.regulator})`,
    `Situation: ${guidance.situationMeta.label}`,
    `Request type: ${guidance.scenarioMeta.label}`,
    `Timeline note: ${guidance.timeline.headline}`,
    `Fee / deposit note: ${guidance.feeTransparency}`,
    '',
    'CHECKLIST — VERIFIED DOCUMENT OPTIONS TO CONFIRM ON OFFICIAL PORTAL:',
    ...guidance.verifiedDocuments.map((d) => `- [ ] ${d.name}`),
    ...(guidance.checkWithUtilityDocuments.length
      ? [
          '',
          'UNVERIFIED ITEMS (CONFIRM IN WRITING WITH DISCOM BEFORE RELYING):',
          ...guidance.checkWithUtilityDocuments.map((d) => `- [ ] ${d.name}`),
        ]
      : []),
    '',
    `Safety items self-checked: ${checkedSafetyIds.length} item(s)`,
    ...(safeNote ? ['', `Non-sensitive resident notes (redacted): ${safeNote}`] : []),
    '',
    'Key reminders:',
    '- Do NOT submit forged documents (criminal liability — Dilip v. Satish, 2022).',
    '- Request any refusal or objection IN WRITING citing the specific Supply Code clause.',
    '- Keep an official acknowledgement receipt; never share OTPs or pay unreceipted cash.',
    '- Eligibility is NOT guaranteed by this note.',
  ];

  return lines.join('\n');
}

/**
 * Exports local follow-up notes as JSON (already redacted).
 */
export function buildFollowUpExportJson(entries = []) {
  return JSON.stringify(
    {
      exportedFrom: 'Civic Help Setu — Electricity Connection Guide (#7284)',
      dataKind: 'local_draft_unverified',
      disclaimer:
        'Local personal notes only — not official DISCOM or regulator records. Redacted client-side.',
      entries: Array.isArray(entries) ? entries : [],
    },
    null,
    2
  );
}

/**
 * Exports local follow-up notes as CSV with formula-injection protection.
 */
export function buildFollowUpExportCsv(entries = []) {
  const header = [
    'Label',
    'State',
    'Situation',
    'Stage',
    'Submitted Date',
    'Next Follow-Up Date',
    'Notes (Redacted)',
  ]
    .map(escapeCsvCell)
    .join(',');

  const rows = (Array.isArray(entries) ? entries : []).map((entry) =>
    [
      entry.shortLabel || '',
      entry.stateId || '',
      entry.tenancySituation || '',
      entry.stage || '',
      entry.submittedDate || '',
      entry.nextFollowUpDate || '',
      entry.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header, ...rows].join('\n');
}

/**
 * Builds a sanitized gap/correction report draft without collecting personal data.
 */
export function buildCorrectionIssueDraft(draft, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateCorrectionDraft(draft);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, markdown: '' };
  }

  const safeNote = redactResidentNote(draft.note, { max: 800, multiline: true });
  const safeState = redactResidentNote(draft.stateName || 'Not specified', {
    max: 80,
    multiline: false,
  });
  const safeUrl = draft.officialUrl ? safeShareableHttpsUrl(draft.officialUrl) : '';

  const markdown = [
    '### Source Gap / Update Report — Issue #7284 Guide',
    `- **Issue Type:** ${draft.issueType}`,
    `- **State / UT:** ${safeState}`,
    `- **Checked Date:** ${isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE}`,
    `- **Official Reference URL:** ${safeUrl || 'Not provided / unavailable'}`,
    '',
    '**Description (sanitized locally — no personal data):**',
    safeNote,
    '',
    '> Draft prepared locally. Civic Help Setu does not submit this automatically.',
  ].join('\n');

  return { ok: true, errors: [], markdown };
}

/**
 * Returns all catalog sources enriched with freshness evaluation, optionally
 * filtered by status or search query.
 */
export function listAssessedSources({
  referenceDate = DEFAULT_REFERENCE_DATE,
  statusFilter = 'all',
  stateFilter = 'all',
  query = '',
} = {}) {
  const q = String(query || '').trim().toLowerCase();
  return OFFICIAL_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source, referenceDate),
  })).filter((item) => {
    if (statusFilter !== 'all' && item.freshness.effectiveStatus !== statusFilter) {
      return false;
    }
    if (
      stateFilter !== 'all' &&
      item.stateId !== stateFilter &&
      item.stateId !== 'all_india'
    ) {
      return false;
    }
    if (!q) return true;
    return [item.title, item.authority, item.jurisdiction, item.summary, item.clauseRef]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(q));
  });
}

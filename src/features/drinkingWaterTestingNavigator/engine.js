/**
 * @file engine.js
 * @description Pure deterministic workflow engine for jurisdiction routing,
 * health-emergency signposting, lab selection, sample-handling guidance,
 * advisory interpretation, source freshness evaluation, privacy-safe draft
 * generation, and CSV/JSON exports (#7281).
 */

import {
  ADVISORY_TYPES,
  DEFAULT_REFERENCE_DATE,
  ISSUE_CATEGORIES,
  NOTICE_SCOPE_VALUES,
  REVIEW_SOON_DAYS,
  STALE_AFTER_DAYS,
  SUPPLY_SETTINGS,
  TEST_PURPOSES,
  daysBetweenIsoDates,
  isValidIsoDate,
} from './schema.js';
import {
  ESCALATION_LADDER,
  GUIDE_META,
  ISSUE_CATEGORY_META,
  LAB_TIERS,
  OFFICIAL_SOURCES,
  REPORT_STAGE_META,
  SAMPLE_PROTOCOLS,
  SUPPLY_SETTING_META,
  getSourceById,
  getStateProfile,
} from './catalog.js';
import { escapeCsvCell, redactWaterNote, safeHttpsUrl, safeShareableHttpsUrl } from './privacy.js';

/**
 * Evaluates source freshness and transparency state without hiding missing,
 * expired, conflicting, unavailable, or future-dated entries.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'missing',
      label: 'Missing Source Record',
      badgeTone: 'danger',
      ageDays: null,
      warning: 'No source record was provided.',
      hasValidHttpsUrl: false,
    };
  }

  const validUrl = safeHttpsUrl(source.url);
  const hasValidHttpsUrl = Boolean(validUrl);

  if (source.dataStatus === 'conflicting') {
    return {
      status: 'conflicting',
      label: 'Conflicting Guidance — Verify BIS / Authority',
      badgeTone: 'warning',
      ageDays: daysBetweenIsoDates(source.lastVerifiedDate, referenceDate),
      warning:
        'Known discrepancy exists across circulated copies or amendments. Always verify the current official document.',
      hasValidHttpsUrl,
    };
  }

  if (source.dataStatus === 'expired') {
    return {
      status: 'expired',
      label: 'Expired — Do Not Treat as Current',
      badgeTone: 'danger',
      ageDays: daysBetweenIsoDates(source.lastVerifiedDate, referenceDate),
      warning:
        'This record is expired. Check with the issuing authority for an active notice.',
      hasValidHttpsUrl,
    };
  }

  if (source.dataStatus === 'unavailable' || !hasValidHttpsUrl) {
    return {
      status: 'unavailable',
      label: 'Unavailable / No Verified Link',
      badgeTone: 'danger',
      ageDays: null,
      warning:
        'Official link is missing or unavailable. Do not assume fees or deadlines — confirm directly with the utility or district lab.',
      hasValidHttpsUrl,
    };
  }

  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'missing',
      label: 'Verification Date Missing',
      badgeTone: 'warning',
      ageDays: null,
      warning: 'Last-verified date is missing; confirm freshness directly on the official portal.',
      hasValidHttpsUrl,
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, referenceDate);
  if (ageDays === null || ageDays < 0) {
    return {
      status: 'missing',
      label: 'Check Date Anomaly (Future Date)',
      badgeTone: 'warning',
      ageDays,
      warning: 'Verification date is later than the selected reference date; confirm record date.',
      hasValidHttpsUrl,
    };
  }

  if (source.dataStatus === 'stale' || ageDays > STALE_AFTER_DAYS) {
    return {
      status: 'stale',
      label: `Stale (${ageDays}d since check)`,
      badgeTone: 'warning',
      ageDays,
      warning: `Older than ${STALE_AFTER_DAYS} days — verify URL and guidance directly with the official authority before acting.`,
      hasValidHttpsUrl,
    };
  }

  if (ageDays > REVIEW_SOON_DAYS) {
    return {
      status: 'review_soon',
      label: `Review Soon (${ageDays}d since check)`,
      badgeTone: 'info',
      ageDays,
      warning: `Approaching the ${STALE_AFTER_DAYS}-day re-verification threshold.`,
      hasValidHttpsUrl,
    };
  }

  return {
    status: 'verified',
    label: `Checked (${ageDays}d ago)`,
    badgeTone: 'success',
    ageDays,
    warning: '',
    hasValidHttpsUrl,
  };
}

/**
 * Resolves jurisdiction-aware authority routing, health-emergency signposting,
 * boiling safety warnings, and verified source metadata.
 */
export function resolveWaterWorkflow({
  stateId = 'maharashtra',
  supplySetting = 'urban_piped',
  issueCategory = 'discoloured_turbid_water',
  hasAcuteSymptoms = false,
  multipleHouseholdsAffected = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const state = getStateProfile(stateId);
  const safeSupply = SUPPLY_SETTINGS.includes(supplySetting) ? supplySetting : 'urban_piped';
  const safeIssue = ISSUE_CATEGORIES.includes(issueCategory)
    ? issueCategory
    : 'discoloured_turbid_water';
  const issueMeta = ISSUE_CATEGORY_META[safeIssue];
  const supplyMeta = SUPPLY_SETTING_META[safeSupply];

  const isRural = safeSupply === 'rural_jjm_handpump' || safeSupply === 'borewell_open_well';
  const isPrivate = safeSupply === 'private_society';
  const isSchool = safeSupply === 'school_anganwadi';
  const isTanker = safeSupply === 'municipal_tanker';

  let primaryAuthority = isRural ? state.ruralAuthority : state.urbanAuthority;
  let jurisdictionNote = isRural
    ? 'Rural / community groundwater supplies generally connect to Gram Panchayat, PHED/RWSS, and JJM-WQMIS laboratories.'
    : state.urbanCaveat;

  if (isPrivate) {
    primaryAuthority =
      'Building Society / Tank Owner + NABL-Accredited Third-Party Lab (municipal desk may not test private tanks)';
    jurisdictionNote =
      'Municipal utilities normally investigate public distribution lines up to the supply point; private overhead tanks and borewells generally require independent NABL lab testing.';
  } else if (isSchool) {
    primaryAuthority = `School / Anganwadi Management + District Education / ICDS Office + ${
      isRural ? state.ruralAuthority : state.urbanAuthority
    }`;
    jurisdictionNote =
      'For institutional child-facing water points, notify school/anganwadi leadership and local health office alongside the water authority.';
  } else if (isTanker) {
    primaryAuthority = `${state.urbanAuthority} — Tanker Dispatch / Filling Station Quality Desk`;
    jurisdictionNote =
      'Note the tanker filling-point locality and delivery date/time without posting driver phone numbers or personal IDs publicly.';
  }

  const secondaryAuthorities = [];
  if (safeIssue === 'industrial_runoff_nearby' || safeIssue === 'odour_taste_chemical') {
    secondaryAuthorities.push('State Pollution Control Board (SPCB / PCC) / CPCB (for suspected industrial or chemical discharge)');
  }
  if (hasAcuteSymptoms || multipleHouseholdsAffected || safeIssue === 'suspected_illness_outbreak') {
    secondaryAuthorities.push('District Health Officer / CMO / PHC / IDSP District Surveillance Unit');
  }
  secondaryAuthorities.push('JJM-WQMIS Lab Locator (to verify recognized labs) & NABL Directory');

  const isEmergency =
    Boolean(hasAcuteSymptoms) ||
    Boolean(multipleHouseholdsAffected) ||
    safeIssue === 'suspected_illness_outbreak';

  const emergencyAlert = isEmergency
    ? {
        active: true,
        level: 'emergency',
        title: 'Health Emergency Signposting — Call 112 / 108 Immediately',
        actions: [
          'If anyone has severe diarrhoea, persistent vomiting, dehydration, drowsiness, jaundice, or signs of poisoning, seek urgent medical care or dial 112 (national emergency) / 108 (ambulance).',
          'For non-emergency health guidance where available in your state, dial 104 or contact the nearest PHC / District Surveillance Unit (IDSP).',
          'Stop drinking the suspected water until a qualified health/water authority clears it; use known safe packaged/alternate drinking water.',
          'Do NOT wait for a laboratory test report before getting medical help.',
        ],
      }
    : {
        active: false,
        level: 'none',
        title: '',
        actions: [],
      };

  const boilWarning = issueMeta.chemicalBoilingRisk
    ? {
        doNotRelyOnBoiling: true,
        message:
          'SAFETY WARNING: Suspected chemical, metallic, fuel, nitrate, arsenic, or industrial contamination CANNOT be removed by boiling. Boiling can actually concentrate dissolved chemicals. Use an alternative verified safe drinking-water source until laboratory testing clears the supply.',
      }
    : {
        doNotRelyOnBoiling: false,
        message:
          'Precaution: Boiling can reduce bacteria/viruses/parasites (follow local public-health guidance) but does NOT remove heavy metals, fluoride, nitrate, arsenic, or chemical pollutants. When in doubt, use verified alternate drinking water.',
      };

  const sourceIdSet = new Set([
    ...state.sourceIds,
    'src-bis-standards',
    'src-nabl-directory',
    'src-ncdc-mohfw',
  ]);
  if (safeIssue === 'industrial_runoff_nearby' || safeIssue === 'odour_taste_chemical') {
    sourceIdSet.add('src-cpcb-water');
  }

  const sources = Array.from(sourceIdSet)
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((src) => ({
      ...src,
      freshness: evaluateSourceFreshness(src, referenceDate),
    }));

  const hasStaleOrUncertainSource = sources.some((s) =>
    ['stale', 'unavailable', 'conflicting', 'expired', 'missing'].includes(s.freshness.status),
  );

  return {
    stateId: state.id,
    stateLabel: state.label,
    supplySetting: safeSupply,
    supplyLabel: supplyMeta.label,
    issueCategory: safeIssue,
    issueLabel: issueMeta.label,
    priority: isEmergency ? 'emergency' : issueMeta.priority,
    primaryAuthority,
    secondaryAuthorities,
    jurisdictionNote,
    helplineLabel: state.helplineLabel,
    feeStatus: state.feeStatus,
    turnaroundSla: state.turnaroundSla,
    recommendedTestPurpose: issueMeta.defaultTestPurpose,
    emergencyAlert,
    boilWarning,
    sources,
    hasStaleOrUncertainSource,
    ruleVersion: GUIDE_META.ruleVersion,
    referenceDate: isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE,
  };
}

/**
 * Recommends laboratory pathways based on issue, supply ownership, and goal,
 * transparently flagging unverified fees/turnarounds and FTK limits.
 */
export function selectTestingLabOptions({
  supplySetting = 'urban_piped',
  issueCategory = 'discoloured_turbid_water',
  isDisputedOrLegal = false,
} = {}) {
  const safeSupply = SUPPLY_SETTINGS.includes(supplySetting) ? supplySetting : 'urban_piped';
  const safeIssue = ISSUE_CATEGORIES.includes(issueCategory)
    ? issueCategory
    : 'discoloured_turbid_water';

  const rankedIds = [];
  if (safeIssue === 'industrial_runoff_nearby') {
    rankedIds.push('spcb_cpcb_referral', 'nabl_accredited_lab', 'govt_phed_ulb_lab', 'ftk_field_kit');
  } else if (isDisputedOrLegal || safeSupply === 'private_society' || safeIssue === 'conflicting_lab_reports') {
    rankedIds.push('nabl_accredited_lab', 'govt_phed_ulb_lab', 'spcb_cpcb_referral', 'ftk_field_kit');
  } else if (safeSupply === 'rural_jjm_handpump') {
    rankedIds.push('govt_phed_ulb_lab', 'ftk_field_kit', 'nabl_accredited_lab', 'spcb_cpcb_referral');
  } else {
    rankedIds.push('govt_phed_ulb_lab', 'nabl_accredited_lab', 'spcb_cpcb_referral', 'ftk_field_kit');
  }

  return rankedIds.map((id, index) => {
    const tier = LAB_TIERS.find((item) => item.id === id);
    return {
      ...tier,
      rank: index + 1,
      recommended: index === 0,
      sources: tier.sourceIds.map(getSourceById).filter(Boolean),
    };
  });
}

/**
 * Builds parameter-specific sample handling guidance with transparent cautions
 * when chlorinated water or heavy-metal/chemical contamination is involved.
 */
export function buildSampleHandlingPlan({
  testPurpose = 'bacteriological',
  isChlorinatedSupply = true,
  isStagnantPlumbingCheck = false,
} = {}) {
  const key = TEST_PURPOSES.includes(testPurpose) ? testPurpose : 'bacteriological';
  const protocol = SAMPLE_PROTOCOLS[key];
  const contextualAlerts = [];

  if (key === 'bacteriological' && isChlorinatedSupply) {
    contextualAlerts.push(
      'Chlorinated supply selected: Ask the laboratory specifically for a sterile bottle containing sodium thiosulfate to neutralize residual chlorine; otherwise bacteria may die off in transit and cause a false-negative result.',
    );
  }
  if (key === 'bacteriological' && !isChlorinatedSupply) {
    contextualAlerts.push(
      'Unchlorinated source (well/handpump/borewell): Keep sterile aseptic handling and 4 °C insulated transport; deliver ideally within 6 hours (maximum 24 hours continuously chilled).',
    );
  }
  if (key === 'heavy_metals_toxics' && isStagnantPlumbingCheck) {
    contextualAlerts.push(
      'Plumbing lead/metals check: Confirm with your lab whether they require a FIRST-DRAW stagnant sample (taken before flushing) instead of a flushed sample.',
    );
  }
  if (key === 'residual_chlorine') {
    contextualAlerts.push(
      'Do NOT bottle-and-wait for residual chlorine: Free chlorine must be measured immediately at the tap using a fresh DPD test kit/meter.',
    );
  }

  return {
    ...protocol,
    contextualAlerts,
    sources: protocol.sourceIds.map(getSourceById).filter(Boolean),
  };
}

/**
 * Interprets official drinking-water advisories conservatively without ever
 * declaring water safe from missing, expired, or conflicting notices.
 */
export function evaluateAdvisoryGuidance({
  advisoryType = 'none_checked',
  noticeScope = 'unconfirmed',
  issueCategory = 'discoloured_turbid_water',
  issuedDate = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const safeType = ADVISORY_TYPES.includes(advisoryType) ? advisoryType : 'none_checked';
  const safeScope = NOTICE_SCOPE_VALUES.includes(noticeScope) ? noticeScope : 'unconfirmed';
  const issueMeta = ISSUE_CATEGORY_META[issueCategory] || ISSUE_CATEGORY_META.discoloured_turbid_water;

  const warnings = [];
  if (issuedDate) {
    if (!isValidIsoDate(issuedDate)) {
      warnings.push('Notice issue date format is invalid — check the original printed/official notice.');
    } else if (isValidIsoDate(referenceDate) && issuedDate > referenceDate) {
      warnings.push('Notice date is in the future relative to reference date — confirm authenticity with the issuing authority.');
    } else {
      const age = daysBetweenIsoDates(issuedDate, referenceDate);
      if (age !== null && age > 30) {
        warnings.push(`Notice is ${age} days old — confirm whether it is still active, amended, or lifted.`);
      }
    }
  } else if (safeType !== 'none_checked') {
    warnings.push('Notice date is missing — verify on the official authority website/office whether the instruction is current.');
  }

  if (safeScope === 'expired_or_older_area') {
    return {
      status: 'out_of_scope',
      headline: 'Notice Covers Another Area or Earlier Period',
      guidance:
        'An older or different-ward notice cannot confirm whether your current tap is safe or restricted. Contact the local utility or health office directly.',
      doNotBoilForChemicals: issueMeta.chemicalBoilingRisk,
      warnings,
      authorityCheckRequired: true,
    };
  }

  if (safeType === 'conflicting_notices') {
    return {
      status: 'conflicting',
      headline: 'Conflicting Advisories — Follow the Most Protective Precaution',
      guidance:
        'When notices disagree (e.g., WhatsApp forward vs utility bulletin), treat water cautiously — do NOT rely on it for drinking until you confirm directly with the issuing water/health authority.',
      doNotBoilForChemicals: issueMeta.chemicalBoilingRisk,
      warnings,
      authorityCheckRequired: true,
    };
  }

  if (safeType === 'none_checked' || safeScope === 'unconfirmed') {
    return {
      status: 'unconfirmed',
      headline: 'Advisory Status Unconfirmed (Missing Is Not "Safe")',
      guidance:
        'No confirmed official advisory has been verified. Absence of a notice does NOT establish water safety — especially if appearance, odour, or health symptoms are present.',
      doNotBoilForChemicals: issueMeta.chemicalBoilingRisk,
      warnings,
      authorityCheckRequired: true,
    };
  }

  if (safeType === 'do_not_use') {
    return {
      status: 'do_not_use',
      headline: 'Do Not Use Advisory (Avoid Drinking, Cooking & Contact)',
      guidance:
        'Follow the local authority instruction to avoid ALL tap-water contact (including bathing/washing if stated). Do NOT boil the water to try making it usable.',
      doNotBoilForChemicals: true,
      warnings,
      authorityCheckRequired: true,
    };
  }

  if (safeType === 'do_not_drink') {
    return {
      status: 'do_not_drink',
      headline: 'Do Not Drink Advisory (Boiling Does NOT Fix It)',
      guidance:
        'Use verified safe alternate or sealed drinking water for drinking, cooking, infant formula, and brushing teeth. Do NOT substitute boiling for chemical/toxic notices.',
      doNotBoilForChemicals: true,
      warnings,
      authorityCheckRequired: true,
    };
  }

  if (safeType === 'boil_water') {
    if (issueMeta.chemicalBoilingRisk) {
      return {
        status: 'conflict_warning',
        headline: 'Boil-Water Notice vs Suspected Chemical Risk — Clarify Urgently',
        guidance:
          'Boiling targets microbes ONLY and can concentrate heavy metals, nitrate, fluoride, or chemical solvents. Because your selected issue involves potential chemical/metallic contamination, contact the utility/health office before drinking even boiled water.',
        doNotBoilForChemicals: true,
        warnings,
        authorityCheckRequired: true,
      };
    }
    return {
      status: 'boil_water',
      headline: 'Boil-Water Precaution (Confirm Exact Duration With Local Notice)',
      guidance:
        'Follow your issuing authority instructions for rolling boil duration and cooling before drinking, cooking, or brushing teeth. Note: boiling does NOT remove dissolved chemicals or heavy metals.',
      doNotBoilForChemicals: false,
      warnings,
      authorityCheckRequired: true,
    };
  }

  return {
    status: 'lifting_notice',
    headline: 'Verify Official Lifting Notice & Follow Flushing Instructions',
    guidance:
      'A single informal "clear" test cannot lift an official advisory. Confirm the signed lifting notice covers your exact area, follow pipe-flushing instructions, and replace exposed filters if advised.',
    doNotBoilForChemicals: issueMeta.chemicalBoilingRisk,
    warnings,
    authorityCheckRequired: true,
  };
}

/**
 * Generates a privacy-shielded, plain-language complaint / testing-request draft.
 * Never submits externally and never embeds PII.
 */
export function buildComplaintDraft({
  stateId = 'maharashtra',
  supplySetting = 'urban_piped',
  issueCategory = 'discoloured_turbid_water',
  areaHint = '',
  observedDate = DEFAULT_REFERENCE_DATE,
  symptomNotes = '',
  checkedEvidenceLabels = [],
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const workflow = resolveWaterWorkflow({
    stateId,
    supplySetting,
    issueCategory,
    referenceDate,
  });
  const safeArea = redactWaterNote(areaHint || '[General ward / landmark]', {
    max: 120,
    multiline: false,
  });
  const safeNotes = redactWaterNote(symptomNotes || '', { max: 500, multiline: true });
  const safeDate = isValidIsoDate(observedDate) ? observedDate : '[Observation date]';

  const lines = [
    'Subject: Request for drinking-water quality inspection, laboratory testing, and remedial update',
    '',
    `To: ${workflow.primaryAuthority}`,
    `Jurisdiction: ${workflow.stateLabel}`,
    `Supply Type: ${workflow.supplyLabel}`,
    `General Location (redacted): ${safeArea}`,
    `Observed Date: ${safeDate}`,
    `Issue Category: ${workflow.issueLabel}`,
    '',
    'Respected Sir / Madam,',
    'I am reporting a suspected drinking-water quality issue at the location noted above and request:',
    '1. On-site water inspection and collection of a properly preserved sample from the affected supply point.',
    '2. Testing by an authorized / NABL-accredited laboratory referencing IS 10500:2012 (latest BIS amendments).',
    '3. Written confirmation of the sample date, laboratory test report, and whether any precautionary advisory applies.',
    '4. Details of corrective action (disinfection, pipeline repair, or alternate tanker supply) and a follow-up retest.',
    '',
  ];

  if (safeNotes) {
    lines.push(`Observation notes (redacted): ${safeNotes}`, '');
  }

  if (Array.isArray(checkedEvidenceLabels) && checkedEvidenceLabels.length > 0) {
    lines.push('Prepared supporting items (held privately by resident):');
    checkedEvidenceLabels.forEach((lbl) => lines.push(`- ${redactWaterNote(lbl, { max: 140, multiline: false })}`));
    lines.push('');
  }

  lines.push(
    'Note: Draft generated by Civic Help Setu (independent informational guide). Nothing was submitted automatically. Add your private contact/consumer details only on the official government portal or at the authorized office.',
  );

  return lines.join('\n');
}

/**
 * Filters the source catalog by search query, category, and freshness status.
 */
export function filterSources({
  sources = OFFICIAL_SOURCES,
  query = '',
  category = 'all',
  statusFilter = 'all',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const q = String(query || '').trim().toLowerCase();
  return sources
    .map((src) => ({
      ...src,
      freshness: evaluateSourceFreshness(src, referenceDate),
    }))
    .filter((src) => {
      if (category !== 'all' && src.category !== category) return false;
      if (statusFilter !== 'all' && src.freshness.status !== statusFilter) return false;
      if (!q) return true;
      return [
        src.id,
        src.title,
        src.authority,
        src.jurisdiction,
        src.summary,
        src.limitations,
        src.category,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
}

/**
 * Builds a sanitized JSON export string for local report/response records.
 */
export function buildJsonExport(entries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  return JSON.stringify(
    {
      exportedAt: referenceDate,
      schemaVersion: GUIDE_META.ruleVersion,
      source: 'Civic Help Setu — Drinking Water Quality Testing Navigator (#7281)',
      dataKind: 'local_draft_unverified',
      disclaimer:
        'Local user-entered log only. Not an official government record or certified lab report.',
      entries: entries.map((entry) => ({
        ...entry,
        shortLabel: redactWaterNote(entry.shortLabel, { max: 100, multiline: false }),
        areaHint: redactWaterNote(entry.areaHint, { max: 120, multiline: false }),
        authorityResponseNote: redactWaterNote(entry.authorityResponseNote, { max: 600, multiline: true }),
        remediationAction: redactWaterNote(entry.remediationAction, { max: 400, multiline: true }),
        dataKind: 'local_draft_unverified',
      })),
    },
    null,
    2,
  );
}

/**
 * Builds a formula-injection-safe CSV export string for local report records.
 */
export function buildCsvExport(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'areaHint',
    'stateId',
    'supplySetting',
    'issueCategory',
    'labPathway',
    'stage',
    'stageLabel',
    'reportedDate',
    'nextFollowUpDate',
    'authorityResponseNote',
    'remediationAction',
    'retestConfirmed',
    'dataKind',
  ];
  const rows = entries.map((e) => [
    e.id,
    redactWaterNote(e.shortLabel, { max: 100, multiline: false }),
    redactWaterNote(e.areaHint, { max: 120, multiline: false }),
    e.stateId,
    e.supplySetting,
    e.issueCategory,
    e.labPathway,
    e.stage,
    REPORT_STAGE_META[e.stage]?.label || e.stage,
    e.reportedDate,
    e.nextFollowUpDate || '',
    redactWaterNote(e.authorityResponseNote, { max: 600, multiline: true }),
    redactWaterNote(e.remediationAction, { max: 400, multiline: true }),
    e.retestConfirmed ? 'yes' : 'no',
    'local_draft_unverified',
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * Generates a sanitized GitHub issue/correction template (never sent automatically).
 */
export function buildCorrectionDraft({ sourceId = '', reason = '', details = '', officialReferenceUrl = '' } = {}) {
  const safeDetails = redactWaterNote(details, { max: 800, multiline: true });
  const safeUrl = officialReferenceUrl ? safeShareableHttpsUrl(officialReferenceUrl) : 'Not provided';
  const matchedSource = getSourceById(sourceId);
  return [
    `[Data Review #7281] ${reason || 'Source correction'}`,
    '',
    `Record / Section: ${matchedSource ? `${matchedSource.title} (${matchedSource.id})` : sourceId || 'General'}`,
    `Jurisdiction: ${matchedSource ? matchedSource.jurisdiction : 'Not specified'}`,
    `Reason: ${reason || 'Not specified'}`,
    `Suggested Official HTTPS Source: ${safeUrl || 'Invalid or non-HTTPS URL omitted'}`,
    '',
    'Details (automatically redacted):',
    safeDetails || '(No details entered)',
    '',
    'Privacy note: Prepared locally in Civic Help Setu. No personal data should be attached before filing an issue.',
  ].join('\n');
}

export { ESCALATION_LADDER };

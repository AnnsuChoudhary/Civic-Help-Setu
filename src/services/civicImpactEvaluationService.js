/**
 * Civic Impact Evaluation Lab Engine (#3569)
 *
 * Pure, deterministic evaluation-design, reproducible calculation, confounder
 * diagnostics, anti-overclaim checking, branching progression, source staleness,
 * and schema validation engine.
 *
 * All scenarios use fictional jurisdictions and synthetic datasets.
 * Outputs are strictly educational and never a legal determination,
 * eligibility decision, official audit, or risk assessment.
 */

export const SCHEMA_VERSION = '1.0.0';
export const STALE_REFERENCE_DAYS = 180;

export const LAB_MODES = {
  PRACTICE: 'practice',
  GUIDED_LAB: 'guided_lab',
};

export const DESIGN_METHODS = {
  BEFORE_AFTER: 'before_after',
  POST_ONLY: 'post_only',
  DIFFERENCE_IN_DIFFERENCES: 'difference_in_differences',
  STRATIFIED_DID: 'stratified_did',
};

export const DESIGN_METHOD_CATALOG = [
  {
    id: DESIGN_METHODS.BEFORE_AFTER,
    label: 'Before / After (Treatment Group Only)',
    plainLanguageLabel: 'Before vs. After (Pilot Group Only)',
    shortCode: 'Pre–Post',
    description: 'Compares the pilot group after the programme against the same group before launch.',
    plainLanguageDescription: 'Looks only at the pilot places before and after the change.',
    caution: 'Cannot separate programme impact from seasonal shifts, parallel schemes, or city-wide trends.',
  },
  {
    id: DESIGN_METHODS.POST_ONLY,
    label: 'Post-Only Comparison (Treatment vs. Comparison)',
    plainLanguageLabel: 'After-Only Comparison (Pilot vs. Non-Pilot)',
    shortCode: 'Post-Only',
    description: 'Compares pilot units and non-pilot comparison units after the programme, ignoring baseline differences.',
    plainLanguageDescription: 'Compares pilot places with other places after the change, without checking where each started.',
    caution: 'Biased if pilot units started off worse or better than comparison units (selection bias).',
  },
  {
    id: DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES,
    label: 'Difference-in-Differences (Before/After + Comparison)',
    plainLanguageLabel: 'Before/After + Comparison Group (DiD)',
    shortCode: 'DiD',
    description: 'Subtracts the comparison group’s change over time from the pilot group’s change over time.',
    plainLanguageDescription: 'Checks how much the pilot group changed compared with how much similar non-pilot places changed over the same time.',
    caution: 'Assumes both groups would have followed parallel trends without the programme and have no differential confounders.',
  },
  {
    id: DESIGN_METHODS.STRATIFIED_DID,
    label: 'Confounder-Stratified DiD (Adjusted Comparison)',
    plainLanguageLabel: 'Subgroup-Adjusted Before/After + Comparison',
    shortCode: 'Stratified DiD',
    description: 'Computes Difference-in-Differences within matched subgroups (strata) to adjust for an observed confounder.',
    plainLanguageDescription: 'Splits places into fair matching subgroups first, then compares before-and-after changes inside each subgroup.',
    caution: 'Requires matched subgroups (common support) and still cannot rule out unmeasured time-varying confounders.',
  },
];

export const NOT_LIVE_NOTICE =
  'Practice only: all districts, wards, clinics, schools, and datasets are synthetic and fictional. Nothing is connected to a live government system or official audit.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational reflection only: scores and evaluation checks measure research reasoning on fictional data. They are never a legal determination, scheme eligibility decision, official audit verdict, or risk assessment.';

const OFFICIAL_GOV_HOST = /(^|\.)(gov\.in|nic\.in)$/i;
const ISO_DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const PROHIBITED_INPUT_PATTERNS = [
  { name: 'AADHAAR_PATTERN', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { name: 'PAN_PATTERN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*/ },
  { name: 'CREDENTIAL_OR_OTP', regex: /\b(otp|password|passcode|pin|cvv|secret\s*key)\s*[:=]\s*\S+/i },
  { name: 'BANK_OR_CARD', regex: /\b(?:account\s*no|ifsc|upi\s*pin|debit\s*card|credit\s*card)\b\s*[:=]?\s*\S+/i },
];

const PROHIBITED_SCENARIO_PROMPTS = [
  /\benter\s+(?:your\s+)?aadhaar\b/i,
  /\bupload\s+(?:your\s+)?(?:pan|passport|voter\s*id|id\s*card)\b/i,
  /\benter\s+(?:your\s+)?(?:otp|password|bank\s*account|upi\s*pin|cvv)\b/i,
  /\b(?:legally\s+binding|official\s+eligibility\s+decision|risk\s+score\s+for\s+citizen)\b/i,
  /\b(?:universally\s+accepted|always\s+required\s+everywhere)\b/i,
];

const OVERCLAIM_TEXT_PATTERNS = [
  {
    id: 'causal_certainty',
    regex: /\b(proves?|proven|100%\s+caused|definitely\s+caused|irrefutable|conclusively\s+shows)\b/i,
    reason: 'Quasi-experimental and synthetic observational comparisons cannot prove 100% causal certainty.',
  },
  {
    id: 'universal_generalization',
    regex: /\b(universally\s+effective|works\s+everywhere|guaranteed\s+across\s+all\s+states|always\s+succeeds)\b/i,
    reason: 'Findings from a single fictional pilot cannot be generalized universally across jurisdictions.',
  },
  {
    id: 'legal_or_eligibility_overclaim',
    regex: /\b(legally\s+determines|grants\s+eligibility|denies\s+entitlement|official\s+risk\s+rating)\b/i,
    reason: 'Evaluation exercises must never be framed as legal determinations, eligibility decisions, or risk assessments.',
  },
];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const plain = (v) => text(v).length > 0 && !/[<>]/.test(text(v));

export function roundTo(value, decimals = 2) {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function isOfficialGovUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && OFFICIAL_GOV_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

export function daysBetweenIso(fromIso, toIso) {
  if (!ISO_DAY_REGEX.test(text(fromIso)) || !ISO_DAY_REGEX.test(text(toIso))) return null;
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.floor((b - a) / 86400000);
}

export function isReferenceStale(reference, referenceDate = '2026-12-17') {
  if (!reference || typeof reference !== 'object') return true;
  if (reference.verificationStatus === 'stale' || reference.verificationStatus === 'unverified') return true;
  const age = daysBetweenIso(reference.checkedOn, referenceDate);
  if (age === null) return true;
  return age > STALE_REFERENCE_DAYS;
}

export function summarizeSourceHealth(scenario, referenceDate = '2026-12-17') {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;

  refs.forEach((ref) => {
    if (ref.verificationStatus === 'unverified') {
      unverifiedCount += 1;
    } else if (isReferenceStale(ref, referenceDate)) {
      staleCount += 1;
    } else {
      verifiedCount += 1;
    }
  });

  return {
    total: refs.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    hasWarnings: staleCount > 0 || unverifiedCount > 0,
  };
}

export function sanitizeEvaluationNote(rawInput) {
  if (typeof rawInput !== 'string') return { text: '', blocked: false, reason: null };
  const stripped = rawInput.replace(/[<>]/g, '').trim().slice(0, 600);
  for (const rule of PROHIBITED_INPUT_PATTERNS) {
    if (rule.regex.test(stripped)) {
      return {
        text: '',
        blocked: true,
        reason: `Input blocked (${rule.name}): do not enter real Aadhaar, PAN, OTP, password, or financial details in practice notes.`,
      };
    }
  }
  return { text: stripped, blocked: false, reason: null };
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function formatSigned(num) {
  const rounded = roundTo(num, 2);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

/**
 * Reproducibly computes all evaluation design estimates directly from the
 * synthetic dataset rows so players can audit every number and formula.
 */
export function computeEvaluationCalculations(scenario, designMethod = DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES) {
  const rows = Array.isArray(scenario?.dataset?.rows) ? scenario.dataset.rows : [];
  const unit = scenario?.dataset?.outcomeUnit || 'units';

  const treatmentRows = rows.filter((r) => r.group === 'treatment');
  const comparisonRows = rows.filter((r) => r.group === 'comparison');

  const treatmentPreMean = roundTo(mean(treatmentRows.map((r) => r.preValue)), 2);
  const treatmentPostMean = roundTo(mean(treatmentRows.map((r) => r.postValue)), 2);
  const treatmentDelta = roundTo(treatmentPostMean - treatmentPreMean, 2);
  const treatmentPctChange = treatmentPreMean !== 0
    ? roundTo((treatmentDelta / treatmentPreMean) * 100, 1)
    : 0;

  const comparisonPreMean = roundTo(mean(comparisonRows.map((r) => r.preValue)), 2);
  const comparisonPostMean = roundTo(mean(comparisonRows.map((r) => r.postValue)), 2);
  const comparisonDelta = roundTo(comparisonPostMean - comparisonPreMean, 2);
  const comparisonPctChange = comparisonPreMean !== 0
    ? roundTo((comparisonDelta / comparisonPreMean) * 100, 1)
    : 0;

  const baselineGap = roundTo(treatmentPreMean - comparisonPreMean, 2);
  const postOnlyDiff = roundTo(treatmentPostMean - comparisonPostMean, 2);
  const didEstimate = roundTo(treatmentDelta - comparisonDelta, 2);

  // Pre-trend parallel check if rows carry preBaselineTrendDelta
  const hasPreTrend = treatmentRows.some((r) => Number.isFinite(r.preBaselineTrendDelta)) &&
    comparisonRows.some((r) => Number.isFinite(r.preBaselineTrendDelta));
  const treatmentPreTrend = hasPreTrend
    ? roundTo(mean(treatmentRows.map((r) => r.preBaselineTrendDelta || 0)), 2)
    : null;
  const comparisonPreTrend = hasPreTrend
    ? roundTo(mean(comparisonRows.map((r) => r.preBaselineTrendDelta || 0)), 2)
    : null;
  const parallelTrendGap = hasPreTrend
    ? roundTo(treatmentPreTrend - comparisonPreTrend, 2)
    : null;

  // Stratified DiD across matched strata
  const strataMap = new Map();
  rows.forEach((row) => {
    const key = row.stratum || 'all';
    if (!strataMap.has(key)) {
      strataMap.set(key, {
        stratum: key,
        stratumLabel: row.stratumLabel || key,
        plainLanguageStratumLabel: row.plainLanguageStratumLabel || row.stratumLabel || key,
        treatment: [],
        comparison: [],
      });
    }
    const bucket = strataMap.get(key);
    if (row.group === 'treatment') bucket.treatment.push(row);
    else bucket.comparison.push(row);
  });

  const strataBreakdown = [...strataMap.values()].map((bucket) => {
    const tPre = roundTo(mean(bucket.treatment.map((r) => r.preValue)), 2);
    const tPost = roundTo(mean(bucket.treatment.map((r) => r.postValue)), 2);
    const cPre = roundTo(mean(bucket.comparison.map((r) => r.preValue)), 2);
    const cPost = roundTo(mean(bucket.comparison.map((r) => r.postValue)), 2);
    const tDelta = bucket.treatment.length ? roundTo(tPost - tPre, 2) : null;
    const cDelta = bucket.comparison.length ? roundTo(cPost - cPre, 2) : null;
    const matched = bucket.treatment.length > 0 && bucket.comparison.length > 0;
    const stratumDid = matched ? roundTo(tDelta - cDelta, 2) : null;
    return {
      stratum: bucket.stratum,
      stratumLabel: bucket.stratumLabel,
      plainLanguageStratumLabel: bucket.plainLanguageStratumLabel,
      treatmentCount: bucket.treatment.length,
      comparisonCount: bucket.comparison.length,
      treatmentPreMean: tPre,
      treatmentPostMean: tPost,
      treatmentDelta: tDelta,
      comparisonPreMean: cPre,
      comparisonPostMean: cPost,
      comparisonDelta: cDelta,
      matched,
      stratumDid,
    };
  });

  const matchedStrata = strataBreakdown.filter((s) => s.matched && s.stratumDid !== null);
  const totalMatchedTreatmentUnits = matchedStrata.reduce((acc, s) => acc + s.treatmentCount, 0);
  const stratifiedDidEstimate = totalMatchedTreatmentUnits > 0
    ? roundTo(
        matchedStrata.reduce((acc, s) => acc + s.stratumDid * s.treatmentCount, 0) / totalMatchedTreatmentUnits,
        2
      )
    : didEstimate;

  const unmatchedStrata = strataBreakdown.filter((s) => !s.matched);

  let activeEstimate;
  let formulaSteps;
  let plainLanguageFormulaSteps;

  if (designMethod === DESIGN_METHODS.BEFORE_AFTER) {
    activeEstimate = treatmentDelta;
    formulaSteps = [
      `Treatment pre-period mean (n=${treatmentRows.length}): ${treatmentPreMean} ${unit}`,
      `Treatment post-period mean (n=${treatmentRows.length}): ${treatmentPostMean} ${unit}`,
      `Before–After Delta = ${treatmentPostMean} - ${treatmentPreMean} = ${formatSigned(treatmentDelta)} ${unit} (${formatSigned(treatmentPctChange)}%)`,
    ];
    plainLanguageFormulaSteps = [
      `Pilot group average before: ${treatmentPreMean} ${unit}`,
      `Pilot group average after: ${treatmentPostMean} ${unit}`,
      `Change inside pilot group only: ${formatSigned(treatmentDelta)} ${unit}`,
    ];
  } else if (designMethod === DESIGN_METHODS.POST_ONLY) {
    activeEstimate = postOnlyDiff;
    formulaSteps = [
      `Treatment post-period mean (n=${treatmentRows.length}): ${treatmentPostMean} ${unit}`,
      `Comparison post-period mean (n=${comparisonRows.length}): ${comparisonPostMean} ${unit}`,
      `Post-Only Difference = ${treatmentPostMean} - ${comparisonPostMean} = ${formatSigned(postOnlyDiff)} ${unit}`,
      `Warning: ignores baseline gap of ${formatSigned(baselineGap)} ${unit} between groups.`,
    ];
    plainLanguageFormulaSteps = [
      `Pilot group average after: ${treatmentPostMean} ${unit}`,
      `Comparison group average after: ${comparisonPostMean} ${unit}`,
      `After-only gap: ${formatSigned(postOnlyDiff)} ${unit} (ignores that the two groups started ${formatSigned(baselineGap)} ${unit} apart).`,
    ];
  } else if (designMethod === DESIGN_METHODS.STRATIFIED_DID) {
    activeEstimate = stratifiedDidEstimate;
    formulaSteps = matchedStrata.map(
      (s) =>
        `Stratum "${s.stratumLabel}" (T=${s.treatmentCount}, C=${s.comparisonCount}): ΔT (${formatSigned(s.treatmentDelta)}) - ΔC (${formatSigned(s.comparisonDelta)}) = ${formatSigned(s.stratumDid)} ${unit}`
    );
    formulaSteps.push(
      `Weighted Stratified DiD (across ${totalMatchedTreatmentUnits} matched treatment units) = ${formatSigned(stratifiedDidEstimate)} ${unit}`
    );
    if (unmatchedStrata.length > 0) {
      formulaSteps.push(
        `Excluded unmatched stratum without comparison support: ${unmatchedStrata.map((u) => u.stratumLabel).join(', ')}`
      );
    }
    plainLanguageFormulaSteps = matchedStrata.map(
      (s) =>
        `Inside "${s.plainLanguageStratumLabel}": pilot changed ${formatSigned(s.treatmentDelta)}, comparison changed ${formatSigned(s.comparisonDelta)}, net gap = ${formatSigned(s.stratumDid)} ${unit}`
    );
    plainLanguageFormulaSteps.push(
      `Combined fair subgroup estimate = ${formatSigned(stratifiedDidEstimate)} ${unit}`
    );
  } else {
    activeEstimate = didEstimate;
    formulaSteps = [
      `Treatment change (ΔT) = ${treatmentPostMean} - ${treatmentPreMean} = ${formatSigned(treatmentDelta)} ${unit}`,
      `Comparison change (ΔC) = ${comparisonPostMean} - ${comparisonPreMean} = ${formatSigned(comparisonDelta)} ${unit}`,
      `Difference-in-Differences = ΔT (${formatSigned(treatmentDelta)}) - ΔC (${formatSigned(comparisonDelta)}) = ${formatSigned(didEstimate)} ${unit}`,
    ];
    plainLanguageFormulaSteps = [
      `Pilot group change: ${formatSigned(treatmentDelta)} ${unit}`,
      `Comparison group change: ${formatSigned(comparisonDelta)} ${unit}`,
      `Difference between the two changes: ${formatSigned(didEstimate)} ${unit}`,
    ];
  }

  const referenceEstimate = scenario?.dataset?.preferredDesign === DESIGN_METHODS.STRATIFIED_DID
    ? stratifiedDidEstimate
    : didEstimate;
  const distortionFromReference = roundTo(activeEstimate - referenceEstimate, 2);

  return {
    designMethod,
    unit,
    treatmentCount: treatmentRows.length,
    comparisonCount: comparisonRows.length,
    treatmentPreMean,
    treatmentPostMean,
    treatmentDelta,
    treatmentPctChange,
    comparisonPreMean,
    comparisonPostMean,
    comparisonDelta,
    comparisonPctChange,
    baselineGap,
    postOnlyDiff,
    didEstimate,
    stratifiedDidEstimate,
    activeEstimate,
    referenceEstimate,
    distortionFromReference,
    strataBreakdown,
    unmatchedStrata,
    parallelTrendGap,
    treatmentPreTrend,
    comparisonPreTrend,
    formulaSteps,
    plainLanguageFormulaSteps,
  };
}

/**
 * Evaluates a player's proposed claim and limitation caveats to catch overclaiming.
 */
export function runAntiOverclaimCheck(scenario, proposal = {}) {
  const {
    designMethod = DESIGN_METHODS.BEFORE_AFTER,
    claimedConclusionType = 'associational_nuanced',
    selectedLimitationIds = [],
    customSummaryNote = '',
  } = proposal;

  const issues = [];
  const passedChecks = [];
  const citedRuleIds = [];

  const sanitizedNote = sanitizeEvaluationNote(customSummaryNote);
  if (sanitizedNote.blocked) {
    issues.push({
      id: 'pii_blocked',
      severity: 'error',
      message: sanitizedNote.reason,
      plainLanguageMessage: sanitizedNote.reason,
      ruleSourceId: scenario?.officialReferences?.[0]?.id || null,
    });
  } else if (sanitizedNote.text) {
    OVERCLAIM_TEXT_PATTERNS.forEach((pattern) => {
      if (pattern.regex.test(sanitizedNote.text)) {
        issues.push({
          id: `note_${pattern.id}`,
          severity: 'error',
          message: `Summary wording flagged (${pattern.id}): ${pattern.reason}`,
          plainLanguageMessage: `Your summary uses overly strong wording. ${pattern.reason}`,
          ruleSourceId: scenario?.officialReferences?.[0]?.id || null,
        });
      }
    });
  }

  // Conclusion type checks
  if (claimedConclusionType === 'causal_proof') {
    issues.push({
      id: 'causal_proof_claim',
      severity: 'error',
      message: 'Anti-overclaim check failed: claiming "definitive causal proof" ignores non-random pilot assignment and possible unmeasured time-varying confounders.',
      plainLanguageMessage: 'Saying the pilot "definitely proved" the outcome claims too much because places were not randomly assigned and outside events may still matter.',
      ruleSourceId: scenario?.antiOverclaimRuleId || scenario?.officialReferences?.[0]?.id || null,
    });
  } else if (claimedConclusionType === 'universal_rule') {
    issues.push({
      id: 'universal_rule_claim',
      severity: 'error',
      message: 'Anti-overclaim check failed: claiming universal effectiveness across all districts overreaches beyond one local synthetic pilot.',
      plainLanguageMessage: 'Saying this works everywhere goes beyond what a single local study can show.',
      ruleSourceId: scenario?.antiOverclaimRuleId || scenario?.officialReferences?.[0]?.id || null,
    });
  } else if (
    claimedConclusionType === 'quasi_experimental_estimate' &&
    (designMethod === DESIGN_METHODS.BEFORE_AFTER || designMethod === DESIGN_METHODS.POST_ONLY)
  ) {
    issues.push({
      id: 'weak_design_strong_claim',
      severity: 'error',
      message: `Design mismatch: a ${designMethod === DESIGN_METHODS.BEFORE_AFTER ? 'Before/After' : 'Post-Only'} design cannot support a net comparison impact claim because it omits either comparison trends or baseline differences.`,
      plainLanguageMessage: 'Your chosen comparison method does not check both before-and-after and a comparison group, so it cannot support a net impact claim.',
      ruleSourceId: scenario?.antiOverclaimRuleId || scenario?.officialReferences?.[0]?.id || null,
    });
  } else {
    passedChecks.push('Conclusion phrasing stays appropriately bounded to the observed design and fictional study context.');
  }

  // Required limitations check
  const allLimitations = Array.isArray(scenario?.limitations) ? scenario.limitations : [];
  const requiredLimitations = allLimitations.filter((l) => l.required);
  const selectedSet = new Set(Array.isArray(selectedLimitationIds) ? selectedLimitationIds : []);
  const missingRequired = requiredLimitations.filter((l) => !selectedSet.has(l.id));

  if (missingRequired.length > 0) {
    missingRequired.forEach((lim) => {
      issues.push({
        id: `missing_lim_${lim.id}`,
        severity: 'warning',
        message: `Missing required limitation: "${lim.label}" — ${lim.whyRequired}`,
        plainLanguageMessage: `Add this important limit to your report: "${lim.plainLanguageLabel || lim.label}". ${lim.plainLanguageWhyRequired || lim.whyRequired}`,
        ruleSourceId: lim.ruleSourceId || scenario?.officialReferences?.[0]?.id || null,
      });
      if (lim.ruleSourceId) citedRuleIds.push(lim.ruleSourceId);
    });
  } else if (requiredLimitations.length > 0) {
    passedChecks.push(`All ${requiredLimitations.length} core methodological limitations are clearly communicated.`);
  }

  const verdictLevel = issues.some((i) => i.severity === 'error')
    ? 'overclaim_blocked'
    : issues.length > 0
      ? 'needs_caveats'
      : 'calibrated';

  return {
    passed: issues.length === 0,
    verdictLevel,
    issues,
    passedChecks,
    citedRuleIds: [...new Set(citedRuleIds)],
    sanitizedNote: sanitizedNote.text,
  };
}

export function createSessionState(scenario, mode = LAB_MODES.PRACTICE) {
  const firstStage = scenario?.stages?.[0];
  return {
    scenarioSlug: scenario.slug,
    mode,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario.dataVersion,
    currentStageId: firstStage ? firstStage.id : null,
    selectedDesign: DESIGN_METHODS.BEFORE_AFTER,
    inspectedRowIds: [],
    selectedConfounderIds: [],
    selectedLimitationIds: [],
    claimedConclusionType: 'associational_nuanced',
    customNote: '',
    antiOverclaimResult: null,
    answers: {},
    history: [],
    revealedHintsByStage: {},
    lastFeedback: null,
    completed: false,
    startedAt: new Date().toISOString().slice(0, 10),
  };
}

export function getStageById(scenario, stageId) {
  return scenario?.stages?.find((s) => s.id === stageId) || null;
}

export function selectEvaluationDesign(state, designMethod) {
  return {
    ...state,
    selectedDesign: designMethod,
  };
}

export function toggleInspectedRow(state, rowId) {
  const exists = state.inspectedRowIds.includes(rowId);
  return {
    ...state,
    inspectedRowIds: exists
      ? state.inspectedRowIds.filter((id) => id !== rowId)
      : [...state.inspectedRowIds, rowId],
  };
}

export function toggleConfounderSelection(state, confounderId) {
  const exists = state.selectedConfounderIds.includes(confounderId);
  return {
    ...state,
    selectedConfounderIds: exists
      ? state.selectedConfounderIds.filter((id) => id !== confounderId)
      : [...state.selectedConfounderIds, confounderId],
  };
}

export function toggleLimitationSelection(state, limitationId) {
  const exists = state.selectedLimitationIds.includes(limitationId);
  return {
    ...state,
    selectedLimitationIds: exists
      ? state.selectedLimitationIds.filter((id) => id !== limitationId)
      : [...state.selectedLimitationIds, limitationId],
  };
}

export function revealHint(state, scenario, stageId) {
  const stage = getStageById(scenario, stageId);
  if (!stage) return state;
  const hints = Array.isArray(stage.hints) ? stage.hints : [];
  const currentCount = state.revealedHintsByStage[stageId] || 0;
  if (currentCount >= hints.length) return state;
  return {
    ...state,
    revealedHintsByStage: {
      ...state.revealedHintsByStage,
      [stageId]: currentCount + 1,
    },
  };
}

export function applyStageDecision(state, scenario, stageId, optionId, overrides = {}) {
  const stage = getStageById(scenario, stageId);
  if (!stage) return state;
  const option = stage.options.find((o) => o.id === optionId);
  if (!option) return state;

  const nextDesign = option.setsDesign || overrides.selectedDesign || state.selectedDesign;
  const nextClaimedType = overrides.claimedConclusionType ?? state.claimedConclusionType;
  const nextLimitations = overrides.selectedLimitationIds ?? state.selectedLimitationIds;
  const nextCustomNote = overrides.customNote ?? state.customNote;

  let antiOverclaimResult = state.antiOverclaimResult;
  if (stage.stageType === 'anti_overclaim') {
    antiOverclaimResult = runAntiOverclaimCheck(scenario, {
      designMethod: nextDesign,
      claimedConclusionType: option.claimedConclusionType || nextClaimedType,
      selectedLimitationIds: nextLimitations,
      customSummaryNote: nextCustomNote,
    });
  }

  let confounderCheck = null;
  if (stage.stageType === 'confounder_check') {
    const activeConfounders = (scenario.confounders || []).filter((c) => c.isActiveInData).map((c) => c.id);
    const chosenSet = new Set(state.selectedConfounderIds);
    const missed = activeConfounders.filter((id) => !chosenSet.has(id));
    const falsePositives = state.selectedConfounderIds.filter((id) => !activeConfounders.includes(id));
    confounderCheck = {
      matchedAllActive: missed.length === 0 && falsePositives.length === 0,
      missedCount: missed.length,
      falsePositiveCount: falsePositives.length,
    };
  }

  const nextStageId = option.nextStageId ?? null;
  const feedback = {
    stageId,
    optionId,
    isPreferred: Boolean(option.isPreferred),
    explanation: option.explanation,
    plainLanguageExplanation: option.plainLanguageExplanation || option.explanation,
    evidenceCitation: option.evidenceCitation,
    ruleSourceId: option.ruleSourceId,
    nextStageId,
    confounderCheck,
    antiOverclaimResult: stage.stageType === 'anti_overclaim' ? antiOverclaimResult : null,
  };

  return {
    ...state,
    selectedDesign: nextDesign,
    claimedConclusionType: option.claimedConclusionType || nextClaimedType,
    selectedLimitationIds: nextLimitations,
    customNote: nextCustomNote,
    antiOverclaimResult,
    answers: {
      ...state.answers,
      [stageId]: optionId,
    },
    history: [
      ...state.history.filter((h) => h.stageId !== stageId),
      { stageId, optionId, isPreferred: Boolean(option.isPreferred) },
    ],
    lastFeedback: feedback,
  };
}

export function advanceStage(state, scenario) {
  if (!state.lastFeedback) return state;
  const nextId = state.lastFeedback.nextStageId;
  if (!nextId || !getStageById(scenario, nextId)) {
    return {
      ...state,
      completed: true,
      currentStageId: null,
      lastFeedback: null,
    };
  }
  return {
    ...state,
    currentStageId: nextId,
    lastFeedback: null,
  };
}

/**
 * Generates non-competitive learning feedback summarizing the player's
 * evaluation reasoning across design, confounders, math, and caveats.
 */
export function computeLearningSummary(state, scenario) {
  const answers = Object.entries(state.answers || {});
  const preferredDecisions = answers.filter(([stageId, optId]) => {
    const st = getStageById(scenario, stageId);
    const opt = st?.options?.find((o) => o.id === optId);
    return Boolean(opt?.isPreferred);
  });

  const activeConfounders = (scenario.confounders || []).filter((c) => c.isActiveInData);
  const identifiedActiveCount = activeConfounders.filter((c) =>
    (state.selectedConfounderIds || []).includes(c.id)
  ).length;

  const requiredLimitations = (scenario.limitations || []).filter((l) => l.required);
  const includedRequiredLimitationsCount = requiredLimitations.filter((l) =>
    (state.selectedLimitationIds || []).includes(l.id)
  ).length;

  const hintsUsedCount = Object.values(state.revealedHintsByStage || {}).reduce((a, b) => a + b, 0);
  const calculations = computeEvaluationCalculations(scenario, state.selectedDesign);

  const strengths = [];
  const nextPracticePrompts = [];

  if (
    state.selectedDesign === scenario?.dataset?.preferredDesign ||
    state.selectedDesign === DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES ||
    state.selectedDesign === DESIGN_METHODS.STRATIFIED_DID
  ) {
    strengths.push('Used a comparison group alongside before-and-after measurements rather than relying on pre–post change alone.');
  } else {
    nextPracticePrompts.push('Try switching the evaluation design to Difference-in-Differences or Stratified DiD to see how the comparison group changes the estimate.');
  }

  if (identifiedActiveCount === activeConfounders.length && activeConfounders.length > 0) {
    strengths.push(`Spotted all ${activeConfounders.length} active confounder(s) in the synthetic dataset.`);
  } else {
    nextPracticePrompts.push('Inspect the subgroup notes in the dataset table to check whether external events or targeting rules affected only part of the sample.');
  }

  if (state.antiOverclaimResult?.passed) {
    strengths.push('Communicated a calibrated finding with required limitations and avoided causal overclaiming.');
  } else {
    nextPracticePrompts.push('Review the anti-overclaim checklist so key caveats (such as non-random selection or concurrent rollouts) stay visible beside the numbers.');
  }

  if ((state.inspectedRowIds || []).length >= 2) {
    strengths.push(`Audited ${state.inspectedRowIds.length} individual synthetic units in the data table to verify the calculation inputs.`);
  } else {
    nextPracticePrompts.push('Select individual rows in the dataset explorer to verify how group averages are built.');
  }

  return {
    isUntimed: true,
    isNonCompetitive: true,
    stagesCompleted: answers.length,
    preferredChoicesCount: preferredDecisions.length,
    identifiedActiveConfounders: identifiedActiveCount,
    totalActiveConfounders: activeConfounders.length,
    includedRequiredLimitations: includedRequiredLimitationsCount,
    totalRequiredLimitations: requiredLimitations.length,
    hintsUsedCount,
    inspectedRowsCount: (state.inspectedRowIds || []).length,
    calculations,
    strengths,
    nextPracticePrompts,
    disclaimer: EDUCATIONAL_DISCLAIMER,
  };
}

export function buildReproduciblePlainTextReport(state, scenario) {
  const summary = computeLearningSummary(state, scenario);
  const calc = summary.calculations;
  const designMeta = DESIGN_METHOD_CATALOG.find((d) => d.id === state.selectedDesign);
  const activeConfounders = (scenario.confounders || [])
    .filter((c) => (state.selectedConfounderIds || []).includes(c.id))
    .map((c) => `- ${c.label}`);
  const selectedLimitations = (scenario.limitations || [])
    .filter((l) => (state.selectedLimitationIds || []).includes(l.id))
    .map((l) => `- ${l.label}`);

  return [
    `CIVIC IMPACT EVALUATION LAB — PRACTICE REPORT (SYNTHETIC DATA ONLY)`,
    `Scenario: ${scenario.title} (${scenario.slug})`,
    `Jurisdiction: ${scenario.jurisdiction} | Source Version: ${scenario.sourceVersion} | Effective: ${scenario.effectiveDate}`,
    `Notice: ${scenario.fictionalNotice}`,
    ``,
    `Selected Design: ${designMeta?.label || state.selectedDesign}`,
    `Active Estimate: ${formatSigned(calc.activeEstimate)} ${calc.unit}`,
    `Reproducible Formula Trace:`,
    ...calc.formulaSteps.map((line) => `  * ${line}`),
    ``,
    `Confounders Flagged (${activeConfounders.length}):`,
    ...(activeConfounders.length ? activeConfounders : ['  * None selected']),
    ``,
    `Limitations Communicated (${selectedLimitations.length}):`,
    ...(selectedLimitations.length ? selectedLimitations : ['  * None selected']),
    ``,
    `Anti-Overclaim Status: ${state.antiOverclaimResult?.verdictLevel || 'not_run'}`,
    ``,
    `Disclaimer: ${EDUCATIONAL_DISCLAIMER}`,
  ].join('\n');
}

export function migrateProgressPayload(rawPayload, scenario) {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { ok: false, reason: 'corrupt_payload', state: null };
  }
  if (rawPayload.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, reason: 'schema_version_mismatch', state: null };
  }
  if (rawPayload.dataVersion !== scenario.dataVersion) {
    return { ok: false, reason: 'data_version_updated', state: null };
  }
  const stageExists =
    rawPayload.completed === true || Boolean(getStageById(scenario, rawPayload.currentStageId));
  if (!stageExists) {
    return { ok: false, reason: 'invalid_stage_reference', state: null };
  }
  const cleanNote = sanitizeEvaluationNote(rawPayload.customNote || '');
  return {
    ok: true,
    reason: null,
    state: {
      ...createSessionState(scenario, rawPayload.mode || LAB_MODES.PRACTICE),
      ...rawPayload,
      customNote: cleanNote.blocked ? '' : cleanNote.text,
    },
  };
}

export function validateScenario(scenario) {
  const problems = [];
  if (!scenario || typeof scenario !== 'object') return ['Scenario must be an object.'];

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(text(scenario.slug))) {
    problems.push('slug must be lowercase words joined by hyphens.');
  }
  if (!Number.isInteger(scenario.issue) || scenario.issue <= 0) {
    problems.push('issue must be a positive integer.');
  }
  if (scenario.schemaVersion !== SCHEMA_VERSION) {
    problems.push(`schemaVersion must equal "${SCHEMA_VERSION}".`);
  }
  if (!plain(scenario.dataVersion)) problems.push('dataVersion is required.');
  if (!['foundational', 'intermediate', 'advanced'].includes(scenario.level)) {
    problems.push('level must be foundational, intermediate, or advanced.');
  }

  [
    'title',
    'plainLanguageTitle',
    'subtitle',
    'plainLanguageSubtitle',
    'summary',
    'plainLanguageSummary',
    'jurisdiction',
    'sourceVersion',
    'fictionalNotice',
    'educationalDisclaimer',
  ].forEach((field) => {
    if (!plain(scenario[field])) problems.push(`Missing or unsafe plain text field: ${field}`);
  });

  if (!ISO_DAY_REGEX.test(text(scenario.effectiveDate)) || Number.isNaN(Date.parse(scenario.effectiveDate))) {
    problems.push('effectiveDate must be a valid YYYY-MM-DD date.');
  }

  // Official references
  const refs = Array.isArray(scenario.officialReferences) ? scenario.officialReferences : [];
  if (refs.length === 0) problems.push('At least one officialReference is required.');
  const refIds = new Set();
  refs.forEach((ref, idx) => {
    if (!plain(ref?.id)) problems.push(`Reference ${idx + 1} needs id.`);
    else refIds.add(ref.id);
    if (!plain(ref?.title)) problems.push(`Reference ${idx + 1} needs title.`);
    if (!plain(ref?.jurisdiction)) problems.push(`Reference ${idx + 1} needs jurisdiction.`);
    if (!plain(ref?.sourceVersion)) problems.push(`Reference ${idx + 1} needs sourceVersion.`);
    if (!ISO_DAY_REGEX.test(text(ref?.effectiveDate))) problems.push(`Reference ${idx + 1} needs effectiveDate (YYYY-MM-DD).`);
    if (!ISO_DAY_REGEX.test(text(ref?.checkedOn))) problems.push(`Reference ${idx + 1} needs checkedOn (YYYY-MM-DD).`);
    if (!['verified', 'stale', 'unverified'].includes(ref?.verificationStatus)) {
      problems.push(`Reference ${idx + 1} has invalid verificationStatus.`);
    }
    if (ref?.verificationStatus === 'verified' && !isOfficialGovUrl(ref?.url)) {
      problems.push(`Verified reference ${idx + 1} must use https:// on a .gov.in or .nic.in domain.`);
    }
  });

  // Dataset validation
  const rows = Array.isArray(scenario.dataset?.rows) ? scenario.dataset.rows : [];
  if (rows.length < 4) problems.push('dataset.rows must contain at least 4 synthetic units.');
  const tCount = rows.filter((r) => r.group === 'treatment').length;
  const cCount = rows.filter((r) => r.group === 'comparison').length;
  if (tCount < 2 || cCount < 2) {
    problems.push('dataset.rows must include at least 2 treatment units and 2 comparison units.');
  }
  rows.forEach((r, idx) => {
    if (!plain(r?.id) || !plain(r?.unitName) || !plain(r?.stratum) || !plain(r?.stratumLabel)) {
      problems.push(`Dataset row ${idx + 1} needs id, unitName, stratum, and stratumLabel.`);
    }
    if (!Number.isFinite(r?.preValue) || !Number.isFinite(r?.postValue)) {
      problems.push(`Dataset row ${idx + 1} needs finite preValue and postValue.`);
    }
  });

  // Confounders & limitations
  const confounders = Array.isArray(scenario.confounders) ? scenario.confounders : [];
  if (confounders.length < 2 || !confounders.some((c) => c.isActiveInData)) {
    problems.push('confounders must have at least 2 entries with at least 1 active confounder.');
  }
  const limitations = Array.isArray(scenario.limitations) ? scenario.limitations : [];
  if (limitations.length < 3 || limitations.filter((l) => l.required).length < 2) {
    problems.push('limitations must have at least 3 entries with at least 2 required limitations.');
  }

  // Stages & acyclic branching
  const stages = Array.isArray(scenario.stages) ? scenario.stages : [];
  if (stages.length < 3) problems.push('stages must contain at least 3 stages.');
  const stageIds = new Set(stages.map((s) => s?.id));
  if (stageIds.size !== stages.length) problems.push('Stage IDs must be unique.');

  stages.forEach((st) => {
    if (!plain(st?.prompt) || !plain(st?.plainLanguagePrompt)) {
      problems.push(`Stage "${st?.id}" needs prompt and plainLanguagePrompt.`);
    }
    const options = Array.isArray(st?.options) ? st.options : [];
    if (options.length < 2) problems.push(`Stage "${st?.id}" needs at least 2 options.`);
    options.forEach((opt) => {
      if (!plain(opt?.label) || !plain(opt?.explanation) || !plain(opt?.plainLanguageExplanation)) {
        problems.push(`Option "${opt?.id}" in stage "${st?.id}" needs label, explanation, and plainLanguageExplanation.`);
      }
      if (!plain(opt?.evidenceCitation) || !refIds.has(opt?.ruleSourceId)) {
        problems.push(`Option "${opt?.id}" in stage "${st?.id}" must cite evidenceCitation and a valid ruleSourceId.`);
      }
      if (opt.nextStageId !== null && !stageIds.has(opt.nextStageId)) {
        problems.push(`Option "${opt?.id}" in stage "${st?.id}" points to missing nextStageId "${opt.nextStageId}".`);
      }
    });
  });

  // Cycle check on stage graph
  if (stages.length > 0) {
    const visiting = new Set();
    const visited = new Set();
    const hasCycle = (id) => {
      if (!id || visited.has(id)) return false;
      if (visiting.has(id)) return true;
      visiting.add(id);
      const st = stages.find((s) => s.id === id);
      for (const opt of st?.options || []) {
        if (opt.nextStageId && hasCycle(opt.nextStageId)) return true;
      }
      visiting.delete(id);
      visited.add(id);
      return false;
    };
    if (hasCycle(stages[0].id)) {
      problems.push('Stage branching graph contains a cycle.');
    }
  }

  // Prohibited PII or overclaim prompts inside scenario content
  const serialized = JSON.stringify(scenario);
  PROHIBITED_SCENARIO_PROMPTS.forEach((rx) => {
    if (rx.test(serialized)) {
      problems.push(`Prohibited prompt or legal overclaim matched: ${rx}`);
    }
  });

  return problems;
}

export function loadScenarios() {
  const modules = import.meta.glob('../data/impactEvaluationScenarios/*.js', { eager: true });
  return Object.entries(modules)
    .filter(([path]) => !path.endsWith('/index.js'))
    .map(([, mod]) => mod.default)
    .filter(Boolean)
    .sort((a, b) => (a.levelNumber || 0) - (b.levelNumber || 0));
}

export function findScenario(slug, scenarios = loadScenarios()) {
  return scenarios.find((s) => s.slug === slug) || null;
}

export function latestVerified(scenario) {
  const dates = (scenario?.officialReferences || [])
    .map((r) => r.checkedOn)
    .filter((d) => ISO_DAY_REGEX.test(text(d)))
    .sort();
  return dates.pop() || scenario?.effectiveDate || null;
}

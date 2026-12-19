/**
 * Pure, deterministic game engine and validation service for:
 * Public Facility Maintenance Prioritisation Game (#3567).
 *
 * Design guarantees:
 * - Synthetic scenarios only; rejects real PII, OTPs, credentials, or financial details.
 * - Deterministic scoring, ranking, budget validation, and branching.
 * - Every outcome cites exact evidence IDs and rule source metadata (jurisdiction, version, effectiveDate).
 * - Practice scores are educational feedback only — never legal determinations, eligibility decisions,
 *   or official engineering risk assessments.
 */

export const ASSET_CATEGORIES = ['road', 'drain', 'streetlight', 'public_building'];

export const GAME_STAGES = [
  'evidence-audit',
  'priority-budget',
  'branch-decision',
  'explain-prioritisation',
  'debrief',
];

export const EVIDENCE_CLASSIFICATIONS = [
  'verified_field',
  'unverified_claim',
  'stale_source',
];

export const STALE_SOURCE_DAYS = 180;

export const SCORING_WEIGHTS = {
  severity: 0.25,
  safety: 0.30,
  accessibility: 0.25,
  servicePopulation: 0.20,
};

export const NOT_DETERMINATION_NOTICE =
  'Untimed educational practice only. Game scores and feedback are never a legal determination, scheme eligibility decision, or official engineering risk assessment.';

export const SYNTHETIC_SCENARIO_NOTICE =
  'All wards, residents, facilities, and budgets in this game are fictional synthetic examples. Never enter real Aadhaar numbers, passwords, OTPs, or bank/UPI details.';

// Guard against overclaiming language in scenario data.
const OVERCLAIM_PATTERNS = [
  /legal determination/i,
  /guaranteed approval/i,
  /100% compliant/i,
  /binding audit/i,
  /official engineering certification/i,
];

// Guard against accidental entry of real identity documents, OTPs, credentials, or financial details.
const SENSITIVE_INPUT_PATTERNS = [
  { code: 'AADHAAR_LIKE', label: '12-digit identity number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN_LIKE', label: 'PAN-format ID', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'OTP_OR_PIN', label: 'OTP or PIN', regex: /\b(?:otp|one[- ]time[- ]pass(?:word|code)|pin)\s*[:=#-]?\s*\d{4,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', label: 'credential or password', regex: /\b(?:password|passcode|secret|auth_token|bearer)\s*[:=]\s*\S+/i },
  { code: 'UPI_OR_CARD', label: 'bank card or UPI handle', regex: /\b(?:\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}|[a-z0-9._-]+@(?:upi|okicici|okhdfcbank|oksbi|okaxis|ybl|paytm))\b/i },
  { code: 'JWT_TOKEN', label: 'auth token', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Localisation-ready message catalog (English base; additional locales can be registered cleanly).
 */
export const GAME_MESSAGE_CATALOG = {
  en: {
    pageTitle: 'Public Facility Maintenance Prioritisation Game',
    plainPageTitle: 'Pick Which Public Repairs Come First',
    untimedBadge: 'Untimed Practice · Non-Competitive',
    syntheticBadge: 'Synthetic Fictional Wards',
    stageEvidence: 'Stage 1: Check Field Evidence',
    stagePriority: 'Stage 2: Rank Repairs & Allocate Budget',
    stageBranch: 'Stage 3: Respond to Field Consequence',
    stageExplain: 'Stage 4: Explain Your Prioritisation',
    stageDebrief: 'Practice Reflection & Evidence Debrief',
    consentPromptTitle: 'Optional Local Progress Save (Consent Required)',
    consentGrantBtn: 'Allow saving progress on this device',
    consentDeleteBtn: 'Delete saved progress & revoke consent',
    restartBtn: 'Restart Scenario',
    hintBtn: 'Show Stage Hint',
    offlinePlayableNote: 'Offline mode active: synthetic practice scenarios stay playable locally, while external rule links require a connection.',
    staleBannerTitle: 'Stale or Unverified Reference Notice',
  },
};

/**
 * Creates a translator for the game message catalog with deterministic English fallback.
 */
export function createGameTranslator(locale = 'en', extraCatalogs = {}) {
  const merged = { ...GAME_MESSAGE_CATALOG, ...extraCatalogs };
  const active = merged[locale] && typeof merged[locale] === 'object' ? merged[locale] : merged.en;
  return {
    locale: merged[locale] ? locale : 'en',
    fellBackToEnglish: !merged[locale],
    translate(key, fallback = '') {
      if (typeof active?.[key] === 'string' && active[key].length > 0) return active[key];
      if (typeof merged.en[key] === 'string') return merged.en[key];
      return fallback || key;
    },
  };
}

/**
 * Picks plain-language or standard string consistently.
 */
export function selectPlainOrStandard(standardText, plainText, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plainText === 'string' && plainText.trim().length > 0) {
    return plainText;
  }
  return standardText || '';
}

/**
 * Detects prohibited real identity numbers, OTPs, credentials, or financial details in user text.
 */
export function detectSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitiveData: false, matches: [] };
  }
  const matches = [];
  for (const rule of SENSITIVE_INPUT_PATTERNS) {
    if (rule.regex.test(text)) {
      matches.push({ code: rule.code, label: rule.label });
    }
  }
  return {
    hasSensitiveData: matches.length > 0,
    matches,
  };
}

/**
 * Computes age in days between two ISO YYYY-MM-DD dates (deterministic when referenceDate is supplied).
 */
export function daysBetweenIsoDates(fromIso, toIso = '2026-12-17') {
  if (!ISO_DATE_REGEX.test(fromIso || '') || !ISO_DATE_REGEX.test(toIso || '')) return null;
  const start = Date.parse(`${fromIso}T00:00:00Z`);
  const end = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.floor((end - start) / 86400000);
}

/**
 * Evaluates verification and staleness of rule sources in a scenario.
 */
export function evaluateSourceFreshness(ruleSources = [], referenceDate = '2026-12-17', staleDays = STALE_SOURCE_DAYS) {
  return ruleSources.map((src) => {
    const ageDays = daysBetweenIsoDates(src.lastVerifiedOn, referenceDate);
    const isStale = ageDays === null ? true : ageDays > staleDays;
    const isUnverified = src.verified !== true;
    return {
      ...src,
      ageDays,
      isStale,
      isUnverified,
      needsWarning: isStale || isUnverified,
    };
  });
}

/**
 * Lists unverified or stale evidence items in a scenario.
 */
export function getUnverifiedEvidenceItems(scenario) {
  const items = Array.isArray(scenario?.evidenceItems) ? scenario.evidenceItems : [];
  return items.filter((item) => item.verified !== true || item.isStale === true);
}

/**
 * Validates a scenario object against the reusable data-driven schema.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const reqStrings = ['id', 'slug', 'title', 'fictionalWard', 'jurisdiction', 'summary', 'disclaimer'];
  for (const field of reqStrings) {
    if (typeof scenario[field] !== 'string' || scenario[field].trim().length === 0) {
      errors.push(`Missing required string field: ${field}`);
    }
  }

  if (scenario.synthetic !== true) {
    errors.push('Scenario must explicitly declare synthetic: true.');
  }
  if (typeof scenario.level !== 'number' || scenario.level < 1) {
    errors.push('Scenario must have a positive numeric level.');
  }
  if (typeof scenario.budgetLakhs !== 'number' || scenario.budgetLakhs <= 0) {
    errors.push('Scenario must specify a positive budgetLakhs.');
  }

  const serialized = JSON.stringify(scenario);
  for (const pat of OVERCLAIM_PATTERNS) {
    if (pat.test(serialized) && !/never\s+(?:a\s+)?legal determination/i.test(serialized)) {
      errors.push(`Scenario text matched prohibited overclaim pattern: ${pat}`);
    }
  }

  const ruleSources = Array.isArray(scenario.ruleSources) ? scenario.ruleSources : [];
  if (ruleSources.length === 0) {
    errors.push('Scenario must include at least one ruleSource.');
  }
  const ruleIds = new Set();
  ruleSources.forEach((r, idx) => {
    if (!r?.id || ruleIds.has(r.id)) errors.push(`ruleSources[${idx}] requires a unique id.`);
    ruleIds.add(r?.id);
    if (!r?.jurisdiction) errors.push(`ruleSources[${idx}] requires jurisdiction.`);
    if (!r?.sourceVersion) errors.push(`ruleSources[${idx}] requires sourceVersion.`);
    if (!ISO_DATE_REGEX.test(r?.effectiveDate || '')) errors.push(`ruleSources[${idx}] requires YYYY-MM-DD effectiveDate.`);
    if (!ISO_DATE_REGEX.test(r?.lastVerifiedOn || '')) errors.push(`ruleSources[${idx}] requires YYYY-MM-DD lastVerifiedOn.`);
  });

  const evidenceItems = Array.isArray(scenario.evidenceItems) ? scenario.evidenceItems : [];
  if (evidenceItems.length < 3) {
    errors.push('Scenario must include at least 3 evidenceItems.');
  }
  const evidenceIds = new Set();
  evidenceItems.forEach((ev, idx) => {
    if (!ev?.id || evidenceIds.has(ev.id)) errors.push(`evidenceItems[${idx}] requires a unique id.`);
    evidenceIds.add(ev?.id);
    if (!EVIDENCE_CLASSIFICATIONS.includes(ev?.expectedClassification)) {
      errors.push(`evidenceItems[${idx}] has invalid expectedClassification.`);
    }
    if (!ruleIds.has(ev?.ruleSourceId)) {
      errors.push(`evidenceItems[${idx}] references unknown ruleSourceId: ${ev?.ruleSourceId}`);
    }
  });

  const facilities = Array.isArray(scenario.facilities) ? scenario.facilities : [];
  if (facilities.length < 4) {
    errors.push('Scenario must include at least 4 facilities.');
  }
  const facilityIds = new Set();
  const assetCoverage = new Set();
  facilities.forEach((fac, idx) => {
    if (!fac?.id || facilityIds.has(fac.id)) errors.push(`facilities[${idx}] requires a unique id.`);
    facilityIds.add(fac?.id);
    if (!ASSET_CATEGORIES.includes(fac?.assetType)) {
      errors.push(`facilities[${idx}] has invalid assetType: ${fac?.assetType}`);
    } else {
      assetCoverage.add(fac.assetType);
    }
    for (const metric of ['severity', 'safety', 'accessibility']) {
      const val = fac?.[metric];
      if (typeof val !== 'number' || val < 1 || val > 5) {
        errors.push(`facilities[${idx}].${metric} must be between 1 and 5.`);
      }
    }
    if (typeof fac?.servicePopulation !== 'number' || fac.servicePopulation <= 0) {
      errors.push(`facilities[${idx}].servicePopulation must be > 0.`);
    }
    if (typeof fac?.estimatedCostLakhs !== 'number' || fac.estimatedCostLakhs <= 0) {
      errors.push(`facilities[${idx}].estimatedCostLakhs must be > 0.`);
    }
    if (!Array.isArray(fac?.evidenceIds) || fac.evidenceIds.some((id) => !evidenceIds.has(id))) {
      errors.push(`facilities[${idx}] must reference valid evidenceIds.`);
    }
    if (!Array.isArray(fac?.ruleSourceIds) || fac.ruleSourceIds.some((id) => !ruleIds.has(id))) {
      errors.push(`facilities[${idx}] must reference valid ruleSourceIds.`);
    }
  });

  for (const cat of ASSET_CATEGORIES) {
    if (!assetCoverage.has(cat)) {
      errors.push(`Scenario facilities must cover all 4 asset types; missing ${cat}.`);
    }
  }

  const branchRules = Array.isArray(scenario.branchRules) ? scenario.branchRules : [];
  if (branchRules.length < 2 || !branchRules.some((b) => b?.condition?.type === 'default')) {
    errors.push('Scenario must include at least 2 branchRules including a default fallback branch.');
  }

  if (!scenario.hints || typeof scenario.hints !== 'object') {
    errors.push('Scenario must include stage hints.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an array of scenarios (useful for pack integrity checks).
 */
export function validateAllScenarios(scenarios = []) {
  const results = scenarios.map((s) => ({ id: s?.id || 'unknown', ...validateScenario(s) }));
  return {
    valid: results.every((r) => r.valid),
    results,
  };
}

/**
 * Deterministic weighted Need Priority Score (0..100 scale) for a facility item.
 * Balances severity, safety, accessibility, servicePopulation (normalised against maxPopulation),
 * and applies an evidence-verification multiplier so verified hazards outrank unverified/stale claims.
 */
export function computeFacilityNeedScore(facility, maxPopulation = 3500) {
  const sevNorm = ((facility.severity || 1) / 5) * 100;
  const safeNorm = ((facility.safety || 1) / 5) * 100;
  const accNorm = ((facility.accessibility || 1) / 5) * 100;
  const popDenom = Math.max(1, maxPopulation);
  const popNorm = Math.min(100, ((facility.servicePopulation || 0) / popDenom) * 100);

  const rawWeighted =
    sevNorm * SCORING_WEIGHTS.severity +
    safeNorm * SCORING_WEIGHTS.safety +
    accNorm * SCORING_WEIGHTS.accessibility +
    popNorm * SCORING_WEIGHTS.servicePopulation;

  const verificationFactor =
    facility.verificationStatus === 'verified'
      ? 1.0
      : facility.verificationStatus === 'stale'
      ? 0.72
      : 0.55;

  const score = Math.round(rawWeighted * verificationFactor * 10) / 10;
  return {
    score,
    rawWeighted: Math.round(rawWeighted * 10) / 10,
    verificationFactor,
    costEfficiency: Math.round((score / Math.max(1, facility.estimatedCostLakhs)) * 10) / 10,
  };
}

/**
 * Computes deterministic reference ranking for all facilities in a scenario.
 */
export function computeReferenceRanking(scenario) {
  const facilities = Array.isArray(scenario?.facilities) ? scenario.facilities : [];
  const maxPop = facilities.reduce((m, f) => Math.max(m, f.servicePopulation || 0), 1);

  return facilities
    .map((fac) => ({
      ...fac,
      metrics: computeFacilityNeedScore(fac, maxPop),
    }))
    .sort((a, b) => {
      if (b.metrics.score !== a.metrics.score) return b.metrics.score - a.metrics.score;
      if (b.metrics.costEfficiency !== a.metrics.costEfficiency) return b.metrics.costEfficiency - a.metrics.costEfficiency;
      return a.id.localeCompare(b.id);
    });
}

/**
 * Evaluates Stage 1 (Evidence & Claim Verification) answers deterministically.
 */
export function evaluateEvidenceAudit(scenario, classifications = {}) {
  const items = Array.isArray(scenario?.evidenceItems) ? scenario.evidenceItems : [];
  let correctCount = 0;
  const itemResults = items.map((item) => {
    const selected = classifications[item.id] || '';
    const isCorrect = selected === item.expectedClassification;
    if (isCorrect) correctCount += 1;
    return {
      evidenceId: item.id,
      title: item.title,
      selected,
      expected: item.expectedClassification,
      isCorrect,
      explanation: item.explanation,
      ruleSourceId: item.ruleSourceId,
      verified: item.verified,
      isStale: item.isStale,
    };
  });

  const allAnswered = items.length > 0 && items.every((it) => Boolean(classifications[it.id]));
  const percent = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;
  return {
    allAnswered,
    correctCount,
    totalCount: items.length,
    percent,
    itemResults,
  };
}

/**
 * Reorders an array immutably (for keyboard Move Up / Move Down controls).
 */
export function moveRankedItem(orderIds, index, delta) {
  const nextIndex = index + delta;
  if (index < 0 || index >= orderIds.length || nextIndex < 0 || nextIndex >= orderIds.length) {
    return orderIds;
  }
  const copy = [...orderIds];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, moved);
  return copy;
}

/**
 * Computes total cost of funded facility IDs and budget compliance.
 */
export function computeBudgetAllocation(scenario, fundedIds = []) {
  const fundedSet = new Set(fundedIds);
  const facilities = Array.isArray(scenario?.facilities) ? scenario.facilities : [];
  const fundedFacilities = facilities.filter((f) => fundedSet.has(f.id));
  const deferredFacilities = facilities.filter((f) => !fundedSet.has(f.id));
  const spentLakhs = fundedFacilities.reduce((sum, f) => sum + f.estimatedCostLakhs, 0);
  const budgetLakhs = scenario?.budgetLakhs || 0;
  const remainingLakhs = budgetLakhs - spentLakhs;

  return {
    budgetLakhs,
    spentLakhs,
    remainingLakhs,
    withinBudget: spentLakhs <= budgetLakhs,
    fundedFacilities,
    deferredFacilities,
  };
}

/**
 * Deterministically selects the Stage 3 branching event based on Stage 2 funded choices.
 */
export function resolveActiveBranch(scenario, fundedIds = []) {
  const fundedSet = new Set(fundedIds);
  const rules = Array.isArray(scenario?.branchRules) ? scenario.branchRules : [];

  for (const rule of rules) {
    const cond = rule.condition || {};
    if (cond.type === 'not_funded' && !fundedSet.has(cond.facilityId)) {
      return rule;
    }
    if (
      cond.type === 'any_not_funded' &&
      Array.isArray(cond.facilityIds) &&
      cond.facilityIds.some((id) => !fundedSet.has(id))
    ) {
      return rule;
    }
    if (
      cond.type === 'funded_and_not_funded' &&
      fundedSet.has(cond.fundedId) &&
      !fundedSet.has(cond.notFundedId)
    ) {
      return rule;
    }
  }

  return rules.find((r) => r?.condition?.type === 'default') || rules[0] || null;
}

/**
 * Evaluates a Stage 3 branching choice deterministically.
 */
export function evaluateBranchDecision(branchNode, selectedOptionId) {
  if (!branchNode) return null;
  const chosen = (branchNode.options || []).find((o) => o.id === selectedOptionId) || null;
  if (!chosen) return null;
  const recommended = (branchNode.options || []).find((o) => o.isRecommended) || null;

  return {
    branchId: branchNode.id,
    chosenOptionId: chosen.id,
    chosenLabel: chosen.label,
    isRecommended: Boolean(chosen.isRecommended),
    scoreDelta: chosen.scoreDelta || 0,
    outcome: chosen.outcome,
    ruleSourceIds: chosen.ruleSourceIds || branchNode.ruleSourceIds || [],
    recommendedLabel: recommended ? recommended.label : '',
  };
}

/**
 * Evaluates Stage 4 prioritisation justification (selected pillars + plain-language rationale).
 */
export function evaluateJustification(scenario, selectedPillars = [], rationaleText = '') {
  const sensitiveCheck = detectSensitiveInput(rationaleText);
  const trimmed = typeof rationaleText === 'string' ? rationaleText.trim() : '';
  const availablePillars = Array.isArray(scenario?.justificationPillars) ? scenario.justificationPillars : [];
  const validPillars = selectedPillars.filter((id) => availablePillars.some((p) => p.id === id));

  const pillarRatio = availablePillars.length > 0 ? Math.min(1, validPillars.length / Math.min(3, availablePillars.length)) : 0;
  const mentionsCriteria = /(?:safe|drain|flood|ramp|access|school|clinic|shelter|budget|verif|evidence|stale|elder|wheelchair|population)/i.test(trimmed);
  const lengthAdequate = trimmed.length >= 25;

  let textScore = 0;
  if (!sensitiveCheck.hasSensitiveData) {
    if (lengthAdequate) textScore += 30;
    if (mentionsCriteria) textScore += 20;
  }

  const totalScore = Math.min(100, Math.round(pillarRatio * 50 + textScore));
  return {
    valid: !sensitiveCheck.hasSensitiveData && validPillars.length >= 1 && lengthAdequate,
    sensitiveCheck,
    pillarCount: validPillars.length,
    lengthAdequate,
    mentionsCriteria,
    score: totalScore,
  };
}

/**
 * Produces the complete, deterministic, non-competitive practice debrief across all 4 stages.
 * Every facility outcome and rubric component cites supporting evidenceIds and ruleSourceIds.
 */
export function computeCompleteDebrief(scenario, runState) {
  const referenceList = computeReferenceRanking(scenario);
  const referenceIds = referenceList.map((f) => f.id);
  const rankOrder = Array.isArray(runState?.rankOrder) && runState.rankOrder.length === referenceList.length
    ? runState.rankOrder
    : referenceIds;

  const evidenceEval = evaluateEvidenceAudit(scenario, runState?.evidenceClassifications || {});
  const budgetEval = computeBudgetAllocation(scenario, runState?.fundedIds || []);
  const activeBranch = resolveActiveBranch(scenario, runState?.fundedIds || []);
  const branchEval = evaluateBranchDecision(activeBranch, runState?.branchOptionId);
  const justificationEval = evaluateJustification(
    scenario,
    runState?.selectedPillars || [],
    runState?.rationaleText || ''
  );

  // Rank alignment score: how closely top priorities align with verified high-need items
  const refRankIndex = Object.fromEntries(referenceIds.map((id, idx) => [id, idx]));
  let totalDisplacement = 0;
  const maxPossibleDisplacement = Math.max(1, Math.floor((referenceIds.length * referenceIds.length) / 2));
  rankOrder.forEach((id, playerIdx) => {
    totalDisplacement += Math.abs(playerIdx - (refRankIndex[id] ?? playerIdx));
  });
  const rankAlignmentScore = Math.max(0, Math.round((1 - totalDisplacement / maxPossibleDisplacement) * 100));

  // Accessibility & safety equity score across funded items
  const fundedVerifiedAccessScore = budgetEval.fundedFacilities.reduce((acc, fac) => {
    const bonus = fac.verificationStatus === 'verified' ? fac.accessibility + fac.safety : 1;
    return acc + bonus;
  }, 0);
  const topBudgetComboAccess = referenceList
    .filter((f) => f.verificationStatus === 'verified')
    .slice(0, Math.max(1, budgetEval.fundedFacilities.length || 2))
    .reduce((acc, f) => acc + f.accessibility + f.safety, 0);
  const accessibilityEquityScore = Math.min(
    100,
    Math.round((fundedVerifiedAccessScore / Math.max(1, topBudgetComboAccess)) * 100)
  );

  // Budget stewardship score: staying within budget and avoiding unverified spending
  const fundedUnverifiedCount = budgetEval.fundedFacilities.filter((f) => f.verificationStatus !== 'verified').length;
  let budgetStewardshipScore = budgetEval.withinBudget ? 80 : 25;
  if (budgetEval.withinBudget && budgetEval.spentLakhs > 0) {
    const utilization = budgetEval.spentLakhs / Math.max(1, budgetEval.budgetLakhs);
    budgetStewardshipScore += utilization >= 0.75 ? 20 : 10;
  }
  budgetStewardshipScore = Math.max(0, budgetStewardshipScore - fundedUnverifiedCount * 20);

  const branchScore = branchEval ? Math.min(100, Math.round((branchEval.scoreDelta / 20) * 100)) : 0;

  const overallPracticePercent = Math.round(
    evidenceEval.percent * 0.20 +
    rankAlignmentScore * 0.25 +
    accessibilityEquityScore * 0.20 +
    budgetStewardshipScore * 0.20 +
    (branchScore * 0.5 + justificationEval.score * 0.5) * 0.15
  );

  let practiceBand = 'Emerging Civic Planner — Review Verified Evidence & Safety Trade-offs';
  if (overallPracticePercent >= 80) {
    practiceBand = 'Strong Evidence-Led Stewardship — Clear Safety, Access & Budget Balance';
  } else if (overallPracticePercent >= 55) {
    practiceBand = 'Thoughtful Practice Run — Check Unverified Claims & Accessibility Weighting';
  }

  const ruleMap = Object.fromEntries((scenario.ruleSources || []).map((r) => [r.id, r]));
  const evidenceMap = Object.fromEntries((scenario.evidenceItems || []).map((e) => [e.id, e]));
  const fundedSet = new Set(runState?.fundedIds || []);

  const facilityOutcomes = rankOrder.map((facId, idx) => {
    const fac = referenceList.find((f) => f.id === facId);
    const isFunded = fundedSet.has(facId);
    const refPos = (refRankIndex[facId] ?? 0) + 1;
    return {
      facilityId: fac.id,
      name: fac.name,
      assetType: fac.assetType,
      playerRank: idx + 1,
      referenceRank: refPos,
      isFunded,
      estimatedCostLakhs: fac.estimatedCostLakhs,
      verificationStatus: fac.verificationStatus,
      needScore: fac.metrics.score,
      outcomeSummary: isFunded ? fac.fundingOutcome : fac.deferOutcome,
      citedEvidence: (fac.evidenceIds || []).map((id) => evidenceMap[id]).filter(Boolean),
      citedRules: (fac.ruleSourceIds || []).map((id) => ruleMap[id]).filter(Boolean),
    };
  });

  return {
    overallPracticePercent,
    practiceBand,
    disclaimer: NOT_DETERMINATION_NOTICE,
    hintsUsed: runState?.hintsUsed || 0,
    dimensions: {
      evidenceVerification: evidenceEval.percent,
      priorityAlignment: rankAlignmentScore,
      accessibilityEquity: accessibilityEquityScore,
      budgetStewardship: budgetStewardshipScore,
      branchAndReasoning: Math.round(branchScore * 0.5 + justificationEval.score * 0.5),
    },
    evidenceEval,
    budgetEval,
    activeBranch,
    branchEval,
    justificationEval,
    facilityOutcomes,
    referenceRanking: referenceList,
  };
}

/**
 * Retrieves progressive hint text for a stage (zero-indexed count of hints revealed).
 */
export function getStageHints(scenario, stageKey, revealedCount = 0) {
  const list = Array.isArray(scenario?.hints?.[stageKey]) ? scenario.hints[stageKey] : [];
  const safeCount = Math.max(0, Math.min(list.length, revealedCount));
  return {
    totalHints: list.length,
    revealedCount: safeCount,
    visibleHints: list.slice(0, safeCount),
    hasMore: safeCount < list.length,
  };
}

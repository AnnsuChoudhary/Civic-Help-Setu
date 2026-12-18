/**
 * Pure, deterministic game engine and validation service for:
 * Community Budget Assembly Game: Build a Participatory Ward Budget (#3565).
 *
 * Design guarantees:
 * - 100% synthetic scenarios; never requests or stores real PII, OTPs, credentials, or financial details.
 * - Deterministic scoring, equity-impact weighting, budget constraint validation, and branching.
 * - Anonymous practice ballot generates an ephemeral non-identifying receipt token with zero user identity linkage.
 * - Every round outcome and transparent decision-log entry cites supporting evidence IDs and rule sources
 *   (with jurisdiction, sourceVersion, effectiveDate, and lastVerifiedOn).
 * - Practice scores and reflection debriefs are educational feedback only — never a legal determination,
 *   eligibility decision, or official municipal/engineering risk assessment.
 */

export const GAME_STAGES = [
  'proposal-scrutiny',
  'budget-allocation',
  'branch-deliberation',
  'anonymous-ballot',
  'debrief',
];

export const SCRUTINY_CLASSIFICATIONS = [
  'eligible_verified',
  'needs_verification',
  'stale_cost_estimate',
];

export const PROPOSAL_CATEGORIES = [
  'drainage_water',
  'accessibility_health',
  'street_lighting',
  'transit_safety',
  'public_space',
];

export const STALE_SOURCE_DAYS = 180;
export const MAX_BALLOT_SELECTIONS = 3;

export const EQUITY_WEIGHTS = {
  underservedReach: 0.35,
  accessibilityImpact: 0.30,
  publicSafetyNeed: 0.20,
  evidenceReliability: 0.15,
};

export const NOT_DETERMINATION_NOTICE =
  'Untimed educational practice only. Game scores, equity reflections, and simulated ballots are never a legal determination, scheme eligibility decision, or official municipal risk assessment.';

export const SYNTHETIC_SCENARIO_NOTICE =
  'All wards, proposals, resident voices, cost estimates, and ballot slips in this game are fictional synthetic examples. Never enter real Aadhaar numbers, PAN, OTPs, passwords, or bank/UPI details.';

const OVERCLAIM_PATTERNS = [
  /legal determination/i,
  /guaranteed approval/i,
  /100% compliant/i,
  /binding municipal order/i,
  /official engineering certification/i,
];

const SENSITIVE_INPUT_PATTERNS = [
  { code: 'AADHAAR_LIKE', label: '12-digit identity number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN_LIKE', label: 'PAN-format ID', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'OTP_OR_PIN', label: 'OTP or PIN', regex: /\b(?:otp|one[- ]time[- ]pass(?:word|code)|pin)\s*[:=#-]?\s*\d{4,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', label: 'credential or password', regex: /\b(?:password|passcode|secret|auth_token|bearer)\s*[:=]\s*\S+/i },
  {
    code: 'UPI_OR_CARD',
    label: 'bank card or UPI handle',
    regex: /\b(?:\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}|[a-z0-9._-]+@(?:upi|okicici|okhdfcbank|oksbi|okaxis|ybl|paytm))\b/i,
  },
  { code: 'JWT_TOKEN', label: 'auth token', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Localisation-ready message catalog (English base; additional locales can be registered cleanly).
 */
export const GAME_MESSAGE_CATALOG = {
  en: {
    pageTitle: 'Community Budget Assembly Game: Build a Participatory Ward Budget',
    plainPageTitle: 'Pick and Vote on Fictional Ward Budget Projects',
    untimedBadge: 'Untimed Practice · Non-Competitive',
    syntheticBadge: 'Synthetic Fictional Wards',
    stageScrutiny: 'Round 1: Scrutinise Proposal Evidence & Costs',
    stageAllocation: 'Round 2: Allocate Limited Funds & Equity',
    stageBranch: 'Round 3: Ward Assembly Branching Trade-Off',
    stageBallot: 'Round 4: Anonymous Ballot & Decision Log',
    stageDebrief: 'Assembly Reflection & Transparent Decision Log',
    consentPromptTitle: 'Optional Local Progress Save (Consent Required)',
    consentGrantBtn: 'Allow saving progress on this device',
    consentDeleteBtn: 'Delete saved progress & revoke consent',
    restartBtn: 'Restart Assembly',
    hintBtn: 'Show Round Hint',
    offlinePlayableNote:
      'Offline mode active: all synthetic ward budgets, anonymous practice ballots, and decision logs work locally without a connection.',
    staleBannerTitle: 'Stale or Unverified Reference Notice',
    anonymousBallotNotice:
      'Practice anonymous slip only: no login, Aadhaar, phone number, or personal identifier is recorded.',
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
 * Detects prohibited real identity numbers, OTPs, credentials, or financial details in text.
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
 * Computes age in days between two ISO YYYY-MM-DD dates.
 */
export function daysBetweenIsoDates(fromIso, toIso = '2026-12-18') {
  if (!ISO_DATE_REGEX.test(fromIso || '') || !ISO_DATE_REGEX.test(toIso || '')) return null;
  const start = Date.parse(`${fromIso}T00:00:00Z`);
  const end = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.floor((end - start) / 86400000);
}

/**
 * Evaluates verification status and staleness of rule sources in a scenario.
 */
export function evaluateSourceFreshness(
  ruleSources = [],
  referenceDate = '2026-12-18',
  staleDays = STALE_SOURCE_DAYS
) {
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
 * Lists unverified or stale scrutiny items in a scenario.
 */
export function getUnverifiedEvidenceItems(scenario) {
  const items = Array.isArray(scenario?.scrutinyItems) ? scenario.scrutinyItems : [];
  return items.filter((item) => item.verified !== true || item.isStale === true);
}

/**
 * Validates a scenario object against the reusable data-driven participatory budget schema.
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

  const sensitive = detectSensitiveInput(serialized);
  if (sensitive.hasSensitiveData) {
    errors.push(`Scenario contains prohibited sensitive pattern: ${sensitive.matches.map((m) => m.code).join(', ')}`);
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
    if (!ISO_DATE_REGEX.test(r?.effectiveDate || '')) {
      errors.push(`ruleSources[${idx}] requires YYYY-MM-DD effectiveDate.`);
    }
    if (!ISO_DATE_REGEX.test(r?.lastVerifiedOn || '')) {
      errors.push(`ruleSources[${idx}] requires YYYY-MM-DD lastVerifiedOn.`);
    }
  });

  const proposals = Array.isArray(scenario.proposals) ? scenario.proposals : [];
  if (proposals.length < 4) {
    errors.push('Scenario must include at least 4 fictional proposals.');
  }
  const proposalIds = new Set();
  proposals.forEach((p, idx) => {
    if (!p?.id || proposalIds.has(p.id)) errors.push(`proposals[${idx}] requires a unique id.`);
    proposalIds.add(p?.id);
    if (!PROPOSAL_CATEGORIES.includes(p?.category)) {
      errors.push(`proposals[${idx}] has invalid category: ${p?.category}`);
    }
    if (typeof p?.estimatedCostLakhs !== 'number' || p.estimatedCostLakhs <= 0) {
      errors.push(`proposals[${idx}] requires positive estimatedCostLakhs.`);
    }
    if (typeof p?.underservedReach !== 'number' || p.underservedReach < 1 || p.underservedReach > 5) {
      errors.push(`proposals[${idx}] underservedReach must be 1..5.`);
    }
    if (typeof p?.accessibilityImpact !== 'number' || p.accessibilityImpact < 1 || p.accessibilityImpact > 5) {
      errors.push(`proposals[${idx}] accessibilityImpact must be 1..5.`);
    }
    if (typeof p?.publicSafetyNeed !== 'number' || p.publicSafetyNeed < 1 || p.publicSafetyNeed > 5) {
      errors.push(`proposals[${idx}] publicSafetyNeed must be 1..5.`);
    }
    if (typeof p?.beneficiaryHouseholds !== 'number' || p.beneficiaryHouseholds <= 0) {
      errors.push(`proposals[${idx}] requires positive beneficiaryHouseholds.`);
    }
    if (!p?.ruleSourceId || !ruleIds.has(p.ruleSourceId)) {
      errors.push(`proposals[${idx}] references unknown ruleSourceId: ${p?.ruleSourceId}`);
    }
  });

  const scrutinyItems = Array.isArray(scenario.scrutinyItems) ? scenario.scrutinyItems : [];
  if (scrutinyItems.length < 3) {
    errors.push('Scenario must include at least 3 scrutinyItems.');
  }
  scrutinyItems.forEach((ev, idx) => {
    if (!ev?.id) errors.push(`scrutinyItems[${idx}] requires an id.`);
    if (!SCRUTINY_CLASSIFICATIONS.includes(ev?.expectedClassification)) {
      errors.push(`scrutinyItems[${idx}] has invalid expectedClassification: ${ev?.expectedClassification}`);
    }
    if (!ev?.ruleSourceId || !ruleIds.has(ev.ruleSourceId)) {
      errors.push(`scrutinyItems[${idx}] references unknown ruleSourceId: ${ev?.ruleSourceId}`);
    }
    if (!ev?.proposalId || !proposalIds.has(ev.proposalId)) {
      errors.push(`scrutinyItems[${idx}] references unknown proposalId: ${ev?.proposalId}`);
    }
  });

  const branchRules = Array.isArray(scenario.branchRules) ? scenario.branchRules : [];
  if (branchRules.length < 2) {
    errors.push('Scenario must include at least 2 branchRules.');
  }
  if (!branchRules.some((b) => b?.condition?.type === 'default')) {
    errors.push('Scenario branchRules must include a default fallback branch.');
  }
  branchRules.forEach((br, idx) => {
    if (!Array.isArray(br?.options) || br.options.length < 2) {
      errors.push(`branchRules[${idx}] must have at least 2 options.`);
    } else {
      br.options.forEach((opt, oIdx) => {
        if (!opt?.ruleSourceId || !ruleIds.has(opt.ruleSourceId)) {
          errors.push(`branchRules[${idx}].options[${oIdx}] references unknown ruleSourceId.`);
        }
      });
    }
  });

  if (!scenario.hints || typeof scenario.hints !== 'object') {
    errors.push('Scenario must provide data-driven hints.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an array of scenarios and reports per-scenario errors.
 */
export function validateAllScenarios(scenarios = []) {
  const results = scenarios.map((s) => ({
    id: s?.id || 'unknown',
    ...validateScenario(s),
  }));
  return {
    valid: results.every((r) => r.valid),
    results,
  };
}

/**
 * Computes a deterministic 0–100 Equity & Community Impact Score for a proposal.
 * Practice feedback only — never a legal or official procurement determination.
 */
export function computeProposalEquityScore(proposal) {
  if (!proposal) return 0;
  const reachNorm = ((proposal.underservedReach || 1) / 5) * 100;
  const accessNorm = ((proposal.accessibilityImpact || 1) / 5) * 100;
  const safetyNorm = ((proposal.publicSafetyNeed || 1) / 5) * 100;
  const evidenceScore = proposal.verified === true && proposal.costEstimateStale !== true ? 100 : 40;

  const raw =
    reachNorm * EQUITY_WEIGHTS.underservedReach +
    accessNorm * EQUITY_WEIGHTS.accessibilityImpact +
    safetyNorm * EQUITY_WEIGHTS.publicSafetyNeed +
    evidenceScore * EQUITY_WEIGHTS.evidenceReliability;

  return Math.round(raw);
}

/**
 * Computes a deterministic reference ordering and feasible funded set within budgetLakhs.
 */
export function computeReferenceAllocation(scenario) {
  const proposals = [...(scenario?.proposals || [])].map((p) => ({
    ...p,
    equityScore: computeProposalEquityScore(p),
  }));

  proposals.sort((a, b) => {
    if (b.equityScore !== a.equityScore) return b.equityScore - a.equityScore;
    if (a.estimatedCostLakhs !== b.estimatedCostLakhs) return a.estimatedCostLakhs - b.estimatedCostLakhs;
    return a.id.localeCompare(b.id);
  });

  let remaining = Number(scenario?.budgetLakhs || 0);
  const referenceFundedIds = [];
  for (const prop of proposals) {
    if (prop.verified === true && prop.costEstimateStale !== true && prop.estimatedCostLakhs <= remaining) {
      referenceFundedIds.push(prop.id);
      remaining -= prop.estimatedCostLakhs;
    }
  }

  return {
    orderedIds: proposals.map((p) => p.id),
    rankedProposals: proposals,
    referenceFundedIds,
    referenceRemainingLakhs: Number(remaining.toFixed(2)),
  };
}

/**
 * Evaluates Stage 1 (Proposal Evidence & Cost Scrutiny).
 */
export function evaluateScrutinyRound(scenario, classifications = {}) {
  const items = scenario?.scrutinyItems || [];
  const ruleMap = Object.fromEntries((scenario?.ruleSources || []).map((r) => [r.id, r]));
  let correctCount = 0;

  const breakdown = items.map((item) => {
    const chosen = classifications[item.id] || '';
    const isCorrect = chosen === item.expectedClassification;
    if (isCorrect) correctCount += 1;
    const rule = ruleMap[item.ruleSourceId] || null;
    return {
      id: item.id,
      proposalId: item.proposalId,
      title: item.title,
      chosen,
      expected: item.expectedClassification,
      isCorrect,
      explanation: item.explanation,
      ruleCitation: rule
        ? `${rule.title} (${rule.jurisdiction}, ${rule.sourceVersion}, effective ${rule.effectiveDate})`
        : item.ruleSourceId,
    };
  });

  const score = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;
  return {
    total: items.length,
    answeredCount: breakdown.filter((b) => Boolean(b.chosen)).length,
    correctCount,
    score,
    breakdown,
  };
}

/**
 * Moves a proposal in the keyboard-accessible priority list.
 */
export function moveProposalRank(order = [], fromIndex, delta) {
  const toIndex = fromIndex + delta;
  if (fromIndex < 0 || fromIndex >= order.length || toIndex < 0 || toIndex >= order.length) {
    return [...order];
  }
  const next = [...order];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

/**
 * Evaluates Stage 2 (Limited-Funds Budget Allocation & Equity Balance).
 */
export function computeBudgetAllocation(scenario, fundedIds = [], rankOrder = []) {
  const proposals = scenario?.proposals || [];
  const propMap = Object.fromEntries(proposals.map((p) => [p.id, p]));
  const selectedSet = new Set(fundedIds);
  const selectedProposals = fundedIds.map((id) => propMap[id]).filter(Boolean);

  const totalCostLakhs = selectedProposals.reduce((acc, p) => acc + p.estimatedCostLakhs, 0);
  const budgetLakhs = Number(scenario?.budgetLakhs || 0);
  const remainingLakhs = Number((budgetLakhs - totalCostLakhs).toFixed(2));
  const withinBudget = totalCostLakhs <= budgetLakhs;

  const totalBeneficiaries = selectedProposals.reduce((acc, p) => acc + (p.beneficiaryHouseholds || 0), 0);
  const avgEquityScore =
    selectedProposals.length > 0
      ? Math.round(
          selectedProposals.reduce((acc, p) => acc + computeProposalEquityScore(p), 0) / selectedProposals.length
        )
      : 0;

  const underservedFundedCount = selectedProposals.filter((p) => p.underservedReach >= 4).length;
  const accessibleFundedCount = selectedProposals.filter((p) => p.accessibilityImpact >= 4).length;
  const unverifiedOrStaleFunded = selectedProposals.filter(
    (p) => p.verified !== true || p.costEstimateStale === true
  );

  const ref = computeReferenceAllocation(scenario);
  const refSet = new Set(ref.referenceFundedIds);
  let overlapCount = 0;
  refSet.forEach((id) => {
    if (selectedSet.has(id)) overlapCount += 1;
  });

  // Evaluate priority rank alignment for top 2 highest-equity proposals
  const effectiveRank = rankOrder.length > 0 ? rankOrder : proposals.map((p) => p.id);
  const topEquityIds = ref.orderedIds.slice(0, 2);
  const rankBonus = topEquityIds.reduce((acc, id) => {
    const idx = effectiveRank.indexOf(id);
    return acc + (idx !== -1 && idx <= 2 ? 10 : 0);
  }, 0);

  let budgetScore = 0;
  if (selectedProposals.length > 0) {
    const overlapPct = refSet.size > 0 ? (overlapCount / refSet.size) * 55 : 35;
    const equityBonus = Math.min(20, Math.round((avgEquityScore / 100) * 20));
    const budgetBonus = withinBudget ? 15 : 0;
    const cautionPenalty = unverifiedOrStaleFunded.length * 10;
    budgetScore = Math.max(0, Math.min(100, Math.round(overlapPct + equityBonus + budgetBonus + rankBonus / 2 - cautionPenalty)));
  }

  return {
    budgetLakhs,
    totalCostLakhs,
    remainingLakhs,
    withinBudget,
    utilizationPct: budgetLakhs > 0 ? Math.min(150, Math.round((totalCostLakhs / budgetLakhs) * 100)) : 0,
    selectedCount: selectedProposals.length,
    selectedProposals,
    totalBeneficiaries,
    avgEquityScore,
    underservedFundedCount,
    accessibleFundedCount,
    unverifiedOrStaleFunded,
    referenceFundedIds: ref.referenceFundedIds,
    budgetScore,
  };
}

/**
 * Deterministic branching resolver for Stage 3 based on the player's Stage 2 allocation.
 */
export function resolveActiveBranch(scenario, fundedIds = []) {
  const rules = scenario?.branchRules || [];
  const fundedSet = new Set(fundedIds);
  const allocation = computeBudgetAllocation(scenario, fundedIds);

  for (const rule of rules) {
    const cond = rule.condition || {};
    if (cond.type === 'funded_unverified_or_stale' && allocation.unverifiedOrStaleFunded.length > 0) {
      return rule;
    }
    if (cond.type === 'missed_proposal' && cond.proposalId && !fundedSet.has(cond.proposalId)) {
      return rule;
    }
    if (cond.type === 'over_budget' && !allocation.withinBudget) {
      return rule;
    }
    if (
      cond.type === 'funded_all' &&
      Array.isArray(cond.proposalIds) &&
      cond.proposalIds.every((id) => fundedSet.has(id))
    ) {
      return rule;
    }
  }

  return rules.find((r) => r?.condition?.type === 'default') || rules[0] || null;
}

/**
 * Evaluates Stage 3 branching decision.
 */
export function evaluateBranchDecision(scenario, branchNode, selectedOptionId) {
  const options = branchNode?.options || [];
  const chosen = options.find((o) => o.id === selectedOptionId) || null;
  const ruleMap = Object.fromEntries((scenario?.ruleSources || []).map((r) => [r.id, r]));

  if (!chosen) {
    return {
      completed: false,
      score: 0,
      chosenOption: null,
      ruleSource: null,
    };
  }

  const ruleSource = ruleMap[chosen.ruleSourceId] || null;
  return {
    completed: true,
    score: Number(chosen.practicePoints || 0),
    chosenOption: chosen,
    ruleSource,
  };
}

/**
 * Generates a deterministic, anonymous, non-identifying practice ballot receipt code.
 * Never embeds user names, emails, or device identifiers.
 */
export function generateAnonymousBallotReceipt(scenarioId, ballotChoices = [], reasonTags = []) {
  const normalized = [...ballotChoices].sort().join('|');
  const tags = [...reasonTags].sort().join('|');
  const seed = `${scenarioId || 'ward'}::${normalized}::${tags}`;

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `ANON-SLIP-${hex}`;
}

/**
 * Evaluates Stage 4 Anonymous Ballot & Public Assembly Rationale.
 */
export function evaluateAnonymousBallot(
  scenario,
  ballotProposalIds = [],
  selectedReasonTags = [],
  rationaleText = ''
) {
  const sensitiveCheck = detectSensitiveInput(rationaleText);
  if (sensitiveCheck.hasSensitiveData) {
    return {
      valid: false,
      blockedBySensitiveGuard: true,
      sensitiveMatches: sensitiveCheck.matches,
      score: 0,
      receiptCode: '',
      selectedProposals: [],
    };
  }

  const propMap = Object.fromEntries((scenario?.proposals || []).map((p) => [p.id, p]));
  const uniqueIds = Array.from(new Set(ballotProposalIds)).filter((id) => propMap[id]).slice(0, MAX_BALLOT_SELECTIONS);
  const selectedProposals = uniqueIds.map((id) => propMap[id]);
  const hasBallot = selectedProposals.length > 0;
  const hasReasonTag = Array.isArray(selectedReasonTags) && selectedReasonTags.length > 0;
  const trimmedRationale = typeof rationaleText === 'string' ? rationaleText.trim() : '';

  const ballotPoints = hasBallot ? 40 : 0;
  const verifiedVoteBonus =
    selectedProposals.length > 0 && selectedProposals.every((p) => p.verified === true && p.costEstimateStale !== true)
      ? 20
      : selectedProposals.length > 0
        ? 10
        : 0;
  const tagPoints = Math.min(20, (selectedReasonTags?.length || 0) * 10);
  const rationalePoints = trimmedRationale.length >= 20 ? 20 : trimmedRationale.length >= 6 ? 10 : 0;

  return {
    valid: hasBallot && hasReasonTag,
    blockedBySensitiveGuard: false,
    sensitiveMatches: [],
    score: Math.min(100, ballotPoints + verifiedVoteBonus + tagPoints + rationalePoints),
    receiptCode: hasBallot ? generateAnonymousBallotReceipt(scenario?.id, uniqueIds, selectedReasonTags) : '',
    selectedProposals,
    reasonTagCount: selectedReasonTags?.length || 0,
    hasRationale: trimmedRationale.length >= 6,
  };
}

/**
 * Builds an inspectable, transparent decision log across all rounds with citations.
 */
export function buildTransparentDecisionLog(scenario, runState) {
  const scrutinyEval = evaluateScrutinyRound(scenario, runState?.scrutinyClassifications);
  const budgetEval = computeBudgetAllocation(scenario, runState?.fundedIds, runState?.rankOrder);
  const activeBranch = resolveActiveBranch(scenario, runState?.fundedIds);
  const branchEval = evaluateBranchDecision(scenario, activeBranch, runState?.branchOptionId);
  const ballotEval = evaluateAnonymousBallot(
    scenario,
    runState?.ballotChoices,
    runState?.selectedReasonTags,
    runState?.rationaleText
  );

  const ruleMap = Object.fromEntries((scenario?.ruleSources || []).map((r) => [r.id, r]));
  const evidenceMap = Object.fromEntries((scenario?.scrutinyItems || []).map((e) => [e.proposalId, e]));

  const entries = [
    {
      round: 1,
      stage: 'proposal-scrutiny',
      actionLabel: 'Proposal Evidence & Cost Scrutiny',
      summary: `Verified ${scrutinyEval.correctCount} of ${scrutinyEval.total} cost and evidence claims before assembly allocation.`,
      citations: scrutinyEval.breakdown.map((b) => b.ruleCitation),
      evidenceIds: scrutinyEval.breakdown.map((b) => b.id),
      nonBindingNote: 'Educational verification check only.',
    },
    {
      round: 2,
      stage: 'budget-allocation',
      actionLabel: 'Ward Fund Allocation & Equity Balancing',
      summary:
        budgetEval.selectedCount > 0
          ? `Allocated ₹${budgetEval.totalCostLakhs} Lakh of ₹${budgetEval.budgetLakhs} Lakh across ${budgetEval.selectedCount} proposals (avg equity index ${budgetEval.avgEquityScore}/100; ${budgetEval.totalBeneficiaries} fictional households reached).`
          : 'No proposals selected in draft allocation.',
      citations: budgetEval.selectedProposals.map((p) => {
        const r = ruleMap[p.ruleSourceId];
        return r ? `${p.title}: ${r.title} (${r.sourceVersion}, effective ${r.effectiveDate})` : p.title;
      }),
      evidenceIds: budgetEval.selectedProposals
        .map((p) => evidenceMap[p.id]?.id)
        .filter(Boolean),
      nonBindingNote: budgetEval.withinBudget
        ? 'Within fictional ward cap.'
        : 'Exceeds fictional ward cap — requires trimming or phasing.',
    },
    {
      round: 3,
      stage: 'branch-deliberation',
      actionLabel: 'Ward Assembly Branching Consequence',
      summary: branchEval.chosenOption
        ? `Selected "${branchEval.chosenOption.label}": ${branchEval.chosenOption.outcomeSummary}`
        : 'No branching trade-off selected yet.',
      citations: branchEval.ruleSource
        ? [
            `${branchEval.ruleSource.title} (${branchEval.ruleSource.jurisdiction}, ${branchEval.ruleSource.sourceVersion}, effective ${branchEval.ruleSource.effectiveDate})`,
          ]
        : [],
      evidenceIds: branchEval.chosenOption?.evidenceIds || [],
      nonBindingNote: 'Branching scenario simulation.',
    },
    {
      round: 4,
      stage: 'anonymous-ballot',
      actionLabel: 'Anonymous Practice Ballot & Rationale',
      summary: ballotEval.receiptCode
        ? `Cast anonymous practice ballot (${ballotEval.receiptCode}) for ${ballotEval.selectedProposals.map((p) => p.title).join(', ')}.`
        : 'Anonymous practice ballot not cast yet.',
      citations: ballotEval.selectedProposals.map((p) => {
        const r = ruleMap[p.ruleSourceId];
        return r ? `${r.title} (${r.sourceVersion})` : p.ruleSourceId;
      }),
      evidenceIds: [],
      nonBindingNote:
        'Anonymous slip uses zero personal data and simulates a non-binding advisory preference ballot.',
    },
  ];

  return entries;
}

/**
 * Computes complete untimed, non-competitive practice debrief with citations and decision log.
 */
export function computeCompleteDebrief(scenario, runState) {
  const scrutiny = evaluateScrutinyRound(scenario, runState?.scrutinyClassifications);
  const allocation = computeBudgetAllocation(scenario, runState?.fundedIds, runState?.rankOrder);
  const activeBranch = resolveActiveBranch(scenario, runState?.fundedIds);
  const branch = evaluateBranchDecision(scenario, activeBranch, runState?.branchOptionId);
  const ballot = evaluateAnonymousBallot(
    scenario,
    runState?.ballotChoices,
    runState?.selectedReasonTags,
    runState?.rationaleText
  );

  const practiceIndex = Math.round(
    scrutiny.score * 0.25 +
      allocation.budgetScore * 0.35 +
      branch.score * 0.20 +
      ballot.score * 0.20
  );

  const decisionLog = buildTransparentDecisionLog(scenario, runState);
  const freshnessReport = evaluateSourceFreshness(scenario?.ruleSources || []);
  const unverifiedItems = getUnverifiedEvidenceItems(scenario);

  const takeaways = [];
  if (scrutiny.correctCount === scrutiny.total) {
    takeaways.push('You flagged all unverified claims and stale cost estimates before voting on funds.');
  } else {
    takeaways.push(
      `Review ${scrutiny.total - scrutiny.correctCount} scrutiny item(s) where unverified claims or >180-day cost schedules could distort ward priorities.`
    );
  }

  if (!allocation.withinBudget) {
    takeaways.push(
      `Your draft exceeded the ₹${allocation.budgetLakhs} Lakh cap by ₹${Math.abs(allocation.remainingLakhs)} Lakh; real participatory budgets must fit within the approved ward ceiling.`
    );
  } else if (allocation.unverifiedOrStaleFunded.length > 0) {
    takeaways.push(
      `You included ${allocation.unverifiedOrStaleFunded.length} unverified or stale-cost proposal(s); requesting updated field estimates protects community funds.`
    );
  } else if (allocation.underservedFundedCount > 0 && allocation.accessibleFundedCount > 0) {
    takeaways.push(
      'Your budget balanced limited funds while reaching underserved pockets and accessibility needs.'
    );
  }

  if (branch.chosenOption) {
    takeaways.push(`Assembly trade-off (${branch.chosenOption.label}): ${branch.chosenOption.outcomeSummary}`);
  }

  if (ballot.receiptCode) {
    takeaways.push(
      `Anonymous slip ${ballot.receiptCode} recorded your preference without storing personal identity or credentials.`
    );
  }

  return {
    practiceIndex,
    scrutiny,
    allocation,
    branch,
    ballot,
    decisionLog,
    freshnessReport,
    unverifiedItems,
    takeaways,
    nonDeterminationNotice: NOT_DETERMINATION_NOTICE,
  };
}

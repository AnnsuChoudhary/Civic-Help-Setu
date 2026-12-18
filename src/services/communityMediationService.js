import {
  COMMUNITY_MEDIATION_SCENARIOS,
  DATA_VERSION,
  DEFAULT_SCORING_RUBRIC,
  MEDIATION_LEVELS,
  SCHEMA_VERSION,
  SCORING_DIMENSIONS,
  STALE_REFERENCE_DAYS,
  parseIsoDate,
  validateScenario,
} from '../data/communityMediationScenarios/index.js';

export {
  DATA_VERSION,
  DEFAULT_SCORING_RUBRIC,
  MEDIATION_LEVELS,
  SCHEMA_VERSION,
  SCORING_DIMENSIONS,
  STALE_REFERENCE_DAYS,
  validateScenario,
};

export const NOT_LIVE_NOTICE =
  'Untimed synthetic practice only: all neighbours, disputes, and case codes (SYN-MED-*) are fictional. Nothing here is sent to any government office or external server.';

export const EDUCATIONAL_DISCLAIMER =
  'Non-binding learning tool: practice scores and local agreement summaries never infer or decide scheme eligibility, witness credibility, legal outcomes, or personal risk.';

export const NON_INFERENCE_NOTICE =
  'Practice scores reflect facilitation process habits only—never eligibility, credibility, legal rights, or risk.';

const SENSITIVE_NOTE_PATTERNS = [
  {
    name: 'AADHAAR_NUMBER',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    message: 'Do not enter 12-digit Aadhaar or identity numbers in mediation notes.',
  },
  {
    name: 'PAN_NUMBER',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Do not enter PAN-format identity numbers in mediation notes.',
  },
  {
    name: 'CARD_OR_ACCOUNT_DIGITS',
    regex: /\b(?:\d[\s-]?){13,19}\b/,
    message: 'Do not enter bank account or card numbers in mediation notes.',
  },
  {
    name: 'OTP_PIN_CVV_DIGITS',
    regex: /\b(?:otp|pin|cvv)\b(?:\s+(?:is|number|code))?\s*[:=-]?\s*\d{3,}/i,
    message: 'Do not enter OTPs, PINs, or CVVs in mediation notes.',
  },
  {
    name: 'CREDENTIAL_SECRET',
    regex: /\b(?:password|passcode|secret\s*key|auth\s*token)\b(?:\s+is|\s*[:=-])\s*\S{3,}/i,
    message: 'Do not enter passwords or secret tokens in mediation notes.',
  },
  {
    name: 'JWT_TOKEN',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i,
    message: 'Do not enter authentication tokens in mediation notes.',
  },
  {
    name: 'RAW_BASE64_DOC',
    regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{60,}/i,
    message: 'Do not paste encoded document payloads into mediation notes.',
  },
];

/**
 * Sanitizes optional facilitator/agreement notes and rejects sensitive identity, financial, or credential data.
 */
export function sanitizeMediationNote(rawText) {
  if (rawText === null || rawText === undefined) {
    return { safe: true, sanitized: '', blockedReason: null, patternMatched: null };
  }
  const text = String(rawText).slice(0, 500);
  for (const rule of SENSITIVE_NOTE_PATTERNS) {
    if (rule.regex.test(text)) {
      return {
        safe: false,
        sanitized: '',
        blockedReason: rule.message,
        patternMatched: rule.name,
      };
    }
  }
  return {
    safe: true,
    sanitized: text.replace(/[\r\t]+/g, ' ').trim(),
    blockedReason: null,
    patternMatched: null,
  };
}

/**
 * Checks whether a reference is marked stale or exceeds the freshness threshold.
 */
export function isReferenceStale(ref, now = new Date(), maxAgeDays = STALE_REFERENCE_DAYS) {
  if (!ref || typeof ref !== 'object') return true;
  if (ref.verificationStatus === 'stale') return true;
  const checkedDate = parseIsoDate(ref.checkedOn);
  if (!checkedDate) return true;
  const diffDays = (now.getTime() - checkedDate.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > maxAgeDays;
}

/**
 * Checks whether a cited reference or circular is marked unverified or lacks verified provenance fields.
 */
export function isReferenceUnverified(ref) {
  if (!ref || typeof ref !== 'object') return true;
  if (ref.verificationStatus === 'unverified') return true;
  if (ref.verificationStatus !== 'verified' && ref.verificationStatus !== 'stale') return true;
  if (!ref.url || typeof ref.url !== 'string' || !ref.url.startsWith('https://')) return true;
  if (!parseIsoDate(ref.effectiveDate) || !parseIsoDate(ref.checkedOn)) return true;
  if (!ref.jurisdiction || !ref.sourceVersion) return true;
  return false;
}

/**
 * Summarizes verification and freshness health across all scenario references.
 */
export function summarizeSourceHealth(scenario, now = new Date()) {
  const refs = Array.isArray(scenario?.references) ? scenario.references : [];
  const staleRefs = [];
  const unverifiedRefs = [];
  let verifiedFreshCount = 0;

  for (const ref of refs) {
    const unverified = isReferenceUnverified(ref);
    const stale = isReferenceStale(ref, now);
    if (unverified) {
      unverifiedRefs.push(ref);
    } else if (stale) {
      staleRefs.push(ref);
    } else {
      verifiedFreshCount += 1;
    }
  }

  return {
    total: refs.length,
    verifiedFreshCount,
    staleCount: staleRefs.length,
    unverifiedCount: unverifiedRefs.length,
    staleRefs,
    unverifiedRefs,
    hasWarnings: staleRefs.length > 0 || unverifiedRefs.length > 0 || refs.length === 0,
  };
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.references) ? scenario.references : [];
  const dates = refs
    .filter((r) => !isReferenceUnverified(r))
    .map((r) => r.checkedOn)
    .filter((d) => Boolean(parseIsoDate(d)))
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : scenario?.effectiveDate || 'Unknown';
}

export function loadMediationScenarios(scenarios = COMMUNITY_MEDIATION_SCENARIOS) {
  if (!Array.isArray(scenarios)) return [];
  return scenarios.filter((sc) => validateScenario(sc).valid);
}

export function findMediationScenario(slug, scenarios = COMMUNITY_MEDIATION_SCENARIOS) {
  if (!slug || !Array.isArray(scenarios)) return null;
  return scenarios.find((sc) => sc.slug === slug) || null;
}

export function getStageById(scenario, stageId) {
  if (!scenario?.stages || !stageId) return null;
  return scenario.stages[stageId] || null;
}

function toggleListMember(list, itemId) {
  if (!itemId) return list;
  return list.includes(itemId) ? list.filter((id) => id !== itemId) : [...list, itemId];
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Creates a fresh deterministic untimed session state for a mediation scenario.
 */
export function createSessionState(scenario) {
  return {
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario?.dataVersion || DATA_VERSION,
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
    untimedMode: true,
    currentStageId: scenario.startStageId,
    visitedStageIds: [scenario.startStageId],
    confirmedGroundRuleIds: [],
    selectedAccessibilityIds: [],
    activatedSafeguardIds: [],
    turnIndex: 0,
    hintsUsedByStage: {},
    pendingChoice: null,
    decisionHistory: [],
    selectedClauseIds: [],
    agreementNote: '',
    completed: false,
    updatedAt: todayIso(),
  };
}

export function toggleGroundRule(scenario, state, ruleId) {
  if (!scenario || !state || !ruleId) return state;
  const exists = (scenario.groundRules || []).some((r) => r.id === ruleId);
  if (!exists) return state;
  return {
    ...state,
    confirmedGroundRuleIds: toggleListMember(state.confirmedGroundRuleIds || [], ruleId),
    updatedAt: todayIso(),
  };
}

export function toggleAccessibilityAccommodation(scenario, state, accId) {
  if (!scenario || !state || !accId) return state;
  const exists = (scenario.accessibilityAccommodations || []).some((a) => a.id === accId);
  if (!exists) return state;
  return {
    ...state,
    selectedAccessibilityIds: toggleListMember(state.selectedAccessibilityIds || [], accId),
    updatedAt: todayIso(),
  };
}

export function togglePowerSafeguard(scenario, state, safeguardId) {
  if (!scenario || !state || !safeguardId) return state;
  const exists = (scenario.powerImbalanceSafeguards || []).some((s) => s.id === safeguardId);
  if (!exists) return state;
  return {
    ...state,
    activatedSafeguardIds: toggleListMember(state.activatedSafeguardIds || [], safeguardId),
    updatedAt: todayIso(),
  };
}

export function advanceTurnSpeaker(scenario, state) {
  if (!scenario || !state) return state;
  const totalParties = Array.isArray(scenario.parties) ? scenario.parties.length : 0;
  if (totalParties === 0) return state;
  return {
    ...state,
    turnIndex: ((Number(state.turnIndex) || 0) + 1) % totalParties,
    updatedAt: todayIso(),
  };
}

export function revealHint(scenario, state) {
  const stage = getStageById(scenario, state?.currentStageId);
  if (!stage || !Array.isArray(stage.hints) || stage.hints.length === 0) return state;
  const used = state.hintsUsedByStage?.[stage.id] || 0;
  if (used >= stage.hints.length) return state;
  return {
    ...state,
    hintsUsedByStage: {
      ...(state.hintsUsedByStage || {}),
      [stage.id]: used + 1,
    },
    updatedAt: todayIso(),
  };
}

/**
 * Applies a branching mediation decision and attaches deterministic scoring impact,
 * reasoning, evidence points, and provenance citations.
 */
export function applyMediationDecision(scenario, state, optionId) {
  if (!scenario || !state || state.completed) return state;
  const stage = getStageById(scenario, state.currentStageId);
  if (!stage || stage.kind === 'terminal') return state;
  if (state.pendingChoice && state.pendingChoice.stageId === stage.id) {
    return state;
  }

  const option = (stage.options || []).find((opt) => opt.id === optionId);
  if (!option) return state;

  const rubricImpact = { ...(option.rubricImpact || {}) };
  const pointsAwarded = Object.values(rubricImpact).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const entry = {
    stageId: stage.id,
    stageTitle: stage.title,
    plainLanguageStageTitle: stage.plainLanguageTitle,
    stageKind: stage.kind,
    phase: stage.phase || 'mediation',
    optionId: option.id,
    optionLabel: option.label,
    plainLanguageOptionLabel: option.plainLanguageLabel,
    isRecommended: Boolean(option.isRecommended),
    nextStageId: option.nextStageId,
    rubricImpact,
    pointsAwarded,
    reasoning: option.reasoning,
    plainLanguageReasoning: option.plainLanguageReasoning,
    evidencePoints: [...(option.evidencePoints || [])],
    plainLanguageEvidencePoints: [...(option.plainLanguageEvidencePoints || [])],
    citationIds: [...(option.citationIds || [])],
  };

  return {
    ...state,
    pendingChoice: entry,
    decisionHistory: [...(state.decisionHistory || []), entry],
    updatedAt: todayIso(),
  };
}

export function advanceStage(scenario, state) {
  if (!scenario || !state?.pendingChoice) return state;
  const nextStage = getStageById(scenario, state.pendingChoice.nextStageId);
  if (!nextStage) return state;

  const visited = state.visitedStageIds.includes(nextStage.id)
    ? state.visitedStageIds
    : [...state.visitedStageIds, nextStage.id];

  const isTerminal = nextStage.kind === 'terminal';
  const existingClauses = state.selectedClauseIds || [];
  const defaultBalancedClauses =
    isTerminal && existingClauses.length === 0
      ? (scenario.agreementTemplate?.candidateClauses || [])
          .filter((c) => c.isBalanced)
          .map((c) => c.id)
      : existingClauses;

  return {
    ...state,
    currentStageId: nextStage.id,
    visitedStageIds: visited,
    pendingChoice: null,
    selectedClauseIds: defaultBalancedClauses,
    completed: isTerminal,
    updatedAt: todayIso(),
  };
}

export function toggleAgreementClause(scenario, state, clauseId) {
  if (!scenario || !state || !clauseId) return state;
  const exists = (scenario.agreementTemplate?.candidateClauses || []).some((c) => c.id === clauseId);
  if (!exists) return state;
  return {
    ...state,
    selectedClauseIds: toggleListMember(state.selectedClauseIds || [], clauseId),
    updatedAt: todayIso(),
  };
}

export function updateAgreementNote(state, rawNote) {
  const check = sanitizeMediationNote(rawNote);
  if (!check.safe) {
    return { state, accepted: false, blockedReason: check.blockedReason };
  }
  return {
    state: {
      ...state,
      agreementNote: check.sanitized,
      updatedAt: todayIso(),
    },
    accepted: true,
    blockedReason: null,
  };
}

export function restartSession(scenario) {
  return createSessionState(scenario);
}

/**
 * Deterministic scoring calculation & non-competitive learning feedback.
 * Explicitly sets non-inference flags to false.
 */
export function computeMediationFeedback(scenario, state) {
  const rubric = scenario?.scoringRubric || DEFAULT_SCORING_RUBRIC;
  const dimensionsMeta = rubric.dimensions || SCORING_DIMENSIONS;
  const history = Array.isArray(state?.decisionHistory) ? state.decisionHistory : [];

  const rawByDimension = {};
  for (const dimKey of Object.keys(dimensionsMeta)) {
    rawByDimension[dimKey] = 0;
  }

  for (const entry of history) {
    const impact = entry?.rubricImpact || {};
    for (const [dimKey, delta] of Object.entries(impact)) {
      if (Object.prototype.hasOwnProperty.call(rawByDimension, dimKey)) {
        rawByDimension[dimKey] += Number(delta) || 0;
      }
    }
  }

  const dimensionBreakdown = Object.entries(dimensionsMeta).map(([key, meta]) => {
    const capped = Math.max(0, Math.min(meta.maxPoints, rawByDimension[key] || 0));
    return {
      id: key,
      label: meta.label,
      plainLanguageLabel: meta.plainLanguageLabel,
      score: capped,
      maxPoints: meta.maxPoints,
      percent: Math.round((capped / meta.maxPoints) * 100),
      description: meta.description,
    };
  });

  const totalScore = dimensionBreakdown.reduce((sum, d) => sum + d.score, 0);
  const maxScore = dimensionBreakdown.reduce((sum, d) => sum + d.maxPoints, 0) || 100;
  const scorePercent = Math.round((totalScore / maxScore) * 100);

  const bands = [...(rubric.nonCompetitiveBands || DEFAULT_SCORING_RUBRIC.nonCompetitiveBands)].sort(
    (a, b) => b.minPercent - a.minPercent
  );
  const matchedBand = bands.find((b) => scorePercent >= b.minPercent) || bands[bands.length - 1];

  const stages = Object.values(scenario?.stages || {});
  const mainStepsTotal = stages.filter((st) => st.kind === 'decision').length || 1;
  const mainDecisions = history.filter((h) => h.stageKind === 'decision');
  const recommendedCount = mainDecisions.filter((h) => h.isRecommended).length;
  const detoursExplored = history.filter((h) => h.stageKind === 'detour').length;
  const hintsRevealedCount = Object.values(state?.hintsUsedByStage || {}).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );

  return {
    // Non-inference guarantees
    isLegalDetermination: false,
    isEligibilityDecision: false,
    isCredibilityScore: false,
    isRiskAssessment: false,
    nonCompetitive: true,
    untimed: true,
    completed: Boolean(state?.completed),
    totalScore,
    maxScore,
    scorePercent,
    dimensionBreakdown,
    bandId: matchedBand.id,
    bandLabel: matchedBand.label,
    plainLanguageBandLabel: matchedBand.plainLanguageLabel,
    bandGuidance: matchedBand.guidance,
    mainStepsTotal,
    recommendedCount,
    detoursExplored,
    hintsRevealedCount,
    groundRulesConfirmedCount: (state?.confirmedGroundRuleIds || []).length,
    groundRulesTotal: (scenario?.groundRules || []).length,
    accommodationsActiveCount: (state?.selectedAccessibilityIds || []).length,
    accommodationsTotal: (scenario?.accessibilityAccommodations || []).length,
    safeguardsActivatedCount: (state?.activatedSafeguardIds || []).length,
    safeguardsTotal: (scenario?.powerImbalanceSafeguards || []).length,
    scoredDecisions: history,
  };
}

/**
 * Builds the structured non-binding local agreement summary object from scenario + session state.
 */
export function buildNonBindingAgreementSummary(scenario, state) {
  const template = scenario?.agreementTemplate || {};
  const selectedIds = new Set(state?.selectedClauseIds || []);
  const allClauses = Array.isArray(template.candidateClauses) ? template.candidateClauses : [];
  const selectedClauses = allClauses.filter((c) => selectedIds.has(c.id));
  const flaggedUnbalancedClauses = selectedClauses.filter((c) => !c.isBalanced);

  const confirmedGroundRules = (scenario?.groundRules || []).filter((r) =>
    (state?.confirmedGroundRuleIds || []).includes(r.id)
  );
  const activeAccommodations = (scenario?.accessibilityAccommodations || []).filter((a) =>
    (state?.selectedAccessibilityIds || []).includes(a.id)
  );
  const activeSafeguards = (scenario?.powerImbalanceSafeguards || []).filter((s) =>
    (state?.activatedSafeguardIds || []).includes(s.id)
  );

  return {
    isBinding: false,
    isLegalOrder: false,
    caseCode: scenario?.fictionalProfile?.caseCode || scenario?.slug,
    title: template.title || `${scenario?.title} — Non-Binding Summary`,
    plainLanguageTitle: template.plainLanguageTitle || `${scenario?.plainLanguageTitle} — Voluntary Plan`,
    nonBindingNotice: template.nonBindingNotice,
    plainLanguageNonBindingNotice: template.plainLanguageNonBindingNotice,
    nonInferenceNotice: NON_INFERENCE_NOTICE,
    jurisdiction: scenario?.jurisdiction,
    effectiveDate: scenario?.effectiveDate,
    sourceVersion: scenario?.sourceVersion,
    parties: scenario?.parties || [],
    confirmedGroundRules,
    activeAccommodations,
    activeSafeguards,
    selectedClauses,
    hasUnbalancedClauses: flaggedUnbalancedClauses.length > 0,
    flaggedUnbalancedClauses,
    reviewWindowDays: template.reviewWindowDays || 14,
    escalationChannels: template.defaultEscalationChannels || [],
    agreementNote: state?.agreementNote || '',
  };
}

/**
 * Generates a plain-text, PII-free non-binding agreement summary for copy/review.
 */
export function buildPlainTextAgreementSummary(scenario, state) {
  const summary = buildNonBindingAgreementSummary(scenario, state);
  const feedback = computeMediationFeedback(scenario, state);

  const lines = [
    `Civic Help Setu — Community Mediation Practice Arena`,
    `${summary.title} (${summary.caseCode})`,
    `Status: ${feedback.completed ? 'Completed' : 'In Progress'} | Untimed Practice | Non-Binding`,
    ``,
    `NON-BINDING NOTICE: ${summary.nonBindingNotice}`,
    `BOUNDARY: ${EDUCATIONAL_DISCLAIMER}`,
    ``,
    `Jurisdiction: ${summary.jurisdiction}`,
    `Source Version: ${summary.sourceVersion} | Effective Date: ${summary.effectiveDate}`,
    ``,
    `Process Reflection Score: ${feedback.totalScore}/${feedback.maxScore} (${feedback.scorePercent}%) — ${feedback.bandLabel}`,
    `Agreed Voluntary Clauses:`,
    ...(summary.selectedClauses.length > 0
      ? summary.selectedClauses.map(
          (c, idx) => `${idx + 1}. ${c.text} [Owner: ${c.ownerRole}; Timeline: ${c.timelineLabel}]`
        )
      : ['(No voluntary clauses selected yet)']),
    ``,
    `Review Check-In: Within ${summary.reviewWindowDays} days`,
    `Formal Statutory / Mediation Referral Options:`,
    ...summary.escalationChannels.map((ch) => `- ${ch}`),
    ...(summary.agreementNote ? [``, `Facilitator Note: ${summary.agreementNote}`] : []),
  ];

  return lines.join('\n');
}

/**
 * Migrates and validates persisted session payloads across schema/data versions.
 * Supports upgrading v0.x snapshots and rejecting incompatible/malformed payloads.
 */
export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object' || !scenario) return null;
  if (raw.scenarioId !== scenario.id) return null;

  const base = createSessionState(scenario);
  const validStageId = getStageById(scenario, raw.currentStageId) ? raw.currentStageId : base.currentStageId;
  const visitedStageIds = Array.isArray(raw.visitedStageIds)
    ? raw.visitedStageIds.filter((id) => Boolean(getStageById(scenario, id)))
    : base.visitedStageIds;

  const groundRuleIds = new Set((scenario.groundRules || []).map((g) => g.id));
  const accIds = new Set((scenario.accessibilityAccommodations || []).map((a) => a.id));
  const safeguardIds = new Set((scenario.powerImbalanceSafeguards || []).map((s) => s.id));
  const clauseIds = new Set((scenario.agreementTemplate?.candidateClauses || []).map((c) => c.id));

  const confirmedGroundRuleIds = Array.isArray(raw.confirmedGroundRuleIds)
    ? raw.confirmedGroundRuleIds.filter((id) => groundRuleIds.has(id))
    : [];
  const selectedAccessibilityIds = Array.isArray(raw.selectedAccessibilityIds)
    ? raw.selectedAccessibilityIds.filter((id) => accIds.has(id))
    : [];
  const activatedSafeguardIds = Array.isArray(raw.activatedSafeguardIds)
    ? raw.activatedSafeguardIds.filter((id) => safeguardIds.has(id))
    : [];
  const selectedClauseIds = Array.isArray(raw.selectedClauseIds)
    ? raw.selectedClauseIds.filter((id) => clauseIds.has(id))
    : [];

  const noteCheck = sanitizeMediationNote(raw.agreementNote || raw.reflectionNote || '');
  const partiesLen = (scenario.parties || []).length || 1;
  const rawTurnIndex = Number(raw.turnIndex);
  const turnIndex = Number.isInteger(rawTurnIndex) && rawTurnIndex >= 0 ? rawTurnIndex % partiesLen : 0;

  return {
    ...base,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario.dataVersion || DATA_VERSION,
    currentStageId: validStageId,
    visitedStageIds: visitedStageIds.length > 0 ? visitedStageIds : base.visitedStageIds,
    confirmedGroundRuleIds,
    selectedAccessibilityIds,
    activatedSafeguardIds,
    turnIndex,
    hintsUsedByStage:
      raw.hintsUsedByStage && typeof raw.hintsUsedByStage === 'object' ? raw.hintsUsedByStage : {},
    pendingChoice:
      raw.pendingChoice &&
      typeof raw.pendingChoice === 'object' &&
      getStageById(scenario, raw.pendingChoice.stageId)
        ? raw.pendingChoice
        : null,
    decisionHistory: Array.isArray(raw.decisionHistory) ? raw.decisionHistory : [],
    selectedClauseIds,
    agreementNote: noteCheck.safe ? noteCheck.sanitized : '',
    completed: Boolean(raw.completed && getStageById(scenario, validStageId)?.kind === 'terminal'),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };
}

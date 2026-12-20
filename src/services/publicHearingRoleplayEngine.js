/**
 * @file publicHearingRoleplayEngine.js
 * @description Pure, deterministic multi-role simulation, evidence-submission, and
 * fairness scoring engine for the Public Hearing Roleplay Studio (#3536).
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
  SIMULATOR_MODES,
  STAKEHOLDER_DIMENSIONS,
  STAKEHOLDER_ROLES_META,
  STAKEHOLDER_ROLE_IDS,
  evaluateSourceProvenance,
} from '../data/publicHearingRoleplaySchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Roleplay Only: Scores reflect synthetic multi-stakeholder fairness under explicit assumptions. Gameplay never determines real legal eligibility, entitlement, risk, credibility, or binding municipal orders.';

export function clampMetric(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getOrderedLevels(pack) {
  return [...(pack?.levels || [])].sort((a, b) => a.order - b.order);
}

export function getLevelById(pack, levelId) {
  if (!pack || !Array.isArray(pack.levels)) return null;
  return pack.levels.find((lvl) => lvl.id === levelId) || null;
}

export function getNodeById(level, nodeId) {
  if (!level || !Array.isArray(level.nodes)) return null;
  return level.nodes.find((node) => node.id === nodeId) || null;
}

export function getDefaultAvailableScenarioId(pack) {
  const entries = Object.values(pack?.scenarios || {});
  const available = entries.find((s) => s?.availability === 'available');
  return available?.id || entries[0]?.id || 'WARD-MARKET-PLAZA-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of STAKEHOLDER_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    residentVoice: 50,
    officialCompliance: 50,
    disabilityAccess: 42,
    vendorLivelihood: 44,
    environmentalStewardship: 46,
  };
}

/**
 * Computes deterministic multi-stakeholder fairness metrics, equity floor,
 * spread, and evidence grounding score from current state.
 */
export function computeFairnessSummary({ pack, session, referenceDate = new Date() } = {}) {
  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.scenarioId);
  const values = STAKEHOLDER_DIMENSIONS.map((dim) => clampMetric(metrics[dim] ?? 0));
  const overallFairnessIndex = Math.round(
    values.reduce((sum, v) => sum + v, 0) / STAKEHOLDER_DIMENSIONS.length
  );
  const equityFloor = Math.min(...values);
  const equityCeiling = Math.max(...values);
  const equitySpread = equityCeiling - equityFloor;

  const scenario = pack?.scenarios?.[session?.scenarioId];
  const catalog = Array.isArray(scenario?.evidenceCatalog) ? scenario.evidenceCatalog : [];
  const submittedIds = session?.submittedEvidenceIds || [];

  let verifiedEvidenceCount = 0;
  let flaggedEvidenceCount = 0;
  let evidenceBonusPoints = 0;

  const submittedEvidenceItems = submittedIds
    .map((id) => catalog.find((item) => item.id === id))
    .filter(Boolean)
    .map((item) => {
      const source = pack?.sources?.[item.sourceId] || null;
      const provenance = evaluateSourceProvenance(
        source,
        referenceDate,
        DEFAULT_STALE_AFTER_DAYS
      );
      if (provenance.isVerifiedOfficial && !provenance.isStale) {
        verifiedEvidenceCount += 1;
      } else {
        flaggedEvidenceCount += 1;
      }
      evidenceBonusPoints += item.fairnessBonus || 0;
      return {
        ...item,
        source,
        provenance,
      };
    });

  const evidenceGroundingScore = clampMetric(50 + evidenceBonusPoints);

  let fairnessBand = 'Partial Compromise';
  if (overallFairnessIndex >= 75 && equityFloor >= 65 && flaggedEvidenceCount === 0) {
    fairnessBand = 'Balanced Inclusive Consensus';
  } else if (equityFloor < 45 || overallFairnessIndex < 55) {
    fairnessBand = 'Stakeholder Imbalance Risk';
  }

  return {
    illustrativeOnly: true,
    overallFairnessIndex,
    equityFloor,
    equityCeiling,
    equitySpread,
    evidenceGroundingScore,
    verifiedEvidenceCount,
    flaggedEvidenceCount,
    submittedEvidenceCount: submittedEvidenceItems.length,
    submittedEvidenceItems,
    fairnessBand,
  };
}

export function createRoleplaySession({
  pack,
  scenarioId = null,
  selectedRoleId = 'resident',
  mode = SIMULATOR_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);

  const resolvedRole = STAKEHOLDER_ROLE_IDS.includes(selectedRoleId)
    ? selectedRoleId
    : 'resident';

  return {
    schemaVersion: pack?.schemaVersion || PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
    packId: pack?.id || 'public-hearing-roleplay-studio-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    selectedRoleId: resolvedRole,
    mode: Object.values(SIMULATOR_MODES).includes(mode)
      ? mode
      : SIMULATOR_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || '',
    metrics: resolveBaselineMetrics(pack, resolvedScenarioId),
    submittedEvidenceIds: [],
    score: 0,
    maxPossibleScore: 0,
    completedLevelIds: [],
    revealedHintIds: [],
    history: [],
    lastDecision: null,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function selectPlayerRole({ session, roleId }) {
  if (!session || !STAKEHOLDER_ROLE_IDS.includes(roleId)) return session;
  return {
    ...session,
    selectedRoleId: roleId,
  };
}

export function toggleEvidenceSubmission({ pack, session, evidenceId }) {
  if (!pack || !session || !evidenceId) return session;
  const scenario = pack.scenarios?.[session.scenarioId];
  if (!scenario || scenario.availability === 'unavailable') return session;

  const existsInCatalog = (scenario.evidenceCatalog || []).some(
    (item) => item.id === evidenceId
  );
  if (!existsInCatalog) return session;

  const currentIds = session.submittedEvidenceIds || [];
  const nextIds = currentIds.includes(evidenceId)
    ? currentIds.filter((id) => id !== evidenceId)
    : [...currentIds, evidenceId];

  return {
    ...session,
    submittedEvidenceIds: nextIds,
  };
}

export function applyDecision({ pack, session, optionId, referenceDate = new Date() }) {
  if (!pack || !session) return session;
  const scenario = pack.scenarios?.[session.scenarioId];
  if (scenario?.availability === 'unavailable') return session;

  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node || node.isTerminal) {
    return session;
  }

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) return session;

  if (session.history.some((entry) => entry.levelId === level.id && entry.nodeId === node.id)) {
    return session;
  }

  const maxNodePoints = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0)),
    pack.scoringRubric?.maxPointsPerDecision || 25
  );

  const nextMetrics = {};
  const appliedDeltas = {};
  for (const dim of STAKEHOLDER_DIMENSIONS) {
    const before = clampMetric(session.metrics?.[dim] ?? 0);
    const delta = chosen.metricDeltas?.[dim] ?? 0;
    const after = clampMetric(before + delta);
    nextMetrics[dim] = after;
    appliedDeltas[dim] = after - before;
  }

  const nextNodeId = chosen.nextNodeId ?? null;
  const nextNode = nextNodeId ? getNodeById(level, nextNodeId) : null;
  const reachedTerminal = nextNodeId === null || Boolean(nextNode?.isTerminal);

  const completedLevelIds =
    reachedTerminal && !session.completedLevelIds.includes(level.id)
      ? [...session.completedLevelIds, level.id]
      : [...session.completedLevelIds];

  const evidenceSources = (chosen.evidenceSourceIds || [])
    .map((id) => {
      const src = pack.sources?.[id];
      return src
        ? {
            ...src,
            provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
          }
        : null;
    })
    .filter(Boolean);

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || null;
  const preferredEvidenceSources = (preferredOption?.evidenceSourceIds || [])
    .map((id) => {
      const src = pack.sources?.[id];
      return src
        ? {
            ...src,
            provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
          }
        : null;
    })
    .filter(Boolean);

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: chosen.id,
    optionLabel: chosen.label,
    outcomeKind: chosen.outcomeKind,
    outcomeClause: chosen.outcomeClause,
    pointsEarned: chosen.points,
    maxNodePoints,
    metricDeltas: appliedDeltas,
    reasoning: chosen.reasoning,
    evidenceSourceIds: [...(chosen.evidenceSourceIds || [])],
    evidenceSources,
    chosenWasPreferred: chosen.id === node.preferredOptionId,
    preferredOptionId: node.preferredOptionId,
    preferredOptionLabel: preferredOption?.label || null,
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    preferredEvidenceSources,
  };

  return {
    ...session,
    currentNodeId: nextNodeId || node.id,
    metrics: nextMetrics,
    score: session.score + chosen.points,
    maxPossibleScore: session.maxPossibleScore + maxNodePoints,
    completedLevelIds,
    history: [...session.history, decisionRecord],
    lastDecision: decisionRecord,
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session) return session;
  const ordered = getOrderedLevels(pack);
  const currentIdx = ordered.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIdx === -1 || currentIdx >= ordered.length - 1) {
    return session;
  }
  const nextLevel = ordered[currentIdx + 1];
  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    lastDecision: null,
  };
}

/**
 * Deterministically restarts only the active stage by replaying prior-stage decisions
 * onto the scenario's baseline metrics.
 */
export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const filteredHistory = session.history.filter(
    (entry) => entry.levelId !== level.id
  );
  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const recomputedMetrics = { ...baseline };
  let recomputedScore = 0;
  let recomputedMax = 0;

  for (const entry of filteredHistory) {
    for (const dim of STAKEHOLDER_DIMENSIONS) {
      recomputedMetrics[dim] = clampMetric(
        recomputedMetrics[dim] + (entry.metricDeltas?.[dim] ?? 0)
      );
    }
    recomputedScore += entry.pointsEarned || 0;
    recomputedMax += entry.maxNodePoints || 0;
  }

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    metrics: recomputedMetrics,
    score: recomputedScore,
    maxPossibleScore: recomputedMax,
    completedLevelIds: session.completedLevelIds.filter((id) => id !== level.id),
    history: filteredHistory,
    lastDecision: null,
  };
}

export function revealHint({ session, hintId }) {
  if (!session || !hintId) return session;
  if (session.revealedHintIds.includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...session.revealedHintIds, hintId],
  };
}

export function switchScenario({ pack, session, scenarioId, referenceDate = new Date() }) {
  return createRoleplaySession({
    pack,
    scenarioId,
    selectedRoleId: session?.selectedRoleId || 'resident',
    mode: session?.mode || SIMULATOR_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function switchMode({ session, mode }) {
  if (!session) return session;
  const nextMode = Object.values(SIMULATOR_MODES).includes(mode)
    ? mode
    : SIMULATOR_MODES.PRACTICE_UNTIMED;
  return {
    ...session,
    mode: nextMode,
    untimed: true,
    competitiveRanking: false,
  };
}

export function isSimulationComplete(pack, session) {
  const ordered = getOrderedLevels(pack);
  if (ordered.length === 0 || !session) return false;
  return ordered.every((lvl) => session.completedLevelIds.includes(lvl.id));
}

export function getPackProvenanceSummary(
  pack,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  const sources = Object.values(pack?.sources || {});
  const evaluated = sources.map((source) => ({
    source,
    provenance: evaluateSourceProvenance(source, referenceDate, staleAfterDays),
  }));

  const verifiedOfficial = evaluated.filter((item) => item.provenance.isVerifiedOfficial);
  const unverifiedInputs = evaluated.filter((item) => item.provenance.isUnverified);
  const staleOfficial = verifiedOfficial.filter((item) => item.provenance.isStale);

  return {
    totalCount: evaluated.length,
    verifiedOfficial,
    unverifiedInputs,
    staleOfficial,
    hasFlaggedSources: unverifiedInputs.length > 0 || staleOfficial.length > 0,
  };
}

/**
 * Generates a structured Documented Community Outcome Record for the debrief screen
 * and optional plain-text/Markdown export. Strictly marked educational & non-binding.
 */
export function getDocumentedOutcomeRecord({
  pack,
  session,
  referenceDate = new Date(),
} = {}) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const fairness = computeFairnessSummary({ pack, session, referenceDate });
  const roleMeta =
    STAKEHOLDER_ROLES_META[session?.selectedRoleId] || STAKEHOLDER_ROLES_META.resident;

  const agreedClauses = (session?.history || []).map((entry, idx) => ({
    index: idx + 1,
    levelId: entry.levelId,
    nodeId: entry.nodeId,
    outcomeKind: entry.outcomeKind,
    clause: entry.outcomeClause,
    evidenceSourceIds: entry.evidenceSourceIds || [],
  }));

  return {
    recordType: 'SYNTHETIC_PUBLIC_HEARING_OUTCOME',
    educationalOnly: true,
    nonBinding: true,
    scenarioId: session?.scenarioId || '',
    proposalCode: scenario?.proposalBrief?.proposalCode || 'SYNTH-DRAFT',
    jurisdiction: scenario?.jurisdiction || 'Synthetic Ward Context',
    effectiveDate: scenario?.effectiveDate || '',
    leadRole: {
      id: roleMeta.id,
      label: roleMeta.label,
    },
    agreedClauses,
    submittedEvidence: fairness.submittedEvidenceItems.map((item) => ({
      id: item.id,
      sourceId: item.sourceId,
      isVerifiedOfficial: item.provenance.isVerifiedOfficial && !item.provenance.isStale,
      flags: item.provenance.flags,
    })),
    fairness,
    disclaimer: NON_INFERENCE_DISCLAIMER,
  };
}

export function getDebriefSummary({ pack, session, referenceDate = new Date() }) {
  const ordered = getOrderedLevels(pack);
  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.scenarioId);
  const fairness = computeFairnessSummary({ pack, session, referenceDate });
  const outcomeRecord = getDocumentedOutcomeRecord({ pack, session, referenceDate });

  const sortedDims = [...STAKEHOLDER_DIMENSIONS].sort(
    (a, b) => clampMetric(metrics[b]) - clampMetric(metrics[a])
  );
  const strongestDim = sortedDims[0];
  const weakestDim = sortedDims[sortedDims.length - 1];

  const preferredChoicesCount = (session?.history || []).filter(
    (h) => h.chosenWasPreferred
  ).length;
  const totalDecisions = (session?.history || []).length;
  const maxPossible = session?.maxPossibleScore || 0;
  const decisionAccuracyPct =
    maxPossible > 0 ? Math.round(((session?.score || 0) / maxPossible) * 100) : 0;

  return {
    educationalOnly: true,
    competitiveRanking: false,
    untimed: true,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
    disclaimer: NON_INFERENCE_DISCLAIMER,
    isComplete: isSimulationComplete(pack, session),
    completedStagesCount: session?.completedLevelIds?.length || 0,
    totalStagesCount: ordered.length,
    score: session?.score || 0,
    maxPossibleScore: maxPossible,
    decisionAccuracyPct,
    preferredChoicesCount,
    totalDecisions,
    metrics,
    fairness,
    outcomeRecord,
    strongestDimension: {
      id: strongestDim,
      label: DIMENSION_META[strongestDim]?.label || strongestDim,
      value: clampMetric(metrics[strongestDim]),
    },
    weakestDimension: {
      id: weakestDim,
      label: DIMENSION_META[weakestDim]?.label || weakestDim,
      value: clampMetric(metrics[weakestDim]),
    },
    provenanceSummary: getPackProvenanceSummary(pack, referenceDate),
  };
}

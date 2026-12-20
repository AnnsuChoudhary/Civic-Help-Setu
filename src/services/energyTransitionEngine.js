/**
 * @file energyTransitionEngine.js
 * @description Pure, deterministic gameplay & power-mix balance engine for the
 * Community Energy Transition Simulator (#3548). Handles untimed multi-stage branching,
 * 5-dimension balance tracking, preferred-answer evidence evaluation, hints with zero penalty,
 * source provenance auditing, and strict non-inference educational debrief summaries.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  ENERGY_SIM_SCHEMA_VERSION,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
} from '../data/energyTransitionSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Scores reflect synthetic trade-offs under explicit assumptions. They never predict real DISCOM tariffs or determine legal eligibility, subsidy entitlement, creditworthiness, or risk.';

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
  return available?.id || entries[0]?.id || 'WARD-URBAN-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of PLANNING_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    rooftopSolar: 25,
    gridReliability: 60,
    affordability: 60,
    landUse: 70,
    energyAccess: 55,
  };
}

/**
 * Computes an illustrative local power-mix breakdown purely from the 5 bounded metrics.
 * Always marked `illustrativeOnly: true` so it is never mistaken for an engineering forecast.
 */
export function computePowerMixSnapshot(metrics = {}) {
  const solarScore = clampMetric(metrics.rooftopSolar ?? 25);
  const reliabilityScore = clampMetric(metrics.gridReliability ?? 60);
  const landScore = clampMetric(metrics.landUse ?? 70);
  const accessScore = clampMetric(metrics.energyAccess ?? 55);

  const rooftopShare = Math.min(48, Math.max(8, Math.round(solarScore * 0.45)));
  const communityCleanShare = Math.min(
    35,
    Math.max(5, Math.round((landScore * 0.18 + accessScore * 0.15)))
  );
  const cleanFirmingShare = Math.min(
    22,
    Math.max(4, Math.round(reliabilityScore * 0.2))
  );
  const rawUsed = rooftopShare + communityCleanShare + cleanFirmingShare;
  const residualGridShare = Math.max(0, 100 - rawUsed);

  // Normalize strictly to 100% deterministically
  const total = rooftopShare + communityCleanShare + cleanFirmingShare + residualGridShare;
  const adjustedResidual = residualGridShare + (100 - total);

  return {
    illustrativeOnly: true,
    basedOnAssumptions: true,
    rooftopSolarPct: rooftopShare,
    communityCleanPct: communityCleanShare,
    storageFirmingPct: cleanFirmingShare,
    conventionalGridPct: Math.max(0, adjustedResidual),
    balanceIndex: Math.round(
      PLANNING_DIMENSIONS.reduce((sum, dim) => sum + clampMetric(metrics[dim] ?? 0), 0) /
        PLANNING_DIMENSIONS.length
    ),
  };
}

export function createSimulationSession({
  pack,
  scenarioId = null,
  mode = SIMULATOR_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedScenarioId);

  return {
    schemaVersion: pack?.schemaVersion || ENERGY_SIM_SCHEMA_VERSION,
    packId: pack?.id || 'community-energy-transition-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(SIMULATOR_MODES).includes(mode)
      ? mode
      : SIMULATOR_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || '',
    metrics: baselineMetrics,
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

  // Prevent duplicate submission for the same node if user double-clicks
  if (session.history.some((entry) => entry.levelId === level.id && entry.nodeId === node.id)) {
    return session;
  }

  const maxNodePoints = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0)),
    pack.scoringRubric?.maxPointsPerDecision || 25
  );

  const nextMetrics = {};
  const appliedDeltas = {};
  for (const dim of PLANNING_DIMENSIONS) {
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
    for (const dim of PLANNING_DIMENSIONS) {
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
  return createSimulationSession({
    pack,
    scenarioId,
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

export function getDebriefSummary({ pack, session, referenceDate = new Date() }) {
  const ordered = getOrderedLevels(pack);
  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.scenarioId);
  const mixSnapshot = computePowerMixSnapshot(metrics);

  const sortedDims = [...PLANNING_DIMENSIONS].sort(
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
    mixSnapshot,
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

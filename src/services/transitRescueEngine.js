/**
 * @file transitRescueEngine.js
 * @description Pure, deterministic gameplay & route-equity scoring engine for the
 * Public Transit Network Rescue: Equitable Last-Mile Journey game (#3545).
 *
 * Handles untimed multi-stage branching, 3-dimension scoring (affordability, reliability,
 * inclusion), fare & transfer-window tracking, preferred-answer evidence evaluation,
 * zero-penalty hints, stage restart, provenance auditing, and strict non-inference debriefs.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  GAME_MODES,
  TRANSIT_RESCUE_SCHEMA_VERSION,
  TRANSIT_SCORE_DIMENSIONS,
  evaluateSourceProvenance,
} from '../data/transitRescueSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Scores reflect synthetic last-mile transit trade-offs under explicit assumptions. They never predict live schedules or infer legal eligibility, concession entitlement, credibility, or risk.';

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
  return available?.id || entries[0]?.id || 'CORRIDOR-URBAN-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of TRANSIT_SCORE_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    affordability: 48,
    reliability: 50,
    inclusion: 46,
  };
}

export function resolveBaselineOperationalState(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available') {
    return {
      estimatedFareInr: Math.max(0, Math.round(scenario.baselineFareInr ?? 45)),
      transferWindowMinutes: Math.max(0, Math.round(scenario.baselineTransferMinutes ?? 5)),
    };
  }
  return {
    estimatedFareInr: 45,
    transferWindowMinutes: 5,
  };
}

/**
 * Computes an illustrative journey snapshot from the 3 bounded dimensions and
 * synthetic fare/transfer-window values. Always marked `illustrativeOnly: true`.
 */
export function computeJourneySnapshot(session = {}) {
  const metrics = session.metrics || {};
  const affordability = clampMetric(metrics.affordability ?? 48);
  const reliability = clampMetric(metrics.reliability ?? 50);
  const inclusion = clampMetric(metrics.inclusion ?? 46);
  const estimatedFareInr = Math.max(0, Math.round(session.estimatedFareInr ?? 45));
  const transferWindowMinutes = Math.max(0, Math.round(session.transferWindowMinutes ?? 5));

  const equityBalanceIndex = Math.round((affordability + reliability + inclusion) / 3);
  const transferSafetyStatus =
    transferWindowMinutes >= 8 ? 'Safe Accessibility Buffer (>= 8 min)' : 'Tight Transfer Risk (< 8 min)';

  return {
    illustrativeOnly: true,
    basedOnAssumptions: true,
    affordability,
    reliability,
    inclusion,
    estimatedFareInr,
    transferWindowMinutes,
    transferSafetyStatus,
    equityBalanceIndex,
  };
}

export function createTransitSession({
  pack,
  scenarioId = null,
  mode = GAME_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedScenarioId);
  const baselineOps = resolveBaselineOperationalState(pack, resolvedScenarioId);

  return {
    schemaVersion: pack?.schemaVersion || TRANSIT_RESCUE_SCHEMA_VERSION,
    packId: pack?.id || 'public-transit-network-rescue-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(GAME_MODES).includes(mode)
      ? mode
      : GAME_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || '',
    metrics: baselineMetrics,
    estimatedFareInr: baselineOps.estimatedFareInr,
    transferWindowMinutes: baselineOps.transferWindowMinutes,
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

export function applyTransitDecision({ pack, session, optionId, referenceDate = new Date() }) {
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
  for (const dim of TRANSIT_SCORE_DIMENSIONS) {
    const before = clampMetric(session.metrics?.[dim] ?? 0);
    const delta = chosen.metricDeltas?.[dim] ?? 0;
    const after = clampMetric(before + delta);
    nextMetrics[dim] = after;
    appliedDeltas[dim] = after - before;
  }

  const beforeFare = Math.max(0, Math.round(session.estimatedFareInr ?? 45));
  const nextFare = Math.max(0, beforeFare + Math.round(chosen.fareDeltaInr ?? 0));
  const appliedFareDelta = nextFare - beforeFare;

  const beforeTransfer = Math.max(0, Math.round(session.transferWindowMinutes ?? 5));
  const nextTransfer = Math.max(0, beforeTransfer + Math.round(chosen.transferMinutesDelta ?? 0));
  const appliedTransferDelta = nextTransfer - beforeTransfer;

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
    fareDeltaInr: appliedFareDelta,
    transferMinutesDelta: appliedTransferDelta,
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
    estimatedFareInr: nextFare,
    transferWindowMinutes: nextTransfer,
    score: session.score + chosen.points,
    maxPossibleScore: session.maxPossibleScore + maxNodePoints,
    completedLevelIds,
    history: [...session.history, decisionRecord],
    lastDecision: decisionRecord,
  };
}

export function advanceTransitStage({ pack, session }) {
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
 * onto the scenario's baseline metrics and operational fare/transfer state.
 */
export function restartTransitStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const filteredHistory = session.history.filter(
    (entry) => entry.levelId !== level.id
  );
  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const baselineOps = resolveBaselineOperationalState(pack, session.scenarioId);

  const recomputedMetrics = { ...baseline };
  let recomputedFare = baselineOps.estimatedFareInr;
  let recomputedTransfer = baselineOps.transferWindowMinutes;
  let recomputedScore = 0;
  let recomputedMax = 0;

  for (const entry of filteredHistory) {
    for (const dim of TRANSIT_SCORE_DIMENSIONS) {
      recomputedMetrics[dim] = clampMetric(
        recomputedMetrics[dim] + (entry.metricDeltas?.[dim] ?? 0)
      );
    }
    recomputedFare = Math.max(0, recomputedFare + (entry.fareDeltaInr ?? 0));
    recomputedTransfer = Math.max(0, recomputedTransfer + (entry.transferMinutesDelta ?? 0));
    recomputedScore += entry.pointsEarned || 0;
    recomputedMax += entry.maxNodePoints || 0;
  }

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    metrics: recomputedMetrics,
    estimatedFareInr: recomputedFare,
    transferWindowMinutes: recomputedTransfer,
    score: recomputedScore,
    maxPossibleScore: recomputedMax,
    completedLevelIds: session.completedLevelIds.filter((id) => id !== level.id),
    history: filteredHistory,
    lastDecision: null,
  };
}

export function revealTransitHint({ session, hintId }) {
  if (!session || !hintId) return session;
  if (session.revealedHintIds.includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...session.revealedHintIds, hintId],
  };
}

export function switchTransitScenario({ pack, session, scenarioId, referenceDate = new Date() }) {
  return createTransitSession({
    pack,
    scenarioId,
    mode: session?.mode || GAME_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function switchTransitMode({ session, mode }) {
  if (!session) return session;
  const nextMode = Object.values(GAME_MODES).includes(mode)
    ? mode
    : GAME_MODES.PRACTICE_UNTIMED;
  return {
    ...session,
    mode: nextMode,
    untimed: true,
    competitiveRanking: false,
  };
}

export function isTransitJourneyComplete(pack, session) {
  const ordered = getOrderedLevels(pack);
  if (ordered.length === 0 || !session) return false;
  return ordered.every((lvl) => session.completedLevelIds.includes(lvl.id));
}

export function getTransitProvenanceSummary(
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

export function getTransitDebriefSummary({ pack, session, referenceDate = new Date() }) {
  const ordered = getOrderedLevels(pack);
  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.scenarioId);
  const snapshot = computeJourneySnapshot({
    metrics,
    estimatedFareInr: session?.estimatedFareInr,
    transferWindowMinutes: session?.transferWindowMinutes,
  });

  const sortedDims = [...TRANSIT_SCORE_DIMENSIONS].sort(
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
    isComplete: isTransitJourneyComplete(pack, session),
    completedStagesCount: session?.completedLevelIds?.length || 0,
    totalStagesCount: ordered.length,
    score: session?.score || 0,
    maxPossibleScore: maxPossible,
    decisionAccuracyPct,
    preferredChoicesCount,
    totalDecisions,
    metrics,
    journeySnapshot: snapshot,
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
    complaintRoutes: pack?.complaintRoutes || [],
    provenanceSummary: getTransitProvenanceSummary(pack, referenceDate),
  };
}

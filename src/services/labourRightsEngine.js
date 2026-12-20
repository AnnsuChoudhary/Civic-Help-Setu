/**
 * @file labourRightsEngine.js
 * @description Pure, deterministic gameplay & workplace-readiness engine for the
 * Labour Rights Workplace Scenario Engine (#3542). Handles untimed multi-stage branching,
 * 5-dimension protection & documentation tracking, preferred-answer evidence evaluation,
 * hints with zero penalty, jurisdiction-aware source auditing, and strict non-inference
 * educational debrief summaries.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  LABOUR_RIGHTS_SCHEMA_VERSION,
  SIMULATOR_MODES,
  WORKPLACE_DIMENSIONS,
  evaluateSourceProvenance,
} from '../data/labourRightsSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only (Not Legal Advice): Gameplay scores reflect fictional workplace practice decisions. They never determine a person’s legal eligibility, claim entitlement, credibility, or workplace risk.';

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
  return available?.id || entries[0]?.id || 'WORKPLACE-MH-GARMENT-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of WORKPLACE_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    wageProtection: 40,
    workplaceSafety: 45,
    contractClarity: 40,
    documentationReadiness: 35,
    safeEscalation: 42,
  };
}

/**
 * Computes an educational readiness snapshot from the 5 bounded dimensions.
 * Explicitly marked `educationalOnly: true` and `notLegalAdvice: true`.
 */
export function computeReadinessSnapshot(metrics = {}) {
  const total = WORKPLACE_DIMENSIONS.reduce(
    (sum, dim) => sum + clampMetric(metrics[dim] ?? 0),
    0
  );
  const overallReadiness = Math.round(total / WORKPLACE_DIMENSIONS.length);

  let practiceBand = 'Building Foundations';
  if (overallReadiness >= 75) {
    practiceBand = 'Strong Safe-Step Practice';
  } else if (overallReadiness >= 55) {
    practiceBand = 'Developing Documentation Habits';
  }

  return {
    educationalOnly: true,
    notLegalAdvice: true,
    overallReadiness,
    practiceBand,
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
    schemaVersion: pack?.schemaVersion || LABOUR_RIGHTS_SCHEMA_VERSION,
    packId: pack?.id || 'labour-rights-workplace-v1',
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

/**
 * Prioritizes jurisdiction-relevant official sources for the active scenario first,
 * while always returning verified status and provenance flags.
 */
function resolveEvidenceSources(pack, sourceIds = [], scenarioJurisdictionCode = null, referenceDate = new Date()) {
  const seen = new Set();
  const items = [];
  for (const id of sourceIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const src = pack?.sources?.[id];
    if (!src) continue;
    items.push({
      ...src,
      matchesScenarioJurisdiction:
        !scenarioJurisdictionCode ||
        src.jurisdictionCode === scenarioJurisdictionCode ||
        src.jurisdictionCode === 'IN-CENTRAL',
      provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
    });
  }
  return items.sort((a, b) => Number(b.matchesScenarioJurisdiction) - Number(a.matchesScenarioJurisdiction));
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
  for (const dim of WORKPLACE_DIMENSIONS) {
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

  const evidenceSources = resolveEvidenceSources(
    pack,
    chosen.evidenceSourceIds || [],
    scenario?.jurisdictionCode,
    referenceDate
  );

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || null;
  const preferredEvidenceSources = resolveEvidenceSources(
    pack,
    preferredOption?.evidenceSourceIds || [],
    scenario?.jurisdictionCode,
    referenceDate
  );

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
    nextNodeId,
    reachedStageEnd: reachedTerminal,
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
    for (const dim of WORKPLACE_DIMENSIONS) {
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

export function getJurisdictionSources(
  pack,
  scenarioId = null,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  const scenario = scenarioId ? pack?.scenarios?.[scenarioId] : null;
  const allowedIds = new Set(scenario?.verifiedSourceIds || []);
  const sources = Object.values(pack?.sources || {});

  return sources
    .filter((src) =>
      allowedIds.size > 0
        ? allowedIds.has(src.id)
        : !scenario?.jurisdictionCode ||
          src.jurisdictionCode === scenario.jurisdictionCode ||
          src.jurisdictionCode === 'IN-CENTRAL'
    )
    .map((source) => ({
      source,
      provenance: evaluateSourceProvenance(source, referenceDate, staleAfterDays),
    }));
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
  const readiness = computeReadinessSnapshot(metrics);

  const sortedDims = [...WORKPLACE_DIMENSIONS].sort(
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
    notLegalAdvice: true,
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
    readiness,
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
    jurisdictionSources: getJurisdictionSources(pack, session?.scenarioId, referenceDate),
    provenanceSummary: getPackProvenanceSummary(pack, referenceDate),
  };
}

/**
 * @file forestCommonsEngine.js
 * @description Pure, deterministic gameplay & stewardship balance engine for the
 * Forest Commons Stewardship Game (#3544). Handles untimed multi-stage branching,
 * 5-dimension stewardship tracking, collaborative role switching, preferred-answer
 * evidence evaluation, hints with zero penalty, source provenance auditing, and
 * strict non-inference educational debrief summaries.
 */

import {
  CLAIM_RIGHT_TYPES,
  COLLABORATOR_ROLES,
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  FOREST_GAME_SCHEMA_VERSION,
  GAME_MODES,
  STEWARDSHIP_DIMENSIONS,
  evaluateSourceProvenance,
} from '../data/forestCommonsSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Game Only: Scores reflect fictional forest-village trade-offs under statutory examples. They never determine legal FRA eligibility, claim credibility, land entitlement, or compliance risk.';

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
  return available?.id || entries[0]?.id || 'VILLAGE-SAL-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of STEWARDSHIP_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    individualTenure: 48,
    communityCommons: 52,
    ecologicalIntegrity: 64,
    dutyCompliance: 50,
    participatoryEquity: 46,
  };
}

/**
 * Computes a bounded stewardship balance snapshot from the 5 metrics.
 * Marked `educationalOnly: true` so it is never read as legal eligibility.
 */
export function computeStewardshipSnapshot(metrics = {}, history = []) {
  const avgScore = Math.round(
    STEWARDSHIP_DIMENSIONS.reduce((sum, dim) => sum + clampMetric(metrics[dim] ?? 0), 0) /
      STEWARDSHIP_DIMENSIONS.length
  );

  const rightsVsDutiesCount = {
    IFR: 0,
    CR: 0,
    CFR: 0,
    DUTY_SAFEGUARD: 0,
  };
  for (const entry of history) {
    if (entry?.rightVsDutyTag && rightsVsDutiesCount[entry.rightVsDutyTag] !== undefined) {
      rightsVsDutiesCount[entry.rightVsDutyTag] += 1;
    }
  }

  return {
    educationalOnly: true,
    stewardshipBalanceIndex: avgScore,
    rightsBalancePct: Math.round(
      (clampMetric(metrics.individualTenure ?? 0) + clampMetric(metrics.communityCommons ?? 0)) / 2
    ),
    safeguardBalancePct: Math.round(
      (clampMetric(metrics.ecologicalIntegrity ?? 0) +
        clampMetric(metrics.dutyCompliance ?? 0) +
        clampMetric(metrics.participatoryEquity ?? 0)) /
        3
    ),
    rightsVsDutiesCount,
  };
}

export function createGameSession({
  pack,
  scenarioId = null,
  mode = GAME_MODES.PRACTICE_UNTIMED,
  collaboratorRole = COLLABORATOR_ROLES[0].id,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);
  const validRole = COLLABORATOR_ROLES.some((r) => r.id === collaboratorRole)
    ? collaboratorRole
    : COLLABORATOR_ROLES[0].id;

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedScenarioId);

  return {
    schemaVersion: pack?.schemaVersion || FOREST_GAME_SCHEMA_VERSION,
    packId: pack?.id || 'forest-commons-stewardship-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(GAME_MODES).includes(mode)
      ? mode
      : GAME_MODES.PRACTICE_UNTIMED,
    collaboratorRole: validRole,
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

  // Guard against double-submission for the same node
  if (session.history.some((entry) => entry.levelId === level.id && entry.nodeId === node.id)) {
    return session;
  }

  const maxNodePoints = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0)),
    pack.scoringRubric?.maxPointsPerDecision || 25
  );

  const nextMetrics = {};
  const appliedDeltas = {};
  for (const dim of STEWARDSHIP_DIMENSIONS) {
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

  const mapEvidenceSources = (ids = []) =>
    ids
      .map((id) => {
        const src = pack.sources?.[id];
        return src
          ? {
              ...src,
              provenance: evaluateSourceProvenance(
                src,
                referenceDate,
                DEFAULT_STALE_AFTER_DAYS
              ),
            }
          : null;
      })
      .filter(Boolean);

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || null;

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    mapZoneId: node.mapZoneId || null,
    optionId: chosen.id,
    optionLabel: chosen.label,
    rightVsDutyTag: chosen.rightVsDutyTag,
    rightVsDutyMeta: CLAIM_RIGHT_TYPES[chosen.rightVsDutyTag] || null,
    outcomeKind: chosen.outcomeKind,
    pointsEarned: chosen.points,
    maxNodePoints,
    metricDeltas: appliedDeltas,
    reasoning: chosen.reasoning,
    evidenceSourceIds: [...(chosen.evidenceSourceIds || [])],
    evidenceSources: mapEvidenceSources(chosen.evidenceSourceIds || []),
    chosenWasPreferred: chosen.id === node.preferredOptionId,
    preferredOptionId: node.preferredOptionId,
    preferredOptionLabel: preferredOption?.label || null,
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    preferredEvidenceSources: mapEvidenceSources(preferredOption?.evidenceSourceIds || []),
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
    for (const dim of STEWARDSHIP_DIMENSIONS) {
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
  return createGameSession({
    pack,
    scenarioId,
    mode: session?.mode || GAME_MODES.PRACTICE_UNTIMED,
    collaboratorRole: session?.collaboratorRole || COLLABORATOR_ROLES[0].id,
    referenceDate,
  });
}

export function switchMode({ session, mode }) {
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

export function switchCollaboratorRole({ session, collaboratorRole }) {
  if (!session) return session;
  const validRole = COLLABORATOR_ROLES.some((r) => r.id === collaboratorRole)
    ? collaboratorRole
    : session.collaboratorRole || COLLABORATOR_ROLES[0].id;
  return {
    ...session,
    collaboratorRole: validRole,
  };
}

export function isGameComplete(pack, session) {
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
  const snapshot = computeStewardshipSnapshot(metrics, session?.history || []);

  const sortedDims = [...STEWARDSHIP_DIMENSIONS].sort(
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
    isComplete: isGameComplete(pack, session),
    completedStagesCount: session?.completedLevelIds?.length || 0,
    totalStagesCount: ordered.length,
    score: session?.score || 0,
    maxPossibleScore: maxPossible,
    decisionAccuracyPct,
    preferredChoicesCount,
    totalDecisions,
    metrics,
    snapshot,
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

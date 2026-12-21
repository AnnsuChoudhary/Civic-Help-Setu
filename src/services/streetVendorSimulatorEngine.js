/**
 * @file streetVendorSimulatorEngine.js
 * @description Pure, deterministic gameplay & livelihood-balance engine for the
 * Street Vendor Livelihood Simulator (#3543). Handles untimed multi-stage branching,
 * State/ULB source configuration, evidence gathering, stakeholder dialogue inspection,
 * zero-penalty hints, provenance auditing, and strict non-inference educational debriefs.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  VENDOR_SIM_SCHEMA_VERSION,
  evaluateSourceProvenance,
} from '../data/streetVendorSimulatorSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Gameplay scores explore permit, public-space, and livelihood trade-offs in synthetic scenarios. They never infer real-world legal eligibility, credibility, risk, or statutory entitlement.';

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

export function getDefaultAvailableUlbConfigId(pack) {
  const entries = Object.values(pack?.ulbConfigs || {});
  const available = entries.find((cfg) => cfg?.availability === 'available');
  return available?.id || entries[0]?.id || 'ULB-DEL-01';
}

export function resolveBaselineMetrics(pack, ulbConfigId) {
  const cfg = pack?.ulbConfigs?.[ulbConfigId];
  if (cfg?.availability === 'available' && cfg?.baselineMetrics) {
    const out = {};
    for (const dim of PLANNING_DIMENSIONS) {
      out[dim] = clampMetric(cfg.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    permitCompliance: 50,
    livelihoodStability: 55,
    publicSpaceHarmony: 55,
    evictionProtection: 50,
    incomeContinuity: 55,
  };
}

export function computeLivelihoodBalanceIndex(metrics = {}) {
  const sum = PLANNING_DIMENSIONS.reduce(
    (acc, dim) => acc + clampMetric(metrics[dim] ?? 0),
    0
  );
  return Math.round(sum / PLANNING_DIMENSIONS.length);
}

export function createSimulationSession({
  pack,
  ulbConfigId = null,
  mode = SIMULATOR_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedUlbId =
    ulbConfigId && pack?.ulbConfigs?.[ulbConfigId]
      ? ulbConfigId
      : getDefaultAvailableUlbConfigId(pack);

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedUlbId);

  return {
    schemaVersion: pack?.schemaVersion || VENDOR_SIM_SCHEMA_VERSION,
    packId: pack?.id || 'street-vendor-livelihood-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    ulbConfigId: resolvedUlbId,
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
    gatheredEvidenceIds: [],
    inspectedDialogueIds: [],
    revealedHintIds: [],
    history: [],
    lastDecision: null,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function gatherEvidence({ session, evidenceId }) {
  if (!session || !evidenceId) return session;
  if ((session.gatheredEvidenceIds || []).includes(evidenceId)) return session;
  return {
    ...session,
    gatheredEvidenceIds: [...(session.gatheredEvidenceIds || []), evidenceId],
  };
}

export function inspectDialogue({ session, dialogueId }) {
  if (!session || !dialogueId) return session;
  if ((session.inspectedDialogueIds || []).includes(dialogueId)) return session;
  return {
    ...session,
    inspectedDialogueIds: [...(session.inspectedDialogueIds || []), dialogueId],
  };
}

function mapSourceIdsWithProvenance(pack, sourceIds = [], referenceDate = new Date()) {
  return (sourceIds || [])
    .map((id) => {
      const src = pack?.sources?.[id];
      return src
        ? {
            ...src,
            provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
          }
        : null;
    })
    .filter(Boolean);
}

export function applyDecision({ pack, session, optionId, referenceDate = new Date() }) {
  if (!pack || !session) return session;
  const ulbCfg = pack.ulbConfigs?.[session.ulbConfigId];
  if (ulbCfg?.availability === 'unavailable') return session;

  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node || node.isTerminal) return session;

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) return session;

  // Prevent duplicate submission for the same node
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

  const evidenceSources = mapSourceIdsWithProvenance(
    pack,
    chosen.evidenceSourceIds,
    referenceDate
  );

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || null;
  const preferredEvidenceSources = mapSourceIdsWithProvenance(
    pack,
    preferredOption?.evidenceSourceIds,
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
 * onto the active State/ULB baseline metrics.
 */
export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const filteredHistory = session.history.filter((entry) => entry.levelId !== level.id);
  const baseline = resolveBaselineMetrics(pack, session.ulbConfigId);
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
  if ((session.revealedHintIds || []).includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...(session.revealedHintIds || []), hintId],
  };
}

export function switchUlbConfig({
  pack,
  session,
  ulbConfigId,
  referenceDate = new Date(),
}) {
  return createSimulationSession({
    pack,
    ulbConfigId,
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
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS,
  ulbConfigId = null
) {
  const cfg = ulbConfigId ? pack?.ulbConfigs?.[ulbConfigId] : null;
  let sourceList = Object.values(pack?.sources || {});

  if (cfg && cfg.availability === 'available') {
    const selectedIds = new Set([
      ...(cfg.verifiedSourceIds || []),
      ...(cfg.flaggedSourceIds || []),
    ]);
    if (selectedIds.size > 0) {
      sourceList = [...selectedIds]
        .map((id) => pack?.sources?.[id])
        .filter(Boolean);
    }
  }

  const evaluated = sourceList.map((source) => ({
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
  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.ulbConfigId);
  const livelihoodIndex = computeLivelihoodBalanceIndex(metrics);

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
    evidenceGatheredCount: session?.gatheredEvidenceIds?.length || 0,
    totalEvidenceCount: Object.keys(pack?.evidenceItems || {}).length,
    dialoguesConsultedCount: session?.inspectedDialogueIds?.length || 0,
    totalDialoguesCount: Object.keys(pack?.dialogues || {}).length,
    livelihoodIndex,
    metrics,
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
    provenanceSummary: getPackProvenanceSummary(
      pack,
      referenceDate,
      DEFAULT_STALE_AFTER_DAYS,
      session?.ulbConfigId
    ),
  };
}

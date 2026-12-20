/**
 * @file accessibilityRouteEngine.js
 * @description Pure, deterministic gameplay, map-repair, and multi-need journey testing
 * engine for the Accessibility Route Builder Challenge (#3537).
 */

import {
  ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  ACCESS_DIMENSIONS,
  ACCESS_NEED_PROFILES,
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  GAME_MODES,
  evaluateSourceProvenance,
} from '../data/accessibilityRouteSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Scores and map repairs reflect synthetic accessibility trade-offs. They never determine a person’s legal eligibility, disability entitlement, credibility, risk, or live street accessibility.';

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
  return available?.id || entries[0]?.id || 'WARD-SURYA-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of ACCESS_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    stepFreeAccess: 24,
    crossingSafety: 22,
    wayfindingClarity: 28,
    restContinuity: 32,
  };
}

export function createChallengeSession({
  pack,
  scenarioId = null,
  mode = GAME_MODES.PRACTICE_UNTIMED,
  selectedProfileId = ACCESS_NEED_PROFILES[0],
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
    schemaVersion: pack?.schemaVersion || ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
    packId: pack?.id || 'accessibility-route-builder-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(GAME_MODES).includes(mode)
      ? mode
      : GAME_MODES.PRACTICE_UNTIMED,
    selectedProfileId: ACCESS_NEED_PROFILES.includes(selectedProfileId)
      ? selectedProfileId
      : ACCESS_NEED_PROFILES[0],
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
 * Computes the live schematic map state by folding all applied `mapPatch` entries
 * from `session.history` onto the active scenario's baseline map nodes & segments.
 */
export function computeMapState({ pack, session }) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const baseMap = scenario?.mapData;
  if (!baseMap || !Array.isArray(baseMap.nodes) || !Array.isArray(baseMap.segments)) {
    return {
      nodes: [],
      segments: [],
      repairedCount: 0,
      accessibleCount: 0,
      totalSegments: 0,
      routeContinuityPct: 0,
      overallReadinessIndex: 0,
    };
  }

  const nodeStateMap = new Map(
    baseMap.nodes.map((node) => [
      node.id,
      {
        ...node,
        condition: node.initialCondition || 'caution',
      },
    ])
  );

  const segmentStateMap = new Map(
    baseMap.segments.map((seg) => [
      seg.id,
      {
        ...seg,
        status: seg.initialStatus || 'blocked',
        repairedPart: null,
        repairNote: null,
      },
    ])
  );

  for (const entry of session?.history || []) {
    const patch = entry?.mapPatch;
    if (!patch) continue;

    if (patch.nodeUpdates && typeof patch.nodeUpdates === 'object') {
      for (const [nodeId, upd] of Object.entries(patch.nodeUpdates)) {
        const existing = nodeStateMap.get(nodeId);
        if (existing && upd) {
          nodeStateMap.set(nodeId, { ...existing, ...upd });
        }
      }
    }

    if (patch.segmentUpdates && typeof patch.segmentUpdates === 'object') {
      for (const [segId, upd] of Object.entries(patch.segmentUpdates)) {
        const existing = segmentStateMap.get(segId);
        if (existing && upd) {
          segmentStateMap.set(segId, {
            ...existing,
            status: upd.status || existing.status,
            repairedPart: upd.repairedPart ?? existing.repairedPart,
            repairNote: upd.note ?? existing.repairNote,
          });
        }
      }
    }
  }

  const segments = Array.from(segmentStateMap.values());
  const nodes = Array.from(nodeStateMap.values());
  const accessibleCount = segments.filter((s) => s.status === 'accessible').length;
  const cautionCount = segments.filter((s) => s.status === 'caution').length;
  const repairedCount = segments.filter(
    (s) => s.status === 'accessible' || (s.repairedPart && s.status !== s.initialStatus)
  ).length;
  const totalSegments = segments.length;

  const continuityWeighted =
    totalSegments > 0
      ? Math.round(((accessibleCount * 100 + cautionCount * 45) / (totalSegments * 100)) * 100)
      : 0;

  const overallReadinessIndex = Math.round(
    ACCESS_DIMENSIONS.reduce(
      (sum, dim) => sum + clampMetric(session?.metrics?.[dim] ?? 0),
      0
    ) / ACCESS_DIMENSIONS.length
  );

  return {
    originNodeId: baseMap.originNodeId,
    destinationNodeId: baseMap.destinationNodeId,
    nodes,
    segments,
    repairedCount,
    accessibleCount,
    totalSegments,
    routeContinuityPct: continuityWeighted,
    overallReadinessIndex,
  };
}

/**
 * Deterministically evaluates how the current repaired map performs for a specific
 * access-need profile (`wheelchair_mobility`, `low_vision_tactile`, `deaf_hard_of_hearing`, `older_adult_stroller`).
 */
export function evaluateJourneyForProfile({ pack, session, profileId }) {
  const profileDef =
    (pack?.accessProfiles || []).find((p) => p.id === profileId) ||
    pack?.accessProfiles?.[0] ||
    null;

  const mapState = computeMapState({ pack, session });
  if (!profileDef || mapState.segments.length === 0) {
    return {
      profileId,
      profileDef,
      journeyStatus: 'blocked',
      passableSegments: 0,
      totalSegments: 0,
      legOutcomes: [],
    };
  }

  let hasBlocked = false;
  let hasCaution = false;
  let passableSegments = 0;

  const legOutcomes = mapState.segments.map((seg) => {
    const affectsProfile = (seg.affectedProfiles || []).includes(profileDef.id);
    let legStatus = 'accessible';

    if (affectsProfile) {
      legStatus = seg.status;
    } else if (seg.status === 'blocked') {
      // Even if a segment's primary barrier targets another profile, a wholly broken corridor segment still warrants caution.
      legStatus = 'caution';
    }

    if (legStatus === 'blocked') {
      hasBlocked = true;
    } else if (legStatus === 'caution') {
      hasCaution = true;
      passableSegments += 1;
    } else {
      passableSegments += 1;
    }

    return {
      segmentId: seg.id,
      label: seg.label,
      barrierCategory: seg.barrierCategory,
      legStatus,
      affectsProfile,
      barrierSummary: seg.barrierSummary,
      repairNote: seg.repairNote,
    };
  });

  // Also check critical dimension readiness for this profile
  const minCriticalScore = Math.min(
    ...(profileDef.criticalDimensions || ACCESS_DIMENSIONS).map((dim) =>
      clampMetric(session?.metrics?.[dim] ?? 0)
    )
  );

  let journeyStatus = 'pass_accessible';
  if (hasBlocked || minCriticalScore < 30) {
    journeyStatus = 'blocked';
  } else if (hasCaution || minCriticalScore < 60) {
    journeyStatus = 'pass_with_caution';
  }

  return {
    profileId: profileDef.id,
    profileDef,
    journeyStatus,
    passableSegments,
    totalSegments: mapState.segments.length,
    minCriticalScore,
    legOutcomes,
  };
}

export function evaluateAllAccessNeeds({ pack, session }) {
  const profiles = pack?.accessProfiles || [];
  return profiles.map((prof) =>
    evaluateJourneyForProfile({ pack, session, profileId: prof.id })
  );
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
  for (const dim of ACCESS_DIMENSIONS) {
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
    mapPatch: chosen.mapPatch || null,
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
 * Restarts only the active stage by rolling back decisions belonging to `session.currentLevelId`
 * and recomputing deterministic baseline + earlier-stage metrics cleanly.
 */
export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const retainedHistory = (session.history || []).filter(
    (entry) => entry.levelId !== level.id
  );
  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const recomputedMetrics = { ...baseline };
  let recomputedScore = 0;
  let recomputedMax = 0;

  for (const entry of retainedHistory) {
    for (const dim of ACCESS_DIMENSIONS) {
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
    history: retainedHistory,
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

export function switchScenario({
  pack,
  session,
  scenarioId,
  referenceDate = new Date(),
}) {
  if (!pack || !pack.scenarios?.[scenarioId]) return session;
  return createChallengeSession({
    pack,
    scenarioId,
    mode: session?.mode || GAME_MODES.PRACTICE_UNTIMED,
    selectedProfileId: session?.selectedProfileId || ACCESS_NEED_PROFILES[0],
    referenceDate,
  });
}

export function switchMode({ session, mode }) {
  if (!session || !Object.values(GAME_MODES).includes(mode)) return session;
  return {
    ...session,
    mode,
  };
}

export function switchAccessProfile({ session, profileId }) {
  if (!session || !ACCESS_NEED_PROFILES.includes(profileId)) return session;
  return {
    ...session,
    selectedProfileId: profileId,
  };
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const sources = Object.values(pack?.sources || {});
  const audited = sources.map((src) => ({
    ...src,
    provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
  }));

  const verifiedOfficial = audited.filter(
    (s) => s.provenance.isVerifiedOfficial && !s.provenance.isStale
  );
  const flaggedSources = audited.filter(
    (s) => s.provenance.isUnverified || s.provenance.isStale
  );

  return {
    totalCount: audited.length,
    verifiedCount: verifiedOfficial.length,
    flaggedCount: flaggedSources.length,
    verifiedOfficial,
    flaggedSources,
    allAudited: audited,
  };
}

export function isChallengeComplete(pack, session) {
  const ordered = getOrderedLevels(pack);
  if (ordered.length === 0 || !session) return false;
  return ordered.every((lvl) => session.completedLevelIds.includes(lvl.id));
}

export function getDebriefSummary({ pack, session, referenceDate = new Date() }) {
  const mapState = computeMapState({ pack, session });
  const profileEvaluations = evaluateAllAccessNeeds({ pack, session });
  const provenance = getPackProvenanceSummary(pack, referenceDate);

  const rankedDims = ACCESS_DIMENSIONS.map((dim) => ({
    id: dim,
    label: DIMENSION_META[dim].label,
    plainLabel: DIMENSION_META[dim].plainLabel,
    value: clampMetric(session?.metrics?.[dim] ?? 0),
  })).sort((a, b) => b.value - a.value);

  const decisionAccuracyPct =
    session?.maxPossibleScore > 0
      ? Math.round((session.score / session.maxPossibleScore) * 100)
      : 0;

  const preferredDecisionsCount = (session?.history || []).filter(
    (h) => h.chosenWasPreferred
  ).length;

  const fullyAccessibleProfilesCount = profileEvaluations.filter(
    (p) => p.journeyStatus === 'pass_accessible'
  ).length;

  return {
    educationalOnly: true,
    competitiveRanking: false,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
    disclaimer: NON_INFERENCE_DISCLAIMER,
    scenarioId: session?.scenarioId || '',
    score: session?.score || 0,
    maxPossibleScore: session?.maxPossibleScore || 0,
    decisionAccuracyPct,
    decisionsCount: session?.history?.length || 0,
    preferredDecisionsCount,
    hintsUsedCount: session?.revealedHintIds?.length || 0,
    mapState,
    profileEvaluations,
    fullyAccessibleProfilesCount,
    totalProfilesCount: profileEvaluations.length,
    strongestDimension: rankedDims[0],
    weakestDimension: rankedDims[rankedDims.length - 1],
    provenance,
  };
}

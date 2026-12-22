/**
 * @file schoolAuditEngine.js
 * @description Pure, deterministic gameplay & structured observation report engine for the
 * School Infrastructure Audit Quest (#3541). Handles untimed multi-stage branching across
 * toilets, drinking water, accessibility, safety, and learning resources, preferred-answer
 * evidence feedback, zero-penalty hints, complaint-channel mapping, source provenance
 * auditing, and non-inference educational debrief summaries.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  INSPECTION_DIMENSIONS,
  QUEST_MODES,
  SCHOOL_AUDIT_SCHEMA_VERSION,
  evaluateSourceProvenance,
} from '../data/schoolAuditSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Audit scores and practice reports teach observation quality and grievance routing using fictional schools. They never determine legal eligibility, school accreditation, entitlement, credibility, or risk.';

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
  return available?.id || entries[0]?.id || 'SCH-SYNTH-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of INSPECTION_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    toilets: 42,
    drinkingWater: 48,
    accessibility: 35,
    safety: 50,
    learningResources: 52,
    electricalSafety: 50,
    fireSafety: 50,
  };
}

export function createAuditSession({
  pack,
  scenarioId = null,
  mode = QUEST_MODES.PRACTICE_UNTIMED,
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
    schemaVersion: pack?.schemaVersion || SCHOOL_AUDIT_SCHEMA_VERSION,
    packId: pack?.id || 'school-infrastructure-audit-quest-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(QUEST_MODES).includes(mode)
      ? mode
      : QUEST_MODES.PRACTICE_UNTIMED,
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
    observations: [],
    lastDecision: null,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function applyAuditDecision({
  pack,
  session,
  optionId,
  referenceDate = new Date(),
}) {
  if (!pack || !session) return session;
  const scenario = pack.scenarios?.[session.scenarioId];
  if (scenario?.availability === 'unavailable') return session;

  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const node = getNodeById(level, session.currentNodeId);
  if (!node || node.isTerminal) return session;

  const option = (node.options || []).find((opt) => opt.id === optionId);
  if (!option) return session;

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || option;
  const maxNodePoints = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0))
  );

  const nextMetrics = { ...session.metrics };
  for (const dim of INSPECTION_DIMENSIONS) {
    const delta = option.metricDeltas?.[dim] ?? 0;
    nextMetrics[dim] = clampMetric((nextMetrics[dim] ?? 0) + delta);
  }

  const evidenceSources = (option.evidenceSourceIds || [])
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      ...src,
      provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
    }));

  const preferredEvidenceSources = (preferredOption.evidenceSourceIds || [])
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      ...src,
      provenance: evaluateSourceProvenance(src, referenceDate, DEFAULT_STALE_AFTER_DAYS),
    }));

  const recommendedChannel =
    pack.complaintChannels?.[option.recommendedChannelId] || null;
  const preferredChannel =
    pack.complaintChannels?.[preferredOption.recommendedChannelId] || null;

  const isStageEnd =
    option.nextNodeId === null ||
    Boolean(getNodeById(level, option.nextNodeId)?.isTerminal);

  const completedLevelIds = isStageEnd
    ? Array.from(new Set([...(session.completedLevelIds || []), level.id]))
    : [...(session.completedLevelIds || [])];

  const timestampIso =
    referenceDate instanceof Date
      ? referenceDate.toISOString()
      : new Date(referenceDate).toISOString();

  const historyEntry = {
    levelId: level.id,
    nodeId: node.id,
    domain: level.domain,
    optionId: option.id,
    preferredOptionId: node.preferredOptionId,
    chosenWasPreferred: option.id === node.preferredOptionId,
    outcomeKind: option.outcomeKind,
    severity: option.severity,
    pointsEarned: option.points,
    maxPoints: maxNodePoints,
    recommendedChannelId: option.recommendedChannelId,
    recordedAt: timestampIso,
  };

  const observationEntry = {
    id: `OBS-${level.order}-${(session.observations || []).length + 1}`,
    levelId: level.id,
    levelOrder: level.order,
    nodeId: node.id,
    domain: level.domain,
    optionId: option.id,
    outcomeKind: option.outcomeKind,
    severity: option.severity,
    chosenWasPreferred: option.id === node.preferredOptionId,
    recordedFinding: option.recordedFinding,
    evidenceCaptured: option.evidenceCaptured,
    recommendedChannelId: option.recommendedChannelId,
    preferredChannelId: preferredOption.recommendedChannelId,
    evidenceSourceIds: [...(option.evidenceSourceIds || [])],
    recordedAt: timestampIso,
  };

  return {
    ...session,
    currentNodeId: option.nextNodeId === null ? '' : option.nextNodeId,
    metrics: nextMetrics,
    score: (session.score || 0) + option.points,
    maxPossibleScore: (session.maxPossibleScore || 0) + maxNodePoints,
    completedLevelIds,
    history: [...(session.history || []), historyEntry],
    observations: [...(session.observations || []), observationEntry],
    lastDecision: {
      levelId: level.id,
      nodeId: node.id,
      option,
      preferredOption,
      chosenWasPreferred: option.id === node.preferredOptionId,
      preferredEvidenceSummary: node.preferredEvidenceSummary,
      evidenceSources,
      preferredEvidenceSources,
      recommendedChannel,
      preferredChannel,
      observationEntry,
      stageCompleted: isStageEnd,
    },
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session) return session;
  const ordered = getOrderedLevels(pack);
  const idx = ordered.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (idx === -1 || idx >= ordered.length - 1) return session;

  const nextLevel = ordered[idx + 1];
  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    lastDecision: null,
  };
}

export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const currentLevel = getLevelById(pack, session.currentLevelId);
  if (!currentLevel) return session;

  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const keptHistory = (session.history || []).filter(
    (item) => item.levelId !== currentLevel.id
  );
  const keptObservations = (session.observations || []).filter(
    (item) => item.levelId !== currentLevel.id
  );
  const completedLevelIds = (session.completedLevelIds || []).filter(
    (id) => id !== currentLevel.id
  );

  // Deterministically recompute score and metrics from keptHistory
  const recomputedMetrics = { ...baseline };
  let recomputedScore = 0;
  let recomputedMaxScore = 0;

  for (const item of keptHistory) {
    const lvl = getLevelById(pack, item.levelId);
    const node = getNodeById(lvl, item.nodeId);
    const opt = (node?.options || []).find((o) => o.id === item.optionId);
    if (opt) {
      for (const dim of INSPECTION_DIMENSIONS) {
        recomputedMetrics[dim] = clampMetric(
          (recomputedMetrics[dim] ?? 0) + (opt.metricDeltas?.[dim] ?? 0)
        );
      }
      recomputedScore += opt.points;
      recomputedMaxScore += item.maxPoints || 0;
    }
  }

  return {
    ...session,
    currentNodeId: currentLevel.entryNodeId,
    metrics: recomputedMetrics,
    score: recomputedScore,
    maxPossibleScore: recomputedMaxScore,
    completedLevelIds,
    history: keptHistory,
    observations: keptObservations,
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

export function switchMode({ session, mode }) {
  if (!session || !Object.values(QUEST_MODES).includes(mode)) return session;
  return {
    ...session,
    mode,
    untimed: true,
    competitiveRanking: false,
  };
}

export function switchScenario({
  pack,
  session,
  scenarioId,
  referenceDate = new Date(),
}) {
  if (!pack || !pack.scenarios?.[scenarioId]) return session;
  return createAuditSession({
    pack,
    scenarioId,
    mode: session?.mode || QUEST_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function isAuditComplete(pack, session) {
  if (!pack || !session) return false;
  const ordered = getOrderedLevels(pack);
  if (ordered.length === 0) return false;
  return ordered.every((lvl) => (session.completedLevelIds || []).includes(lvl.id));
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const sources = Object.values(pack?.sources || {});
  const verifiedOfficial = [];
  const staleOfficial = [];
  const unverifiedInputs = [];

  for (const src of sources) {
    const provenance = evaluateSourceProvenance(
      src,
      referenceDate,
      DEFAULT_STALE_AFTER_DAYS
    );
    const entry = { source: src, provenance };
    if (provenance.isUnverified) {
      unverifiedInputs.push(entry);
    } else {
      verifiedOfficial.push(entry);
      if (provenance.isStale) {
        staleOfficial.push(entry);
      }
    }
  }

  return {
    totalSources: sources.length,
    verifiedOfficial,
    staleOfficial,
    unverifiedInputs,
    hasFlaggedSources: staleOfficial.length > 0 || unverifiedInputs.length > 0,
  };
}

export function computeOverallReadinessIndex(metrics = {}) {
  const total = INSPECTION_DIMENSIONS.reduce(
    (sum, dim) => sum + clampMetric(metrics[dim] ?? 0),
    0
  );
  return Math.round(total / INSPECTION_DIMENSIONS.length);
}

export function buildStructuredObservationReport({
  pack,
  session,
  referenceDate = new Date(),
}) {
  const scenario = pack?.scenarios?.[session?.scenarioId] || null;
  const observations = session?.observations || [];

  const severityCounts = {
    critical: 0,
    moderate: 0,
    advisory: 0,
  };
  const channelCounts = {};

  for (const obs of observations) {
    if (severityCounts[obs.severity] !== undefined) {
      severityCounts[obs.severity] += 1;
    }
    const channelId = obs.recommendedChannelId || 'CH-SMC';
    channelCounts[channelId] = (channelCounts[channelId] || 0) + 1;
  }

  const routedChannels = Object.entries(channelCounts).map(([channelId, count]) => ({
    channelId,
    count,
    channel: pack?.complaintChannels?.[channelId] || null,
  }));

  return {
    reportId: `SYNTH-RPT-${session?.scenarioId || 'SCH'}`,
    syntheticOnly: true,
    educationalOnly: true,
    childSafeRedacted: true,
    scenarioId: session?.scenarioId || '',
    syntheticSchoolCode: scenario?.syntheticSchoolCode || 'SYNTH-UDISE-0000',
    jurisdiction: scenario?.jurisdiction || '',
    generatedAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
    totalObservations: observations.length,
    severityCounts,
    routedChannels,
    observations,
  };
}

export function getDebriefSummary({
  pack,
  session,
  referenceDate = new Date(),
}) {
  const totalDecisions = (session?.history || []).length;
  const preferredMatches = (session?.history || []).filter(
    (item) => item.chosenWasPreferred
  ).length;
  const actionableCount = (session?.observations || []).filter(
    (obs) => obs.outcomeKind === 'actionable_evidence'
  ).length;

  const accuracyPct =
    totalDecisions > 0 ? Math.round((preferredMatches / totalDecisions) * 100) : 0;

  const metrics = session?.metrics || resolveBaselineMetrics(pack, session?.scenarioId);
  const overallReadinessIndex = computeOverallReadinessIndex(metrics);
  const report = buildStructuredObservationReport({
    pack,
    session,
    referenceDate,
  });

  const dimensionSummaries = INSPECTION_DIMENSIONS.map((dim) => ({
    id: dim,
    meta: DIMENSION_META[dim],
    value: clampMetric(metrics[dim] ?? 0),
  }));

  const strongest = [...dimensionSummaries].sort((a, b) => b.value - a.value)[0];
  const needsAttention = [...dimensionSummaries].sort((a, b) => a.value - b.value)[0];

  return {
    isComplete: isAuditComplete(pack, session),
    untimed: true,
    competitiveRanking: false,
    educationalOnly: true,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
    disclaimer: NON_INFERENCE_DISCLAIMER,
    score: session?.score || 0,
    maxPossibleScore: session?.maxPossibleScore || 0,
    totalDecisions,
    preferredMatches,
    actionableCount,
    decisionAccuracyPct: accuracyPct,
    hintsViewed: (session?.revealedHintIds || []).length,
    overallReadinessIndex,
    dimensionSummaries,
    strongestDimension: strongest,
    priorityDimension: needsAttention,
    report,
    provenance: getPackProvenanceSummary(pack, referenceDate),
  };
}

/**
 * @file outbreakSimulatorEngine.js
 * @description Pure, deterministic gameplay & verification engine for the
 * Public Health Outbreak Information Simulator: Separate Signal from Rumour (#3540).
 * Handles untimed multi-stage branching, 5-dimension communication balance tracking,
 * preferred-answer evidence evaluation, zero-penalty hints, stage restart,
 * source provenance auditing, and strict non-clinical / non-inference debriefs.
 */

import {
  COMMUNICATION_DIMENSIONS,
  DEFAULT_STALE_AFTER_DAYS,
  OUTBREAK_SIM_SCHEMA_VERSION,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
} from '../data/outbreakSimulatorSchema.js';

export const NON_CLINICAL_DISCLAIMER =
  'Non-Clinical Educational Tool: This simulator teaches outbreak source verification and risk communication using fictional data. It never diagnoses illnesses, recommends treatments, or replaces a qualified clinician.';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Score Only: Gameplay outcomes never infer a person’s health risk, legal eligibility, credibility, or entitlement.';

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
  return available?.id || entries[0]?.id || 'DISTRICT-NANDIPUR-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of COMMUNICATION_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    sourceVerification: 55,
    uncertaintyClarity: 50,
    rumourContainment: 45,
    publicTrust: 55,
    nonClinicalSafety: 70,
  };
}

/**
 * Computes an educational communication-readiness snapshot from the 5 bounded metrics.
 * Never infers personal health risk, eligibility, credibility, or clinical status.
 */
export function computeCommunicationSnapshot(metrics = {}) {
  const values = COMMUNICATION_DIMENSIONS.map((dim) => clampMetric(metrics[dim] ?? 0));
  const readinessIndex = Math.round(
    values.reduce((sum, val) => sum + val, 0) / COMMUNICATION_DIMENSIONS.length
  );
  const verificationStrength = Math.round(
    (clampMetric(metrics.sourceVerification ?? 50) +
      clampMetric(metrics.rumourContainment ?? 45)) /
      2
  );
  const safetyMargin = clampMetric(metrics.nonClinicalSafety ?? 70);

  return {
    educationalOnly: true,
    medicalAdviceProvided: false,
    readinessIndex,
    verificationStrength,
    safetyMargin,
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
    schemaVersion: pack?.schemaVersion || OUTBREAK_SIM_SCHEMA_VERSION,
    dataVersion: pack?.dataVersion || '2026.12.1',
    scenarioId: resolvedScenarioId,
    mode: Object.values(SIMULATOR_MODES).includes(mode)
      ? mode
      : SIMULATOR_MODES.PRACTICE_UNTIMED,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || null,
    completedLevelIds: [],
    awaitingStageAdvance: false,
    totalPoints: 0,
    metrics: baselineMetrics,
    revealedHintsByNode: {},
    lastFeedback: null,
    history: [],
    startedAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function switchScenario({ pack, session, scenarioId, referenceDate = new Date() }) {
  if (!pack?.scenarios?.[scenarioId]) return session;
  return createSimulationSession({
    pack,
    scenarioId,
    mode: session?.mode || SIMULATOR_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function switchMode({ session, mode }) {
  if (!session || !Object.values(SIMULATOR_MODES).includes(mode)) return session;
  return {
    ...session,
    mode,
  };
}

/**
 * Reveals a hint for the current node without any score or metric penalty.
 */
export function revealHint({ pack, session, nodeId, hintId }) {
  if (!session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, nodeId || session.currentNodeId);
  if (!node) return session;

  const existing = session.revealedHintsByNode?.[node.id] || [];
  const targetHint =
    (node.hints || []).find((h) => h.id === hintId) ||
    (node.hints || []).find((h) => !existing.includes(h.id));

  if (!targetHint || existing.includes(targetHint.id)) return session;

  return {
    ...session,
    revealedHintsByNode: {
      ...session.revealedHintsByNode,
      [node.id]: [...existing, targetHint.id],
    },
  };
}

export function applyDecision({
  pack,
  session,
  optionId,
  referenceDate = new Date(),
}) {
  if (!pack || !session) return session;
  if (session.awaitingStageAdvance || !session.currentNodeId) return session;

  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node) return session;

  const option = (node.options || []).find((opt) => opt.id === optionId);
  if (!option) return session;

  const nextMetrics = { ...session.metrics };
  for (const dim of COMMUNICATION_DIMENSIONS) {
    const delta = option.metricDeltas?.[dim] || 0;
    nextMetrics[dim] = clampMetric((nextMetrics[dim] ?? 0) + delta);
  }

  const evidenceSources = (option.evidenceSourceIds || [])
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      source: src,
      provenance: evaluateSourceProvenance(src, referenceDate),
    }));

  const isStageTerminal = option.nextNodeId === null;
  const completedLevelIds = isStageTerminal
    ? Array.from(new Set([...(session.completedLevelIds || []), level.id]))
    : [...(session.completedLevelIds || [])];

  const feedbackRecord = {
    levelId: level.id,
    nodeId: node.id,
    nodeTitle: node.title,
    selectedOptionId: option.id,
    selectedOptionLabel: option.label,
    preferredOptionId: node.preferredOptionId,
    isPreferred: option.id === node.preferredOptionId,
    outcomeKind: option.outcomeKind,
    pointsEarned: option.points,
    metricDeltas: { ...option.metricDeltas },
    reasoning: option.reasoning,
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    evidenceSourceIds: [...(option.evidenceSourceIds || [])],
    evidenceSources,
    decidedAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };

  return {
    ...session,
    totalPoints: (session.totalPoints || 0) + option.points,
    metrics: nextMetrics,
    currentNodeId: option.nextNodeId,
    awaitingStageAdvance: isStageTerminal,
    completedLevelIds,
    lastFeedback: feedbackRecord,
    history: [...(session.history || []), feedbackRecord],
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session) return session;
  const ordered = getOrderedLevels(pack);
  const currentIdx = ordered.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIdx === -1) return session;

  const nextLevel = ordered[currentIdx + 1] || null;
  if (!nextLevel) {
    return {
      ...session,
      awaitingStageAdvance: false,
      currentNodeId: null,
    };
  }

  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    awaitingStageAdvance: false,
    lastFeedback: null,
  };
}

/**
 * Restarts only the active stage cleanly by reversing metric deltas and points
 * recorded in the current stage while keeping prior stages intact.
 */
export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const priorHistory = (session.history || []).filter((h) => h.levelId !== level.id);
  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const recomputedMetrics = { ...baseline };
  let recomputedPoints = 0;

  for (const entry of priorHistory) {
    recomputedPoints += entry.pointsEarned || 0;
    for (const dim of COMMUNICATION_DIMENSIONS) {
      recomputedMetrics[dim] = clampMetric(
        (recomputedMetrics[dim] ?? 0) + (entry.metricDeltas?.[dim] || 0)
      );
    }
  }

  const nextRevealed = { ...(session.revealedHintsByNode || {}) };
  for (const node of level.nodes || []) {
    delete nextRevealed[node.id];
  }

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    awaitingStageAdvance: false,
    completedLevelIds: (session.completedLevelIds || []).filter((id) => id !== level.id),
    totalPoints: recomputedPoints,
    metrics: recomputedMetrics,
    revealedHintsByNode: nextRevealed,
    lastFeedback: null,
    history: priorHistory,
  };
}

export function isSimulationComplete(pack, session) {
  const ordered = getOrderedLevels(pack);
  if (!ordered.length || !session) return false;
  const completedSet = new Set(session.completedLevelIds || []);
  return (
    ordered.every((lvl) => completedSet.has(lvl.id)) && !session.awaitingStageAdvance
  );
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const sources = Object.values(pack?.sources || {});
  const verifiedOfficial = [];
  const staleOfficial = [];
  const unverifiedInputs = [];

  for (const src of sources) {
    const provenance = evaluateSourceProvenance(src, referenceDate);
    const entry = { source: src, provenance };
    if (!provenance.isOfficial || !provenance.isVerified) {
      unverifiedInputs.push(entry);
    } else if (provenance.isStale) {
      staleOfficial.push(entry);
    } else {
      verifiedOfficial.push(entry);
    }
  }

  return {
    staleThresholdDays: DEFAULT_STALE_AFTER_DAYS,
    verifiedOfficial,
    staleOfficial,
    unverifiedInputs,
    hasFlaggedSources: staleOfficial.length > 0 || unverifiedInputs.length > 0,
  };
}

export function getDebriefSummary({ pack, session, referenceDate = new Date() }) {
  const ordered = getOrderedLevels(pack);
  const history = session?.history || [];
  const preferredCount = history.filter((item) => item.isPreferred).length;
  const snapshot = computeCommunicationSnapshot(session?.metrics);
  const provenanceSummary = getPackProvenanceSummary(pack, referenceDate);

  const usedSourceIds = new Set();
  for (const entry of history) {
    for (const id of entry.evidenceSourceIds || []) {
      usedSourceIds.add(id);
    }
    const level = getLevelById(pack, entry.levelId);
    const node = getNodeById(level, entry.nodeId);
    for (const item of node?.feedItems || []) {
      if (item?.sourceId) usedSourceIds.add(item.sourceId);
    }
  }

  const usedSources = Array.from(usedSourceIds)
    .map((id) => pack?.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      source: src,
      provenance: evaluateSourceProvenance(src, referenceDate),
    }));

  return {
    educationalOnly: true,
    competitiveRanking: false,
    medicalAdviceProvided: false,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
    nonClinicalDisclaimer: NON_CLINICAL_DISCLAIMER,
    nonInferenceDisclaimer: NON_INFERENCE_DISCLAIMER,
    totalStages: ordered.length,
    completedStages: (session?.completedLevelIds || []).length,
    totalDecisions: history.length,
    preferredChoicesCount: preferredCount,
    totalPoints: session?.totalPoints || 0,
    metrics: { ...(session?.metrics || {}) },
    communicationSnapshot: snapshot,
    decisionsTrail: history,
    verifiedSourcesUsed: usedSources.filter((u) => !u.provenance.isFlagged),
    flaggedSourcesEncountered: usedSources.filter((u) => u.provenance.isFlagged),
    packProvenance: provenanceSummary,
  };
}

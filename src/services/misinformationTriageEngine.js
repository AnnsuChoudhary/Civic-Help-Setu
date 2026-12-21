/**
 * @file misinformationTriageEngine.js
 * @description Pure, deterministic gameplay & verification-habits engine for the
 * Civic Misinformation Triage Arena (#3535). Supports timed (non-punitive) triage
 * and untimed practice mode, clue inspection, zero-penalty hints, stage restart,
 * source provenance auditing, and strict non-inference educational debrief summaries.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  TRIAGE_DIMENSIONS,
  TRIAGE_MODES,
  TRIAGE_SCHEMA_VERSION,
  evaluateSourceProvenance,
} from '../data/misinformationTriageSchema.js';

export const DEFAULT_STAGE_SECONDS = 90;

export const NON_INFERENCE_DISCLAIMER =
  'Educational Game Only: Scores reflect fictional triage practice. They never determine real-world legal eligibility, benefit entitlement, personal credibility, or risk.';

export const NON_PERSUASION_NOTICE =
  'Neutral Verification Focus: Scenarios avoid political persuasion and evaluate source attribution, dates, missing context, and uncertainty.';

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
  return available?.id || entries[0]?.id || 'MSG-PACK-SUBSIDY-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of TRIAGE_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    sourceCheck: 45,
    dateContext: 45,
    uncertaintyClarity: 50,
    safeSharing: 50,
  };
}

export function createTriageSession({
  pack,
  scenarioId = null,
  mode = TRIAGE_MODES.TIMED_TRIAGE,
  referenceDate = new Date(),
  stageSeconds = DEFAULT_STAGE_SECONDS,
} = {}) {
  const orderedLevels = getOrderedLevels(pack);
  const firstLevel = orderedLevels[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);
  const resolvedMode = Object.values(TRIAGE_MODES).includes(mode)
    ? mode
    : TRIAGE_MODES.TIMED_TRIAGE;
  const isTimed = resolvedMode === TRIAGE_MODES.TIMED_TRIAGE;

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedScenarioId);

  return {
    schemaVersion: pack?.schemaVersion || TRIAGE_SCHEMA_VERSION,
    dataVersion: pack?.dataVersion || '2026.12.1',
    scenarioId: resolvedScenarioId,
    mode: resolvedMode,
    untimed: !isTimed,
    competitiveRanking: false,
    punitiveTimer: false,
    timerDurationSec: stageSeconds,
    stageTimeRemainingSec: isTimed ? stageSeconds : null,
    softTimerExpired: false,
    timerPenaltyPoints: 0,
    referenceDateIso:
      referenceDate instanceof Date
        ? referenceDate.toISOString().slice(0, 10)
        : String(referenceDate).slice(0, 10),
    currentLevelId: firstLevel?.id || null,
    currentNodeId: firstLevel?.entryNodeId || null,
    completedLevelIds: [],
    stageCompleted: false,
    stageBaselineSnapshots: firstLevel
      ? {
          [firstLevel.id]: {
            score: 0,
            metrics: { ...baselineMetrics },
            historyLength: 0,
          },
        }
      : {},
    score: 0,
    maxPossibleScore: orderedLevels.reduce(
      (sum, lvl) =>
        sum +
        (lvl.nodes || []).reduce(
          (nSum, node) =>
            nSum +
            Math.max(
              0,
              ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0))
            ),
          0
        ),
      0
    ),
    metrics: { ...baselineMetrics },
    inspectedClueIds: [],
    revealedHintIds: [],
    history: [],
    lastDecision: null,
  };
}

export function inspectClue({ session, clueId }) {
  if (!session || !clueId) return session;
  if (session.inspectedClueIds.includes(clueId)) return session;
  return {
    ...session,
    inspectedClueIds: [...session.inspectedClueIds, clueId],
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

/**
 * Advances the non-punitive soft timer in timed_triage mode.
 * Reaching 0 sets `softTimerExpired: true` without deducting any points or locking choices.
 */
export function tickTimer({ session, secondsElapsed = 1 }) {
  if (!session || session.mode !== TRIAGE_MODES.TIMED_TRIAGE || session.stageCompleted) {
    return session;
  }
  const currentRemaining =
    typeof session.stageTimeRemainingSec === 'number'
      ? session.stageTimeRemainingSec
      : session.timerDurationSec || DEFAULT_STAGE_SECONDS;
  const nextRemaining = Math.max(0, currentRemaining - Math.max(0, secondsElapsed));
  return {
    ...session,
    stageTimeRemainingSec: nextRemaining,
    softTimerExpired: nextRemaining === 0,
    timerPenaltyPoints: 0,
  };
}

export function switchMode({ session, mode }) {
  if (!session || !Object.values(TRIAGE_MODES).includes(mode)) return session;
  const isTimed = mode === TRIAGE_MODES.TIMED_TRIAGE;
  const duration = session.timerDurationSec || DEFAULT_STAGE_SECONDS;
  return {
    ...session,
    mode,
    untimed: !isTimed,
    stageTimeRemainingSec: isTimed
      ? typeof session.stageTimeRemainingSec === 'number'
        ? session.stageTimeRemainingSec
        : duration
      : null,
    softTimerExpired: isTimed ? session.stageTimeRemainingSec === 0 : false,
    timerPenaltyPoints: 0,
  };
}

export function switchScenario({ pack, session, scenarioId, referenceDate = new Date() }) {
  if (!pack?.scenarios?.[scenarioId]) return session;
  return createTriageSession({
    pack,
    scenarioId,
    mode: session?.mode || TRIAGE_MODES.TIMED_TRIAGE,
    referenceDate,
    stageSeconds: session?.timerDurationSec || DEFAULT_STAGE_SECONDS,
  });
}

export function formatTimerSeconds(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function applyDecision({ pack, session, optionId, referenceDate = new Date() }) {
  if (!pack || !session || session.stageCompleted) return session;
  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node || node.isTerminal) return session;

  const chosenOption = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosenOption) return session;

  const preferredOption =
    (node.options || []).find((opt) => opt.id === node.preferredOptionId) || null;

  const nextMetrics = { ...session.metrics };
  for (const dim of TRIAGE_DIMENSIONS) {
    const delta = chosenOption.metricDeltas?.[dim] || 0;
    nextMetrics[dim] = clampMetric((nextMetrics[dim] ?? 50) + delta);
  }

  const evidenceSourceIds = Array.from(new Set(chosenOption.evidenceSourceIds || []));
  const sourceEvaluations = evidenceSourceIds
    .map((id) => {
      const src = pack.sources?.[id];
      if (!src) return null;
      return {
        source: src,
        provenance: evaluateSourceProvenance(src, referenceDate),
      };
    })
    .filter(Boolean);

  const preferredEvidenceIds = Array.from(
    new Set(preferredOption?.evidenceSourceIds || [])
  );
  const preferredEvidenceSources = preferredEvidenceIds
    .map((id) => {
      const src = pack.sources?.[id];
      if (!src) return null;
      return {
        source: src,
        provenance: evaluateSourceProvenance(src, referenceDate),
      };
    })
    .filter(Boolean);

  const decisionRecord = {
    levelId: level.id,
    levelTitle: level.title,
    nodeId: node.id,
    prompt: node.prompt,
    optionId: chosenOption.id,
    optionLabel: chosenOption.label,
    plainOptionLabel: chosenOption.plainLabel || chosenOption.label,
    chosenClassification: chosenOption.classification || null,
    expectedClassification: node.expectedClassification || null,
    outcomeKind: chosenOption.outcomeKind,
    pointsEarned: chosenOption.points,
    chosenWasPreferred: chosenOption.id === node.preferredOptionId,
    reasoning: chosenOption.reasoning,
    plainReasoning: chosenOption.plainReasoning || chosenOption.reasoning,
    uncertaintyNote: chosenOption.uncertaintyNote,
    preferredOptionId: node.preferredOptionId,
    preferredOptionLabel: preferredOption?.label || '',
    preferredPlainOptionLabel:
      preferredOption?.plainLabel || preferredOption?.label || '',
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    sourceEvaluations,
    preferredEvidenceSources,
    hadSoftTimerExpired: Boolean(session.softTimerExpired),
  };

  const nextNodeId = chosenOption.nextNodeId;
  const stageDone = nextNodeId === null;
  const nextCompleted =
    stageDone && !session.completedLevelIds.includes(level.id)
      ? [...session.completedLevelIds, level.id]
      : session.completedLevelIds;

  return {
    ...session,
    score: session.score + chosenOption.points,
    metrics: nextMetrics,
    currentNodeId: stageDone ? node.id : nextNodeId,
    stageCompleted: stageDone,
    completedLevelIds: nextCompleted,
    history: [...session.history, decisionRecord],
    lastDecision: decisionRecord,
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session) return session;
  const ordered = getOrderedLevels(pack);
  const currentIdx = ordered.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIdx === -1 || currentIdx >= ordered.length - 1) return session;

  const nextLevel = ordered[currentIdx + 1];
  const isTimed = session.mode === TRIAGE_MODES.TIMED_TRIAGE;
  const duration = session.timerDurationSec || DEFAULT_STAGE_SECONDS;

  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    stageCompleted: false,
    lastDecision: null,
    stageTimeRemainingSec: isTimed ? duration : null,
    softTimerExpired: false,
    stageBaselineSnapshots: {
      ...(session.stageBaselineSnapshots || {}),
      [nextLevel.id]: {
        score: session.score,
        metrics: { ...session.metrics },
        historyLength: session.history.length,
      },
    },
  };
}

export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const snapshot = session.stageBaselineSnapshots?.[level.id];
  const fallbackMetrics = resolveBaselineMetrics(pack, session.scenarioId);
  const restoredScore = snapshot ? snapshot.score : 0;
  const restoredMetrics = snapshot ? { ...snapshot.metrics } : fallbackMetrics;
  const restoredHistory = snapshot
    ? session.history.slice(0, snapshot.historyLength)
    : session.history.filter((entry) => entry.levelId !== level.id);
  const isTimed = session.mode === TRIAGE_MODES.TIMED_TRIAGE;
  const duration = session.timerDurationSec || DEFAULT_STAGE_SECONDS;

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    stageCompleted: false,
    score: restoredScore,
    metrics: restoredMetrics,
    history: restoredHistory,
    completedLevelIds: session.completedLevelIds.filter((id) => id !== level.id),
    lastDecision: null,
    stageTimeRemainingSec: isTimed ? duration : null,
    softTimerExpired: false,
  };
}

export function restartFullSession({ pack, session, referenceDate = new Date() }) {
  return createTriageSession({
    pack,
    scenarioId: session?.scenarioId,
    mode: session?.mode || TRIAGE_MODES.TIMED_TRIAGE,
    referenceDate,
    stageSeconds: session?.timerDurationSec || DEFAULT_STAGE_SECONDS,
  });
}

export function isTriageComplete(pack, session) {
  if (!pack || !session) return false;
  const ordered = getOrderedLevels(pack);
  return ordered.length > 0 && session.completedLevelIds.length >= ordered.length;
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const sources = Object.values(pack?.sources || {});
  const verifiedOfficial = [];
  const staleOfficial = [];
  const unverifiedInputs = [];

  for (const src of sources) {
    const evalRes = evaluateSourceProvenance(src, referenceDate);
    const entry = { source: src, provenance: evalRes };
    if (!evalRes.isVerified) {
      unverifiedInputs.push(entry);
    } else if (evalRes.isStale) {
      staleOfficial.push(entry);
    } else {
      verifiedOfficial.push(entry);
    }
  }

  return {
    totalSources: sources.length,
    verifiedOfficial,
    staleOfficial,
    unverifiedInputs,
    hasFlaggedSources: staleOfficial.length > 0 || unverifiedInputs.length > 0,
    staleThresholdDays: DEFAULT_STALE_AFTER_DAYS,
  };
}

export function getDebriefSummary(pack, session, referenceDate = new Date()) {
  const maxScore = session?.maxPossibleScore || 200;
  const score = session?.score || 0;
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  let bandLabel = 'Developing Verification Habits';
  if (percentage >= 85) {
    bandLabel = 'Strong Evidence-First Triage';
  } else if (percentage >= 60) {
    bandLabel = 'Balanced Verification Practice';
  }

  const metricsSummary = TRIAGE_DIMENSIONS.map((dim) => ({
    id: dim,
    label: DIMENSION_META[dim].label,
    plainLabel: DIMENSION_META[dim].plainLabel,
    value: clampMetric(session?.metrics?.[dim] ?? 0),
  }));

  const preferredCount = (session?.history || []).filter((h) => h.chosenWasPreferred).length;

  return {
    educationalOnly: true,
    competitiveRanking: false,
    score,
    maxScore,
    percentage,
    bandLabel,
    mode: session?.mode || TRIAGE_MODES.TIMED_TRIAGE,
    decisionsTotal: session?.history?.length || 0,
    preferredDecisionsCount: preferredCount,
    cluesInspectedCount: session?.inspectedClueIds?.length || 0,
    hintsUsedCount: session?.revealedHintIds?.length || 0,
    metricsSummary,
    provenanceSummary: getPackProvenanceSummary(pack, referenceDate),
    nonInferenceDisclaimer: NON_INFERENCE_DISCLAIMER,
    nonPersuasionNotice: NON_PERSUASION_NOTICE,
  };
}

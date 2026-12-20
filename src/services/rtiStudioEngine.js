/**
 * @file rtiStudioEngine.js
 * @description Deterministic, pure state-machine engine for RTI Request Design Studio (#3550).
 *
 * All transitions, draft mutations, hint reveals, clue inspections, score calculations,
 * and provenance classifications are pure functions of `(pack, session, input)`.
 */

import {
  RTI_STUDIO_SCHEMA_VERSION,
  classifySourceRecord,
} from '../data/rtiStudioSchema.js';

function cloneDraftState(initialDraft = {}) {
  return {
    custodian: initialDraft.custodian || 'Pending custodian selection',
    recordTypes: Array.isArray(initialDraft.recordTypes)
      ? [...initialDraft.recordTypes]
      : [],
    timeWindow: initialDraft.timeWindow || 'Unspecified',
    scopeNote: initialDraft.scopeNote || 'Unspecified',
    severabilityNote: initialDraft.severabilityNote || 'Standard public records',
    readinessChecks: {
      recordSeeking: Boolean(initialDraft.readinessChecks?.recordSeeking),
      noExplanationDemand: Boolean(initialDraft.readinessChecks?.noExplanationDemand),
      boundedScope: Boolean(initialDraft.readinessChecks?.boundedScope),
      custodianMatched: Boolean(initialDraft.readinessChecks?.custodianMatched),
      piiSafe: Boolean(initialDraft.readinessChecks?.piiSafe),
    },
  };
}

function createInitialLevelState(level) {
  return {
    levelId: level.id,
    currentNodeId: level.startNodeId,
    completed: false,
    score: 0,
    decisions: [],
    revealedHints: {},
    inspectedClues: {},
    draftState: cloneDraftState(level.initialDraft),
  };
}

function mergeDraftPatch(currentDraft, patch = {}) {
  if (!patch || typeof patch !== 'object') return currentDraft;
  return {
    ...currentDraft,
    ...(patch.custodian !== undefined ? { custodian: patch.custodian } : {}),
    ...(Array.isArray(patch.recordTypes)
      ? { recordTypes: [...patch.recordTypes] }
      : {}),
    ...(patch.timeWindow !== undefined ? { timeWindow: patch.timeWindow } : {}),
    ...(patch.scopeNote !== undefined ? { scopeNote: patch.scopeNote } : {}),
    ...(patch.severabilityNote !== undefined
      ? { severabilityNote: patch.severabilityNote }
      : {}),
    readinessChecks: {
      ...currentDraft.readinessChecks,
      ...(patch.readinessChecks || {}),
    },
  };
}

export function createStudioSession(pack, { initialLevelIndex = 0 } = {}) {
  if (!pack || !Array.isArray(pack.levels) || pack.levels.length === 0) {
    return null;
  }

  const safeIndex = Math.max(
    0,
    Math.min(initialLevelIndex, pack.levels.length - 1)
  );
  const levelStates = {};
  for (const level of pack.levels) {
    levelStates[level.id] = createInitialLevelState(level);
  }

  const nowIso = new Date().toISOString();
  return {
    schemaVersion: pack.schemaVersion || RTI_STUDIO_SCHEMA_VERSION,
    dataVersion: pack.dataVersion,
    packId: pack.id,
    practiceMode: 'untimed',
    currentLevelIndex: safeIndex,
    levelStates,
    startedAt: nowIso,
    lastUpdatedAt: nowIso,
  };
}

export function getCurrentLevel(pack, session) {
  if (!pack?.levels?.length || !session) return null;
  return pack.levels[session.currentLevelIndex] || pack.levels[0] || null;
}

export function getCurrentLevelState(pack, session) {
  const level = getCurrentLevel(pack, session);
  if (!level || !session?.levelStates) return null;
  return session.levelStates[level.id] || null;
}

export function getCurrentNode(pack, session) {
  const level = getCurrentLevel(pack, session);
  const levelState = getCurrentLevelState(pack, session);
  if (!level || !levelState || levelState.completed) return null;
  return level.nodes?.[levelState.currentNodeId] || null;
}

export function applyStudioDecision(pack, session, optionId) {
  const level = getCurrentLevel(pack, session);
  const levelState = getCurrentLevelState(pack, session);
  const node = getCurrentNode(pack, session);

  if (!level || !levelState || !node) {
    return { session, error: 'no_active_node' };
  }

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) {
    return { session, error: 'unknown_option' };
  }

  const nextScore = Math.max(
    0,
    Math.min(level.maxScore, levelState.score + chosen.scoreDelta)
  );
  const completesLevel =
    chosen.completesLevel === true || !chosen.nextNodeId;
  const nextNodeId = completesLevel ? null : chosen.nextNodeId;

  const decisionRecord = {
    nodeId: node.id,
    optionId: chosen.id,
    label: chosen.label,
    outcomeType: chosen.outcomeType,
    scoreDelta: chosen.scoreDelta,
    reasoning: chosen.reasoning,
    evidence: chosen.evidence,
    sourceIds: [...(chosen.sourceIds || [])],
  };

  const updatedLevelState = {
    ...levelState,
    currentNodeId: nextNodeId,
    completed: completesLevel,
    score: nextScore,
    decisions: [...levelState.decisions, decisionRecord],
    draftState: mergeDraftPatch(levelState.draftState, chosen.draftPatch),
  };

  return {
    error: null,
    decision: decisionRecord,
    session: {
      ...session,
      lastUpdatedAt: new Date().toISOString(),
      levelStates: {
        ...session.levelStates,
        [level.id]: updatedLevelState,
      },
    },
  };
}

export function revealStudioHint(pack, session) {
  const level = getCurrentLevel(pack, session);
  const levelState = getCurrentLevelState(pack, session);
  const node = getCurrentNode(pack, session);

  if (!level || !levelState || !node) {
    return { session, revealedCount: 0, totalHints: 0 };
  }

  const totalHints = (node.hints || []).length;
  const currentCount = levelState.revealedHints?.[node.id] || 0;
  const nextCount = Math.min(totalHints, currentCount + 1);

  if (nextCount === currentCount) {
    return { session, revealedCount: currentCount, totalHints };
  }

  return {
    revealedCount: nextCount,
    totalHints,
    session: {
      ...session,
      lastUpdatedAt: new Date().toISOString(),
      levelStates: {
        ...session.levelStates,
        [level.id]: {
          ...levelState,
          revealedHints: {
            ...levelState.revealedHints,
            [node.id]: nextCount,
          },
        },
      },
    },
  };
}

export function inspectRecordClue(pack, session, clueId) {
  const level = getCurrentLevel(pack, session);
  const levelState = getCurrentLevelState(pack, session);
  const node = getCurrentNode(pack, session);

  if (!level || !levelState || !node) return session;
  const exists = (node.clues || []).some((c) => c.id === clueId);
  if (!exists || levelState.inspectedClues?.[clueId]) return session;

  return {
    ...session,
    lastUpdatedAt: new Date().toISOString(),
    levelStates: {
      ...session.levelStates,
      [level.id]: {
        ...levelState,
        inspectedClues: {
          ...levelState.inspectedClues,
          [clueId]: true,
        },
      },
    },
  };
}

export function selectLevel(pack, session, levelIndex) {
  if (!pack?.levels?.length || !session) return session;
  const safeIndex = Math.max(0, Math.min(levelIndex, pack.levels.length - 1));
  return {
    ...session,
    currentLevelIndex: safeIndex,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function advanceToNextLevel(pack, session) {
  if (!pack?.levels?.length || !session) return session;
  if (session.currentLevelIndex >= pack.levels.length - 1) return session;
  return selectLevel(pack, session, session.currentLevelIndex + 1);
}

export function restartLevel(pack, session) {
  const level = getCurrentLevel(pack, session);
  if (!level || !session) return session;
  return {
    ...session,
    lastUpdatedAt: new Date().toISOString(),
    levelStates: {
      ...session.levelStates,
      [level.id]: createInitialLevelState(level),
    },
  };
}

export function restartStudio(pack) {
  return createStudioSession(pack, { initialLevelIndex: 0 });
}

export function evaluateSourceProvenance(sources = {}, referenceDate = new Date()) {
  const verifiedOfficial = [];
  const staleOrUnverified = [];

  for (const source of Object.values(sources || {})) {
    const classification = classifySourceRecord(source, referenceDate);
    const enriched = { ...source, ...classification };
    if (classification.status === 'verified_official') {
      verifiedOfficial.push(enriched);
    } else {
      staleOrUnverified.push(enriched);
    }
  }

  return {
    verifiedOfficial,
    staleOrUnverified,
    hasFlaggedMaterial: staleOrUnverified.length > 0,
  };
}

export function buildStudioSummary(pack, session) {
  if (!pack?.levels?.length || !session?.levelStates) {
    return {
      completedLevels: 0,
      totalLevels: 0,
      allLevelsCompleted: false,
      totalScore: 0,
      maxPossibleScore: 0,
      ratio: 0,
      band: null,
      outcomeCounts: {},
    };
  }

  let completedLevels = 0;
  let totalScore = 0;
  let maxPossibleScore = 0;
  const outcomeCounts = {};

  for (const level of pack.levels) {
    maxPossibleScore += level.maxScore;
    const st = session.levelStates[level.id];
    if (!st) continue;
    if (st.completed) completedLevels += 1;
    totalScore += st.score || 0;
    for (const dec of st.decisions || []) {
      outcomeCounts[dec.outcomeType] = (outcomeCounts[dec.outcomeType] || 0) + 1;
    }
  }

  const ratio = maxPossibleScore > 0 ? totalScore / maxPossibleScore : 0;
  const sortedBands = [...(pack.scoringRubric?.bands || [])].sort(
    (a, b) => b.minRatio - a.minRatio
  );
  const band =
    sortedBands.find((b) => ratio >= b.minRatio) ||
    sortedBands[sortedBands.length - 1] ||
    null;

  return {
    completedLevels,
    totalLevels: pack.levels.length,
    allLevelsCompleted: completedLevels === pack.levels.length,
    totalScore,
    maxPossibleScore,
    ratio,
    band,
    outcomeCounts,
  };
}

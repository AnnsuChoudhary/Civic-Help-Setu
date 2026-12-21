/**
 * @file civicLanguageDecoderEngine.js
 * @description Deterministic gameplay, scoring, branching, side-by-side comparison,
 * provenance auditing, and non-inference debrief engine for Civic Language Decoder (#3546).
 */

import {
  DECODER_MODES,
  DECODER_SCHEMA_VERSION,
  DECODER_SKILLS,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../data/civicLanguageDecoderSchema.js';

function clampSkill(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getDefaultAvailableScenarioId(pack) {
  const scenarios = Object.values(pack?.scenarios || {});
  const available = scenarios.find((s) => s.availability === 'available');
  return available ? available.id : scenarios[0]?.id || null;
}

export function getOrderedLevels(pack, scenarioId = null) {
  const allLevels = [...(pack?.levels || [])].sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );
  if (!scenarioId) return allLevels;
  const matching = allLevels.filter(
    (lvl) => !lvl.scenarioId || lvl.scenarioId === scenarioId
  );
  return matching.length > 0 ? matching : allLevels;
}

export function getLevelById(pack, levelId, scenarioId = null) {
  return getOrderedLevels(pack, scenarioId).find((l) => l.id === levelId) || null;
}

export function getNodeById(level, nodeId) {
  return (level?.nodes || []).find((n) => n.id === nodeId) || null;
}

export function getClauseById(scenario, clauseId) {
  return (scenario?.clauses || []).find((c) => c.id === clauseId) || null;
}

export function resolveScenarioSources(pack, sourceIds = [], referenceDate = new Date()) {
  const sources = pack?.sources || {};
  return sourceIds
    .map((id) => sources[id])
    .filter(Boolean)
    .map((source) => ({
      ...source,
      provenance: evaluateSourceProvenance(
        source,
        referenceDate,
        DEFAULT_STALE_AFTER_DAYS
      ),
    }));
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const allSources = Object.values(pack?.sources || {}).map((source) => ({
    source,
    provenance: evaluateSourceProvenance(
      source,
      referenceDate,
      DEFAULT_STALE_AFTER_DAYS
    ),
  }));

  const verifiedOfficial = allSources.filter(
    (item) => item.provenance.isVerified && !item.provenance.isStale
  );
  const staleOfficial = allSources.filter(
    (item) => item.provenance.isVerified && item.provenance.isStale
  );
  const unverifiedInputs = allSources.filter((item) => item.provenance.isUnverified);

  return {
    total: allSources.length,
    verifiedOfficial,
    staleOfficial,
    unverifiedInputs,
    hasFlaggedSources: staleOfficial.length > 0 || unverifiedInputs.length > 0,
  };
}

export function createDecoderSession({
  pack,
  scenarioId = null,
  mode = DECODER_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const chosenScenarioId = scenarioId || getDefaultAvailableScenarioId(pack);
  const scenario = pack?.scenarios?.[chosenScenarioId] || null;
  const levels = getOrderedLevels(pack, chosenScenarioId);
  const firstLevel = levels[0] || null;

  const initialSkills = {};
  for (const skill of DECODER_SKILLS) {
    initialSkills[skill] =
      scenario?.baselineSkills?.[skill] !== undefined
        ? scenario.baselineSkills[skill]
        : 50;
  }

  return {
    schemaVersion: pack?.schemaVersion || DECODER_SCHEMA_VERSION,
    dataVersion: pack?.dataVersion || '0.0.0',
    scenarioId: chosenScenarioId,
    mode,
    untimed: true,
    competitiveRanking: false,
    score: 0,
    skills: initialSkills,
    currentLevelId: firstLevel?.id || null,
    currentNodeId: firstLevel?.entryNodeId || null,
    pendingNextLevelId: null,
    completedLevelIds: [],
    decisionHistory: [],
    decodedComparisons: [],
    revealedHintIds: [],
    stageStartSnapshots: firstLevel
      ? {
          [firstLevel.id]: {
            score: 0,
            skills: { ...initialSkills },
          },
        }
      : {},
    lastDecision: null,
    status: scenario?.availability === 'unavailable' ? 'unavailable' : 'active',
    createdAt: new Date(referenceDate).toISOString(),
  };
}

export function switchScenario({
  pack,
  session,
  scenarioId,
  referenceDate = new Date(),
}) {
  return createDecoderSession({
    pack,
    scenarioId,
    mode: session?.mode || DECODER_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function switchMode({ session, mode }) {
  const validModes = Object.values(DECODER_MODES);
  const nextMode = validModes.includes(mode) ? mode : DECODER_MODES.PRACTICE_UNTIMED;
  return {
    ...session,
    mode: nextMode,
    untimed: true,
    competitiveRanking: false,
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

export function applyDecision({
  pack,
  session,
  optionId,
  referenceDate = new Date(),
}) {
  if (!pack || !session || session.status === 'unavailable') return session;

  const levels = getOrderedLevels(pack, session.scenarioId);
  const level = getLevelById(pack, session.currentLevelId, session.scenarioId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node) return session;

  const chosenOption = (node.options || []).find((o) => o.id === optionId);
  if (!chosenOption) return session;

  const preferredOption =
    (node.options || []).find((o) => o.id === node.preferredOptionId) || null;

  const nextSkills = {};
  for (const skill of DECODER_SKILLS) {
    const baseVal = session.skills?.[skill] ?? 50;
    const delta = chosenOption.skillDeltas?.[skill] ?? 0;
    nextSkills[skill] = clampSkill(baseVal + delta);
  }

  const nextScore = Math.max(0, (session.score || 0) + (chosenOption.points || 0));
  const resolvedEvidence = resolveScenarioSources(
    pack,
    chosenOption.evidenceSourceIds || [],
    referenceDate
  );

  const preferredEvidenceSources = preferredOption
    ? resolveScenarioSources(
        pack,
        preferredOption.evidenceSourceIds || [],
        referenceDate
      )
    : [];

  const comparisonRecord = {
    levelId: level.id,
    levelOrder: level.order,
    nodeId: node.id,
    clauseId: node.clauseId,
    clauseCitation: node.reviewedPlainComparison?.clauseCitation || node.clauseId,
    categoryLabel: node.reviewedPlainComparison?.categoryLabel || level.title,
    playerOptionId: chosenOption.id,
    playerDecodedAnswer: chosenOption.decodedAnswerText || chosenOption.label,
    preferredOptionId: node.preferredOptionId,
    reviewedPlainExplanation:
      node.reviewedPlainComparison?.reviewedPlainExplanation ||
      node.preferredEvidenceSummary,
    keyTakeaway: node.reviewedPlainComparison?.keyTakeaway || '',
    chosenWasPreferred: chosenOption.id === node.preferredOptionId,
    outcomeKind: chosenOption.outcomeKind,
  };

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    clauseId: node.clauseId,
    optionId: chosenOption.id,
    optionLabel: chosenOption.label,
    decodedAnswerText: chosenOption.decodedAnswerText,
    outcomeKind: chosenOption.outcomeKind,
    pointsEarned: chosenOption.points,
    skillDeltas: { ...chosenOption.skillDeltas },
    reasoning: chosenOption.reasoning,
    preferredOptionId: node.preferredOptionId,
    preferredOptionLabel: preferredOption?.label || null,
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    reviewedPlainComparison: node.reviewedPlainComparison,
    evidenceSources: resolvedEvidence,
    preferredEvidenceSources,
    chosenWasPreferred: chosenOption.id === node.preferredOptionId,
  };

  const currentIndex = levels.findIndex((l) => l.id === level.id);
  const nextLevel = currentIndex >= 0 ? levels[currentIndex + 1] || null : null;

  let nextNodeId = chosenOption.nextNodeId ?? null;
  let pendingNextLevelId = null;
  let nextCompletedLevelIds = [...(session.completedLevelIds || [])];
  let nextStatus = session.status;

  if (nextNodeId === null) {
    if (!nextCompletedLevelIds.includes(level.id)) {
      nextCompletedLevelIds.push(level.id);
    }
    if (nextLevel) {
      pendingNextLevelId = nextLevel.id;
    } else {
      nextStatus = 'completed';
    }
  }

  return {
    ...session,
    score: nextScore,
    skills: nextSkills,
    currentNodeId: nextNodeId,
    pendingNextLevelId,
    completedLevelIds: nextCompletedLevelIds,
    decisionHistory: [...(session.decisionHistory || []), decisionRecord],
    decodedComparisons: [
      ...(session.decodedComparisons || []).filter((c) => c.nodeId !== node.id),
      comparisonRecord,
    ],
    lastDecision: decisionRecord,
    status: nextStatus,
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session || !session.pendingNextLevelId) return session;
  const nextLevel = getLevelById(
    pack,
    session.pendingNextLevelId,
    session.scenarioId
  );
  if (!nextLevel) return session;

  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    pendingNextLevelId: null,
    lastDecision: null,
    stageStartSnapshots: {
      ...(session.stageStartSnapshots || {}),
      [nextLevel.id]: {
        score: session.score,
        skills: { ...session.skills },
      },
    },
  };
}

export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId, session.scenarioId);
  if (!level) return session;

  const snapshot = session.stageStartSnapshots?.[level.id];
  const scenario = pack?.scenarios?.[session.scenarioId];
  const fallbackSkills = scenario?.baselineSkills || session.skills;

  const filteredHistory = (session.decisionHistory || []).filter(
    (d) => d.levelId !== level.id
  );
  const filteredComparisons = (session.decodedComparisons || []).filter(
    (c) => c.levelId !== level.id
  );
  const filteredCompleted = (session.completedLevelIds || []).filter(
    (id) => id !== level.id
  );
  const levelHintIds = new Set(
    (level.nodes || []).flatMap((n) => (n.hints || []).map((h) => h.id))
  );

  return {
    ...session,
    score: snapshot ? snapshot.score : 0,
    skills: snapshot ? { ...snapshot.skills } : { ...fallbackSkills },
    currentNodeId: level.entryNodeId,
    pendingNextLevelId: null,
    completedLevelIds: filteredCompleted,
    decisionHistory: filteredHistory,
    decodedComparisons: filteredComparisons,
    revealedHintIds: (session.revealedHintIds || []).filter(
      (id) => !levelHintIds.has(id)
    ),
    lastDecision: null,
    status: 'active',
  };
}

export function isDecoderComplete(pack, session) {
  if (!pack || !session) return false;
  const levels = getOrderedLevels(pack, session.scenarioId);
  if (levels.length === 0) return false;
  return (
    session.status === 'completed' ||
    ((session.completedLevelIds || []).length >= levels.length &&
      session.currentNodeId === null &&
      !session.pendingNextLevelId)
  );
}

export function getDebriefSummary(pack, session, referenceDate = new Date()) {
  const levels = getOrderedLevels(pack, session?.scenarioId);
  const scenario = pack?.scenarios?.[session?.scenarioId] || null;
  const provenance = getPackProvenanceSummary(pack, referenceDate);

  const history = session?.decisionHistory || [];
  const preferredMatches = history.filter((d) => d.chosenWasPreferred).length;
  const totalDecisions = history.length;

  const skillValues = DECODER_SKILLS.map((s) => session?.skills?.[s] ?? 50);
  const averageMastery =
    skillValues.reduce((acc, v) => acc + v, 0) / skillValues.length;

  return {
    scenarioId: session?.scenarioId || null,
    scenarioTitle: scenario?.title || null,
    jurisdiction: scenario?.jurisdiction || null,
    effectiveDate: scenario?.effectiveDate || null,
    mode: session?.mode || DECODER_MODES.PRACTICE_UNTIMED,
    untimed: true,
    totalScore: session?.score || 0,
    averageMastery: Math.round(averageMastery),
    skills: { ...(session?.skills || {}) },
    completedStages: (session?.completedLevelIds || []).length,
    totalStages: levels.length,
    preferredMatches,
    totalDecisions,
    comparisons: session?.decodedComparisons || [],
    reviewedPlainBrief: scenario?.reviewedPlainBrief || null,
    provenance,
    // Explicit educational non-inference guarantees (#3546)
    educationalOnly: true,
    competitiveRanking: false,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
  };
}

export function formatSkillDeltaLabel(delta) {
  if (!delta) return '0';
  return delta > 0 ? `+${delta}` : `${delta}`;
}

export function resolveOptionLabel(option, isPlainLanguage = false, t = null) {
  return resolveTextVariant(option?.label, isPlainLanguage, t);
}

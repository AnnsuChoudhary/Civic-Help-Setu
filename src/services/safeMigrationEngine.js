/**
 * @file safeMigrationEngine.js
 * @description Pure, deterministic engine for the Safe Migration Planning Game (#3553).
 * Handles untimed branching, evidence-backed scoring, hints, corridor provenance,
 * emergency-safe exit tracking, and strict non-inference summaries.
 */

import {
  DEFAULT_STALE_AFTER_DAYS,
  SAFE_MIGRATION_SCHEMA_VERSION,
  evaluateSourceProvenance,
} from '../data/safeMigrationSchema.js';

export const SIMULATOR_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  CORRIDOR_REFERENCE: 'corridor_reference',
});

export const NON_INFERENCE_DISCLAIMER =
  'Learning Feedback Only: Scores reflect practice choices in fictional scenarios. They never determine legal eligibility, job credibility, migrant status, or real-world safety risk.';

export function getLevelById(pack, levelId) {
  if (!pack || !Array.isArray(pack.levels)) return null;
  return pack.levels.find((lvl) => lvl.id === levelId) || null;
}

export function getNodeById(level, nodeId) {
  if (!level || !Array.isArray(level.nodes)) return null;
  return level.nodes.find((node) => node.id === nodeId) || null;
}

export function createGameSession({
  pack,
  corridorCode = 'IN-UP-TO-MH',
  mode = SIMULATOR_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedLevels = [...(pack?.levels || [])].sort((a, b) => a.order - b.order);
  const firstLevel = orderedLevels[0] || null;
  const resolvedCorridor =
    pack?.corridorRules?.[corridorCode]
      ? corridorCode
      : Object.keys(pack?.corridorRules || {})[0] || 'IN-UP-TO-MH';

  return {
    schemaVersion: pack?.schemaVersion || SAFE_MIGRATION_SCHEMA_VERSION,
    packId: pack?.id || 'safe-migration-planning-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    corridorCode: resolvedCorridor,
    mode: Object.values(SIMULATOR_MODES).includes(mode)
      ? mode
      : SIMULATOR_MODES.PRACTICE_UNTIMED,
    untimed: true,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || '',
    score: 0,
    maxPossibleScore: 0,
    completedLevelIds: [],
    revealedHintIds: [],
    history: [],
    lastDecision: null,
    safeExitActivations: 0,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function applyDecision({ pack, session, optionId }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node || node.isTerminal) {
    return session;
  }

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) return session;

  const maxNodePoints = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.points === 'number' ? opt.points : 0)),
    pack.scoringRubric?.maxScorePerDecision || 25
  );

  const nextNodeId = chosen.nextNodeId ?? null;
  const nextNode = nextNodeId ? getNodeById(level, nextNodeId) : null;
  const reachedTerminal = nextNodeId === null || Boolean(nextNode?.isTerminal);

  const completedLevelIds =
    reachedTerminal && !session.completedLevelIds.includes(level.id)
      ? [...session.completedLevelIds, level.id]
      : [...session.completedLevelIds];

  const evidenceSources = (chosen.evidenceSourceIds || [])
    .map((id) => pack.sources?.[id])
    .filter(Boolean);

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: chosen.id,
    outcomeKind: chosen.outcomeKind,
    pointsEarned: chosen.points,
    maxNodePoints,
    reasoning: chosen.reasoning,
    evidenceSourceIds: [...(chosen.evidenceSourceIds || [])],
    evidenceSources,
  };

  return {
    ...session,
    currentNodeId: nextNodeId || node.id,
    score: session.score + chosen.points,
    maxPossibleScore: session.maxPossibleScore + maxNodePoints,
    completedLevelIds,
    history: [...session.history, decisionRecord],
    lastDecision: decisionRecord,
    safeExitActivations:
      chosen.outcomeKind === 'safe_exit_activated'
        ? (session.safeExitActivations || 0) + 1
        : session.safeExitActivations || 0,
  };
}

export function revealHint({ pack, session, hintId }) {
  if (!pack || !session || !hintId) return session;
  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  const exists = (node?.hints || []).some((h) => h.id === hintId);
  if (!exists || session.revealedHintIds.includes(hintId)) {
    return session;
  }
  return {
    ...session,
    revealedHintIds: [...session.revealedHintIds, hintId],
  };
}

export function advanceToNextLevel({ pack, session }) {
  if (!pack || !session) return session;
  const orderedLevels = [...(pack.levels || [])].sort((a, b) => a.order - b.order);
  const currentIdx = orderedLevels.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIdx === -1 || currentIdx + 1 >= orderedLevels.length) {
    return session;
  }
  const nextLevel = orderedLevels[currentIdx + 1];
  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    lastDecision: null,
  };
}

export function restartCurrentLevel({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const keptHistory = session.history.filter((entry) => entry.levelId !== level.id);
  const score = keptHistory.reduce((sum, item) => sum + item.pointsEarned, 0);
  const maxPossibleScore = keptHistory.reduce((sum, item) => sum + item.maxNodePoints, 0);
  const levelHintIds = new Set(
    level.nodes.flatMap((n) => (n.hints || []).map((h) => h.id))
  );

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    score,
    maxPossibleScore,
    completedLevelIds: session.completedLevelIds.filter((id) => id !== level.id),
    revealedHintIds: session.revealedHintIds.filter((id) => !levelHintIds.has(id)),
    history: keptHistory,
    lastDecision: null,
  };
}

export function restartGame({ pack, session, referenceDate = new Date() }) {
  return createGameSession({
    pack,
    corridorCode: session?.corridorCode,
    mode: session?.mode || SIMULATOR_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function changeSessionCorridor({ pack, session, corridorCode }) {
  if (!pack || !session || !pack.corridorRules?.[corridorCode]) {
    return session;
  }
  return {
    ...session,
    corridorCode,
  };
}

export function getSessionSummary({ pack, session }) {
  const totalLevels = pack?.levels?.length || 0;
  const completedCount = session?.completedLevelIds?.length || 0;
  const score = session?.score || 0;
  const maxPossible = session?.maxPossibleScore || 0;
  const percent = maxPossible > 0 ? Math.round((score / maxPossible) * 100) : 0;

  const bands = [...(pack?.scoringRubric?.bands || [])].sort(
    (a, b) => b.minPercent - a.minPercent
  );
  const matchedBand =
    bands.find((b) => percent >= b.minPercent) || {
      label: 'Practice Complete',
      guidance: 'Review the verified requirements and emergency helplines anytime.',
    };

  return {
    score,
    maxPossibleScore: maxPossible,
    percent,
    completedCount,
    totalLevels,
    isAllLevelsComplete: totalLevels > 0 && completedCount >= totalLevels,
    safeExitActivations: session?.safeExitActivations || 0,
    learningBand: matchedBand.label,
    learningGuidance: matchedBand.guidance,
    untimed: true,
    // Explicit non-inference and non-competitive guarantees
    competitiveRanking: false,
    inferredEligibility: null,
    inferredCredibility: null,
    inferredLegalOutcome: null,
    inferredRisk: null,
    disclaimer: pack?.nonInferenceNotice || NON_INFERENCE_DISCLAIMER,
  };
}

export function getCorridorProvenanceBreakdown(
  pack,
  corridorCode,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  const corridor = pack?.corridorRules?.[corridorCode];
  if (!corridor) {
    return {
      corridor: null,
      availability: 'unavailable',
      verifiedRequirements: [],
      userReportedExperiences: [],
      staleCount: 0,
      unverifiedCount: 0,
    };
  }

  const verifiedIds = corridor.verifiedSourceIds || [];
  const communityIds = corridor.communityNoteIds || [];

  const verifiedRequirements = verifiedIds
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      ...src,
      provenance: evaluateSourceProvenance(src, { referenceDate, staleAfterDays }),
    }));

  const userReportedExperiences = communityIds
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      ...src,
      provenance: evaluateSourceProvenance(src, { referenceDate, staleAfterDays }),
    }));

  const allEvaluated = [...verifiedRequirements, ...userReportedExperiences];
  const staleCount = allEvaluated.filter((item) => item.provenance.isStale).length;
  const unverifiedCount = allEvaluated.filter((item) => !item.provenance.isVerified).length;

  return {
    corridor,
    availability: corridor.availability,
    verifiedRequirements,
    userReportedExperiences,
    staleCount,
    unverifiedCount,
  };
}

export function getDataVersionStatus({
  pack,
  corridorCode,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS,
}) {
  const breakdown = getCorridorProvenanceBreakdown(
    pack,
    corridorCode,
    referenceDate,
    staleAfterDays
  );

  const packAge = evaluateSourceProvenance(
    {
      id: pack?.id || 'pack',
      title: 'Scenario Pack',
      authority: 'Civic Help Setu',
      jurisdiction: 'Union of India',
      effectiveDate: pack?.reviewedAt || '2026-01-01',
      reviewedAt: pack?.reviewedAt || '2026-01-01',
      sourceType: 'verified_requirement',
      official: true,
      verificationStatus: 'verified',
      url: 'https://eshram.gov.in',
    },
    { referenceDate, staleAfterDays }
  );

  return {
    schemaVersion: pack?.schemaVersion || SAFE_MIGRATION_SCHEMA_VERSION,
    dataVersion: pack?.dataVersion || 'unknown',
    reviewedAt: pack?.reviewedAt || null,
    isPackStale: packAge.isStale,
    corridorAvailability: breakdown.availability,
    staleSourceCount: breakdown.staleCount,
    unverifiedSourceCount: breakdown.unverifiedCount,
    hasWarnings:
      packAge.isStale ||
      breakdown.staleCount > 0 ||
      breakdown.unverifiedCount > 0 ||
      breakdown.availability === 'unavailable',
  };
}

/**
 * Deterministic Engine for the Disability Benefit Journey Simulator (#3554).
 *
 * Guarantees:
 * - Branching and scoring are 100% deterministic pure functions.
 * - Every scored decision records reasoning, evidence provenance, and whether
 *   cited sources are verified statutory rules or unverified/user-reported.
 * - Untimed practice mode is supported with non-competitive learning feedback.
 * - Scores NEVER infer eligibility, credibility, legal outcomes, or risk.
 */

import {
  DISABILITY_JOURNEY_SCHEMA_VERSION,
  SOURCE_TYPES,
  evaluateSourceProvenance,
  resolveTextVariant,
  toIsoDate,
  validateScenarioPack,
} from '../data/disabilityJourneySchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Simulator scores measure practice with civic process barriers only. They never determine disability eligibility, applicant credibility, legal outcomes, or approval risk.';

export const SIMULATOR_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  GUIDED_CHALLENGE: 'guided_challenge',
});

const clampPercent = (num, denom) => {
  if (!denom || denom <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((num / denom) * 100)));
};

export function getLevelById(pack, levelId) {
  return pack?.levels?.find((lvl) => lvl.id === levelId) || null;
}

export function getNodeById(level, nodeId) {
  return level?.nodes?.find((node) => node.id === nodeId) || null;
}

/**
 * Inspects schema & data version status plus stale/unverified source counts.
 */
export function getDataVersionStatus({ pack, stateCode, referenceDate = new Date() }) {
  const validation = validateScenarioPack(pack);
  const stateRule = pack?.stateRules?.[stateCode] || null;
  const refIso = toIsoDate(referenceDate);

  const provenanceAudit = Object.values(pack?.sources || {}).map((source) => ({
    source,
    evaluation: evaluateSourceProvenance(source, refIso),
  }));

  const staleSources = provenanceAudit
    .filter((entry) => entry.evaluation.isStale)
    .map((entry) => entry.source.id);
  const unverifiedSources = provenanceAudit
    .filter((entry) => entry.evaluation.isUnverified)
    .map((entry) => entry.source.id);

  return {
    schemaVersion: pack?.schemaVersion || null,
    expectedSchemaVersion: DISABILITY_JOURNEY_SCHEMA_VERSION,
    dataVersion: pack?.dataVersion || null,
    reviewedAt: pack?.reviewedAt || null,
    referenceDate: refIso,
    valid: validation.valid,
    validationErrors: validation.errors,
    stateAvailable: stateRule?.availability === 'available',
    staleSources,
    unverifiedSources,
  };
}

/**
 * Resolves state-level verified requirements vs user-reported experiences.
 */
export function getStateProvenanceBreakdown(pack, stateCode, referenceDate = new Date()) {
  const rule = pack?.stateRules?.[stateCode] || null;
  if (!rule) {
    return {
      available: false,
      unavailableReason: 'No configuration found for the selected state or union territory.',
      rule: null,
      verifiedSources: [],
      userReportedSources: [],
      flaggedSources: [],
    };
  }

  const refIso = toIsoDate(referenceDate);
  const mapSource = (id) => {
    const src = pack?.sources?.[id];
    if (!src) return null;
    const status = evaluateSourceProvenance(src, refIso);
    return { ...src, provenance: status };
  };

  const verifiedSources = (rule.verifiedSourceIds || [])
    .map(mapSource)
    .filter((s) => s && s.sourceType === SOURCE_TYPES.VERIFIED_REQUIREMENT);

  const userReportedSources = (rule.communityNoteIds || [])
    .map(mapSource)
    .filter((s) => s && s.sourceType === SOURCE_TYPES.USER_REPORTED_EXPERIENCE);

  const all = [...verifiedSources, ...userReportedSources];
  const flaggedSources = all.filter((s) => s.provenance.isStale || s.provenance.isUnverified);

  return {
    available: rule.availability === 'available',
    unavailableReason: rule.unavailableReason || null,
    rule,
    verifiedSources,
    userReportedSources,
    flaggedSources,
  };
}

/**
 * Initializes a deterministic simulator session.
 */
export function createSimulationSession({
  pack,
  stateCode = 'IN-DL',
  mode = SIMULATOR_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
}) {
  const validation = validateScenarioPack(pack);
  if (!validation.valid) {
    throw new Error(`Invalid scenario pack: ${validation.errors[0]?.reason || 'Schema failure'}`);
  }

  const resolvedStateCode = pack.stateRules[stateCode]
    ? stateCode
    : Object.keys(pack.stateRules)[0];

  const firstLevel = pack.levels[0];
  return {
    schemaVersion: pack.schemaVersion,
    packId: pack.id,
    dataVersion: pack.dataVersion,
    stateCode: resolvedStateCode,
    mode,
    untimed: mode === SIMULATOR_MODES.PRACTICE_UNTIMED,
    currentLevelId: firstLevel.id,
    currentNodeId: firstLevel.entryNodeId,
    completedLevelIds: [],
    decisions: [],
    hintsRevealed: {},
    scoreEarned: 0,
    maxPossibleScore: computePackMaxScore(pack),
    barriersFixed: 0,
    barriersEncountered: 0,
    startedAt: toIsoDate(referenceDate),
    updatedAt: toIsoDate(referenceDate),
  };
}

/**
 * Computes maximum reachable score deterministically from the first optimal path
 * of each level (capped at maxScorePerDecision per non-terminal checkpoint visited).
 */
export function computeLevelMaxScore(level, pack) {
  if (!level || !Array.isArray(level.nodes)) return 0;
  // Walk BFS/DAG longest path to avoid infinite loops and compute exact max points
  const visited = new Set();
  const dfs = (nodeId) => {
    const node = getNodeById(level, nodeId);
    if (!node || node.isTerminal || visited.has(nodeId)) return 0;
    visited.add(nodeId);
    let best = 0;
    for (const opt of node.options || []) {
      const cap = Math.min(opt.points, pack?.scoringRubric?.maxScorePerDecision ?? opt.points);
      const branchScore = cap + (opt.nextNodeId ? dfs(opt.nextNodeId) : 0);
      if (branchScore > best) best = branchScore;
    }
    visited.delete(nodeId);
    return best;
  };
  return dfs(level.entryNodeId);
}

export function computePackMaxScore(pack) {
  return (pack?.levels || []).reduce((sum, lvl) => sum + computeLevelMaxScore(lvl, pack), 0);
}

/**
 * Applies a citizen's branching choice at the current node deterministically.
 */
export function applyDecision({
  session,
  pack,
  levelId = session.currentLevelId,
  nodeId = session.currentNodeId,
  optionId,
  referenceDate = new Date(),
}) {
  if (!session || !pack) {
    throw new Error('Session and scenario pack are required.');
  }

  const level = getLevelById(pack, levelId);
  if (!level) throw new Error(`Unknown level "${levelId}".`);

  const node = getNodeById(level, nodeId);
  if (!node || node.isTerminal) {
    throw new Error(`Node "${nodeId}" is not an active decision node.`);
  }

  const option = (node.options || []).find((opt) => opt.id === optionId);
  if (!option) {
    throw new Error(`Unknown decision option "${optionId}" at node "${nodeId}".`);
  }

  const alreadyAnswered = session.decisions.some(
    (d) => d.levelId === level.id && d.nodeId === node.id
  );
  if (alreadyAnswered) {
    throw new Error(`Decision already recorded for node "${nodeId}". Restart level to replay.`);
  }

  const refIso = toIsoDate(referenceDate);
  const maxPerDecision = pack.scoringRubric?.maxScorePerDecision ?? 25;
  const awardedPoints = Math.min(option.points, maxPerDecision);

  const evidence = (option.evidenceSourceIds || [])
    .map((id) => pack.sources?.[id])
    .filter(Boolean)
    .map((src) => ({
      id: src.id,
      title: src.title,
      jurisdiction: src.jurisdiction,
      effectiveDate: src.effectiveDate,
      reviewedAt: src.reviewedAt,
      sourceType: src.sourceType,
      url: src.url,
      provenance: evaluateSourceProvenance(src, refIso),
    }));

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: option.id,
    points: awardedPoints,
    outcomeKind: option.outcomeKind || 'recorded',
    reasoning: option.reasoning,
    barrierTag: node.barrierTag || null,
    evidence,
    hasUnverifiedOrStaleEvidence: evidence.some(
      (e) => e.provenance.isUnverified || e.provenance.isStale
    ),
    decidedAt: refIso,
  };

  const nextNodeId = option.nextNodeId;
  const nextNode = nextNodeId ? getNodeById(level, nextNodeId) : null;
  const levelCompleted = Boolean(nextNode?.isTerminal || nextNodeId === null);

  const nextCompletedLevels = levelCompleted
    ? Array.from(new Set([...session.completedLevelIds, level.id]))
    : [...session.completedLevelIds];

  const nextBarriersFixed =
    session.barriersFixed + (option.outcomeKind === 'barrier_fixed' ? 1 : 0);
  const nextBarriersEncountered =
    session.barriersEncountered + (option.outcomeKind === 'barrier_hit' ? 1 : 0);

  return {
    ...session,
    currentLevelId: level.id,
    currentNodeId: nextNodeId || node.id,
    completedLevelIds: nextCompletedLevels,
    decisions: [...session.decisions, decisionRecord],
    scoreEarned: session.scoreEarned + awardedPoints,
    barriersFixed: nextBarriersFixed,
    barriersEncountered: nextBarriersEncountered,
    updatedAt: refIso,
  };
}

/**
 * Advances to the next level when the current level reached its terminal node.
 */
export function advanceToNextLevel({ session, pack }) {
  const idx = pack.levels.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (idx === -1 || idx + 1 >= pack.levels.length) {
    return { session, advanced: false, completedAllLevels: true };
  }
  const nextLevel = pack.levels[idx + 1];
  return {
    advanced: true,
    completedAllLevels: false,
    session: {
      ...session,
      currentLevelId: nextLevel.id,
      currentNodeId: nextLevel.entryNodeId,
    },
  };
}

/**
 * Reveals a hint for a node (non-penalizing in untimed practice mode).
 */
export function revealHint({ session, pack, levelId = session.currentLevelId, nodeId = session.currentNodeId }) {
  const level = getLevelById(pack, levelId);
  const node = getNodeById(level, nodeId);
  const hints = node?.hints || [];
  const key = `${levelId}:${nodeId}`;
  const currentCount = session.hintsRevealed[key] || 0;
  const nextCount = Math.min(hints.length, currentCount + 1);

  return {
    ...session,
    hintsRevealed: {
      ...session.hintsRevealed,
      [key]: nextCount,
    },
  };
}

/**
 * Switches state/jurisdiction configuration without altering existing completed progress.
 */
export function changeSessionStateRule({ session, pack, stateCode }) {
  if (!pack?.stateRules?.[stateCode]) {
    throw new Error(`Unsupported state code "${stateCode}".`);
  }
  return {
    ...session,
    stateCode,
  };
}

/**
 * Restarts only the current level, preserving other completed levels cleanly.
 */
export function restartCurrentLevel({ session, pack, referenceDate = new Date() }) {
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  const remainingDecisions = session.decisions.filter((d) => d.levelId !== level.id);
  const remainingHints = Object.fromEntries(
    Object.entries(session.hintsRevealed || {}).filter(([k]) => !k.startsWith(`${level.id}:`))
  );

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    completedLevelIds: session.completedLevelIds.filter((id) => id !== level.id),
    decisions: remainingDecisions,
    hintsRevealed: remainingHints,
    scoreEarned: remainingDecisions.reduce((sum, d) => sum + d.points, 0),
    barriersFixed: remainingDecisions.filter((d) => d.outcomeKind === 'barrier_fixed').length,
    barriersEncountered: remainingDecisions.filter((d) => d.outcomeKind === 'barrier_hit').length,
    updatedAt: toIsoDate(referenceDate),
  };
}

/**
 * Builds a complete, non-competitive learning summary with strict non-inference safeguards.
 */
export function getSessionSummary({ session, pack, isPlainLanguage = false, referenceDate = new Date() }) {
  const maxScore = session.maxPossibleScore || computePackMaxScore(pack);
  const percent = clampPercent(session.scoreEarned, maxScore);

  const bands = [...(pack.scoringRubric?.bands || [])].sort(
    (a, b) => b.minPercent - a.minPercent
  );
  const matchedBand = bands.find((b) => percent >= b.minPercent) || bands[bands.length - 1];

  const allLevelsComplete = pack.levels.every((lvl) =>
    session.completedLevelIds.includes(lvl.id)
  );

  const totalHintsUsed = Object.values(session.hintsRevealed || {}).reduce(
    (sum, n) => sum + n,
    0
  );

  return {
    packId: pack.id,
    dataVersion: pack.dataVersion,
    schemaVersion: pack.schemaVersion,
    stateCode: session.stateCode,
    practiceMode: session.untimed,
    competitiveRanking: false,
    scoreEarned: session.scoreEarned,
    maxPossibleScore: maxScore,
    percent,
    learningBandLabel: matchedBand
      ? resolveTextVariant(matchedBand.label, isPlainLanguage)
      : 'Practice Summary',
    learningFeedback: matchedBand
      ? resolveTextVariant(matchedBand.feedback, isPlainLanguage)
      : '',
    levelsCompletedCount: session.completedLevelIds.length,
    totalLevelsCount: pack.levels.length,
    allLevelsComplete,
    barriersFixed: session.barriersFixed,
    barriersEncountered: session.barriersEncountered,
    totalHintsUsed,
    // Explicit non-inference guardrails required by #3554
    inferredEligibility: null,
    inferredCredibility: null,
    inferredLegalOutcome: null,
    inferredRisk: null,
    nonInferenceNotice: pack.nonInferenceNotice || NON_INFERENCE_DISCLAIMER,
    stateProvenance: getStateProvenanceBreakdown(pack, session.stateCode, referenceDate),
  };
}

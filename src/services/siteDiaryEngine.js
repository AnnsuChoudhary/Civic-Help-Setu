import {
  INVESTIGATOR_MODES,
  SITE_DIARY_DATA_VERSION,
  SITE_DIARY_SCHEMA_VERSION,
  evaluateSourceProvenance,
  validateScenarioPack,
} from '../data/siteDiarySchema.js';

/**
 * Deterministic Public Works Site Diary Investigator engine (#3552).
 *
 * Guarantees:
 * - Pure, deterministic state transitions for branching decisions and chronology ordering
 * - Untimed practice modes only (no countdowns or time penalties)
 * - Hint reveals never deduct points
 * - Every decision carries explicit reasoning and traceable source/evidence IDs
 * - Non-competitive, non-inference summaries (never infers eligibility, credibility, legal outcomes, or risk)
 */

function computeLevelMaxPoints(level) {
  if (!level || !Array.isArray(level.nodes)) return 0;
  const nodeMap = new Map(level.nodes.map((n) => [n.id, n]));
  const memo = new Map();

  function maxFrom(nodeId, visiting = new Set()) {
    if (!nodeId || visiting.has(nodeId)) return 0;
    if (memo.has(nodeId)) return memo.get(nodeId);
    const node = nodeMap.get(nodeId);
    if (!node || node.isTerminal) {
      memo.set(nodeId, 0);
      return 0;
    }
    const nextVisiting = new Set(visiting);
    nextVisiting.add(nodeId);
    let best = 0;
    for (const opt of node.options || []) {
      const candidate = (opt.points || 0) + maxFrom(opt.nextNodeId, nextVisiting);
      if (candidate > best) best = candidate;
    }
    memo.set(nodeId, best);
    return best;
  }

  return maxFrom(level.entryNodeId);
}

export function computeMaxPossibleScore(pack) {
  if (!pack || !Array.isArray(pack.levels)) return 0;
  return pack.levels.reduce((sum, lvl) => sum + computeLevelMaxPoints(lvl), 0);
}

function buildInitialChronologyOrders(pack) {
  const orders = {};
  (pack?.levels || []).forEach((level) => {
    if (Array.isArray(level.chronologyEvents) && level.chronologyEvents.length > 0) {
      // Deterministic starting order (swap first/last or reverse so player sequences them)
      const ids = level.chronologyEvents.map((ev) => ev.id);
      if (ids.length >= 4) {
        orders[level.id] = [ids[2], ids[0], ids[3], ids[1], ...ids.slice(4)];
      } else {
        orders[level.id] = [...ids].reverse();
      }
    }
  });
  return orders;
}

export function createInvestigationSession(
  pack,
  { worksiteCode = null, mode = INVESTIGATOR_MODES[0] } = {}
) {
  const validation = validateScenarioPack(pack);
  if (!validation.valid) {
    throw new Error(`Invalid scenario pack: ${validation.errors.join('; ')}`);
  }

  const chosenWorksite =
    pack.worksites.find((w) => w.worksiteCode === worksiteCode) ||
    pack.worksites.find((w) => w.availability === 'available') ||
    pack.worksites[0];

  const safeMode = INVESTIGATOR_MODES.includes(mode) ? mode : INVESTIGATOR_MODES[0];
  const firstLevel = pack.levels[0];

  return {
    packId: pack.packId,
    schemaVersion: pack.schemaVersion || SITE_DIARY_SCHEMA_VERSION,
    dataVersion: pack.dataVersion || SITE_DIARY_DATA_VERSION,
    worksiteCode: chosenWorksite.worksiteCode,
    mode: safeMode,
    timed: false,
    currentLevelIndex: 0,
    currentNodeId: firstLevel.entryNodeId,
    score: 0,
    maxScore: computeMaxPossibleScore(pack),
    revealedHintIds: [],
    decisions: [],
    chronologyOrders: buildInitialChronologyOrders(pack),
    chronologyChecked: {},
    completedLevelIds: [],
    isComplete: false,
  };
}

export function getCurrentLevel(pack, session) {
  if (!pack?.levels?.length || !session) return null;
  return pack.levels[session.currentLevelIndex] || null;
}

export function getCurrentNode(pack, session) {
  const level = getCurrentLevel(pack, session);
  if (!level) return null;
  return level.nodes.find((n) => n.id === session.currentNodeId) || null;
}

export function getSelectedWorksite(pack, session) {
  if (!pack?.worksites?.length) return null;
  return (
    pack.worksites.find((w) => w.worksiteCode === session?.worksiteCode) ||
    pack.worksites[0]
  );
}

export function setSessionWorksite(pack, session, worksiteCode) {
  const exists = pack?.worksites?.some((w) => w.worksiteCode === worksiteCode);
  if (!exists) return session;
  return {
    ...session,
    worksiteCode,
  };
}

export function setSessionMode(session, mode) {
  if (!INVESTIGATOR_MODES.includes(mode)) return session;
  return {
    ...session,
    mode,
    timed: false,
  };
}

export function revealHint(pack, session, hintId) {
  const node = getCurrentNode(pack, session);
  if (!node || !Array.isArray(node.hints)) return session;
  const hintExists = node.hints.some((h) => h.id === hintId);
  if (!hintExists) return session;
  if (session.revealedHintIds.includes(hintId)) return session;

  return {
    ...session,
    revealedHintIds: [...session.revealedHintIds, hintId],
  };
}

export function moveChronologyEvent(pack, session, levelId, eventId, direction) {
  const level = pack?.levels?.find((l) => l.id === levelId);
  if (!level || !Array.isArray(level.chronologyEvents)) return session;

  const currentOrder =
    session.chronologyOrders?.[levelId] || level.chronologyEvents.map((e) => e.id);
  const idx = currentOrder.indexOf(eventId);
  if (idx === -1) return session;

  const targetIdx = direction === 'up' ? idx - 1 : direction === 'down' ? idx + 1 : idx;
  if (targetIdx < 0 || targetIdx >= currentOrder.length || targetIdx === idx) {
    return session;
  }

  const nextOrder = [...currentOrder];
  const [item] = nextOrder.splice(idx, 1);
  nextOrder.splice(targetIdx, 0, item);

  const nextChecked = { ...(session.chronologyChecked || {}) };
  delete nextChecked[levelId];

  return {
    ...session,
    chronologyOrders: {
      ...(session.chronologyOrders || {}),
      [levelId]: nextOrder,
    },
    chronologyChecked: nextChecked,
  };
}

export function checkChronologyOrder(pack, session, levelId) {
  const level = pack?.levels?.find((l) => l.id === levelId);
  if (!level || !Array.isArray(level.chronologyEvents) || level.chronologyEvents.length === 0) {
    return session;
  }

  const expectedIds = [...level.chronologyEvents]
    .sort((a, b) => a.expectedOrder - b.expectedOrder)
    .map((e) => e.id);

  const currentOrder =
    session.chronologyOrders?.[levelId] || level.chronologyEvents.map((e) => e.id);

  let matchedCount = 0;
  expectedIds.forEach((id, index) => {
    if (currentOrder[index] === id) {
      matchedCount += 1;
    }
  });

  const totalCount = expectedIds.length;
  const isExactOrder = matchedCount === totalCount;

  return {
    ...session,
    chronologyChecked: {
      ...(session.chronologyChecked || {}),
      [levelId]: {
        matchedCount,
        totalCount,
        isExactOrder,
        expectedIds,
      },
    },
  };
}

export function applyInvestigationDecision(pack, session, optionId) {
  const level = getCurrentLevel(pack, session);
  const node = getCurrentNode(pack, session);
  if (!level || !node || node.isTerminal) return session;

  const option = (node.options || []).find((o) => o.id === optionId);
  if (!option) return session;

  // Prevent duplicate submission on the exact same node
  const alreadyAnswered = session.decisions.some(
    (d) => d.levelId === level.id && d.nodeId === node.id
  );
  if (alreadyAnswered) return session;

  const nextNode = level.nodes.find((n) => n.id === option.nextNodeId) || null;
  const reachedTerminal = Boolean(nextNode && nextNode.isTerminal);
  const completedLevelIds =
    reachedTerminal && !session.completedLevelIds.includes(level.id)
      ? [...session.completedLevelIds, level.id]
      : session.completedLevelIds;

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: option.id,
    outcomeKind: option.outcomeKind,
    points: option.points,
    reasoning: option.reasoning,
    evidenceSourceIds: [...(option.evidenceSourceIds || [])],
    evidenceItemIds: [...(option.evidenceItemIds || [])],
  };

  const nextDecisions = [...session.decisions, decisionRecord];
  const nextScore = nextDecisions.reduce((sum, d) => sum + (d.points || 0), 0);

  return {
    ...session,
    currentNodeId: option.nextNodeId || node.id,
    score: nextScore,
    decisions: nextDecisions,
    completedLevelIds,
  };
}

export function advanceToNextLevel(pack, session) {
  if (!pack?.levels?.length || !session) return session;
  const nextIndex = session.currentLevelIndex + 1;
  if (nextIndex >= pack.levels.length) {
    return {
      ...session,
      isComplete: true,
    };
  }
  const nextLevel = pack.levels[nextIndex];
  return {
    ...session,
    currentLevelIndex: nextIndex,
    currentNodeId: nextLevel.entryNodeId,
    isComplete: false,
  };
}

export function jumpToLevel(pack, session, levelIndex) {
  if (!pack?.levels?.length || !session) return session;
  if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= pack.levels.length) {
    return session;
  }
  const targetLevel = pack.levels[levelIndex];
  const existingForLevel = session.decisions.filter((d) => d.levelId === targetLevel.id);
  let targetNodeId = targetLevel.entryNodeId;
  if (existingForLevel.length > 0) {
    const lastDecision = existingForLevel[existingForLevel.length - 1];
    const lastNode = targetLevel.nodes.find((n) => n.id === lastDecision.nodeId);
    const chosenOpt = lastNode?.options?.find((o) => o.id === lastDecision.optionId);
    if (chosenOpt?.nextNodeId) {
      targetNodeId = chosenOpt.nextNodeId;
    }
  }
  return {
    ...session,
    currentLevelIndex: levelIndex,
    currentNodeId: targetNodeId,
    isComplete: false,
  };
}

export function restartCurrentLevel(pack, session) {
  const level = getCurrentLevel(pack, session);
  if (!level) return session;

  const remainingDecisions = session.decisions.filter((d) => d.levelId !== level.id);
  const nextScore = remainingDecisions.reduce((sum, d) => sum + (d.points || 0), 0);
  const nextCompleted = session.completedLevelIds.filter((id) => id !== level.id);

  const levelNodeHintIds = new Set(
    level.nodes.flatMap((n) => (n.hints || []).map((h) => h.id))
  );
  const nextHints = session.revealedHintIds.filter((id) => !levelNodeHintIds.has(id));

  const initialOrders = buildInitialChronologyOrders(pack);
  const nextChronologyOrders = { ...(session.chronologyOrders || {}) };
  if (initialOrders[level.id]) {
    nextChronologyOrders[level.id] = initialOrders[level.id];
  }
  const nextChecked = { ...(session.chronologyChecked || {}) };
  delete nextChecked[level.id];

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    score: nextScore,
    decisions: remainingDecisions,
    completedLevelIds: nextCompleted,
    revealedHintIds: nextHints,
    chronologyOrders: nextChronologyOrders,
    chronologyChecked: nextChecked,
    isComplete: false,
  };
}

export function restartInvestigation(pack, session) {
  return createInvestigationSession(pack, {
    worksiteCode: session?.worksiteCode || null,
    mode: session?.mode || INVESTIGATOR_MODES[0],
  });
}

export function getPackSourceProvenance(pack, worksiteCode = null, referenceDate = new Date()) {
  const worksite =
    pack?.worksites?.find((w) => w.worksiteCode === worksiteCode) ||
    pack?.worksites?.[0] ||
    null;

  const sourceReviews = (pack?.sources || []).map((source) => ({
    source,
    provenance: evaluateSourceProvenance(source, referenceDate),
  }));

  const verifiedSources = sourceReviews.filter((r) => !r.provenance.isUnverified);
  const unverifiedSources = sourceReviews.filter((r) => r.provenance.isUnverified);
  const staleSources = sourceReviews.filter((r) => r.provenance.isStale);

  return {
    worksite,
    sourceReviews,
    verifiedSources,
    unverifiedSources,
    staleSources,
    hasStaleOrUnverified: unverifiedSources.length > 0 || staleSources.length > 0,
  };
}

export function getSessionProgressSummary(pack, session, referenceDate = new Date()) {
  const totalLevels = pack?.levels?.length || 0;
  const completedLevels = session?.completedLevelIds?.length || 0;
  const percentage = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

  const verifiedFindingsCount = (session?.decisions || []).filter(
    (d) => d.outcomeKind === 'verified_finding'
  ).length;
  const cautiousCount = (session?.decisions || []).filter(
    (d) => d.outcomeKind === 'cautious_verification'
  ).length;
  const unsupportedRiskCount = (session?.decisions || []).filter(
    (d) => d.outcomeKind === 'unsupported_allegation_risk'
  ).length;
  const missedGapCount = (session?.decisions || []).filter(
    (d) => d.outcomeKind === 'missed_gap'
  ).length;

  const provenance = getPackSourceProvenance(pack, session?.worksiteCode, referenceDate);

  return {
    totalLevels,
    completedLevels,
    percentage,
    score: session?.score || 0,
    maxScore: session?.maxScore || 0,
    verifiedFindingsCount,
    cautiousCount,
    unsupportedRiskCount,
    missedGapCount,
    timed: false,
    competitiveRanking: false,
    inferredEligibility: null,
    inferredCredibility: null,
    inferredLegalOutcome: null,
    inferredRisk: null,
    worksite: provenance.worksite,
    hasStaleOrUnverified: provenance.hasStaleOrUnverified,
  };
}

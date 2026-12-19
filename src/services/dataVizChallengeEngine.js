/**
 * @file dataVizChallengeEngine.js
 * @description Deterministic state machine, chart spec patching, automated statistical
 * honesty checks, provenance staleness checks, and scoring summary for the
 * Public Data Visualisation Challenge (#3549).
 */

export const PRACTICE_MODE = 'untimed';
export const DEFAULT_STALE_SOURCE_DAYS = 180;

function cloneVizSpec(spec) {
  if (!spec || typeof spec !== 'object') return null;
  return {
    ...spec,
    caveats: Array.isArray(spec.caveats) ? [...spec.caveats] : [],
    misleadingFlags: Array.isArray(spec.misleadingFlags) ? [...spec.misleadingFlags] : [],
  };
}

export function applyVizPatch(currentSpec, patch) {
  const base = cloneVizSpec(currentSpec) || {
    chartType: 'bar',
    scaleMode: 'zero_baseline',
    yAxisMin: 0,
    yAxisMax: 100,
    denominatorMode: 'percentage_rate',
    aggregationMode: 'disaggregated_subgroups',
    caveats: [],
    misleadingFlags: [],
  };
  if (!patch || typeof patch !== 'object') return base;
  return {
    ...base,
    ...patch,
    caveats: Array.isArray(patch.caveats) ? [...patch.caveats] : base.caveats,
    misleadingFlags: Array.isArray(patch.misleadingFlags)
      ? [...patch.misleadingFlags]
      : base.misleadingFlags,
  };
}

/**
 * Computes maximum achievable interpretability and honesty scores for a level DAG.
 */
export function computeLevelMaxScores(level) {
  const nodeMap = new Map((level?.nodes || []).map((n) => [n.id, n]));
  const memo = new Map();

  function dfs(nodeId, visiting) {
    if (memo.has(nodeId)) return memo.get(nodeId);
    const node = nodeMap.get(nodeId);
    if (!node || node.isTerminal) {
      return { interpretability: 0, honesty: 0, total: 0 };
    }
    if (visiting.has(nodeId)) {
      return { interpretability: 0, honesty: 0, total: 0 };
    }
    visiting.add(nodeId);

    let best = { interpretability: 0, honesty: 0, total: 0 };
    for (const opt of node.options || []) {
      const sub = dfs(opt.nextNodeId, visiting);
      const candTotal = (opt.points || 0) + sub.total;
      if (candTotal > best.total) {
        best = {
          interpretability: (opt.interpretabilityPoints || 0) + sub.interpretability,
          honesty: (opt.honestyPoints || 0) + sub.honesty,
          total: candTotal,
        };
      }
    }

    visiting.delete(nodeId);
    memo.set(nodeId, best);
    return best;
  }

  return dfs(level?.entryNodeId, new Set());
}

function buildInitialLevelState(level) {
  const entryNode = (level.nodes || []).find((n) => n.id === level.entryNodeId) || null;
  const initialSpec = cloneVizSpec(entryNode?.vizSpec || level.initialVizSpec);
  return {
    levelId: level.id,
    status: 'not_started',
    currentNodeId: level.entryNodeId,
    activeVizSpec: initialSpec,
    revealedHintIds: [],
    checkedDetectionIds: [],
    interpretabilityScore: 0,
    honestyScore: 0,
    score: 0,
    decisions: [],
  };
}

export function createChallengeSession({ pack, referenceDate = null } = {}) {
  const sortedLevels = [...(pack?.levels || [])].sort((a, b) => a.order - b.order);
  const firstLevel = sortedLevels[0] || null;

  const levelStates = {};
  for (const level of sortedLevels) {
    levelStates[level.id] = buildInitialLevelState(level);
  }
  if (firstLevel) {
    levelStates[firstLevel.id].status = 'in_progress';
  }

  const nowIso = (referenceDate instanceof Date ? referenceDate : new Date()).toISOString();

  return {
    schemaVersion: pack?.schemaVersion || '1.0.0',
    dataVersion: pack?.dataVersion || '2026.12.19-r1',
    packId: pack?.id || 'public-data-viz-challenge-pack',
    practiceMode: PRACTICE_MODE,
    currentLevelId: firstLevel?.id || null,
    currentNodeId: firstLevel?.entryNodeId || null,
    levelStates,
    completedLevelIds: [],
    history: [],
    lastFeedback: null,
    startedAt: nowIso,
  };
}

export function getCurrentLevel(session, pack) {
  if (!session || !pack?.levels) return null;
  return pack.levels.find((lvl) => lvl.id === session.currentLevelId) || null;
}

export function getCurrentLevelState(session, levelId = null) {
  if (!session?.levelStates) return null;
  const targetId = levelId || session.currentLevelId;
  return session.levelStates[targetId] || null;
}

export function getCurrentNode(session, pack) {
  const level = getCurrentLevel(session, pack);
  if (!level) return null;
  return (level.nodes || []).find((n) => n.id === session.currentNodeId) || null;
}

/**
 * Deterministic automated honesty checks evaluated against the active vizSpec.
 */
export function runAutomatedHonestyAudit(vizSpec) {
  if (!vizSpec) {
    return { passedCount: 0, totalCount: 0, checks: [] };
  }

  const flags = new Set(vizSpec.misleadingFlags || []);
  const checks = [
    {
      id: 'audit-scale-encoding',
      label: 'Axis & Chart Encoding Integrity',
      status:
        flags.has('truncated_y_axis') ||
        flags.has('invalid_part_to_whole_pie') ||
        vizSpec.scaleMode === 'truncated_axis' ||
        vizSpec.chartType === 'pie'
          ? 'fail'
          : 'pass',
      detail:
        vizSpec.chartType === 'pie'
          ? 'Pie slice encoding misrepresents independent rates that do not sum to 100%.'
          : vizSpec.scaleMode === 'truncated_axis' || flags.has('truncated_y_axis')
            ? `Truncated bar axis starts at ${vizSpec.yAxisMin} instead of 0, inflating small differences.`
            : vizSpec.chartType === 'dot' && vizSpec.yAxisMin > 0
              ? `Dot plot uses position encoding across ${vizSpec.yAxisMin}–${vizSpec.yAxisMax} with explicit origin notice.`
              : `Zero baseline (${vizSpec.yAxisMin}) preserves proportional visual comparison.`,
    },
    {
      id: 'audit-denominator',
      label: 'Denominator & Ascertainment Clarity',
      status:
        flags.has('missing_population_denominator') || flags.has('unreported_ascertainment_bias')
          ? 'fail'
          : flags.has('missing_numerator_denominator_table')
            ? 'warn'
            : 'pass',
      detail:
        flags.has('missing_population_denominator')
          ? 'Raw counts across unequal ward populations conceal true per-resident incidence.'
          : flags.has('unreported_ascertainment_bias')
            ? 'Low testing coverage is not disclosed alongside confirmed case counts.'
            : flags.has('missing_numerator_denominator_table')
              ? 'Rate is normalised, though raw numerators and population sizes should stay visible.'
              : 'Denominator normalisation and underlying counts are clearly documented.',
    },
    {
      id: 'audit-aggregation',
      label: 'Subgroup Disaggregation & Small-n Disclosure',
      status:
        flags.has('aggregation_bias_simpson') ||
        flags.has('silent_subgroup_omission') ||
        flags.has('unflagged_small_sample')
          ? 'fail'
          : flags.has('hidden_subgroup_divergence')
            ? 'warn'
            : 'pass',
      detail:
        flags.has('aggregation_bias_simpson')
          ? 'Pooled aggregate average reverses or hides an adverse subgroup trend.'
          : flags.has('silent_subgroup_omission')
            ? 'Small rural subgroup was dropped silently without disclosure.'
            : flags.has('unflagged_small_sample')
              ? 'Small-n percentage is shown without sample count or volatility warning.'
              : flags.has('hidden_subgroup_divergence')
                ? 'Footnote hints at variance without showing subgroup direction.'
                : 'Subgroups are disaggregated and small-sample counts remain transparent.',
    },
    {
      id: 'audit-window-caveats',
      label: 'Timeline Window, Axis Purity & Caveats',
      status:
        flags.has('cherry_picked_window') ||
        flags.has('spurious_dual_axis') ||
        flags.has('silent_interpolation_gap') ||
        flags.has('missing_coded_as_zero') ||
        vizSpec.scaleMode === 'dual_axis_unaligned'
          ? 'fail'
          : (vizSpec.caveats || []).length === 0
            ? 'warn'
            : 'pass',
      detail:
        flags.has('cherry_picked_window')
          ? 'Favourable seasonal window hides full-year cycle.'
          : flags.has('spurious_dual_axis') || vizSpec.scaleMode === 'dual_axis_unaligned'
            ? 'Unaligned dual Y-axes imply false causation between unrelated metrics.'
            : flags.has('missing_coded_as_zero')
              ? 'Missing sensor readings must never be plotted as zero.'
              : flags.has('silent_interpolation_gap')
                ? 'Line interpolates over a 3-week sensor outage without a break marker.'
                : 'Full timeline, single clean scale, and missing-data caveats are intact.',
    },
  ];

  return {
    passedCount: checks.filter((c) => c.status === 'pass').length,
    totalCount: checks.length,
    checks,
  };
}

export function toggleDetectionCheck(session, levelId, checkId) {
  const levelState = session?.levelStates?.[levelId];
  if (!levelState) return session;
  const existing = new Set(levelState.checkedDetectionIds || []);
  if (existing.has(checkId)) {
    existing.delete(checkId);
  } else {
    existing.add(checkId);
  }

  return {
    ...session,
    levelStates: {
      ...session.levelStates,
      [levelId]: {
        ...levelState,
        checkedDetectionIds: [...existing],
      },
    },
  };
}

export function revealChallengeHint(session, nodeId, pack) {
  const level = getCurrentLevel(session, pack);
  const node = getCurrentNode(session, pack);
  if (!level || !node || node.id !== nodeId) return session;

  const hints = node.hints || [];
  const levelState = session.levelStates[level.id];
  const revealed = new Set(levelState.revealedHintIds || []);
  const nextHint = hints.find((h) => !revealed.has(h.id));
  if (!nextHint) return session;

  revealed.add(nextHint.id);
  return {
    ...session,
    levelStates: {
      ...session.levelStates,
      [level.id]: {
        ...levelState,
        revealedHintIds: [...revealed],
      },
    },
  };
}

export function applyChallengeDecision(session, optionId, pack) {
  const level = getCurrentLevel(session, pack);
  const node = getCurrentNode(session, pack);
  if (!level || !node || node.isTerminal) return session;

  const option = (node.options || []).find((o) => o.id === optionId);
  if (!option) return session;

  const nextNode = (level.nodes || []).find((n) => n.id === option.nextNodeId);
  if (!nextNode) return session;

  const prevLevelState = session.levelStates[level.id];
  const updatedSpec = applyVizPatch(prevLevelState.activeVizSpec, option.appliedVizPatch);
  const isNowCompleted = nextNode.isTerminal === true;

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: option.id,
    outcomeKind: option.outcomeKind,
    interpretabilityPoints: option.interpretabilityPoints,
    honestyPoints: option.honestyPoints,
    points: option.points,
    evidenceSourceIds: [...option.evidenceSourceIds],
  };

  const completedSet = new Set(session.completedLevelIds || []);
  if (isNowCompleted) {
    completedSet.add(level.id);
  }

  return {
    ...session,
    currentNodeId: nextNode.id,
    completedLevelIds: [...completedSet],
    levelStates: {
      ...session.levelStates,
      [level.id]: {
        ...prevLevelState,
        status: isNowCompleted ? 'completed' : 'in_progress',
        currentNodeId: nextNode.id,
        activeVizSpec: updatedSpec,
        interpretabilityScore: prevLevelState.interpretabilityScore + option.interpretabilityPoints,
        honestyScore: prevLevelState.honestyScore + option.honestyPoints,
        score: prevLevelState.score + option.points,
        decisions: [...prevLevelState.decisions, decisionRecord],
      },
    },
    history: [...(session.history || []), decisionRecord],
    lastFeedback: {
      levelId: level.id,
      nodeId: node.id,
      optionId: option.id,
      optionLabel: option.label,
      outcomeKind: option.outcomeKind,
      interpretabilityPoints: option.interpretabilityPoints,
      honestyPoints: option.honestyPoints,
      points: option.points,
      reasoning: option.reasoning,
      readerImpact: option.readerImpact,
      evidenceSourceIds: [...option.evidenceSourceIds],
    },
  };
}

export function selectLevel(session, levelId, pack) {
  const targetLevel = (pack?.levels || []).find((lvl) => lvl.id === levelId);
  if (!targetLevel) return session;
  const existingState = session.levelStates?.[levelId] || buildInitialLevelState(targetLevel);
  return {
    ...session,
    currentLevelId: targetLevel.id,
    currentNodeId: existingState.currentNodeId || targetLevel.entryNodeId,
    levelStates: {
      ...session.levelStates,
      [targetLevel.id]: {
        ...existingState,
        status: existingState.status === 'not_started' ? 'in_progress' : existingState.status,
      },
    },
    lastFeedback: null,
  };
}

export function advanceToNextLevel(session, pack) {
  const sortedLevels = [...(pack?.levels || [])].sort((a, b) => a.order - b.order);
  const currentIndex = sortedLevels.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIndex === -1 || currentIndex >= sortedLevels.length - 1) {
    return session;
  }
  return selectLevel(session, sortedLevels[currentIndex + 1].id, pack);
}

export function restartLevel(session, levelId, pack) {
  const targetLevel = (pack?.levels || []).find((lvl) => lvl.id === levelId);
  if (!targetLevel) return session;

  const freshState = buildInitialLevelState(targetLevel);
  freshState.status = 'in_progress';

  return {
    ...session,
    currentLevelId: targetLevel.id,
    currentNodeId: targetLevel.entryNodeId,
    completedLevelIds: (session.completedLevelIds || []).filter((id) => id !== levelId),
    levelStates: {
      ...session.levelStates,
      [levelId]: freshState,
    },
    history: (session.history || []).filter((entry) => entry.levelId !== levelId),
    lastFeedback: null,
  };
}

export function restartChallenge(pack, referenceDate = null) {
  return createChallengeSession({ pack, referenceDate });
}

export function evaluateSourceProvenance(
  sources,
  referenceDate = new Date(),
  maxAgeDays = DEFAULT_STALE_SOURCE_DAYS
) {
  const refMs =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate || Date.now()).getTime();
  const verifiedOfficial = [];
  const flaggedStaleOrUnverified = [];

  for (const [id, src] of Object.entries(sources || {})) {
    const reviewedMs = new Date(`${src.reviewedAt}T00:00:00Z`).getTime();
    const ageDays = Number.isFinite(reviewedMs)
      ? Math.max(0, Math.floor((refMs - reviewedMs) / 86400000))
      : maxAgeDays + 1;

    const isUnverified = src.verificationStatus === 'unverified_community';
    const isStale = src.verificationStatus === 'stale_official' || ageDays > maxAgeDays;

    const enriched = {
      id,
      ...src,
      ageDays,
      isUnverified,
      isStale,
    };

    if (src.verificationStatus === 'verified_official' && !isStale) {
      verifiedOfficial.push(enriched);
    } else {
      flaggedStaleOrUnverified.push(enriched);
    }
  }

  return { verifiedOfficial, flaggedStaleOrUnverified };
}

export function summarizeChallengeProgress(session, pack) {
  const levels = [...(pack?.levels || [])].sort((a, b) => a.order - b.order);
  let interpretabilityScore = 0;
  let honestyScore = 0;
  let totalScore = 0;
  let maxInterpretability = 0;
  let maxHonesty = 0;
  let maxScore = 0;

  const skillBreakdown = [];

  for (const level of levels) {
    const levelState = session?.levelStates?.[level.id];
    const maxLevel = computeLevelMaxScores(level);

    interpretabilityScore += levelState?.interpretabilityScore || 0;
    honestyScore += levelState?.honestyScore || 0;
    totalScore += levelState?.score || 0;

    maxInterpretability += maxLevel.interpretability;
    maxHonesty += maxLevel.honesty;
    maxScore += maxLevel.total;

    skillBreakdown.push({
      levelId: level.id,
      title: level.title,
      skillFocus: level.skillFocus,
      status: levelState?.status || 'not_started',
      interpretabilityScore: levelState?.interpretabilityScore || 0,
      maxInterpretability: maxLevel.interpretability,
      honestyScore: levelState?.honestyScore || 0,
      maxHonesty: maxLevel.honesty,
      score: levelState?.score || 0,
      maxScore: maxLevel.total,
      hintsUsed: levelState?.revealedHintIds?.length || 0,
    });
  }

  const ratio = maxScore > 0 ? totalScore / maxScore : 0;
  const bands = [...(pack?.scoringRubric?.bands || [])].sort((a, b) => b.minRatio - a.minRatio);
  const learningBand = bands.find((b) => ratio >= b.minRatio) || bands[bands.length - 1] || null;

  return {
    interpretabilityScore,
    maxInterpretability,
    honestyScore,
    maxHonesty,
    totalScore,
    maxScore,
    ratio,
    completedCount: (session?.completedLevelIds || []).length,
    totalLevels: levels.length,
    allCompleted: levels.length > 0 && (session?.completedLevelIds || []).length >= levels.length,
    learningBand,
    skillBreakdown,
  };
}

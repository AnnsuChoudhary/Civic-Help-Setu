/**
 * @file cyberSafetyEngine.js
 * @description Pure, deterministic gameplay & cyber-defense scoring engine for the
 * Civic Cyber-Safety Escape Room (#3539). Handles multi-room branching, practice mode
 * (untimed, zero competitive pressure), clue inspection, hints, room restart, source
 * provenance auditing, and strict non-inference educational debrief summaries.
 */

import {
  CYBER_ESCAPE_SCHEMA_VERSION,
  DEFAULT_STALE_AFTER_DAYS,
  DEFENSE_DIMENSIONS,
  DIMENSION_META,
  ESCAPE_MODES,
  evaluateSourceProvenance,
} from '../data/cyberSafetySchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Training Only: Escape-room scores reflect fictional practice choices. They never infer a person’s legal eligibility, security risk profile, credibility, or entitlement.';

export function clampMetric(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getOrderedRooms(pack) {
  return [...(pack?.rooms || [])].sort((a, b) => a.order - b.order);
}

export function getRoomById(pack, roomId) {
  if (!pack || !Array.isArray(pack.rooms)) return null;
  return pack.rooms.find((room) => room.id === roomId) || null;
}

export function getNodeById(room, nodeId) {
  if (!room || !Array.isArray(room.nodes)) return null;
  return room.nodes.find((node) => node.id === nodeId) || null;
}

export function getDefaultAvailableScenarioId(pack) {
  const entries = Object.values(pack?.scenarios || {});
  const available = entries.find((sc) => sc?.availability === 'available');
  return available?.id || entries[0]?.id || 'ACCT-CITIZEN-SYNTH-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of DEFENSE_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    phishingDefense: 55,
    otpHygiene: 60,
    urlVerification: 50,
    impersonationResistance: 55,
    safeReporting: 50,
  };
}

export function computeDefenseReadinessIndex(metrics = {}) {
  const sum = DEFENSE_DIMENSIONS.reduce(
    (acc, dim) => acc + clampMetric(metrics[dim] ?? 0),
    0
  );
  return Math.round(sum / DEFENSE_DIMENSIONS.length);
}

export function createEscapeSession({
  pack,
  scenarioId = null,
  mode = ESCAPE_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const orderedRooms = getOrderedRooms(pack);
  const firstRoom = orderedRooms[0] || null;
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);

  const baselineMetrics = resolveBaselineMetrics(pack, resolvedScenarioId);

  return {
    schemaVersion: pack?.schemaVersion || CYBER_ESCAPE_SCHEMA_VERSION,
    packId: pack?.id || 'civic-cyber-safety-escape-room-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(ESCAPE_MODES).includes(mode)
      ? mode
      : ESCAPE_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentRoomId: firstRoom?.id || '',
    currentNodeId: firstRoom?.entryNodeId || '',
    metrics: baselineMetrics,
    score: 0,
    maxPossibleScore: 0,
    completedRoomIds: [],
    revealedHintIds: [],
    inspectedClueIds: [],
    history: [],
    lastDecision: null,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date().toISOString(),
  };
}

export function inspectClue(session, clueId) {
  if (!session || !clueId) return session;
  if ((session.inspectedClueIds || []).includes(clueId)) return session;
  return {
    ...session,
    inspectedClueIds: [...(session.inspectedClueIds || []), clueId],
  };
}

export function revealHint(session, hintId) {
  if (!session || !hintId) return session;
  if ((session.revealedHintIds || []).includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...(session.revealedHintIds || []), hintId],
  };
}

export function applyDecision(session, pack, optionId) {
  if (!session || !pack) return session;
  const room = getRoomById(pack, session.currentRoomId);
  const node = getNodeById(room, session.currentNodeId);
  if (!room || !node) return session;

  // Prevent duplicate submission for the same node if feedback is already awaiting continue
  if (
    session.lastDecision &&
    session.lastDecision.roomId === room.id &&
    session.lastDecision.nodeId === node.id
  ) {
    return session;
  }

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) return session;

  const preferredOption = (node.options || []).find(
    (opt) => opt.id === node.preferredOptionId
  );
  const nodeMaxPoints = Math.max(
    ...(node.options || []).map((opt) => opt.points || 0),
    0
  );

  const nextMetrics = { ...session.metrics };
  for (const dim of DEFENSE_DIMENSIONS) {
    const delta = chosen.metricDeltas?.[dim] ?? 0;
    nextMetrics[dim] = clampMetric((nextMetrics[dim] ?? 0) + delta);
  }

  const decisionRecord = {
    roomId: room.id,
    roomOrder: room.order,
    roomDomain: room.domain,
    nodeId: node.id,
    optionId: chosen.id,
    optionLabel: chosen.label,
    outcomeKind: chosen.outcomeKind,
    pointsEarned: chosen.points,
    nodeMaxPoints,
    isPreferred: chosen.id === node.preferredOptionId,
    preferredOptionId: node.preferredOptionId,
    preferredOptionLabel: preferredOption?.label || null,
    preferredEvidenceSummary: node.preferredEvidenceSummary,
    reasoning: chosen.reasoning,
    metricDeltas: { ...chosen.metricDeltas },
    evidenceSourceIds: [...(chosen.evidenceSourceIds || [])],
    nextNodeId: chosen.nextNodeId,
    roomCompleteAfterDecision: chosen.nextNodeId === null,
  };

  return {
    ...session,
    metrics: nextMetrics,
    score: (session.score || 0) + chosen.points,
    maxPossibleScore: (session.maxPossibleScore || 0) + nodeMaxPoints,
    history: [...(session.history || []), decisionRecord],
    lastDecision: decisionRecord,
  };
}

export function advanceAfterDecision(session, pack) {
  if (!session || !pack || !session.lastDecision) return session;
  const { roomId, nextNodeId } = session.lastDecision;
  const orderedRooms = getOrderedRooms(pack);
  const currentRoomIndex = orderedRooms.findIndex((room) => room.id === roomId);

  if (nextNodeId !== null) {
    return {
      ...session,
      currentNodeId: nextNodeId,
      lastDecision: null,
    };
  }

  const completedRoomIds = session.completedRoomIds.includes(roomId)
    ? [...session.completedRoomIds]
    : [...session.completedRoomIds, roomId];

  const nextRoom =
    currentRoomIndex >= 0 && currentRoomIndex + 1 < orderedRooms.length
      ? orderedRooms[currentRoomIndex + 1]
      : null;

  if (!nextRoom) {
    return {
      ...session,
      completedRoomIds,
      currentNodeId: '',
      lastDecision: null,
    };
  }

  return {
    ...session,
    completedRoomIds,
    currentRoomId: nextRoom.id,
    currentNodeId: nextRoom.entryNodeId,
    lastDecision: null,
  };
}

export function isEscapeComplete(session, pack) {
  if (!session || !pack) return false;
  const orderedRooms = getOrderedRooms(pack);
  if (orderedRooms.length === 0) return false;
  return orderedRooms.every((room) => session.completedRoomIds.includes(room.id));
}

export function restartCurrentRoom(session, pack) {
  if (!session || !pack) return session;
  const room = getRoomById(pack, session.currentRoomId);
  if (!room) return session;

  const remainingHistory = (session.history || []).filter(
    (entry) => entry.roomId !== room.id
  );
  const scenarioId = session.scenarioId;
  const metrics = resolveBaselineMetrics(pack, scenarioId);

  let score = 0;
  let maxPossibleScore = 0;
  for (const entry of remainingHistory) {
    score += entry.pointsEarned || 0;
    maxPossibleScore += entry.nodeMaxPoints || 0;
    for (const dim of DEFENSE_DIMENSIONS) {
      metrics[dim] = clampMetric(metrics[dim] + (entry.metricDeltas?.[dim] ?? 0));
    }
  }

  return {
    ...session,
    currentNodeId: room.entryNodeId,
    metrics,
    score,
    maxPossibleScore,
    completedRoomIds: session.completedRoomIds.filter((id) => id !== room.id),
    history: remainingHistory,
    lastDecision: null,
  };
}

export function switchScenario(session, pack, nextScenarioId, referenceDate = new Date()) {
  const mode = session?.mode || ESCAPE_MODES.PRACTICE_UNTIMED;
  return createEscapeSession({
    pack,
    scenarioId: nextScenarioId,
    mode,
    referenceDate,
  });
}

export function switchMode(session, nextMode) {
  if (!session) return session;
  const resolvedMode = Object.values(ESCAPE_MODES).includes(nextMode)
    ? nextMode
    : ESCAPE_MODES.PRACTICE_UNTIMED;
  return {
    ...session,
    mode: resolvedMode,
    untimed: true,
    competitiveRanking: false,
  };
}

export function getPackProvenanceSummary(
  pack,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  const sources = pack?.sources || [];
  const annotated = sources.map((source) => ({
    ...source,
    provenance: evaluateSourceProvenance(source, referenceDate, staleAfterDays),
  }));

  const verifiedFreshSources = annotated.filter(
    (s) => s.provenance.isVerifiedOfficial && !s.provenance.isStale
  );
  const flaggedSources = annotated.filter(
    (s) => s.provenance.isUnverified || s.provenance.isStale
  );

  return {
    sources: annotated,
    verifiedFreshSources,
    flaggedSources,
    staleCount: annotated.filter((s) => s.provenance.isStale).length,
    unverifiedCount: annotated.filter((s) => s.provenance.isUnverified).length,
  };
}

export function getDebriefSummary(session, pack, referenceDate = new Date()) {
  const orderedRooms = getOrderedRooms(pack);
  const history = session?.history || [];
  const totalDecisions = history.length;
  const preferredCount = history.filter((item) => item.isPreferred).length;
  const safeCount = history.filter((item) => item.outcomeKind === 'safe_containment').length;
  const cautionCount = history.filter((item) => item.outcomeKind === 'caution_exposure').length;
  const riskCount = history.filter((item) => item.outcomeKind === 'compromise_risk').length;

  const isPractice = session?.mode === ESCAPE_MODES.PRACTICE_UNTIMED;
  const readinessIndex = computeDefenseReadinessIndex(session?.metrics);

  const dimensionBreakdown = DEFENSE_DIMENSIONS.map((dim) => ({
    id: dim,
    label: DIMENSION_META[dim]?.label || dim,
    plainLabel: DIMENSION_META[dim]?.plainLabel || dim,
    score: clampMetric(session?.metrics?.[dim] ?? 0),
  }));

  const keyTakeaways = [];
  if ((session?.metrics?.phishingDefense ?? 0) >= 70) {
    keyTakeaways.push('You spotted urgent SMS/email traps and malicious .apk attachments before interacting.');
  } else {
    keyTakeaways.push('Always inspect urgency tactics, shortened URLs, and unknown .apk attachments.');
  }
  if ((session?.metrics?.otpHygiene ?? 0) >= 70) {
    keyTakeaways.push('You kept OTPs, PINs, and screen-sharing strictly off-limits.');
  } else {
    keyTakeaways.push('Remember: OTPs, PINs, and screen-sharing are never required to cancel errors or receive money.');
  }
  if ((session?.metrics?.urlVerification ?? 0) >= 70) {
    keyTakeaways.push('You verified .gov.in / .nic.in domains rather than trusting HTTPS padlocks alone.');
  } else {
    keyTakeaways.push('Check domain endings for .gov.in or .nic.in; fake portals can also display HTTPS padlocks.');
  }
  if ((session?.metrics?.safeReporting ?? 0) >= 70) {
    keyTakeaways.push('You preserved evidence and selected official reporting channels (1930, cybercrime.gov.in, Sanchar Saathi).');
  } else {
    keyTakeaways.push('Preserve screenshots/URLs and report via 1930, cybercrime.gov.in, or Sanchar Saathi Chakshu.');
  }

  return {
    educationalOnly: true,
    untimed: true,
    competitiveRanking: false,
    practiceMode: isPractice,
    inferredEligibility: null,
    inferredRisk: null,
    inferredCredibility: null,
    inferredEntitlement: null,
    disclaimer: NON_INFERENCE_DISCLAIMER,
    scenarioId: session?.scenarioId,
    roomsCompleted: session?.completedRoomIds?.length || 0,
    totalRooms: orderedRooms.length,
    totalDecisions,
    preferredCount,
    safeCount,
    cautionCount,
    riskCount,
    score: isPractice ? null : session?.score || 0,
    maxPossibleScore: isPractice ? null : session?.maxPossibleScore || 0,
    readinessIndex,
    hintsUsedCount: session?.revealedHintIds?.length || 0,
    cluesInspectedCount: session?.inspectedClueIds?.length || 0,
    dimensionBreakdown,
    keyTakeaways,
    provenanceSummary: getPackProvenanceSummary(pack, referenceDate),
  };
}

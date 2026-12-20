/**
 * @file municipalContractEngine.js
 * @description Pure, deterministic gameplay & contract-audit engine for the
 * Municipal Contract Monitor: Detect Delays and Scope Changes (#3547).
 * Handles multi-stage branching, 5-dimension audit parity tracking, anomaly flagging,
 * preferred-answer evidence evaluation, zero-penalty hints, source provenance auditing,
 * neutral evidence-backed follow-up brief synthesis, and strict non-inference disclaimers.
 */

import {
  ANOMALY_CATEGORY_LABELS,
  CONTRACT_MONITOR_SCHEMA_VERSION,
  DEFAULT_STALE_AFTER_DAYS,
  DIMENSION_META,
  MONITOR_DIMENSIONS,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../data/municipalContractSchema.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Scores and synthetic anomaly flags teach public-works oversight concepts. They never determine legal eligibility, contractor liability, official misconduct, creditworthiness, or entitlement.';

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
  return available?.id || entries[0]?.id || 'WARD-ROAD-DRAIN-01';
}

export function resolveBaselineMetrics(pack, scenarioId) {
  const scenario = pack?.scenarios?.[scenarioId];
  if (scenario?.availability === 'available' && scenario?.baselineMetrics) {
    const out = {};
    for (const dim of MONITOR_DIMENSIONS) {
      out[dim] = clampMetric(scenario.baselineMetrics[dim]);
    }
    return out;
  }
  return {
    estimateAlignment: 60,
    milestoneAccuracy: 50,
    scopeDiscipline: 45,
    paymentIntegrity: 45,
    evidenceNeutrality: 65,
  };
}

/**
 * Computes an illustrative contract health / audit parity snapshot from current metrics
 * and synthetic ledger rows. Explicitly marked illustrative & non-inferential.
 */
export function computeContractParitySnapshot({ pack, scenarioId, metrics = {}, flaggedAnomalyIds = [] } = {}) {
  const scenario = pack?.scenarios?.[scenarioId];
  const ledger = scenario?.contractLedger || {};
  const estimates = ledger.estimates || [];
  const milestones = ledger.milestones || [];
  const changeOrders = ledger.changeOrders || [];
  const siteReports = ledger.siteReports || [];
  const paymentReleases = ledger.paymentReleases || [];
  const signals = ledger.anomalySignals || [];

  const totalSanctionedInr = estimates.reduce((sum, e) => sum + (e.sanctionedInr || 0), 0);
  const totalBilledInr = estimates.reduce((sum, e) => sum + (e.billedOrQuotedInr || 0), 0);
  const estimateDeltaPct =
    totalSanctionedInr > 0
      ? Number((((totalBilledInr - totalSanctionedInr) / totalSanctionedInr) * 100).toFixed(1))
      : 0;

  const maxDelayDays = milestones.reduce(
    (max, m) => Math.max(max, typeof m.delayDays === 'number' ? m.delayDays : 0),
    0
  );
  const unapprovedChangeOrdersCount = changeOrders.filter((co) =>
    String(co.approvalStatus || '').toLowerCase().includes('unapproved')
  ).length;
  const siteGapsCount = siteReports.filter(
    (sr) => String(sr.verificationState || '').toLowerCase().includes('gap')
  ).length;
  const totalPaymentsInr = paymentReleases.reduce((sum, p) => sum + (p.amountInr || 0), 0);

  const auditReadinessIndex = Math.round(
    MONITOR_DIMENSIONS.reduce((sum, dim) => sum + clampMetric(metrics[dim] ?? 0), 0) /
      MONITOR_DIMENSIONS.length
  );

  return {
    illustrativeOnly: true,
    totalSanctionedInr,
    totalBilledInr,
    estimateDeltaPct,
    maxDelayDays,
    unapprovedChangeOrdersCount,
    siteGapsCount,
    totalPaymentsInr,
    totalSignalsCount: signals.length,
    flaggedSignalsCount: flaggedAnomalyIds.filter((id) =>
      signals.some((sig) => sig.id === id)
    ).length,
    auditReadinessIndex,
  };
}

export function createMonitorSession({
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
    schemaVersion: pack?.schemaVersion || CONTRACT_MONITOR_SCHEMA_VERSION,
    packId: pack?.id || 'municipal-contract-monitor-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    mode: Object.values(SIMULATOR_MODES).includes(mode)
      ? mode
      : SIMULATOR_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentLevelId: firstLevel?.id || '',
    currentNodeId: firstLevel?.entryNodeId || '',
    metrics: baselineMetrics,
    score: 0,
    maxPossibleScore: 0,
    completedLevelIds: [],
    revealedHintIds: [],
    flaggedAnomalyIds: [],
    history: [],
    lastDecision: null,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function toggleAnomalyFlag({ pack, session, signalId }) {
  if (!pack || !session || !signalId) return session;
  const scenario = pack.scenarios?.[session.scenarioId];
  const validIds = new Set((scenario?.contractLedger?.anomalySignals || []).map((s) => s.id));
  if (!validIds.has(signalId)) return session;

  const current = new Set(session.flaggedAnomalyIds || []);
  if (current.has(signalId)) {
    current.delete(signalId);
  } else {
    current.add(signalId);
  }

  return {
    ...session,
    flaggedAnomalyIds: [...current],
  };
}

export function applyDecision({ pack, session, optionId, referenceDate = new Date() }) {
  if (!pack || !session) return session;
  const scenario = pack.scenarios?.[session.scenarioId];
  if (scenario?.availability === 'unavailable') return session;

  const level = getLevelById(pack, session.currentLevelId);
  const node = getNodeById(level, session.currentNodeId);
  if (!level || !node || node.isTerminal) {
    return session;
  }

  const chosen = (node.options || []).find((opt) => opt.id === optionId);
  if (!chosen) return session;

  // Prevent duplicate submission for the same node
  if (session.history.some((entry) => entry.levelId === level.id && entry.nodeId === node.id)) {
    return session;
  }

  const preferredOption = (node.options || []).find((opt) => opt.isPreferred) || chosen;
  const maxNodeScore = Math.max(
    ...(node.options || []).map((opt) => (typeof opt.scoreDelta === 'number' ? opt.scoreDelta : 0)),
    0
  );

  const nextMetrics = {};
  for (const dim of MONITOR_DIMENSIONS) {
    const base = session.metrics?.[dim] ?? 50;
    const delta = chosen.dimensionDeltas?.[dim] ?? 0;
    nextMetrics[dim] = clampMetric(base + delta);
  }

  const nextNodeId = chosen.nextNodeId || node.id;
  const nextNode = getNodeById(level, nextNodeId);
  const reachedTerminal = Boolean(chosen.nextNodeId === null || nextNode?.isTerminal);

  const nextCompleted = new Set(session.completedLevelIds || []);
  if (reachedTerminal) {
    nextCompleted.add(level.id);
  }

  const historyEntry = {
    levelId: level.id,
    nodeId: node.id,
    optionId: chosen.id,
    preferredOptionId: preferredOption.id,
    isPreferred: chosen.isPreferred,
    outcomeKind: chosen.outcomeKind,
    scoreDelta: chosen.scoreDelta,
    maxNodeScore,
    dimensionDeltas: { ...chosen.dimensionDeltas },
    reasoning: chosen.reasoning,
    preferredEvidence: chosen.preferredEvidence,
    chosenLabel: chosen.label,
    preferredLabel: preferredOption.label,
    decidedAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };

  return {
    ...session,
    currentNodeId: nextNodeId,
    metrics: nextMetrics,
    score: (session.score || 0) + chosen.scoreDelta,
    maxPossibleScore: (session.maxPossibleScore || 0) + maxNodeScore,
    completedLevelIds: [...nextCompleted],
    history: [...session.history, historyEntry],
    lastDecision: historyEntry,
  };
}

export function advanceToNextStage({ pack, session }) {
  if (!pack || !session) return session;
  const ordered = getOrderedLevels(pack);
  const currentIndex = ordered.findIndex((lvl) => lvl.id === session.currentLevelId);
  if (currentIndex < 0 || currentIndex >= ordered.length - 1) {
    return session;
  }
  const nextLevel = ordered[currentIndex + 1];
  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    lastDecision: null,
  };
}

export function restartCurrentStage({ pack, session }) {
  if (!pack || !session) return session;
  const level = getLevelById(pack, session.currentLevelId);
  if (!level) return session;

  // Replay history up to entries NOT belonging to currentLevelId from baseline
  const baseline = resolveBaselineMetrics(pack, session.scenarioId);
  const priorHistory = (session.history || []).filter((h) => h.levelId !== level.id);

  let metrics = { ...baseline };
  let score = 0;
  let maxPossibleScore = 0;
  for (const entry of priorHistory) {
    const nextMetrics = {};
    for (const dim of MONITOR_DIMENSIONS) {
      nextMetrics[dim] = clampMetric((metrics[dim] ?? 50) + (entry.dimensionDeltas?.[dim] ?? 0));
    }
    metrics = nextMetrics;
    score += entry.scoreDelta || 0;
    maxPossibleScore += entry.maxNodeScore || 0;
  }

  const completedLevelIds = (session.completedLevelIds || []).filter((id) => id !== level.id);

  return {
    ...session,
    currentNodeId: level.entryNodeId,
    metrics,
    score,
    maxPossibleScore,
    completedLevelIds,
    history: priorHistory,
    lastDecision: null,
  };
}

export function revealHint({ session, hintId }) {
  if (!session || !hintId) return session;
  const current = new Set(session.revealedHintIds || []);
  current.add(hintId);
  return {
    ...session,
    revealedHintIds: [...current],
  };
}

export function switchMode({ session, mode }) {
  if (!session) return session;
  const nextMode = Object.values(SIMULATOR_MODES).includes(mode)
    ? mode
    : SIMULATOR_MODES.PRACTICE_UNTIMED;
  return {
    ...session,
    mode: nextMode,
  };
}

export function switchScenario({ pack, session, scenarioId, referenceDate = new Date() }) {
  if (!pack || !pack.scenarios?.[scenarioId]) return session;
  return createMonitorSession({
    pack,
    scenarioId,
    mode: session?.mode || SIMULATOR_MODES.PRACTICE_UNTIMED,
    referenceDate,
  });
}

export function isSimulationComplete(pack, session) {
  const ordered = getOrderedLevels(pack);
  if (ordered.length === 0 || !session) return false;
  const completed = new Set(session.completedLevelIds || []);
  return ordered.every((lvl) => completed.has(lvl.id));
}

export function getPackProvenanceSummary(pack, referenceDate = new Date()) {
  const sources = (pack?.sources || []).map((source) => ({
    ...source,
    provenance: evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS),
  }));

  const verifiedCount = sources.filter(
    (s) => s.provenance.isVerified && !s.provenance.isStale
  ).length;
  const staleCount = sources.filter((s) => s.provenance.isVerified && s.provenance.isStale).length;
  const unverifiedCount = sources.filter((s) => s.provenance.isUnverified).length;

  return {
    sources,
    verifiedCount,
    staleCount,
    unverifiedCount,
  };
}

/**
 * Compiles a neutral, evidence-backed civic follow-up brief grounded solely in
 * synthetic contract records and verified official references (never personal accusations or PII).
 */
export function buildNeutralFollowUpBrief({
  pack,
  session,
  isPlainLanguage = false,
  t = null,
} = {}) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  if (!scenario || scenario.availability !== 'available') {
    return null;
  }

  const allSignals = scenario.contractLedger?.anomalySignals || [];
  const selectedIds = new Set(session?.flaggedAnomalyIds || []);
  const flaggedSignals = allSignals.filter((s) => selectedIds.has(s.id));
  const usedFallbackSignals = flaggedSignals.length === 0;
  const signalsToCite = usedFallbackSignals ? allSignals : flaggedSignals;

  const verifiedSources = (pack?.sources || []).filter((src) =>
    (scenario.verifiedSourceIds || []).includes(src.id)
  );

  const items = signalsToCite.map((sig) => ({
    id: sig.id,
    category: sig.category,
    categoryLabel: ANOMALY_CATEGORY_LABELS[sig.category] || sig.category,
    artifactRef: sig.artifactRef,
    title: sig.title,
    summaryText: resolveTextVariant(sig.summary, isPlainLanguage, t),
    neutralRequest: `Requesting official copy / verification for ${sig.artifactRef} (${sig.title}) under applicable municipal works records.`,
  }));

  const plainTextLines = [
    `SUBJECT: Neutral Record Verification Request — ${scenario.contractCode} (${scenario.jurisdiction})`,
    `NOTICE: Synthetic educational simulation brief. No personal data or accusation of misconduct.`,
    ``,
    `1. Contract Reference: ${scenario.label} (${scenario.contractCode})`,
    `2. Effective Date & Budget Baseline: ${scenario.effectiveDate} | ${scenario.sanctionedBudgetLabel}`,
    `3. Records Requested for Verification:`,
    ...items.map(
      (item, idx) =>
        `   ${idx + 1}. [${item.artifactRef}] (${item.categoryLabel}): ${item.summaryText} -> ${item.neutralRequest}`
    ),
    `4. Referenced Official Frameworks: ${verifiedSources
      .map((s) => `${s.id} (${s.effectiveDate})`)
      .join(', ')}`,
    `5. Disclaimer: ${NON_INFERENCE_DISCLAIMER}`,
  ];

  return {
    isEducationalOnly: true,
    nonDefamatory: true,
    usedDefaultSignalsFallback: usedFallbackSignals,
    contractCode: scenario.contractCode,
    jurisdiction: scenario.jurisdiction,
    subject: `Neutral Verification Follow-Up — ${scenario.contractCode}`,
    items,
    verifiedSourceCitations: verifiedSources.map((s) => ({
      id: s.id,
      title: s.title,
      jurisdiction: s.jurisdiction,
      effectiveDate: s.effectiveDate,
    })),
    plainTextBrief: plainTextLines.join('\n'),
  };
}

export function getDebriefSummary({
  pack,
  session,
  referenceDate = new Date(),
  isPlainLanguage = false,
  t = null,
} = {}) {
  const paritySnapshot = computeContractParitySnapshot({
    pack,
    scenarioId: session?.scenarioId,
    metrics: session?.metrics,
    flaggedAnomalyIds: session?.flaggedAnomalyIds || [],
  });
  const provenance = getPackProvenanceSummary(pack, referenceDate);
  const preferredCount = (session?.history || []).filter((h) => h.isPreferred).length;
  const totalDecisions = (session?.history || []).length;
  const followUpBrief = buildNeutralFollowUpBrief({
    pack,
    session,
    isPlainLanguage,
    t,
  });

  const dimensionSummaries = MONITOR_DIMENSIONS.map((dim) => ({
    ...DIMENSION_META[dim],
    value: clampMetric(session?.metrics?.[dim] ?? 0),
  }));

  return {
    scenarioId: session?.scenarioId,
    score: session?.score || 0,
    maxPossibleScore: session?.maxPossibleScore || 0,
    preferredCount,
    totalDecisions,
    auditReadinessIndex: paritySnapshot.auditReadinessIndex,
    paritySnapshot,
    dimensionSummaries,
    provenance,
    followUpBrief,
    disclaimer: NON_INFERENCE_DISCLAIMER,
  };
}

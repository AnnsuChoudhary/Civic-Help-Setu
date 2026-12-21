/**
 * @file climatePlannerEngine.js
 * @description Pure, deterministic simulation, placement trade-off, branching,
 * scenario replay, and provenance engine for the Climate Adaptation Town Planner (#3534).
 */

import {
  CLIMATE_PLANNER_SCHEMA_VERSION,
  DEFAULT_STALE_AFTER_DAYS,
  GAME_MODES,
  INTERVENTION_TYPES,
  RESILIENCE_DIMENSIONS,
  evaluateSourceProvenance,
} from '../data/climatePlannerSchema.js';
import { applyLocalisedAdapter, getDefaultAdapterId } from './climatePlannerAdapters.js';

export const NON_INFERENCE_DISCLAIMER =
  'Educational Simulation Only: Ward resilience scores and trade-offs are synthetic learning feedback. They never infer a person’s legal eligibility, disaster entitlement, creditworthiness, credibility, or personal risk.';

export function clampMetric(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getDefaultAvailableScenarioId(pack) {
  const scenarios = Object.values(pack?.scenarios || {});
  const available = scenarios.find((s) => s?.availability === 'available');
  return available?.id || scenarios[0]?.id || 'ward-surajpur-canal';
}

export function getOrderedStages(scenario) {
  return [...(scenario?.stages || [])].sort((a, b) => a.order - b.order);
}

export function getStageById(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.stages)) return null;
  return scenario.stages.find((st) => st.id === stageId) || null;
}

export function createPlannerSession({
  pack,
  scenarioId = null,
  adapterId = getDefaultAdapterId(),
  mode = GAME_MODES.PRACTICE_UNTIMED,
  referenceDate = new Date(),
} = {}) {
  const resolvedScenarioId =
    scenarioId && pack?.scenarios?.[scenarioId]
      ? scenarioId
      : getDefaultAvailableScenarioId(pack);
  const baseScenario = pack?.scenarios?.[resolvedScenarioId] || null;
  const stages = getOrderedStages(baseScenario);
  const firstStage = stages[0] || null;

  return {
    schemaVersion: pack?.schemaVersion || CLIMATE_PLANNER_SCHEMA_VERSION,
    packId: pack?.id || 'climate-adaptation-town-planner-v1',
    dataVersion: pack?.dataVersion || 'unknown',
    scenarioId: resolvedScenarioId,
    adapterId: adapterId || getDefaultAdapterId(),
    mode: Object.values(GAME_MODES).includes(mode) ? mode : GAME_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
    currentStageId: firstStage?.id || 'stage_1_audit',
    completedStageIds: [],
    placements: {}, // { [zoneId]: string[] (interventionIds) }
    revealedHintIds: [],
    history: [], // ordered decision & placement snapshots for Scenario Replay
    lastFeedback: null,
    score: 0,
    maxPossibleScore: 100,
    createdAt:
      referenceDate instanceof Date
        ? referenceDate.toISOString()
        : new Date(referenceDate).toISOString(),
  };
}

export function resolveAdaptedScenario(pack, session) {
  const base = pack?.scenarios?.[session?.scenarioId] || null;
  return applyLocalisedAdapter(base, session?.adapterId);
}

/**
 * Computes deterministic budget usage, climate constraints, zone-level synergies/trade-offs,
 * and 5 inclusive resilience metrics from current placements + prior stage history.
 */
export function computePlacementSimulation(pack, session) {
  const { status, adapter, adaptedScenario } = resolveAdaptedScenario(pack, session);
  const scenario = adaptedScenario;
  if (!scenario || scenario.availability === 'unavailable') {
    return {
      status,
      adapter,
      scenario,
      budgetLakhs: 0,
      spentLakhs: 0,
      remainingLakhs: 0,
      withinBudget: true,
      totalWaterDraw: 0,
      maxWaterDrawUnits: 0,
      withinWaterCap: true,
      placementCount: 0,
      coveredTypes: [],
      metrics: {
        heatSafety: 0,
        floodResilience: 0,
        waterSecurity: 0,
        universalAccess: 0,
        equityCoverage: 0,
      },
      synergies: [],
      tradeoffs: [],
      targetsMet: {
        heatTargetMet: false,
        floodTargetMet: false,
        accessTargetMet: false,
        waterCapMet: true,
        allTargetsMet: false,
      },
    };
  }

  const interventionsById = Object.fromEntries(
    (pack?.interventions || []).map((item) => [item.id, item])
  );
  const zonesById = Object.fromEntries(
    (scenario.zones || []).map((zone) => [zone.id, zone])
  );

  const baseline = scenario.baselineMetrics || {
    heatSafety: 25,
    floodResilience: 25,
    waterSecurity: 25,
    universalAccess: 25,
    equityCoverage: 25,
  };
  const totals = { ...baseline };

  // Fold prior stage metric deltas (except placement stage, which is computed live from placements)
  for (const entry of session?.history || []) {
    if (entry.domain === 'intervention_placement') continue;
    const delta = entry.metricDelta || {};
    for (const dim of RESILIENCE_DIMENSIONS) {
      totals[dim] = (totals[dim] || 0) + (delta[dim] || 0);
    }
  }

  let spentLakhs = 0;
  let totalWaterDraw = 0;
  let placementCount = 0;
  const coveredTypes = new Set();
  const synergies = [];
  const tradeoffs = [];
  const mult = scenario.climateMultipliers || {};

  const placements = session?.placements || {};
  for (const [zoneId, itemIds] of Object.entries(placements)) {
    const zone = zonesById[zoneId];
    if (!zone || !Array.isArray(itemIds)) continue;
    const zoneTypes = new Set();

    for (const itemId of itemIds) {
      const item = interventionsById[itemId];
      if (!item) continue;
      placementCount += 1;
      spentLakhs += item.costLakhs || 0;
      totalWaterDraw += item.waterDemandUnits || 0;
      coveredTypes.add(item.type);
      zoneTypes.add(item.type);

      const recommendedHit = (zone.recommendedTypes || []).includes(item.type);
      for (const dim of RESILIENCE_DIMENSIONS) {
        const rawEffect = item.effects?.[dim] || 0;
        const weight =
          dim === 'heatSafety'
            ? mult.heatSafetyWeight || 1
            : dim === 'floodResilience'
              ? mult.floodResilienceWeight || 1
              : dim === 'waterSecurity'
                ? mult.waterSecurityWeight || 1
                : dim === 'universalAccess'
                  ? mult.universalAccessWeight || 1
                  : 1;
        totals[dim] += rawEffect * weight;
      }

      if (recommendedHit) {
        totals.equityCoverage += 3;
      } else {
        tradeoffs.push({
          id: `mismatch_${zoneId}_${itemId}`,
          kind: 'zone_priority_tradeoff',
          zoneId,
          message: `${item.name?.plain || item.name?.standard} in ${zone.name?.plain || zone.name?.standard} helps overall ward resilience, though another upgrade was higher priority for this micro-zone.`,
        });
      }
    }

    if (zoneTypes.has('water_point') && zoneTypes.has('drainage')) {
      totals.floodResilience += 5;
      totals.waterSecurity += 4;
      synergies.push({
        id: `syn_soakaway_${zoneId}`,
        zoneId,
        label: 'Soakaway Apron Synergy (+5 Flood, +4 Water)',
      });
    }
    if (zoneTypes.has('shade') && zoneTypes.has('accessible_route')) {
      totals.universalAccess += 5;
      totals.heatSafety += 4;
      synergies.push({
        id: `syn_shaded_path_${zoneId}`,
        zoneId,
        label: 'Shaded Step-Free Corridor (+5 Access, +4 Heat)',
      });
    }
    if (zoneTypes.has('cooling_space') && zoneTypes.has('accessible_route')) {
      totals.equityCoverage += 5;
      synergies.push({
        id: `syn_accessible_cooling_${zoneId}`,
        zoneId,
        label: 'Barrier-Free Cooling Access (+5 Equity)',
      });
    }
  }

  // Ward-wide structural trade-off rules
  if (coveredTypes.has('cooling_space') && !coveredTypes.has('accessible_route')) {
    totals.universalAccess -= 4;
    tradeoffs.push({
      id: 'tradeoff_stranded_cooling',
      kind: 'accessibility_gap',
      message:
        'Cooling shelter added without any Step-Free Accessible Route in the ward (-4 Universal Access): wheelchair users and elders may not reach shelter safely.',
    });
  }
  if (coveredTypes.has('water_point') && !coveredTypes.has('drainage')) {
    totals.floodResilience -= 3;
    tradeoffs.push({
      id: 'tradeoff_water_puddle',
      kind: 'slip_hazard',
      message:
        'Water point placed without Permeable Drainage anywhere in the ward (-3 Flood Resilience): standpost splash risks muddy puddles.',
    });
  }

  const metrics = {};
  for (const dim of RESILIENCE_DIMENSIONS) {
    metrics[dim] = clampMetric(totals[dim]);
  }

  const budgetLakhs = scenario.budgetLakhs || 20;
  const remainingLakhs = budgetLakhs - spentLakhs;
  const withinBudget = remainingLakhs >= 0;

  const constraints = scenario.climateConstraints || {};
  const maxWaterDrawUnits = constraints.maxWaterDrawUnits ?? 5;
  const withinWaterCap = totalWaterDraw <= maxWaterDrawUnits;

  const heatTargetMet = metrics.heatSafety >= (constraints.minHeatSafetyTarget || 55);
  const floodTargetMet = metrics.floodResilience >= (constraints.minFloodResilienceTarget || 50);
  const accessTargetMet = metrics.universalAccess >= (constraints.minUniversalAccessTarget || 50);
  const waterCapMet = withinWaterCap;
  const allTargetsMet =
    withinBudget && heatTargetMet && floodTargetMet && accessTargetMet && waterCapMet;

  return {
    status,
    adapter,
    scenario,
    budgetLakhs,
    spentLakhs,
    remainingLakhs,
    withinBudget,
    totalWaterDraw,
    maxWaterDrawUnits,
    withinWaterCap,
    placementCount,
    coveredTypes: Array.from(coveredTypes),
    metrics,
    synergies,
    tradeoffs,
    targetsMet: {
      heatTargetMet,
      floodTargetMet,
      accessTargetMet,
      waterCapMet,
      allTargetsMet,
    },
  };
}

export function placeIntervention(session, pack, zoneId, interventionId) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const zone = scenario?.zones?.find((z) => z.id === zoneId);
  const item = pack?.interventions?.find((i) => i.id === interventionId);
  if (!scenario || scenario.availability !== 'available' || !zone || !item) {
    return { session, error: 'Invalid ward zone or intervention.' };
  }

  const currentZoneItems = session?.placements?.[zoneId] || [];
  if (currentZoneItems.includes(interventionId)) {
    return { session, error: 'This intervention is already placed in the selected zone.' };
  }
  const maxSlots = zone.maxSlots || 2;
  if (currentZoneItems.length >= maxSlots) {
    return {
      session,
      error: `Zone capacity reached (${maxSlots} interventions max). Remove one first to swap.`,
    };
  }

  const simBefore = computePlacementSimulation(pack, session);
  if (simBefore.spentLakhs + item.costLakhs > simBefore.budgetLakhs) {
    return {
      session,
      error: `Budget constraint: ${item.name?.plain || item.name?.standard} costs ₹${item.costLakhs}L, exceeding remaining ₹${simBefore.remainingLakhs}L.`,
    };
  }

  const nextPlacements = {
    ...(session.placements || {}),
    [zoneId]: [...currentZoneItems, interventionId],
  };

  const nextSession = {
    ...session,
    placements: nextPlacements,
    lastFeedback: {
      kind: 'placement_update',
      outcomeKind: 'preferred_resilient',
      title: `Placed ${item.name?.standard || item.id}`,
      reasoning: item.description,
      tradeoffSummary: item.tradeoffNote,
      evidenceSourceIds: item.evidenceSourceIds || [],
    },
  };

  return { session: nextSession, error: null };
}

export function removeIntervention(session, zoneId, interventionId) {
  const currentZoneItems = session?.placements?.[zoneId] || [];
  if (!currentZoneItems.includes(interventionId)) return session;
  const filtered = currentZoneItems.filter((id) => id !== interventionId);
  const nextPlacements = { ...(session.placements || {}) };
  if (filtered.length === 0) {
    delete nextPlacements[zoneId];
  } else {
    nextPlacements[zoneId] = filtered;
  }
  return {
    ...session,
    placements: nextPlacements,
  };
}

export function clearAllPlacements(session) {
  return {
    ...session,
    placements: {},
    lastFeedback: null,
  };
}

/**
 * Evaluates Stage 2 placement plan deterministically and locks a replay frame.
 */
export function submitPlacementStage(session, pack) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const stage = getStageById(scenario, session?.currentStageId);
  if (!scenario || !stage || stage.domain !== 'intervention_placement') {
    return { session, error: 'Placement submission is only valid during Stage 2.' };
  }

  const sim = computePlacementSimulation(pack, session);
  if (sim.placementCount < 2) {
    return {
      session,
      error: 'Place at least 2 interventions on the ward grid before locking your ward plan.',
    };
  }

  const targetCount = [
    sim.targetsMet.heatTargetMet,
    sim.targetsMet.floodTargetMet,
    sim.targetsMet.accessTargetMet,
    sim.targetsMet.waterCapMet,
  ].filter(Boolean).length;

  const diversityBonus = Math.min(10, sim.coveredTypes.length * 2);
  const synergyBonus = Math.min(8, sim.synergies.length * 4);
  const points = Math.min(40, targetCount * 6 + diversityBonus + synergyBonus);

  const outcomeKind =
    sim.targetsMet.allTargetsMet && sim.coveredTypes.length >= 4
      ? 'preferred_resilient'
      : targetCount >= 2
        ? 'partial_tradeoff'
        : 'maladaptation_risk';

  const preferredNote =
    outcomeKind === 'preferred_resilient'
      ? 'Strong inclusive balance: heat, flood, universal access, budget, and water constraints all satisfied.'
      : 'Partial resilience: review unmet climate targets or missing intervention links (e.g. drainage near water points, step-free paths to cooling rooms).';

  const evidenceSourceIds = Array.from(
    new Set(
      Object.values(session.placements || {})
        .flat()
        .flatMap(
          (id) => pack?.interventions?.find((item) => item.id === id)?.evidenceSourceIds || []
        )
    )
  );
  if (evidenceSourceIds.length === 0) {
    evidenceSourceIds.push('ndma_heat_action_2024', 'harmonised_accessibility_2021');
  }

  const replayEntry = {
    stepNumber: (session.history?.length || 0) + 1,
    stageId: stage.id,
    stageTitle: stage.title,
    domain: stage.domain,
    choiceId: 'ward_placement_plan',
    choiceLabel: `Placed ${sim.placementCount} upgrades across ${Object.keys(session.placements || {}).length} zones (₹${sim.spentLakhs}L / ₹${sim.budgetLakhs}L)`,
    outcomeKind,
    points,
    placementsSnapshot: JSON.parse(JSON.stringify(session.placements || {})),
    metricsSnapshot: { ...sim.metrics },
    synergies: sim.synergies,
    tradeoffs: sim.tradeoffs,
    reasoning: preferredNote,
    tradeoffSummary:
      sim.tradeoffs[0]?.message ||
      'Balanced multi-hazard resilience without exceeding capital or water budgets.',
    preferredOptionLabel:
      'Include shade, drainage, water, accessible route, and cooling with soakaway & shaded-corridor synergies within budget.',
    evidenceSourceIds,
  };

  const filteredHistory = (session.history || []).filter((h) => h.stageId !== stage.id);
  const nextHistory = [...filteredHistory, replayEntry];
  const totalScore = nextHistory.reduce((acc, item) => acc + (item.points || 0), 0);

  return {
    error: null,
    session: {
      ...session,
      history: nextHistory,
      completedStageIds: Array.from(new Set([...(session.completedStageIds || []), stage.id])),
      score: totalScore,
      lastFeedback: {
        kind: 'stage_evaluation',
        outcomeKind,
        title: outcomeKind === 'preferred_resilient' ? 'Balanced Resilient Ward Plan' : 'Placement Plan Recorded with Trade-Offs',
        reasoning: preferredNote,
        tradeoffSummary: replayEntry.tradeoffSummary,
        preferredOptionLabel: replayEntry.preferredOptionLabel,
        evidenceSourceIds,
        points,
      },
    },
  };
}

/**
 * Evaluates a branching option (Stage 1 or Stage 3) deterministically.
 */
export function applyStageDecision(session, pack, optionId) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const stage = getStageById(scenario, session?.currentStageId);
  if (!scenario || !stage || !Array.isArray(stage.options)) {
    return { session, error: 'Current stage does not accept decision options.' };
  }

  const chosen = stage.options.find((opt) => opt.id === optionId);
  if (!chosen) {
    return { session, error: 'Unknown decision option.' };
  }

  const preferred =
    stage.options.find((opt) => opt.outcomeKind === 'preferred_resilient') || stage.options[0];

  const filteredHistory = (session.history || []).filter((h) => h.stageId !== stage.id);
  const draftSession = {
    ...session,
    history: [
      ...filteredHistory,
      {
        stepNumber: filteredHistory.length + 1,
        stageId: stage.id,
        stageTitle: stage.title,
        domain: stage.domain,
        choiceId: chosen.id,
        choiceLabel: chosen.label,
        outcomeKind: chosen.outcomeKind,
        points: chosen.points,
        metricDelta: chosen.metricDelta || {},
        reasoning: chosen.reasoning,
        tradeoffSummary: chosen.tradeoffSummary,
        preferredOptionLabel: preferred?.label || '',
        evidenceSourceIds: chosen.evidenceSourceIds || [],
      },
    ],
  };

  const simAfter = computePlacementSimulation(pack, draftSession);
  const updatedHistory = draftSession.history.map((entry) =>
    entry.stageId === stage.id
      ? { ...entry, metricsSnapshot: { ...simAfter.metrics } }
      : entry
  );
  const totalScore = updatedHistory.reduce((acc, item) => acc + (item.points || 0), 0);

  return {
    error: null,
    session: {
      ...draftSession,
      history: updatedHistory,
      completedStageIds: Array.from(new Set([...(session.completedStageIds || []), stage.id])),
      score: totalScore,
      lastFeedback: {
        kind: 'stage_evaluation',
        outcomeKind: chosen.outcomeKind,
        title:
          chosen.outcomeKind === 'preferred_resilient'
            ? 'Preferred Inclusive Adaptation Choice'
            : chosen.outcomeKind === 'partial_tradeoff'
              ? 'Partial Solution — Trade-Off Highlighted'
              : 'Maladaptation / Exclusion Warning',
        reasoning: chosen.reasoning,
        tradeoffSummary: chosen.tradeoffSummary,
        preferredOptionLabel: preferred?.label || '',
        evidenceSourceIds: chosen.evidenceSourceIds || [],
        points: chosen.points,
      },
    },
  };
}

export function advanceStage(session, pack) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const stages = getOrderedStages(scenario);
  const idx = stages.findIndex((s) => s.id === session?.currentStageId);
  if (idx === -1 || idx + 1 >= stages.length) return session;
  const nextStage = stages[idx + 1];
  return {
    ...session,
    currentStageId: nextStage.id,
    lastFeedback: null,
  };
}

export function restartCurrentStage(session, pack) {
  const scenario = pack?.scenarios?.[session?.scenarioId];
  const stage = getStageById(scenario, session?.currentStageId);
  if (!stage) return session;
  const nextHistory = (session.history || []).filter((h) => h.stageId !== stage.id);
  const nextCompleted = (session.completedStageIds || []).filter((id) => id !== stage.id);
  const totalScore = nextHistory.reduce((acc, item) => acc + (item.points || 0), 0);

  return {
    ...session,
    placements: stage.domain === 'intervention_placement' ? {} : session.placements,
    history: nextHistory,
    completedStageIds: nextCompleted,
    score: totalScore,
    lastFeedback: null,
  };
}

export function restartFullScenario(session, pack) {
  return createPlannerSession({
    pack,
    scenarioId: session?.scenarioId,
    adapterId: session?.adapterId,
    mode: session?.mode,
  });
}

export function switchScenario(session, pack, nextScenarioId) {
  return createPlannerSession({
    pack,
    scenarioId: nextScenarioId,
    adapterId: session?.adapterId,
    mode: session?.mode,
  });
}

export function switchAdapter(session, nextAdapterId) {
  return {
    ...session,
    adapterId: nextAdapterId || getDefaultAdapterId(),
    lastFeedback: null,
  };
}

export function switchMode(session, nextMode) {
  return {
    ...session,
    mode: Object.values(GAME_MODES).includes(nextMode) ? nextMode : GAME_MODES.PRACTICE_UNTIMED,
    untimed: true,
    competitiveRanking: false,
  };
}

/**
 * Non-punitive hint reveal: revealing hints never deducts points.
 */
export function revealHint(session, hintId) {
  if (!hintId) return session;
  const existing = session?.revealedHintIds || [];
  if (existing.includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...existing, hintId],
  };
}

/**
 * Builds deterministic Scenario Replay timeline frames from baseline + history.
 */
export function buildScenarioReplayTimeline(pack, session) {
  const { adaptedScenario } = resolveAdaptedScenario(pack, session);
  const scenario = adaptedScenario;
  if (!scenario || scenario.availability === 'unavailable') return [];

  const frames = [
    {
      frameIndex: 0,
      stepNumber: 0,
      stageId: 'baseline',
      title: 'Baseline Ward Conditions',
      choiceLabel: 'Starting state before interventions',
      outcomeKind: 'baseline',
      metricsSnapshot: { ...(scenario.baselineMetrics || {}) },
      reasoning:
        'Shows initial heat hazards, monsoon flooding vulnerabilities, and accessibility gaps across fictional ward zones.',
      tradeoffSummary: 'No capital spent yet; vulnerable residents face compounded exposure.',
      evidenceSourceIds: [],
    },
  ];

  const ordered = [...(session?.history || [])].sort(
    (a, b) => (a.stepNumber || 0) - (b.stepNumber || 0)
  );
  ordered.forEach((entry, idx) => {
    frames.push({
      frameIndex: idx + 1,
      stepNumber: entry.stepNumber || idx + 1,
      stageId: entry.stageId,
      title: entry.stageTitle,
      choiceLabel: entry.choiceLabel,
      outcomeKind: entry.outcomeKind,
      points: entry.points || 0,
      metricsSnapshot: entry.metricsSnapshot || {},
      placementsSnapshot: entry.placementsSnapshot || null,
      synergies: entry.synergies || [],
      tradeoffs: entry.tradeoffs || [],
      reasoning: entry.reasoning,
      tradeoffSummary: entry.tradeoffSummary,
      preferredOptionLabel: entry.preferredOptionLabel || '',
      evidenceSourceIds: entry.evidenceSourceIds || [],
    });
  });

  return frames;
}

export function getPackProvenanceSummary(
  pack,
  { referenceDate = new Date(), staleAfterDays = DEFAULT_STALE_AFTER_DAYS } = {}
) {
  const sources = Object.values(pack?.sources || {});
  const verifiedFresh = [];
  const staleSources = [];
  const unverifiedSources = [];

  for (const source of sources) {
    const prov = evaluateSourceProvenance(source, { referenceDate, staleAfterDays });
    const enriched = { ...source, provenance: prov };
    if (prov.isUnverified) {
      unverifiedSources.push(enriched);
    } else if (prov.isStale) {
      staleSources.push(enriched);
    } else {
      verifiedFresh.push(enriched);
    }
  }

  return {
    totalCount: sources.length,
    verifiedFresh,
    staleSources,
    unverifiedSources,
  };
}

export function getDebriefSummary(pack, session, { referenceDate = new Date() } = {}) {
  const sim = computePlacementSimulation(pack, session);
  const replayFrames = buildScenarioReplayTimeline(pack, session);
  const provenance = getPackProvenanceSummary(pack, { referenceDate });

  const avgResilience = Math.round(
    RESILIENCE_DIMENSIONS.reduce((sum, dim) => sum + (sim.metrics[dim] || 0), 0) /
      RESILIENCE_DIMENSIONS.length
  );

  let learningBand = 'Needs Strengthening — Explore Synergies';
  if (avgResilience >= 70 && sim.targetsMet.allTargetsMet) {
    learningBand = 'Inclusive & Climate-Resilient Design';
  } else if (avgResilience >= 50) {
    learningBand = 'Developing Adaptation Plan';
  }

  return {
    scenarioId: session?.scenarioId,
    adapterId: session?.adapterId,
    score: session?.score || 0,
    maxPossibleScore: session?.maxPossibleScore || 100,
    averageResilience: avgResilience,
    learningBand,
    simulation: sim,
    replayFrames,
    provenance,
    coveredInterventionTypes: sim.coveredTypes,
    missingInterventionTypes: INTERVENTION_TYPES.filter(
      (t) => !sim.coveredTypes.includes(t)
    ),
    // Strict non-inference & untimed guarantees
    untimed: true,
    competitiveRanking: false,
    inferredEligibility: null,
    inferredRisk: null,
    inferredEntitlement: null,
    inferredCredibility: null,
    nonInferenceDisclaimer: NON_INFERENCE_DISCLAIMER,
  };
}

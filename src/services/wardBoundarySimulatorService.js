import WARD_BOUNDARY_SCENARIOS, { LEVEL_CATALOG } from '../data/wardBoundaryScenarios';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_SOURCE_THRESHOLD_DAYS = 180;

export const GAME_MODES = {
  PRACTICE: 'practice',
  GUIDED: 'guided',
};

export const SERVICE_DOMAINS = [
  { id: 'jurisdiction', label: 'Service Jurisdictions', plainLabel: 'Ward Offices & Helpdesks' },
  { id: 'polling', label: 'Polling Locations', plainLabel: 'Voting Booths' },
  { id: 'waste', label: 'Waste Routes', plainLabel: 'Garbage Pickup Routes' },
  { id: 'grievance', label: 'Grievance Ownership', plainLabel: 'Open Complaints' },
];

export const NOT_LIVE_NOTICE =
  'Synthetic Practice Simulation: All wards, municipalities, offices, polling booths, waste routes, and grievances are fictional. Nothing here connects to live municipal GIS, election rolls, or citizen portals.';

export const PLAIN_NOT_LIVE_NOTICE =
  'Practice Story Only: These wards, offices, voting booths, garbage routes, and complaints are invented examples. Nothing is sent to any government office.';

export const NON_DETERMINATION_NOTICE =
  'Educational Simulation Only: Practice alignment scores and feedback are learning aids, not a legal determination, voter/service eligibility decision, or official risk assessment.';

export const PLAIN_NON_DETERMINATION_NOTICE =
  'Learning Aid Only: Your practice score helps you learn how ward changes work. It is not an official ruling, eligibility check, or risk rating.';

const IMPACT_STAGE_MAX_POINTS = 25;

const PROHIBITED_FIELD_PATTERNS = [
  /\b(?:aadhaar|pan\s*card|otp|password|passcode|bank\s*account|ifsc|cvv)\b/i,
];

function daysBetweenIsoDates(olderIso, newerIso) {
  if (!olderIso || !newerIso) return Number.POSITIVE_INFINITY;
  const a = Date.parse(`${olderIso}T00:00:00Z`);
  const b = Date.parse(`${newerIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.POSITIVE_INFINITY;
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function getLevelCatalog() {
  return LEVEL_CATALOG;
}

/**
 * Validates a ward boundary scenario pack against schema, branching, and safety rules.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object'] };
  }
  if (!scenario.id || !scenario.slug) errors.push('Scenario requires id and slug');
  if (scenario.isSynthetic !== true) errors.push('Scenario must explicitly set isSynthetic: true');
  if (!scenario.title || !scenario.plainTitle) errors.push('Scenario requires title and plainTitle');
  if (!scenario.jurisdiction || !scenario.sourceVersion || !scenario.effectiveDate) {
    errors.push('Scenario requires jurisdiction, sourceVersion, and effectiveDate');
  }

  const sources = Array.isArray(scenario.sources) ? scenario.sources : [];
  if (sources.length === 0) errors.push('Scenario requires at least one rule/evidence source');
  const sourceIds = new Set(sources.map((s) => s.id));
  sources.forEach((s) => {
    if (!s.id || !s.title || !s.jurisdiction || !s.sourceVersion || !s.effectiveDate || !s.verificationStatus) {
      errors.push(`Source ${s.id || '(unnamed)'} is missing required provenance metadata`);
    }
  });

  const map = scenario.mapComparison;
  if (!map || !Array.isArray(map.beforeWards) || !Array.isArray(map.afterWards) || !Array.isArray(map.blocks)) {
    errors.push('Scenario requires mapComparison with beforeWards, afterWards, and blocks');
  } else if (map.blocks.length === 0) {
    errors.push('mapComparison.blocks must not be empty');
  }

  const stages = Array.isArray(scenario.stages) ? scenario.stages : [];
  if (stages.length < 3) errors.push('Scenario requires at least 3 stages');
  const stageIds = new Set(stages.map((st) => st.id));

  let hasDebrief = false;
  stages.forEach((st) => {
    if (!st.id || !st.kind || !st.title) {
      errors.push(`Stage ${st.id || '(unnamed)'} is missing id, kind, or title`);
    }
    if (st.kind === 'debrief') hasDebrief = true;
    if (st.kind === 'map_audit' || st.kind === 'branching_decision') {
      if (!Array.isArray(st.options) || st.options.length < 2) {
        errors.push(`Stage ${st.id} must provide at least 2 options`);
      } else {
        st.options.forEach((opt) => {
          if (!opt.id || !opt.label || !opt.explanation) {
            errors.push(`Option ${opt.id || '(unnamed)'} in ${st.id} lacks id/label/explanation`);
          }
          if (!stageIds.has(opt.nextStageId)) {
            errors.push(`Option ${opt.id} in ${st.id} references missing nextStageId ${opt.nextStageId}`);
          }
          (opt.sourceIds || []).forEach((sid) => {
            if (!sourceIds.has(sid)) errors.push(`Option ${opt.id} references unknown sourceId ${sid}`);
          });
        });
      }
    }
    if (st.kind === 'impact_mapping') {
      if (!Array.isArray(st.items) || st.items.length === 0 || !Array.isArray(st.targets)) {
        errors.push(`Impact mapping stage ${st.id} requires items and targets`);
      } else {
        const targetIds = new Set(st.targets.map((t) => t.id));
        st.items.forEach((item) => {
          if (!targetIds.has(item.correctTargetId)) {
            errors.push(`Impact item ${item.id} references unknown target ${item.correctTargetId}`);
          }
          if (item.sourceId && !sourceIds.has(item.sourceId)) {
            errors.push(`Impact item ${item.id} references unknown sourceId ${item.sourceId}`);
          }
        });
      }
      if (!stageIds.has(st.nextStageId)) {
        errors.push(`Impact mapping stage ${st.id} references missing nextStageId ${st.nextStageId}`);
      }
    }
  });

  if (!hasDebrief) errors.push('Scenario must include a debrief stage');

  const serialized = JSON.stringify({
    title: scenario.title,
    summary: scenario.summary,
    stages: scenario.stages?.map((s) => ({ prompt: s.prompt, title: s.title })),
  });
  for (const pat of PROHIBITED_FIELD_PATTERNS) {
    if (pat.test(serialized)) {
      errors.push(`Scenario violates synthetic PII safety rule (${pat})`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function loadScenarios(scenarios = WARD_BOUNDARY_SCENARIOS) {
  return scenarios.filter((sc) => validateScenario(sc).valid);
}

export function findScenario(slug, scenarios = WARD_BOUNDARY_SCENARIOS) {
  if (!slug) return null;
  return loadScenarios(scenarios).find((sc) => sc.slug === slug || sc.id === slug) || null;
}

/**
 * Evaluates verification and staleness status across a scenario and its cited sources.
 */
export function summarizeSourceHealth(scenario, referenceDate = '2026-12-17') {
  if (!scenario) {
    return {
      hasUnverified: true,
      hasStale: false,
      unverifiedSources: [],
      staleSources: [],
      latestCheckedOn: null,
      overallStatus: 'unverified',
    };
  }
  const sources = Array.isArray(scenario.sources) ? scenario.sources : [];
  const unverifiedSources = sources.filter(
    (s) => s.verificationStatus !== 'verified'
  );
  const staleSources = sources.filter(
    (s) => daysBetweenIsoDates(s.checkedOn, referenceDate) > STALE_SOURCE_THRESHOLD_DAYS
  );
  const scenarioUnverified = scenario.verificationStatus !== 'verified';
  const scenarioStale =
    daysBetweenIsoDates(scenario.lastReviewedOn, referenceDate) > STALE_SOURCE_THRESHOLD_DAYS;

  const checkedDates = sources
    .map((s) => s.checkedOn)
    .filter(Boolean)
    .sort();
  const latestCheckedOn = checkedDates.length > 0 ? checkedDates[checkedDates.length - 1] : scenario.lastReviewedOn || null;

  const hasUnverified = scenarioUnverified || unverifiedSources.length > 0;
  const hasStale = scenarioStale || staleSources.length > 0;

  let overallStatus = 'verified';
  if (hasUnverified) overallStatus = 'unverified';
  else if (hasStale) overallStatus = 'stale';

  return {
    hasUnverified,
    hasStale,
    unverifiedSources,
    staleSources,
    latestCheckedOn,
    overallStatus,
  };
}

/**
 * Computes deterministic before/after boundary impact metrics for map comparison & debrief.
 */
export function computeBoundaryDiff(scenario) {
  const blocks = scenario?.mapComparison?.blocks || [];
  let totalHouseholds = 0;
  let affectedHouseholds = 0;
  let totalOpenGrievances = 0;
  let affectedOpenGrievances = 0;
  let changedBlocks = 0;
  const domainChanges = {
    jurisdiction: 0,
    polling: 0,
    waste: 0,
    grievance: 0,
  };

  const blockDeltas = blocks.map((blk) => {
    const households = Number(blk.households) || 0;
    const openGrievances = Number(blk.openGrievances) || 0;
    totalHouseholds += households;
    totalOpenGrievances += openGrievances;

    const changedDomains = [];
    for (const dom of SERVICE_DOMAINS) {
      const beforeVal = blk.beforeServices?.[dom.id] || '';
      const afterVal = blk.afterServices?.[dom.id] || '';
      if (beforeVal !== afterVal) {
        domainChanges[dom.id] += 1;
        changedDomains.push(dom.id);
      }
    }

    const isChanged = Boolean(blk.changed) || blk.beforeWard !== blk.afterWard || changedDomains.length > 0;
    if (isChanged) {
      changedBlocks += 1;
      affectedHouseholds += households;
      affectedOpenGrievances += openGrievances;
    }

    return {
      id: blk.id,
      name: blk.name,
      beforeWard: blk.beforeWard,
      afterWard: blk.afterWard,
      changeType: blk.changeType || (isChanged ? 'reassigned' : 'retained'),
      isChanged,
      households,
      openGrievances,
      changedDomains,
      beforeServices: blk.beforeServices || {},
      afterServices: blk.afterServices || {},
    };
  });

  return {
    totalBlocks: blocks.length,
    changedBlocks,
    totalHouseholds,
    affectedHouseholds,
    totalOpenGrievances,
    affectedOpenGrievances,
    domainChanges,
    blockDeltas,
  };
}

export function getStageById(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.stages)) return null;
  return scenario.stages.find((s) => s.id === stageId) || null;
}

export function getAvailableHintsForStage(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.hints)) return [];
  return scenario.hints.filter((h) => h.stageId === stageId);
}

/**
 * Estimates maximum achievable practice alignment score for a scenario along optimal branches.
 */
export function computeMaxAlignmentScore(scenario) {
  if (!scenario || !Array.isArray(scenario.stages)) return 100;
  let total = 0;
  let cursor = scenario.stages[0];
  const seen = new Set();

  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    if (cursor.kind === 'impact_mapping') {
      total += IMPACT_STAGE_MAX_POINTS;
      cursor = getStageById(scenario, cursor.nextStageId);
    } else if (cursor.kind === 'map_audit' || cursor.kind === 'branching_decision') {
      const opts = cursor.options || [];
      const best = opts.reduce((acc, cur) => (cur.alignmentDelta > acc.alignmentDelta ? cur : acc), opts[0]);
      total += Number(best?.alignmentDelta) || 0;
      cursor = best ? getStageById(scenario, best.nextStageId) : null;
    } else {
      break;
    }
  }
  return total || 100;
}

export function createSessionState(scenario, { mode = GAME_MODES.PRACTICE } = {}) {
  const firstStage = scenario?.stages?.[0] || null;
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioId: scenario?.id || '',
    mode: mode === GAME_MODES.GUIDED ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE,
    currentStageId: firstStage ? firstStage.id : null,
    visitedStageIds: firstStage ? [firstStage.id] : [],
    branchTags: [],
    decisions: {},
    impactMappings: {},
    impactResults: {},
    revealedHintIds: [],
    alignmentScore: 0,
    maxAlignmentScore: computeMaxAlignmentScore(scenario),
    completed: false,
    reflectionNote: '',
  };
}

export function restartSession(scenario, { mode } = {}) {
  return createSessionState(scenario, { mode });
}

export function setGameMode(session, mode) {
  const nextMode = mode === GAME_MODES.GUIDED ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE;
  return { ...session, mode: nextMode };
}

export function revealHint(session, scenario, hintId) {
  const validHint = (scenario?.hints || []).find((h) => h.id === hintId);
  if (!validHint) return session;
  if (session.revealedHintIds.includes(hintId)) return session;
  return {
    ...session,
    revealedHintIds: [...session.revealedHintIds, hintId],
  };
}

export function setImpactMappingAnswer(session, stageId, itemId, targetId) {
  const existingStageMap = session.impactMappings[stageId] || {};
  return {
    ...session,
    impactMappings: {
      ...session.impactMappings,
      [stageId]: {
        ...existingStageMap,
        [itemId]: targetId,
      },
    },
  };
}

function resolveSourcesByIds(scenario, sourceIds = []) {
  const map = new Map((scenario?.sources || []).map((s) => [s.id, s]));
  return sourceIds.map((id) => map.get(id)).filter(Boolean);
}

function resolveEvidenceByIds(scenario, evidenceIds = []) {
  const map = new Map((scenario?.evidenceItems || []).map((e) => [e.id, e]));
  return evidenceIds.map((id) => map.get(id)).filter(Boolean);
}

function recalculateScore(scenario, decisions, impactResults) {
  let score = 0;
  Object.values(decisions || {}).forEach((d) => {
    score += Number(d.alignmentDelta) || 0;
  });
  Object.values(impactResults || {}).forEach((r) => {
    score += Number(r.pointsEarned) || 0;
  });
  const maxScore = computeMaxAlignmentScore(scenario);
  return Math.min(score, maxScore);
}

/**
 * Evaluates an impact_mapping stage deterministically and stores per-item explanations & citations.
 */
export function submitImpactMappingStage(session, scenario, stageId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || stage.kind !== 'impact_mapping') return session;

  const answers = session.impactMappings[stageId] || {};
  const itemResults = stage.items.map((item) => {
    const selectedTargetId = answers[item.id] || '';
    const isCorrect = selectedTargetId === item.correctTargetId;
    const correctTarget = stage.targets.find((t) => t.id === item.correctTargetId);
    const selectedTarget = stage.targets.find((t) => t.id === selectedTargetId);
    const source = resolveSourcesByIds(scenario, item.sourceId ? [item.sourceId] : [])[0] || null;
    return {
      itemId: item.id,
      domain: item.domain,
      label: item.label,
      plainLabel: item.plainLabel || item.label,
      selectedTargetId,
      selectedTargetLabel: selectedTarget?.label || 'Not assigned',
      correctTargetId: item.correctTargetId,
      correctTargetLabel: correctTarget?.label || '',
      isCorrect,
      explanation: item.explanation,
      plainExplanation: item.plainExplanation || item.explanation,
      source,
    };
  });

  const correctCount = itemResults.filter((r) => r.isCorrect).length;
  const totalCount = itemResults.length;
  const pointsEarned = totalCount > 0 ? Math.round((correctCount / totalCount) * IMPACT_STAGE_MAX_POINTS) : 0;

  const nextImpactResults = {
    ...session.impactResults,
    [stageId]: {
      stageId,
      correctCount,
      totalCount,
      pointsEarned,
      maxPoints: IMPACT_STAGE_MAX_POINTS,
      nextStageId: stage.nextStageId,
      itemResults,
    },
  };

  return {
    ...session,
    impactResults: nextImpactResults,
    alignmentScore: recalculateScore(scenario, session.decisions, nextImpactResults),
  };
}

/**
 * Applies a deterministic choice in a map_audit or branching_decision stage.
 */
export function applyBranchDecision(session, scenario, stageId, optionId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || (stage.kind !== 'map_audit' && stage.kind !== 'branching_decision')) {
    return session;
  }
  const option = (stage.options || []).find((o) => o.id === optionId);
  if (!option) return session;

  const citedSources = resolveSourcesByIds(scenario, option.sourceIds || []);
  const citedEvidence = resolveEvidenceByIds(scenario, option.evidenceIds || []);

  const nextDecisions = {
    ...session.decisions,
    [stageId]: {
      stageId,
      stageTitle: stage.title,
      plainStageTitle: stage.plainTitle || stage.title,
      optionId: option.id,
      optionLabel: option.label,
      plainOptionLabel: option.plainLabel || option.label,
      alignmentDelta: Number(option.alignmentDelta) || 0,
      isOptimal: Boolean(option.isOptimal),
      branchTag: option.branchTag || null,
      nextStageId: option.nextStageId,
      explanation: option.explanation,
      plainExplanation: option.plainExplanation || option.explanation,
      citedSources,
      citedEvidence,
    },
  };

  const nextBranchTags = Object.values(nextDecisions)
    .map((d) => d.branchTag)
    .filter(Boolean);

  return {
    ...session,
    decisions: nextDecisions,
    branchTags: Array.from(new Set(nextBranchTags)),
    alignmentScore: recalculateScore(scenario, nextDecisions, session.impactResults),
  };
}

/**
 * Advances from the current completed stage to its deterministic nextStageId.
 */
export function advanceStage(session, scenario) {
  const current = getStageById(scenario, session.currentStageId);
  if (!current) return session;

  let nextStageId = null;
  if (current.kind === 'impact_mapping') {
    const result = session.impactResults[current.id];
    if (!result) return session;
    nextStageId = result.nextStageId || current.nextStageId;
  } else if (current.kind === 'map_audit' || current.kind === 'branching_decision') {
    const decision = session.decisions[current.id];
    if (!decision) return session;
    nextStageId = decision.nextStageId;
  }

  if (!nextStageId) return session;
  const nextStage = getStageById(scenario, nextStageId);
  if (!nextStage) return session;

  const visitedStageIds = session.visitedStageIds.includes(nextStageId)
    ? session.visitedStageIds
    : [...session.visitedStageIds, nextStageId];

  return {
    ...session,
    currentStageId: nextStageId,
    visitedStageIds,
    completed: nextStage.kind === 'debrief',
  };
}

export function updateReflectionNote(session, note) {
  return {
    ...session,
    reflectionNote: String(note || '').slice(0, 600),
  };
}

/**
 * Computes progress percentage across the scenario's path length.
 */
export function computeProgressMetrics(session, scenario) {
  const stages = scenario?.stages || [];
  const current = getStageById(scenario, session?.currentStageId);
  const totalSteps = Math.max(
    1,
    ...stages.map((s) => Number(s.order) || 1)
  );
  const decisionStagesOnPath = Math.max(1, totalSteps - 1);
  const completedActions =
    Object.keys(session?.decisions || {}).length +
    Object.keys(session?.impactResults || {}).length;
  const percent = session?.completed
    ? 100
    : Math.min(95, Math.round((completedActions / decisionStagesOnPath) * 100));

  return {
    currentOrder: current?.order || 1,
    totalSteps,
    completedActions,
    percent,
  };
}

/**
 * Produces a non-competitive, traceable summary for the debrief stage.
 */
export function computeSimulationSummary(session, scenario, referenceDate = '2026-12-17') {
  const maxScore = session?.maxAlignmentScore || computeMaxAlignmentScore(scenario);
  const score = Math.min(Number(session?.alignmentScore) || 0, maxScore);
  const alignmentPercent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  let continuityBand = 'Needs Safeguard Review';
  let plainContinuityBand = 'Good start — review the missed rules below';
  if (alignmentPercent >= 85) {
    continuityBand = 'Strong Service Continuity Practice';
    plainContinuityBand = 'Strong practice! Your choices kept services running smoothly.';
  } else if (alignmentPercent >= 55) {
    continuityBand = 'Developing Transition Plan';
    plainContinuityBand = 'Solid plan, with a few service handoffs to tighten.';
  }

  const decisionTrace = Object.values(session?.decisions || {});
  const impactTrace = Object.values(session?.impactResults || {});
  const sourceHealth = summarizeSourceHealth(scenario, referenceDate);
  const boundaryDiff = computeBoundaryDiff(scenario);

  return {
    scenarioId: scenario?.id || '',
    alignmentScore: score,
    maxAlignmentScore: maxScore,
    alignmentPercent,
    continuityBand,
    plainContinuityBand,
    hintsUsedCount: (session?.revealedHintIds || []).length,
    decisionTrace,
    impactTrace,
    sourceHealth,
    boundaryDiff,
    branchTags: session?.branchTags || [],
    isLegalDetermination: false,
    isEligibilityDecision: false,
    isRiskAssessment: false,
  };
}

/**
 * Migrates or validates stored progress snapshots back into a clean session object.
 */
export function migrateProgressPayload(payload, scenario) {
  if (!payload || typeof payload !== 'object' || !scenario) return null;
  if (payload.scenarioId !== scenario.id) return null;

  const base = createSessionState(scenario, { mode: payload.mode });
  const stageExists = Boolean(getStageById(scenario, payload.currentStageId));

  return {
    ...base,
    currentStageId: stageExists ? payload.currentStageId : base.currentStageId,
    visitedStageIds: Array.isArray(payload.visitedStageIds) && payload.visitedStageIds.length > 0
      ? payload.visitedStageIds.filter((id) => Boolean(getStageById(scenario, id)))
      : base.visitedStageIds,
    branchTags: Array.isArray(payload.branchTags) ? payload.branchTags : [],
    decisions: payload.decisions && typeof payload.decisions === 'object' ? payload.decisions : {},
    impactMappings: payload.impactMappings && typeof payload.impactMappings === 'object' ? payload.impactMappings : {},
    impactResults: payload.impactResults && typeof payload.impactResults === 'object' ? payload.impactResults : {},
    revealedHintIds: Array.isArray(payload.revealedHintIds) ? payload.revealedHintIds : [],
    alignmentScore: Number(payload.alignmentScore) || 0,
    completed: Boolean(payload.completed),
    reflectionNote: typeof payload.reflectionNote === 'string' ? payload.reflectionNote : '',
  };
}

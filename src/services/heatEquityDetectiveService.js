/**
 * Urban Heat Equity Detective: Find the Residents Missing from the Map (#3571)
 * Pure, deterministic spatial-audit game engine, scoring, branching, source staleness,
 * note sanitization, schema validation, and save-state migration.
 */

import { HEAT_EQUITY_SCENARIOS } from '../data/heatEquityScenarios';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_REFERENCE_DAYS = 180;

export const BLIND_SPOT_TYPES = [
  'mean_dilution',
  'temporal_boundary_masking',
  'service_access_proxy_gap',
];

export const LEVELS = ['foundational', 'intermediate', 'advanced'];

export const GAME_MODES = {
  PRACTICE: 'practice',
  GUIDED_AUDIT: 'guided_audit',
};

export const SPATIAL_LAYERS = ['heat', 'nightHeat', 'canopy', 'housing', 'access', 'missing'];

export const NOT_LIVE_NOTICE =
  'Synthetic training simulation only — no live satellite feeds, municipal GIS connections, or real resident data are used.';

export const EDUCATIONAL_DISCLAIMER =
  'Non-Determination Policy: Game scores, priority rankings, and audit outputs are untimed educational practice only. They are never a legal determination, scheme eligibility decision, official heat-action classification, or individual risk assessment.';

export const PRIVACY_GUARDRAIL_NOTICE =
  'Privacy Protection: Never enter or request Aadhaar numbers, PAN, voter IDs, passwords, OTPs, bank/UPI details, or real street addresses. Spatial cells are synthetic and aggregated.';

const ALLOWED_OFFICIAL_HOST_SUFFIXES = [
  '.gov.in',
  '.nic.in',
  'india.gov.in',
  'ndma.gov.in',
  'mohua.gov.in',
  'mausam.imd.gov.in',
];

const PROHIBITED_LEGAL_CLAIM_PATTERNS = [
  /officially eligible/i,
  /legally binding determination/i,
  /guarantees scheme approval/i,
];

const PROHIBITED_PII_PROMPT_PATTERNS = [
  /enter your aadhaar/i,
  /provide your otp/i,
  /bank account number/i,
  /enter your password/i,
];

const NOTE_SENSITIVE_PATTERNS = [
  /\b\d{4}\s?\d{4}\s?\d{4}\b/, // Aadhaar-like 12 digits
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN-like
  /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+/i, // JWT
  /\b(?:otp|passcode|password|pin|upi|ifsc)\s*[:=]\s*\S+/i,
  /\b\d{13,19}\b/, // Card/account digits
];

export function loadScenarios() {
  return HEAT_EQUITY_SCENARIOS;
}

export function findScenario(slug) {
  if (!slug) return null;
  return HEAT_EQUITY_SCENARIOS.find((s) => s.slug === slug) || null;
}

/**
 * Deterministic spatial aggregation & blind-spot calculator.
 * Computes ward-level means vs disaggregated micro-zone metrics to surface
 * aggregation blind spots and estimated missing residents.
 */
export function computeAggregationBlindSpots(scenario) {
  const rawZones = Array.isArray(scenario?.spatialGrid?.zones) ? scenario.spatialGrid.zones : [];
  if (rawZones.length === 0) {
    return {
      wardAggregate: {
        surfaceTempC: 0,
        nightTempC: 0,
        treeCanopyPct: 0,
        vulnerableHousingPct: 0,
        coolingWalkMinutes: 0,
        uncountedSharePct: 0,
        totalResidents: 0,
        totalEstimatedMissing: 0,
      },
      zones: [],
      blindSpotZones: [],
      totalEstimatedMissing: 0,
      maxTempGapC: 0,
      maxCanopyDeficitPct: 0,
    };
  }

  const count = rawZones.length;
  const sum = rawZones.reduce(
    (acc, z) => {
      const residents = Number(z.estimatedResidents) || 0;
      const missing = Math.round(residents * ((Number(z.uncountedSharePct) || 0) / 100));
      return {
        surfaceTempC: acc.surfaceTempC + (Number(z.surfaceTempC) || 0),
        nightTempC: acc.nightTempC + (Number(z.nightTempC) || 0),
        treeCanopyPct: acc.treeCanopyPct + (Number(z.treeCanopyPct) || 0),
        vulnerableHousingPct: acc.vulnerableHousingPct + (Number(z.vulnerableHousingPct) || 0),
        coolingWalkMinutes: acc.coolingWalkMinutes + (Number(z.coolingWalkMinutes) || 0),
        uncountedSharePct: acc.uncountedSharePct + (Number(z.uncountedSharePct) || 0),
        totalResidents: acc.totalResidents + residents,
        totalEstimatedMissing: acc.totalEstimatedMissing + missing,
      };
    },
    {
      surfaceTempC: 0,
      nightTempC: 0,
      treeCanopyPct: 0,
      vulnerableHousingPct: 0,
      coolingWalkMinutes: 0,
      uncountedSharePct: 0,
      totalResidents: 0,
      totalEstimatedMissing: 0,
    }
  );

  const round1 = (n) => Math.round(n * 10) / 10;
  const wardAggregate = {
    surfaceTempC: round1(sum.surfaceTempC / count),
    nightTempC: round1(sum.nightTempC / count),
    treeCanopyPct: round1(sum.treeCanopyPct / count),
    vulnerableHousingPct: round1(sum.vulnerableHousingPct / count),
    coolingWalkMinutes: round1(sum.coolingWalkMinutes / count),
    uncountedSharePct: round1(sum.uncountedSharePct / count),
    totalResidents: sum.totalResidents,
    totalEstimatedMissing: sum.totalEstimatedMissing,
  };

  let maxTempGapC = 0;
  let maxCanopyDeficitPct = 0;

  const zones = rawZones.map((z) => {
    const estimatedMissingResidents = Math.round(
      (Number(z.estimatedResidents) || 0) * ((Number(z.uncountedSharePct) || 0) / 100)
    );
    const tempGapC = round1((Number(z.surfaceTempC) || 0) - wardAggregate.surfaceTempC);
    const nightTempGapC = round1((Number(z.nightTempC) || 0) - wardAggregate.nightTempC);
    const canopyDeficitPct = round1(wardAggregate.treeCanopyPct - (Number(z.treeCanopyPct) || 0));
    const housingVulnerabilityGapPct = round1(
      (Number(z.vulnerableHousingPct) || 0) - wardAggregate.vulnerableHousingPct
    );
    const accessDelayMinutes = round1(
      (Number(z.coolingWalkMinutes) || 0) - wardAggregate.coolingWalkMinutes
    );

    if (tempGapC > maxTempGapC) maxTempGapC = tempGapC;
    if (canopyDeficitPct > maxCanopyDeficitPct) maxCanopyDeficitPct = canopyDeficitPct;

    // Deterministic weighted exposure index (0-100) combining heat, night retention,
    // lack of canopy, housing vulnerability, cooling walk time, and uncounted share.
    const heatScore = Math.min(100, Math.max(0, ((z.surfaceTempC - 33) / 15) * 100));
    const nightScore = Math.min(100, Math.max(0, ((z.nightTempC - 26) / 14) * 100));
    const shadeDeficitScore = Math.min(100, Math.max(0, 100 - z.treeCanopyPct * 2));
    const accessScore = Math.min(100, Math.max(0, (z.coolingWalkMinutes / 40) * 100));
    const compositeExposureIndex = Math.round(
      heatScore * 0.25 +
        nightScore * 0.2 +
        shadeDeficitScore * 0.15 +
        (Number(z.vulnerableHousingPct) || 0) * 0.2 +
        accessScore * 0.1 +
        (Number(z.uncountedSharePct) || 0) * 0.1
    );

    const isBlindSpot =
      compositeExposureIndex >= 65 &&
      (Number(z.uncountedSharePct) || 0) >= 25 &&
      (tempGapC >= 1 || nightTempGapC >= 3 || (Number(z.coolingWalkMinutes) || 0) >= 20);

    const maskingSeverity =
      compositeExposureIndex >= 75
        ? 'critical'
        : compositeExposureIndex >= 55
          ? 'elevated'
          : compositeExposureIndex >= 35
            ? 'moderate'
            : 'low';

    return {
      ...z,
      estimatedMissingResidents,
      tempGapC,
      nightTempGapC,
      canopyDeficitPct,
      housingVulnerabilityGapPct,
      accessDelayMinutes,
      compositeExposureIndex,
      isBlindSpot,
      maskingSeverity,
    };
  });

  return {
    wardAggregate,
    zones,
    blindSpotZones: zones.filter((z) => z.isBlindSpot),
    totalEstimatedMissing: wardAggregate.totalEstimatedMissing,
    maxTempGapC,
    maxCanopyDeficitPct,
  };
}

/**
 * Evaluates a player's selected outreach micro-zones deterministically.
 */
export function evaluateOutreachPlan(scenario, selectedZoneIds = []) {
  const analysis = computeAggregationBlindSpots(scenario);
  const budget = Math.max(1, Number(scenario?.outreachBudgetZones) || 2);
  const uniqueIds = Array.from(new Set(selectedZoneIds)).slice(0, budget);
  const zoneById = Object.fromEntries(analysis.zones.map((z) => [z.id, z]));
  const selectedZones = uniqueIds.map((id) => zoneById[id]).filter(Boolean);

  const coveredMissingResidents = selectedZones.reduce(
    (sum, z) => sum + z.estimatedMissingResidents,
    0
  );
  const totalMissingResidents = analysis.totalEstimatedMissing;
  const missingCoveragePct =
    totalMissingResidents > 0
      ? Math.round((coveredMissingResidents / totalMissingResidents) * 100)
      : 0;
  const blindSpotZonesCovered = selectedZones.filter((z) => z.isBlindSpot).length;

  let equityReachLabel = 'No Outreach Zones Selected';
  let plainLanguageReachLabel = 'Pick blocks on the map to preview outreach reach';
  let bonusPoints = 0;

  if (selectedZones.length > 0) {
    if (missingCoveragePct >= 60 && blindSpotZonesCovered >= Math.min(budget, analysis.blindSpotZones.length)) {
      equityReachLabel = 'Strong Equity Coverage';
      plainLanguageReachLabel = 'Reaches most uncounted extreme-heat families';
      bonusPoints = 25;
    } else if (missingCoveragePct >= 30 || blindSpotZonesCovered >= 1) {
      equityReachLabel = 'Partial Equity Coverage';
      plainLanguageReachLabel = 'Reaches some hidden blocks, but other critical pockets remain';
      bonusPoints = 12;
    } else {
      equityReachLabel = 'Low Equity Coverage';
      plainLanguageReachLabel = 'Selected blocks already have shade or low missing-resident counts';
      bonusPoints = 0;
    }
  }

  return {
    budget,
    selectedZoneIds: selectedZones.map((z) => z.id),
    selectedZones,
    coveredMissingResidents,
    totalMissingResidents,
    missingCoveragePct,
    blindSpotZonesCovered,
    equityReachLabel,
    plainLanguageReachLabel,
    bonusPoints,
  };
}

export function getStageById(scenario, stageId) {
  if (!scenario?.stages) return null;
  return scenario.stages.find((st) => st.id === stageId) || null;
}

export function getOrderedMainStages(scenario) {
  if (!scenario?.stages) return [];
  return scenario.stages.filter((st) => !st.isRemedial);
}

export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const firstStage = scenario?.stages?.[0] || null;
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario?.slug || '',
    mode: mode === GAME_MODES.GUIDED_AUDIT ? GAME_MODES.GUIDED_AUDIT : GAME_MODES.PRACTICE,
    currentStageId: firstStage ? firstStage.id : null,
    pendingNextStageId: null,
    hasPendingAdvance: false,
    completed: false,
    activeLayer: 'heat',
    inspectedZoneIds: [],
    selectedOutreachZoneIds: [],
    decisions: {},
    hintsRevealed: {},
    limitationSelections: {},
    investigatorNote: '',
    noteRedactedCount: 0,
    equityScore: 0,
    privacyScore: 0,
    visitedStageIds: firstStage ? [firstStage.id] : [],
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function setGameMode(session, mode) {
  const validMode = mode === GAME_MODES.GUIDED_AUDIT ? GAME_MODES.GUIDED_AUDIT : GAME_MODES.PRACTICE;
  return {
    ...session,
    mode: validMode,
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function setActiveSpatialLayer(session, layer) {
  const nextLayer = SPATIAL_LAYERS.includes(layer) ? layer : 'heat';
  return {
    ...session,
    activeLayer: nextLayer,
  };
}

export function toggleZoneInspection(session, zoneId) {
  if (!zoneId) return session;
  const existing = Array.isArray(session.inspectedZoneIds) ? session.inspectedZoneIds : [];
  const next = existing.includes(zoneId)
    ? existing
    : [...existing, zoneId];
  return {
    ...session,
    inspectedZoneIds: next,
  };
}

export function toggleOutreachZoneSelection(session, scenario, zoneId) {
  if (!zoneId || !scenario) return session;
  const budget = Math.max(1, Number(scenario.outreachBudgetZones) || 2);
  const current = Array.isArray(session.selectedOutreachZoneIds)
    ? session.selectedOutreachZoneIds
    : [];

  let next;
  if (current.includes(zoneId)) {
    next = current.filter((id) => id !== zoneId);
  } else if (current.length < budget) {
    next = [...current, zoneId];
  } else {
    next = [...current.slice(1), zoneId];
  }

  return {
    ...session,
    selectedOutreachZoneIds: next,
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function revealHint(session, scenario, stageId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || !Array.isArray(stage.hints) || stage.hints.length === 0) {
    return session;
  }
  const currentCount = Number(session.hintsRevealed?.[stageId]) || 0;
  const nextCount = Math.min(stage.hints.length, currentCount + 1);
  if (nextCount === currentCount) return session;

  return {
    ...session,
    hintsRevealed: {
      ...(session.hintsRevealed || {}),
      [stageId]: nextCount,
    },
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function toggleLimitationItem(session, stageId, itemId) {
  const prevStageSelections = Array.isArray(session.limitationSelections?.[stageId])
    ? session.limitationSelections[stageId]
    : [];
  const exists = prevStageSelections.includes(itemId);
  const nextStageSelections = exists
    ? prevStageSelections.filter((id) => id !== itemId)
    : [...prevStageSelections, itemId];

  return {
    ...session,
    limitationSelections: {
      ...(session.limitationSelections || {}),
      [stageId]: nextStageSelections,
    },
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function sanitizeInvestigatorNote(rawNote) {
  if (typeof rawNote !== 'string') {
    return { text: '', redacted: false };
  }
  const stripped = rawNote.replace(/[<>]/g, '').slice(0, 400);
  for (const pattern of NOTE_SENSITIVE_PATTERNS) {
    if (pattern.test(stripped)) {
      return {
        text: '',
        redacted: true,
      };
    }
  }
  return { text: stripped, redacted: false };
}

export function updateInvestigatorNote(session, rawNote) {
  const { text, redacted } = sanitizeInvestigatorNote(rawNote);
  return {
    ...session,
    investigatorNote: text,
    noteRedactedCount: redacted
      ? (Number(session.noteRedactedCount) || 0) + 1
      : Number(session.noteRedactedCount) || 0,
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

function recomputeDecisionScores(decisions) {
  return Object.values(decisions || {}).reduce(
    (acc, dec) => ({
      equityScore: acc.equityScore + (Number(dec.equityPoints) || 0),
      privacyScore: acc.privacyScore + (Number(dec.privacyPoints) || 0),
    }),
    { equityScore: 0, privacyScore: 0 }
  );
}

export function applyStageDecision(session, scenario, stageId, optionId) {
  const stage = getStageById(scenario, stageId);
  if (!stage) return session;
  const option = (stage.options || []).find((o) => o.id === optionId);
  if (!option) return session;

  let extraEquity = 0;
  if (stage.kind === 'outreach_prioritisation') {
    const planEval = evaluateOutreachPlan(scenario, session.selectedOutreachZoneIds);
    extraEquity = planEval.bonusPoints;
  }

  let checklistBonus = 0;
  if (Array.isArray(stage.limitationChecklist) && stage.limitationChecklist.length > 0) {
    const chosen = new Set(session.limitationSelections?.[stageId] || []);
    const correctIds = stage.limitationChecklist.filter((i) => i.isCorrect).map((i) => i.id);
    const wrongChosen = stage.limitationChecklist.filter((i) => !i.isCorrect && chosen.has(i.id)).length;
    const rightChosen = correctIds.filter((id) => chosen.has(id)).length;
    checklistBonus = Math.max(0, rightChosen * 5 - wrongChosen * 5);
  }

  const nextDecisions = {
    ...(session.decisions || {}),
    [stageId]: {
      stageId,
      optionId: option.id,
      isOptimal: Boolean(option.isOptimal),
      equityPoints: (Number(option.equityPoints) || 0) + extraEquity + checklistBonus,
      privacyPoints: Number(option.privacyPoints) || 0,
      outcomeTitle: option.outcomeTitle,
      plainLanguageOutcomeTitle: option.plainLanguageOutcomeTitle || option.outcomeTitle,
      explanation: option.explanation,
      plainLanguageExplanation: option.plainLanguageExplanation || option.explanation,
      evidenceCitation: option.evidenceCitation,
      nextStageId: option.nextStageId ?? null,
    },
  };

  const totals = recomputeDecisionScores(nextDecisions);

  return {
    ...session,
    decisions: nextDecisions,
    equityScore: totals.equityScore,
    privacyScore: totals.privacyScore,
    pendingNextStageId: option.nextStageId ?? null,
    hasPendingAdvance: true,
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function advanceStage(session, scenario) {
  if (!session?.hasPendingAdvance) return session;
  const nextId = session.pendingNextStageId;
  if (!nextId) {
    return {
      ...session,
      completed: true,
      hasPendingAdvance: false,
      pendingNextStageId: null,
      lastUpdatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  const nextStage = getStageById(scenario, nextId);
  if (!nextStage) {
    return {
      ...session,
      completed: true,
      hasPendingAdvance: false,
      pendingNextStageId: null,
    };
  }

  const visited = Array.isArray(session.visitedStageIds) ? session.visitedStageIds : [];
  return {
    ...session,
    currentStageId: nextStage.id,
    pendingNextStageId: null,
    hasPendingAdvance: false,
    visitedStageIds: visited.includes(nextStage.id) ? visited : [...visited, nextStage.id],
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function computeOutcomeScore(session, scenario) {
  const planEval = evaluateOutreachPlan(scenario, session?.selectedOutreachZoneIds || []);
  const decisions = Object.values(session?.decisions || {});
  const optimalChoices = decisions.filter((d) => d.isOptimal).length;
  const totalChoices = decisions.length;
  const equityScore = Number(session?.equityScore) || 0;
  const privacyScore = Number(session?.privacyScore) || 0;
  const combinedScore = equityScore + privacyScore;

  // Non-competitive constructive feedback tiers (never rankings/percentiles or legal claims)
  let masteryBand = 'Developing Spatial & Privacy Check';
  let plainLanguageBand = 'Keep practicing finding hidden blocks and keeping data safe';
  if (combinedScore >= 165 && privacyScore >= 60) {
    masteryBand = 'Strong Equity & Privacy Audit';
    plainLanguageBand = 'Strong practice audit: You found hidden hot blocks and protected privacy';
  } else if (combinedScore >= 105) {
    masteryBand = 'Balanced Spatial Audit';
    plainLanguageBand = 'Good practice audit: You spotted key blind spots with room to sharpen outreach or privacy';
  }

  return {
    equityScore,
    privacyScore,
    combinedScore,
    optimalChoices,
    totalChoices,
    outreachCoveragePct: planEval.missingCoveragePct,
    coveredMissingResidents: planEval.coveredMissingResidents,
    masteryBand,
    plainLanguageBand,
  };
}

export function isReferenceStale(ref, referenceDate = new Date()) {
  if (!ref) return true;
  if (ref.verificationStatus === 'stale' || ref.verificationStatus === 'unverified') {
    return true;
  }
  const checked = new Date(ref.checkedOn);
  if (Number.isNaN(checked.getTime())) return true;
  const diffDays = (referenceDate.getTime() - checked.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > STALE_REFERENCE_DAYS;
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  const dates = refs
    .map((r) => r.checkedOn)
    .filter(Boolean)
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : scenario?.effectiveDate || '';
}

export function summarizeSourceHealth(scenario, referenceDate = new Date()) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  const unverifiedCount = refs.filter((r) => r.verificationStatus === 'unverified').length;
  const staleCount = refs.filter(
    (r) => r.verificationStatus === 'stale' || (r.verificationStatus === 'verified' && isReferenceStale(r, referenceDate))
  ).length;
  const verifiedCount = refs.length - unverifiedCount - staleCount;

  return {
    total: refs.length,
    verifiedCount: Math.max(0, verifiedCount),
    staleCount,
    unverifiedCount,
    hasWarnings: unverifiedCount > 0 || staleCount > 0,
  };
}

function isOfficialHttpsUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_OFFICIAL_HOST_SUFFIXES.some((suffix) =>
      suffix.startsWith('.') ? host.endsWith(suffix) : host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const requiredStrings = [
    'slug',
    'schemaVersion',
    'dataVersion',
    'level',
    'primaryBlindSpotType',
    'title',
    'plainLanguageTitle',
    'subtitle',
    'plainLanguageSubtitle',
    'jurisdiction',
    'sourceVersion',
    'effectiveDate',
    'fictionalNotice',
    'summary',
    'plainLanguageSummary',
  ];

  for (const field of requiredStrings) {
    if (typeof scenario[field] !== 'string' || !scenario[field].trim()) {
      errors.push(`Missing required string field: ${field}`);
    }
  }

  if (!LEVELS.includes(scenario.level)) {
    errors.push(`Invalid level: ${scenario.level}`);
  }
  if (!BLIND_SPOT_TYPES.includes(scenario.primaryBlindSpotType)) {
    errors.push(`Invalid primaryBlindSpotType: ${scenario.primaryBlindSpotType}`);
  }

  const zones = scenario.spatialGrid?.zones;
  if (!Array.isArray(zones) || zones.length < 4) {
    errors.push('Scenario must include at least 4 spatialGrid zones.');
  } else {
    const zoneIds = new Set();
    zones.forEach((z, idx) => {
      if (!z.id || !z.name || !z.plainLanguageName) {
        errors.push(`Zone at index ${idx} missing id/name/plainLanguageName.`);
      }
      if (zoneIds.has(z.id)) errors.push(`Duplicate zone id: ${z.id}`);
      zoneIds.add(z.id);
      if (typeof z.surfaceTempC !== 'number' || typeof z.treeCanopyPct !== 'number') {
        errors.push(`Zone ${z.id} missing numeric heat or canopy values.`);
      }
    });
  }

  const stages = scenario.stages;
  if (!Array.isArray(stages) || stages.length < 3) {
    errors.push('Scenario must define at least 3 stages.');
  } else {
    const stageIds = new Set(stages.map((s) => s.id));
    stages.forEach((st) => {
      if (!st.id || !st.title || !st.plainLanguageTitle || !st.prompt || !st.plainLanguagePrompt) {
        errors.push(`Stage ${st.id || '(unknown)'} missing required prompt/title fields.`);
      }
      if (!Array.isArray(st.hints) || st.hints.length === 0) {
        errors.push(`Stage ${st.id} must provide at least one hint.`);
      }
      if (!Array.isArray(st.options) || st.options.length === 0) {
        errors.push(`Stage ${st.id} must provide at least one option.`);
      } else {
        st.options.forEach((opt) => {
          if (!opt.explanation || !opt.plainLanguageExplanation || !opt.evidenceCitation) {
            errors.push(`Option ${opt.id} in stage ${st.id} missing explanation or evidenceCitation.`);
          }
          if (opt.nextStageId !== null && opt.nextStageId !== undefined && !stageIds.has(opt.nextStageId)) {
            errors.push(`Option ${opt.id} references unknown nextStageId: ${opt.nextStageId}`);
          }
        });
      }
    });
  }

  const refs = scenario.officialReferences;
  if (!Array.isArray(refs) || refs.length === 0) {
    errors.push('Scenario must include at least one officialReference.');
  } else {
    refs.forEach((ref) => {
      if (!ref.sourceVersion || !ref.jurisdiction || !ref.effectiveDate || !ref.checkedOn) {
        errors.push(`Reference ${ref.id || '(unknown)'} missing provenance metadata.`);
      }
      if (!['verified', 'stale', 'unverified'].includes(ref.verificationStatus)) {
        errors.push(`Reference ${ref.id} has invalid verificationStatus.`);
      }
      if (ref.verificationStatus === 'verified' && !isOfficialHttpsUrl(ref.url)) {
        errors.push(`Verified reference ${ref.id} must use an official https URL.`);
      }
    });
  }

  const serialized = JSON.stringify(scenario);
  for (const pat of PROHIBITED_LEGAL_CLAIM_PATTERNS) {
    if (pat.test(serialized)) {
      errors.push(`Scenario contains prohibited legal/eligibility claim matching ${pat}`);
    }
  }
  for (const pat of PROHIBITED_PII_PROMPT_PATTERNS) {
    if (pat.test(serialized)) {
      errors.push(`Scenario contains prohibited credential/PII prompt matching ${pat}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object') {
    return { status: 'corrupted', session: null, reason: 'Saved progress snapshot is malformed.' };
  }
  if (raw.schemaVersion && raw.schemaVersion !== SCHEMA_VERSION) {
    return {
      status: 'incompatible',
      session: null,
      reason: `Saved progress uses schema ${raw.schemaVersion}, expected ${SCHEMA_VERSION}.`,
    };
  }
  if (!scenario || raw.scenarioSlug !== scenario.slug) {
    return { status: 'corrupted', session: null, reason: 'Saved progress does not match scenario.' };
  }

  const base = createSessionState(scenario, raw.mode);
  const stageExists = raw.currentStageId && getStageById(scenario, raw.currentStageId);
  const safeDecisions = raw.decisions && typeof raw.decisions === 'object' ? raw.decisions : {};
  const totals = recomputeDecisionScores(safeDecisions);

  const validZoneIds = new Set((scenario.spatialGrid?.zones || []).map((z) => z.id));
  const safeSelectedOutreach = Array.isArray(raw.selectedOutreachZoneIds)
    ? raw.selectedOutreachZoneIds.filter((id) => validZoneIds.has(id))
    : [];
  const safeInspected = Array.isArray(raw.inspectedZoneIds)
    ? raw.inspectedZoneIds.filter((id) => validZoneIds.has(id))
    : [];
  const { text: safeNote } = sanitizeInvestigatorNote(raw.investigatorNote || '');

  return {
    status: 'ok',
    reason: null,
    session: {
      ...base,
      currentStageId: stageExists ? raw.currentStageId : base.currentStageId,
      pendingNextStageId: raw.pendingNextStageId ?? null,
      hasPendingAdvance: Boolean(raw.hasPendingAdvance),
      completed: Boolean(raw.completed),
      activeLayer: SPATIAL_LAYERS.includes(raw.activeLayer) ? raw.activeLayer : 'heat',
      inspectedZoneIds: safeInspected,
      selectedOutreachZoneIds: safeSelectedOutreach,
      decisions: safeDecisions,
      hintsRevealed: raw.hintsRevealed && typeof raw.hintsRevealed === 'object' ? raw.hintsRevealed : {},
      limitationSelections:
        raw.limitationSelections && typeof raw.limitationSelections === 'object'
          ? raw.limitationSelections
          : {},
      investigatorNote: safeNote,
      equityScore: totals.equityScore,
      privacyScore: totals.privacyScore,
      visitedStageIds: Array.isArray(raw.visitedStageIds) ? raw.visitedStageIds : base.visitedStageIds,
      lastUpdatedAt: typeof raw.lastUpdatedAt === 'string' ? raw.lastUpdatedAt : base.lastUpdatedAt,
    },
  };
}

import SCHEME_CHANGE_IMPACT_SCENARIOS, { LEVEL_CATALOG } from '../data/schemeChangeImpactScenarios';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_SOURCE_THRESHOLD_DAYS = 180;

export const GAME_MODES = {
  PRACTICE: 'practice',
  GUIDED: 'guided',
};

export const IMPACT_DOMAINS = [
  { id: 'eligibility', label: 'Eligibility Rules', plainLabel: 'Who Can Apply' },
  { id: 'documents', label: 'Required Documents', plainLabel: 'Needed Papers' },
  { id: 'deadlines', label: 'Deadlines & Grace Windows', plainLabel: 'Dates & Cutoffs' },
  { id: 'pending', label: 'Pending Applications', plainLabel: 'Waiting Forms' },
];

export const NOT_LIVE_NOTICE =
  'Synthetic Practice Simulation: All schemes, rule circulars, households, and application queues are fictional. Nothing here connects to live government scheme portals or official registries.';

export const PLAIN_NOT_LIVE_NOTICE =
  'Practice Story Only: These schemes, rules, families, and waiting forms are invented examples. Nothing is sent to any government office.';

export const NON_DETERMINATION_NOTICE =
  'Educational Simulation Only: Practice alignment scores and feedback are learning aids, never a legal determination, scheme eligibility decision, or official risk assessment.';

export const PLAIN_NON_DETERMINATION_NOTICE =
  'Learning Aid Only: Your practice score helps you learn how rule changes work. It is not an official eligibility check, legal ruling, or risk score.';

const IMPACT_STAGE_MAX_POINTS = 25;

const PROHIBITED_FIELD_PATTERNS = [
  /\b(?:aadhaar|pan\s*card|otp|password|passcode|bank\s*account|ifsc|cvv|upi\s*pin)\b/i,
  /\b\d{4}\s?\d{4}\s?\d{4}\b/,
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
 * Detects prohibited identity documents, credentials, OTPs, or financial details.
 */
export function detectProhibitedPersonalInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: true, matched: null };
  }
  for (const pattern of PROHIBITED_FIELD_PATTERNS) {
    if (pattern.test(text)) {
      return {
        ok: false,
        matched: pattern.source,
        message:
          'Practice notes must never include real identity numbers, credentials, OTPs, or financial details.',
      };
    }
  }
  return { ok: true, matched: null };
}

/**
 * Validates a scheme change-impact scenario pack against versioned rules, branching, and safety constraints.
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
  if (sources.length === 0) errors.push('Scenario requires at least one rule source');
  const sourceIds = new Set(sources.map((s) => s.id));
  sources.forEach((s) => {
    if (
      !s.id ||
      !s.title ||
      !s.jurisdiction ||
      !s.sourceVersion ||
      !s.effectiveDate ||
      !s.checkedOn ||
      !s.verificationStatus
    ) {
      errors.push(`Source ${s.id || '(unnamed)'} is missing required provenance metadata`);
    }
  });

  const versions = scenario.versions;
  if (!versions || !versions.prior || !versions.amended) {
    errors.push('Scenario requires versions.prior and versions.amended');
  } else {
    ['prior', 'amended'].forEach((verKey) => {
      const ver = versions[verKey];
      if (!ver.versionCode || !ver.effectiveDate || !ver.label) {
        errors.push(`versions.${verKey} requires versionCode, effectiveDate, and label`);
      }
      const rules = Array.isArray(ver.rules) ? ver.rules : [];
      if (rules.length < 4) {
        errors.push(`versions.${verKey} requires rules covering all 4 impact domains`);
      }
      const domainSet = new Set(rules.map((r) => r.domain));
      IMPACT_DOMAINS.forEach((d) => {
        if (!domainSet.has(d.id)) {
          errors.push(`versions.${verKey} is missing rule for domain ${d.id}`);
        }
      });
      rules.forEach((r) => {
        if (!r.id || !r.title || !r.statement) {
          errors.push(`Rule ${r.id || '(unnamed)'} in versions.${verKey} is incomplete`);
        }
        if (r.sourceId && !sourceIds.has(r.sourceId)) {
          errors.push(`Rule ${r.id} in versions.${verKey} references unknown sourceId ${r.sourceId}`);
        }
      });
    });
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
    if (st.kind === 'diff_audit' || st.kind === 'branching_decision') {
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

  try {
    const serialized = JSON.stringify(scenario);
    for (const pattern of PROHIBITED_FIELD_PATTERNS) {
      if (pattern.test(serialized)) {
        errors.push(`Scenario contains prohibited personal/credential field pattern: ${pattern}`);
      }
    }
  } catch {
    errors.push('Scenario is not serializable');
  }

  return { valid: errors.length === 0, errors };
}

export function validateAllScenarios(scenarios = SCHEME_CHANGE_IMPACT_SCENARIOS) {
  const results = (scenarios || []).map((sc) => ({
    id: sc?.id || 'unknown',
    ...validateScenario(sc),
  }));
  return {
    valid: results.every((r) => r.valid),
    results,
  };
}

export function loadScenarios(customScenarios = null) {
  const list = Array.isArray(customScenarios) ? customScenarios : SCHEME_CHANGE_IMPACT_SCENARIOS;
  return list.filter((sc) => validateScenario(sc).valid);
}

export function findScenario(slugOrId, scenarios = SCHEME_CHANGE_IMPACT_SCENARIOS) {
  if (!slugOrId) return null;
  const list = Array.isArray(scenarios) ? scenarios : [];
  return list.find((s) => s.slug === slugOrId || s.id === slugOrId) || null;
}

/**
 * Computes structured version-by-version diffs preserving prior and amended rules + effective dates.
 */
export function computeVersionDiff(scenario, domainFilter = 'all') {
  if (!scenario?.versions?.prior || !scenario?.versions?.amended) return [];
  const priorRules = scenario.versions.prior.rules || [];
  const amendedRules = scenario.versions.amended.rules || [];
  const priorByDomain = new Map(priorRules.map((r) => [r.domain, r]));
  const amendedByDomain = new Map(amendedRules.map((r) => [r.domain, r]));

  return IMPACT_DOMAINS.filter((d) => domainFilter === 'all' || d.id === domainFilter).map((domainMeta) => {
    const prior = priorByDomain.get(domainMeta.id) || null;
    const amended = amendedByDomain.get(domainMeta.id) || null;
    return {
      domain: domainMeta.id,
      domainLabel: domainMeta.label,
      plainDomainLabel: domainMeta.plainLabel,
      priorVersionCode: scenario.versions.prior.versionCode,
      priorEffectiveDate: scenario.versions.prior.effectiveDate,
      priorRule: prior,
      amendedVersionCode: scenario.versions.amended.versionCode,
      amendedEffectiveDate: scenario.versions.amended.effectiveDate,
      amendedRule: amended,
      impactType: amended?.impactType || 'modified',
    };
  });
}

/**
 * Summarizes verification & stale-source health (>180 days since checkedOn).
 */
export function summarizeSourceHealth(scenario, referenceDate = '2026-12-18') {
  if (!scenario) {
    return {
      hasUnverified: false,
      hasStale: false,
      unverifiedSources: [],
      staleSources: [],
      overallStatus: 'verified',
      latestCheckedOn: null,
    };
  }
  const sources = Array.isArray(scenario.sources) ? scenario.sources : [];
  const unverifiedSources = sources.filter((s) => s.verificationStatus !== 'verified');
  const staleSources = sources.filter(
    (s) => daysBetweenIsoDates(s.checkedOn, referenceDate) > STALE_SOURCE_THRESHOLD_DAYS
  );
  const scenarioUnverified = scenario.verificationStatus !== 'verified';
  const scenarioStale =
    daysBetweenIsoDates(scenario.lastReviewedOn, referenceDate) > STALE_SOURCE_THRESHOLD_DAYS;

  const hasUnverified = scenarioUnverified || unverifiedSources.length > 0;
  const hasStale = scenarioStale || staleSources.length > 0;
  const latestCheckedOn = sources
    .map((s) => s.checkedOn)
    .filter(Boolean)
    .sort()
    .pop() || scenario.lastReviewedOn || null;

  let overallStatus = 'verified';
  if (hasUnverified) overallStatus = 'unverified';
  else if (hasStale) overallStatus = 'stale';

  return {
    hasUnverified,
    hasStale,
    unverifiedSources,
    staleSources,
    overallStatus,
    latestCheckedOn,
  };
}

export function getStageById(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.stages)) return null;
  if (!stageId) return scenario.stages[0] || null;
  return scenario.stages.find((s) => s.id === stageId) || scenario.stages[0] || null;
}

export function getStageIndex(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.stages)) return 0;
  const idx = scenario.stages.findIndex((s) => s.id === stageId);
  return idx >= 0 ? idx : 0;
}

export function getMaxPossibleScore(scenario) {
  if (!scenario || !Array.isArray(scenario.stages)) return 100;
  return scenario.stages.reduce((total, stage) => {
    if (stage.kind === 'impact_mapping') return total + IMPACT_STAGE_MAX_POINTS;
    if (Array.isArray(stage.options) && stage.options.length > 0) {
      const maxOpt = Math.max(...stage.options.map((o) => Number(o.scoreDelta || 0)));
      return total + maxOpt;
    }
    return total;
  }, 0);
}

export function createSessionState(scenario, options = {}) {
  const firstStage = scenario?.stages?.[0] || null;
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioId: scenario?.id || '',
    scenarioSlug: scenario?.slug || '',
    mode: options.mode === GAME_MODES.GUIDED ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE,
    currentStageId: firstStage?.id || '',
    visitedStageIds: firstStage ? [firstStage.id] : [],
    decisions: {},
    impactAnswers: {},
    impactSubmitted: false,
    impactScore: 0,
    revealedHintsByStage: {},
    reflectionNote: '',
    score: 0,
    completed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function restartSession(scenario, currentState = null) {
  return createSessionState(scenario, {
    mode: currentState?.mode || GAME_MODES.PRACTICE,
  });
}

export function setGameMode(session, mode) {
  const nextMode = mode === GAME_MODES.GUIDED ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE;
  return {
    ...session,
    mode: nextMode,
    updatedAt: new Date().toISOString(),
  };
}

export function getAvailableHintsForStage(scenario, stageId, session) {
  const stage = getStageById(scenario, stageId);
  if (!stage || !Array.isArray(stage.hints)) return [];
  const revealedIds = session?.revealedHintsByStage?.[stage.id] || [];
  if (session?.mode === GAME_MODES.GUIDED) {
    return stage.hints;
  }
  return stage.hints.filter((h) => revealedIds.includes(h.id));
}

export function revealHint(scenario, session, stageId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || !Array.isArray(stage.hints) || stage.hints.length === 0) return session;
  const existing = session.revealedHintsByStage?.[stage.id] || [];
  const nextHint = stage.hints.find((h) => !existing.includes(h.id));
  if (!nextHint) return session;
  return {
    ...session,
    revealedHintsByStage: {
      ...(session.revealedHintsByStage || {}),
      [stage.id]: [...existing, nextHint.id],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function setImpactMappingAnswer(session, itemId, targetId) {
  return {
    ...session,
    impactAnswers: {
      ...(session.impactAnswers || {}),
      [itemId]: targetId,
    },
    impactSubmitted: false,
    updatedAt: new Date().toISOString(),
  };
}

export function evaluateImpactMappingStage(stage, impactAnswers = {}) {
  const items = Array.isArray(stage?.items) ? stage.items : [];
  if (items.length === 0) {
    return { correctCount: 0, totalCount: 0, earnedPoints: 0, results: [] };
  }
  const results = items.map((item) => {
    const selectedTargetId = impactAnswers[item.id] || '';
    const isCorrect = selectedTargetId === item.correctTargetId;
    return {
      itemId: item.id,
      selectedTargetId,
      correctTargetId: item.correctTargetId,
      isCorrect,
      sourceId: item.sourceId || null,
      explanation: item.explanation || '',
    };
  });
  const correctCount = results.filter((r) => r.isCorrect).length;
  const earnedPoints = Math.round((correctCount / items.length) * IMPACT_STAGE_MAX_POINTS);
  return {
    correctCount,
    totalCount: items.length,
    earnedPoints,
    results,
  };
}

export function recomputeTotalScore(scenario, decisions = {}, impactScore = 0) {
  let total = Number(impactScore || 0);
  const stages = Array.isArray(scenario?.stages) ? scenario.stages : [];
  stages.forEach((st) => {
    const rec = decisions[st.id];
    if (rec && typeof rec.scoreDelta === 'number') {
      total += rec.scoreDelta;
    }
  });
  return total;
}

export function submitImpactMappingStage(scenario, session, stageId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || stage.kind !== 'impact_mapping') return session;
  const evaluation = evaluateImpactMappingStage(stage, session.impactAnswers);
  const nextScore = recomputeTotalScore(scenario, session.decisions, evaluation.earnedPoints);
  return {
    ...session,
    impactSubmitted: true,
    impactScore: evaluation.earnedPoints,
    score: nextScore,
    updatedAt: new Date().toISOString(),
  };
}

export function applyBranchDecision(scenario, session, stageId, optionId) {
  const stage = getStageById(scenario, stageId);
  if (!stage || !Array.isArray(stage.options)) return session;
  const option = stage.options.find((o) => o.id === optionId);
  if (!option) return session;

  const nextDecisions = {
    ...(session.decisions || {}),
    [stage.id]: {
      stageId: stage.id,
      stageTitle: stage.title,
      optionId: option.id,
      optionLabel: option.label,
      plainOptionLabel: option.plainLabel || option.label,
      outcomeTitle: option.outcomeTitle || 'Decision recorded',
      explanation: option.explanation,
      plainExplanation: option.plainExplanation || option.explanation,
      isRecommended: Boolean(option.isRecommended),
      scoreDelta: Number(option.scoreDelta || 0),
      sourceIds: Array.isArray(option.sourceIds) ? option.sourceIds : [],
      nextStageId: option.nextStageId,
    },
  };

  const nextScore = recomputeTotalScore(scenario, nextDecisions, session.impactScore);
  return {
    ...session,
    decisions: nextDecisions,
    score: nextScore,
    updatedAt: new Date().toISOString(),
  };
}

export function advanceStage(scenario, session, explicitNextStageId = null) {
  const stage = getStageById(scenario, session.currentStageId);
  if (!stage) return session;

  let nextId = explicitNextStageId;
  if (!nextId) {
    if (stage.kind === 'impact_mapping') {
      nextId = stage.nextStageId;
    } else if (stage.kind === 'diff_audit' || stage.kind === 'branching_decision') {
      nextId = session.decisions?.[stage.id]?.nextStageId || stage.options?.[0]?.nextStageId;
    }
  }
  const targetStage = getStageById(scenario, nextId);
  if (!targetStage) return session;

  const visited = Array.isArray(session.visitedStageIds) ? session.visitedStageIds : [];
  const nextVisited = visited.includes(targetStage.id) ? visited : [...visited, targetStage.id];

  return {
    ...session,
    currentStageId: targetStage.id,
    visitedStageIds: nextVisited,
    completed: targetStage.kind === 'debrief' ? true : session.completed,
    updatedAt: new Date().toISOString(),
  };
}

export function updateReflectionNote(session, note) {
  const safety = detectProhibitedPersonalInput(note);
  if (!safety.ok) {
    return {
      ok: false,
      error: safety.message,
      session,
    };
  }
  return {
    ok: true,
    error: '',
    session: {
      ...session,
      reflectionNote: String(note || '').slice(0, 500),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function computeProgressMetrics(scenario, session) {
  const stages = Array.isArray(scenario?.stages) ? scenario.stages : [];
  const totalSteps = stages.length;
  const currentIndex = getStageIndex(scenario, session?.currentStageId);
  const completedActions =
    Object.keys(session?.decisions || {}).length + (session?.impactSubmitted ? 1 : 0);
  const actionableTotal = Math.max(1, totalSteps - 1);
  const percentComplete = session?.completed
    ? 100
    : Math.min(99, Math.round((completedActions / actionableTotal) * 100));

  const maxScore = getMaxPossibleScore(scenario);
  const scoreRatio = maxScore > 0 ? (session?.score || 0) / maxScore : 0;
  let learningBand = 'Exploring Amendment Rules';
  if (session?.completed) {
    if (scoreRatio >= 0.85) learningBand = 'Strong Amendment Impact Practice';
    else if (scoreRatio >= 0.55) learningBand = 'Developing Rule-Transition Skills';
    else learningBand = 'Reflective Review Recommended';
  }

  return {
    totalSteps,
    currentStepNumber: currentIndex + 1,
    completedActions,
    actionableTotal,
    percentComplete,
    maxScore,
    currentScore: session?.score || 0,
    learningBand,
  };
}

export function resolveBranchContext(stage, session) {
  if (!stage || !stage.branchContext) return '';
  const decisions = Object.values(session?.decisions || {});
  for (let i = decisions.length - 1; i >= 0; i -= 1) {
    const optId = decisions[i]?.optionId;
    if (optId && stage.branchContext[optId]) {
      return stage.branchContext[optId];
    }
  }
  return '';
}

export function migrateProgressPayload(rawPayload, scenario) {
  if (!rawPayload || typeof rawPayload !== 'object' || !scenario) return null;
  const base = createSessionState(scenario, { mode: rawPayload.mode });
  const stageIds = new Set((scenario.stages || []).map((s) => s.id));
  const currentStageId = stageIds.has(rawPayload.currentStageId)
    ? rawPayload.currentStageId
    : base.currentStageId;
  const visited = Array.isArray(rawPayload.visitedStageIds)
    ? rawPayload.visitedStageIds.filter((id) => stageIds.has(id))
    : base.visitedStageIds;

  const noteCheck = detectProhibitedPersonalInput(rawPayload.reflectionNote || '');
  return {
    ...base,
    currentStageId,
    visitedStageIds: visited.length > 0 ? visited : base.visitedStageIds,
    decisions:
      rawPayload.decisions && typeof rawPayload.decisions === 'object' ? rawPayload.decisions : {},
    impactAnswers:
      rawPayload.impactAnswers && typeof rawPayload.impactAnswers === 'object'
        ? rawPayload.impactAnswers
        : {},
    impactSubmitted: Boolean(rawPayload.impactSubmitted),
    impactScore: Number(rawPayload.impactScore || 0),
    revealedHintsByStage:
      rawPayload.revealedHintsByStage && typeof rawPayload.revealedHintsByStage === 'object'
        ? rawPayload.revealedHintsByStage
        : {},
    reflectionNote: noteCheck.ok ? String(rawPayload.reflectionNote || '').slice(0, 500) : '',
    score: Number(rawPayload.score || 0),
    completed: Boolean(rawPayload.completed),
    updatedAt: rawPayload.updatedAt || base.updatedAt,
  };
}

/**
 * Civic Data Bias Investigation Game Engine (#3578)
 *
 * Reusable, data-driven engine for investigating sampling, coverage, and proxy
 * bias in synthetic civic service usage datasets. Supports deterministic branching,
 * alternative explanation testing, limitation documentation, tiered hints,
 * untimed practice mode, non-competitive feedback, source provenance/staleness
 * checks, and schema migration.
 *
 * Educational only: game scores never constitute a legal determination,
 * scheme eligibility decision, or risk assessment.
 */

import DEFAULT_SCENARIOS from '../data/civicBiasScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = ['1.0.0'];
export const LEGACY_UPCAST_VERSIONS = ['0.9.0'];
export const STALE_REFERENCE_DAYS = 180;

export const BIAS_TYPES = ['sampling', 'coverage', 'proxy'];
export const LEVEL_TIERS = ['foundational', 'intermediate', 'advanced'];
export const GAME_MODES = {
  PRACTICE: 'practice',
  INVESTIGATION: 'investigation',
};
export const STAGE_TYPES = [
  'subgroup_audit',
  'bias_diagnosis',
  'remedial_check',
  'alternative_explanation',
  'limitations_documentation',
];
export const VERIFICATION_STATUSES = ['verified', 'stale', 'unverified'];
export const HYPOTHESIS_VERDICTS = [
  'supported_by_data',
  'refuted_by_data',
  'partially_plausible_needs_data',
];
export const PROVENANCE_STATUSES = [
  'synthetic_primary',
  'synthetic_comparison',
  'synthetic_context',
];

export const NOT_LIVE_NOTICE =
  'Fictional data-literacy simulation. All service usage counts, wards, and datasets are 100% synthetic. Never enter Aadhaar, PAN, passwords, OTPs, or financial details.';

export const EDUCATIONAL_DISCLAIMER =
  'Scores reflect untimed data-literacy practice only. Never treat game scores or bias exercises as a legal determination, scheme eligibility decision, or risk assessment.';

const OFFICIAL_HOST = /(^|\.)(gov\.in|nic\.in|india\.gov\.in|eci\.gov\.in|rbi\.org\.in)$/i;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const OVERCLAIMS = [
  /universally accepted/i,
  /accepted everywhere/i,
  /accepted in every state/i,
  /guaranteed eligibility/i,
  /legal determination/i,
  /legally binding everywhere/i,
  /official eligibility decision/i,
  /automated risk assessment/i,
];

const SENSITIVE_PROMPTS = [
  /\b(?:enter|type|provide|upload|submit)\s+(?:your\s+)?(?:real\s+)?(?:aadhaar|pan\s+card|bank\s+account|ifsc|upi|password|otp|pin|passport)\b/i,
];

const SENSITIVE_NOTE_PATTERNS = [
  /\b\d{4}\s?\d{4}\s?\d{4}\b/,
  /\b[A-Z]{5}\d{4}[A-Z]\b/i,
  /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i,
  /(?:password|passcode|otp|secretKey)\s*[:=]\s*\S+/i,
];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function plainText(value) {
  const s = text(value);
  return s.length > 0 && !/[<>]/.test(s);
}

function isIsoDay(value) {
  const s = text(value);
  return ISO_DAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function isOfficialHttpsUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && OFFICIAL_HOST.test(parsed.hostname);
  } catch {
    return false;
  }
}

function daysBetween(olderIso, newerIso) {
  const a = Date.parse(`${olderIso}T00:00:00Z`);
  const b = Date.parse(`${newerIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function isReferenceStale(ref, asOfDate = '2026-12-17', staleDays = STALE_REFERENCE_DAYS) {
  if (!ref) return true;
  if (ref.verificationStatus === 'stale') return true;
  if (!isIsoDay(ref.checkedOn) || !isIsoDay(asOfDate)) return true;
  return daysBetween(ref.checkedOn, asOfDate) > staleDays;
}

export function summarizeSourceHealth(scenario, asOfDate = '2026-12-17') {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;

  const items = refs.map((ref) => {
    const stale = isReferenceStale(ref, asOfDate);
    let effectiveStatus = ref.verificationStatus;
    if (effectiveStatus === 'verified' && stale) {
      effectiveStatus = 'stale';
    }
    if (effectiveStatus === 'verified') verifiedCount += 1;
    else if (effectiveStatus === 'stale') staleCount += 1;
    else unverifiedCount += 1;

    return {
      ...ref,
      effectiveStatus,
      isStale: stale,
      isUnverified: effectiveStatus === 'unverified',
    };
  });

  return {
    total: items.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    hasWarnings: staleCount > 0 || unverifiedCount > 0,
    items,
  };
}

export function latestVerified(scenario) {
  const dates = (scenario?.officialReferences || [])
    .filter((r) => r.verificationStatus === 'verified' && isIsoDay(r.checkedOn))
    .map((r) => r.checkedOn)
    .sort();
  return dates[dates.length - 1] || scenario?.effectiveDate || '';
}

/**
 * Deterministic calculation of subgroup representation gaps and coverage rates
 * for a synthetic dataset table.
 */
export function computeSubgroupDisparities(dataset) {
  if (!dataset || !Array.isArray(dataset.rows)) {
    return {
      datasetId: dataset?.id || '',
      coverageRatePct: null,
      rows: [],
      underrepresentedGroups: [],
      overrepresentedGroups: [],
      maxNegativeGapPct: 0,
    };
  }

  const coverageRatePct =
    typeof dataset.sampleSize === 'number' &&
    typeof dataset.populationDenominator === 'number' &&
    dataset.populationDenominator > 0
      ? Number(((dataset.sampleSize / dataset.populationDenominator) * 100).toFixed(1))
      : null;

  const rows = dataset.rows.map((row) => {
    const observed = Number(row.observedSharePct || 0);
    const population = Number(row.populationSharePct || 0);
    const gapPct = Number((observed - population).toFixed(1));
    const representationRatio =
      population > 0 ? Number((observed / population).toFixed(2)) : null;
    const isUnderrepresented = gapPct <= -5;
    const isOverrepresented = gapPct >= 5;

    return {
      ...row,
      gapPct,
      representationRatio,
      isUnderrepresented,
      isOverrepresented,
    };
  });

  const underrepresentedGroups = rows.filter((r) => r.isUnderrepresented);
  const overrepresentedGroups = rows.filter((r) => r.isOverrepresented);
  const maxNegativeGapPct = rows.reduce(
    (min, r) => (r.gapPct < min ? r.gapPct : min),
    0
  );

  return {
    datasetId: dataset.id,
    coverageRatePct,
    rows,
    underrepresentedGroups,
    overrepresentedGroups,
    maxNegativeGapPct,
  };
}

export function loadScenariosFromModules(modules) {
  return Object.values(modules || {})
    .map((m) => m?.default || m)
    .filter((s) => s && typeof s === 'object' && typeof s.slug === 'string')
    .sort((a, b) => (a.levelNumber || 99) - (b.levelNumber || 99) || a.slug.localeCompare(b.slug));
}

export function loadScenarios(modules = null) {
  if (modules) {
    return loadScenariosFromModules(modules);
  }
  return [...DEFAULT_SCENARIOS].sort(
    (a, b) => (a.levelNumber || 99) - (b.levelNumber || 99) || a.slug.localeCompare(b.slug)
  );
}

export function updateAnalystNote(session, noteText) {
  const checked = sanitizeAnalystNote(noteText);
  return {
    nextSession: {
      ...session,
      analystNote: checked.value,
      updatedAt: new Date().toISOString(),
    },
    warning: checked.warning,
    ok: checked.ok,
  };
}

export function findScenario(slug, scenarios = []) {
  return scenarios.find((s) => s.slug === slug) || null;
}

export function getStageById(scenario, stageId) {
  if (!scenario || !Array.isArray(scenario.stages)) return null;
  return scenario.stages.find((st) => st.id === stageId) || null;
}

export function getOrderedMainStages(scenario) {
  if (!scenario || !Array.isArray(scenario.stages)) return [];
  return [...scenario.stages].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function sanitizeAnalystNote(noteText) {
  const raw = typeof noteText === 'string' ? noteText : '';
  if (raw.length > 600) {
    return {
      ok: false,
      value: raw.slice(0, 600),
      warning: 'Limitations note is capped at 600 characters.',
    };
  }
  for (const pattern of SENSITIVE_NOTE_PATTERNS) {
    if (pattern.test(raw)) {
      return {
        ok: false,
        value: '',
        warning:
          'Do not enter Aadhaar, PAN, tokens, OTPs, or passwords. Your note was cleared to protect privacy.',
      };
    }
  }
  const cleaned = raw.replace(/[<>]/g, '');
  return {
    ok: true,
    value: cleaned,
    warning: cleaned !== raw ? 'Angle brackets were removed from your note.' : '',
  };
}

function detectBranchingCycle(stages) {
  const byId = new Map(stages.map((s) => [s.id, s]));
  const visiting = new Set();
  const visited = new Set();

  function dfs(id) {
    if (!id) return false;
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const stage = byId.get(id);
    if (stage) {
      for (const opt of stage.options || []) {
        if (opt.nextStageId && dfs(opt.nextStageId)) return true;
      }
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }

  for (const st of stages) {
    if (dfs(st.id)) return true;
  }
  return false;
}

export function validateScenario(scenario) {
  if (!scenario || typeof scenario !== 'object') {
    return ['scenario is missing'];
  }

  const problems = [];

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(scenario.schemaVersion)) {
    problems.push(`unsupported schemaVersion: ${scenario.schemaVersion}`);
  }
  if (!plainText(scenario.slug)) problems.push('needs slug');
  if (!plainText(scenario.dataVersion)) problems.push('needs dataVersion');
  if (!plainText(scenario.title)) problems.push('needs title');
  if (!plainText(scenario.plainLanguageTitle)) problems.push('needs plainLanguageTitle');
  if (!LEVEL_TIERS.includes(scenario.level)) problems.push(`invalid level: ${scenario.level}`);
  if (!BIAS_TYPES.includes(scenario.primaryBiasType)) {
    problems.push(`invalid primaryBiasType: ${scenario.primaryBiasType}`);
  }
  if (!plainText(scenario.jurisdiction) || !/fictional|synthetic/i.test(scenario.jurisdiction)) {
    problems.push('jurisdiction must clearly state fictional/synthetic scope');
  }
  if (!plainText(scenario.sourceVersion)) problems.push('needs sourceVersion');
  if (!isIsoDay(scenario.effectiveDate)) problems.push('effectiveDate must be YYYY-MM-DD');
  if (!plainText(scenario.fictionalNotice) || !/fictional|synthetic/i.test(scenario.fictionalNotice)) {
    problems.push('needs fictionalNotice identifying synthetic data');
  }
  if (!plainText(scenario.summary)) problems.push('needs summary');
  if (!plainText(scenario.plainLanguageSummary)) problems.push('needs plainLanguageSummary');

  const prob = scenario.problemStatement;
  if (!prob || !plainText(prob.headline) || !plainText(prob.claimedConclusion)) {
    problems.push('needs problemStatement with headline and claimedConclusion');
  }

  const datasets = Array.isArray(scenario.datasets) ? scenario.datasets : [];
  if (datasets.length < 1) {
    problems.push('needs at least 1 synthetic dataset');
  }
  const datasetIds = new Set();
  for (const ds of datasets) {
    if (!plainText(ds.id)) problems.push('dataset needs id');
    else if (datasetIds.has(ds.id)) problems.push(`duplicate dataset id: ${ds.id}`);
    else datasetIds.add(ds.id);

    if (!plainText(ds.title) || !plainText(ds.plainLanguageTitle)) {
      problems.push(`dataset ${ds.id} needs title and plainLanguageTitle`);
    }
    if (!PROVENANCE_STATUSES.includes(ds.provenanceStatus)) {
      problems.push(`dataset ${ds.id} has invalid provenanceStatus`);
    }
    if (!Array.isArray(ds.rows) || ds.rows.length < 2) {
      problems.push(`dataset ${ds.id} needs at least 2 subgroup rows`);
    } else {
      for (const row of ds.rows) {
        if (!plainText(row.groupLabel)) problems.push(`dataset ${ds.id} row needs groupLabel`);
        if (typeof row.observedSharePct !== 'number' || typeof row.populationSharePct !== 'number') {
          problems.push(`dataset ${ds.id} row ${row.id} needs numeric share percentages`);
        }
      }
    }
  }

  const stages = Array.isArray(scenario.stages) ? scenario.stages : [];
  if (stages.length < 3) {
    problems.push('needs at least 3 stages');
  }
  const stageIds = new Set(stages.map((s) => s.id));
  for (const st of stages) {
    if (!plainText(st.id)) problems.push('stage needs id');
    if (!STAGE_TYPES.includes(st.stageType)) problems.push(`stage ${st.id} invalid stageType`);
    if (!plainText(st.prompt) || !plainText(st.plainLanguagePrompt)) {
      problems.push(`stage ${st.id} needs prompt and plainLanguagePrompt`);
    }
    for (const dsId of st.inspectableDatasetIds || []) {
      if (!datasetIds.has(dsId)) {
        problems.push(`stage ${st.id} references unknown dataset ${dsId}`);
      }
    }
    if (!Array.isArray(st.options) || st.options.length < 2) {
      problems.push(`stage ${st.id} needs at least 2 options`);
    } else {
      for (const opt of st.options) {
        if (!plainText(opt.id) || !plainText(opt.label) || !plainText(opt.plainLanguageLabel)) {
          problems.push(`stage ${st.id} option needs id, label, and plainLanguageLabel`);
        }
        if (!plainText(opt.feedback) || !plainText(opt.plainLanguageFeedback)) {
          problems.push(`option ${opt.id} needs feedback and plainLanguageFeedback`);
        }
        if (!plainText(opt.evidenceCitation) || !plainText(opt.ruleSource)) {
          problems.push(`option ${opt.id} needs evidenceCitation and ruleSource`);
        }
        if (opt.nextStageId !== null && opt.nextStageId !== undefined && !stageIds.has(opt.nextStageId)) {
          problems.push(`option ${opt.id} points to unknown nextStageId ${opt.nextStageId}`);
        }
        for (const dsId of opt.supportingDatasetIds || []) {
          if (!datasetIds.has(dsId)) {
            problems.push(`option ${opt.id} references unknown dataset ${dsId}`);
          }
        }
      }
    }
  }

  if (stages.length > 0 && detectBranchingCycle(stages)) {
    problems.push('branching cycle detected in stages');
  }

  const refs = Array.isArray(scenario.officialReferences) ? scenario.officialReferences : [];
  if (refs.length < 1) problems.push('needs at least 1 officialReference');
  for (const ref of refs) {
    if (!plainText(ref.title)) problems.push('reference needs title');
    if (!plainText(ref.sourceVersion)) problems.push(`reference ${ref.id} needs sourceVersion`);
    if (!plainText(ref.jurisdiction)) problems.push(`reference ${ref.id} needs jurisdiction`);
    if (!isIsoDay(ref.effectiveDate)) problems.push(`reference ${ref.id} effectiveDate must be YYYY-MM-DD`);
    if (!isIsoDay(ref.checkedOn)) problems.push(`reference ${ref.id} checkedOn must be YYYY-MM-DD`);
    if (!VERIFICATION_STATUSES.includes(ref.verificationStatus)) {
      problems.push(`reference ${ref.id} invalid verificationStatus`);
    }
    if (ref.verificationStatus === 'verified' && !isOfficialHttpsUrl(ref.url)) {
      problems.push(`verified reference ${ref.id} must use https gov.in or nic.in url`);
    }
  }

  if (!scenario.debrief || !plainText(scenario.debrief.summary) || !plainText(scenario.debrief.plainLanguageSummary)) {
    problems.push('needs debrief summary and plainLanguageSummary');
  }

  const serialized = JSON.stringify(scenario);
  for (const pattern of OVERCLAIMS) {
    if (pattern.test(serialized)) {
      problems.push(`contains prohibited legal/eligibility over-claim matching ${pattern}`);
    }
  }
  for (const pattern of SENSITIVE_PROMPTS) {
    if (pattern.test(serialized)) {
      problems.push(`contains prohibited sensitive input request matching ${pattern}`);
    }
  }

  return problems;
}

export function createSessionState(scenario, { mode = GAME_MODES.PRACTICE } = {}) {
  const ordered = getOrderedMainStages(scenario);
  const firstStageId = ordered[0]?.id || null;
  const maxPossibleScore = computeMaxPossibleScore(scenario);

  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario.slug,
    dataVersion: scenario.dataVersion,
    mode: Object.values(GAME_MODES).includes(mode) ? mode : GAME_MODES.PRACTICE,
    currentStageId: firstStageId,
    visitedStageIds: firstStageId ? [firstStageId] : [],
    decisions: {},
    revealedHints: {},
    alternativeEvaluations: {},
    documentedLimitations: {},
    analystNote: '',
    completed: false,
    score: 0,
    maxPossibleScore,
    updatedAt: new Date().toISOString(),
  };
}

export function computeMaxPossibleScore(scenario) {
  if (!scenario?.stages) return 0;
  return scenario.stages
    .filter((st) => !st.isRemedialBranch)
    .reduce((sum, st) => {
      const bestOption = Math.max(0, ...(st.options || []).map((o) => Number(o.points || 0)));
      const altBonus = Array.isArray(st.alternativeHypotheses) ? st.alternativeHypotheses.length * 5 : 0;
      const limitBonus = Array.isArray(st.limitationChecklist)
        ? st.limitationChecklist.filter((l) => l.isEssential).length * 5
        : 0;
      return sum + bestOption + altBonus + limitBonus;
    }, 0);
}

export function setGameMode(session, mode) {
  const nextMode = Object.values(GAME_MODES).includes(mode) ? mode : GAME_MODES.PRACTICE;
  return {
    ...session,
    mode: nextMode,
    updatedAt: new Date().toISOString(),
  };
}

export function revealHint(scenario, session, stageId, hintId) {
  const stage = getStageById(scenario, stageId);
  if (!stage) return session;
  const hint = (stage.hints || []).find((h) => h.id === hintId);
  if (!hint) return session;

  const existing = session.revealedHints?.[stageId] || [];
  if (existing.includes(hintId)) return session;

  const cost = session.mode === GAME_MODES.INVESTIGATION ? Number(hint.pointCost || 0) : 0;

  return {
    ...session,
    revealedHints: {
      ...session.revealedHints,
      [stageId]: [...existing, hintId],
    },
    score: Math.max(0, (session.score || 0) - cost),
    updatedAt: new Date().toISOString(),
  };
}

export function setAlternativeHypothesisVerdict(session, stageId, hypothesisId, verdict) {
  if (!HYPOTHESIS_VERDICTS.includes(verdict)) return session;
  return {
    ...session,
    alternativeEvaluations: {
      ...session.alternativeEvaluations,
      [stageId]: {
        ...(session.alternativeEvaluations?.[stageId] || {}),
        [hypothesisId]: verdict,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function toggleLimitationItem(session, stageId, limitationId) {
  const current = session.documentedLimitations?.[stageId] || [];
  const exists = current.includes(limitationId);
  const next = exists ? current.filter((id) => id !== limitationId) : [...current, limitationId];
  return {
    ...session,
    documentedLimitations: {
      ...session.documentedLimitations,
      [stageId]: next,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function applyStageDecision(scenario, session, { optionId }) {
  const stage = getStageById(scenario, session.currentStageId);
  if (!stage) {
    throw new Error(`Unknown stage: ${session.currentStageId}`);
  }
  const option = (stage.options || []).find((o) => o.id === optionId);
  if (!option) {
    throw new Error(`Unknown option: ${optionId}`);
  }

  let bonusPoints = 0;
  const alternativeResults = [];
  if (Array.isArray(stage.alternativeHypotheses) && stage.alternativeHypotheses.length > 0) {
    const userMap = session.alternativeEvaluations?.[stage.id] || {};
    for (const hyp of stage.alternativeHypotheses) {
      const userVerdict = userMap[hyp.id] || null;
      const matched = userVerdict === hyp.verdict;
      if (matched) bonusPoints += 5;
      alternativeResults.push({
        id: hyp.id,
        statement: hyp.statement,
        plainLanguageStatement: hyp.plainLanguageStatement,
        expectedVerdict: hyp.verdict,
        userVerdict,
        matched,
        explanation: hyp.explanation,
        plainLanguageExplanation: hyp.plainLanguageExplanation,
        citingDatasetIds: hyp.citingDatasetIds || [],
        ruleCitation: hyp.ruleCitation,
      });
    }
  }

  const limitationResults = [];
  if (Array.isArray(stage.limitationChecklist) && stage.limitationChecklist.length > 0) {
    const selectedIds = new Set(session.documentedLimitations?.[stage.id] || []);
    for (const item of stage.limitationChecklist) {
      const selected = selectedIds.has(item.id);
      if (item.isEssential && selected) bonusPoints += 5;
      limitationResults.push({
        id: item.id,
        label: item.label,
        plainLanguageLabel: item.plainLanguageLabel,
        isEssential: Boolean(item.isEssential),
        selected,
        matched: Boolean(item.isEssential) === selected,
        rationale: item.rationale,
        plainLanguageRationale: item.plainLanguageRationale,
        ruleCitation: item.ruleCitation,
      });
    }
  }

  const existingDecision = session.decisions?.[stage.id];
  const prevPoints = existingDecision ? Number(existingDecision.pointsEarned || 0) : 0;
  const pointsEarned = Number(option.points || 0) + bonusPoints;

  const nextSession = {
    ...session,
    decisions: {
      ...session.decisions,
      [stage.id]: {
        optionId: option.id,
        isPreferred: Boolean(option.isPreferred),
        pointsEarned,
        nextStageId: option.nextStageId ?? null,
        supportingDatasetIds: option.supportingDatasetIds || [],
        evidenceCitation: option.evidenceCitation,
        ruleSource: option.ruleSource,
      },
    },
    score: Math.max(0, (session.score || 0) - prevPoints + pointsEarned),
    updatedAt: new Date().toISOString(),
  };

  return {
    nextSession,
    feedback: {
      stageId: stage.id,
      optionId: option.id,
      isPreferred: Boolean(option.isPreferred),
      feedback: option.feedback,
      plainLanguageFeedback: option.plainLanguageFeedback,
      supportingDatasetIds: option.supportingDatasetIds || [],
      evidenceCitation: option.evidenceCitation,
      ruleSource: option.ruleSource,
      nextStageId: option.nextStageId ?? null,
      pointsEarned,
      alternativeResults,
      limitationResults,
    },
  };
}

export function advanceStage(session, nextStageId) {
  if (!nextStageId) {
    return {
      ...session,
      completed: true,
      updatedAt: new Date().toISOString(),
    };
  }
  const visited = session.visitedStageIds || [];
  return {
    ...session,
    currentStageId: nextStageId,
    visitedStageIds: visited.includes(nextStageId) ? visited : [...visited, nextStageId],
    completed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function computeFinalDebrief(scenario, session) {
  const decisions = Object.values(session.decisions || {});
  const preferredDecisions = decisions.filter((d) => d.isPreferred).length;
  const totalDecisions = decisions.length;
  const hintsUsed = Object.values(session.revealedHints || {}).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  );

  const maxScore = session.maxPossibleScore || computeMaxPossibleScore(scenario);
  const masteryPct = maxScore > 0 ? Math.min(100, Math.round(((session.score || 0) / maxScore) * 100)) : 0;

  let reflectionNote =
    'You practiced tracing who was left out of the dataset, testing competing explanations, and naming evidence limits.';
  if (masteryPct >= 85) {
    reflectionNote =
      'Strong investigative calibration: you spotted the missing denominator, tested alternative hypotheses fairly, and documented key limits.';
  } else if (preferredDecisions === totalDecisions && totalDecisions > 0) {
    reflectionNote =
      'You identified the main bias mechanism accurately. Reviewing every alternative hypothesis and limitation item sharpens policy reporting.';
  }

  const citations = Array.from(
    new Set(
      decisions
        .flatMap((d) => [d.evidenceCitation, d.ruleSource])
        .filter((c) => typeof c === 'string' && c.trim().length > 0)
    )
  );

  return {
    masteryPct,
    score: session.score || 0,
    maxScore,
    preferredDecisions,
    totalDecisions,
    hintsUsed,
    mode: session.mode,
    reflectionNote,
    citations,
    disclaimer: EDUCATIONAL_DISCLAIMER,
  };
}

export function migrateProgressPayload(rawSnapshot, scenario) {
  if (!rawSnapshot || typeof rawSnapshot !== 'object') {
    return { status: 'corrupted', session: null, reason: 'Saved snapshot could not be read.' };
  }

  let candidate = structuredClone(rawSnapshot);
  let wasMigrated = false;

  if (LEGACY_UPCAST_VERSIONS.includes(candidate.schemaVersion)) {
    candidate = {
      ...candidate,
      schemaVersion: SCHEMA_VERSION,
      mode: candidate.mode || GAME_MODES.PRACTICE,
      alternativeEvaluations: candidate.alternativeEvaluations || {},
      documentedLimitations: candidate.documentedLimitations || {},
      analystNote: candidate.analystNote || '',
    };
    wasMigrated = true;
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(candidate.schemaVersion)) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: `Unsupported save schema (${candidate.schemaVersion || 'unknown'}).`,
    };
  }

  if (!scenario || candidate.scenarioSlug !== scenario.slug) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: 'Saved progress does not match this scenario.',
    };
  }

  const validStageIds = new Set((scenario.stages || []).map((s) => s.id));
  if (candidate.currentStageId && !validStageIds.has(candidate.currentStageId)) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: 'Scenario stages changed in a newer data version; starting fresh.',
    };
  }

  for (const [stageId, dec] of Object.entries(candidate.decisions || {})) {
    const stage = getStageById(scenario, stageId);
    if (!stage || !(stage.options || []).some((o) => o.id === dec?.optionId)) {
      return {
        status: 'incompatible_version',
        session: null,
        reason: 'Scenario options changed in a newer data version; starting fresh.',
      };
    }
  }

  if (candidate.dataVersion !== scenario.dataVersion) {
    candidate.dataVersion = scenario.dataVersion;
    wasMigrated = true;
  }

  return {
    status: wasMigrated ? 'migrated' : 'ok',
    session: {
      ...createSessionState(scenario, { mode: candidate.mode }),
      ...candidate,
      maxPossibleScore: computeMaxPossibleScore(scenario),
    },
    reason: wasMigrated ? 'Saved progress was safely migrated to the latest format.' : null,
  };
}

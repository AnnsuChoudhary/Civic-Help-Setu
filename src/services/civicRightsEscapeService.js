import { CIVIC_RIGHTS_ESCAPE_SCENARIOS } from '../data/civicRightsEscapeScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_REFERENCE_DAYS = 180;

export const NOT_LIVE_NOTICE =
  'Practice simulation using 100% synthetic fictional scenarios. Nothing entered here is sent to any government office or external server.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational navigation only: game scores and completion paths are never a legal determination, scheme eligibility decision, or official risk assessment.';

export const DOMAIN_META = {
  service_denial: {
    label: 'Service Denial',
    plainLanguageLabel: 'Stopped Benefit or Service',
  },
  records_access: {
    label: 'Records Access',
    plainLanguageLabel: 'Getting Public Records',
  },
  consumer_disputes: {
    label: 'Consumer Disputes',
    plainLanguageLabel: 'Consumer & Bank Complaints',
  },
  local_infrastructure: {
    label: 'Local Infrastructure',
    plainLanguageLabel: 'Local Roads, Drains & Power Safety',
  },
};

const SENSITIVE_NOTE_PATTERNS = [
  {
    name: 'AADHAAR_NUMBER',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    message: 'Do not enter 12-digit identity/Aadhaar numbers in practice notes.',
  },
  {
    name: 'PAN_NUMBER',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Do not enter PAN-format identity numbers in practice notes.',
  },
  {
    name: 'CARD_OR_ACCOUNT_DIGITS',
    regex: /\b(?:\d[\s-]?){13,19}\b/,
    message: 'Do not enter card or bank account numbers in practice notes.',
  },
  {
    name: 'OTP_PIN_CVV_DIGITS',
    regex: /\b(?:otp|pin|cvv)\b(?:\s+(?:is|number|code))?\s*[:=-]?\s*\d{3,}/i,
    message: 'Do not enter OTPs, PINs, or CVVs in practice notes.',
  },
  {
    name: 'CREDENTIAL_SECRET',
    regex: /\b(?:password|passcode|secret\s*key|auth\s*token)\b(?:\s+is|\s*[:=-])\s*\S{3,}/i,
    message: 'Do not enter passwords or secret tokens in practice notes.',
  },
  {
    name: 'JWT_TOKEN',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i,
    message: 'Do not enter authentication tokens in practice notes.',
  },
  {
    name: 'RAW_BASE64_DOC',
    regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{60,}/i,
    message: 'Do not paste encoded document payloads into practice notes.',
  },
];

/**
 * Sanitizes optional player reflection notes and blocks sensitive PII, OTPs, or credentials.
 * @param {string} rawText
 * @returns {{ safe: boolean, sanitized: string, blockedReason: string | null, patternMatched: string | null }}
 */
export function sanitizeEscapeNote(rawText) {
  if (rawText === null || rawText === undefined) {
    return { safe: true, sanitized: '', blockedReason: null, patternMatched: null };
  }
  const text = String(rawText).slice(0, 400);
  for (const rule of SENSITIVE_NOTE_PATTERNS) {
    if (rule.regex.test(text)) {
      return {
        safe: false,
        sanitized: '',
        blockedReason: rule.message,
        patternMatched: rule.name,
      };
    }
  }
  return {
    safe: true,
    sanitized: text.replace(/[\r\t]+/g, ' ').trim(),
    blockedReason: null,
    patternMatched: null,
  };
}

function parseIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Checks whether a cited legal/scheme reference is marked stale or past the freshness threshold.
 */
export function isReferenceStale(ref, now = new Date(), maxAgeDays = STALE_REFERENCE_DAYS) {
  if (!ref || typeof ref !== 'object') return true;
  if (ref.verificationStatus === 'stale') return true;
  const checkedDate = parseIsoDate(ref.checkedOn);
  if (!checkedDate) return true;
  const diffMs = now.getTime() - checkedDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > maxAgeDays;
}

/**
 * Checks whether a cited reference is unverified or lacks verifiable provenance metadata.
 */
export function isReferenceUnverified(ref) {
  if (!ref || typeof ref !== 'object') return true;
  if (ref.verificationStatus === 'unverified') return true;
  if (ref.verificationStatus !== 'verified' && ref.verificationStatus !== 'stale') return true;
  if (!ref.url || typeof ref.url !== 'string' || !ref.url.startsWith('https://')) return true;
  if (!parseIsoDate(ref.effectiveDate) || !parseIsoDate(ref.checkedOn)) return true;
  if (!ref.jurisdiction || !ref.sourceVersion) return true;
  return false;
}

/**
 * Computes aggregated reference freshness & verification status for a scenario.
 */
export function summarizeSourceHealth(scenario, now = new Date()) {
  const refs = Array.isArray(scenario?.references) ? scenario.references : [];
  const staleRefs = [];
  const unverifiedRefs = [];
  let verifiedFreshCount = 0;

  for (const ref of refs) {
    const unverified = isReferenceUnverified(ref);
    const stale = isReferenceStale(ref, now);
    if (unverified) {
      unverifiedRefs.push(ref);
    } else if (stale) {
      staleRefs.push(ref);
    } else {
      verifiedFreshCount += 1;
    }
  }

  return {
    total: refs.length,
    verifiedFreshCount,
    staleCount: staleRefs.length,
    unverifiedCount: unverifiedRefs.length,
    staleRefs,
    unverifiedRefs,
    hasWarnings: staleRefs.length > 0 || unverifiedRefs.length > 0 || refs.length === 0,
  };
}

/**
 * Validates a scenario definition: metadata, plain-language parity, acyclic reachable stage graph,
 * valid option citations, and non-legal-determination boundary.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const requiredStrings = [
    'id',
    'slug',
    'schemaVersion',
    'domain',
    'title',
    'plainLanguageTitle',
    'subtitle',
    'plainLanguageSubtitle',
    'summary',
    'plainLanguageSummary',
    'jurisdiction',
    'sourceVersion',
    'effectiveDate',
    'fictionalNotice',
    'educationalDisclaimer',
    'startStageId',
  ];

  for (const key of requiredStrings) {
    if (typeof scenario[key] !== 'string' || !scenario[key].trim()) {
      errors.push(`Missing or empty required field "${key}".`);
    }
  }

  if (!parseIsoDate(scenario.effectiveDate)) {
    errors.push(`Invalid effectiveDate "${scenario.effectiveDate}". Expected YYYY-MM-DD.`);
  }

  if (scenario.claimsLegalDetermination === true || scenario.claimsEligibilityDecision === true) {
    errors.push('Scenario must never claim legal determination or eligibility decisions.');
  }

  if (!Array.isArray(scenario.clues) || scenario.clues.length === 0) {
    errors.push('Scenario must include at least one fictional evidence clue.');
  }

  if (!Array.isArray(scenario.references) || scenario.references.length === 0) {
    errors.push('Scenario must include at least one cited reference.');
  }

  const refIds = new Set((scenario.references || []).map((r) => r?.id).filter(Boolean));
  const stages = scenario.stages && typeof scenario.stages === 'object' ? scenario.stages : {};
  const stageIds = Object.keys(stages);

  if (stageIds.length === 0 || !stages[scenario.startStageId]) {
    errors.push('Scenario must define stages and a valid startStageId.');
    return { valid: false, errors };
  }

  let terminalCount = 0;
  for (const stageId of stageIds) {
    const st = stages[stageId];
    if (!st || typeof st !== 'object') {
      errors.push(`Invalid stage "${stageId}".`);
      continue;
    }
    if (!st.title || !st.plainLanguageTitle || !st.prompt || !st.plainLanguagePrompt) {
      errors.push(`Stage "${stageId}" must include standard and plainLanguage title/prompt.`);
    }
    if (st.kind === 'terminal') {
      terminalCount += 1;
      continue;
    }
    if (!Array.isArray(st.options) || st.options.length === 0) {
      errors.push(`Non-terminal stage "${stageId}" must define at least one option.`);
      continue;
    }
    for (const opt of st.options) {
      if (!opt.id || !opt.label || !opt.plainLanguageLabel || !opt.explanation || !opt.plainLanguageExplanation) {
        errors.push(`Option "${opt?.id || 'unknown'}" in "${stageId}" is missing required labels/explanations.`);
      }
      if (!opt.nextStageId || !stages[opt.nextStageId]) {
        errors.push(`Option "${opt?.id || 'unknown'}" in "${stageId}" targets missing stage "${opt?.nextStageId}".`);
      }
      if (!Array.isArray(opt.citationIds) || opt.citationIds.length === 0) {
        errors.push(`Option "${opt?.id || 'unknown'}" in "${stageId}" must cite at least one reference.`);
      } else {
        for (const cid of opt.citationIds) {
          if (!refIds.has(cid)) {
            errors.push(`Option "${opt.id}" in "${stageId}" cites unknown reference "${cid}".`);
          }
        }
      }
    }
  }

  if (terminalCount === 0) {
    errors.push('Scenario must include at least one terminal escape stage.');
  }

  // Verify acyclicity and reachability of a terminal stage from startStageId
  const visiting = new Set();
  const visited = new Set();
  let foundReachableTerminal = false;

  const dfs = (stageId) => {
    if (visiting.has(stageId)) {
      errors.push(`Cycle detected involving stage "${stageId}".`);
      return;
    }
    if (visited.has(stageId)) return;
    visiting.add(stageId);
    const st = stages[stageId];
    if (st?.kind === 'terminal') {
      foundReachableTerminal = true;
    } else if (Array.isArray(st?.options)) {
      for (const opt of st.options) {
        if (opt.nextStageId && stages[opt.nextStageId]) {
          dfs(opt.nextStageId);
        }
      }
    }
    visiting.delete(stageId);
    visited.add(stageId);
  };

  dfs(scenario.startStageId);
  if (!foundReachableTerminal) {
    errors.push('No terminal stage is reachable from startStageId.');
  }

  return { valid: errors.length === 0, errors };
}

export function loadEscapeScenarios(scenarios = CIVIC_RIGHTS_ESCAPE_SCENARIOS) {
  if (!Array.isArray(scenarios)) return [];
  return scenarios.filter((sc) => validateScenario(sc).valid);
}

export function findEscapeScenario(slug, scenarios = CIVIC_RIGHTS_ESCAPE_SCENARIOS) {
  if (!slug || !Array.isArray(scenarios)) return null;
  return scenarios.find((sc) => sc.slug === slug) || null;
}

export function getStageById(scenario, stageId) {
  if (!scenario?.stages || !stageId) return null;
  return scenario.stages[stageId] || null;
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.references) ? scenario.references : [];
  const dates = refs.map((r) => r.checkedOn).filter((d) => Boolean(parseIsoDate(d))).sort();
  return dates.length > 0 ? dates[dates.length - 1] : scenario?.effectiveDate || 'Unknown';
}

/**
 * Creates a fresh deterministic gameplay session state for a scenario.
 */
export function createSessionState(scenario) {
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
    currentStageId: scenario.startStageId,
    visitedStageIds: [scenario.startStageId],
    inspectedClueIds: [],
    hintsUsedByStage: {},
    pendingChoice: null,
    decisionHistory: [],
    reflectionNote: '',
    completed: false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Records that a player inspected an evidence clue (idempotent).
 */
export function inspectClue(state, clueId) {
  if (!state || !clueId) return state;
  if (state.inspectedClueIds.includes(clueId)) return state;
  return {
    ...state,
    inspectedClueIds: [...state.inspectedClueIds, clueId],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Reveals the next tiered hint for the current stage.
 */
export function revealHint(scenario, state) {
  const stage = getStageById(scenario, state?.currentStageId);
  if (!stage || !Array.isArray(stage.hints) || stage.hints.length === 0) return state;
  const used = state.hintsUsedByStage?.[stage.id] || 0;
  if (used >= stage.hints.length) return state;
  return {
    ...state,
    hintsUsedByStage: {
      ...(state.hintsUsedByStage || {}),
      [stage.id]: used + 1,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Locks a player's choice on the current stage and attaches the deterministic outcome & citations.
 */
export function applyBranchChoice(scenario, state, optionId) {
  if (!scenario || !state || state.completed) return state;
  const stage = getStageById(scenario, state.currentStageId);
  if (!stage || stage.kind === 'terminal') return state;
  if (state.pendingChoice && state.pendingChoice.stageId === stage.id) {
    return state;
  }

  const option = (stage.options || []).find((opt) => opt.id === optionId);
  if (!option) return state;

  const entry = {
    stageId: stage.id,
    stageTitle: stage.title,
    stageKind: stage.kind,
    optionId: option.id,
    optionLabel: option.label,
    isOptimal: Boolean(option.isOptimal),
    nextStageId: option.nextStageId,
    citationIds: [...(option.citationIds || [])],
    explanation: option.explanation,
    plainLanguageExplanation: option.plainLanguageExplanation,
  };

  return {
    ...state,
    pendingChoice: entry,
    decisionHistory: [...(state.decisionHistory || []), entry],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Advances from the current stage's resolved choice to the next stage (or terminal completion).
 */
export function advanceStage(scenario, state) {
  if (!scenario || !state?.pendingChoice) return state;
  const nextStage = getStageById(scenario, state.pendingChoice.nextStageId);
  if (!nextStage) return state;

  const visited = state.visitedStageIds.includes(nextStage.id)
    ? state.visitedStageIds
    : [...state.visitedStageIds, nextStage.id];

  return {
    ...state,
    currentStageId: nextStage.id,
    visitedStageIds: visited,
    pendingChoice: null,
    completed: nextStage.kind === 'terminal',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function restartScenario(scenario) {
  return createSessionState(scenario);
}

export function updateReflectionNote(state, rawNote) {
  const check = sanitizeEscapeNote(rawNote);
  if (!check.safe) {
    return { state, accepted: false, blockedReason: check.blockedReason };
  }
  return {
    state: {
      ...state,
      reflectionNote: check.sanitized,
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    accepted: true,
    blockedReason: null,
  };
}

/**
 * Computes deterministic, non-competitive practice mastery & reflection summary.
 * Never represents a legal determination, eligibility ruling, or risk score.
 */
export function computeMasterySummary(scenario, state) {
  const stages = Object.values(scenario?.stages || {});
  const decisionStages = stages.filter((st) => st.kind === 'decision');
  const history = Array.isArray(state?.decisionHistory) ? state.decisionHistory : [];

  const mainChoices = history.filter((h) => h.stageKind === 'decision');
  const firstTryOptimalCount = mainChoices.filter((h) => h.isOptimal).length;
  const detoursVisited = history.filter((h) => h.stageKind === 'detour').length;
  const mainDoorsTotal = decisionStages.length || 1;
  const accuracyPercent = Math.round((firstTryOptimalCount / mainDoorsTotal) * 100);

  const hintsRevealedCount = Object.values(state?.hintsUsedByStage || {}).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );

  const citationsSet = new Set();
  for (const item of history) {
    for (const cid of item.citationIds || []) {
      citationsSet.add(cid);
    }
  }

  let reflectionTier = 'guided-learner';
  let reflectionLabel = 'Guided Navigator — Practiced course-correction with statutory citations';
  let plainLanguageReflectionLabel =
    'Steady Practice — You used feedback and citations to reach the right offices';

  if (firstTryOptimalCount === mainDoorsTotal && detoursVisited === 0) {
    reflectionTier = 'thorough-navigator';
    reflectionLabel = 'Direct Statutory Navigator — Matched every authority & remedy on first pass';
    plainLanguageReflectionLabel =
      'Clear Route — You picked the right office and rule at every door';
  } else if (firstTryOptimalCount >= Math.ceil(mainDoorsTotal / 2)) {
    reflectionTier = 'steady-explorer';
    reflectionLabel = 'Reflective Explorer — Navigated edge-case traps and verified remedies';
    plainLanguageReflectionLabel =
      'Careful Explorer — You worked through tricky detours and found the right paths';
  }

  return {
    isLegalDetermination: false,
    isEligibilityDecision: false,
    isRiskAssessment: false,
    completed: Boolean(state?.completed),
    mainDoorsTotal,
    firstTryOptimalCount,
    detoursVisited,
    totalChoices: history.length,
    cluesInspectedCount: (state?.inspectedClueIds || []).length,
    cluesTotal: (scenario?.clues || []).length,
    hintsRevealedCount,
    citationsReviewedCount: citationsSet.size,
    accuracyPercent,
    reflectionTier,
    reflectionLabel,
    plainLanguageReflectionLabel,
  };
}

/**
 * Builds a plain-text, PII-free practice summary for personal review.
 */
export function buildPracticeSummaryText(scenario, state) {
  const summary = computeMasterySummary(scenario, state);
  const lines = [
    `Civic Help Setu — Civic Rights Escape Room Practice Summary`,
    `Scenario: ${scenario.title} (${scenario.fictionalProfile?.caseCode || scenario.slug})`,
    `Status: ${summary.completed ? 'Completed' : 'In Progress'} (Untimed, Non-Competitive Practice)`,
    `Direct Door Accuracy: ${summary.firstTryOptimalCount}/${summary.mainDoorsTotal} (${summary.accuracyPercent}%)`,
    `Detour Recovery Branches Explored: ${summary.detoursVisited}`,
    `Evidence Clues Inspected: ${summary.cluesInspectedCount}/${summary.cluesTotal}`,
    `Jurisdiction: ${scenario.jurisdiction}`,
    `Source Version: ${scenario.sourceVersion} | Effective Date: ${scenario.effectiveDate}`,
    ``,
    `Decision Trail:`,
    ...(state?.decisionHistory || []).map(
      (item, idx) =>
        `${idx + 1}. [${item.stageTitle}] -> ${item.optionLabel} (${item.isOptimal ? 'Optimal path' : 'Detour explored'})`
    ),
    ``,
    `Notice: ${NOT_LIVE_NOTICE}`,
    `Disclaimer: ${EDUCATIONAL_DISCLAIMER}`,
  ];
  return lines.join('\n');
}

/**
 * Migrates and validates persisted progress payloads against the active scenario graph.
 */
export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object' || !scenario) return null;
  if (raw.scenarioId !== scenario.id) return null;

  const base = createSessionState(scenario);
  const validStageId = getStageById(scenario, raw.currentStageId) ? raw.currentStageId : base.currentStageId;
  const visitedStageIds = Array.isArray(raw.visitedStageIds)
    ? raw.visitedStageIds.filter((id) => Boolean(getStageById(scenario, id)))
    : base.visitedStageIds;
  const inspectedClueIds = Array.isArray(raw.inspectedClueIds)
    ? raw.inspectedClueIds.filter((cid) => scenario.clues.some((c) => c.id === cid))
    : [];
  const noteCheck = sanitizeEscapeNote(raw.reflectionNote || '');

  return {
    ...base,
    currentStageId: validStageId,
    visitedStageIds: visitedStageIds.length > 0 ? visitedStageIds : base.visitedStageIds,
    inspectedClueIds,
    hintsUsedByStage:
      raw.hintsUsedByStage && typeof raw.hintsUsedByStage === 'object' ? raw.hintsUsedByStage : {},
    pendingChoice:
      raw.pendingChoice &&
      typeof raw.pendingChoice === 'object' &&
      getStageById(scenario, raw.pendingChoice.stageId)
        ? raw.pendingChoice
        : null,
    decisionHistory: Array.isArray(raw.decisionHistory) ? raw.decisionHistory : [],
    reflectionNote: noteCheck.safe ? noteCheck.sanitized : '',
    completed: Boolean(raw.completed && getStageById(scenario, validStageId)?.kind === 'terminal'),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };
}

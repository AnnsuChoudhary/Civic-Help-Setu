/**
 * Reusable schemas and validators for the Community Mediation Practice Arena (#3560).
 *
 * Design rules:
 * - Scenarios, levels, hints, and scoring rubrics are data-driven rather than hard-coded in UI.
 * - All people, wards, housing societies, and case codes (SYN-MED-*) are 100% synthetic.
 * - Practice scores never determine eligibility, credibility, legal outcomes, or risk.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DATA_VERSION = '2026.12.1';
export const STALE_REFERENCE_DAYS = 180;

export const MEDIATION_LEVELS = {
  level1: {
    id: 'level1',
    levelNumber: 1,
    label: 'Level 1 · Foundation',
    plainLanguageLabel: 'Level 1 · Starter Practice',
    focus: 'Ground rules, equal turn-taking, and accessible scheduling',
  },
  level2: {
    id: 'level2',
    levelNumber: 2,
    label: 'Level 2 · Intermediate',
    plainLanguageLabel: 'Level 2 · Step-Up Practice',
    focus: 'Power-imbalance safeguards, caucus check-ins, and shared public access',
  },
  level3: {
    id: 'level3',
    levelNumber: 3,
    label: 'Level 3 · Complex Multi-Party',
    plainLanguageLabel: 'Level 3 · Advanced Practice',
    focus: 'Multi-party mediation, coercion prevention, and statutory referral boundaries',
  },
};

export const SCORING_DIMENSIONS = {
  groundRulesAndTurnTaking: {
    id: 'groundRulesAndTurnTaking',
    label: 'Ground Rules & Turn-Taking',
    plainLanguageLabel: 'Fair Rules & Taking Turns',
    maxPoints: 25,
    description: 'Establishes mutual norms, prevents interruptions, and protects equal speaking time.',
  },
  accessibilityInclusion: {
    id: 'accessibilityInclusion',
    label: 'Accessibility & Language Inclusion',
    plainLanguageLabel: 'Easy Access for Everyone',
    maxPoints: 25,
    description: 'Ensures physical, sensory, caregiver, and plain-language accommodations are active.',
  },
  powerImbalanceSafeguards: {
    id: 'powerImbalanceSafeguards',
    label: 'Power-Imbalance Safeguards',
    plainLanguageLabel: 'Protecting Less Powerful Voices',
    maxPoints: 25,
    description: 'Counters pressure, uses private check-ins when needed, and protects voluntary opt-out.',
  },
  nonBindingClarity: {
    id: 'nonBindingClarity',
    label: 'Non-Binding Agreement & Referral Clarity',
    plainLanguageLabel: 'Clear Next Steps & Official Help Links',
    maxPoints: 25,
    description: 'Documents specific voluntary actions, review dates, and official escalation options.',
  },
};

export const DEFAULT_SCORING_RUBRIC = {
  version: '1.0.0',
  maxPoints: 100,
  dimensions: SCORING_DIMENSIONS,
  nonCompetitiveBands: [
    {
      id: 'process-steward',
      minPercent: 85,
      label: 'Balanced Process Steward',
      plainLanguageLabel: 'Steady & Fair Helper',
      guidance:
        'You consistently protected turn-taking, accessibility, and power-imbalance safeguards while keeping the draft non-binding.',
    },
    {
      id: 'reflective-facilitator',
      minPercent: 55,
      label: 'Reflective Facilitator',
      plainLanguageLabel: 'Careful Practice Explorer',
      guidance:
        'You navigated detours, corrected process gaps using the dossier evidence, and guided parties toward a clear voluntary summary.',
    },
    {
      id: 'guided-learner',
      minPercent: 0,
      label: 'Guided Practice Navigator',
      plainLanguageLabel: 'Learning Step by Step',
      guidance:
        'You explored how rushing, skipping safeguards, or vague terms derail community mediation—review the decision evidence and try another path anytime.',
    },
  ],
};

export const HINT_SCHEMA_TIERS = ['nudge', 'process_evidence', 'safeguard_checklist'];

export function parseIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function validateScoringRubric(rubric) {
  const errors = [];
  if (!rubric || typeof rubric !== 'object') {
    return { valid: false, errors: ['Scoring rubric must be an object.'] };
  }
  if (typeof rubric.version !== 'string' || !rubric.version.trim()) {
    errors.push('Scoring rubric must include a version.');
  }
  if (typeof rubric.maxPoints !== 'number' || rubric.maxPoints <= 0) {
    errors.push('Scoring rubric maxPoints must be a positive number.');
  }
  const dims = rubric.dimensions && typeof rubric.dimensions === 'object' ? rubric.dimensions : {};
  const dimKeys = Object.keys(SCORING_DIMENSIONS);
  for (const key of dimKeys) {
    if (!dims[key] || typeof dims[key].maxPoints !== 'number' || dims[key].maxPoints <= 0) {
      errors.push(`Scoring rubric is missing valid dimension "${key}".`);
    }
  }
  if (!Array.isArray(rubric.nonCompetitiveBands) || rubric.nonCompetitiveBands.length === 0) {
    errors.push('Scoring rubric must define nonCompetitiveBands.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (typeof hint.id !== 'string' || !hint.id.trim()) {
    errors.push('Hint must include an id.');
  }
  if (!HINT_SCHEMA_TIERS.includes(hint.tier)) {
    errors.push(`Hint "${hint.id || 'unknown'}" has invalid tier "${hint.tier}".`);
  }
  if (typeof hint.text !== 'string' || !hint.text.trim()) {
    errors.push(`Hint "${hint.id || 'unknown'}" must include text.`);
  }
  if (typeof hint.plainLanguageText !== 'string' || !hint.plainLanguageText.trim()) {
    errors.push(`Hint "${hint.id || 'unknown'}" must include plainLanguageText.`);
  }
  if (typeof hint.evidenceCue !== 'string' || !hint.evidenceCue.trim()) {
    errors.push(`Hint "${hint.id || 'unknown'}" must include evidenceCue.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateLevelMetadata(scenario) {
  const errors = [];
  if (!MEDIATION_LEVELS[scenario?.level]) {
    errors.push(`Unknown level "${scenario?.level}". Expected level1, level2, or level3.`);
  } else if (scenario.levelNumber !== MEDIATION_LEVELS[scenario.level].levelNumber) {
    errors.push(`levelNumber (${scenario?.levelNumber}) does not match level "${scenario?.level}".`);
  }
  if (typeof scenario?.difficultyLabel !== 'string' || !scenario.difficultyLabel.trim()) {
    errors.push('Missing difficultyLabel.');
  }
  if (
    typeof scenario?.plainLanguageDifficultyLabel !== 'string' ||
    !scenario.plainLanguageDifficultyLabel.trim()
  ) {
    errors.push('Missing plainLanguageDifficultyLabel.');
  }
  if (scenario?.untimed !== true) {
    errors.push('Scenarios must enforce untimed: true practice mode.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a full mediation scenario against the reusable Scenario, Level, Hint, and Scoring schemas.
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
    'dataVersion',
    'domain',
    'domainLabel',
    'plainLanguageDomainLabel',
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

  // Boundary: never infer eligibility, credibility, legal outcomes, or risk
  if (
    scenario.claimsLegalDetermination === true ||
    scenario.claimsEligibilityDecision === true ||
    scenario.isCredibilityScore === true ||
    scenario.isRiskAssessment === true
  ) {
    errors.push(
      'Scenario must never claim legal determination, eligibility decision, credibility score, or risk assessment.'
    );
  }

  if (
    !scenario.fictionalProfile?.caseCode ||
    !String(scenario.fictionalProfile.caseCode).startsWith('SYN-MED-')
  ) {
    errors.push('fictionalProfile.caseCode must use synthetic SYN-MED-* prefix.');
  }

  const levelValidation = validateLevelMetadata(scenario);
  errors.push(...levelValidation.errors);

  const rubricValidation = validateScoringRubric(scenario.scoringRubric);
  errors.push(...rubricValidation.errors);

  if (!Array.isArray(scenario.parties) || scenario.parties.length < 2) {
    errors.push('Scenario must define at least two fictional mediation parties.');
  }
  const partyIds = new Set((scenario.parties || []).map((p) => p?.id).filter(Boolean));

  if (!Array.isArray(scenario.groundRules) || scenario.groundRules.length < 3) {
    errors.push('Scenario must define at least three mediation ground rules.');
  }

  if (
    !Array.isArray(scenario.accessibilityAccommodations) ||
    scenario.accessibilityAccommodations.length < 2
  ) {
    errors.push('Scenario must define at least two accessibility accommodations.');
  }

  if (
    !Array.isArray(scenario.powerImbalanceSafeguards) ||
    scenario.powerImbalanceSafeguards.length < 1
  ) {
    errors.push('Scenario must define at least one power-imbalance safeguard.');
  }

  if (!Array.isArray(scenario.references) || scenario.references.length === 0) {
    errors.push('Scenario must include at least one source provenance reference.');
  }
  const refIds = new Set((scenario.references || []).map((r) => r?.id).filter(Boolean));

  if (
    !scenario.agreementTemplate ||
    !scenario.agreementTemplate.nonBindingNotice ||
    !Array.isArray(scenario.agreementTemplate.candidateClauses) ||
    scenario.agreementTemplate.candidateClauses.length < 2
  ) {
    errors.push('Scenario must define an agreementTemplate with nonBindingNotice and candidateClauses.');
  }

  const stages = scenario.stages && typeof scenario.stages === 'object' ? scenario.stages : {};
  const stageIds = Object.keys(stages);

  if (stageIds.length === 0 || !stages[scenario.startStageId]) {
    errors.push('Scenario must define stages and a valid startStageId.');
    return { valid: false, errors };
  }

  let terminalCount = 0;
  const dimKeys = new Set(Object.keys(SCORING_DIMENSIONS));

  for (const stageId of stageIds) {
    const st = stages[stageId];
    if (!st || typeof st !== 'object') {
      errors.push(`Invalid stage "${stageId}".`);
      continue;
    }
    if (!st.title || !st.plainLanguageTitle || !st.prompt || !st.plainLanguagePrompt) {
      errors.push(`Stage "${stageId}" must include standard and plainLanguage title/prompt.`);
    }
    if (st.activeSpeakerId && !partyIds.has(st.activeSpeakerId)) {
      errors.push(`Stage "${stageId}" references unknown activeSpeakerId "${st.activeSpeakerId}".`);
    }
    if (Array.isArray(st.hints)) {
      for (const hint of st.hints) {
        errors.push(...validateHint(hint).errors);
      }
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
      if (
        !opt.id ||
        !opt.label ||
        !opt.plainLanguageLabel ||
        !opt.reasoning ||
        !opt.plainLanguageReasoning
      ) {
        errors.push(
          `Option "${opt?.id || 'unknown'}" in "${stageId}" is missing required labels or reasoning.`
        );
      }
      if (!Array.isArray(opt.evidencePoints) || opt.evidencePoints.length === 0) {
        errors.push(`Option "${opt?.id || 'unknown'}" in "${stageId}" must list evidencePoints.`);
      }
      if (!Array.isArray(opt.plainLanguageEvidencePoints) || opt.plainLanguageEvidencePoints.length === 0) {
        errors.push(
          `Option "${opt?.id || 'unknown'}" in "${stageId}" must list plainLanguageEvidencePoints.`
        );
      }
      if (!opt.rubricImpact || typeof opt.rubricImpact !== 'object') {
        errors.push(`Option "${opt?.id || 'unknown'}" in "${stageId}" must define rubricImpact.`);
      } else {
        for (const key of Object.keys(opt.rubricImpact)) {
          if (!dimKeys.has(key) || typeof opt.rubricImpact[key] !== 'number') {
            errors.push(
              `Option "${opt.id}" in "${stageId}" has invalid rubricImpact key or value "${key}".`
            );
          }
        }
      }
      if (!opt.nextStageId || !stages[opt.nextStageId]) {
        errors.push(
          `Option "${opt?.id || 'unknown'}" in "${stageId}" targets missing stage "${opt?.nextStageId}".`
        );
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
    errors.push('Scenario must include at least one terminal agreement stage.');
  }

  // Verify acyclicity and reachability of at least one terminal stage from startStageId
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

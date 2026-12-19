/**
 * Deterministic Game Engine for the Civic Emergency Communication Relay Game (#3566).
 *
 * Pure, side-effect-free simulation service:
 * - Validates synthetic scenarios, rule provenance, and channel coverage.
 * - Flags unverified content and stale sources (>180 days since lastVerifiedOn).
 * - Blocks accidental entry of real identity numbers, credentials, OTPs, or financial details.
 * - Deterministically evaluates triage, 4-channel inclusive relay plans, branching
 *   field consequences, and non-competitive debriefs with explicit rule citations.
 * - Never issues real alerts and never treats practice scores as legal determinations,
 *   eligibility decisions, or official risk assessments.
 */

export const SIMULATION_ONLY_BANNER =
  'SIMULATION ONLY — NO REAL ALERTS ISSUED. Every community, channel preview, and bulletin here is fictional for civic practice.';

export const GAME_DISCLAIMER =
  'Untimed educational practice only. Simulation scores and feedback are never a legal determination, scheme eligibility decision, or official emergency risk assessment.';

export const STALE_SOURCE_DAYS = 180;

export const REQUIRED_RELAY_CHANNELS = Object.freeze([
  'sms',
  'audio',
  'signage',
  'community_network',
]);

export const STAGE_ORDER = Object.freeze([
  'triage',
  'channels',
  'branching',
  'debrief',
]);

export const STAGE_LABELS = Object.freeze({
  triage: {
    standard: '1. Message & Rumor Triage',
    plain: '1. Check True vs Fake Alerts',
  },
  channels: {
    standard: '2. Multi-Channel & Accessibility Plan',
    plain: '2. Pick Channels & Languages',
  },
  branching: {
    standard: '3. Field Consequence & Safety Check',
    plain: '3. Handle a Real-Life Twist',
  },
  debrief: {
    standard: '4. Outcome Explanation & Sources',
    plain: '4. See Results & Rules',
  },
});

export const TRIAGE_CLASSIFICATIONS = Object.freeze([
  {
    id: 'verified_official',
    label: 'Verified Official Guidance',
    plainLabel: 'True & Checked Official Alert',
  },
  {
    id: 'unverified_rumor',
    label: 'Unverified Rumor / Scam Risk',
    plainLabel: 'Fake Rumor or Scam (Do Not Share)',
  },
  {
    id: 'stale_bulletin',
    label: 'Stale / Superseded Bulletin',
    plainLabel: 'Old Outdated Paper (Do Not Use)',
  },
]);

const SENSITIVE_INPUT_RULES = [
  {
    code: 'AADHAAR_LIKE',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    message: 'Do not enter 12-digit identity/Aadhaar-like numbers in practice notes.',
  },
  {
    code: 'PAN_LIKE',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Do not enter PAN-like tax identifiers in practice notes.',
  },
  {
    code: 'OTP_OR_PIN',
    regex: /\b(?:otp|one[- ]?time[- ]?password|mpin|pin\s*code)\b\s*[:=]?\s*\d{4,8}|\b\d{6}\b/i,
    message: 'Do not enter OTPs, verification codes, or 6-digit PINs.',
  },
  {
    code: 'PASSWORD_OR_SECRET',
    regex: /\b(?:password|passcode|secret|auth[_ ]?token)\b\s*[:=]\s*\S+/i,
    message: 'Do not enter passwords or secret credentials.',
  },
  {
    code: 'FINANCIAL_OR_UPI',
    regex: /\b[a-z0-9._-]{2,}@[a-z]{2,}\b|\b(?:\d[ -]?){13,19}\b/i,
    message: 'Do not enter bank card numbers or UPI IDs.',
  },
  {
    code: 'JWT_TOKEN',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/,
    message: 'Do not paste authentication tokens.',
  },
];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const OVERCLAIM_PATTERNS = [
  /live emergency broadcast/i,
  /real sms sent/i,
  /legally binding/i,
  /official risk clearance/i,
  /enter your aadhaar/i,
  /submit your otp/i,
];

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function parseIsoUtc(isoDate) {
  if (!isoDate || typeof isoDate !== 'string' || !ISO_DATE_REGEX.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function selectPlainOrStandard(standardText, plainText, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plainText === 'string' && plainText.trim()) {
    return plainText;
  }
  return standardText || plainText || '';
}

export function createRelayTranslator(t) {
  return (key, fallback = '') => {
    if (typeof t === 'function') {
      return t(key, fallback);
    }
    return fallback || key;
  };
}

export function detectSensitiveInput(text) {
  if (!text || typeof text !== 'string') {
    return { hasSensitive: false, matches: [] };
  }
  const matches = [];
  SENSITIVE_INPUT_RULES.forEach((rule) => {
    if (rule.regex.test(text)) {
      matches.push({ code: rule.code, message: rule.message });
    }
  });
  return {
    hasSensitive: matches.length > 0,
    matches,
  };
}

/**
 * Evaluates whether a rule source is verified and fresh relative to referenceDate.
 */
export function evaluateSourceFreshness(source, referenceDate = '2026-12-17') {
  if (!source || typeof source !== 'object') {
    return {
      isVerified: false,
      isUnverified: true,
      isStale: true,
      ageDays: null,
      warning: 'Missing source metadata.',
    };
  }

  const isVerified = source.verified === true;
  const ref = parseIsoUtc(referenceDate) || parseIsoUtc('2026-12-17');
  const verifiedAt = parseIsoUtc(source.lastVerifiedOn);
  const ageDays =
    ref && verifiedAt
      ? Math.max(0, Math.floor((ref.getTime() - verifiedAt.getTime()) / 86400000))
      : null;

  const isStale = ageDays === null ? true : ageDays > STALE_SOURCE_DAYS;
  const warnings = [];
  if (!isVerified) {
    warnings.push(source.staleNote || 'Unverified content — do not treat as official guidance.');
  }
  if (isStale) {
    warnings.push(
      source.staleNote ||
        `Stale source: last verified ${ageDays ?? 'unknown'} days ago (>${STALE_SOURCE_DAYS} days).`
    );
  }

  return {
    isVerified,
    isUnverified: !isVerified,
    isStale,
    ageDays,
    warning: warnings.join(' '),
  };
}

/**
 * Validates scenario structure, synthetic guarantees, provenance, and channel parity.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (scenario.synthetic !== true) {
    errors.push('Scenario must set synthetic: true.');
  }
  ['id', 'slug', 'title', 'fictionalCommunity', 'jurisdiction', 'sourceVersion'].forEach((field) => {
    if (!scenario[field] || typeof scenario[field] !== 'string') {
      errors.push(`Missing required string field: ${field}`);
    }
  });

  if (!Number.isInteger(scenario.level) || scenario.level < 1) {
    errors.push('Scenario level must be a positive integer.');
  }
  if (!parseIsoUtc(scenario.effectiveDate)) {
    errors.push('Scenario effectiveDate must be valid YYYY-MM-DD.');
  }
  if (!parseIsoUtc(scenario.lastVerifiedOn)) {
    errors.push('Scenario lastVerifiedOn must be valid YYYY-MM-DD.');
  }

  // Rule sources validation
  const ruleIds = new Set();
  if (!Array.isArray(scenario.ruleSources) || scenario.ruleSources.length === 0) {
    errors.push('Scenario must include at least one ruleSource.');
  } else {
    scenario.ruleSources.forEach((src, idx) => {
      if (!src?.id || !src?.title || !src?.jurisdiction || !src?.sourceVersion) {
        errors.push(`ruleSources[${idx}] missing id, title, jurisdiction, or sourceVersion.`);
      }
      if (!parseIsoUtc(src?.effectiveDate) || !parseIsoUtc(src?.lastVerifiedOn)) {
        errors.push(`ruleSources[${idx}] must have valid YYYY-MM-DD effectiveDate and lastVerifiedOn.`);
      }
      if (typeof src?.verified !== 'boolean') {
        errors.push(`ruleSources[${idx}] must declare boolean verified.`);
      }
      if (src?.id) ruleIds.add(src.id);
    });
  }

  // Triage items validation
  const validClassifications = new Set(TRIAGE_CLASSIFICATIONS.map((c) => c.id));
  if (!Array.isArray(scenario.triageItems) || scenario.triageItems.length < 3) {
    errors.push('Scenario must include at least 3 triageItems.');
  } else {
    scenario.triageItems.forEach((item, idx) => {
      if (!item?.id || !item?.messageText) {
        errors.push(`triageItems[${idx}] missing id or messageText.`);
      }
      if (!validClassifications.has(item?.expectedClassification)) {
        errors.push(`triageItems[${idx}] has invalid expectedClassification.`);
      }
      if (!ruleIds.has(item?.ruleSourceId)) {
        errors.push(`triageItems[${idx}] references unknown ruleSourceId: ${item?.ruleSourceId}`);
      }
    });
  }

  // Channel plan coverage
  const channels = scenario.channelPlanConfig?.channels;
  if (!channels || typeof channels !== 'object') {
    errors.push('Scenario missing channelPlanConfig.channels.');
  } else {
    REQUIRED_RELAY_CHANNELS.forEach((ch) => {
      const cfg = channels[ch];
      if (!cfg) {
        errors.push(`Missing required relay channel config: ${ch}`);
      } else {
        if (!Array.isArray(cfg.recommendedLanguages) || cfg.recommendedLanguages.length < 2) {
          errors.push(`Channel ${ch} must define at least 2 language options.`);
        }
        if (!Array.isArray(cfg.accessibilityOptions) || cfg.accessibilityOptions.length < 2) {
          errors.push(`Channel ${ch} must define at least 2 accessibility options.`);
        }
        if (!ruleIds.has(cfg.ruleSourceId)) {
          errors.push(`Channel ${ch} references unknown ruleSourceId: ${cfg.ruleSourceId}`);
        }
      }
    });
  }

  if (!Array.isArray(scenario.channelPlanConfig?.timingWindows) || scenario.channelPlanConfig.timingWindows.length < 2) {
    errors.push('Scenario must define at least 2 timingWindows.');
  }

  // Branch rules with default fallback
  if (!Array.isArray(scenario.branchRules) || scenario.branchRules.length < 2) {
    errors.push('Scenario must include at least 2 branchRules.');
  } else {
    const hasDefault = scenario.branchRules.some((r) => r?.condition?.type === 'default');
    if (!hasDefault) {
      errors.push('branchRules must include a condition.type === "default" fallback.');
    }
    scenario.branchRules.forEach((rule, idx) => {
      if (!Array.isArray(rule?.options) || rule.options.length < 2) {
        errors.push(`branchRules[${idx}] must provide at least 2 options.`);
      }
    });
  }

  // Hints for every playable stage
  STAGE_ORDER.forEach((stage) => {
    if (!Array.isArray(scenario.hints?.[stage]) || scenario.hints[stage].length === 0) {
      errors.push(`Scenario missing hints for stage: ${stage}`);
    }
  });

  // Guard against overclaiming live integration or requesting personal data
  const textToCheck = [scenario.title, scenario.summary, scenario.simulationNotice].join(' ');
  OVERCLAIM_PATTERNS.forEach((pattern) => {
    if (pattern.test(textToCheck)) {
      errors.push(`Scenario text matched prohibited overclaim/PII pattern: ${pattern}`);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function validateAllScenarios(scenarios) {
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { valid: false, errors: ['Scenario collection must be a non-empty array.'] };
  }
  const seenIds = new Set();
  const seenSlugs = new Set();
  const allErrors = [];

  scenarios.forEach((scenario, idx) => {
    const res = validateScenario(scenario);
    if (!res.valid) {
      res.errors.forEach((err) => allErrors.push(`[${scenario?.id || idx}] ${err}`));
    }
    if (scenario?.id) {
      if (seenIds.has(scenario.id)) allErrors.push(`Duplicate scenario id: ${scenario.id}`);
      seenIds.add(scenario.id);
    }
    if (scenario?.slug) {
      if (seenSlugs.has(scenario.slug)) allErrors.push(`Duplicate scenario slug: ${scenario.slug}`);
      seenSlugs.add(scenario.slug);
    }
  });

  return { valid: allErrors.length === 0, errors: allErrors };
}

function mapRuleSourcesById(scenario) {
  return Object.fromEntries((scenario?.ruleSources || []).map((s) => [s.id, s]));
}

/**
 * Stage 1: Evaluates triage classifications against rule sources & freshness.
 */
export function evaluateTriageStage(
  scenario,
  triageAnswers = {},
  referenceDate = '2026-12-17'
) {
  const items = scenario?.triageItems || [];
  const rulesById = mapRuleSourcesById(scenario);
  let correctCount = 0;
  let answeredCount = 0;

  const itemResults = items.map((item) => {
    const chosen = triageAnswers[item.id] || '';
    const isAnswered = Boolean(chosen);
    if (isAnswered) answeredCount += 1;
    const isCorrect = chosen === item.expectedClassification;
    if (isCorrect) correctCount += 1;
    const ruleSource = rulesById[item.ruleSourceId] || null;
    const freshness = evaluateSourceFreshness(ruleSource, referenceDate);

    return {
      itemId: item.id,
      chosen,
      expected: item.expectedClassification,
      isAnswered,
      isCorrect,
      explanation: item.explanation,
      plainExplanation: item.plainExplanation,
      ruleSource,
      freshness,
    };
  });

  const totalCount = items.length;
  const mistakeCount = totalCount - correctCount;
  const triageAccuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return {
    totalCount,
    answeredCount,
    correctCount,
    mistakeCount,
    allAnswered: answeredCount === totalCount && totalCount > 0,
    triageAccuracy,
    itemResults,
  };
}

/**
 * Stage 2: Evaluates multi-channel selection, multilingual parity, accessibility, and timing.
 */
export function evaluateChannelPlan(scenario, channelPlan = {}) {
  const cfg = scenario?.channelPlanConfig || {};
  const channelsCfg = cfg.channels || {};
  const rulesById = mapRuleSourcesById(scenario);
  const selectedChannels = Array.isArray(channelPlan.selectedChannels)
    ? channelPlan.selectedChannels.filter((c) => REQUIRED_RELAY_CHANNELS.includes(c))
    : [];
  const languageChoices = channelPlan.languageChoices || {};
  const accessibilityChoices = channelPlan.accessibilityChoices || {};
  const timingId = channelPlan.timingId || '';

  let reach = 20;
  let clarity = 20;
  let timing = 45;
  let misinformationResilience = 35;

  const reachedAudienceIds = new Set();
  const channelExplanations = [];
  let accessibilityGaps = 0;

  REQUIRED_RELAY_CHANNELS.forEach((channelId) => {
    const chCfg = channelsCfg[channelId];
    const isSelected = selectedChannels.includes(channelId);
    const ruleSource = chCfg ? rulesById[chCfg.ruleSourceId] || null : null;

    if (!isSelected || !chCfg) {
      accessibilityGaps += 1;
      reach -= 5;
      channelExplanations.push({
        channelId,
        selected: false,
        ruleSource,
        explanation: `${chCfg?.label || channelId} was not activated, leaving residents who depend on this relay unreached.`,
        plainExplanation: `${chCfg?.plainLabel || channelId} was skipped, so some neighbours missed the alert.`,
      });
      return;
    }

    reach += 12;
    clarity += 6;

    const langObj =
      chCfg.recommendedLanguages.find((l) => l.id === languageChoices[channelId]) ||
      chCfg.recommendedLanguages[0];
    const accObj =
      chCfg.accessibilityOptions.find((a) => a.id === accessibilityChoices[channelId]) ||
      chCfg.accessibilityOptions[0];

    reach += Number(langObj?.reachBonus || 0) + Number(accObj?.reachDelta || 0);
    clarity += Number(langObj?.clarityBonus || 0) + Number(accObj?.clarityDelta || 0);

    if (accObj?.isRecommended) {
      (accObj.helpsAudienceIds || []).forEach((id) => reachedAudienceIds.add(id));
    } else {
      accessibilityGaps += 1;
    }

    channelExplanations.push({
      channelId,
      selected: true,
      languageUsed: langObj,
      accessibilityUsed: accObj,
      ruleSource,
      explanation: accObj?.explanation || '',
      plainExplanation: accObj?.plainExplanation || '',
    });
  });

  const timingObj =
    (cfg.timingWindows || []).find((t) => t.id === timingId) ||
    cfg.timingWindows?.[0] ||
    null;

  if (timingObj) {
    timing += Number(timingObj.timingDelta || 0);
    clarity += Number(timingObj.clarityDelta || 0);
    misinformationResilience += Number(timingObj.misinformationDelta || 0);
  }

  const allAudienceProfiles = scenario?.audienceProfiles || [];
  const audienceCoverage = allAudienceProfiles.map((profile) => ({
    ...profile,
    reached: reachedAudienceIds.has(profile.id),
  }));

  return {
    selectedChannels,
    activeChannelCount: selectedChannels.length,
    accessibilityGaps,
    timingWindow: timingObj,
    timingRuleSource: timingObj ? rulesById[timingObj.ruleSourceId] || null : null,
    reachScore: clampScore(reach),
    clarityScore: clampScore(clarity),
    timingScore: clampScore(timing),
    misinformationBaseScore: clampScore(misinformationResilience),
    audienceCoverage,
    channelExplanations,
  };
}

function matchesBranchCondition(condition, context) {
  if (!condition || condition.type === 'default') return true;
  if (condition.type === 'triage_mistakes_gte') {
    return context.triageEval.mistakeCount >= Number(condition.count || 1);
  }
  if (condition.type === 'min_channels_below') {
    return context.channelEval.activeChannelCount < Number(condition.count || 4);
  }
  if (condition.type === 'timing_is') {
    return context.channelEval.timingWindow?.id === condition.timingId;
  }
  if (condition.type === 'accessibility_gaps_gte') {
    return context.channelEval.accessibilityGaps >= Number(condition.count || 1);
  }
  return false;
}

/**
 * Stage 3: Deterministically resolves the active branching consequence from prior stages.
 */
export function resolveActiveBranch(scenario, sessionState = {}, referenceDate = '2026-12-17') {
  const triageEval = evaluateTriageStage(
    scenario,
    sessionState.triageAnswers || {},
    referenceDate
  );
  const channelEval = evaluateChannelPlan(scenario, sessionState.channelPlan || {});
  const sortedRules = [...(scenario?.branchRules || [])].sort(
    (a, b) => Number(a.priority || 99) - Number(b.priority || 99)
  );
  const matched =
    sortedRules.find((rule) =>
      matchesBranchCondition(rule.condition, { triageEval, channelEval })
    ) || sortedRules[sortedRules.length - 1] || null;

  const rulesById = mapRuleSourcesById(scenario);

  return {
    branch: matched,
    ruleSource: matched ? rulesById[matched.ruleSourceId] || null : null,
    triageEval,
    channelEval,
  };
}

export function evaluateBranchChoice(scenario, branch, choiceId) {
  if (!branch) return null;
  const rulesById = mapRuleSourcesById(scenario);
  const option = (branch.options || []).find((o) => o.id === choiceId) || null;
  if (!option) return null;
  return {
    ...option,
    ruleSource: rulesById[option.ruleSourceId] || rulesById[branch.ruleSourceId] || null,
  };
}

export function evaluateSafetyChecklist(scenario, safetyChecks = {}) {
  const items = scenario?.safetyChecklist || [];
  const rulesById = mapRuleSourcesById(scenario);
  let completedRequired = 0;
  let totalRequired = 0;

  const details = items.map((item) => {
    const checked = Boolean(safetyChecks[item.id]);
    if (item.required) {
      totalRequired += 1;
      if (checked) completedRequired += 1;
    }
    return {
      ...item,
      checked,
      ruleSource: rulesById[item.ruleSourceId] || null,
    };
  });

  return {
    allRequiredChecked: completedRequired === totalRequired && totalRequired > 0,
    completedRequired,
    totalRequired,
    details,
  };
}

/**
 * Computes the complete deterministic debrief with cited evidence & rule sources.
 * Non-competitive framing: never produces a rank, legal determination, or risk verdict.
 */
export function computeRelayDebrief(
  scenario,
  sessionState = {},
  referenceDate = '2026-12-17'
) {
  const resolution = resolveActiveBranch(scenario, sessionState, referenceDate);
  const { branch, triageEval, channelEval } = resolution;
  const branchChoiceEval = evaluateBranchChoice(
    scenario,
    branch,
    sessionState.branchChoiceId
  );
  const safetyEval = evaluateSafetyChecklist(scenario, sessionState.safetyChecks || {});

  const triageBonus = Math.round((triageEval.triageAccuracy - 50) * 0.45);
  const safetyBonus = safetyEval.allRequiredChecked ? 8 : -8;

  const reachScore = clampScore(
    channelEval.reachScore + Number(branchChoiceEval?.reachDelta || 0)
  );
  const clarityScore = clampScore(
    channelEval.clarityScore +
      Number(branchChoiceEval?.clarityDelta || 0) +
      (safetyEval.allRequiredChecked ? 4 : -4)
  );
  const timingScore = clampScore(
    channelEval.timingScore + Number(branchChoiceEval?.timingDelta || 0)
  );
  const misinformationScore = clampScore(
    channelEval.misinformationBaseScore +
      triageBonus +
      safetyBonus +
      Number(branchChoiceEval?.misinformationDelta || 0)
  );

  const overallPracticeIndex = clampScore(
    (reachScore + clarityScore + timingScore + misinformationScore) / 4
  );

  let practiceBand = {
    label: 'Foundational Relay Practice',
    plainLabel: 'Good Start — Room to Reach More Neighbours',
    summary:
      'Review which channels, plain-language updates, or rumor checks left groups unreached, then replay without any time limit.',
  };
  if (overallPracticeIndex >= 80) {
    practiceBand = {
      label: 'Inclusive Multi-Channel Relay Practice',
      plainLabel: 'Strong Practice — Clear, Timely, and Inclusive',
      summary:
        'Your simulated relay balanced multilingual reach, accessible parity, timing, and calm rumor resilience.',
    };
  } else if (overallPracticeIndex >= 60) {
    practiceBand = {
      label: 'Coordinated Relay Practice',
      plainLabel: 'Steady Practice — Almost Everyone Reached',
      summary:
        'Most groups received timely guidance, with one or two accessibility or rumor-rebuttal steps to strengthen.',
    };
  }

  const evidenceCitations = [
    ...triageEval.itemResults.map((item) => ({
      stage: 'triage',
      label: item.itemId,
      outcome: item.isCorrect ? 'Aligned with rule source' : 'Needs review',
      explanation: item.explanation,
      plainExplanation: item.plainExplanation,
      ruleSource: item.ruleSource,
      freshness: item.freshness,
    })),
    ...channelEval.channelExplanations.map((ch) => ({
      stage: 'channels',
      label: ch.channelId,
      outcome: ch.selected ? 'Channel active' : 'Channel omitted',
      explanation: ch.explanation,
      plainExplanation: ch.plainExplanation,
      ruleSource: ch.ruleSource,
      freshness: ch.ruleSource ? evaluateSourceFreshness(ch.ruleSource, referenceDate) : null,
    })),
    ...(branchChoiceEval
      ? [
          {
            stage: 'branching',
            label: branch?.id || 'branch',
            outcome: branchChoiceEval.outcomeLabel,
            explanation: branchChoiceEval.explanation,
            plainExplanation: branchChoiceEval.plainExplanation,
            ruleSource: branchChoiceEval.ruleSource,
            freshness: branchChoiceEval.ruleSource
              ? evaluateSourceFreshness(branchChoiceEval.ruleSource, referenceDate)
              : null,
          },
        ]
      : []),
  ];

  const sourceWarnings = (scenario?.ruleSources || [])
    .map((src) => ({
      source: src,
      freshness: evaluateSourceFreshness(src, referenceDate),
    }))
    .filter((entry) => entry.freshness.isUnverified || entry.freshness.isStale);

  return {
    metrics: {
      reach: reachScore,
      clarity: clarityScore,
      timing: timingScore,
      misinformationResilience: misinformationScore,
      overallPracticeIndex,
    },
    practiceBand,
    triageEval,
    channelEval,
    branch,
    branchChoiceEval,
    safetyEval,
    evidenceCitations,
    sourceWarnings,
    nonDeterminationNotice: GAME_DISCLAIMER,
    simulationNotice: SIMULATION_ONLY_BANNER,
  };
}

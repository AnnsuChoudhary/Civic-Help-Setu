/**
 * Deterministic Game Engine for the Public Transport Disruption Response Game (#3561).
 *
 * Pure, side-effect-free simulation service:
 * - Validates reusable scenario, level, hint, scoring, and versioning schemas.
 * - Clearly distinguishes simulated offline fallback scenarios from live operator feeds.
 * - Flags unverified content (`verified === false`) and stale rules (`>180` days).
 * - Blocks accidental entry of Aadhaar, PAN, OTPs, passwords, bank/UPI details, or tokens.
 * - Deterministically evaluates service-alert triage, accessible reroutes, fare impacts,
 *   missed-connection buffers, branching disruption twists, and non-competitive debriefs
 *   with explicit reasoning, evidence points, and rule provenance citations.
 * - Never infers legal eligibility, credibility, legal outcomes, or official risk from a score.
 */

export const DATA_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const STALE_SOURCE_DAYS = 180;

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED: 'guided',
});

export const STAGE_ORDER = Object.freeze([
  'alerts',
  'reroute',
  'branching',
  'debrief',
]);

export const STAGE_LABELS = Object.freeze({
  alerts: {
    standard: '1. Alert & Vulnerability Audit',
    plain: '1. Check Alerts & Rider Needs',
  },
  reroute: {
    standard: '2. Accessible Reroute & Fare Plan',
    plain: '2. Pick Safe Route & Protect Fare',
  },
  branching: {
    standard: '3. Disruption Twist & Handoff Check',
    plain: '3. Handle a Route Twist & Check List',
  },
  debrief: {
    standard: '4. Learning Debrief & Evidence',
    plain: '4. See Why & Check Official Rules',
  },
});

export const ALERT_CLASSIFICATIONS = Object.freeze([
  {
    id: 'verified_disruption',
    label: 'Verified Official Alert',
    plainLabel: 'True Official Transit Notice',
  },
  {
    id: 'unverified_rumor',
    label: 'Unverified Rumor / Tout Risk',
    plainLabel: 'Unchecked Rumor or Overcharge Risk',
  },
  {
    id: 'stale_advisory',
    label: 'Stale / Superseded Notice',
    plainLabel: 'Old Outdated Sign (Do Not Use)',
  },
]);

export const SIMULATION_ONLY_BANNER =
  'SIMULATION ONLY — SYNTHETIC OFFLINE DATA, NOT LIVE TRANSIT FEEDS. Every corridor, alert, fare figure, and commuter profile here is fictional for civic learning.';

export const PLAIN_SIMULATION_ONLY_BANNER =
  'PRACTICE GAME ONLY — MADE-UP ROUTES AND ALERTS (NOT LIVE BUS OR TRAIN DATA). Nothing here changes real transit tickets or alerts.';

export const LIVE_VS_SIMULATED_NOTICE =
  'Simulated vs. Live Information: Alerts marked "Simulated Live Board" represent fictional transit bulletins bundled offline for practice; this tool never connects to real-time GPS, ticketing, or operator dispatch APIs.';

export const PLAIN_LIVE_VS_SIMULATED_NOTICE =
  'Made-Up vs. Real Info: Notice cards marked "Simulated" are practice examples saved on your device. This game does not connect to live buses, metros, or ticket systems.';

export const NON_DETERMINATION_NOTICE =
  'Non-Determination Policy: Untimed educational feedback only. Game scores never determine concession eligibility, credibility, legal outcomes, or official transport safety risk.';

export const PLAIN_NON_DETERMINATION_NOTICE =
  'Learning Only: Your score only helps you practise. It never decides legal rights, transit pass eligibility, or real-world safety.';

export const PRIVACY_NOTICE =
  'Zero Personal Data Required: Never enter Aadhaar numbers, bank/UPI details, passwords, OTPs, or sensitive identity documents.';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_INPUT_RULES = [
  {
    code: 'AADHAAR_LIKE',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    message: 'Do not enter 12-digit identity or Aadhaar-like numbers.',
  },
  {
    code: 'PAN_LIKE',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Do not enter PAN-like tax identifiers.',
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
    regex: /\b[a-z0-9._-]{2,}@[a-z]{2,}\b|\b(?:\d[ -]?){13,19}\b|\bifsc\b\s*[:=]?\s*[a-z]{4}0[a-z0-9]{6}/i,
    message: 'Do not enter bank account/card numbers, IFSC codes, or UPI IDs.',
  },
  {
    code: 'JWT_OR_KEY',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*|-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i,
    message: 'Do not paste authentication tokens or private keys.',
  },
];

const OVERCLAIM_PATTERNS = [
  /live gps transit feed/i,
  /real ticket issued/i,
  /legally binding eligibility/i,
  /enter your aadhaar/i,
  /submit your otp/i,
  /enter bank account/i,
];

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function parseIsoUtc(isoDate) {
  if (!isoDate || typeof isoDate !== 'string' || !ISO_DATE_REGEX.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.toISOString().slice(0, 10) !== isoDate) return null;
  return parsed;
}

export function selectPlainOrStandard(standardText, plainText, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plainText === 'string' && plainText.trim()) {
    return plainText;
  }
  return standardText || plainText || '';
}

export function createTransitTranslator(t) {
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
 * Normalizes/migrates scenario metadata to the active DATA_SCHEMA_VERSION.
 */
export function migrateScenarioSchema(scenario) {
  if (!scenario || typeof scenario !== 'object') return null;
  const version = scenario.schemaVersion || '1.0.0';
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(version)) {
    return null;
  }
  return {
    ...scenario,
    schemaVersion: version,
    dataSourceMode: scenario.dataSourceMode || 'simulated_offline_fallback',
  };
}

/**
 * Evaluates source provenance freshness & verification status relative to referenceDate.
 */
export function evaluateSourceFreshness(source, referenceDate = '2026-12-18') {
  const verifiedDate = parseIsoUtc(source?.lastVerifiedOn);
  const refDate = parseIsoUtc(referenceDate) || new Date('2026-12-18T00:00:00Z');
  const ageDays = verifiedDate
    ? Math.max(0, Math.floor((refDate.getTime() - verifiedDate.getTime()) / (1000 * 60 * 60 * 24)))
    : null;
  const isUnverified = source?.verified !== true;
  const isStale = ageDays === null || ageDays > STALE_SOURCE_DAYS;

  let badgeText = 'Verified & Current';
  if (isUnverified) {
    badgeText = 'Unverified Material';
  } else if (isStale) {
    badgeText = `Stale Source (>${STALE_SOURCE_DAYS}d)`;
  }

  return {
    ...source,
    ageDays,
    isUnverified,
    isStale,
    badgeText,
  };
}

export function summarizeSourceHealth(scenario, referenceDate = '2026-12-18') {
  const rawSources = Array.isArray(scenario?.ruleSources) ? scenario.ruleSources : [];
  const sources = rawSources.map((src) => evaluateSourceFreshness(src, referenceDate));
  const verifiedCount = sources.filter((s) => !s.isUnverified).length;
  const unverifiedCount = sources.filter((s) => s.isUnverified).length;
  const staleCount = sources.filter((s) => !s.isUnverified && s.isStale).length;

  return {
    total: sources.length,
    verifiedCount,
    unverifiedCount,
    staleCount,
    hasWarnings: unverifiedCount > 0 || staleCount > 0,
    sources,
  };
}

/**
 * Validates a reusable scenario against schema, versioning, provenance, and safety rules.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!scenario.id || typeof scenario.id !== 'string') errors.push('Missing scenario id.');
  if (!scenario.slug || typeof scenario.slug !== 'string') errors.push('Missing scenario slug.');
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(scenario.schemaVersion)) {
    errors.push(`Unsupported or missing schemaVersion: ${scenario.schemaVersion}`);
  }
  if (!Number.isInteger(scenario.level) || scenario.level < 1) {
    errors.push('Scenario level must be a positive integer.');
  }
  if (scenario.synthetic !== true) {
    errors.push('Scenario must explicitly set synthetic: true.');
  }
  if (!scenario.fictionalNetwork || typeof scenario.fictionalNetwork !== 'string') {
    errors.push('Missing fictionalNetwork label.');
  }
  if (!scenario.jurisdiction || typeof scenario.jurisdiction !== 'string') {
    errors.push('Missing jurisdiction provenance.');
  }
  if (!scenario.sourceVersion || typeof scenario.sourceVersion !== 'string') {
    errors.push('Missing sourceVersion.');
  }
  if (!parseIsoUtc(scenario.effectiveDate)) {
    errors.push('Invalid effectiveDate (expected YYYY-MM-DD).');
  }
  if (!parseIsoUtc(scenario.lastVerifiedOn)) {
    errors.push('Invalid lastVerifiedOn (expected YYYY-MM-DD).');
  }

  if (!Array.isArray(scenario.passengerProfiles) || scenario.passengerProfiles.length < 1) {
    errors.push('Scenario must include at least 1 fictional vulnerable passenger profile.');
  }

  const ruleSources = Array.isArray(scenario.ruleSources) ? scenario.ruleSources : [];
  if (ruleSources.length < 2) {
    errors.push('Scenario must include at least 2 ruleSources.');
  }
  const sourceIds = new Set();
  ruleSources.forEach((src, idx) => {
    if (!src.id) errors.push(`ruleSources[${idx}] missing id.`);
    else sourceIds.add(src.id);
    if (!src.title) errors.push(`ruleSources[${idx}] missing title.`);
    if (!src.jurisdiction) errors.push(`ruleSources[${idx}] missing jurisdiction.`);
    if (!src.sourceVersion) errors.push(`ruleSources[${idx}] missing sourceVersion.`);
    if (!parseIsoUtc(src.effectiveDate)) errors.push(`ruleSources[${idx}] invalid effectiveDate.`);
    if (!parseIsoUtc(src.lastVerifiedOn)) errors.push(`ruleSources[${idx}] invalid lastVerifiedOn.`);
    if (typeof src.verified !== 'boolean') errors.push(`ruleSources[${idx}] missing boolean verified flag.`);
  });

  const validAlertClasses = new Set(ALERT_CLASSIFICATIONS.map((c) => c.id));
  if (!Array.isArray(scenario.serviceAlerts) || scenario.serviceAlerts.length < 3) {
    errors.push('Scenario must include at least 3 serviceAlerts.');
  } else {
    scenario.serviceAlerts.forEach((alert, idx) => {
      if (!alert.id) errors.push(`serviceAlerts[${idx}] missing id.`);
      if (!validAlertClasses.has(alert.expectedClassification)) {
        errors.push(`serviceAlerts[${idx}] invalid expectedClassification.`);
      }
      if (!alert.reasoning) errors.push(`serviceAlerts[${idx}] missing reasoning.`);
      if (!sourceIds.has(alert.ruleSourceId)) {
        errors.push(`serviceAlerts[${idx}] references unknown ruleSourceId.`);
      }
    });
  }

  const routeOptions = Array.isArray(scenario.routeOptions) ? scenario.routeOptions : [];
  if (routeOptions.length < 3) {
    errors.push('Scenario must include at least 3 routeOptions.');
  } else {
    routeOptions.forEach((opt, idx) => {
      if (!opt.id) errors.push(`routeOptions[${idx}] missing id.`);
      if (typeof opt.stepFreeAccessible !== 'boolean') {
        errors.push(`routeOptions[${idx}] missing boolean stepFreeAccessible.`);
      }
      if (typeof opt.fareInr !== 'number') {
        errors.push(`routeOptions[${idx}] missing numeric fareInr.`);
      }
      if (!opt.reasoning) errors.push(`routeOptions[${idx}] missing reasoning.`);
      if (!sourceIds.has(opt.ruleSourceId)) {
        errors.push(`routeOptions[${idx}] references unknown ruleSourceId.`);
      }
    });
    if (!routeOptions.some((opt) => opt.isRecommended)) {
      errors.push('At least one routeOption must have isRecommended: true.');
    }
  }

  if (!Array.isArray(scenario.backupContingencies) || scenario.backupContingencies.length < 2) {
    errors.push('Scenario must include at least 2 backupContingencies.');
  }

  const branchRules = Array.isArray(scenario.branchRules) ? scenario.branchRules : [];
  if (branchRules.length < 2) {
    errors.push('Scenario must include at least 2 branchRules.');
  } else {
    let lastPriority = -Infinity;
    branchRules.forEach((rule, idx) => {
      if (typeof rule.priority !== 'number' || rule.priority < lastPriority) {
        errors.push(`branchRules[${idx}] must be sorted by ascending priority.`);
      }
      lastPriority = Number(rule.priority);
      if (!Array.isArray(rule.options) || rule.options.length < 2) {
        errors.push(`branchRules[${idx}] must provide at least 2 options.`);
      } else {
        rule.options.forEach((bOpt, oIdx) => {
          if (!bOpt.reasoning) errors.push(`branchRules[${idx}].options[${oIdx}] missing reasoning.`);
          if (!sourceIds.has(bOpt.ruleSourceId)) {
            errors.push(`branchRules[${idx}].options[${oIdx}] unknown ruleSourceId.`);
          }
        });
      }
    });
    if (!branchRules.some((r) => r.condition?.type === 'default')) {
      errors.push('branchRules must include a default fallback rule.');
    }
  }

  if (!Array.isArray(scenario.coordinationChecklist) || scenario.coordinationChecklist.length < 3) {
    errors.push('Scenario must include at least 3 coordinationChecklist items.');
  }

  STAGE_ORDER.forEach((stageKey) => {
    if (!Array.isArray(scenario.hints?.[stageKey]) || scenario.hints[stageKey].length === 0) {
      errors.push(`Missing hints for stage "${stageKey}".`);
    }
  });

  const weights = scenario.scoringWeights || {};
  const weightSum =
    Number(weights.accessibility || 0) +
    Number(weights.connections || 0) +
    Number(weights.fareProtection || 0) +
    Number(weights.alertVerification || 0);
  if (weightSum !== 100) {
    errors.push(`scoringWeights must sum to 100 (got ${weightSum}).`);
  }

  const serialized = JSON.stringify(scenario);
  OVERCLAIM_PATTERNS.forEach((pattern) => {
    if (pattern.test(serialized)) {
      errors.push(`Scenario violates safety policy pattern: ${pattern.toString()}`);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function validateAllScenarios(scenarios) {
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { valid: false, errors: ['Scenario collection is empty.'] };
  }
  const errors = [];
  const ids = new Set();
  const slugs = new Set();

  scenarios.forEach((sc, idx) => {
    const res = validateScenario(sc);
    if (!res.valid) {
      res.errors.forEach((err) => errors.push(`Scenario[${idx}] (${sc?.id || 'unknown'}): ${err}`));
    }
    if (sc?.id) {
      if (ids.has(sc.id)) errors.push(`Duplicate scenario id: ${sc.id}`);
      ids.add(sc.id);
    }
    if (sc?.slug) {
      if (slugs.has(sc.slug)) errors.push(`Duplicate scenario slug: ${sc.slug}`);
      slugs.add(sc.slug);
    }
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Evaluates Stage 1: Service Alert & Rumor Verification.
 */
export function evaluateAlertsStage(scenario, alertAnswers = {}, isPlainLanguage = false) {
  const alerts = Array.isArray(scenario?.serviceAlerts) ? scenario.serviceAlerts : [];
  if (alerts.length === 0) {
    return { score: 0, total: 0, correctCount: 0, items: [] };
  }

  let correctCount = 0;
  const items = alerts.map((alert) => {
    const selected = alertAnswers[alert.id] || '';
    const isCorrect = selected === alert.expectedClassification;
    if (isCorrect) correctCount += 1;

    return {
      id: alert.id,
      headline: selectPlainOrStandard(alert.headline, alert.plainHeadline, isPlainLanguage),
      selectedClassification: selected,
      expectedClassification: alert.expectedClassification,
      isCorrect,
      reasoning: selectPlainOrStandard(alert.reasoning, alert.plainReasoning, isPlainLanguage),
      evidencePoints: alert.evidencePoints || [],
      ruleSourceId: alert.ruleSourceId,
    };
  });

  const score = clampScore((correctCount / alerts.length) * 100);
  return {
    score,
    total: alerts.length,
    correctCount,
    items,
  };
}

/**
 * Calculates deterministic fare impacts and missed-connection risk for a route + backup choice.
 */
export function computeFareAndConnectionImpact(scenario, routeId, backupId) {
  const route = (scenario?.routeOptions || []).find((r) => r.id === routeId) || null;
  const backup = (scenario?.backupContingencies || []).find((b) => b.id === backupId) || null;
  const baselineFare = Number(scenario?.baselineJourney?.standardFareInr || 0);
  const baselineMinutes = Number(scenario?.baselineJourney?.scheduledMinutes || 0);

  if (!route) {
    return {
      route: null,
      backup,
      effectiveFareInr: baselineFare,
      concessionFareInr: baselineFare,
      fareDeltaInr: 0,
      estimatedTotalMinutes: baselineMinutes,
      connectionBufferMinutes: 0,
      missedConnectionRisk: 'unknown',
      stepFreeAccessible: false,
    };
  }

  const backupFare = backup ? Number(backup.fareImpactInr || 0) : 0;
  const backupMinutes = backup ? Number(backup.addsMinutes || 0) : 0;
  const effectiveFareInr = Number(route.fareInr || 0) + backupFare;
  const concessionFareInr = Number(route.concessionFareInr ?? route.fareInr ?? 0) + backupFare;
  const fareDeltaInr = effectiveFareInr - baselineFare;
  const estimatedTotalMinutes = Number(route.estimatedMinutes || 0) + backupMinutes;

  let effectiveRisk = route.missedConnectionRisk;
  if (backup?.preventsMissedConnection && route.missedConnectionRisk === 'low') {
    effectiveRisk = 'low (protected by hold)';
  } else if (backup && !backup.preventsMissedConnection && route.missedConnectionRisk === 'high') {
    effectiveRisk = 'high (unprotected)';
  }

  return {
    route,
    backup,
    effectiveFareInr,
    concessionFareInr,
    fareDeltaInr,
    estimatedTotalMinutes,
    connectionBufferMinutes: Number(route.connectionBufferMinutes || 0),
    missedConnectionRisk: effectiveRisk,
    stepFreeAccessible: Boolean(route.stepFreeAccessible),
  };
}

/**
 * Evaluates Stage 2: Accessible Reroute, Fare Protection & Connection Reliability.
 */
export function evaluateRerouteStage(scenario, routeId, backupId, isPlainLanguage = false) {
  const impact = computeFareAndConnectionImpact(scenario, routeId, backupId);
  const { route, backup } = impact;

  if (!route) {
    return {
      impact,
      accessibilityScore: 0,
      connectionScore: 0,
      fareScore: 0,
      overallScore: 0,
      reasoning: 'Select a candidate detour route to evaluate accessibility, fare impact, and missed-connection risk.',
      evidencePoints: [],
    };
  }

  let accessibilityScore = route.stepFreeAccessible ? 75 : 15;
  if (route.isRecommended) accessibilityScore += 25;
  else if ((route.accessibilityGaps || []).length === 0 && route.stepFreeAccessible) {
    accessibilityScore += 15;
  }

  let connectionScore =
    route.missedConnectionRisk === 'low'
      ? 65
      : route.missedConnectionRisk === 'moderate'
        ? 45
        : 20;
  if (backup?.preventsMissedConnection) connectionScore += 35;
  else if (backup && !backup.preventsMissedConnection) connectionScore -= 10;

  let fareScore = route.concessionEligible ? 60 : 20;
  if (impact.fareDeltaInr <= 0) fareScore += 25;
  else if (impact.fareDeltaInr <= 15) fareScore += 10;
  else fareScore -= 15;
  if (backup?.fareImpactInr === 0) fareScore += 15;
  if (route.isUnverifiedOperator) fareScore = Math.min(fareScore, 15);

  const clampedAcc = clampScore(accessibilityScore);
  const clampedConn = clampScore(connectionScore);
  const clampedFare = clampScore(fareScore);
  const overallScore = clampScore((clampedAcc + clampedConn + clampedFare) / 3);

  const routeReason = selectPlainOrStandard(route.reasoning, route.plainReasoning, isPlainLanguage);
  const backupReason = backup
    ? selectPlainOrStandard(backup.reasoning, backup.plainReasoning, isPlainLanguage)
    : 'No backup contingency selected yet.';

  return {
    impact,
    accessibilityScore: clampedAcc,
    connectionScore: clampedConn,
    fareScore: clampedFare,
    overallScore,
    reasoning: `${routeReason} ${backupReason}`.trim(),
    evidencePoints: [
      ...(route.evidencePoints || []),
      backup ? `Backup plan: ${selectPlainOrStandard(backup.label, backup.plainLabel, isPlainLanguage)}` : '',
    ].filter(Boolean),
    ruleSourceId: route.ruleSourceId,
  };
}

/**
 * Resolves the deterministic Stage 3 branch twist based on the selected route.
 */
export function resolveActiveBranch(scenario, routeId) {
  const rules = Array.isArray(scenario?.branchRules)
    ? [...scenario.branchRules].sort((a, b) => a.priority - b.priority)
    : [];
  const route = (scenario?.routeOptions || []).find((r) => r.id === routeId) || null;

  for (const rule of rules) {
    const cond = rule.condition || { type: 'default' };
    if (cond.type === 'default') return rule;
    if (cond.type === 'route_attribute' && route && route[cond.key] === cond.equals) {
      return rule;
    }
    if (cond.type === 'route_id_in' && route && Array.isArray(cond.values) && cond.values.includes(route.id)) {
      return rule;
    }
  }
  return rules[0] || null;
}

export function evaluateBranchChoice(branchRule, branchChoiceId, isPlainLanguage = false) {
  if (!branchRule) {
    return {
      selectedOption: null,
      score: 0,
      reasoning: 'No active disruption branch resolved.',
      evidencePoints: [],
    };
  }
  const opt = (branchRule.options || []).find((o) => o.id === branchChoiceId) || null;
  if (!opt) {
    return {
      selectedOption: null,
      score: 0,
      reasoning: 'Choose a response option to see the branch outcome and reasoning.',
      evidencePoints: [],
    };
  }

  let score = opt.isOptimal ? 92 : 35;
  if (opt.fareProtectionOk) score += 3;
  if (opt.accessibilityMaintained) score += 3;
  if (opt.missedConnectionResolved) score += 2;

  return {
    selectedOption: opt,
    score: clampScore(score),
    reasoning: selectPlainOrStandard(opt.reasoning, opt.plainReasoning, isPlainLanguage),
    evidencePoints: opt.evidencePoints || [],
    ruleSourceId: opt.ruleSourceId,
  };
}

export function evaluateCoordinationChecklist(scenario, checklistState = {}, isPlainLanguage = false) {
  const items = Array.isArray(scenario?.coordinationChecklist) ? scenario.coordinationChecklist : [];
  if (items.length === 0) return { score: 100, checkedCount: 0, total: 0, details: [] };

  let checkedCount = 0;
  const details = items.map((item) => {
    const checked = Boolean(checklistState[item.id]);
    if (checked) checkedCount += 1;
    return {
      id: item.id,
      label: selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage),
      checked,
      reasoning: selectPlainOrStandard(item.reasoning, item.plainReasoning, isPlainLanguage),
      ruleSourceId: item.ruleSourceId,
    };
  });

  return {
    score: clampScore((checkedCount / items.length) * 100),
    checkedCount,
    total: items.length,
    details,
  };
}

/**
 * Computes the complete deterministic debrief across 4 learning pillars with evidence & provenance.
 */
export function computeTransitDebrief(
  scenario,
  session = {},
  referenceDate = '2026-12-18',
  isPlainLanguage = false
) {
  const alertsEval = evaluateAlertsStage(scenario, session.alertAnswers, isPlainLanguage);
  const rerouteEval = evaluateRerouteStage(
    scenario,
    session.selectedRouteId,
    session.selectedBackupId,
    isPlainLanguage
  );
  const activeBranch = resolveActiveBranch(scenario, session.selectedRouteId);
  const branchEval = evaluateBranchChoice(activeBranch, session.branchChoiceId, isPlainLanguage);
  const checklistEval = evaluateCoordinationChecklist(
    scenario,
    session.checklistState,
    isPlainLanguage
  );
  const sourceHealth = summarizeSourceHealth(scenario, referenceDate);

  const branchAccBonus = branchEval.selectedOption?.accessibilityMaintained ? 100 : 30;
  const branchConnBonus = branchEval.selectedOption?.missedConnectionResolved ? 100 : 25;
  const branchFareBonus = branchEval.selectedOption?.fareProtectionOk ? 100 : 20;

  const pillars = {
    accessibility: clampScore(
      rerouteEval.accessibilityScore * 0.55 +
        (branchEval.selectedOption ? branchAccBonus * 0.25 : 0) +
        checklistEval.score * 0.2
    ),
    connections: clampScore(
      rerouteEval.connectionScore * 0.6 +
        (branchEval.selectedOption ? branchConnBonus * 0.4 : 0)
    ),
    fareProtection: clampScore(
      rerouteEval.fareScore * 0.6 +
        (branchEval.selectedOption ? branchFareBonus * 0.25 : 0) +
        checklistEval.score * 0.15
    ),
    alertVerification: clampScore(alertsEval.score * 0.8 + checklistEval.score * 0.2),
  };

  const weights = scenario?.scoringWeights || {
    accessibility: 30,
    connections: 25,
    fareProtection: 25,
    alertVerification: 20,
  };

  const overallScore = clampScore(
    (pillars.accessibility * weights.accessibility +
      pillars.connections * weights.connections +
      pillars.fareProtection * weights.fareProtection +
      pillars.alertVerification * weights.alertVerification) /
      100
  );

  let learningSummary =
    'Strong vulnerable-passenger coordination: you verified alerts, protected step-free continuity, avoided fare penalties, and prevented missed-connection stranding.';
  if (overallScore < 55) {
    learningSummary =
      'Review the highlighted evidence below: unverified operators, stairs/ramp mismatches, or short transfer buffers created fare or accessibility gaps. Try restarting in Practice Mode with hints to test safer combinations.';
  } else if (overallScore < 80) {
    learningSummary =
      'Good progress with a few tradeoffs: check the connection buffer, multimodal alerts, or checklist steps below to see how every passenger stays protected.';
  }

  const plainLearningSummary =
    overallScore >= 80
      ? 'Great practice run! You spotted fake rumors, picked a step-free route, protected riders from extra fares, and prevented missed connections.'
      : overallScore >= 55
        ? 'Good try! Check the notes below to see where a bigger transfer gap, clearer visual/audio alert, or free pass backup can help even more.'
        : 'Let’s review the notes below together. Try restarting and using the free hints to compare a step-free official route.';

  const citedRuleIds = new Set([
    ...alertsEval.items.map((i) => i.ruleSourceId),
    rerouteEval.ruleSourceId,
    branchEval.ruleSourceId,
    ...checklistEval.details.map((d) => d.ruleSourceId),
  ].filter(Boolean));

  const citedSources = sourceHealth.sources.filter((src) => citedRuleIds.has(src.id));

  return {
    overallScore,
    pillars,
    alertsEval,
    rerouteEval,
    activeBranch,
    branchEval,
    checklistEval,
    sourceHealth,
    citedSources,
    learningSummary: selectPlainOrStandard(learningSummary, plainLearningSummary, isPlainLanguage),
    nonDeterminationNotice: selectPlainOrStandard(
      NON_DETERMINATION_NOTICE,
      PLAIN_NON_DETERMINATION_NOTICE,
      isPlainLanguage
    ),
  };
}

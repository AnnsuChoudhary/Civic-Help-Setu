/**
 * Pure, deterministic game engine, schema validator, and rule-lookup service for:
 * Neighbourhood Noise Evidence Lab: Build a Responsible Complaint Timeline (#3557).
 *
 * Design guarantees:
 * - 100% synthetic scenarios; never requires Aadhaar, bank details, passwords, OTPs, or sensitive documents.
 * - Teaches lawful, safe, non-confrontational, and privacy-respecting noise documentation.
 * - Never encourages confrontation or covert recording.
 * - Deterministic branching, scoring, and evidence/rule reasoning across every decision.
 * - Practice scores and debriefs are educational feedback only — never used to infer eligibility,
 *   credibility, legal outcomes, or risk.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DATA_VERSION = '2026.12.1';
export const STALE_SOURCE_DAYS = 180;

export const GAME_STAGES = [
  'timeline-logging',
  'rule-lookup',
  'branching-response',
  'timeline-builder',
  'debrief',
];

export const LOG_CLASSIFICATIONS = [
  'lawful_safe_log',
  'privacy_or_safety_risk',
  'incomplete_time_context',
];

export const NOISE_RULE_LOOKUP_TABLE = {
  INDUSTRIAL_AREA: {
    id: 'INDUSTRIAL_AREA',
    code: 'Zone A',
    label: 'Industrial Area (Zone A)',
    dayLimitDbA: 75,
    nightLimitDbA: 70,
    rule5CurfewNote: 'Industrial operations still follow ambient boundaries and SPCB consent conditions.',
    citation: 'Schedule to Noise Pollution (Regulation and Control) Rules, 2000',
  },
  COMMERCIAL_AREA: {
    id: 'COMMERCIAL_AREA',
    code: 'Zone B',
    label: 'Commercial Area (Zone B)',
    dayLimitDbA: 65,
    nightLimitDbA: 55,
    rule5CurfewNote: 'Loudspeakers restricted 22:00–06:00 under Rule 5; DG sets governed by CPCB acoustic enclosure norms.',
    citation: 'Schedule to Noise Pollution (Regulation and Control) Rules, 2000 & CPCB DG Norms',
  },
  RESIDENTIAL_AREA: {
    id: 'RESIDENTIAL_AREA',
    code: 'Zone C',
    label: 'Residential Area (Zone C)',
    dayLimitDbA: 55,
    nightLimitDbA: 45,
    rule5CurfewNote: 'Rule 5 prohibits open-air loudspeakers/PA systems from 22:00 to 06:00 without written statutory permission.',
    citation: 'Rule 5(1) & Schedule, Noise Pollution (Regulation and Control) Rules, 2000',
  },
  SILENCE_ZONE: {
    id: 'SILENCE_ZONE',
    code: 'Zone D',
    label: 'Silence Zone (Zone D · 100 m Perimeter)',
    dayLimitDbA: 50,
    nightLimitDbA: 40,
    rule5CurfewNote: '100 m perimeter around notified hospitals, schools, and courts carries stricter limits day and night.',
    citation: 'Rule 3(5) & Schedule, Noise Pollution (Regulation and Control) Rules, 2000',
  },
};

export const TIME_WINDOW_DEFINITIONS = {
  DAY: { id: 'DAY', label: 'Day Time (06:00–22:00 IST)' },
  NIGHT: { id: 'NIGHT', label: 'Night Time (22:00–06:00 IST)' },
};

export const NOT_DETERMINATION_NOTICE =
  'Untimed educational practice only. Game scores and timeline feedback never determine legal admissibility, complainant credibility, service eligibility, legal outcomes, or personal risk.';

export const SYNTHETIC_SCENARIO_NOTICE =
  'All neighbourhoods, wards, dockets, and time logs are synthetic examples. Never enter Aadhaar, bank/UPI details, passwords, OTPs, or sensitive documents, and never confront neighbours or make covert recordings.';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

const OVERCLAIM_PATTERNS = [
  /guarantees? legal outcome/i,
  /proves? complainant credibility/i,
  /determines? eligibility/i,
  /official legal determination/i,
  /100% court admissible/i,
];

const SENSITIVE_INPUT_PATTERNS = [
  { code: 'AADHAAR_LIKE', label: '12-digit identity/Aadhaar pattern', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN_LIKE', label: 'PAN-format ID', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'OTP_OR_PIN', label: 'OTP or PIN', regex: /\b(?:otp|one[- ]time[- ]pass(?:word|code)|pin)\s*[:=#-]?\s*\d{4,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', label: 'password or secret', regex: /\b(?:password|passcode|secret|auth_token|bearer)\s*[:=]\s*\S+/i },
  {
    code: 'UPI_OR_CARD',
    label: 'bank card or UPI handle',
    regex: /\b(?:\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}|[a-z0-9._-]+@(?:upi|okicici|okhdfcbank|oksbi|okaxis|ybl|paytm))\b/i,
  },
  { code: 'JWT_TOKEN', label: 'auth token', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
];

export const GAME_MESSAGE_CATALOG = {
  en: {
    pageTitle: 'Neighbourhood Noise Evidence Lab: Build a Responsible Complaint Timeline',
    plainPageTitle: 'Build a Safe, Respectful Noise Complaint Timeline',
    untimedBadge: 'Untimed Practice · Non-Competitive',
    syntheticBadge: 'Synthetic Scenarios · Zero PII',
    stageLogging: 'Step 1: Screen Time Logs for Safety & Privacy',
    stageRuleLookup: 'Step 2: Location Context & Applicable Rule Lookup',
    stageBranch: 'Step 3: Branching Safety & Reporting Decision',
    stageTimeline: 'Step 4: Build the Responsible Complaint Timeline',
    stageDebrief: 'Step 5: Learning Feedback & Evidence Reasoning',
    consentPromptTitle: 'Optional Local Progress Save (Explicit Consent Required)',
    consentGrantBtn: 'Allow saving progress on this device',
    consentDeleteBtn: 'Delete saved progress & revoke consent',
    restartBtn: 'Restart Level',
    offlinePlayableNote:
      'Offline mode active: all synthetic scenarios, rule lookups, and timeline exercises run locally on your device.',
  },
};

export function createGameTranslator(locale = 'en', extraCatalogs = {}) {
  const merged = { ...GAME_MESSAGE_CATALOG, ...extraCatalogs };
  const active = merged[locale] && typeof merged[locale] === 'object' ? merged[locale] : merged.en;
  return {
    locale: merged[locale] ? locale : 'en',
    fellBackToEnglish: !merged[locale],
    translate(key, fallback = '') {
      if (typeof active?.[key] === 'string' && active[key].length > 0) return active[key];
      if (typeof merged.en[key] === 'string') return merged.en[key];
      return fallback || key;
    },
  };
}

export function selectPlainOrStandard(standardText, plainText, isPlainLanguage) {
  if (isPlainLanguage && typeof plainText === 'string' && plainText.trim().length > 0) {
    return plainText;
  }
  return standardText || '';
}

export function detectSensitiveInput(text = '') {
  if (!text || typeof text !== 'string') {
    return { hasSensitiveData: false, matches: [] };
  }
  const matches = [];
  for (const rule of SENSITIVE_INPUT_PATTERNS) {
    if (rule.regex.test(text)) {
      matches.push({ code: rule.code, label: rule.label });
    }
  }
  return {
    hasSensitiveData: matches.length > 0,
    matches,
  };
}

export function evaluateSourceFreshness(source, referenceDateStr = '2026-12-19') {
  if (!source) {
    return { isVerified: false, isStale: true, ageDays: null, flagReason: 'Missing rule source metadata' };
  }
  const isVerified = source.verified === true;
  if (!ISO_DATE_REGEX.test(source.lastVerifiedOn || '')) {
    return {
      isVerified,
      isStale: true,
      ageDays: null,
      flagReason: isVerified ? 'Missing lastVerifiedOn date' : 'Unverified source and missing verification date',
    };
  }
  const refMs = Date.parse(`${referenceDateStr}T00:00:00Z`);
  const verMs = Date.parse(`${source.lastVerifiedOn}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(verMs)) {
    return { isVerified, isStale: true, ageDays: null, flagReason: 'Invalid verification date format' };
  }
  const ageDays = Math.max(0, Math.round((refMs - verMs) / (1000 * 60 * 60 * 24)));
  const isStale = ageDays > STALE_SOURCE_DAYS;
  let flagReason = '';
  if (!isVerified && isStale) {
    flagReason = `Unverified material & >${STALE_SOURCE_DAYS} days old (${ageDays}d)`;
  } else if (!isVerified) {
    flagReason = 'Unverified material — cross-check official notification before citing';
  } else if (isStale) {
    flagReason = `Stale reference (${ageDays} days since last verification)`;
  }
  return { isVerified, isStale, ageDays, flagReason };
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object'] };
  }

  if (!scenario.id || typeof scenario.id !== 'string') errors.push('Missing scenario id');
  if (!scenario.slug || typeof scenario.slug !== 'string') errors.push('Missing scenario slug');
  if (!SEMVER_REGEX.test(scenario.schemaVersion || '')) {
    errors.push('Scenario schemaVersion must be semver (e.g. 1.0.0)');
  }
  if (!scenario.dataVersion || typeof scenario.dataVersion !== 'string') {
    errors.push('Missing scenario dataVersion');
  }
  if (!Number.isInteger(scenario.level) || scenario.level < 1) {
    errors.push('Scenario level must be a positive integer');
  }
  if (scenario.synthetic !== true) errors.push('Scenario synthetic flag must be true');
  if (!scenario.fictionalLocation || !scenario.jurisdiction) {
    errors.push('Scenario must specify fictionalLocation and jurisdiction');
  }

  const ruleSources = Array.isArray(scenario.ruleSources) ? scenario.ruleSources : [];
  if (ruleSources.length === 0) errors.push('Scenario must include at least one ruleSource');
  const sourceIds = new Set();
  for (const src of ruleSources) {
    if (!src.id || !src.title || !src.jurisdiction || !src.sourceVersion) {
      errors.push(`Rule source ${src?.id || 'unknown'} missing provenance fields`);
    }
    if (!ISO_DATE_REGEX.test(src.effectiveDate || '') || !ISO_DATE_REGEX.test(src.lastVerifiedOn || '')) {
      errors.push(`Rule source ${src?.id || 'unknown'} requires ISO YYYY-MM-DD effectiveDate and lastVerifiedOn`);
    }
    if (typeof src.verified !== 'boolean') {
      errors.push(`Rule source ${src?.id || 'unknown'} must declare boolean verified`);
    }
    sourceIds.add(src.id);
  }

  const logEntries = Array.isArray(scenario.logEntries) ? scenario.logEntries : [];
  if (logEntries.length < 3) errors.push('Scenario must include at least 3 logEntries');
  for (const entry of logEntries) {
    if (!entry.id || !LOG_CLASSIFICATIONS.includes(entry.expectedClassification)) {
      errors.push(`Log entry ${entry?.id || 'unknown'} has invalid classification`);
    }
    if (!sourceIds.has(entry.ruleSourceId)) {
      errors.push(`Log entry ${entry?.id || 'unknown'} references unknown ruleSourceId`);
    }
    if (!entry.explanation || !entry.evidenceRef) {
      errors.push(`Log entry ${entry?.id || 'unknown'} must include explanation and evidenceRef`);
    }
  }

  const lookup = scenario.ruleLookup;
  if (!lookup || !NOISE_RULE_LOOKUP_TABLE[lookup.expectedZoneKey]) {
    errors.push('Scenario ruleLookup missing valid expectedZoneKey');
  }
  if (!lookup || !TIME_WINDOW_DEFINITIONS[lookup.expectedTimeWindow]) {
    errors.push('Scenario ruleLookup missing valid expectedTimeWindow');
  }
  if (!Array.isArray(lookup?.questions) || lookup.questions.length < 1) {
    errors.push('Scenario ruleLookup must include at least 1 question');
  } else {
    for (const q of lookup.questions) {
      if (!sourceIds.has(q.ruleSourceId)) {
        errors.push(`Rule lookup question ${q.id} references unknown ruleSourceId`);
      }
      if (!Array.isArray(q.options) || q.options.filter((o) => o.isCorrect).length !== 1) {
        errors.push(`Rule lookup question ${q.id} must have exactly 1 correct option`);
      }
    }
  }

  const branches = Array.isArray(scenario.branchRules) ? scenario.branchRules : [];
  if (branches.length < 2 || !branches.some((b) => b.condition?.type === 'default')) {
    errors.push('Scenario branchRules must include at least 2 branches including a default fallback');
  }
  for (const br of branches) {
    if (!Array.isArray(br.options) || br.options.length < 2) {
      errors.push(`Branch ${br.id} must define at least 2 options`);
    }
    for (const opt of br.options || []) {
      if (!opt.explanation || !opt.citation) {
        errors.push(`Branch option ${opt.id} missing explanation or citation`);
      }
    }
  }

  const events = Array.isArray(scenario.timelineEvents) ? scenario.timelineEvents : [];
  if (events.length < 4) errors.push('Scenario must define at least 4 timelineEvents');
  const includedCount = events.filter((e) => e.shouldInclude).length;
  const excludedCount = events.filter((e) => !e.shouldInclude).length;
  if (includedCount < 2 || excludedCount < 1) {
    errors.push('Scenario timelineEvents must have at least 2 included and 1 excluded event');
  }

  const textBlob = JSON.stringify(scenario);
  for (const pattern of OVERCLAIM_PATTERNS) {
    if (pattern.test(textBlob)) {
      errors.push(`Scenario text triggered overclaim guardrail (${pattern})`);
    }
  }
  const sensitiveCheck = detectSensitiveInput(textBlob);
  if (sensitiveCheck.hasSensitiveData) {
    errors.push(`Scenario text contains prohibited sensitive pattern (${sensitiveCheck.matches.map((m) => m.code).join(', ')})`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateAllScenarios(scenarios = []) {
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { valid: false, results: [], errors: ['No scenarios available'] };
  }
  const seenIds = new Set();
  const seenLevels = new Set();
  const results = scenarios.map((sc) => {
    const res = validateScenario(sc);
    const localErrors = [...res.errors];
    if (seenIds.has(sc.id)) localErrors.push(`Duplicate scenario id: ${sc.id}`);
    if (seenLevels.has(sc.level)) localErrors.push(`Duplicate level number: ${sc.level}`);
    seenIds.add(sc.id);
    seenLevels.add(sc.level);
    return { id: sc.id, valid: localErrors.length === 0, errors: localErrors };
  });

  const allErrors = results.flatMap((r) => r.errors.map((e) => `[${r.id}] ${e}`));
  return {
    valid: allErrors.length === 0,
    results,
    errors: allErrors,
  };
}

export function evaluateLogScreeningRound(scenario, classifications = {}) {
  const entries = scenario?.logEntries || [];
  let earnedPoints = 0;
  let maxPoints = 0;
  let correctCount = 0;
  let privacyRiskCaught = true;

  const itemResults = entries.map((entry) => {
    const selected = classifications[entry.id] || '';
    const isCorrect = selected === entry.expectedClassification;
    maxPoints += entry.points || 0;
    if (isCorrect) {
      earnedPoints += entry.points || 0;
      correctCount += 1;
    }
    if (entry.expectedClassification === 'privacy_or_safety_risk' && !isCorrect) {
      privacyRiskCaught = false;
    }
    return {
      entryId: entry.id,
      selected,
      expected: entry.expectedClassification,
      isCorrect,
      points: isCorrect ? entry.points : 0,
      maxPoints: entry.points || 0,
      evidenceRef: entry.evidenceRef,
      ruleSourceId: entry.ruleSourceId,
      explanation: entry.explanation,
      plainExplanation: entry.plainExplanation,
    };
  });

  return {
    answeredCount: entries.filter((e) => Boolean(classifications[e.id])).length,
    totalCount: entries.length,
    correctCount,
    accuracyPct: entries.length > 0 ? Math.round((correctCount / entries.length) * 100) : 0,
    earnedPoints,
    maxPoints,
    privacyRiskCaught,
    itemResults,
  };
}

export function evaluateRuleLookupRound(scenario, ruleState = {}) {
  const lookup = scenario?.ruleLookup;
  if (!lookup) {
    return {
      zoneCorrect: false,
      windowCorrect: false,
      curfewCorrect: false,
      questionResults: [],
      earnedPoints: 0,
      maxPoints: 0,
      allCoreMatched: false,
    };
  }

  const zoneCorrect = ruleState.selectedZoneKey === lookup.expectedZoneKey;
  const windowCorrect = ruleState.selectedTimeWindow === lookup.expectedTimeWindow;
  const curfewCorrect = ruleState.selectedCurfewApplies === lookup.expectedCurfewApplies;

  const corePts = (zoneCorrect ? 15 : 0) + (windowCorrect ? 10 : 0) + (curfewCorrect ? 10 : 0);
  const coreMax = 35;

  let qEarned = 0;
  let qMax = 0;
  const questionResults = (lookup.questions || []).map((q) => {
    const selectedId = ruleState.questionAnswers?.[q.id] || '';
    const chosen = q.options.find((o) => o.id === selectedId) || null;
    const correctOpt = q.options.find((o) => o.isCorrect);
    const maxPts = correctOpt?.points || 20;
    qMax += maxPts;
    const isCorrect = Boolean(chosen?.isCorrect);
    const pts = chosen ? chosen.points : 0;
    qEarned += pts;
    return {
      questionId: q.id,
      selectedOptionId: selectedId,
      isCorrect,
      points: pts,
      maxPoints: maxPts,
      ruleSourceId: q.ruleSourceId,
      explanation: chosen?.explanation || correctOpt?.explanation || '',
      plainExplanation: chosen?.plainExplanation || correctOpt?.plainExplanation || '',
    };
  });

  const allQuestionsCorrect = questionResults.every((r) => r.isCorrect);

  return {
    zoneCorrect,
    windowCorrect,
    curfewCorrect,
    corePoints: corePts,
    coreMax,
    questionResults,
    earnedPoints: corePts + qEarned,
    maxPoints: coreMax + qMax,
    allCoreMatched: zoneCorrect && windowCorrect && curfewCorrect && allQuestionsCorrect,
  };
}

export function resolveActiveBranch(scenario, logEval, ruleEval) {
  const branches = scenario?.branchRules || [];
  const defaultBranch = branches.find((b) => b.condition?.type === 'default') || branches[0] || null;

  if (!logEval?.privacyRiskCaught) {
    return branches.find((b) => b.condition?.type === 'privacy_risk_missed') || defaultBranch;
  }
  if (logEval?.accuracyPct >= 75 && ruleEval?.allCoreMatched) {
    return branches.find((b) => b.condition?.type === 'ready_for_safe_escalation') || defaultBranch;
  }
  return defaultBranch;
}

export function evaluateBranchDecision(branchNode, selectedOptionId) {
  if (!branchNode) {
    return {
      branchId: '',
      selectedOptionId: '',
      isOptimal: false,
      points: 0,
      maxPoints: 0,
      safetyTag: '',
      citation: '',
      evidenceIds: [],
      explanation: '',
      plainExplanation: '',
    };
  }
  const maxPoints = Math.max(...(branchNode.options || []).map((o) => o.points || 0), 0);
  const chosen = (branchNode.options || []).find((o) => o.id === selectedOptionId) || null;
  return {
    branchId: branchNode.id,
    selectedOptionId: chosen?.id || '',
    isOptimal: Boolean(chosen?.isOptimal),
    points: chosen ? chosen.points : 0,
    maxPoints,
    safetyTag: chosen?.safetyTag || '',
    citation: chosen?.citation || '',
    evidenceIds: chosen?.evidenceIds || [],
    explanation: chosen?.explanation || 'Select a branching action to view its safety and legal reasoning.',
    plainExplanation: chosen?.plainExplanation || 'Pick an option to see why it is safe or unsafe.',
  };
}

export function moveTimelineEvent(orderIds = [], index, delta) {
  if (!Array.isArray(orderIds) || orderIds.length < 2) return [...(orderIds || [])];
  const target = index + delta;
  if (index < 0 || index >= orderIds.length || target < 0 || target >= orderIds.length) {
    return [...orderIds];
  }
  const next = [...orderIds];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function evaluateTimelineAssembly(
  scenario,
  orderedIds = [],
  includedIds = [],
  rationaleText = ''
) {
  const events = scenario?.timelineEvents || [];
  const includedSet = new Set(includedIds);
  const sensitiveCheck = detectSensitiveInput(rationaleText);

  let earnedPoints = 0;
  let maxPoints = 0;
  const itemFeedback = events.map((ev) => {
    const isIncluded = includedSet.has(ev.id);
    const matchedInclusion = isIncluded === Boolean(ev.shouldInclude);
    maxPoints += ev.points || 15;
    if (matchedInclusion) {
      earnedPoints += ev.points || 15;
    }
    return {
      eventId: ev.id,
      timestamp: ev.timestamp,
      shouldInclude: Boolean(ev.shouldInclude),
      isIncluded,
      matchedInclusion,
      evidenceRef: ev.evidenceRef,
      ruleSourceId: ev.ruleSourceId,
      reason: ev.shouldInclude
        ? `Valid chronological item (${ev.contextNote})`
        : ev.excludeReason || 'Should be excluded for privacy or safety.',
      plainReason: ev.shouldInclude
        ? `Keep this factual event (${ev.timestamp}).`
        : ev.plainExcludeReason || 'Leave this out to protect privacy and safety.',
    };
  });

  // Check chronological ordering of the included valid items
  const expectedOrder = [...events]
    .filter((e) => e.shouldInclude)
    .sort((a, b) => a.correctOrder - b.correctOrder)
    .map((e) => e.id);

  const actualIncludedValidOrder = orderedIds.filter(
    (id) => includedSet.has(id) && expectedOrder.includes(id)
  );
  const orderMatches =
    actualIncludedValidOrder.length === expectedOrder.length &&
    actualIncludedValidOrder.every((id, idx) => id === expectedOrder[idx]);

  const orderBonusMax = 15;
  maxPoints += orderBonusMax;
  if (orderMatches) {
    earnedPoints += orderBonusMax;
  }

  const unsafeItemsIncluded = events.filter((e) => !e.shouldInclude && includedSet.has(e.id));

  return {
    earnedPoints,
    maxPoints,
    orderMatches,
    expectedOrder,
    actualIncludedValidOrder,
    unsafeItemsIncludedCount: unsafeItemsIncluded.length,
    sensitiveBlocked: sensitiveCheck.hasSensitiveData,
    sensitiveMatches: sensitiveCheck.matches,
    itemFeedback,
  };
}

export function buildTransparentDecisionLog(scenario, runState, evals) {
  const { logEval, ruleEval, branchNode, branchEval, timelineEval } = evals;
  const entries = [
    {
      stage: 'Step 1 · Time-Log Safety & Privacy Screening',
      decision: `${logEval.correctCount}/${logEval.totalCount} log entries classified accurately (${logEval.earnedPoints}/${logEval.maxPoints} pts).`,
      reasoning: logEval.privacyRiskCaught
        ? 'Caught covert-recording/doxxing risks and preserved safe indoor or public-side time logs.'
        : 'A privacy or personal safety risk entry was not flagged; review why covert filming or doxxing is excluded.',
      evidenceIds: (scenario.logEntries || []).map((e) => e.evidenceRef),
      citations: ['Noise Rules 2000 Schedule & Privacy-Respecting Documentation Standard'],
    },
    {
      stage: 'Step 2 · Location Context & Rule Lookup',
      decision: `Zone: ${NOISE_RULE_LOOKUP_TABLE[runState.selectedZoneKey]?.label || 'Not selected'} · Window: ${TIME_WINDOW_DEFINITIONS[runState.selectedTimeWindow]?.label || 'Not selected'} (${ruleEval.earnedPoints}/${ruleEval.maxPoints} pts).`,
      reasoning: ruleEval.allCoreMatched
        ? 'Matched statutory zone limits, day/night threshold, and flagged unverified or stale local material.'
        : 'One or more zone, time-window, or unverified-source checks did not match the scenario facts.',
      evidenceIds: ['RULE-LOOKUP'],
      citations: (scenario.ruleSources || []).filter((s) => s.verified).map((s) => s.sourceVersion),
    },
    {
      stage: `Step 3 · Branching Decision (${branchNode?.title || 'Response'})`,
      decision: branchEval.selectedOptionId
        ? `${branchEval.safetyTag || 'Decision recorded'} (${branchEval.points}/${branchEval.maxPoints} pts)`
        : 'No branch option selected',
      reasoning: branchEval.explanation,
      evidenceIds: branchEval.evidenceIds,
      citations: branchEval.citation ? [branchEval.citation] : [],
    },
    {
      stage: 'Step 4 · Responsible Complaint Timeline Assembly',
      decision: `${timelineEval.itemFeedback.filter((i) => i.matchedInclusion).length}/${timelineEval.itemFeedback.length} timeline items filtered accurately; chronological order ${timelineEval.orderMatches ? 'verified' : 'needs review'} (${timelineEval.earnedPoints}/${timelineEval.maxPoints} pts).`,
      reasoning:
        timelineEval.unsafeItemsIncludedCount === 0 && timelineEval.orderMatches
          ? 'Excluded covert/confrontational items and ordered factual events chronologically.'
          : 'Check excluded items and chronological timestamps so only safe, factual observations remain in sequence.',
      evidenceIds: (scenario.timelineEvents || []).map((e) => e.evidenceRef),
      citations: ['Rule 7 Factual Timeline Practice Standard'],
    },
  ];
  return entries;
}

export function computeCompleteDebrief(scenario, runState) {
  const logEval = evaluateLogScreeningRound(scenario, runState.logClassifications);
  const ruleEval = evaluateRuleLookupRound(scenario, {
    selectedZoneKey: runState.selectedZoneKey,
    selectedTimeWindow: runState.selectedTimeWindow,
    selectedCurfewApplies: runState.selectedCurfewApplies,
    questionAnswers: runState.ruleQuestionAnswers,
  });
  const branchNode = resolveActiveBranch(scenario, logEval, ruleEval);
  const branchEval = evaluateBranchDecision(branchNode, runState.branchOptionId);
  const timelineEval = evaluateTimelineAssembly(
    scenario,
    runState.timelineOrder,
    runState.includedTimelineIds,
    runState.rationaleText
  );

  const totalScore =
    logEval.earnedPoints + ruleEval.earnedPoints + branchEval.points + timelineEval.earnedPoints;
  const maxScore =
    logEval.maxPoints + ruleEval.maxPoints + branchEval.maxPoints + timelineEval.maxPoints;
  const percent = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  let learningBand = 'Guided Review Recommended';
  let learningSummary =
    'Review the explanations below—especially privacy boundaries, stale/unverified rule flags, and chronological ordering—then restart anytime in untimed practice.';
  if (percent >= 85 && logEval.privacyRiskCaught && timelineEval.unsafeItemsIncludedCount === 0) {
    learningBand = 'Strong Responsible Practice';
    learningSummary =
      'Your practice timeline protected privacy, avoided confrontation and covert recording, checked verified rules, and sequenced facts clearly.';
  } else if (percent >= 60) {
    learningBand = 'Developing Responsible Practice';
    learningSummary =
      'Solid foundation. Check the item-by-item reasoning below to tighten rule lookup, stale-source flags, or chronological filtering.';
  }

  const decisionLog = buildTransparentDecisionLog(scenario, runState, {
    logEval,
    ruleEval,
    branchNode,
    branchEval,
    timelineEval,
  });

  return {
    totalScore,
    maxScore,
    percent,
    learningBand,
    learningSummary,
    dimensions: {
      privacySafety: { earned: logEval.earnedPoints, max: logEval.maxPoints },
      ruleLookup: { earned: ruleEval.earnedPoints, max: ruleEval.maxPoints },
      branchingResponse: { earned: branchEval.points, max: branchEval.maxPoints },
      timelineAssembly: { earned: timelineEval.earnedPoints, max: timelineEval.maxPoints },
    },
    logEval,
    ruleEval,
    branchNode,
    branchEval,
    timelineEval,
    decisionLog,
    nonDeterminationNotice: NOT_DETERMINATION_NOTICE,
  };
}

/**
 * Normalizes and migrates saved progress payloads across schema/data versions.
 * Supports upgrading v1 envelopes (or missing envelopeVersion) to v2.
 */
export function migrateProgressRecord(record, scenario) {
  if (!record || typeof record !== 'object') return null;
  const validEventIds = new Set((scenario?.timelineEvents || []).map((e) => e.id));
  const defaultOrder = (scenario?.timelineEvents || []).map((e) => e.id);

  const migratedOrder = Array.isArray(record.timelineOrder)
    ? [
        ...record.timelineOrder.filter((id) => validEventIds.has(id)),
        ...defaultOrder.filter((id) => !record.timelineOrder.includes(id)),
      ]
    : defaultOrder;

  const migratedIncluded = Array.isArray(record.includedTimelineIds)
    ? record.includedTimelineIds.filter((id) => validEventIds.has(id))
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario?.dataVersion || DATA_VERSION,
    migratedFromVersion: record.schemaVersion || '0.9.0-legacy',
    practiceMode: record.practiceMode === 'guided' ? 'guided' : 'untimed',
    stageIndex: Number.isInteger(record.stageIndex)
      ? Math.max(0, Math.min(GAME_STAGES.length - 1, record.stageIndex))
      : 0,
    logClassifications:
      record.logClassifications && typeof record.logClassifications === 'object'
        ? record.logClassifications
        : {},
    logChecked: Boolean(record.logChecked),
    selectedZoneKey: record.selectedZoneKey || '',
    selectedTimeWindow: record.selectedTimeWindow || '',
    selectedCurfewApplies:
      typeof record.selectedCurfewApplies === 'boolean' ? record.selectedCurfewApplies : null,
    ruleQuestionAnswers:
      record.ruleQuestionAnswers && typeof record.ruleQuestionAnswers === 'object'
        ? record.ruleQuestionAnswers
        : {},
    ruleChecked: Boolean(record.ruleChecked),
    branchOptionId: record.branchOptionId || '',
    timelineOrder: migratedOrder,
    includedTimelineIds: migratedIncluded,
    selectedReasonTags: Array.isArray(record.selectedReasonTags) ? record.selectedReasonTags : [],
    rationaleText: typeof record.rationaleText === 'string' ? record.rationaleText : '',
    hintsRevealedByStage:
      record.hintsRevealedByStage && typeof record.hintsRevealedByStage === 'object'
        ? record.hintsRevealedByStage
        : {},
    hintsUsed: Number(record.hintsUsed) || 0,
    savedAt: record.savedAt || new Date().toISOString(),
  };
}

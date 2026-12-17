/**
 * Government Notice Deadline Planner Challenge Engine (#3579).
 *
 * Pure, deterministic domain engine for interpreting synthetic notices,
 * checking jurisdiction-specific verified rules, calculating configurable
 * time periods, traversing branching decision graphs, and building an
 * action checklist with full source/evidence citations.
 *
 * Guardrails:
 * - Never assumes legal deadlines without an explicit jurisdiction rule.
 * - Visibly flags stale or unverified rules.
 * - Never treats game scores as legal determinations, eligibility decisions,
 *   or official risk assessments.
 * - Uses synthetic scenarios only; rejects prompts requesting real IDs,
 *   credentials, OTPs, or financial details.
 */

export const GAME_DISCLAIMER =
  'Practice simulation only. Game scores and timeline outputs are educational exercises and never a legal determination, eligibility decision, or official risk assessment.';

export const SYNTHETIC_NOTICE_BANNER =
  'Synthetic scenario only: all people, offices, notice numbers, and illustrative circulars are fictional. Never enter real identity documents, credentials, OTPs, or financial details.';

export const STALE_RULE_THRESHOLD_DAYS = 180;
export const MAX_CONFIGURABLE_PERIOD_DAYS = 365;
export const MAX_GRACE_DAYS = 90;
export const MAX_EXCLUDED_GAP_DAYS = 180;

export const STAGE_ORDER = ['interpret', 'calculate', 'branch', 'checklist'];

export const LEVELS = {
  foundation: { id: 'foundation', rank: 1, label: 'Level 1 · Foundation' },
  intermediate: { id: 'intermediate', rank: 2, label: 'Level 2 · Intermediate' },
  advanced: { id: 'advanced', rank: 3, label: 'Level 3 · Advanced' },
};

export const VERIFICATION_STATUSES = ['verified', 'stale', 'unverified'];

const DAY_MS = 86_400_000;
const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const OFFICIAL_HTTPS_HOST_RE = /(^|\.)(gov\.in|nic\.in|india\.gov\.in|eci\.gov\.in)$/i;

const OVERCLAIM_PATTERNS = [
  /universally accepted/i,
  /accepted everywhere/i,
  /accepted in every state/i,
  /always required/i,
  /never changes/i,
  /guaranteed outcome/i,
  /100% (?:certain|guaranteed)/i,
  /this score determines your legal/i,
];

const PROHIBITED_REQUEST_PATTERNS = [
  /\benter your (?:real )?aadhaar\b/i,
  /\bupload (?:your )?(?:real )?(?:aadhaar|pan|passport|voter id|bank statement)\b/i,
  /\benter (?:your )?(?:otp|one[- ]time password|pin|cvv|password)\b/i,
  /\benter (?:your )?(?:bank account|ifsc|credit card|debit card)\b/i,
];

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isPlainText(value) {
  const s = cleanText(value);
  return s.length > 0 && !/[<>]/.test(s);
}

export function isOfficialHttpsUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && OFFICIAL_HTTPS_HOST_RE.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function parseIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DAY_RE.test(value.trim())) return null;
  const trimmed = value.trim();
  const date = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(trimmed)) {
    return null;
  }
  return date;
}

export function formatIsoDate(date) {
  return date instanceof Date && !Number.isNaN(date.getTime())
    ? date.toISOString().slice(0, 10)
    : '';
}

export function addCalendarDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function parseHolidayList(text = '') {
  if (Array.isArray(text)) {
    const valid = [];
    const invalid = [];
    text.forEach((item) => {
      const s = cleanText(String(item || ''));
      if (!s) return;
      if (parseIsoDate(s)) valid.push(s);
      else invalid.push(s);
    });
    return { holidays: [...new Set(valid)], invalid };
  }
  const parts = String(text || '')
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const holidays = [];
  const invalid = [];
  parts.forEach((part) => {
    if (parseIsoDate(part)) holidays.push(part);
    else invalid.push(part);
  });
  return { holidays: [...new Set(holidays)], invalid };
}

/**
 * Evaluates whether a rule has verified, stale, or unverified provenance.
 */
export function evaluateRuleVerification(rule, referenceDate = formatIsoDate(new Date())) {
  if (!rule || typeof rule !== 'object') {
    return {
      status: 'unverified',
      isVerified: false,
      isStale: false,
      isUnverified: true,
      daysSinceVerified: null,
      badgeLabel: 'Unverified Rule — Do Not Rely',
      warnings: ['No jurisdiction-specific rule selected. Never assume a legal deadline without a verified rule.'],
    };
  }

  const ref = parseIsoDate(referenceDate) || parseIsoDate(formatIsoDate(new Date()));
  const verifiedAt = parseIsoDate(rule.lastVerifiedDate);
  const effectiveAt = parseIsoDate(rule.effectiveDate);
  const daysSinceVerified = verifiedAt && ref ? Math.floor((ref.getTime() - verifiedAt.getTime()) / DAY_MS) : null;

  const explicitStatus = VERIFICATION_STATUSES.includes(rule.verificationStatus)
    ? rule.verificationStatus
    : 'unverified';

  const missingMetadata =
    !cleanText(rule.jurisdiction) ||
    !cleanText(rule.sourceVersion) ||
    !effectiveAt ||
    !verifiedAt;

  const isStaleByAge = daysSinceVerified !== null && daysSinceVerified > STALE_RULE_THRESHOLD_DAYS;
  const isUnverified = explicitStatus === 'unverified' || (!isOfficialHttpsUrl(rule.sourceUrl) && explicitStatus !== 'stale') || missingMetadata;
  const isStale = !isUnverified && (explicitStatus === 'stale' || isStaleByAge);

  const status = isUnverified ? 'unverified' : isStale ? 'stale' : 'verified';
  const warnings = [];

  if (status === 'unverified') {
    warnings.push(
      'UNVERIFIED CONTENT: This rule lacks an official verified source or required metadata (jurisdiction, source version, or effective date). Confirm directly with the issuing authority or legal aid before acting.'
    );
  } else if (status === 'stale') {
    warnings.push(
      `STALE SOURCE WARNING: Last verified ${daysSinceVerified ?? 'unknown'} days ago (${rule.lastVerifiedDate || 'missing date'}). Confirm that no amendment or circular has superseded version ${rule.sourceVersion || 'listed'}.`
    );
  }

  const badgeLabel =
    status === 'verified'
      ? 'Verified Rule'
      : status === 'stale'
        ? 'Stale Source — Recheck Needed'
        : 'Unverified Rule — Do Not Rely';

  return {
    status,
    isVerified: status === 'verified',
    isStale,
    isUnverified,
    daysSinceVerified,
    badgeLabel,
    warnings,
  };
}

function isClosedDay(date, holidaysSet, excludeSaturdays = false) {
  const day = date.getUTCDay();
  if (day === 0) return true; // Sunday
  if (excludeSaturdays && day === 6) return true;
  return holidaysSet.has(formatIsoDate(date));
}

function nextOpenBusinessDay(date, holidaysSet, excludeSaturdays = false) {
  let cursor = new Date(date.getTime());
  while (isClosedDay(cursor, holidaysSet, excludeSaturdays)) {
    cursor = addCalendarDays(cursor, 1);
  }
  return cursor;
}

/**
 * Deterministic configurable notice deadline calculator.
 * Refuses to assume a legal deadline if no rule is provided or if an unverified
 * rule is used without explicit practice-preview opt-in.
 */
export function calculateNoticeTimeline(
  rule,
  {
    eventDate,
    periodDays,
    countingMode,
    excludeStartDay = true,
    excludeSaturdays = false,
    holidays = [],
    excludedGapDays = 0,
    graceDays = 0,
    allowUnverifiedPreview = false,
    referenceDate = formatIsoDate(new Date()),
  } = {}
) {
  if (!rule || typeof rule !== 'object') {
    return {
      ok: false,
      blockedReason: 'MISSING_RULE',
      error: 'Select a jurisdiction-specific rule first. Deadlines cannot be assumed without a rule.',
    };
  }

  if (rule.available === false) {
    return {
      ok: false,
      blockedReason: 'RULE_UNAVAILABLE',
      error: 'This jurisdiction rule is currently marked unavailable. Check the issuing office directly.',
    };
  }

  const verification = evaluateRuleVerification(rule, referenceDate);
  if (verification.isUnverified && !allowUnverifiedPreview) {
    return {
      ok: false,
      blockedReason: 'UNVERIFIED_RULE',
      verification,
      error:
        'This rule is unverified. Never assume a legal deadline from unverified content — select a verified jurisdiction rule or enable "Illustrative preview only" to see how the calculation would behave.',
    };
  }

  const start = parseIsoDate(eventDate);
  if (!start) {
    return {
      ok: false,
      blockedReason: 'INVALID_EVENT_DATE',
      verification,
      error: 'Enter a valid trigger event date (YYYY-MM-DD).',
    };
  }

  const effectivePeriod = Number(periodDays ?? rule.defaultPeriodDays);
  if (!Number.isInteger(effectivePeriod) || effectivePeriod < 1 || effectivePeriod > MAX_CONFIGURABLE_PERIOD_DAYS) {
    return {
      ok: false,
      blockedReason: 'INVALID_PERIOD_DAYS',
      verification,
      error: `Time period must be a whole number from 1 to ${MAX_CONFIGURABLE_PERIOD_DAYS} days.`,
    };
  }

  const gap = Number(excludedGapDays || 0);
  if (!Number.isInteger(gap) || gap < 0 || gap > MAX_EXCLUDED_GAP_DAYS) {
    return {
      ok: false,
      blockedReason: 'INVALID_GAP_DAYS',
      verification,
      error: `Excluded gap days must be a whole number from 0 to ${MAX_EXCLUDED_GAP_DAYS}.`,
    };
  }

  const grace = Number(graceDays || 0);
  if (!Number.isInteger(grace) || grace < 0 || grace > MAX_GRACE_DAYS) {
    return {
      ok: false,
      blockedReason: 'INVALID_GRACE_DAYS',
      verification,
      error: `Extra buffer/grace days must be a whole number from 0 to ${MAX_GRACE_DAYS}.`,
    };
  }

  const mode = countingMode || rule.countingMode || 'calendar_days';
  if (mode !== 'calendar_days' && mode !== 'working_days') {
    return {
      ok: false,
      blockedReason: 'INVALID_COUNTING_MODE',
      verification,
      error: 'Counting mode must be calendar_days or working_days.',
    };
  }

  const { holidays: validHolidays, invalid: invalidHolidays } = parseHolidayList(holidays);
  if (invalidHolidays.length > 0) {
    return {
      ok: false,
      blockedReason: 'INVALID_HOLIDAYS',
      verification,
      error: `Invalid holiday date(s): ${invalidHolidays.join(', ')}. Use YYYY-MM-DD format.`,
    };
  }

  const holidaysSet = new Set(validHolidays);
  const totalTargetSteps = effectivePeriod + grace;

  let cursor = new Date(start.getTime());
  if (!excludeStartDay) {
    cursor = addCalendarDays(cursor, -1);
  }

  if (mode === 'calendar_days') {
    cursor = addCalendarDays(cursor, totalTargetSteps + gap);
  } else {
    let counted = 0;
    while (counted < totalTargetSteps) {
      cursor = addCalendarDays(cursor, 1);
      if (!isClosedDay(cursor, holidaysSet, excludeSaturdays)) {
        counted += 1;
      }
    }
    if (gap > 0) {
      cursor = addCalendarDays(cursor, gap);
    }
  }

  const dueDate = formatIsoDate(cursor);
  const landsOnClosed = isClosedDay(cursor, holidaysSet, excludeSaturdays);
  const nextOpenDay = landsOnClosed
    ? formatIsoDate(nextOpenBusinessDay(cursor, holidaysSet, excludeSaturdays))
    : null;

  // Recommended safe preparation buffer (3 calendar days before due date, or start date if shorter)
  const bufferCandidate = addCalendarDays(cursor, -3);
  const safePrepDate = formatIsoDate(bufferCandidate > start ? bufferCandidate : start);

  const warnings = [
    ...verification.warnings,
    ...(rule.caveats || []),
    ...(landsOnClosed
      ? [
          `Calculated target date (${dueDate}) falls on a ${cursor.getUTCDay() === 0 ? 'Sunday' : cursor.getUTCDay() === 6 ? 'Saturday' : 'listed holiday'}. Do not assume automatic extension; submit earlier or confirm with the office (next open day: ${nextOpenDay}).`,
        ]
      : []),
    'Local office holidays, postal delays, and State-specific rules can alter real deadlines. Confirm with the issuing office or legal aid.',
  ];

  const assumptions = [
    `Trigger event date: ${formatIsoDate(start)}`,
    excludeStartDay
      ? 'Start day excluded (day 1 begins on the day after the trigger event).'
      : 'Start day included as day 1.',
    mode === 'working_days'
      ? `Working days mode (${effectivePeriod} working days${excludeSaturdays ? ', excluding Saturdays, Sundays,' : ', excluding Sundays'} and ${validHolidays.length} listed holiday(s)).`
      : `Calendar days mode (${effectivePeriod} calendar days).`,
    gap > 0
      ? `${gap} excluded pause/intervening day(s) added (for example, time awaiting further-fee payment).`
      : 'No excluded pause/intervening days.',
    grace > 0
      ? `${grace} illustrative extra day(s) entered by player (not granted by statute).`
      : 'No extra grace days added.',
    ...(rule.assumptions || []),
  ];

  const timelineMilestones = [
    {
      id: 'trigger',
      date: formatIsoDate(start),
      label: 'Trigger event date',
      detail: 'Baseline date identified from the notice or receipt record.',
    },
    ...(gap > 0
      ? [
          {
            id: 'pause',
            date: formatIsoDate(addCalendarDays(start, gap)),
            label: `Excluded pause window (+${gap} day${gap === 1 ? '' : 's'})`,
            detail: 'Days paused under the selected rule before counting resumes.',
          },
        ]
      : []),
    {
      id: 'prep-buffer',
      date: safePrepDate,
      label: 'Suggested preparation & filing buffer',
      detail: 'Aim to have documents ready and verified before the final day.',
    },
    {
      id: 'due',
      date: dueDate,
      label: verification.isUnverified
        ? 'Illustrative calculated date (UNVERIFIED RULE)'
        : 'Calculated timeline date',
      detail: landsOnClosed
        ? `Falls on a closed day; next open day is ${nextOpenDay}.`
        : 'Calculated under the selected rule parameters.',
    },
  ];

  return {
    ok: true,
    isUnverifiedCalculation: verification.isUnverified,
    isStaleCalculation: verification.isStale,
    dueDate,
    nextOpenDay,
    safePrepDate,
    landsOnClosed,
    verification,
    assumptions,
    warnings,
    timelineMilestones,
    citation: {
      ruleId: rule.id,
      title: rule.title,
      jurisdiction: rule.jurisdiction,
      authority: rule.authority,
      citation: rule.citation,
      sourceVersion: rule.sourceVersion,
      effectiveDate: rule.effectiveDate,
      lastVerifiedDate: rule.lastVerifiedDate,
      sourceUrl: rule.sourceUrl,
    },
  };
}

/**
 * Traverses the branching decision graph deterministically from player choices.
 */
export function evaluateBranchingPath(scenario, choiceHistory = []) {
  const branching = scenario?.branching;
  if (!branching || !branching.nodes || !branching.startNodeId) {
    return {
      currentNode: null,
      visitedNodes: [],
      steps: [],
      terminalReached: false,
      addedChecklistIds: [],
      points: 0,
      maxPossiblePoints: 0,
    };
  }

  const visitedIds = new Set();
  const visitedNodes = [];
  const steps = [];
  const addedChecklistIds = new Set();
  let currentId = branching.startNodeId;
  let points = 0;

  for (let i = 0; i < choiceHistory.length; i += 1) {
    const node = branching.nodes[currentId];
    if (!node || visitedIds.has(currentId)) break;
    visitedIds.add(currentId);
    visitedNodes.push(node);

    if (node.terminal) break;

    const chosenId = choiceHistory[i];
    const choice = (node.choices || []).find((c) => c.id === chosenId);
    if (!choice) break;

    points += Number(choice.points || 0);
    (choice.addsChecklistIds || []).forEach((id) => addedChecklistIds.add(id));
    steps.push({
      nodeId: node.id,
      nodeTitle: node.title,
      choiceId: choice.id,
      choiceLabel: choice.label,
      isCareful: Boolean(choice.isCareful),
      points: Number(choice.points || 0),
      outcomeExplain: choice.outcomeExplain,
      plainLanguageOutcome: choice.plainLanguageOutcome || choice.outcomeExplain,
      evidenceRef: choice.evidenceRef,
      ruleCitation: choice.ruleCitation,
    });

    currentId = choice.nextNodeId;
  }

  const currentNode = branching.nodes[currentId] || null;
  if (currentNode && currentNode.terminal && !visitedIds.has(currentId)) {
    visitedNodes.push(currentNode);
    (currentNode.recommendedChecklistIds || []).forEach((id) => addedChecklistIds.add(id));
  }

  // Compute maximum deterministic points along any acyclic path from startNodeId
  const computeMaxPoints = (nodeId, seen = new Set()) => {
    const n = branching.nodes[nodeId];
    if (!n || n.terminal || seen.has(nodeId)) return 0;
    const nextSeen = new Set(seen);
    nextSeen.add(nodeId);
    const branchTotals = (n.choices || []).map(
      (c) => Number(c.points || 0) + computeMaxPoints(c.nextNodeId, nextSeen)
    );
    return branchTotals.length > 0 ? Math.max(...branchTotals) : 0;
  };

  return {
    currentNode,
    visitedNodes,
    steps,
    terminalReached: Boolean(currentNode?.terminal),
    addedChecklistIds: [...addedChecklistIds],
    points,
    maxPossiblePoints: computeMaxPoints(branching.startNodeId),
  };
}

/**
 * Builds the tailored action checklist for Stage 4 based on the scenario
 * templates and the player's branching decisions.
 */
export function buildActionChecklist(scenario, branchEvaluation) {
  const templates = Array.isArray(scenario?.checklistTemplates) ? scenario.checklistTemplates : [];
  const includedIds = new Set(branchEvaluation?.addedChecklistIds || []);
  return templates.filter((item) => item.alwaysInclude || includedIds.has(item.id));
}

/**
 * Deterministic, non-competitive summary of a player's challenge session.
 */
export function computeChallengeSummary(scenario, sessionState = {}) {
  const interpretations = Array.isArray(scenario?.interpretations) ? scenario.interpretations : [];
  const interpAnswers = sessionState.interpretations || {};

  let interpScore = 0;
  let interpMax = 0;
  let interpCarefulCount = 0;
  const interpResults = interpretations.map((q) => {
    const qMax = Math.max(0, ...(q.options || []).map((o) => Number(o.points || 0)));
    interpMax += qMax;
    const picked = (q.options || []).find((o) => o.id === interpAnswers[q.id]) || null;
    if (picked) {
      interpScore += Number(picked.points || 0);
      if (picked.isCareful) interpCarefulCount += 1;
    }
    return {
      questionId: q.id,
      answered: Boolean(picked),
      picked,
    };
  });

  const calc = scenario?.calculationChallenge;
  const calcMax = Number(calc?.points || 0);
  const calcPassed = Boolean(sessionState.calculationVerified);
  const calcScore = calcPassed ? calcMax : 0;

  const branchEval = evaluateBranchingPath(scenario, sessionState.branchChoices || []);
  const checklist = buildActionChecklist(scenario, branchEval);
  const checklistTicks = sessionState.checklistTicks || {};
  const checklistDoneCount = checklist.filter((item) => Boolean(checklistTicks[item.id])).length;

  const totalScore = interpScore + calcScore + branchEval.points;
  const maxScore = interpMax + calcMax + branchEval.maxPossiblePoints;

  let feedbackTone = 'Practice In Progress';
  if (branchEval.terminalReached) {
    const ratio = maxScore > 0 ? totalScore / maxScore : 1;
    if (ratio >= 0.85) {
      feedbackTone = 'Thorough Timeline Planner';
    } else if (ratio >= 0.55) {
      feedbackTone = 'Careful Learner — Review Rule Caveats';
    } else {
      feedbackTone = 'Exploratory Run — Try Another Branch';
    }
  }

  return {
    totalScore,
    maxScore,
    feedbackTone,
    hintsUsed: Number(sessionState.hintsUsed || 0),
    interpretation: {
      score: interpScore,
      maxScore: interpMax,
      carefulCount: interpCarefulCount,
      totalQuestions: interpretations.length,
      results: interpResults,
    },
    calculation: {
      score: calcScore,
      maxScore: calcMax,
      verified: calcPassed,
      dueDate: sessionState.calculatedResult?.dueDate || null,
      ruleId: sessionState.calculatedResult?.citation?.ruleId || null,
    },
    branching: branchEval,
    checklist: {
      items: checklist,
      completedCount: checklistDoneCount,
      totalCount: checklist.length,
      allComplete: checklist.length > 0 && checklistDoneCount === checklist.length,
    },
    disclaimer: GAME_DISCLAIMER,
  };
}

/**
 * Generates a neutral plain-text timeline & checklist summary for offline/local review.
 */
export function buildTimelineSummaryText(scenario, sessionState = {}, summary = null) {
  const computed = summary || computeChallengeSummary(scenario, sessionState);
  const calc = sessionState.calculatedResult;
  const lines = [
    `SYNTHETIC PRACTICE SUMMARY — ${scenario.title}`,
    `Level: ${LEVELS[scenario.level]?.label || scenario.level}`,
    `Disclaimer: ${GAME_DISCLAIMER}`,
    `Synthetic Notice: ${scenario.fictionalDisclaimer}`,
    '',
    '1. NOTICE DETAILS (FICTIONAL)',
    `- Issuer: ${scenario.notice?.issuer || 'N/A'}`,
    `- Reference: ${scenario.notice?.referenceNumber || 'N/A'}`,
    `- Issued Date: ${scenario.notice?.issuedDate || 'N/A'}`,
    '',
    '2. TIMELINE CALCULATION',
    calc?.ok
      ? `- Rule Used: ${calc.citation.title} (${calc.citation.jurisdiction}, Version ${calc.citation.sourceVersion}, Effective ${calc.citation.effectiveDate})`
      : '- Rule Used: Not yet calculated',
    calc?.ok ? `- Calculated Date: ${calc.dueDate}` : '',
    calc?.nextOpenDay ? `- Next Open Day (if closed): ${calc.nextOpenDay}` : '',
    calc?.isUnverifiedCalculation ? '- WARNING: Illustrative unverified rule used.' : '',
    calc?.isStaleCalculation ? '- WARNING: Rule source is stale and needs re-verification.' : '',
    '',
    '3. BRANCHING DECISIONS TAKEN',
    ...computed.branching.steps.map(
      (s, idx) =>
        `- Step ${idx + 1} (${s.nodeTitle}): "${s.choiceLabel}" -> ${s.outcomeExplain} [Evidence: ${s.evidenceRef}; Source: ${s.ruleCitation}]`
    ),
    '',
    '4. ACTION CHECKLIST',
    ...computed.checklist.items.map(
      (item) =>
        `- [${sessionState.checklistTicks?.[item.id] ? 'x' : ' '}] ${item.label} (${item.evidenceRef || 'General'})`
    ),
  ].filter((line) => line !== '');

  return lines.join('\n');
}

/**
 * Validates a scenario pack definition at build/test/load time.
 * Returns an array of error strings (empty array = valid).
 */
export function validateScenarioPack(pack) {
  const problems = [];
  if (!pack || typeof pack !== 'object') return ['Scenario pack must be an object.'];

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cleanText(pack.slug))) {
    problems.push('slug must be lowercase words joined by hyphens.');
  }
  if (!Number.isInteger(pack.issue) || pack.issue <= 0) {
    problems.push('issue must be a positive integer.');
  }
  if (!LEVELS[pack.level]) {
    problems.push(`level must be one of: ${Object.keys(LEVELS).join(', ')}.`);
  }
  if (!isPlainText(pack.title)) problems.push('title must be non-empty plain text.');
  if (!isPlainText(pack.summary)) problems.push('summary must be non-empty plain text.');
  if (!isPlainText(pack.fictionalDisclaimer)) {
    problems.push('fictionalDisclaimer must clearly state the scenario is fictional.');
  }

  // Validate notice
  const notice = pack.notice;
  if (!notice || typeof notice !== 'object') {
    problems.push('notice object is required.');
  } else {
    if (!isPlainText(notice.issuer)) problems.push('notice.issuer is required.');
    if (!isPlainText(notice.title)) problems.push('notice.title is required.');
    if (!isPlainText(notice.referenceNumber)) problems.push('notice.referenceNumber is required.');
    if (!parseIsoDate(notice.issuedDate)) problems.push('notice.issuedDate must be YYYY-MM-DD.');
    if (!isPlainText(notice.plainLanguageSummary)) {
      problems.push('notice.plainLanguageSummary is required.');
    }
    const clauses = Array.isArray(notice.clauses) ? notice.clauses : [];
    if (clauses.length < 2) problems.push('notice.clauses needs at least 2 clauses.');
    const clauseIds = new Set();
    clauses.forEach((c, idx) => {
      if (!cleanText(c?.id) || clauseIds.has(c.id)) {
        problems.push(`notice.clauses[${idx}] needs a unique id.`);
      }
      clauseIds.add(c?.id);
      if (!isPlainText(c?.label)) problems.push(`notice.clauses[${idx}] needs a label.`);
      if (!isPlainText(c?.text)) problems.push(`notice.clauses[${idx}] needs text.`);
      if (!isPlainText(c?.plainLanguageText)) {
        problems.push(`notice.clauses[${idx}] needs plainLanguageText.`);
      }
    });
  }

  // Validate rules
  const rules = Array.isArray(pack.rules) ? pack.rules : [];
  if (rules.length === 0) problems.push('rules needs at least 1 jurisdiction rule.');
  const ruleIds = new Set();
  let hasVerifiedRule = false;
  rules.forEach((r, idx) => {
    if (!cleanText(r?.id) || ruleIds.has(r.id)) {
      problems.push(`rules[${idx}] needs a unique id.`);
    }
    ruleIds.add(r?.id);
    if (!isPlainText(r?.title)) problems.push(`rules[${idx}] needs a title.`);
    if (!isPlainText(r?.jurisdiction)) problems.push(`rules[${idx}] needs a jurisdiction.`);
    if (!isPlainText(r?.sourceVersion)) problems.push(`rules[${idx}] needs a sourceVersion.`);
    if (!isPlainText(r?.citation)) problems.push(`rules[${idx}] needs a citation.`);
    if (!VERIFICATION_STATUSES.includes(r?.verificationStatus)) {
      problems.push(`rules[${idx}].verificationStatus must be verified, stale, or unverified.`);
    }
    if (r?.verificationStatus === 'verified') {
      hasVerifiedRule = true;
      if (!parseIsoDate(r?.effectiveDate)) {
        problems.push(`rules[${idx}] (verified) needs effectiveDate as YYYY-MM-DD.`);
      }
      if (!parseIsoDate(r?.lastVerifiedDate)) {
        problems.push(`rules[${idx}] (verified) needs lastVerifiedDate as YYYY-MM-DD.`);
      }
      if (!isOfficialHttpsUrl(r?.sourceUrl)) {
        problems.push(`rules[${idx}] (verified) needs an https gov.in or nic.in sourceUrl.`);
      }
    }
  });
  if (!hasVerifiedRule) {
    problems.push('Scenario must include at least one verified jurisdiction rule.');
  }

  // Validate interpretations
  const interps = Array.isArray(pack.interpretations) ? pack.interpretations : [];
  if (interps.length < 2) problems.push('interpretations needs at least 2 questions.');
  interps.forEach((q, idx) => {
    if (!cleanText(q?.id)) problems.push(`interpretations[${idx}] needs an id.`);
    if (!isPlainText(q?.prompt)) problems.push(`interpretations[${idx}] needs a prompt.`);
    const opts = Array.isArray(q?.options) ? q.options : [];
    if (opts.length < 2) problems.push(`interpretations[${idx}] needs at least 2 options.`);
    if (!opts.some((o) => o.isCareful)) {
      problems.push(`interpretations[${idx}] needs at least one careful option.`);
    }
    opts.forEach((o, oIdx) => {
      if (!isPlainText(o?.outcomeExplain)) {
        problems.push(`interpretations[${idx}].options[${oIdx}] needs outcomeExplain.`);
      }
      if (!isPlainText(o?.evidenceRef)) {
        problems.push(`interpretations[${idx}].options[${oIdx}] needs evidenceRef.`);
      }
      if (!isPlainText(o?.ruleCitation)) {
        problems.push(`interpretations[${idx}].options[${oIdx}] needs ruleCitation.`);
      }
    });
  });

  // Validate calculationChallenge
  const calc = pack.calculationChallenge;
  if (!calc || typeof calc !== 'object') {
    problems.push('calculationChallenge is required.');
  } else {
    const targetRule = rules.find((r) => r.id === calc.expectedRuleId);
    if (!targetRule) {
      problems.push('calculationChallenge.expectedRuleId must match a rule in pack.rules.');
    } else {
      const checkCalc = calculateNoticeTimeline(targetRule, {
        eventDate: calc.expectedEventDate,
        periodDays: calc.expectedPeriodDays,
        countingMode: calc.expectedCountingMode,
        excludedGapDays: calc.expectedExcludedGapDays || 0,
        holidays: calc.expectedHolidays || [],
        allowUnverifiedPreview: true,
        referenceDate: targetRule.lastVerifiedDate || '2026-12-10',
      });
      if (!checkCalc.ok || checkCalc.dueDate !== calc.expectedDueDate) {
        problems.push('calculationChallenge.expectedDueDate does not match deterministic calculation.');
      }
    }
  }

  // Validate branching DAG & reachability
  const branching = pack.branching;
  if (!branching || !branching.nodes || !branching.nodes[branching.startNodeId]) {
    problems.push('branching requires a valid startNodeId inside branching.nodes.');
  } else {
    const terminals = new Set();
    const visit = (nodeId, trail = new Set()) => {
      if (trail.has(nodeId)) {
        problems.push(`branching contains a cycle at node "${nodeId}".`);
        return;
      }
      const node = branching.nodes[nodeId];
      if (!node) {
        problems.push(`branching references missing node "${nodeId}".`);
        return;
      }
      if (!isPlainText(node.title) || !isPlainText(node.situation)) {
        problems.push(`branching node "${nodeId}" needs title and situation.`);
      }
      if (node.terminal) {
        terminals.add(nodeId);
        if (!isPlainText(node.outcomeSummary)) {
          problems.push(`terminal node "${nodeId}" needs outcomeSummary.`);
        }
        return;
      }
      const choices = Array.isArray(node.choices) ? node.choices : [];
      if (choices.length < 2) {
        problems.push(`non-terminal node "${nodeId}" needs at least 2 choices.`);
      }
      const nextTrail = new Set(trail);
      nextTrail.add(nodeId);
      choices.forEach((c, cIdx) => {
        if (!isPlainText(c?.label) || !isPlainText(c?.outcomeExplain)) {
          problems.push(`node "${nodeId}" choice ${cIdx + 1} needs label and outcomeExplain.`);
        }
        if (!isPlainText(c?.evidenceRef) || !isPlainText(c?.ruleCitation)) {
          problems.push(`node "${nodeId}" choice ${cIdx + 1} needs evidenceRef and ruleCitation.`);
        }
        visit(c.nextNodeId, nextTrail);
      });
    };
    visit(branching.startNodeId);
    if (terminals.size < 2) {
      problems.push('branching must have at least 2 reachable terminal outcomes.');
    }
  }

  // Validate checklistTemplates
  const checklist = Array.isArray(pack.checklistTemplates) ? pack.checklistTemplates : [];
  if (checklist.length < 3) {
    problems.push('checklistTemplates needs at least 3 items.');
  }
  checklist.forEach((item, idx) => {
    if (!cleanText(item?.id) || !isPlainText(item?.label)) {
      problems.push(`checklistTemplates[${idx}] needs id and label.`);
    }
  });

  // Guardrails across entire serialized pack
  const serialized = JSON.stringify(pack);
  OVERCLAIM_PATTERNS.forEach((re) => {
    if (re.test(serialized)) {
      problems.push(`Scenario contains disallowed over-claim matching ${re}.`);
    }
  });
  PROHIBITED_REQUEST_PATTERNS.forEach((re) => {
    if (re.test(serialized)) {
      problems.push(`Scenario requests real PII/credentials/financial data matching ${re}.`);
    }
  });

  return problems;
}

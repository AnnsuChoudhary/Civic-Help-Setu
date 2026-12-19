/**
 * Pure deterministic game engine for Digital Public Service Reliability Quest (#3558).
 *
 * Responsibilities:
 * - Clue inspection & progressive tiered hints (untimed, non-competitive)
 * - Deterministic root-cause diagnosis & evidence-citation evaluation
 * - Branching safe-action resolution & reasoning feedback
 * - Safe retry & official support path readiness evaluation
 * - Full debrief & transparent decision log generation
 * - PII/credential input scanner (blocks Aadhaar, PAN, OTP, password, bank/UPI, JWT)
 * - Plain-language selector & localisation-ready UI translator catalog
 * - UI view state resolver (loading, empty, error, unavailable, offline, ready)
 */

import {
  FAILURE_CATEGORIES,
  NON_COMPETITIVE_NOTICE,
  SCORING_RUBRIC_V1,
  SYNTHETIC_CONTENT_NOTICE,
  evaluateSourceFreshness,
} from './serviceReliabilitySchemas.js';

export const QUEST_STAGES = Object.freeze([
  { key: 'inspect', label: '1. Inspect Clues', plainLabel: '1. Check Clues' },
  { key: 'diagnose', label: '2. Diagnose Cause', plainLabel: '2. Pick the Cause' },
  { key: 'action', label: '3. Safe Next Step', plainLabel: '3. Pick Safe Action' },
  { key: 'support', label: '4. Retry & Support', plainLabel: '4. Retry & Help' },
  { key: 'debrief', label: '5. Learning Debrief', plainLabel: '5. Review & Learn' },
]);

export const UI_CATALOG = Object.freeze({
  en: {
    pageTitle: 'Digital Public Service Reliability Quest',
    pageSubtitle:
      'Practice diagnosing why a fictional online service failed — browser, network, portal outage, missing field, or backend status — and choose safe retries and official help paths.',
    backToLearn: 'All Civic Learning Tools',
    syntheticBadge: 'Synthetic Practice Only',
    untimedBadge: 'Untimed Mode',
    offlineBannerTitle: 'You are currently offline.',
    offlineBannerBody:
      'All fictional diagnostic levels remain playable offline using local data. External reference links may not open until you reconnect.',
    plainModeOn: 'Plain language: On',
    plainModeOff: 'Plain language: Off',
    hintButton: 'Show Hint',
    allHintsShown: 'All hints shown for this stage',
    restartLevel: 'Restart Level',
    resumeTitle: 'Resume saved practice?',
    resumeAction: 'Resume Saved Run',
    startFreshAction: 'Start Fresh',
    consentTitle: 'Optional local progress saving',
    consentEnable: 'Allow Local Saving',
    consentRevoke: 'Delete Progress & Revoke Consent',
    resetLevelSaved: 'Reset This Level',
    emptyTitle: 'No diagnostic scenarios available',
    emptyMessage: 'There are currently no practice levels loaded for this quest.',
    errorTitle: 'Unable to load diagnostic quest',
    unavailableTitle: 'Scenario unavailable',
    unavailableMessage: 'That practice scenario could not be found or is temporarily unavailable.',
    loadingTitle: 'Loading diagnostic quest',
    loadingMessage: 'Preparing synthetic service failure scenarios...',
    staleWarningTitle: 'Unverified or outdated reference flagged',
  },
});

const SENSITIVE_INPUT_PATTERNS = [
  { id: 'AADHAAR', label: '12-digit Aadhaar-like number', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { id: 'PAN', label: 'PAN-like identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { id: 'OTP', label: 'OTP or verification code', regex: /\b(?:otp|one[\s-]?time[\s-]?password|verification\s*code)\b[^0-9]{0,12}\d{4,8}\b/i },
  { id: 'PASSWORD', label: 'Password or secret key assignment', regex: /\b(?:password|passcode|pin|secret[\s_]?key|auth[\s_]?token)\b\s*[:=]\s*\S+/i },
  { id: 'IFSC', label: 'Bank IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { id: 'UPI_ID', label: 'UPI handle', regex: /\b[a-zA-Z0-9._-]{2,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|paytm|upi|apl)\b/i },
  { id: 'CARD_NUMBER', label: '13-19 digit bank/card number', regex: /\b(?:\d[ -]?){13,19}\b/ },
  { id: 'JWT', label: 'Authentication token (JWT)', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/ },
  { id: 'PRIVATE_KEY', label: 'Private key block', regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i },
];

/**
 * Localisation-ready translator with English fallback.
 */
export function createQuestTranslator(language = 'en', catalog = UI_CATALOG) {
  const dict = catalog[language] || catalog.en;
  const fallbackDict = catalog.en || {};
  return function translate(key, fallback = '') {
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    if (Object.prototype.hasOwnProperty.call(fallbackDict, key)) return fallbackDict[key];
    return fallback || key;
  };
}

/**
 * Picks plain-language or standard phrasing cleanly.
 */
export function selectPlainOrStandard(standard, plain, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plain === 'string' && plain.trim().length > 0) return plain;
  return standard || plain || '';
}

/**
 * Scans free-text input for accidental sensitive/personal/credential details.
 */
export function detectSensitiveInput(text) {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return { hasSensitiveData: false, matches: [] };
  }
  const matches = [];
  for (const pattern of SENSITIVE_INPUT_PATTERNS) {
    if (pattern.regex.test(text)) {
      matches.push({ id: pattern.id, label: pattern.label });
    }
  }
  return {
    hasSensitiveData: matches.length > 0,
    matches,
  };
}

/**
 * Builds a clean initial run state for a level.
 */
export function createInitialRunState() {
  return {
    stageIndex: 0,
    inspectedClueIds: [],
    selectedCategory: '',
    citedEvidenceIds: [],
    diagnosisChecked: false,
    branchOptionId: '',
    branchChecked: false,
    selectedRetryId: '',
    selectedSupportId: '',
    safetyChecklistIds: [],
    supportChecked: false,
    revealedHintIds: [],
    completed: false,
    lastScore: null,
    learnerNote: '',
  };
}

/**
 * Resolves the UI view state deterministically across loading, empty, error, unavailable, and ready.
 * Offline status is returned separately so cached synthetic levels stay playable offline while clearly announced.
 */
export function resolveQuestViewState({
  statusOverride = null,
  isOnline = true,
  scenarios = [],
  validationSummary = { valid: true, errors: [] },
  activeScenario = null,
  scenarioId = '',
} = {}) {
  const isOffline = !isOnline;

  if (statusOverride === 'loading') {
    return { view: 'loading', isOffline, reason: 'EXPLICIT_LOADING' };
  }
  if (statusOverride === 'error') {
    return { view: 'error', isOffline, reason: 'EXPLICIT_ERROR' };
  }
  if (statusOverride === 'empty') {
    return { view: 'empty', isOffline, reason: 'EXPLICIT_EMPTY' };
  }
  if (statusOverride === 'unavailable') {
    return { view: 'unavailable', isOffline, reason: 'EXPLICIT_UNAVAILABLE' };
  }
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { view: 'empty', isOffline, reason: 'NO_SCENARIOS' };
  }
  if (validationSummary && validationSummary.valid === false) {
    return { view: 'error', isOffline, reason: 'SCHEMA_VALIDATION_FAILED' };
  }
  if (scenarioId && !activeScenario) {
    return { view: 'unavailable', isOffline, reason: 'SCENARIO_NOT_FOUND' };
  }
  if (!activeScenario) {
    return { view: 'empty', isOffline, reason: 'NO_ACTIVE_SCENARIO' };
  }
  return { view: 'ready', isOffline, reason: 'READY' };
}

/**
 * Returns hints scoped to a specific stage in tier order.
 */
export function getHintsForStage(scenario, stageKey) {
  if (!scenario || !Array.isArray(scenario.hints)) return [];
  const tierRank = { nudge: 0, evidence_pointer: 1, elimination: 2 };
  return scenario.hints
    .filter((h) => h.stageKey === stageKey)
    .slice()
    .sort((a, b) => (tierRank[a.tier] ?? 9) - (tierRank[b.tier] ?? 9));
}

/**
 * Returns the next unrevealed hint for a stage (or null if all revealed).
 */
export function getNextHint(scenario, stageKey, revealedHintIds = []) {
  const stageHints = getHintsForStage(scenario, stageKey);
  const revealed = new Set(revealedHintIds);
  return stageHints.find((h) => !revealed.has(h.id)) || null;
}

/**
 * Evaluates Stage 1 evidence inspection completeness (informational, non-punitive).
 */
export function evaluateEvidenceInspection(scenario, inspectedClueIds = []) {
  const clues = Array.isArray(scenario?.evidenceClues) ? scenario.evidenceClues : [];
  const inspectedSet = new Set(inspectedClueIds);
  const inspectedCount = clues.filter((c) => inspectedSet.has(c.id)).length;
  const keyEvidenceIds = scenario?.diagnosis?.supportingEvidenceIds || [];
  const inspectedKeyCount = keyEvidenceIds.filter((id) => inspectedSet.has(id)).length;

  return {
    totalClues: clues.length,
    inspectedCount,
    keyEvidenceTotal: keyEvidenceIds.length,
    inspectedKeyCount,
    allKeyEvidenceInspected: keyEvidenceIds.length > 0 && inspectedKeyCount === keyEvidenceIds.length,
    allCluesInspected: clues.length > 0 && inspectedCount === clues.length,
  };
}

/**
 * Deterministic Stage 2 diagnosis and evidence evaluation.
 */
export function evaluateDiagnosis(scenario, selectedCategory, citedEvidenceIds = []) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const maxDiagnosisPoints = rubric.weights.diagnosis;
  const maxEvidencePoints = rubric.weights.evidence;
  const diag = scenario?.diagnosis;

  if (!scenario || !diag) {
    return {
      isComplete: false,
      isCorrect: false,
      diagnosisPoints: 0,
      maxDiagnosisPoints,
      evidencePoints: 0,
      maxEvidencePoints,
      totalPoints: 0,
      maxTotalPoints: maxDiagnosisPoints + maxEvidencePoints,
      supportingCitedIds: [],
      missingEvidenceIds: [],
      irrelevantEvidenceIds: [],
      reasoning: 'Scenario diagnosis rules are unavailable.',
      plainReasoning: 'We could not check this answer right now.',
      evidenceRefs: [],
    };
  }

  const validClueIds = new Set((scenario.evidenceClues || []).map((c) => c.id));
  const supportingSet = new Set(diag.supportingEvidenceIds);
  const uniqueCited = Array.from(new Set((citedEvidenceIds || []).filter((id) => validClueIds.has(id))));

  const isCorrect = selectedCategory === diag.correctCategory;
  const diagnosisPoints = isCorrect ? maxDiagnosisPoints : 0;

  const supportingCitedIds = uniqueCited.filter((id) => supportingSet.has(id));
  const irrelevantEvidenceIds = uniqueCited.filter((id) => !supportingSet.has(id));
  const missingEvidenceIds = diag.supportingEvidenceIds.filter((id) => !uniqueCited.includes(id));

  // Deterministic proportional evidence score, capped at maxEvidencePoints
  const targetCount = Math.max(1, diag.minEvidenceRequired || supportingSet.size);
  const rawRatio = Math.min(1, supportingCitedIds.length / targetCount);
  const evidencePoints = Math.round(rawRatio * maxEvidencePoints);

  const distractor = !isCorrect && selectedCategory ? diag.distractorFeedback?.[selectedCategory] : null;
  const reasoning = isCorrect
    ? diag.correctReasoning
    : distractor?.explanation || 'Review the clues together to separate local browser/network issues from portal or backend states.';
  const plainReasoning = isCorrect
    ? diag.plainCorrectReasoning
    : distractor?.plainExplanation || 'Check the clues again. One detail points away from that choice.';

  return {
    isComplete: Boolean(selectedCategory),
    isCorrect,
    selectedCategory: selectedCategory || '',
    correctCategory: diag.correctCategory,
    diagnosisPoints,
    maxDiagnosisPoints,
    evidencePoints,
    maxEvidencePoints,
    totalPoints: diagnosisPoints + evidencePoints,
    maxTotalPoints: maxDiagnosisPoints + maxEvidencePoints,
    supportingCitedIds,
    missingEvidenceIds,
    irrelevantEvidenceIds,
    reasoning,
    plainReasoning,
    evidenceRefs: isCorrect ? diag.supportingEvidenceIds : distractor?.whyNotClueIds || diag.supportingEvidenceIds,
  };
}

/**
 * Deterministically selects the Stage 3 branching node based on Stage 2 diagnosis outcome.
 */
export function resolveBranchNode(scenario, diagnosisResult) {
  const rules = Array.isArray(scenario?.branchRules) ? scenario.branchRules : [];
  if (rules.length === 0) return null;

  if (diagnosisResult?.isCorrect) {
    const exactBranch = rules.find((r) => r?.condition?.type === 'correct_diagnosis');
    if (exactBranch) return exactBranch;
  }

  if (diagnosisResult?.selectedCategory && !diagnosisResult?.isCorrect) {
    const misdiagBranch = rules.find(
      (r) =>
        r?.condition?.type === 'misdiagnosis_category' &&
        Array.isArray(r.condition.categories) &&
        r.condition.categories.includes(diagnosisResult.selectedCategory)
    );
    if (misdiagBranch) return misdiagBranch;
  }

  return rules.find((r) => r?.condition?.type === 'default') || rules[0];
}

/**
 * Evaluates Stage 3 branching safe-action choice.
 */
export function evaluateBranchAction(scenario, branchNode, selectedOptionId) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const maxPoints = rubric.weights.branchAction;
  if (!branchNode || !Array.isArray(branchNode.options)) {
    return {
      isComplete: false,
      isSafe: false,
      points: 0,
      maxPoints,
      outcomeTitle: 'Branch unavailable',
      plainOutcomeTitle: 'Step unavailable',
      reasoning: 'No branching options are configured for this state.',
      plainReasoning: 'No options are available for this step.',
      evidenceIds: [],
      safeRetrySteps: [],
      risksAvoided: [],
    };
  }

  const chosen = branchNode.options.find((o) => o.id === selectedOptionId) || null;
  if (!chosen) {
    return {
      isComplete: false,
      isSafe: false,
      points: 0,
      maxPoints,
      branchId: branchNode.id,
      selectedOptionId: '',
      outcomeTitle: '',
      plainOutcomeTitle: '',
      reasoning: 'Choose one action to review its evidence and safety outcome.',
      plainReasoning: 'Pick one action to see what happens.',
      evidenceIds: [],
      safeRetrySteps: [],
      risksAvoided: [],
    };
  }

  return {
    isComplete: true,
    isSafe: chosen.isSafe === true,
    points: Math.min(maxPoints, Math.max(0, Number(chosen.points) || 0)),
    maxPoints,
    branchId: branchNode.id,
    selectedOptionId: chosen.id,
    selectedLabel: chosen.label,
    outcomeTitle: chosen.outcomeTitle || (chosen.isSafe ? 'Safe choice' : 'Risky shortcut'),
    plainOutcomeTitle: chosen.plainOutcomeTitle || chosen.outcomeTitle || '',
    reasoning: chosen.reasoning,
    plainReasoning: chosen.plainReasoning,
    evidenceIds: Array.isArray(chosen.evidenceIds) ? chosen.evidenceIds : [],
    safeRetrySteps: Array.isArray(chosen.safeRetrySteps) ? chosen.safeRetrySteps : [],
    risksAvoided: Array.isArray(chosen.risksAvoided) ? chosen.risksAvoided : [],
  };
}

/**
 * Evaluates Stage 4 safe retry strategy, official support path, and safety checklist.
 */
export function evaluateSupportReadiness(
  scenario,
  selectedRetryId,
  selectedSupportId,
  safetyChecklistIds = []
) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const maxPoints = rubric.weights.supportReadiness;
  const stage = scenario?.supportStage;

  if (!stage) {
    return {
      isComplete: false,
      points: 0,
      maxPoints,
      retryEvaluation: null,
      supportEvaluation: null,
      checklistCompletedCount: 0,
      requiredChecklistTotal: 0,
      missingChecklistIds: [],
    };
  }

  const retryOpt = (stage.retryOptions || []).find((o) => o.id === selectedRetryId) || null;
  const supportOpt = (stage.supportPaths || []).find((o) => o.id === selectedSupportId) || null;
  const requiredItems = (stage.safetyChecklist || []).filter((item) => item.requiredForSafePractice);
  const checkedSet = new Set(safetyChecklistIds || []);
  const missingChecklistIds = requiredItems.filter((item) => !checkedSet.has(item.id)).map((item) => item.id);
  const checklistCompletedCount = requiredItems.length - missingChecklistIds.length;

  const retryScore = retryOpt ? Number(retryOpt.score) || 0 : 0;
  const supportScore = supportOpt ? Number(supportOpt.score) || 0 : 0;
  const checklistScore =
    requiredItems.length > 0 ? Math.round((checklistCompletedCount / requiredItems.length) * 5) : 5;

  const totalPoints = Math.min(maxPoints, retryScore + supportScore + checklistScore);

  return {
    isComplete: Boolean(retryOpt && supportOpt),
    points: totalPoints,
    maxPoints,
    retryEvaluation: retryOpt
      ? {
          id: retryOpt.id,
          label: retryOpt.label,
          plainLabel: retryOpt.plainLabel,
          isSafe: retryOpt.isSafe === true,
          score: retryScore,
          reasoning: retryOpt.reasoning,
          plainReasoning: retryOpt.plainReasoning,
        }
      : null,
    supportEvaluation: supportOpt
      ? {
          id: supportOpt.id,
          label: supportOpt.label,
          plainLabel: supportOpt.plainLabel,
          isOfficialChannel: supportOpt.isOfficialChannel === true,
          score: supportScore,
          reasoning: supportOpt.reasoning,
          plainReasoning: supportOpt.plainReasoning,
          expectedResponseWindow: supportOpt.expectedResponseWindow || '',
          note: supportOpt.note || '',
        }
      : null,
    checklistCompletedCount,
    requiredChecklistTotal: requiredItems.length,
    missingChecklistIds,
  };
}

/**
 * Generates a PII-free synthetic diagnostic summary players can copy for practice or learn how to write safe helpdesk notes.
 */
export function buildSyntheticDiagnosticSummary(scenario, runState) {
  if (!scenario) return '';
  const safeState = runState || createInitialRunState();
  const catMeta = FAILURE_CATEGORIES[safeState.selectedCategory];
  const inspected = Array.isArray(safeState.inspectedClueIds) && safeState.inspectedClueIds.length > 0
    ? safeState.inspectedClueIds.join(', ')
    : 'none selected';
  const cited = Array.isArray(safeState.citedEvidenceIds) && safeState.citedEvidenceIds.length > 0
    ? safeState.citedEvidenceIds.join(', ')
    : 'none cited';

  const summary = [
    '--- SYNTHETIC PRACTICE DIAGNOSTIC SUMMARY (NOT A REAL TICKET) ---',
    `Scenario: ${scenario.title} (Level ${scenario.level.levelNumber})`,
    `Fictional Portal: ${scenario.fictionalPortal}`,
    `Practice Reference Code: ${scenario.syntheticCaseRef}`,
    `Suspected Failure Type: ${catMeta ? catMeta.label : 'not yet selected'}`,
    `Clues Inspected: ${inspected}`,
    `Clues Cited: ${cited}`,
    'Personal Data Included: NONE (never include Aadhaar, bank details, passwords, or OTPs)',
  ].join('\n');

  return summary;
}

/**
 * Produces the complete untimed, non-competitive learning debrief & transparent decision log.
 */
export function computeQuestDebrief(scenario, runState, referenceDate = new Date()) {
  const safeState = runState || createInitialRunState();
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const inspection = evaluateEvidenceInspection(scenario, safeState.inspectedClueIds);
  const diagnosis = evaluateDiagnosis(scenario, safeState.selectedCategory, safeState.citedEvidenceIds);
  const branchNode = resolveBranchNode(scenario, diagnosis);
  const branchAction = evaluateBranchAction(scenario, branchNode, safeState.branchOptionId);
  const supportReadiness = evaluateSupportReadiness(
    scenario,
    safeState.selectedRetryId,
    safeState.selectedSupportId,
    safeState.safetyChecklistIds
  );

  const totalScore = diagnosis.totalPoints + branchAction.points + supportReadiness.points;
  const maxTotal = rubric.maxTotal;
  const correctCategoryMeta = FAILURE_CATEGORIES[scenario?.diagnosis?.correctCategory] || null;

  const sourceAudit = (scenario?.officialSources || []).map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src, referenceDate),
  }));
  const flaggedSources = sourceAudit.filter((s) => s.freshness.isFlagged);

  const hintsUsedCount = Array.isArray(safeState.revealedHintIds) ? safeState.revealedHintIds.length : 0;

  const decisionLog = [
    {
      stage: 'inspect',
      stageTitle: 'Evidence Inspection',
      decision: `${inspection.inspectedCount}/${inspection.totalClues} clues inspected (${inspection.inspectedKeyCount}/${inspection.keyEvidenceTotal} key clues)`,
      points: null,
      maxPoints: null,
      reasoning: inspection.allKeyEvidenceInspected
        ? 'You checked every key clue before forming your hypothesis.'
        : 'Inspecting all channels (browser, network, form, portal status, backend) helps avoid jumping to the first visible error.',
      evidenceIds: safeState.inspectedClueIds || [],
    },
    {
      stage: 'diagnose',
      stageTitle: 'Root-Cause Diagnosis',
      decision: FAILURE_CATEGORIES[safeState.selectedCategory]?.label || 'No category selected',
      points: diagnosis.diagnosisPoints,
      maxPoints: diagnosis.maxDiagnosisPoints,
      reasoning: diagnosis.reasoning,
      evidenceIds: diagnosis.evidenceRefs,
    },
    {
      stage: 'evidence',
      stageTitle: 'Supporting Evidence Citation',
      decision:
        (safeState.citedEvidenceIds || []).length > 0
          ? `Cited: ${(safeState.citedEvidenceIds || []).join(', ')}`
          : 'No clues cited',
      points: diagnosis.evidencePoints,
      maxPoints: diagnosis.maxEvidencePoints,
      reasoning:
        diagnosis.missingEvidenceIds.length === 0
          ? 'You cited the key evidence supporting the root cause.'
          : `Helpful supporting clue(s) also worth checking: ${diagnosis.missingEvidenceIds.join(', ')}.`,
      evidenceIds: diagnosis.supportingCitedIds.length > 0 ? diagnosis.supportingCitedIds : scenario?.diagnosis?.supportingEvidenceIds || [],
    },
    {
      stage: 'action',
      stageTitle: 'Branching Safe Next Step',
      decision: branchAction.selectedLabel || 'No action selected',
      points: branchAction.points,
      maxPoints: branchAction.maxPoints,
      reasoning: branchAction.reasoning,
      evidenceIds: branchAction.evidenceIds,
    },
    {
      stage: 'support',
      stageTitle: 'Safe Retry & Official Support Readiness',
      decision: [
        supportReadiness.retryEvaluation?.label || 'No retry option',
        supportReadiness.supportEvaluation?.label || 'No support path',
        `${supportReadiness.checklistCompletedCount}/${supportReadiness.requiredChecklistTotal} safety checks`,
      ].join(' • '),
      points: supportReadiness.points,
      maxPoints: supportReadiness.maxPoints,
      reasoning:
        supportReadiness.retryEvaluation?.reasoning ||
        'Combine a safe, non-duplicating retry strategy with official helpdesk channels and zero personal data leakage.',
      evidenceIds: scenario?.diagnosis?.supportingEvidenceIds || [],
    },
  ];

  const learningTakeaways = [];
  if (!diagnosis.isCorrect) {
    learningTakeaways.push(
      `Re-check the difference between ${FAILURE_CATEGORIES[safeState.selectedCategory]?.label || 'your guess'} and ${correctCategoryMeta?.label || 'the primary cause'}.`
    );
  }
  if (diagnosis.missingEvidenceIds.length > 0) {
    learningTakeaways.push(
      `Look closely at clue(s) ${diagnosis.missingEvidenceIds.join(', ')} — combining two independent signals makes diagnosis much more reliable.`
    );
  }
  if (!branchAction.isSafe) {
    learningTakeaways.push(
      'Pause before retrying or sharing details: avoiding duplicate submissions and unofficial links protects your application.'
    );
  }
  if (supportReadiness.missingChecklistIds.length > 0) {
    learningTakeaways.push(
      'Review the pre-support safety checklist so you keep only non-personal reference codes and never share OTPs, passwords, or Aadhaar.'
    );
  }
  if (learningTakeaways.length === 0) {
    learningTakeaways.push(
      'Strong structured troubleshooting! You matched the symptoms to the right layer, backed it with evidence, and picked safe retry and support paths.'
    );
  }

  return {
    rubricVersion: rubric.version,
    scoringMode: rubric.mode,
    nonCompetitive: true,
    totalScore,
    maxTotal,
    hintsUsedCount,
    hintPolicyNote: 'Untimed practice mode: hints never reduce your learning points.',
    diagnosis,
    branchNode,
    branchAction,
    supportReadiness,
    inspection,
    correctCategoryMeta,
    safeRetryPlan: correctCategoryMeta?.defaultSafeRetry || [],
    neverDoList: correctCategoryMeta?.defaultNeverDo || [],
    officialSupportPath: correctCategoryMeta?.defaultSupportPath || '',
    sourceAudit,
    flaggedSourceCount: flaggedSources.length,
    decisionLog,
    learningTakeaways,
    nonDeterminationNotice: rubric.nonDeterminationNotice,
    nonCompetitiveNotice: NON_COMPETITIVE_NOTICE,
    syntheticNotice: SYNTHETIC_CONTENT_NOTICE,
  };
}

/**
 * Summarizes overall learner progress across the level pack (non-competitive).
 */
export function computeOverallProgress(scenarios = [], savedLevelsMap = {}) {
  const levels = Array.isArray(scenarios) ? scenarios : [];
  let completedCount = 0;
  let inProgressCount = 0;
  const byId = {};

  levels.forEach((scenario) => {
    const saved = savedLevelsMap?.[scenario.id];
    let status = 'not_started';
    if (saved?.completed) {
      status = 'completed';
      completedCount += 1;
    } else if (
      saved &&
      (saved.stageIndex > 0 ||
        (saved.inspectedClueIds || []).length > 0 ||
        Boolean(saved.selectedCategory))
    ) {
      status = 'in_progress';
      inProgressCount += 1;
    }
    byId[scenario.id] = {
      status,
      stageIndex: saved?.stageIndex ?? 0,
      savedAt: saved?.savedAt ?? null,
    };
  });

  return {
    totalLevels: levels.length,
    completedCount,
    inProgressCount,
    notStartedCount: Math.max(0, levels.length - completedCount - inProgressCount),
    byId,
  };
}

/**
 * Pure deterministic game engine for Public Meeting Minutes Reconstruction Game (#3555).
 *
 * Responsibilities:
 * - Record inspection & progressive tiered hints (untimed, zero hint penalty)
 * - Deterministic decision/pending reconstruction & supporting-record citation scoring
 * - Branching follow-up rule resolution based on learner's reconstructed items
 * - Record verification & provenance readiness scoring
 * - Full debrief & non-personal audit summary generation
 * - Sensitive input scanner (blocks Aadhaar, PAN, OTP, password, bank/UPI, JWT, private keys)
 * - Plain-language selector & localisation-ready UI catalog
 * - Deterministic view-state resolver (loading, empty, error, unavailable, offline, ready)
 */

import {
  NON_COMPETITIVE_NOTICE,
  OUTCOME_STATUSES,
  RECORD_TYPES,
  SCORING_RUBRIC_V1,
  SYNTHETIC_CONTENT_NOTICE,
  evaluateSourceFreshness,
} from './meetingMinutesSchemas.js';

export const GAME_STAGES = Object.freeze([
  { key: 'records', label: '1. Inspect Records', plainLabel: '1. Read Records' },
  { key: 'reconstruct', label: '2. Reconstruct Decisions', plainLabel: '2. Sort Decided vs Pending' },
  { key: 'branch', label: '3. Follow-Up Branch', plainLabel: '3. Pick Next Step' },
  { key: 'verify', label: '4. Verify & Provenance', plainLabel: '4. Check Sources' },
  { key: 'debrief', label: '5. Learning Debrief', plainLabel: '5. Review & Learn' },
]);

export const UI_CATALOG = Object.freeze({
  en: {
    pageTitle: 'Public Meeting Minutes Reconstruction Game',
    pageSubtitle:
      'Examine fictional agendas, attendance sheets, resolutions, and action-taken reports to recover what was decided, what remains pending, and which official record proves each conclusion.',
    backToLearn: 'All Civic Learning Tools',
    syntheticBadge: 'Synthetic Practice Only',
    untimedBadge: 'Untimed Mode',
    offlineBannerTitle: 'You are currently offline.',
    offlineBannerBody:
      'All fictional meeting reconstruction levels remain playable offline using local scenario data. External source links may not open until you reconnect.',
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
    emptyTitle: 'No meeting reconstruction levels available',
    emptyMessage: 'There are currently no synthetic meeting scenarios loaded.',
    errorTitle: 'Unable to load meeting reconstruction game',
    unavailableTitle: 'Scenario unavailable',
    unavailableMessage: 'That meeting reconstruction level could not be found or is temporarily unavailable.',
    loadingTitle: 'Loading meeting reconstruction game',
    loadingMessage: 'Preparing synthetic agendas, attendance sheets, resolutions, and action-taken reports...',
    staleWarningTitle: 'Unverified or outdated source flagged',
  },
  hi: {
    pageTitle: 'सार्वजनिक बैठक कार्यवृत्त पुनर्निर्माण खेल',
    pageSubtitle:
      'काल्पनिक कार्यसूची, उपस्थिति पत्रक, प्रस्ताव और कार्यवाही रिपोर्ट देखकर तय करें कि क्या निर्णय हुआ, क्या लंबित है और किस दस्तावेज़ से इसकी पुष्टि होती है।',
    backToLearn: 'सभी नागरिक शिक्षण उपकरण',
    syntheticBadge: 'केवल काल्पनिक अभ्यास',
    untimedBadge: 'बिना समय सीमा मोड',
    offlineBannerTitle: 'आप अभी ऑफ़लाइन हैं।',
    offlineBannerBody:
      'सभी काल्पनिक स्तर स्थानीय डेटा के साथ ऑफ़लाइन खेले जा सकते हैं। बाहरी लिंक इंटरनेट जुड़ने पर ही खुलेंगे।',
    plainModeOn: 'सरल भाषा: चालू',
    plainModeOff: 'सरल भाषा: बंद',
    hintButton: 'संकेत देखें',
    allHintsShown: 'इस चरण के सभी संकेत दिखाए जा चुके हैं',
    restartLevel: 'स्तर पुनः शुरू करें',
    resumeTitle: 'सहेजा गया अभ्यास जारी रखें?',
    resumeAction: 'सहेजा अभ्यास जारी रखें',
    startFreshAction: 'नए सिरे से शुरू करें',
    consentTitle: 'वैकल्पिक स्थानीय प्रगति सहेजना',
    consentEnable: 'स्थानीय सहेजना अनुमति दें',
    consentRevoke: 'प्रगति हटाएं और सहमति वापस लें',
    resetLevelSaved: 'यह स्तर रीसेट करें',
    emptyTitle: 'कोई बैठक परिदृश्य उपलब्ध नहीं है',
    emptyMessage: 'वर्तमान में कोई काल्पनिक बैठक स्तर लोड नहीं है।',
    errorTitle: 'बैठक पुनर्निर्माण खेल लोड करने में समस्या',
    unavailableTitle: 'परिदृश्य उपलब्ध नहीं है',
    unavailableMessage: 'मांगा गया स्तर नहीं मिला या अस्थायी रूप से अनुपलब्ध है।',
    loadingTitle: 'बैठक पुनर्निर्माण खेल लोड हो रहा है',
    loadingMessage: 'काल्पनिक कार्यसूची, उपस्थिति और प्रस्ताव तैयार किए जा रहे हैं...',
    staleWarningTitle: 'असत्यापित या पुरानी संदर्भ सामग्री चिह्नित',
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
 * Localisation-ready translator with automatic English fallback.
 */
export function createMinutesTranslator(language = 'en', catalog = UI_CATALOG) {
  const dict = catalog[language] || catalog.en;
  const fallbackDict = catalog.en || {};
  return function translate(key, fallback = '') {
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    if (Object.prototype.hasOwnProperty.call(fallbackDict, key)) return fallbackDict[key];
    return fallback || key;
  };
}

/**
 * Selects plain-language or standard phrasing cleanly.
 */
export function selectPlainOrStandard(standard, plain, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plain === 'string' && plain.trim().length > 0) return plain;
  return standard || plain || '';
}

/**
 * Scans free-text learner notes for accidental sensitive/personal/credential details.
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
 * Creates a clean initial run state for one meeting-minutes level.
 */
export function createInitialRunState() {
  return {
    stageIndex: 0,
    inspectedRecordIds: [],
    itemStatuses: {},
    itemCitations: {},
    reconstructionChecked: false,
    branchOptionId: '',
    branchChecked: false,
    verificationActionId: '',
    checklistIds: [],
    verificationChecked: false,
    revealedHintIds: [],
    completed: false,
    lastScore: null,
    learnerNote: '',
  };
}

/**
 * Resolves the UI view state across loading, error, empty, unavailable, and ready.
 * Offline state is returned separately so cached synthetic levels stay playable offline.
 */
export function resolveMinutesViewState({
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
  if (!validationSummary?.valid) {
    return { view: 'error', isOffline, reason: 'SCHEMA_VALIDATION_FAILED' };
  }
  if (scenarioId && !activeScenario) {
    return { view: 'unavailable', isOffline, reason: 'UNKNOWN_SCENARIO_ID' };
  }
  if (!activeScenario) {
    return { view: 'unavailable', isOffline, reason: 'NO_ACTIVE_SCENARIO' };
  }

  return { view: 'ready', isOffline, reason: 'OK' };
}

/**
 * Returns progressive hints ordered by tier for a given interactive stage.
 */
export function getHintsForStage(scenario, stageKey) {
  if (!scenario || !Array.isArray(scenario.hints)) return [];
  const tierRank = { nudge: 1, evidence_pointer: 2, elimination: 3 };
  return scenario.hints
    .filter((h) => h.stageKey === stageKey)
    .slice()
    .sort((a, b) => (tierRank[a.tier] || 99) - (tierRank[b.tier] || 99));
}

/**
 * Returns the next unrevealed progressive hint for a stage, or null.
 */
export function getNextHint(scenario, stageKey, revealedHintIds = []) {
  const revealed = new Set(revealedHintIds || []);
  return getHintsForStage(scenario, stageKey).find((h) => !revealed.has(h.id)) || null;
}

/**
 * Evaluates Stage 2 reconstruction: decision statuses and cited supporting records.
 */
export function evaluateReconstruction(scenario, itemStatuses = {}, itemCitations = {}) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const maxStatusWeight = rubric.weights.statusClassification;
  const maxCitationWeight = rubric.weights.recordCitation;
  const items = Array.isArray(scenario?.reconstructionItems) ? scenario.reconstructionItems : [];

  if (items.length === 0) {
    return {
      statusScore: 0,
      maxStatusScore: maxStatusWeight,
      citationScore: 0,
      maxCitationScore: maxCitationWeight,
      allStatusesCorrect: false,
      allCitationsExact: false,
      allExact: false,
      itemResults: [],
    };
  }

  const recordMap = new Map((scenario.records || []).map((r) => [r.id, r]));
  let totalStatusRatio = 0;
  let totalCitationRatio = 0;
  let allStatusesCorrect = true;
  let allCitationsExact = true;

  const itemResults = items.map((item) => {
    const chosenStatus = itemStatuses?.[item.id] || '';
    const statusCorrect = chosenStatus === item.correctStatus;
    if (!statusCorrect) allStatusesCorrect = false;
    totalStatusRatio += statusCorrect ? 1 : 0;

    const expectedSet = new Set(item.supportingRecordIds || []);
    const citedList = Array.isArray(itemCitations?.[item.id]) ? itemCitations[item.id] : [];
    const citedSet = new Set(citedList.filter((id) => recordMap.has(id)));

    const matchedIds = [...expectedSet].filter((id) => citedSet.has(id));
    const missingIds = [...expectedSet].filter((id) => !citedSet.has(id));
    const extraIds = [...citedSet].filter((id) => !expectedSet.has(id));

    const exactCitation =
      expectedSet.size > 0 && missingIds.length === 0 && extraIds.length === 0;
    if (!exactCitation) allCitationsExact = false;

    // Proportional credit for partial accurate citations without rewarding random selection of all records.
    let citationRatio = 0;
    if (expectedSet.size > 0) {
      const rawRatio = (matchedIds.length - extraIds.length * 0.5) / expectedSet.size;
      citationRatio = Math.max(0, Math.min(1, rawRatio));
    }
    totalCitationRatio += citationRatio;

    const statusMeta = OUTCOME_STATUSES[item.correctStatus];
    const chosenMeta = OUTCOME_STATUSES[chosenStatus];
    let statusFeedback;
    if (!chosenStatus) {
      statusFeedback = 'Choose Decided, Pending, or Not Adopted for this agenda item.';
    } else if (statusCorrect) {
      statusFeedback = item.explanation;
    } else {
      statusFeedback =
        item.wrongStatusFeedback?.[chosenStatus] ||
        `You selected "${chosenMeta?.label || chosenStatus}", but the records show "${statusMeta?.label || item.correctStatus}". ${item.explanation}`;
    }

    let citationFeedback;
    if (citedSet.size === 0) {
      citationFeedback = 'Link at least one supporting record that proves this outcome.';
    } else if (exactCitation) {
      citationFeedback = `Exact record match (${matchedIds.map((id) => recordMap.get(id)?.recordCode || id).join(', ')}).`;
    } else {
      const parts = [];
      if (missingIds.length > 0) {
        parts.push(
          `Missing key proof: ${missingIds.map((id) => recordMap.get(id)?.recordCode || id).join(', ')}.`
        );
      }
      if (extraIds.length > 0) {
        parts.push(
          `Not directly supporting this item: ${extraIds.map((id) => recordMap.get(id)?.recordCode || id).join(', ')}.`
        );
      }
      citationFeedback = parts.join(' ');
    }

    return {
      itemId: item.id,
      prompt: item.prompt,
      plainPrompt: item.plainPrompt,
      chosenStatus,
      correctStatus: item.correctStatus,
      statusCorrect,
      citedRecordIds: [...citedSet],
      expectedRecordIds: [...expectedSet],
      matchedIds,
      missingIds,
      extraIds,
      exactCitation,
      citationRatio,
      explanation: item.explanation,
      plainExplanation: item.plainExplanation,
      statusFeedback,
      plainStatusFeedback: statusCorrect
        ? item.plainExplanation
        : `${item.wrongStatusFeedback?.[chosenStatus] || statusFeedback}`,
      citationFeedback,
    };
  });

  const statusScore = Math.round((totalStatusRatio / items.length) * maxStatusWeight);
  const citationScore = Math.round((totalCitationRatio / items.length) * maxCitationWeight);

  return {
    statusScore,
    maxStatusScore: maxStatusWeight,
    citationScore,
    maxCitationScore: maxCitationWeight,
    allStatusesCorrect,
    allCitationsExact,
    allExact: allStatusesCorrect && allCitationsExact,
    itemResults,
  };
}

/**
 * Resolves the active Stage 3 branch rule based on Stage 2 reconstruction outcomes.
 */
export function resolveBranchNode(scenario, reconstructionEval) {
  const rules = Array.isArray(scenario?.branchRules) ? scenario.branchRules : [];
  if (rules.length === 0) return null;

  if (reconstructionEval?.allExact) {
    const exactRule = rules.find((r) => r.matchType === 'exact_reconstruction');
    if (exactRule) return exactRule;
  }

  const itemResults = reconstructionEval?.itemResults || [];
  const missedStatusRule = rules.find((r) => {
    if (r.matchType !== 'missed_item_status' || !r.targetItemId) return false;
    const matchItem = itemResults.find((ir) => ir.itemId === r.targetItemId);
    if (!matchItem) return false;
    if (r.chosenStatus) return matchItem.chosenStatus === r.chosenStatus;
    return !matchItem.statusCorrect;
  });
  if (missedStatusRule) return missedStatusRule;

  const wrongCitationRule = rules.find((r) => {
    if (r.matchType !== 'wrong_citation') return false;
    if (r.targetItemId) {
      const matchItem = itemResults.find((ir) => ir.itemId === r.targetItemId);
      return Boolean(matchItem && !matchItem.exactCitation);
    }
    return !reconstructionEval?.allCitationsExact;
  });
  if (wrongCitationRule) return wrongCitationRule;

  return rules.find((r) => r.matchType === 'default') || rules[0];
}

/**
 * Evaluates the learner's Stage 3 branching decision with full reasoning.
 */
export function evaluateBranchAction(branchRule, selectedOptionId) {
  const maxScore = SCORING_RUBRIC_V1.weights.branchAction;
  if (!branchRule) {
    return {
      score: 0,
      maxScore,
      isRecommended: false,
      selectedOption: null,
      recommendedOption: null,
      reasoning: 'No follow-up branch rule configured.',
      plainReasoning: 'No follow-up branch rule configured.',
    };
  }

  const recommendedOption =
    branchRule.options.find((o) => o.isRecommended === true) || null;
  const selectedOption =
    branchRule.options.find((o) => o.id === selectedOptionId) || null;

  if (!selectedOption) {
    return {
      score: 0,
      maxScore,
      isRecommended: false,
      selectedOption: null,
      recommendedOption,
      reasoning: 'Select a follow-up step to view record-based reasoning.',
      plainReasoning: 'Pick a next step to see why it works or fails.',
    };
  }

  const isRecommended = selectedOption.isRecommended === true;
  return {
    score: isRecommended ? maxScore : 0,
    maxScore,
    isRecommended,
    selectedOption,
    recommendedOption,
    reasoning: selectedOption.reasoning,
    plainReasoning: selectedOption.plainReasoning || selectedOption.reasoning,
  };
}

/**
 * Evaluates Stage 4 record verification & source provenance readiness.
 */
export function evaluateVerificationReadiness(
  scenario,
  selectedActionId = '',
  checklistIds = []
) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const maxScore = rubric.weights.verificationReadiness;
  const vStage = scenario?.verificationStage;

  if (!vStage) {
    return {
      score: 0,
      maxScore,
      actionRecommended: false,
      selectedAction: null,
      recommendedAction: null,
      checklistMatches: [],
      checklistMissed: [],
      unsafeSelected: [],
    };
  }

  const actions = Array.isArray(vStage.verificationActions) ? vStage.verificationActions : [];
  const recommendedAction = actions.find((a) => a.isRecommended === true) || null;
  const selectedAction = actions.find((a) => a.id === selectedActionId) || null;
  const actionRecommended = Boolean(selectedAction?.isRecommended);

  const checklist = Array.isArray(vStage.checklist) ? vStage.checklist : [];
  const selectedSet = new Set(checklistIds || []);
  const recommendedItems = checklist.filter((c) => c.isRecommended === true);
  const unsafeItems = checklist.filter((c) => c.isRecommended !== true);

  const checklistMatches = recommendedItems.filter((c) => selectedSet.has(c.id));
  const checklistMissed = recommendedItems.filter((c) => !selectedSet.has(c.id));
  const unsafeSelected = unsafeItems.filter((c) => selectedSet.has(c.id));

  const actionPoints = actionRecommended ? Math.round(maxScore * 0.6) : 0;
  const checklistBudget = maxScore - actionPoints;
  let checklistRatio = 0;
  if (recommendedItems.length > 0) {
    const raw = (checklistMatches.length - unsafeSelected.length * 0.5) / recommendedItems.length;
    checklistRatio = Math.max(0, Math.min(1, raw));
  }
  const checklistPoints = Math.round(checklistRatio * checklistBudget);

  return {
    score: Math.min(maxScore, actionPoints + checklistPoints),
    maxScore,
    actionRecommended,
    selectedAction,
    recommendedAction,
    checklistMatches,
    checklistMissed,
    unsafeSelected,
  };
}

/**
 * Computes the complete deterministic debrief, score breakdown, source audit,
 * and sanitized non-personal record reconstruction summary.
 */
export function computeMinutesDebrief(
  scenario,
  runState,
  referenceDate = new Date()
) {
  const rubric = scenario?.scoringRubric || SCORING_RUBRIC_V1;
  const state = runState || createInitialRunState();

  const reconstruction = evaluateReconstruction(
    scenario,
    state.itemStatuses,
    state.itemCitations
  );
  const branchRule = resolveBranchNode(scenario, reconstruction);
  const branch = evaluateBranchAction(branchRule, state.branchOptionId);
  const verification = evaluateVerificationReadiness(
    scenario,
    state.verificationActionId,
    state.checklistIds
  );

  const totalScore = Math.min(
    rubric.maxTotal,
    reconstruction.statusScore +
      reconstruction.citationScore +
      branch.score +
      verification.score
  );

  const sourceAudit = (scenario?.officialSources || []).map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src, referenceDate),
  }));
  const flaggedSources = sourceAudit.filter((s) => s.freshness.isFlagged);

  const recordMap = new Map((scenario?.records || []).map((r) => [r.id, r]));
  const decidedSummary = (scenario?.reconstructionItems || [])
    .filter((i) => i.correctStatus === 'decided')
    .map((i) => ({
      id: i.id,
      prompt: i.prompt,
      records: i.supportingRecordIds.map((rid) => recordMap.get(rid)?.recordCode || rid),
    }));
  const pendingSummary = (scenario?.reconstructionItems || [])
    .filter((i) => i.correctStatus === 'pending')
    .map((i) => ({
      id: i.id,
      prompt: i.prompt,
      records: i.supportingRecordIds.map((rid) => recordMap.get(rid)?.recordCode || rid),
    }));

  const inspectedCount = (state.inspectedRecordIds || []).length;
  const totalRecords = (scenario?.records || []).length;

  return {
    rubric,
    totalScore,
    maxTotal: rubric.maxTotal,
    hintPenalty: 0,
    hintsUsedCount: (state.revealedHintIds || []).length,
    inspectedCount,
    totalRecords,
    reconstruction,
    branchRule,
    branch,
    verification,
    sourceAudit,
    flaggedSources,
    nonCompetitiveNotice: NON_COMPETITIVE_NOTICE,
    nonDeterminationNotice: rubric.nonDeterminationNotice,
    syntheticNotice: SYNTHETIC_CONTENT_NOTICE,
    auditSummary: {
      syntheticCaseRef: scenario?.syntheticCaseRef || 'DEMO-MIN',
      fictionalBody: scenario?.fictionalBody || 'Fictional Civic Committee',
      jurisdiction: scenario?.jurisdiction || 'Not specified',
      decidedCount: decidedSummary.length,
      pendingCount: pendingSummary.length,
      decidedSummary,
      pendingSummary,
      flaggedSourceCount: flaggedSources.length,
      containsPersonalData: false,
    },
    recordTypesReference: RECORD_TYPES,
  };
}

/**
 * Summarizes learner progress across all loaded scenarios.
 */
export function computeOverallProgress(scenarios = [], levelsMap = {}) {
  const byId = {};
  let completedCount = 0;
  let inProgressCount = 0;

  scenarios.forEach((sc) => {
    const saved = levelsMap?.[sc.id];
    let status = 'not_started';
    if (saved?.completed) {
      status = 'completed';
      completedCount += 1;
    } else if (
      saved &&
      (saved.stageIndex > 0 ||
        (saved.inspectedRecordIds || []).length > 0 ||
        Object.keys(saved.itemStatuses || {}).length > 0)
    ) {
      status = 'in_progress';
      inProgressCount += 1;
    }
    byId[sc.id] = {
      status,
      stageIndex: saved?.stageIndex || 0,
      lastScore: typeof saved?.lastScore === 'number' ? saved.lastScore : null,
    };
  });

  return {
    totalLevels: scenarios.length,
    completedCount,
    inProgressCount,
    byId,
  };
}

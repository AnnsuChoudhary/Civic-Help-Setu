import TRANSLATION_TOURNAMENT_SCENARIOS, {
  CLAUSE_RISK_LABELS,
  HAZARD_CATEGORY_LABELS,
  LEVEL_METADATA,
  TRANSLATION_HAZARD_TYPES,
} from '../data/translationTournamentScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_THRESHOLD_DAYS = 365;

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED_REVIEW: 'guided_review',
});

export const NOT_LIVE_NOTICE =
  'Synthetic training notices only. All municipalities, welfare offices, water authorities, and machine-translated drafts are fictional. Never enter real identity documents (Aadhaar/PAN), passwords, OTPs, or financial details.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational practice only: Tournament points and simulated human-review packets teach translation risk detection. Never treat any score, correction draft, or scenario outcome as a legal determination, eligibility decision, or risk assessment.';

export {
  CLAUSE_RISK_LABELS,
  HAZARD_CATEGORY_LABELS,
  LEVEL_METADATA,
  TRANSLATION_HAZARD_TYPES,
};

const SENSITIVE_NOTE_PATTERNS = [
  { name: 'AADHAAR_OR_12_DIGIT_ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { name: 'PAN_CARD', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*/i },
  {
    name: 'CREDENTIAL_OR_OTP',
    regex: /\b(?:password|passcode|otp|pin|secret_key|auth_token|cvv|ifsc|upi|iban)\b\s*[:=]?\s*\S+/i,
  },
];

export function loadScenarios() {
  return TRANSLATION_TOURNAMENT_SCENARIOS;
}

export function findScenario(slug, scenarios = TRANSLATION_TOURNAMENT_SCENARIOS) {
  if (!slug || !Array.isArray(scenarios)) return null;
  return scenarios.find((sc) => sc.slug === slug) || null;
}

export function getOrderedMainStages(scenario) {
  if (!scenario?.stages) return [];
  return [...scenario.stages]
    .filter((st) => !st.isBranchOnly)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getStageById(scenario, stageId) {
  if (!scenario?.stages || !stageId) return null;
  return scenario.stages.find((st) => st.id === stageId) || null;
}

export function evaluateClausePair(clausePair) {
  if (!clausePair) {
    return {
      id: null,
      hasCorrectionChoices: false,
      isHazardous: false,
      riskStatus: 'unknown',
      verificationStatus: 'unverified',
      needsHumanReview: true,
    };
  }
  const hasCorrectionChoices =
    Array.isArray(clausePair.correctionOptions) && clausePair.correctionOptions.length > 0;
  const isHazardous =
    clausePair.riskStatus === 'critical_inversion' || clausePair.riskStatus === 'high_ambiguity';

  return {
    id: clausePair.id,
    hasCorrectionChoices,
    isHazardous,
    riskStatus: clausePair.riskStatus || 'unverified',
    verificationStatus: clausePair.verificationStatus || 'unverified',
    needsHumanReview: isHazardous || clausePair.verificationStatus !== 'verified',
  };
}

export function computeClauseDiagnostics(scenario) {
  const clauses = Array.isArray(scenario?.clausePairs) ? scenario.clausePairs : [];
  if (clauses.length === 0) {
    return {
      totalClauses: 0,
      criticalInversionCount: 0,
      highAmbiguityCount: 0,
      accurateCount: 0,
      unverifiedCount: 0,
      correctableClauseCount: 0,
      meaningPreservationPct: 0,
      publicationSafe: false,
    };
  }

  let criticalInversionCount = 0;
  let highAmbiguityCount = 0;
  let accurateCount = 0;
  let unverifiedCount = 0;
  let correctableClauseCount = 0;

  for (const clause of clauses) {
    if (clause.riskStatus === 'critical_inversion') criticalInversionCount += 1;
    else if (clause.riskStatus === 'high_ambiguity') highAmbiguityCount += 1;
    else accurateCount += 1;

    if (clause.verificationStatus !== 'verified') unverifiedCount += 1;
    if (Array.isArray(clause.correctionOptions) && clause.correctionOptions.length > 0) {
      correctableClauseCount += 1;
    }
  }

  const meaningPreservationPct = Math.round((accurateCount / clauses.length) * 100);
  const publicationSafe = criticalInversionCount === 0 && highAmbiguityCount === 0 && unverifiedCount === 0;

  return {
    totalClauses: clauses.length,
    criticalInversionCount,
    highAmbiguityCount,
    accurateCount,
    unverifiedCount,
    correctableClauseCount,
    meaningPreservationPct,
    publicationSafe,
  };
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be a non-null object.'] };
  }

  const requiredStrings = [
    'slug',
    'schemaVersion',
    'dataVersion',
    'hazardType',
    'level',
    'sourceLanguage',
    'targetLanguage',
    'title',
    'subtitle',
    'jurisdiction',
    'sourceVersion',
    'effectiveDate',
    'fictionalNotice',
    'summary',
    'problemStatement',
  ];

  for (const field of requiredStrings) {
    if (!scenario[field] || typeof scenario[field] !== 'string' || !scenario[field].trim()) {
      errors.push(`Missing required string field: ${field}`);
    }
  }

  if (scenario.hazardType && !TRANSLATION_HAZARD_TYPES[scenario.hazardType]) {
    errors.push(`Unknown hazardType: ${scenario.hazardType}`);
  }

  if (scenario.level && !LEVEL_METADATA[scenario.level]) {
    errors.push(`Unknown level: ${scenario.level}`);
  }

  if (scenario.effectiveDate && !/^\d{4}-\d{2}-\d{2}$/.test(scenario.effectiveDate)) {
    errors.push('effectiveDate must use YYYY-MM-DD format.');
  }

  if (!Array.isArray(scenario.clausePairs) || scenario.clausePairs.length < 2) {
    errors.push('clausePairs must contain at least two notice clauses for comparison.');
  } else {
    let hasHazardousClauseWithCorrection = false;
    for (const clause of scenario.clausePairs) {
      if (!clause.id || !clause.sourceText || !clause.machineTranslatedText || !clause.backTranslation) {
        errors.push(`Clause "${clause.id || 'unknown'}" missing id, sourceText, machineTranslatedText, or backTranslation.`);
      }
      if (!clause.riskStatus || !CLAUSE_RISK_LABELS[clause.riskStatus]) {
        errors.push(`Clause "${clause.id || 'unknown'}" has invalid riskStatus "${clause.riskStatus}".`);
      }
      if (clause.riskStatus !== 'accurate') {
        if (!Array.isArray(clause.correctionOptions) || clause.correctionOptions.length < 2) {
          errors.push(`Hazardous clause "${clause.id}" must provide at least 2 correctionOptions.`);
        } else {
          const accurateCount = clause.correctionOptions.filter((opt) => opt.isAccurate).length;
          if (accurateCount !== 1) {
            errors.push(`Hazardous clause "${clause.id}" must have exactly 1 accurate correctionOption.`);
          } else {
            hasHazardousClauseWithCorrection = true;
          }
        }
      }
    }
    if (!hasHazardousClauseWithCorrection) {
      errors.push('Scenario must contain at least one hazardous clause with correctionOptions.');
    }
  }

  if (!Array.isArray(scenario.stages) || scenario.stages.length === 0) {
    errors.push('stages must contain at least one gameplay stage.');
  } else {
    const stageIds = new Set(scenario.stages.map((s) => s.id));
    for (const stage of scenario.stages) {
      if (!stage.id || !stage.prompt) {
        errors.push('Stage missing id or prompt.');
      }
      if (!Array.isArray(stage.hints) || stage.hints.length === 0) {
        errors.push(`Stage "${stage.id}" must include at least one hint.`);
      }
      const minOptions = stage.isBranchOnly || stage.stageType === 'correction_builder' ? 1 : 2;
      if (!Array.isArray(stage.options) || stage.options.length < minOptions) {
        errors.push(`Stage "${stage.id}" must include at least ${minOptions} option(s).`);
      } else {
        for (const opt of stage.options) {
          if (!opt.explanation || !opt.citation) {
            errors.push(`Option "${opt.id}" in stage "${stage.id}" must cite evidence and explain outcome.`);
          }
          if (opt.nextStageId !== 'debrief' && !stageIds.has(opt.nextStageId)) {
            errors.push(`Option "${opt.id}" references unknown nextStageId "${opt.nextStageId}".`);
          }
        }
      }
    }
  }

  if (!scenario.debrief?.summary || !Array.isArray(scenario.debrief?.humanReviewProtocol)) {
    errors.push('debrief must include summary and humanReviewProtocol.');
  }

  if (!Array.isArray(scenario.officialReferences) || scenario.officialReferences.length === 0) {
    errors.push('officialReferences must include at least one traceable reference.');
  } else {
    for (const ref of scenario.officialReferences) {
      if (!ref.jurisdiction || !ref.sourceVersion || !ref.effectiveDate || !ref.verificationStatus) {
        errors.push(
          `Reference "${ref.id || 'unknown'}" missing jurisdiction, sourceVersion, effectiveDate, or verificationStatus.`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  const dates = refs
    .filter((r) => r.verificationStatus === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(r.checkedOn || ''))
    .map((r) => r.checkedOn)
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : scenario?.effectiveDate || 'Not verified';
}

export function summarizeSourceHealth(references = [], referenceDate = '2026-12-17') {
  const refTime = Date.parse(`${referenceDate}T00:00:00Z`);
  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;

  const items = references.map((ref) => {
    const checkedTime = Date.parse(`${ref.checkedOn || ''}T00:00:00Z`);
    const daysSinceCheck =
      Number.isFinite(refTime) && Number.isFinite(checkedTime)
        ? Math.floor((refTime - checkedTime) / 86400000)
        : null;
    const isAgedStale =
      ref.verificationStatus === 'verified' && daysSinceCheck !== null && daysSinceCheck > STALE_THRESHOLD_DAYS;
    const effectiveStatus =
      ref.verificationStatus === 'unverified'
        ? 'unverified'
        : ref.verificationStatus === 'stale' || isAgedStale
          ? 'stale'
          : 'verified';

    if (effectiveStatus === 'verified') verifiedCount += 1;
    else if (effectiveStatus === 'stale') staleCount += 1;
    else unverifiedCount += 1;

    return {
      ...ref,
      effectiveStatus,
      daysSinceCheck,
      needsReviewWarning: effectiveStatus !== 'verified',
    };
  });

  return {
    total: items.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    hasStaleWarning: staleCount > 0,
    hasUnverifiedWarning: unverifiedCount > 0,
    items,
  };
}

export function sanitizeReviewerNote(rawText = '') {
  const text = String(rawText ?? '');
  for (const pat of SENSITIVE_NOTE_PATTERNS) {
    if (pat.regex.test(text)) {
      return {
        value: '',
        blocked: true,
        reason:
          'Sensitive pattern detected (ID number, token, OTP, or credential). This practice tool never accepts real personal or security details.',
      };
    }
  }
  const stripped = text.replace(/[<>]/g, '').slice(0, 400);
  return {
    value: stripped,
    blocked: false,
    reason: null,
  };
}

export function evaluateCorrectionStage(
  scenario,
  stage,
  clauseCorrections = {},
  selectedChecklistIds = [],
  rejectedShortcutIds = []
) {
  const correctableClauses = (scenario?.clausePairs || []).filter(
    (c) => Array.isArray(c.correctionOptions) && c.correctionOptions.length > 0
  );
  const checklist = Array.isArray(stage?.humanReviewChecklist) ? stage.humanReviewChecklist : [];
  const shortcuts = Array.isArray(stage?.unsafeShortcutsGuard) ? stage.unsafeShortcutsGuard : [];

  const selectedSet = new Set(Array.isArray(selectedChecklistIds) ? selectedChecklistIds : []);
  const rejectedSet = new Set(Array.isArray(rejectedShortcutIds) ? rejectedShortcutIds : []);

  let accurateCorrections = 0;
  for (const clause of correctableClauses) {
    const chosenId = clauseCorrections?.[clause.id];
    const chosenOpt = clause.correctionOptions.find((o) => o.id === chosenId);
    if (chosenOpt?.isAccurate) accurateCorrections += 1;
  }

  const requiredChecksMet = checklist.filter((i) => i.required && selectedSet.has(i.id)).length;
  const totalRequiredChecks = checklist.filter((i) => i.required).length;

  const shortcutsRejected = shortcuts.filter((g) => g.mustReject && rejectedSet.has(g.id)).length;
  const totalShortcuts = shortcuts.filter((g) => g.mustReject).length;

  const bonusPoints = accurateCorrections * 10 + requiredChecksMet * 5 + shortcutsRejected * 5;
  const allComplete =
    accurateCorrections === correctableClauses.length &&
    requiredChecksMet === totalRequiredChecks &&
    shortcutsRejected === totalShortcuts;

  return {
    accurateCorrections,
    totalCorrectableClauses: correctableClauses.length,
    requiredChecksMet,
    totalRequiredChecks,
    shortcutsRejected,
    totalShortcuts,
    bonusPoints,
    allComplete,
  };
}

function computeMaxCorrectionBonus(scenario, stage) {
  if (!stage || stage.stageType !== 'correction_builder') return 0;
  const correctableCount = (scenario?.clausePairs || []).filter(
    (c) => Array.isArray(c.correctionOptions) && c.correctionOptions.length > 0
  ).length;
  const reqCount = Array.isArray(stage.humanReviewChecklist)
    ? stage.humanReviewChecklist.filter((i) => i.required).length
    : 0;
  const guardCount = Array.isArray(stage.unsafeShortcutsGuard)
    ? stage.unsafeShortcutsGuard.filter((g) => g.mustReject).length
    : 0;
  return correctableCount * 10 + reqCount * 5 + guardCount * 5;
}

export function computeMaxPossibleScore(scenario) {
  if (!Array.isArray(scenario?.stages)) return 0;
  return scenario.stages
    .filter((st) => !st.isBranchOnly)
    .reduce((sum, st) => {
      const bestOption = Math.max(0, ...(st.options || []).map((o) => Number(o.points) || 0));
      const bonus = computeMaxCorrectionBonus(scenario, st);
      return sum + bestOption + bonus;
    }, 0);
}

export function recomputeScore(scenario, sessionState = {}) {
  if (!scenario?.stages) return 0;
  const decisions = sessionState.decisions || {};
  const clauseCorrections = sessionState.clauseCorrections || {};
  const checklistSelections = sessionState.checklistSelections || {};
  const unsafeShortcutFlags = sessionState.unsafeShortcutFlags || {};

  let total = 0;
  for (const [stageId, decision] of Object.entries(decisions)) {
    const stage = getStageById(scenario, stageId);
    const opt = stage?.options?.find((o) => o.id === decision?.optionId);
    if (opt) {
      total += Number(opt.points) || 0;
      if (stage.stageType === 'correction_builder') {
        const evalRes = evaluateCorrectionStage(
          scenario,
          stage,
          clauseCorrections,
          checklistSelections[stageId] || [],
          unsafeShortcutFlags[stageId] || []
        );
        total += evalRes.bonusPoints;
      }
    }
  }
  return total;
}

export function getNonCompetitiveTier(score, maxScore) {
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  if (pct >= 85) {
    return {
      pct,
      label: 'Thorough Translation Reviewer',
      feedback:
        'You caught every meaning-loss hazard, preserved legal safeguards, and compiled a complete packet for human sign-off.',
    };
  }
  if (pct >= 60) {
    return {
      pct,
      label: 'Careful Bilingual Auditor',
      feedback:
        'You identified key translation risks and recovered well through review checks. Revisit any missed clause fixes to strengthen accuracy.',
    };
  }
  return {
    pct,
    label: 'Practising Reviewer',
    feedback:
      'Untimed practice is built for learning! Review each clause pair and citation below to see how modals, negations, and date anchors shift meaning.',
  };
}

export function buildHumanReviewSubmission(scenario, session) {
  if (!scenario || !session) return null;
  const clauseCorrections = session.clauseCorrections || {};
  const proposedChanges = (scenario.clausePairs || [])
    .filter((c) => Array.isArray(c.correctionOptions) && c.correctionOptions.length > 0)
    .map((c) => {
      const selectedId = clauseCorrections[c.id] || null;
      const selectedOption = c.correctionOptions.find((o) => o.id === selectedId) || null;
      return {
        clauseId: c.id,
        clauseRef: c.clauseRef,
        hazardCategory: c.hazardCategory,
        selectedOptionId: selectedId,
        selectedLabel: selectedOption?.label || 'Not selected',
        proposedText: selectedOption?.proposedText || '',
        isAccurate: Boolean(selectedOption?.isAccurate),
      };
    });

  return {
    packetId: `LOCAL-REV-${scenario.slug.toUpperCase().slice(0, 14)}`,
    scenarioSlug: scenario.slug,
    jurisdiction: scenario.jurisdiction,
    sourceVersion: scenario.sourceVersion,
    effectiveDate: scenario.effectiveDate,
    status: 'LOCAL_PRACTICE_QUEUED_FOR_HUMAN_REVIEW',
    isSimulatedLocalOnly: true,
    proposedChanges,
    reviewerNote: session.reviewerNote || '',
    submittedAt: session.submissionTimestamp || new Date().toISOString().slice(0, 10),
  };
}

export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const mainStages = getOrderedMainStages(scenario);
  const firstStageId = mainStages[0]?.id || null;
  const validMode = Object.values(GAME_MODES).includes(mode) ? mode : GAME_MODES.PRACTICE;

  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario?.slug || '',
    mode: validMode,
    currentStageId: firstStageId,
    stageHistory: firstStageId ? [firstStageId] : [],
    decisions: {},
    hintsRevealed: {},
    inspectedClauses: [],
    clauseCorrections: {},
    checklistSelections: {},
    unsafeShortcutFlags: {},
    reviewerNote: '',
    humanReviewPacket: null,
    submissionTimestamp: null,
    completed: false,
    score: 0,
    maxScore: computeMaxPossibleScore(scenario),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function setGameMode(session, mode) {
  if (!session || !Object.values(GAME_MODES).includes(mode)) return session;
  return {
    ...session,
    mode,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function revealHint(session, scenario, stageId) {
  if (!session || !scenario || !stageId) return session;
  const stage = getStageById(scenario, stageId);
  if (!stage || !Array.isArray(stage.hints)) return session;
  const currentCount = Number(session.hintsRevealed?.[stageId]) || 0;
  const nextCount = Math.min(stage.hints.length, currentCount + 1);
  return {
    ...session,
    hintsRevealed: {
      ...(session.hintsRevealed || {}),
      [stageId]: nextCount,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function toggleClauseInspection(session, clauseId) {
  if (!session || !clauseId) return session;
  const existing = Array.isArray(session.inspectedClauses) ? session.inspectedClauses : [];
  const next = existing.includes(clauseId)
    ? existing.filter((id) => id !== clauseId)
    : [...existing, clauseId];
  return {
    ...session,
    inspectedClauses: next,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function selectClauseCorrection(session, scenario, clauseId, optionId) {
  if (!session || !scenario || !clauseId) return session;
  const nextSession = {
    ...session,
    clauseCorrections: {
      ...(session.clauseCorrections || {}),
      [clauseId]: optionId,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  return {
    ...nextSession,
    score: recomputeScore(scenario, nextSession),
  };
}

export function toggleChecklistItem(session, scenario, stageId, itemId) {
  if (!session || !scenario || !stageId || !itemId) return session;
  const current = Array.isArray(session.checklistSelections?.[stageId])
    ? session.checklistSelections[stageId]
    : [];
  const nextList = current.includes(itemId)
    ? current.filter((id) => id !== itemId)
    : [...current, itemId];
  const nextSession = {
    ...session,
    checklistSelections: {
      ...(session.checklistSelections || {}),
      [stageId]: nextList,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  return {
    ...nextSession,
    score: recomputeScore(scenario, nextSession),
  };
}

export function toggleUnsafeShortcutFlag(session, scenario, stageId, guardId) {
  if (!session || !scenario || !stageId || !guardId) return session;
  const current = Array.isArray(session.unsafeShortcutFlags?.[stageId])
    ? session.unsafeShortcutFlags[stageId]
    : [];
  const nextList = current.includes(guardId)
    ? current.filter((id) => id !== guardId)
    : [...current, guardId];
  const nextSession = {
    ...session,
    unsafeShortcutFlags: {
      ...(session.unsafeShortcutFlags || {}),
      [stageId]: nextList,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  return {
    ...nextSession,
    score: recomputeScore(scenario, nextSession),
  };
}

export function updateReviewerNote(session, rawText) {
  if (!session) return { session, blocked: false, reason: null };
  const sanitized = sanitizeReviewerNote(rawText);
  if (sanitized.blocked) {
    return {
      session,
      blocked: true,
      reason: sanitized.reason,
    };
  }
  return {
    session: {
      ...session,
      reviewerNote: sanitized.value,
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    blocked: false,
    reason: null,
  };
}

export function applyStageDecision(session, scenario, stageId, optionId) {
  if (!session || !scenario || !stageId || !optionId) return session;
  const stage = getStageById(scenario, stageId);
  const option = stage?.options?.find((o) => o.id === optionId);
  if (!stage || !option) return session;

  const isSubmissionStage = stage.stageType === 'correction_builder';
  const nextTimestamp = isSubmissionStage
    ? session.submissionTimestamp || new Date().toISOString().slice(0, 10)
    : session.submissionTimestamp;

  const nextSession = {
    ...session,
    decisions: {
      ...(session.decisions || {}),
      [stageId]: {
        optionId: option.id,
        nextStageId: option.nextStageId,
        isRecommended: Boolean(option.isRecommended),
      },
    },
    submissionTimestamp: nextTimestamp,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  const packet = isSubmissionStage
    ? buildHumanReviewSubmission(scenario, nextSession)
    : nextSession.humanReviewPacket;

  return {
    ...nextSession,
    humanReviewPacket: packet,
    score: recomputeScore(scenario, nextSession),
  };
}

export function advanceStage(session, scenario) {
  if (!session || !scenario || !session.currentStageId) return session;
  const currentDecision = session.decisions?.[session.currentStageId];
  if (!currentDecision?.nextStageId) return session;

  const nextTarget = currentDecision.nextStageId;
  if (nextTarget === 'debrief') {
    return {
      ...session,
      currentStageId: 'debrief',
      completed: true,
      score: recomputeScore(scenario, session),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  const targetStage = getStageById(scenario, nextTarget);
  if (!targetStage) return session;

  const history = Array.isArray(session.stageHistory) ? session.stageHistory : [];
  const nextHistory = history.includes(nextTarget) ? history : [...history, nextTarget];

  return {
    ...session,
    currentStageId: nextTarget,
    stageHistory: nextHistory,
    completed: false,
    score: recomputeScore(scenario, session),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function goToPreviousStage(session, scenario) {
  if (!session || !scenario) return session;
  const history = Array.isArray(session.stageHistory) ? session.stageHistory : [];

  if (session.completed || session.currentStageId === 'debrief') {
    const lastStageId = history[history.length - 1] || getOrderedMainStages(scenario)[0]?.id || null;
    return {
      ...session,
      completed: false,
      currentStageId: lastStageId,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  const idx = history.indexOf(session.currentStageId);
  if (idx <= 0) return session;
  return {
    ...session,
    currentStageId: history[idx - 1],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function migrateProgressPayload(rawPayload, scenario) {
  if (!rawPayload || typeof rawPayload !== 'object' || !scenario) {
    return { status: 'empty', session: null, reason: null };
  }
  const base = createSessionState(scenario, rawPayload.mode || GAME_MODES.PRACTICE);
  const validStageIds = new Set([...(scenario.stages || []).map((s) => s.id), 'debrief']);
  const currentStageId = validStageIds.has(rawPayload.currentStageId)
    ? rawPayload.currentStageId
    : base.currentStageId;

  const cleanDecisions = {};
  for (const [stId, dec] of Object.entries(rawPayload.decisions || {})) {
    const st = getStageById(scenario, stId);
    if (st && st.options?.some((o) => o.id === dec?.optionId)) {
      cleanDecisions[stId] = dec;
    }
  }

  const sanitizedNote = sanitizeReviewerNote(rawPayload.reviewerNote || '');
  const restored = {
    ...base,
    currentStageId,
    stageHistory: Array.isArray(rawPayload.stageHistory)
      ? rawPayload.stageHistory.filter((id) => validStageIds.has(id))
      : base.stageHistory,
    decisions: cleanDecisions,
    hintsRevealed:
      rawPayload.hintsRevealed && typeof rawPayload.hintsRevealed === 'object'
        ? rawPayload.hintsRevealed
        : {},
    inspectedClauses: Array.isArray(rawPayload.inspectedClauses)
      ? rawPayload.inspectedClauses
      : [],
    clauseCorrections:
      rawPayload.clauseCorrections && typeof rawPayload.clauseCorrections === 'object'
        ? rawPayload.clauseCorrections
        : {},
    checklistSelections:
      rawPayload.checklistSelections && typeof rawPayload.checklistSelections === 'object'
        ? rawPayload.checklistSelections
        : {},
    unsafeShortcutFlags:
      rawPayload.unsafeShortcutFlags && typeof rawPayload.unsafeShortcutFlags === 'object'
        ? rawPayload.unsafeShortcutFlags
        : {},
    reviewerNote: sanitizedNote.blocked ? '' : sanitizedNote.value,
    submissionTimestamp: rawPayload.submissionTimestamp || null,
    completed: Boolean(rawPayload.completed || currentStageId === 'debrief'),
    updatedAt: rawPayload.updatedAt || base.updatedAt,
  };

  restored.humanReviewPacket = restored.decisions['stage-correction-builder']
    ? buildHumanReviewSubmission(scenario, restored)
    : null;
  restored.score = recomputeScore(scenario, restored);

  return {
    status: rawPayload.schemaVersion === SCHEMA_VERSION ? 'ok' : 'migrated',
    session: restored,
    reason: rawPayload.schemaVersion === SCHEMA_VERSION ? null : 'migrated_legacy_snapshot',
  };
}

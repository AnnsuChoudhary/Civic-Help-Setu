import DATA_INTEROP_SCENARIOS, {
  DATA_VERSION as CATALOG_DATA_VERSION,
  INTEROP_DOMAINS,
  SCENARIO_SCHEMA_VERSION,
} from '../data/dataInteropScenarios/index.js';

export const SCHEMA_VERSION = SCENARIO_SCHEMA_VERSION;
export const DATA_VERSION = CATALOG_DATA_VERSION;
export const DISTINCT_NO_MATCH_ID = 'distinct_no_match';

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED_REVIEW: 'guided_review',
});

export const NOT_LIVE_NOTICE =
  'Synthetic non-personal identifiers only. All asset tags, project sanction codes, and service ticket IDs are fictional training records. Never enter Aadhaar, bank details, passwords, OTPs, or sensitive documents.';

export const EDUCATIONAL_DISCLAIMER =
  'Non-determination policy: Practice points measure schema-mapping, provenance, and duplicate-resolution reasoning only. Never infer citizen eligibility, credibility, legal outcomes, or institutional risk from a game score.';

export { INTEROP_DOMAINS };

const SENSITIVE_INPUT_PATTERNS = [
  { name: 'AADHAAR_OR_12_DIGIT_ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { name: 'PAN_CARD', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'BANK_IFSC', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*/i },
  {
    name: 'CREDENTIAL_OR_OTP',
    regex: /\b(?:password|passcode|otp|pin|secret_key|auth_token|cvv|bank_account|ifsc)\b\s*[:=]?\s*\S+/i,
  },
];

export function loadScenarios() {
  return DATA_INTEROP_SCENARIOS;
}

export function findScenario(slug, scenarios = DATA_INTEROP_SCENARIOS) {
  if (!slug || !Array.isArray(scenarios)) return null;
  return scenarios.find((sc) => sc.slug === slug) || null;
}

export function getOrderedMainStages(scenario) {
  if (!Array.isArray(scenario?.stages)) return [];
  return [...scenario.stages]
    .filter((st) => !st.isBranchOnly)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getStageById(scenario, stageId) {
  if (!Array.isArray(scenario?.stages) || !stageId) return null;
  return scenario.stages.find((st) => st.id === stageId) || null;
}

export function sanitizePracticeNote(rawText = '') {
  const text = String(rawText ?? '');
  for (const pat of SENSITIVE_INPUT_PATTERNS) {
    if (pat.regex.test(text)) {
      return {
        value: '',
        blocked: true,
        patternMatched: pat.name,
        reason:
          'Sensitive identifier or credential pattern detected (Aadhaar, PAN, IFSC, OTP, token, or password). This synthetic training tool never accepts personal or financial details.',
      };
    }
  }
  const stripped = text.replace(/[<>]/g, '').slice(0, 400);
  return {
    value: stripped,
    blocked: false,
    patternMatched: null,
    reason: null,
  };
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const requiredStrings = [
    'slug',
    'schemaVersion',
    'dataVersion',
    'domain',
    'level',
    'title',
    'jurisdiction',
    'sourceVersion',
    'effectiveDate',
    'fictionalNotice',
    'summary',
  ];
  for (const key of requiredStrings) {
    if (!scenario[key] || typeof scenario[key] !== 'string') {
      errors.push(`Missing or invalid string field: ${key}`);
    }
  }

  if (!INTEROP_DOMAINS[scenario.domain]) {
    errors.push(
      `Unsupported domain "${scenario.domain}". Expected asset, project, or service_request.`
    );
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scenario.effectiveDate || '')) {
    errors.push('effectiveDate must use YYYY-MM-DD format.');
  }

  if (!/^\d+\.\d+\.\d+$/.test(scenario.schemaVersion || '')) {
    errors.push('schemaVersion must use semver format (e.g., 1.0.0).');
  }

  if (!Array.isArray(scenario.departments) || scenario.departments.length < 2) {
    errors.push('departments must list at least two participating departments.');
  }

  const leftRecords = scenario.datasetView?.leftRecords;
  const rightRecords = scenario.datasetView?.rightRecords;
  const matchTargets = scenario.datasetView?.matchTargets;
  const schemaMappings = scenario.datasetView?.schemaMappings;

  if (!Array.isArray(leftRecords) || leftRecords.length === 0) {
    errors.push('datasetView.leftRecords must contain at least one synthetic record.');
  }
  if (!Array.isArray(rightRecords) || rightRecords.length === 0) {
    errors.push('datasetView.rightRecords must contain at least one synthetic record.');
  }

  const leftIds = new Set((leftRecords || []).map((r) => r.recordId));
  const rightIds = new Set((rightRecords || []).map((r) => r.recordId));

  if (!Array.isArray(matchTargets) || matchTargets.length === 0) {
    errors.push('datasetView.matchTargets must define deterministic record-matching ground truth.');
  } else {
    for (const target of matchTargets) {
      if (!leftIds.has(target.leftId)) {
        errors.push(`matchTarget references unknown leftId "${target.leftId}".`);
      }
      if (
        target.expectedRightId !== DISTINCT_NO_MATCH_ID &&
        !rightIds.has(target.expectedRightId)
      ) {
        errors.push(`matchTarget references unknown expectedRightId "${target.expectedRightId}".`);
      }
      if (!target.explanation || !target.citation) {
        errors.push(`matchTarget for "${target.leftId}" must include explanation and citation.`);
      }
    }
  }

  if (!Array.isArray(schemaMappings) || schemaMappings.length === 0) {
    errors.push('datasetView.schemaMappings must define at least one schema mapping challenge.');
  } else {
    for (const mapping of schemaMappings) {
      const optIds = new Set((mapping.options || []).map((o) => o.id));
      if (!optIds.has(mapping.expectedOptionId)) {
        errors.push(
          `schemaMapping "${mapping.id}" expectedOptionId "${mapping.expectedOptionId}" is not in options.`
        );
      }
      if (!mapping.explanation || !mapping.citation) {
        errors.push(`schemaMapping "${mapping.id}" must include explanation and citation.`);
      }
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
      if (!Array.isArray(stage.options) || stage.options.length < 2) {
        errors.push(`Stage "${stage.id}" must include at least two branching options.`);
      } else {
        for (const opt of stage.options) {
          if (!opt.explanation || !opt.citation) {
            errors.push(
              `Option "${opt.id}" in stage "${stage.id}" must cite evidence and explain outcome.`
            );
          }
          if (opt.nextStageId !== 'debrief' && !stageIds.has(opt.nextStageId)) {
            errors.push(
              `Option "${opt.id}" references unknown nextStageId "${opt.nextStageId}".`
            );
          }
        }
      }
    }
  }

  if (!scenario.debrief?.summary || !Array.isArray(scenario.debrief?.keyPrinciples)) {
    errors.push('debrief must include summary and keyPrinciples.');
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

  const serializedFixture = JSON.stringify({
    datasetView: scenario.datasetView,
    fictionalNotice: scenario.fictionalNotice,
  });
  for (const pat of SENSITIVE_INPUT_PATTERNS) {
    if (pat.regex.test(serializedFixture)) {
      errors.push(`Fixture triggered synthetic-only PII guard (${pat.name}).`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function evaluateRecordMatches(scenario, matchSelections = {}) {
  const targets = Array.isArray(scenario?.datasetView?.matchTargets)
    ? scenario.datasetView.matchTargets
    : [];
  let answeredCount = 0;
  let correctCount = 0;
  let earnedPoints = 0;
  let maxPoints = 0;

  const items = targets.map((target) => {
    const pts = Number(target.points) || 0;
    maxPoints += pts;
    const selectedRightId = matchSelections?.[target.leftId] || '';
    const isAnswered = Boolean(selectedRightId);
    const isCorrect = isAnswered && selectedRightId === target.expectedRightId;
    if (isAnswered) answeredCount += 1;
    if (isCorrect) {
      correctCount += 1;
      earnedPoints += pts;
    }
    return {
      leftId: target.leftId,
      selectedRightId,
      expectedRightId: target.expectedRightId,
      isAnswered,
      isCorrect,
      points: isCorrect ? pts : 0,
      maxPoints: pts,
      explanation: target.explanation,
      citation: target.citation,
      plainLanguageHint: target.plainLanguageHint,
    };
  });

  return {
    totalTargets: targets.length,
    answeredCount,
    correctCount,
    earnedPoints,
    maxPoints,
    allAnswered: targets.length > 0 && answeredCount === targets.length,
    allCorrect: targets.length > 0 && correctCount === targets.length,
    items,
  };
}

export function evaluateSchemaMappings(scenario, schemaSelections = {}) {
  const mappings = Array.isArray(scenario?.datasetView?.schemaMappings)
    ? scenario.datasetView.schemaMappings
    : [];
  let answeredCount = 0;
  let correctCount = 0;
  let earnedPoints = 0;
  let maxPoints = 0;

  const items = mappings.map((mapping) => {
    const pts = Number(mapping.points) || 0;
    maxPoints += pts;
    const selectedOptionId = schemaSelections?.[mapping.id] || '';
    const isAnswered = Boolean(selectedOptionId);
    const isCorrect = isAnswered && selectedOptionId === mapping.expectedOptionId;
    if (isAnswered) answeredCount += 1;
    if (isCorrect) {
      correctCount += 1;
      earnedPoints += pts;
    }
    return {
      id: mapping.id,
      sourceField: mapping.sourceField,
      selectedOptionId,
      expectedOptionId: mapping.expectedOptionId,
      isAnswered,
      isCorrect,
      points: isCorrect ? pts : 0,
      maxPoints: pts,
      explanation: mapping.explanation,
      citation: mapping.citation,
    };
  });

  return {
    totalMappings: mappings.length,
    answeredCount,
    correctCount,
    earnedPoints,
    maxPoints,
    allAnswered: mappings.length > 0 && answeredCount === mappings.length,
    allCorrect: mappings.length > 0 && correctCount === mappings.length,
    items,
  };
}

export function computeMaxPossibleScore(scenario) {
  if (!scenario) return 0;
  const matchMax = (scenario.datasetView?.matchTargets || []).reduce(
    (sum, t) => sum + (Number(t.points) || 0),
    0
  );
  const schemaMax = (scenario.datasetView?.schemaMappings || []).reduce(
    (sum, m) => sum + (Number(m.points) || 0),
    0
  );
  const stageMax = Array.isArray(scenario.stages)
    ? scenario.stages
        .filter((st) => !st.isBranchOnly)
        .reduce((sum, st) => {
          const best = Math.max(0, ...(st.options || []).map((o) => Number(o.points) || 0));
          return sum + best;
        }, 0)
    : 0;
  return matchMax + schemaMax + stageMax;
}

export function recomputeScore(scenario, sessionState = {}) {
  if (!scenario) return 0;
  const matchEval = evaluateRecordMatches(scenario, sessionState.matchSelections || {});
  const schemaEval = evaluateSchemaMappings(scenario, sessionState.schemaSelections || {});
  let stagePoints = 0;

  for (const [stageId, decision] of Object.entries(sessionState.decisions || {})) {
    const stage = getStageById(scenario, stageId);
    const opt = stage?.options?.find((o) => o.id === decision?.optionId);
    if (opt) {
      stagePoints += Number(opt.points) || 0;
    }
  }

  return matchEval.earnedPoints + schemaEval.earnedPoints + stagePoints;
}

export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const ordered = getOrderedMainStages(scenario);
  const firstStageId = ordered[0]?.id || null;
  return {
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario?.dataVersion || DATA_VERSION,
    scenarioSlug: scenario?.slug || '',
    mode: mode === GAME_MODES.GUIDED_REVIEW ? GAME_MODES.GUIDED_REVIEW : GAME_MODES.PRACTICE,
    currentStageId: firstStageId,
    visitedStageIds: firstStageId ? [firstStageId] : [],
    matchSelections: {},
    schemaSelections: {},
    decisions: {},
    hintsRevealed: {},
    practiceNote: '',
    practiceNoteWarning: null,
    score: 0,
    maxPossibleScore: computeMaxPossibleScore(scenario),
    completed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function setGameMode(session, mode) {
  const nextMode = mode === GAME_MODES.GUIDED_REVIEW ? GAME_MODES.GUIDED_REVIEW : GAME_MODES.PRACTICE;
  return {
    ...session,
    mode: nextMode,
    updatedAt: new Date().toISOString(),
  };
}

export function revealHint(scenario, session, stageId) {
  const stage = getStageById(scenario, stageId);
  const totalHints = stage?.hints?.length || 0;
  if (!stage || totalHints === 0) return session;
  const currentCount = Number(session.hintsRevealed?.[stageId]) || 0;
  const nextCount = Math.min(totalHints, currentCount + 1);
  return {
    ...session,
    hintsRevealed: {
      ...(session.hintsRevealed || {}),
      [stageId]: nextCount,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function applyRecordMatch(scenario, session, leftId, rightId) {
  if (!scenario || !session || !leftId) return session;
  const nextMatches = {
    ...(session.matchSelections || {}),
    [leftId]: rightId,
  };
  if (!rightId) {
    delete nextMatches[leftId];
  }
  const draft = {
    ...session,
    matchSelections: nextMatches,
  };
  return {
    ...draft,
    score: recomputeScore(scenario, draft),
    updatedAt: new Date().toISOString(),
  };
}

export function applySchemaMapping(scenario, session, mappingId, optionId) {
  if (!scenario || !session || !mappingId) return session;
  const nextSchemas = {
    ...(session.schemaSelections || {}),
    [mappingId]: optionId,
  };
  if (!optionId) {
    delete nextSchemas[mappingId];
  }
  const draft = {
    ...session,
    schemaSelections: nextSchemas,
  };
  return {
    ...draft,
    score: recomputeScore(scenario, draft),
    updatedAt: new Date().toISOString(),
  };
}

export function applyStageDecision(scenario, session, stageId, optionId) {
  const stage = getStageById(scenario, stageId);
  const option = stage?.options?.find((o) => o.id === optionId);
  if (!stage || !option) return session;

  const nextDecisions = {
    ...(session.decisions || {}),
    [stageId]: {
      optionId: option.id,
      isOptimal: Boolean(option.isOptimal),
      points: Number(option.points) || 0,
      nextStageId: option.nextStageId,
      outcomeTitle: option.outcomeTitle,
      explanation: option.explanation,
      citation: option.citation,
    },
  };

  const draft = {
    ...session,
    decisions: nextDecisions,
  };

  return {
    ...draft,
    score: recomputeScore(scenario, draft),
    updatedAt: new Date().toISOString(),
  };
}

export function advanceStage(scenario, session) {
  if (!scenario || !session || session.completed) return session;
  const currentDecision = session.decisions?.[session.currentStageId];
  if (!currentDecision) return session;

  const nextId = currentDecision.nextStageId;
  if (nextId === 'debrief') {
    return {
      ...session,
      completed: true,
      currentStageId: 'debrief',
      updatedAt: new Date().toISOString(),
    };
  }

  const nextStage = getStageById(scenario, nextId);
  if (!nextStage) {
    return {
      ...session,
      completed: true,
      currentStageId: 'debrief',
      updatedAt: new Date().toISOString(),
    };
  }

  const visited = session.visitedStageIds || [];
  return {
    ...session,
    currentStageId: nextStage.id,
    visitedStageIds: visited.includes(nextStage.id) ? visited : [...visited, nextStage.id],
    updatedAt: new Date().toISOString(),
  };
}

export function updatePracticeNote(session, rawText) {
  const sanitized = sanitizePracticeNote(rawText);
  return {
    ...session,
    practiceNote: sanitized.blocked ? session.practiceNote || '' : sanitized.value,
    practiceNoteWarning: sanitized.reason,
    updatedAt: new Date().toISOString(),
  };
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  const dates = refs
    .filter((r) => r.verificationStatus === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(r.checkedOn || ''))
    .map((r) => r.checkedOn)
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : scenario?.effectiveDate || 'Not verified';
}

export function summarizeSourceHealth(references = [], referenceDate = '2026-12-18') {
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
      ref.verificationStatus === 'verified' && daysSinceCheck !== null && daysSinceCheck > 365;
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

export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object' || raw.scenarioSlug !== scenario?.slug) {
    return {
      status: 'corrupted',
      session: null,
      migratedFromVersion: null,
      dataVersionChanged: false,
      reason: 'Saved quest snapshot did not match this scenario.',
    };
  }

  const incomingSchema = typeof raw.schemaVersion === 'string' ? raw.schemaVersion : '0.9.0';
  const migratedFromVersion = incomingSchema !== SCHEMA_VERSION ? incomingSchema : null;

  // Normalize legacy 0.9.0 field names when present
  const rawMatchSelections =
    raw.matchSelections && typeof raw.matchSelections === 'object'
      ? raw.matchSelections
      : raw.selectedMatches && typeof raw.selectedMatches === 'object'
        ? raw.selectedMatches
        : {};
  const rawSchemaSelections =
    raw.schemaSelections && typeof raw.schemaSelections === 'object'
      ? raw.schemaSelections
      : raw.selectedMappings && typeof raw.selectedMappings === 'object'
        ? raw.selectedMappings
        : {};
  const rawDecisions =
    raw.decisions && typeof raw.decisions === 'object'
      ? raw.decisions
      : raw.stageDecisions && typeof raw.stageDecisions === 'object'
        ? raw.stageDecisions
        : {};

  const validLeftIds = new Set((scenario.datasetView?.leftRecords || []).map((r) => r.recordId));
  const validRightIds = new Set([
    ...(scenario.datasetView?.rightRecords || []).map((r) => r.recordId),
    DISTINCT_NO_MATCH_ID,
  ]);
  const cleanMatches = {};
  for (const [leftId, rightId] of Object.entries(rawMatchSelections)) {
    if (validLeftIds.has(leftId) && validRightIds.has(rightId)) {
      cleanMatches[leftId] = rightId;
    }
  }

  const cleanSchemas = {};
  const mappingById = new Map(
    (scenario.datasetView?.schemaMappings || []).map((m) => [m.id, m])
  );
  for (const [mappingId, optId] of Object.entries(rawSchemaSelections)) {
    const def = mappingById.get(mappingId);
    if (def && def.options?.some((o) => o.id === optId)) {
      cleanSchemas[mappingId] = optId;
    }
  }

  const cleanDecisions = {};
  for (const [stId, dec] of Object.entries(rawDecisions)) {
    const stage = getStageById(scenario, stId);
    const opt = stage?.options?.find((o) => o.id === dec?.optionId);
    if (stage && opt) {
      cleanDecisions[stId] = {
        optionId: opt.id,
        isOptimal: Boolean(opt.isOptimal),
        points: Number(opt.points) || 0,
        nextStageId: opt.nextStageId,
        outcomeTitle: opt.outcomeTitle,
        explanation: opt.explanation,
        citation: opt.citation,
      };
    }
  }

  const validStageIds = new Set([...(scenario.stages || []).map((s) => s.id), 'debrief']);
  const currentStageId = validStageIds.has(raw.currentStageId)
    ? raw.currentStageId
    : getOrderedMainStages(scenario)[0]?.id || null;

  const base = createSessionState(scenario, raw.mode);
  const noteCheck = sanitizePracticeNote(raw.practiceNote ?? raw.fieldNote ?? '');
  const dataVersionChanged =
    Boolean(raw.dataVersion) && raw.dataVersion !== scenario.dataVersion;

  const sessionDraft = {
    ...base,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario.dataVersion || DATA_VERSION,
    currentStageId,
    visitedStageIds: Array.isArray(raw.visitedStageIds)
      ? raw.visitedStageIds.filter((id) => validStageIds.has(id))
      : base.visitedStageIds,
    matchSelections: cleanMatches,
    schemaSelections: cleanSchemas,
    decisions: cleanDecisions,
    hintsRevealed:
      raw.hintsRevealed && typeof raw.hintsRevealed === 'object' ? raw.hintsRevealed : {},
    practiceNote: noteCheck.blocked ? '' : noteCheck.value,
    practiceNoteWarning: null,
    completed: Boolean(raw.completed) || currentStageId === 'debrief',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };

  sessionDraft.score = recomputeScore(scenario, sessionDraft);

  return {
    status: 'ready',
    session: sessionDraft,
    migratedFromVersion,
    dataVersionChanged,
    reason: null,
  };
}

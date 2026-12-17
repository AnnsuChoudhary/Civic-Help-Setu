import PUBLIC_ASSET_SCENARIOS, {
  ASSET_MYSTERY_DOMAINS,
  RECORD_TYPE_LABELS,
} from '../data/publicAssetScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_THRESHOLD_DAYS = 365;

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED_REVIEW: 'guided_review',
});

export const NOT_LIVE_NOTICE =
  'Synthetic training data only. All wards, survey numbers, deeds, handover memos, and maintenance registers are fictional. Never enter real identity documents (Aadhaar/PAN), passwords, OTPs, or financial details.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational practice only: Mystery points and linkage checks train provenance reasoning and responsible referral. Never treat any score or scenario outcome as a legal determination, title adjudication, eligibility decision, or risk assessment.';

export { ASSET_MYSTERY_DOMAINS, RECORD_TYPE_LABELS };

const SENSITIVE_NOTE_PATTERNS = [
  { name: 'AADHAAR_OR_12_DIGIT_ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { name: 'PAN_CARD', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*/i },
  {
    name: 'CREDENTIAL_OR_OTP',
    regex: /\b(?:password|passcode|otp|pin|secret_key|auth_token|cvv|ifsc|upi)\b\s*[:=]?\s*\S+/i,
  },
];

export function loadScenarios() {
  return PUBLIC_ASSET_SCENARIOS;
}

export function findScenario(slug, scenarios = PUBLIC_ASSET_SCENARIOS) {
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

function normalizeToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function evaluateRecordPairLink(recordA, recordB) {
  if (!recordA || !recordB) {
    return {
      parcelMatch: 'missing',
      buildingMatch: 'missing',
      custodianMatch: 'missing',
      areaDeltaSqM: null,
      status: 'insufficient',
      summary: 'Select two records to compare linkage fields.',
    };
  }

  const pA = normalizeToken(recordA.parcelId);
  const pB = normalizeToken(recordB.parcelId);
  const parcelMatch =
    !pA || !pB
      ? 'missing'
      : pA === pB
        ? 'exact'
        : pA.includes(pB) || pB.includes(pA) || pA.split(' ').some((tok) => tok.length >= 3 && pB.includes(tok))
          ? 'partial_alias'
          : 'conflict';

  const bA = normalizeToken(recordA.buildingId);
  const bB = normalizeToken(recordB.buildingId);
  const buildingMatch =
    !bA || !bB
      ? 'missing'
      : bA === bB
        ? 'exact'
        : bA.includes(bB) || bB.includes(bA) || bA.split(' ').some((tok) => tok.length >= 3 && bB.includes(tok))
          ? 'partial_alias'
          : 'conflict';

  const cA = normalizeToken(recordA.custodian);
  const cB = normalizeToken(recordB.custodian);
  const custodianMatch =
    !cA || !cB
      ? 'missing'
      : cA === cB
        ? 'exact'
        : cA.split(' ').some((tok) => tok.length >= 4 && cB.includes(tok))
          ? 'partial_alias'
          : 'conflict';

  const areaA = Number(recordA.areaSqM);
  const areaB = Number(recordB.areaSqM);
  const areaDeltaSqM =
    Number.isFinite(areaA) && Number.isFinite(areaB) ? Math.abs(areaA - areaB) : null;

  const hasConflict =
    parcelMatch === 'conflict' || buildingMatch === 'conflict' || custodianMatch === 'conflict';
  const hasPartial =
    parcelMatch === 'partial_alias' ||
    buildingMatch === 'partial_alias' ||
    custodianMatch === 'partial_alias' ||
    (areaDeltaSqM !== null && areaDeltaSqM > 0);
  const hasUnverified =
    recordA.verificationStatus !== 'verified' || recordB.verificationStatus !== 'verified';

  let status = 'aligned';
  if (hasConflict || hasUnverified) status = 'conflict_or_uncertain';
  else if (hasPartial) status = 'alias_or_delta';

  const summary =
    status === 'aligned'
      ? 'Both records align across verified identifiers and custody.'
      : status === 'alias_or_delta'
        ? 'Records share partial identifiers or area deltas requiring provenance explanation.'
        : 'Records conflict on parcel/custody or include stale/unverified provenance.';

  return {
    parcelMatch,
    buildingMatch,
    custodianMatch,
    areaDeltaSqM,
    status,
    summary,
  };
}

export function computeLinkageDiagnostics(scenario) {
  const records = Array.isArray(scenario?.records) ? scenario.records : [];
  const fields = Array.isArray(scenario?.linkageFields) ? scenario.linkageFields : [];

  if (records.length === 0) {
    return {
      recordCount: 0,
      verifiedCount: 0,
      staleCount: 0,
      unverifiedCount: 0,
      fieldCount: fields.length,
      alignedCount: 0,
      aliasVariantCount: 0,
      conflictCount: 0,
      missingProvenanceCount: 0,
      provenanceCompletenessPct: 0,
      matchConfidencePct: 0,
      uncertaintyLevel: 'high',
    };
  }

  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;
  for (const rec of records) {
    if (rec.verificationStatus === 'verified') verifiedCount += 1;
    else if (rec.verificationStatus === 'stale') staleCount += 1;
    else unverifiedCount += 1;
  }

  let alignedCount = 0;
  let aliasVariantCount = 0;
  let conflictCount = 0;
  let missingProvenanceCount = 0;
  for (const f of fields) {
    if (f.status === 'aligned') alignedCount += 1;
    else if (f.status === 'alias_variant') aliasVariantCount += 1;
    else if (f.status === 'conflict') conflictCount += 1;
    else missingProvenanceCount += 1;
  }

  const provenanceCompletenessPct = Math.round((verifiedCount / records.length) * 100);
  const fieldScore =
    fields.length > 0
      ? Math.round(
          ((alignedCount * 1 + aliasVariantCount * 0.6 + missingProvenanceCount * 0.25) /
            fields.length) *
            100
        )
      : 0;
  const matchConfidencePct = Math.max(
    0,
    Math.min(100, Math.round(fieldScore * 0.65 + provenanceCompletenessPct * 0.35))
  );

  let uncertaintyLevel = 'low';
  if (conflictCount >= 2 || missingProvenanceCount >= 2 || unverifiedCount > 0) {
    uncertaintyLevel = 'high';
  } else if (conflictCount === 1 || aliasVariantCount > 0 || staleCount > 0) {
    uncertaintyLevel = 'medium';
  }

  return {
    recordCount: records.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    fieldCount: fields.length,
    alignedCount,
    aliasVariantCount,
    conflictCount,
    missingProvenanceCount,
    provenanceCompletenessPct,
    matchConfidencePct,
    uncertaintyLevel,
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

  if (!ASSET_MYSTERY_DOMAINS[scenario.domain]) {
    errors.push(
      `Unsupported domain "${scenario.domain}". Expected land_building, handover_maintenance, or multi_agency_easement.`
    );
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scenario.effectiveDate || '')) {
    errors.push('effectiveDate must use YYYY-MM-DD format.');
  }

  if (!Array.isArray(scenario.records) || scenario.records.length < 3) {
    errors.push('records must contain at least three public asset records to reconcile.');
  } else {
    const recTypes = new Set(scenario.records.map((r) => r.recordType));
    for (const reqType of ['land_deed', 'building_card', 'handover_note', 'maintenance_register']) {
      if (!recTypes.has(reqType)) {
        errors.push(`records must include recordType "${reqType}".`);
      }
    }
    for (const rec of scenario.records) {
      if (!rec.id || !rec.title || !rec.authority || !rec.verificationStatus) {
        errors.push(`Record "${rec.id || 'unknown'}" missing id, title, authority, or verificationStatus.`);
      }
    }
  }

  if (!Array.isArray(scenario.linkageFields) || scenario.linkageFields.length === 0) {
    errors.push('linkageFields must describe at least one cross-record comparison field.');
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
      const minOptions = stage.isBranchOnly || stage.stageType === 'corroboration_checklist' ? 1 : 2;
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

  if (!scenario.debrief?.summary || !Array.isArray(scenario.debrief?.responsibleReferralChecklist)) {
    errors.push('debrief must include summary and responsibleReferralChecklist.');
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

export function sanitizeFieldNote(rawText = '') {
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

export function computeMaxPossibleScore(scenario) {
  if (!Array.isArray(scenario?.stages)) return 0;
  return scenario.stages
    .filter((st) => !st.isBranchOnly)
    .reduce((sum, st) => {
      const bestOption = Math.max(0, ...(st.options || []).map((o) => Number(o.points) || 0));
      const checklistBonus = computeMaxChecklistBonus(st);
      return sum + bestOption + checklistBonus;
    }, 0);
}

function computeMaxChecklistBonus(stage) {
  if (!stage) return 0;
  const reqCount = Array.isArray(stage.corroborationChecklist)
    ? stage.corroborationChecklist.filter((i) => i.required).length
    : 0;
  const guardCount = Array.isArray(stage.unsafeClaimsGuard)
    ? stage.unsafeClaimsGuard.filter((g) => g.mustReject).length
    : 0;
  return reqCount * 5 + guardCount * 5;
}

export function evaluateCorroborationStage(stage, selectedIds = [], rejectedGuardIds = []) {
  const checklist = Array.isArray(stage?.corroborationChecklist) ? stage.corroborationChecklist : [];
  const guards = Array.isArray(stage?.unsafeClaimsGuard) ? stage.unsafeClaimsGuard : [];
  const selectedSet = new Set(Array.isArray(selectedIds) ? selectedIds : []);
  const rejectedSet = new Set(Array.isArray(rejectedGuardIds) ? rejectedGuardIds : []);

  const requiredMatches = checklist.filter((item) => item.required && selectedSet.has(item.id)).length;
  const totalRequired = checklist.filter((item) => item.required).length;
  const guardsRejected = guards.filter((g) => g.mustReject && rejectedSet.has(g.id)).length;
  const totalGuards = guards.filter((g) => g.mustReject).length;

  const bonusPoints = requiredMatches * 5 + guardsRejected * 5;
  const allComplete = requiredMatches === totalRequired && guardsRejected === totalGuards;

  return {
    requiredMatches,
    totalRequired,
    guardsRejected,
    totalGuards,
    bonusPoints,
    allComplete,
  };
}

export function recomputeScore(scenario, sessionState = {}) {
  if (!scenario?.stages) return 0;
  const decisions = sessionState.decisions || {};
  const checklistSelections = sessionState.checklistSelections || {};
  const unsafeGuardFlags = sessionState.unsafeGuardFlags || {};

  let total = 0;
  for (const [stageId, decision] of Object.entries(decisions)) {
    const stage = getStageById(scenario, stageId);
    const opt = stage?.options?.find((o) => o.id === decision?.optionId);
    if (opt) {
      total += Number(opt.points) || 0;
      if (stage.stageType === 'corroboration_checklist') {
        const evalResult = evaluateCorroborationStage(
          stage,
          checklistSelections[stageId] || [],
          unsafeGuardFlags[stageId] || []
        );
        total += evalResult.bonusPoints;
      }
    }
  }
  return total;
}

export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const ordered = getOrderedMainStages(scenario);
  const firstStageId = ordered[0]?.id || null;
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario?.slug || '',
    mode: mode === GAME_MODES.GUIDED_REVIEW ? GAME_MODES.GUIDED_REVIEW : GAME_MODES.PRACTICE,
    currentStageId: firstStageId,
    visitedStageIds: firstStageId ? [firstStageId] : [],
    decisions: {},
    hintsRevealed: {},
    checklistSelections: {},
    unsafeGuardFlags: {},
    comparedRecordIds: scenario?.records?.slice(0, 2).map((r) => r.id) || [],
    fieldNote: '',
    fieldNoteWarning: null,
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

export function setComparedRecords(session, recordIds = []) {
  const cleaned = Array.isArray(recordIds) ? recordIds.filter(Boolean).slice(0, 2) : [];
  return {
    ...session,
    comparedRecordIds: cleaned,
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

export function toggleChecklistItem(session, stageId, itemId) {
  const existing = Array.isArray(session.checklistSelections?.[stageId])
    ? session.checklistSelections[stageId]
    : [];
  const has = existing.includes(itemId);
  const next = has ? existing.filter((id) => id !== itemId) : [...existing, itemId];
  return {
    ...session,
    checklistSelections: {
      ...(session.checklistSelections || {}),
      [stageId]: next,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function toggleUnsafeGuardFlag(session, stageId, guardId) {
  const existing = Array.isArray(session.unsafeGuardFlags?.[stageId])
    ? session.unsafeGuardFlags[stageId]
    : [];
  const has = existing.includes(guardId);
  const next = has ? existing.filter((id) => id !== guardId) : [...existing, guardId];
  return {
    ...session,
    unsafeGuardFlags: {
      ...(session.unsafeGuardFlags || {}),
      [stageId]: next,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function updateFieldNote(session, rawText) {
  const sanitized = sanitizeFieldNote(rawText);
  if (sanitized.blocked) {
    return {
      ...session,
      fieldNoteWarning: sanitized.reason,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    ...session,
    fieldNote: sanitized.value,
    fieldNoteWarning: null,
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
      nextStageId: option.nextStageId,
      decidedAt: new Date().toISOString(),
    },
  };

  const nextSession = {
    ...session,
    decisions: nextDecisions,
    updatedAt: new Date().toISOString(),
  };
  nextSession.score = recomputeScore(scenario, nextSession);
  return nextSession;
}

export function advanceStage(scenario, session, stageId) {
  const decision = session.decisions?.[stageId];
  if (!decision) return session;

  if (decision.nextStageId === 'debrief' || decision.nextStageId === null) {
    return {
      ...session,
      completed: true,
      currentStageId: 'debrief',
      updatedAt: new Date().toISOString(),
    };
  }

  const target = getStageById(scenario, decision.nextStageId);
  if (!target) return session;

  const visited = Array.isArray(session.visitedStageIds) ? session.visitedStageIds : [];
  const nextVisited = visited.includes(target.id) ? visited : [...visited, target.id];

  return {
    ...session,
    currentStageId: target.id,
    visitedStageIds: nextVisited,
    updatedAt: new Date().toISOString(),
  };
}

export function goToPreviousStage(session) {
  const visited = Array.isArray(session.visitedStageIds) ? session.visitedStageIds : [];
  if (session.completed && visited.length > 0) {
    return {
      ...session,
      completed: false,
      currentStageId: visited[visited.length - 1],
      updatedAt: new Date().toISOString(),
    };
  }
  const idx = visited.indexOf(session.currentStageId);
  if (idx <= 0) return session;
  return {
    ...session,
    currentStageId: visited[idx - 1],
    updatedAt: new Date().toISOString(),
  };
}

export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object') {
    return { status: 'empty', session: null, reason: 'No saved progress found.' };
  }
  if (raw.scenarioSlug && scenario?.slug && raw.scenarioSlug !== scenario.slug) {
    return { status: 'mismatch', session: null, reason: 'Saved payload belongs to another scenario.' };
  }
  if (raw.schemaVersion && raw.schemaVersion !== SCHEMA_VERSION) {
    return { status: 'incompatible', session: null, reason: 'Outdated progress schema version.' };
  }

  const base = createSessionState(scenario, raw.mode || GAME_MODES.PRACTICE);
  const validStageIds = new Set((scenario?.stages || []).map((s) => s.id));
  const currentStageId =
    raw.currentStageId === 'debrief' || validStageIds.has(raw.currentStageId)
      ? raw.currentStageId
      : base.currentStageId;

  const cleanDecisions = {};
  if (raw.decisions && typeof raw.decisions === 'object') {
    for (const [stId, dec] of Object.entries(raw.decisions)) {
      const stage = getStageById(scenario, stId);
      if (stage && stage.options?.some((o) => o.id === dec?.optionId)) {
        cleanDecisions[stId] = dec;
      }
    }
  }

  const sanitizedNote = sanitizeFieldNote(raw.fieldNote || '');
  const visitedStageIds = Array.isArray(raw.visitedStageIds)
    ? raw.visitedStageIds.filter((id) => validStageIds.has(id))
    : base.visitedStageIds;

  const session = {
    ...base,
    currentStageId,
    visitedStageIds: visitedStageIds.length > 0 ? visitedStageIds : base.visitedStageIds,
    decisions: cleanDecisions,
    hintsRevealed:
      raw.hintsRevealed && typeof raw.hintsRevealed === 'object' ? raw.hintsRevealed : {},
    checklistSelections:
      raw.checklistSelections && typeof raw.checklistSelections === 'object'
        ? raw.checklistSelections
        : {},
    unsafeGuardFlags:
      raw.unsafeGuardFlags && typeof raw.unsafeGuardFlags === 'object' ? raw.unsafeGuardFlags : {},
    comparedRecordIds: Array.isArray(raw.comparedRecordIds)
      ? raw.comparedRecordIds
      : base.comparedRecordIds,
    fieldNote: sanitizedNote.blocked ? '' : sanitizedNote.value,
    completed: Boolean(raw.completed),
    updatedAt: raw.updatedAt || base.updatedAt,
  };
  session.score = recomputeScore(scenario, session);
  return { status: 'ready', session, reason: null };
}

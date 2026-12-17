import POLLUTION_EVIDENCE_SCENARIOS, {
  OBSERVATION_DOMAINS,
} from '../data/pollutionEvidenceScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED_REVIEW: 'guided_review',
});

export const NOT_LIVE_NOTICE =
  'Synthetic training data only. All wards, sensors, water points, and decibel logs are fictional. Never enter real identity documents (Aadhaar/PAN), passwords, OTPs, or financial details.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational practice only: Quest scores and validation checks measure observation-hygiene reasoning. Never treat any score or scenario outcome as a legal determination, regulatory compliance ruling, eligibility decision, or clinical health risk assessment.';

export { OBSERVATION_DOMAINS };

const SENSITIVE_NOTE_PATTERNS = [
  { name: 'AADHAAR_OR_12_DIGIT_ID', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { name: 'PAN_CARD', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_.+/=-]*/i },
  { name: 'CREDENTIAL_OR_OTP', regex: /\b(?:password|passcode|otp|pin|secret_key|auth_token|cvv|ifsc)\b\s*[:=]?\s*\S+/i },
];

export function loadScenarios() {
  return POLLUTION_EVIDENCE_SCENARIOS;
}

export function findScenario(slug, scenarios = POLLUTION_EVIDENCE_SCENARIOS) {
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

export function computeObservationDiagnostics(observations) {
  const rows = Array.isArray(observations?.rows) ? observations.rows : [];
  const requiredFields = Array.isArray(observations?.requiredMetadataFields)
    ? observations.requiredMetadataFields
    : [];

  if (rows.length === 0) {
    return {
      rowCount: 0,
      peakSensorValue: 0,
      peakReferenceValue: 0,
      meanSensorValue: 0,
      meanReferenceValue: 0,
      meanRatio: 1,
      maxDelta: 0,
      totalSampleMinutes: 0,
      targetStandardMinutes: 0,
      windowCoveragePct: 0,
      metadataTotalCount: requiredFields.length,
      metadataPresentCount: requiredFields.filter((f) => f.present).length,
      metadataMissingCount: requiredFields.filter((f) => !f.present).length,
      metadataCompletenessPct:
        requiredFields.length > 0
          ? Math.round((requiredFields.filter((f) => f.present).length / requiredFields.length) * 100)
          : 0,
      hasCalibrationGap: true,
    };
  }

  let sensorSum = 0;
  let refSum = 0;
  let peakSensorValue = -Infinity;
  let peakReferenceValue = -Infinity;
  let maxDelta = 0;
  let totalSampleMinutes = 0;
  let targetStandardMinutes = 0;

  for (const row of rows) {
    const sVal = Number(row.sensorValue) || 0;
    const rVal = Number(row.referenceValue) || 0;
    const dur = Number(row.sampleDurationMinutes) || 0;
    const std = Number(row.standardWindowMinutes) || 0;

    sensorSum += sVal;
    refSum += rVal;
    if (sVal > peakSensorValue) peakSensorValue = sVal;
    if (rVal > peakReferenceValue) peakReferenceValue = rVal;
    const delta = Math.abs(sVal - rVal);
    if (delta > maxDelta) maxDelta = delta;
    totalSampleMinutes += dur;
    if (std > targetStandardMinutes) targetStandardMinutes = std;
  }

  const meanSensorValue = Math.round((sensorSum / rows.length) * 10) / 10;
  const meanReferenceValue = Math.round((refSum / rows.length) * 10) / 10;
  const meanRatio =
    meanReferenceValue > 0 ? Math.round((meanSensorValue / meanReferenceValue) * 100) / 100 : 1;

  const windowCoveragePct =
    targetStandardMinutes > 0
      ? Math.min(100, Math.round((totalSampleMinutes / targetStandardMinutes) * 1000) / 10)
      : 0;

  const metadataTotalCount = requiredFields.length;
  const metadataPresentCount = requiredFields.filter((f) => Boolean(f.present)).length;
  const metadataMissingCount = metadataTotalCount - metadataPresentCount;
  const metadataCompletenessPct =
    metadataTotalCount > 0 ? Math.round((metadataPresentCount / metadataTotalCount) * 100) : 0;

  const calText = String(observations?.calibrationLogStatus || '').toLowerCase();
  const hasCalibrationGap =
    calText.includes('unverified') ||
    calText.includes('expired') ||
    calText.includes('uncalibrated') ||
    calText.includes('missing');

  return {
    rowCount: rows.length,
    peakSensorValue,
    peakReferenceValue,
    meanSensorValue,
    meanReferenceValue,
    meanRatio,
    maxDelta: Math.round(maxDelta * 10) / 10,
    totalSampleMinutes: Math.round(totalSampleMinutes * 100) / 100,
    targetStandardMinutes,
    windowCoveragePct,
    metadataTotalCount,
    metadataPresentCount,
    metadataMissingCount,
    metadataCompletenessPct,
    hasCalibrationGap,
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

  if (!OBSERVATION_DOMAINS[scenario.domain]) {
    errors.push(`Unsupported domain "${scenario.domain}". Expected air, water, or noise.`);
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scenario.effectiveDate || '')) {
    errors.push('effectiveDate must use YYYY-MM-DD format.');
  }

  if (!Array.isArray(scenario.observations?.rows) || scenario.observations.rows.length === 0) {
    errors.push('observations.rows must contain at least one synthetic observation row.');
  }

  if (!Array.isArray(scenario.observations?.requiredMetadataFields) || scenario.observations.requiredMetadataFields.length === 0) {
    errors.push('observations.requiredMetadataFields must list required metadata fields.');
  }

  if (!Array.isArray(scenario.stages) || scenario.stages.length === 0) {
    errors.push('stages must contain at least one gameplay stage.');
  } else {
    const stageIds = new Set(scenario.stages.map((s) => s.id));
    for (const stage of scenario.stages) {
      if (!stage.id || !stage.prompt) {
        errors.push(`Stage missing id or prompt.`);
      }
      if (!Array.isArray(stage.hints) || stage.hints.length === 0) {
        errors.push(`Stage "${stage.id}" must include at least one hint.`);
      }
      if (!Array.isArray(stage.options) || stage.options.length < 2) {
        errors.push(`Stage "${stage.id}" must include at least two branching options.`);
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

  if (!scenario.debrief?.summary || !Array.isArray(scenario.debrief?.responsibleReportChecklist)) {
    errors.push('debrief must include summary and responsibleReportChecklist.');
  }

  if (!Array.isArray(scenario.officialReferences) || scenario.officialReferences.length === 0) {
    errors.push('officialReferences must include at least one traceable reference.');
  } else {
    for (const ref of scenario.officialReferences) {
      if (!ref.jurisdiction || !ref.sourceVersion || !ref.effectiveDate || !ref.verificationStatus) {
        errors.push(`Reference "${ref.id || 'unknown'}" missing jurisdiction, sourceVersion, effectiveDate, or verificationStatus.`);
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

export function summarizeSourceHealth(references = [], referenceDate = '2026-04-01') {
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
    const isAgedStale = ref.verificationStatus === 'verified' && daysSinceCheck !== null && daysSinceCheck > 365;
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
    metadataSelections: {},
    healthGuardFlags: {},
    fieldNote: '',
    fieldNoteWarning: null,
    score: 0,
    maxPossibleScore: computeMaxPossibleScore(scenario),
    completed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function computeMaxPossibleScore(scenario) {
  if (!Array.isArray(scenario?.stages)) return 0;
  return scenario.stages
    .filter((st) => !st.isBranchOnly)
    .reduce((sum, st) => {
      const best = Math.max(0, ...(st.options || []).map((o) => Number(o.points) || 0));
      return sum + best;
    }, 0);
}

export function recomputeScore(scenario, decisions = {}) {
  if (!scenario?.stages) return 0;
  let total = 0;
  for (const [stageId, decision] of Object.entries(decisions)) {
    const stage = getStageById(scenario, stageId);
    const opt = stage?.options?.find((o) => o.id === decision?.optionId);
    if (opt) {
      total += Number(opt.points) || 0;
    }
  }
  return total;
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

export function toggleMetadataChecklistItem(session, stageId, itemId) {
  const existing = Array.isArray(session.metadataSelections?.[stageId])
    ? session.metadataSelections[stageId]
    : [];
  const has = existing.includes(itemId);
  const next = has ? existing.filter((id) => id !== itemId) : [...existing, itemId];
  return {
    ...session,
    metadataSelections: {
      ...(session.metadataSelections || {}),
      [stageId]: next,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function evaluateMetadataChecklist(stage, selectedIds = []) {
  const items = Array.isArray(stage?.metadataChecklist) ? stage.metadataChecklist : [];
  if (items.length === 0) return null;
  const selectedSet = new Set(selectedIds);
  const missingItems = items.filter((it) => it.isMissingInDataset);
  const falsePositives = items.filter((it) => !it.isMissingInDataset && selectedSet.has(it.id));
  const caughtMissing = missingItems.filter((it) => selectedSet.has(it.id));
  return {
    caughtCount: caughtMissing.length,
    totalMissingCount: missingItems.length,
    falsePositiveCount: falsePositives.length,
    allMissingIdentified:
      caughtMissing.length === missingItems.length && falsePositives.length === 0,
  };
}

export function toggleHealthClaimGuard(session, stageId, claimId) {
  const existing = Array.isArray(session.healthGuardFlags?.[stageId])
    ? session.healthGuardFlags[stageId]
    : [];
  const has = existing.includes(claimId);
  const next = has ? existing.filter((id) => id !== claimId) : [...existing, claimId];
  return {
    ...session,
    healthGuardFlags: {
      ...(session.healthGuardFlags || {}),
      [stageId]: next,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function evaluateHealthClaimGuard(stage, flaggedIds = []) {
  const items = Array.isArray(stage?.healthClaimsGuard) ? stage.healthClaimsGuard : [];
  if (items.length === 0) return null;
  const flaggedSet = new Set(flaggedIds);
  const unsupported = items.filter((c) => c.isUnsupportedHealthClaim);
  const validFlagged = unsupported.filter((c) => flaggedSet.has(c.id));
  const overFlagged = items.filter((c) => !c.isUnsupportedHealthClaim && flaggedSet.has(c.id));
  return {
    caughtUnsupportedCount: validFlagged.length,
    totalUnsupportedCount: unsupported.length,
    overFlaggedCount: overFlagged.length,
    allUnsupportedCaught:
      validFlagged.length === unsupported.length && overFlagged.length === 0,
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

  return {
    ...session,
    decisions: nextDecisions,
    score: recomputeScore(scenario, nextDecisions),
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

export function updateFieldNote(session, rawText) {
  const sanitized = sanitizeFieldNote(rawText);
  return {
    ...session,
    fieldNote: sanitized.blocked ? session.fieldNote || '' : sanitized.value,
    fieldNoteWarning: sanitized.reason,
    updatedAt: new Date().toISOString(),
  };
}

export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object' || raw.scenarioSlug !== scenario?.slug) {
    return {
      status: 'corrupted',
      session: null,
      reason: 'Saved quest snapshot did not match this scenario.',
    };
  }

  const validStageIds = new Set([...(scenario.stages || []).map((s) => s.id), 'debrief']);
  const currentStageId = validStageIds.has(raw.currentStageId)
    ? raw.currentStageId
    : getOrderedMainStages(scenario)[0]?.id || null;

  const base = createSessionState(scenario, raw.mode);
  const cleanDecisions = {};
  if (raw.decisions && typeof raw.decisions === 'object') {
    for (const [stId, dec] of Object.entries(raw.decisions)) {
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
  }

  const noteCheck = sanitizeFieldNote(raw.fieldNote || '');
  const session = {
    ...base,
    currentStageId,
    visitedStageIds: Array.isArray(raw.visitedStageIds)
      ? raw.visitedStageIds.filter((id) => validStageIds.has(id))
      : base.visitedStageIds,
    decisions: cleanDecisions,
    hintsRevealed: raw.hintsRevealed && typeof raw.hintsRevealed === 'object' ? raw.hintsRevealed : {},
    metadataSelections:
      raw.metadataSelections && typeof raw.metadataSelections === 'object' ? raw.metadataSelections : {},
    healthGuardFlags:
      raw.healthGuardFlags && typeof raw.healthGuardFlags === 'object' ? raw.healthGuardFlags : {},
    fieldNote: noteCheck.blocked ? '' : noteCheck.value,
    fieldNoteWarning: null,
    score: recomputeScore(scenario, cleanDecisions),
    completed: Boolean(raw.completed) || currentStageId === 'debrief',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };

  return {
    status: 'ready',
    session,
    reason: null,
  };
}

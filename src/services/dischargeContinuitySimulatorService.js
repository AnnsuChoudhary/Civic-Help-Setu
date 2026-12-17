import {
  DISCHARGE_CONTINUITY_SCENARIOS,
  DISCHARGE_SCENARIO_LEVELS,
} from '../data/dischargeContinuityScenarios/index.js';

export const GAME_MODES = Object.freeze({
  GUIDED: 'guided',
  PRACTICE: 'practice',
});

export const CONTINUITY_PILLARS = Object.freeze([
  'transport',
  'followUp',
  'entitlements',
  'documents',
]);

export const PILLAR_LABELS = Object.freeze({
  transport: { label: 'Accessible Transport', plainLabel: 'Safe Ride Home' },
  followUp: { label: 'Follow-Up Logistics', plainLabel: 'Next Clinic Visit' },
  entitlements: { label: 'Public Entitlements', plainLabel: 'Scheme & Pass Help' },
  documents: { label: 'Document Handoffs', plainLabel: 'Signed Papers' },
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NON_CLINICAL_BOUNDARY_NOTICE =
  'Civic coordination practice only — NOT clinical or medical advice. This simulator never diagnoses conditions, interprets test results, recommends medicines, or assesses medical readiness for discharge.';

export const PLAIN_NON_CLINICAL_BOUNDARY_NOTICE =
  'Practice for rides, visits, passes, and papers only — NOT medical advice. Always follow your treating doctor for health and medicine instructions.';

export const NON_DETERMINATION_NOTICE =
  'Non-determination policy: Practice readiness indicators are educational only. They are never a legal determination, scheme eligibility decision, or clinical/administrative risk assessment.';

export const PLAIN_NON_DETERMINATION_NOTICE =
  'Practice scores only show your game steps. They are never an official legal decision, scheme approval, or medical check.';

export const NOT_LIVE_NOTICE =
  'All people, wards, hospitals, and passes are fictional. Nothing you enter here is sent to any hospital or government portal.';

export const PLAIN_NOT_LIVE_NOTICE =
  'Everything here uses made-up examples. Nothing is sent to any hospital or government office.';

export const PRIVACY_GUARD_NOTICE =
  'Never enter real identity documents (Aadhaar, ABHA, PAN, UHID), credentials, OTPs, or bank/UPI details.';

const PROHIBITED_INPUT_RULES = [
  {
    id: 'AADHAAR_12_DIGIT',
    regex: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/,
    message: '12-digit identity numbers (such as Aadhaar) are blocked.',
  },
  {
    id: 'ABHA_14_DIGIT',
    regex: /\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/,
    message: '14-digit health ID numbers (such as ABHA) are blocked.',
  },
  {
    id: 'PAN_IDENTIFIER',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'PAN-like tax/identity numbers are blocked.',
  },
  {
    id: 'OTP_OR_CREDENTIAL',
    regex: /\b(?:(?:otp|one[-\s]?time\s+password|passcode|pin)\s*(?:is|[:=#-])?\s*\d{4,8}|(?:password|passcode|secret)\s*(?:is|[:=#])\s*\S{3,})\b/i,
    message: 'OTPs, passwords, and PINs are blocked.',
  },
  {
    id: 'FINANCIAL_OR_UPI',
    regex: /(?:\b(?:bank\s*account|account\s*no|card\s*no|cvv)\s*(?:is|[:=#-])?\s*\d{3,18}|\bifsc\s*(?:is|[:=#-])?\s*[A-Z]{4}0[A-Z0-9]{6}\b|\b[a-z0-9._-]+@(?:oksbi|okaxis|okicici|ybl|paytm|upi)\b|\b\d{9,18}\b)/i,
    message: 'Bank account numbers, card numbers, IFSC codes, and UPI IDs are blocked.',
  },
  {
    id: 'JWT_OR_KEY',
    regex: /(?:eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+|-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----)/i,
    message: 'Authentication tokens and private keys are blocked.',
  },
];

export function detectProhibitedPersonalInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { blocked: false, reason: '', matchedRules: [] };
  }
  const matchedRules = PROHIBITED_INPUT_RULES.filter((rule) => rule.regex.test(text));
  if (matchedRules.length === 0) {
    return { blocked: false, reason: '', matchedRules: [] };
  }
  return {
    blocked: true,
    reason: `Blocked sensitive input: ${matchedRules.map((r) => r.message).join(' ')}`,
    matchedRules: matchedRules.map((r) => r.id),
  };
}

export function getLevelCatalog() {
  return DISCHARGE_SCENARIO_LEVELS;
}

export function loadScenarios(scenarios = DISCHARGE_CONTINUITY_SCENARIOS) {
  if (!Array.isArray(scenarios)) return [];
  return scenarios.slice();
}

export function findScenario(slug, scenarios = DISCHARGE_CONTINUITY_SCENARIOS) {
  if (!slug || !Array.isArray(scenarios)) return null;
  return scenarios.find((sc) => sc.slug === slug) || null;
}

export function inspectSourceHealth(source, referenceDate = '2026-12-17') {
  const refMs = Date.parse(referenceDate);
  const verifiedMs = Date.parse(source?.lastVerified || '');
  const ageDays =
    Number.isFinite(refMs) && Number.isFinite(verifiedMs)
      ? Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)))
      : null;

  const isUnverified = source?.verificationStatus !== 'verified';
  const isStale = ageDays === null || ageDays > MAX_SOURCE_AGE_DAYS;

  let warningLabel = 'Verified & Current';
  if (isUnverified) {
    warningLabel = 'Unverified Content — Confirm Locally';
  } else if (isStale) {
    warningLabel = `Stale Verification (${ageDays ?? 'unknown'}d old — >${MAX_SOURCE_AGE_DAYS}d)`;
  }

  return {
    ...source,
    ageDays,
    isUnverified,
    isStale,
    warningLabel,
  };
}

export function summarizeSourceHealth(scenario, referenceDate = '2026-12-17') {
  const sources = Array.isArray(scenario?.sources)
    ? scenario.sources.map((src) => inspectSourceHealth(src, referenceDate))
    : [];
  const unverifiedCount = sources.filter((s) => s.isUnverified).length;
  const staleCount = sources.filter((s) => !s.isUnverified && s.isStale).length;
  const verifiedCount = sources.filter((s) => !s.isUnverified).length;

  return {
    total: sources.length,
    verifiedCount,
    unverifiedCount,
    staleCount,
    hasWarnings: unverifiedCount > 0 || staleCount > 0,
    sources,
  };
}

export function validateScenarioSchema(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const requiredStrings = ['id', 'slug', 'title', 'summary', 'level', 'jurisdiction', 'sourceVersion', 'effectiveDate'];
  for (const key of requiredStrings) {
    if (typeof scenario[key] !== 'string' || !scenario[key].trim()) {
      errors.push(`Missing required string field: ${key}`);
    }
  }

  if (scenario.fictional !== true) {
    errors.push('Scenario must explicitly set fictional: true.');
  }

  if (!scenario.syntheticPatientProfile || scenario.syntheticPatientProfile.containsRealPii !== false) {
    errors.push('syntheticPatientProfile.containsRealPii must be false.');
  }

  if (!Array.isArray(scenario.sources) || scenario.sources.length === 0) {
    errors.push('Scenario must include at least one source entry.');
  } else {
    scenario.sources.forEach((src, idx) => {
      if (!src.id || !src.title || !src.jurisdiction || !src.sourceVersion || !src.effectiveDate || !src.lastVerified) {
        errors.push(`Source[${idx}] is missing required provenance metadata (id, title, jurisdiction, sourceVersion, effectiveDate, lastVerified).`);
      }
      if (!['verified', 'unverified'].includes(src.verificationStatus)) {
        errors.push(`Source[${idx}] has invalid verificationStatus.`);
      }
    });
  }

  if (!Array.isArray(scenario.stages) || scenario.stages.length < 3) {
    errors.push('Scenario must contain at least 3 stages (coordination_audit, branching, debrief).');
  } else {
    const audit = scenario.stages.find((s) => s.type === 'coordination_audit');
    const branching = scenario.stages.find((s) => s.type === 'branching');
    const debrief = scenario.stages.find((s) => s.type === 'debrief');

    if (!audit || !Array.isArray(audit.items) || audit.items.length === 0 || !Array.isArray(audit.targets) || audit.targets.length === 0) {
      errors.push('coordination_audit stage must define targets and items.');
    } else {
      const targetIds = new Set(audit.targets.map((t) => t.id));
      audit.items.forEach((item) => {
        if (!targetIds.has(item.recommendedTarget)) {
          errors.push(`Audit item ${item.id} references unknown target ${item.recommendedTarget}.`);
        }
      });
    }

    if (!branching || !branching.entryNodeId || !branching.nodes || !branching.nodes[branching.entryNodeId]) {
      errors.push('branching stage must define a valid entryNodeId and nodes map.');
    } else {
      const nodeIds = new Set(Object.keys(branching.nodes));
      Object.values(branching.nodes).forEach((node) => {
        if (!Array.isArray(node.options) || node.options.length < 2) {
          errors.push(`Branch node ${node.id} must have at least 2 options.`);
          return;
        }
        node.options.forEach((opt) => {
          if (opt.nextNodeId !== null && !nodeIds.has(opt.nextNodeId)) {
            errors.push(`Option ${opt.id} on node ${node.id} points to missing node ${opt.nextNodeId}.`);
          }
          if (opt.nextNodeId === node.id) {
            errors.push(`Option ${opt.id} on node ${node.id} cannot self-loop.`);
          }
        });
      });
    }

    if (!debrief) {
      errors.push('Scenario must include a debrief stage.');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function getStageByIndex(scenario, index) {
  if (!scenario || !Array.isArray(scenario.stages)) return null;
  return scenario.stages[index] || null;
}

export function createSessionState(scenario, options = {}) {
  const mode = options.mode === GAME_MODES.PRACTICE ? GAME_MODES.PRACTICE : GAME_MODES.GUIDED;
  const branchingStage = scenario?.stages?.find((s) => s.type === 'branching');
  const now = options.now || new Date().toISOString();

  return {
    schemaVersion: '1.0.0',
    scenarioSlug: scenario?.slug || '',
    mode,
    stageIndex: 0,
    auditAnswers: {},
    auditSubmitted: false,
    auditResult: null,
    currentBranchNodeId: branchingStage?.entryNodeId || null,
    branchCompleted: false,
    branchHistory: [],
    hintsRevealed: {},
    reflectionNote: '',
    reflectionError: '',
    completed: false,
    startedAt: now,
    updatedAt: now,
  };
}

export function setGameMode(session, mode) {
  const nextMode = mode === GAME_MODES.PRACTICE ? GAME_MODES.PRACTICE : GAME_MODES.GUIDED;
  return {
    ...session,
    mode: nextMode,
    updatedAt: new Date().toISOString(),
  };
}

export function setAuditAnswer(session, itemId, targetId) {
  if (!session || session.auditSubmitted) return session;
  return {
    ...session,
    auditAnswers: {
      ...session.auditAnswers,
      [itemId]: targetId,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function scoreAuditStage(stage, answers = {}) {
  if (!stage || !Array.isArray(stage.items)) {
    return { matchedCount: 0, total: 0, complete: false, perItem: [] };
  }
  const targetMap = Object.fromEntries((stage.targets || []).map((t) => [t.id, t.label]));
  const perItem = stage.items.map((item) => {
    const selectedTarget = answers[item.id] || '';
    const isCorrect = selectedTarget === item.recommendedTarget;
    return {
      id: item.id,
      domain: item.domain,
      label: item.label,
      plainLabel: item.plainLabel,
      selectedTarget,
      selectedTargetLabel: targetMap[selectedTarget] || '',
      recommendedTarget: item.recommendedTarget,
      recommendedTargetLabel: targetMap[item.recommendedTarget] || '',
      isCorrect,
      explanation: item.explanation,
      sourceIds: item.sourceIds || [],
    };
  });

  const matchedCount = perItem.filter((row) => row.isCorrect).length;
  const allAnswered = perItem.every((row) => Boolean(row.selectedTarget));

  return {
    matchedCount,
    total: perItem.length,
    complete: allAnswered,
    perItem,
  };
}

export function submitAuditStage(scenario, session) {
  const auditStage = scenario?.stages?.find((s) => s.type === 'coordination_audit');
  if (!auditStage) return session;
  const result = scoreAuditStage(auditStage, session.auditAnswers);
  if (!result.complete) return session;

  return {
    ...session,
    auditSubmitted: true,
    auditResult: result,
    updatedAt: new Date().toISOString(),
  };
}

export function revealHint(session, hintKey) {
  if (!session || !hintKey) return session;
  return {
    ...session,
    hintsRevealed: {
      ...session.hintsRevealed,
      [hintKey]: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function advanceStage(scenario, session, targetIndex) {
  const total = scenario?.stages?.length || 0;
  if (targetIndex < 0 || targetIndex >= total) return session;
  if (targetIndex === 1 && !session.auditSubmitted) return session;
  if (targetIndex === 2 && !session.branchCompleted) return session;
  return {
    ...session,
    stageIndex: targetIndex,
    updatedAt: new Date().toISOString(),
  };
}

export function applyBranchDecision(scenario, session, optionId) {
  const branchingStage = scenario?.stages?.find((s) => s.type === 'branching');
  if (!branchingStage || session.branchCompleted) return session;

  const node = branchingStage.nodes?.[session.currentBranchNodeId];
  if (!node) return session;

  const chosen = node.options.find((opt) => opt.id === optionId);
  if (!chosen) return session;

  const entry = {
    nodeId: node.id,
    nodeTitle: node.title,
    plainNodeTitle: node.plainTitle || node.title,
    optionId: chosen.id,
    optionLabel: chosen.label,
    plainOptionLabel: chosen.plainLabel || chosen.label,
    outcomeTitle: chosen.outcomeTitle,
    outcomeExplanation: chosen.outcomeExplanation,
    plainOutcomeExplanation: chosen.plainOutcomeExplanation || chosen.outcomeExplanation,
    outcomeTone: chosen.outcomeTone || 'constructive',
    readinessDelta: chosen.readinessDelta || {},
    sourceIds: chosen.sourceIds || [],
    evidenceRule: chosen.evidenceRule || '',
  };

  const nextHistory = [...(session.branchHistory || []), entry];
  const reachedEnd = chosen.nextNodeId === null;

  return {
    ...session,
    currentBranchNodeId: chosen.nextNodeId,
    branchCompleted: reachedEnd,
    branchHistory: nextHistory,
    stageIndex: reachedEnd ? 2 : session.stageIndex,
    completed: reachedEnd,
    updatedAt: new Date().toISOString(),
  };
}

export function updateReflectionNote(session, rawText) {
  const guard = detectProhibitedPersonalInput(rawText);
  if (guard.blocked) {
    return {
      ...session,
      reflectionError: guard.reason,
    };
  }
  return {
    ...session,
    reflectionNote: typeof rawText === 'string' ? rawText.slice(0, 500) : '',
    reflectionError: '',
    updatedAt: new Date().toISOString(),
  };
}

export function restartSession(scenario, session) {
  return createSessionState(scenario, { mode: session?.mode || GAME_MODES.GUIDED });
}

export function computeProgressMetrics(scenario, session) {
  const totalStages = scenario?.stages?.length || 3;
  const completedStages =
    (session?.auditSubmitted ? 1 : 0) +
    (session?.branchCompleted ? 1 : 0) +
    (session?.completed ? 1 : 0);

  const pillarReadiness = {
    transport: 25,
    followUp: 25,
    entitlements: 25,
    documents: 25,
  };

  if (session?.auditResult?.perItem) {
    session.auditResult.perItem.forEach((item) => {
      if (item.isCorrect && item.domain in pillarReadiness) {
        pillarReadiness[item.domain] += 25;
      }
    });
  }

  (session?.branchHistory || []).forEach((entry) => {
    CONTINUITY_PILLARS.forEach((pillar) => {
      const delta = Number(entry.readinessDelta?.[pillar] || 0);
      pillarReadiness[pillar] += delta;
    });
  });

  CONTINUITY_PILLARS.forEach((pillar) => {
    pillarReadiness[pillar] = Math.max(0, Math.min(100, pillarReadiness[pillar]));
  });

  const overallReadiness = Math.round(
    CONTINUITY_PILLARS.reduce((sum, p) => sum + pillarReadiness[p], 0) / CONTINUITY_PILLARS.length
  );

  let readinessBand = 'Early Practice';
  if (overallReadiness >= 80) {
    readinessBand = 'Coordinated Civic Handoff';
  } else if (overallReadiness >= 55) {
    readinessBand = 'Building Continuity';
  }

  const citationIds = new Set();
  if (session?.auditResult?.perItem) {
    session.auditResult.perItem.forEach((it) => (it.sourceIds || []).forEach((id) => citationIds.add(id)));
  }
  (session?.branchHistory || []).forEach((entry) => {
    (entry.sourceIds || []).forEach((id) => citationIds.add(id));
  });

  return {
    stageNumber: Math.min(totalStages, (session?.stageIndex || 0) + 1),
    totalStages,
    completedStages,
    percentComplete: Math.round((completedStages / totalStages) * 100),
    hintsUsedCount: Object.values(session?.hintsRevealed || {}).filter(Boolean).length,
    decisionCount: (session?.branchHistory || []).length,
    citationsCount: citationIds.size,
    pillarReadiness,
    overallReadiness,
    readinessBand,
  };
}

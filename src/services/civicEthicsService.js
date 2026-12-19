/**
 * Core deterministic engine for Civic Ethics Dilemma Simulator (#3559).
 *
 * Responsibilities:
 * - Schema validation for scenarios, levels, branching nodes, redaction fields, hints, and sources.
 * - Deterministic branching state transitions, hint reveals, and redaction/minimisation decisions.
 * - Evidence-backed, non-competitive principle scoring (transparency, privacy, publicInterest, harmPrevention).
 * - Source provenance health checks (verified / stale / unverified + age > 365 days).
 * - Progress payload versioning and migration.
 */

import {
  ETHICS_PRINCIPLE_KEYS,
  ETHICS_PRINCIPLES,
  ETHICS_SCENARIOS,
  ETHICS_SCHEMA_VERSION,
  REDACTION_ACTION_KEYS,
} from '../data/civicEthicsScenarios';

export const SCHEMA_VERSION = ETHICS_SCHEMA_VERSION;
export const STALE_SOURCE_MAX_DAYS = 365;

export const SIMULATOR_MODES = {
  practice: {
    id: 'practice',
    label: 'Untimed Practice',
    description: 'Explore at your own pace with no timer, ranking, or penalty for using hints.',
  },
  guided: {
    id: 'guided',
    label: 'Guided Reflection',
    description: 'Shows hints upfront alongside competing-principle prompts for deeper learning.',
  },
};

export const EDUCATIONAL_DISCLAIMER =
  'Educational practice only: scores reflect how choices balance competing civic principles inside a fictional scenario. They are never used to infer eligibility, credibility, legal outcomes, or real-world risk.';

export const SYNTHETIC_DATA_NOTICE =
  'Synthetic sample data: never enter Aadhaar numbers, bank details, passwords, OTPs, phone numbers, or real personal documents.';

export const NOT_LIVE_NOTICE =
  'Runs locally in your browser with no live government portal integration, no account requirement, and no background submission.';

const SENSITIVE_FIELD_PATTERNS = [
  { label: '12-digit Aadhaar-like number', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { label: 'OTP or password prompt', regex: /\b(enter your otp|enter password|bank account number)\b/i },
];

export function checkTextForProhibitedPrompts(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return SENSITIVE_FIELD_PATTERNS
    .filter((entry) => entry.regex.test(text))
    .map((entry) => entry.label);
}

export function isSourceStale(source, referenceDate = new Date()) {
  if (!source) return true;
  if (source.verificationStatus === 'stale' || source.verificationStatus === 'unverified') {
    return true;
  }
  const reviewed = source.lastReviewedDate ? new Date(source.lastReviewedDate) : null;
  if (!reviewed || Number.isNaN(reviewed.getTime())) return true;
  const ageDays = (referenceDate.getTime() - reviewed.getTime()) / (1000 * 60 * 60 * 24);
  return ageDays > STALE_SOURCE_MAX_DAYS;
}

export function summarizeSourceHealth(sources = [], referenceDate = new Date()) {
  const counts = { total: sources.length, verified: 0, stale: 0, unverified: 0, flagged: [] };
  sources.forEach((source) => {
    if (source.verificationStatus === 'unverified') {
      counts.unverified += 1;
      counts.flagged.push({ id: source.id, title: source.title, reason: 'unverified' });
    } else if (source.verificationStatus === 'stale' || isSourceStale(source, referenceDate)) {
      counts.stale += 1;
      counts.flagged.push({ id: source.id, title: source.title, reason: 'stale' });
    } else {
      counts.verified += 1;
    }
  });
  return counts;
}

export function validateSourceCitation(source) {
  const errors = [];
  if (!source || typeof source !== 'object') return ['Source must be an object.'];
  if (!source.id) errors.push('Source is missing id.');
  if (!source.title) errors.push(`Source ${source.id || '?'} is missing title.`);
  if (!source.jurisdiction) errors.push(`Source ${source.id || '?'} is missing jurisdiction.`);
  if (!source.effectiveDate) errors.push(`Source ${source.id || '?'} is missing effectiveDate.`);
  if (!['verified', 'stale', 'unverified'].includes(source.verificationStatus)) {
    errors.push(`Source ${source.id || '?'} has invalid verificationStatus.`);
  }
  return errors;
}

export function validateScoresMap(scores, contextLabel) {
  const errors = [];
  if (!scores || typeof scores !== 'object') {
    return [`${contextLabel}: scores object is required.`];
  }
  ETHICS_PRINCIPLE_KEYS.forEach((key) => {
    const val = scores[key];
    if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 3) {
      errors.push(`${contextLabel}: score for "${key}" must be a number between 0 and 3.`);
    }
  });
  return errors;
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') return ['Scenario must be an object.'];
  if (scenario.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`Scenario ${scenario.id || '?'}: schemaVersion must be ${SCHEMA_VERSION}.`);
  }
  if (!scenario.id || !scenario.slug) errors.push('Scenario must include id and slug.');
  if (typeof scenario.level !== 'number' || scenario.level < 1) {
    errors.push(`Scenario ${scenario.id}: level must be a positive number.`);
  }
  if (scenario.synthetic !== true) {
    errors.push(`Scenario ${scenario.id}: must explicitly set synthetic: true.`);
  }
  if (!scenario.jurisdiction || !scenario.effectiveDate) {
    errors.push(`Scenario ${scenario.id}: jurisdiction and effectiveDate are required.`);
  }
  if (!scenario.title || !scenario.summary) {
    errors.push(`Scenario ${scenario.id}: title and summary are required.`);
  }

  const flaggedPrompts = checkTextForProhibitedPrompts(`${scenario.summary} ${scenario.plainSummary || ''}`);
  if (flaggedPrompts.length > 0) {
    errors.push(`Scenario ${scenario.id}: contains prohibited prompt text (${flaggedPrompts.join(', ')}).`);
  }

  const sourceIds = new Set();
  if (!Array.isArray(scenario.sources) || scenario.sources.length === 0) {
    errors.push(`Scenario ${scenario.id}: at least one source citation is required.`);
  } else {
    scenario.sources.forEach((src) => {
      errors.push(...validateSourceCitation(src));
      if (src?.id) sourceIds.add(src.id);
    });
  }

  if (!Array.isArray(scenario.nodes) || scenario.nodes.length === 0) {
    errors.push(`Scenario ${scenario.id}: must include at least one node.`);
    return { valid: errors.length === 0, errors };
  }

  const nodeIds = new Set(scenario.nodes.map((n) => n.id));
  if (!nodeIds.has(scenario.startNodeId)) {
    errors.push(`Scenario ${scenario.id}: startNodeId "${scenario.startNodeId}" does not match any node.`);
  }

  scenario.nodes.forEach((node) => {
    const label = `Scenario ${scenario.id} / node ${node.id}`;
    if (!['branch', 'redaction'].includes(node.type)) {
      errors.push(`${label}: invalid type "${node.type}".`);
    }
    if (!Array.isArray(node.hints) || node.hints.length === 0) {
      errors.push(`${label}: must provide at least one hint.`);
    }
    if (node.type === 'branch') {
      if (!Array.isArray(node.options) || node.options.length < 2) {
        errors.push(`${label}: branch node must define at least 2 options.`);
      } else {
        node.options.forEach((opt) => {
          if (!opt.id || !opt.label || !opt.rationale || !opt.evidence) {
            errors.push(`${label} / option ${opt.id || '?'}: missing id, label, rationale, or evidence.`);
          }
          if (opt.nextNodeId !== 'debrief' && !nodeIds.has(opt.nextNodeId)) {
            errors.push(`${label} / option ${opt.id}: nextNodeId "${opt.nextNodeId}" does not exist.`);
          }
          errors.push(...validateScoresMap(opt.scores, `${label} / option ${opt.id}`));
          (opt.sourceIds || []).forEach((sid) => {
            if (!sourceIds.has(sid)) {
              errors.push(`${label} / option ${opt.id}: unknown sourceId "${sid}".`);
            }
          });
        });
      }
    }
    if (node.type === 'redaction') {
      if (node.nextNodeId !== 'debrief' && !nodeIds.has(node.nextNodeId)) {
        errors.push(`${label}: nextNodeId "${node.nextNodeId}" does not exist.`);
      }
      if (!Array.isArray(node.fields) || node.fields.length === 0) {
        errors.push(`${label}: redaction node must define at least 1 field.`);
      } else {
        node.fields.forEach((field) => {
          if (!REDACTION_ACTION_KEYS.includes(field.recommendedAction)) {
            errors.push(`${label} / field ${field.id}: invalid recommendedAction.`);
          }
          REDACTION_ACTION_KEYS.forEach((actionKey) => {
            const evaluation = field.actionEvaluations?.[actionKey];
            if (!evaluation) {
              errors.push(`${label} / field ${field.id}: missing evaluation for "${actionKey}".`);
            } else {
              if (!evaluation.rationale) {
                errors.push(`${label} / field ${field.id} / ${actionKey}: rationale required.`);
              }
              errors.push(...validateScoresMap(evaluation.scores, `${label} / field ${field.id} / ${actionKey}`));
            }
          });
          (field.sourceIds || []).forEach((sid) => {
            if (!sourceIds.has(sid)) {
              errors.push(`${label} / field ${field.id}: unknown sourceId "${sid}".`);
            }
          });
        });
      }
    }
  });

  return { valid: errors.length === 0, errors };
}

export function loadScenarios(scenarios = ETHICS_SCENARIOS) {
  return [...scenarios]
    .filter((s) => validateScenario(s).valid)
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
}

export function findScenario(slug, scenarios = ETHICS_SCENARIOS) {
  if (!slug) return null;
  return scenarios.find((s) => s.slug === slug || s.id === slug) || null;
}

export function getNodeById(scenario, nodeId) {
  if (!scenario || !nodeId) return null;
  return scenario.nodes.find((n) => n.id === nodeId) || null;
}

export function createSessionState(scenario, { mode = 'practice' } = {}) {
  const safeMode = SIMULATOR_MODES[mode] ? mode : 'practice';
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioId: scenario.id,
    mode: safeMode,
    currentNodeId: scenario.startNodeId,
    completed: false,
    branchDecisions: {},
    redactionDecisions: {},
    revealedHints: {},
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

export function applyBranchDecision(scenario, session, nodeId, optionId) {
  const node = getNodeById(scenario, nodeId);
  if (!node || node.type !== 'branch') return session;
  const option = node.options.find((o) => o.id === optionId);
  if (!option) return session;

  const isDebrief = option.nextNodeId === 'debrief';
  const nextHistory = [
    ...(session.history || []).filter((entry) => entry.nodeId !== nodeId),
    {
      nodeId,
      nodeType: 'branch',
      choiceId: optionId,
      label: option.label,
      rationale: option.rationale,
      evidence: option.evidence,
      scores: option.scores,
      sourceIds: option.sourceIds || [],
    },
  ];

  return {
    ...session,
    branchDecisions: {
      ...(session.branchDecisions || {}),
      [nodeId]: optionId,
    },
    history: nextHistory,
    currentNodeId: option.nextNodeId,
    completed: isDebrief,
    updatedAt: new Date().toISOString(),
  };
}

export function setRedactionChoice(scenario, session, nodeId, fieldId, actionKey) {
  if (!REDACTION_ACTION_KEYS.includes(actionKey)) return session;
  const node = getNodeById(scenario, nodeId);
  if (!node || node.type !== 'redaction') return session;
  if (!node.fields.some((f) => f.id === fieldId)) return session;

  return {
    ...session,
    redactionDecisions: {
      ...(session.redactionDecisions || {}),
      [nodeId]: {
        ...(session.redactionDecisions?.[nodeId] || {}),
        [fieldId]: actionKey,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function isRedactionNodeReady(scenario, session, nodeId) {
  const node = getNodeById(scenario, nodeId);
  if (!node || node.type !== 'redaction') return false;
  const chosen = session.redactionDecisions?.[nodeId] || {};
  return node.fields.every((field) => REDACTION_ACTION_KEYS.includes(chosen[field.id]));
}

export function submitRedactionNode(scenario, session, nodeId) {
  const node = getNodeById(scenario, nodeId);
  if (!node || node.type !== 'redaction') return session;
  if (!isRedactionNodeReady(scenario, session, nodeId)) return session;

  const chosen = session.redactionDecisions?.[nodeId] || {};
  const entries = node.fields.map((field) => {
    const actionKey = chosen[field.id];
    const evaluation = field.actionEvaluations[actionKey];
    return {
      nodeId,
      nodeType: 'redaction',
      fieldId: field.id,
      label: `${field.label}: ${actionKey}`,
      actionKey,
      recommendedAction: field.recommendedAction,
      rationale: evaluation.rationale,
      evidence: `Recommended balanced action: ${field.recommendedAction}.`,
      scores: evaluation.scores,
      sourceIds: field.sourceIds || [],
    };
  });

  const nextHistory = [
    ...(session.history || []).filter((entry) => entry.nodeId !== nodeId),
    ...entries,
  ];
  const isDebrief = node.nextNodeId === 'debrief';

  return {
    ...session,
    history: nextHistory,
    currentNodeId: node.nextNodeId,
    completed: isDebrief,
    updatedAt: new Date().toISOString(),
  };
}

export function revealNextHint(scenario, session, nodeId) {
  const node = getNodeById(scenario, nodeId);
  if (!node) return session;
  const totalHints = (node.hints || []).length;
  const currentCount = session.revealedHints?.[nodeId] || 0;
  const nextCount = Math.min(totalHints, currentCount + 1);
  return {
    ...session,
    revealedHints: {
      ...(session.revealedHints || {}),
      [nodeId]: nextCount,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function computePrincipleSummary(scenario, session) {
  const totals = {};
  const maximums = {};
  ETHICS_PRINCIPLE_KEYS.forEach((key) => {
    totals[key] = 0;
    maximums[key] = 0;
  });

  const evidenceTrail = [];

  (session.history || []).forEach((entry) => {
    ETHICS_PRINCIPLE_KEYS.forEach((key) => {
      totals[key] += Number(entry.scores?.[key] || 0);
      maximums[key] += 3;
    });
    evidenceTrail.push(entry);
  });

  const breakdown = ETHICS_PRINCIPLE_KEYS.map((key) => {
    const score = totals[key];
    const max = maximums[key] || 1;
    const ratio = score / max;
    let reflection = 'Balanced consideration shown across this principle.';
    if (ratio < 0.55) {
      reflection = 'Worth revisiting: choices here left significant risk or blind spots.';
    } else if (ratio < 0.85) {
      reflection = 'Thoughtful trade-off: some nuance could be strengthened further.';
    }
    return {
      key,
      label: ETHICS_PRINCIPLES[key].label,
      plainLabel: ETHICS_PRINCIPLES[key].plainLabel,
      score,
      max,
      percentage: Math.round(ratio * 100),
      reflection,
    };
  });

  const totalScore = ETHICS_PRINCIPLE_KEYS.reduce((sum, key) => sum + totals[key], 0);
  const totalMax = ETHICS_PRINCIPLE_KEYS.reduce((sum, key) => sum + (maximums[key] || 0), 0);
  const overallPercent = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  let learningTakeaway = 'Strong balance of openness, dignity, and public-interest accountability.';
  if (overallPercent < 55) {
    learningTakeaway = 'Great starting run—try replaying a branch to see how severability and minimisation reduce harm.';
  } else if (overallPercent < 85) {
    learningTakeaway = 'Solid reasoning—review the highlighted trade-offs below to compare alternative redaction choices.';
  }

  return {
    totalScore,
    totalMax,
    overallPercent,
    breakdown,
    evidenceTrail,
    learningTakeaway,
    disclaimer: EDUCATIONAL_DISCLAIMER,
    sourceHealth: summarizeSourceHealth(scenario?.sources || []),
  };
}

export function migrateProgressPayload(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.schemaVersion === SCHEMA_VERSION) return payload;

  // Migrate legacy v0 snapshots that used `stageId` instead of `currentNodeId`
  if (!payload.schemaVersion || payload.schemaVersion === 0) {
    return {
      schemaVersion: SCHEMA_VERSION,
      scenarioId: payload.scenarioId,
      mode: SIMULATOR_MODES[payload.mode] ? payload.mode : 'practice',
      currentNodeId: payload.currentNodeId || payload.stageId || 'debrief',
      completed: Boolean(payload.completed),
      branchDecisions: payload.branchDecisions || {},
      redactionDecisions: payload.redactionDecisions || {},
      revealedHints: payload.revealedHints || {},
      history: Array.isArray(payload.history) ? payload.history : [],
      updatedAt: payload.updatedAt || new Date().toISOString(),
    };
  }

  return null;
}

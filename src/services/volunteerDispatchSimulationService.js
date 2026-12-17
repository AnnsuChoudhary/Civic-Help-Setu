/**
 * Community Volunteer Dispatch Simulation Engine (#3577)
 *
 * Pure, deterministic, client-side simulation engine for untimed, non-competitive
 * training on non-emergency civic volunteer drives.
 *
 * Covers:
 *  - Skill & language matching
 *  - Granular volunteer consent compliance
 *  - Safeguarding & credential-boundary gates (zero PII/IDs/OTPs/financials)
 *  - Workload fairness & shift-hour caps
 *  - Branching multi-stage decisions, tiered hints, and immutable audit trails
 *  - Source provenance, stale-source (>180d) and unverified-content warnings
 *  - Schema validation & save-state migration
 */

import scenarios from '../data/volunteerDispatchScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_REFERENCE_DAYS = 180;
export const DEFAULT_REFERENCE_DATE = '2026-12-17';

export const GAME_MODES = {
  PRACTICE: 'practice',
  GUIDED_AUDIT: 'guided_audit',
};

export const LEVEL_ORDER = {
  foundational: 1,
  intermediate: 2,
  advanced: 3,
};

export const EDUCATIONAL_DISCLAIMER =
  'Educational simulation only. Game scores and feedback are practice reflections and are NEVER a legal determination, volunteer eligibility decision, background clearance, or safeguarding risk assessment.';

export const PLAIN_EDUCATIONAL_DISCLAIMER =
  'Practice game only. Your score helps you learn. It is not a legal decision, background check, or risk rating.';

export const NOT_LIVE_NOTICE =
  'Fictional non-emergency civic drive simulation. All volunteers, wards, and records are synthetic. Nothing here requests real identity numbers, credentials, OTPs, or financial details.';

export const PLAIN_NOT_LIVE_NOTICE =
  'Made-up practice drive only. All people and wards are fictional. Never enter real IDs, OTPs, passwords, or bank details.';

const FORBIDDEN_INPUT_PATTERNS = [
  /\benter\s+your\s+(?:aadhaar|pan|otp|password|bank\s+account|pin)\b/i,
  /\bupload\s+(?:aadhaar|passport|pan|id\s+card)\b/i,
  /\blegally\s+(?:cleared|eligible|certified|liable)\b/i,
];

/**
 * Sanitize optional freeform reflection note to prevent control characters
 * and accidental sensitive-number entry.
 */
export function sanitizeReflectionNote(text) {
  if (typeof text !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0b ||
      code === 0x0c ||
      (code >= 0x0e && code <= 0x1f) ||
      code === 0x7f
    ) {
      continue;
    }
    cleaned += text[i];
  }
  return cleaned
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, '[redacted-number]')
    .slice(0, 600);
}

/**
 * Deterministic UTC day difference between two YYYY-MM-DD strings.
 */
export function daysBetweenIsoDates(olderIso, newerIso = DEFAULT_REFERENCE_DATE) {
  if (!olderIso || !newerIso) return null;
  const a = Date.parse(`${String(olderIso).slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${String(newerIso).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

/**
 * Determine freshness/verification status of a single reference entry.
 */
export function evaluateReferenceHealth(ref, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!ref || typeof ref !== 'object') {
    return {
      status: 'unverified',
      isStale: true,
      isUnverified: true,
      ageDays: null,
      warningText: 'Missing reference metadata; treat as unverified.',
    };
  }

  const ageDays = daysBetweenIsoDates(ref.checkedOn || ref.effectiveDate, referenceDate);
  const explicitStatus = ref.verificationStatus || 'unverified';
  const expiredByAge = typeof ageDays === 'number' && ageDays > STALE_REFERENCE_DAYS;

  if (explicitStatus === 'unverified') {
    return {
      status: 'unverified',
      isStale: expiredByAge,
      isUnverified: true,
      ageDays,
      warningText:
        'Unverified content: this draft or community rule has not been verified against a published authority source.',
    };
  }

  if (explicitStatus === 'stale' || expiredByAge) {
    return {
      status: 'stale',
      isStale: true,
      isUnverified: false,
      ageDays,
      warningText: `Stale source warning: last checked ${ageDays !== null ? `${ageDays} days ago` : 'over 180 days ago'}. Verify current local guidance before real-world use.`,
    };
  }

  return {
    status: 'verified',
    isStale: false,
    isUnverified: false,
    ageDays,
    warningText: null,
  };
}

/**
 * Summarize provenance health across all references of a scenario.
 */
export function summarizeSourceHealth(scenario, referenceDate = DEFAULT_REFERENCE_DATE) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  if (refs.length === 0) {
    return {
      total: 0,
      verifiedCount: 0,
      staleCount: 0,
      unverifiedCount: 1,
      hasWarnings: true,
      latestCheckedOn: scenario?.effectiveDate || null,
      details: [],
    };
  }

  const details = refs.map((ref) => ({
    ...ref,
    health: evaluateReferenceHealth(ref, referenceDate),
  }));

  const verifiedCount = details.filter((d) => d.health.status === 'verified').length;
  const staleCount = details.filter((d) => d.health.status === 'stale').length;
  const unverifiedCount = details.filter((d) => d.health.status === 'unverified').length;

  const dates = refs
    .map((r) => r.checkedOn || r.effectiveDate)
    .filter(Boolean)
    .sort();

  return {
    total: refs.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    hasWarnings: staleCount > 0 || unverifiedCount > 0,
    latestCheckedOn: dates.length ? dates[dates.length - 1] : scenario?.effectiveDate || null,
    details,
  };
}

/**
 * Validate a scenario object against the v1.0.0 schema and safety rules.
 * Returns { valid: boolean, errors: string[] }.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  const requiredStrings = [
    'slug',
    'schemaVersion',
    'dataVersion',
    'level',
    'title',
    'plainLanguageTitle',
    'summary',
    'plainLanguageSummary',
    'jurisdiction',
    'sourceVersion',
    'effectiveDate',
    'fictionalNotice',
  ];

  for (const field of requiredStrings) {
    if (typeof scenario[field] !== 'string' || !scenario[field].trim()) {
      errors.push(`Missing or invalid required string field: ${field}`);
    }
  }

  if (!Array.isArray(scenario.volunteers) || scenario.volunteers.length < 2) {
    errors.push('Scenario must define at least 2 fictional volunteers.');
  }

  if (!Array.isArray(scenario.tasks) || scenario.tasks.length < 2) {
    errors.push('Scenario must define at least 2 non-emergency civic drive tasks.');
  }

  if (!Array.isArray(scenario.stages) || scenario.stages.length < 2) {
    errors.push('Scenario must define at least 2 stages.');
  } else {
    const stageIds = new Set(scenario.stages.map((s) => s.id));
    for (const stage of scenario.stages) {
      if (!stage.id || !stage.type || !stage.prompt) {
        errors.push(`Stage ${stage.id || '(unnamed)'} is missing id, type, or prompt.`);
      }
      if (stage.type === 'decision' && (!Array.isArray(stage.options) || stage.options.length < 2)) {
        errors.push(`Decision stage ${stage.id} must have at least 2 options.`);
      }
      if (Array.isArray(stage.options)) {
        for (const opt of stage.options) {
          if (opt.nextStageId && !stageIds.has(opt.nextStageId)) {
            errors.push(`Stage ${stage.id} option ${opt.id} points to unknown nextStageId "${opt.nextStageId}".`);
          }
        }
      }
      if (stage.cleanNextStageId && !stageIds.has(stage.cleanNextStageId)) {
        errors.push(`Stage ${stage.id} cleanNextStageId "${stage.cleanNextStageId}" not found.`);
      }
      if (stage.remediationNextStageId && !stageIds.has(stage.remediationNextStageId)) {
        errors.push(`Stage ${stage.id} remediationNextStageId "${stage.remediationNextStageId}" not found.`);
      }
    }
  }

  if (!scenario.debrief || !scenario.debrief.summary) {
    errors.push('Scenario must include a debrief object with summary.');
  }

  const serialized = JSON.stringify(scenario);
  for (const pattern of FORBIDDEN_INPUT_PATTERNS) {
    if (pattern.test(serialized)) {
      errors.push(`Scenario violates safety/non-determination policy (matched ${pattern.source}).`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Load all validated scenarios sorted by levelOrder then title.
 */
export function loadScenarios(customScenarios = scenarios) {
  return (Array.isArray(customScenarios) ? customScenarios : [])
    .filter((sc) => validateScenario(sc).valid)
    .slice()
    .sort((a, b) => {
      const la = LEVEL_ORDER[a.level] || 99;
      const lb = LEVEL_ORDER[b.level] || 99;
      if (la !== lb) return la - lb;
      return (a.levelNumber || 0) - (b.levelNumber || 0);
    });
}

export function findScenario(slug, customScenarios = scenarios) {
  if (!slug) return null;
  const all = loadScenarios(customScenarios);
  return all.find((sc) => sc.slug === slug) || null;
}

/**
 * Compute projected workload hours per volunteer after applying task assignments.
 * assignments: { [taskId]: volunteerId }
 */
export function computeVolunteerWorkloads(volunteers = [], tasks = [], assignments = {}) {
  const map = new Map();
  for (const vol of volunteers) {
    const baseHours = Number(vol.assignedHoursBeforeDrive || 0);
    map.set(vol.id, {
      volunteerId: vol.id,
      name: vol.name,
      baseHours,
      addedHours: 0,
      totalHours: baseHours,
      maxShiftHours: Number(vol.maxShiftHours || 4),
      assignedTaskIds: [],
      overloaded: false,
      utilizationRatio: 0,
    });
  }

  for (const task of tasks) {
    const volId = assignments[task.id];
    if (!volId || !map.has(volId)) continue;
    const entry = map.get(volId);
    const est = Number(task.estimatedHours || 1);
    entry.addedHours += est;
    entry.totalHours = Number((entry.baseHours + entry.addedHours).toFixed(2));
    entry.assignedTaskIds.push(task.id);
  }

  for (const entry of map.values()) {
    entry.overloaded = entry.totalHours > entry.maxShiftHours;
    entry.utilizationRatio =
      entry.maxShiftHours > 0 ? Number((entry.totalHours / entry.maxShiftHours).toFixed(2)) : 0;
  }

  return Array.from(map.values());
}

/**
 * Compute deterministic workload fairness index (0–100) based on utilization spread
 * among available volunteers and overload penalties.
 */
export function computeFairnessMetrics(workloads = []) {
  if (workloads.length === 0) {
    return { fairnessScore: 100, maxHours: 0, minHours: 0, spreadHours: 0, overloadedIds: [] };
  }
  const totals = workloads.map((w) => w.totalHours);
  const maxHours = Math.max(...totals);
  const minHours = Math.min(...totals);
  const spreadHours = Number((maxHours - minHours).toFixed(2));
  const overloadedIds = workloads.filter((w) => w.overloaded).map((w) => w.volunteerId);

  const avg = totals.reduce((sum, v) => sum + v, 0) / totals.length;
  const meanDeviation =
    totals.reduce((sum, v) => sum + Math.abs(v - avg), 0) / totals.length;

  // Spread + overload penalty, clamped 0..100
  const raw = 100 - meanDeviation * 18 - overloadedIds.length * 22;
  const fairnessScore = Math.max(0, Math.min(100, Math.round(raw)));

  return {
    fairnessScore,
    maxHours,
    minHours,
    spreadHours,
    overloadedIds,
  };
}

/**
 * Evaluate a single task-to-volunteer pairing deterministically across 4 pillars:
 *  1. Consent compliance
 *  2. Safeguarding gate
 *  3. Skill & language matching
 *  4. Shift-load capacity
 */
export function evaluateTaskAssignment(task, volunteer, workloadEntry) {
  if (!task || !volunteer) {
    return {
      taskId: task?.id || '',
      volunteerId: volunteer?.id || '',
      assigned: false,
      consentOk: false,
      safeguardingOk: false,
      capacityOk: false,
      skillMatchPct: 0,
      matchedSkills: [],
      missingSkills: task?.requiredSkills || [],
      languageMatched: false,
      issues: ['No volunteer assigned to this community need.'],
      evidenceCitations: [task?.ruleCitation || 'Rule R-UNASSIGNED: Every priority drive station needs a consented volunteer.'],
    };
  }

  const issues = [];
  const citations = [];

  // 1. Consent check
  const consentScopes = Array.isArray(volunteer.consentScopes) ? volunteer.consentScopes : [];
  const consentOk = !task.requiredConsentScope || consentScopes.includes(task.requiredConsentScope);
  if (!consentOk) {
    issues.push(
      `${volunteer.name} has not consented to "${task.requiredConsentLabel || task.requiredConsentScope}" (consented scopes: ${consentScopes.join(', ') || 'none'}).`
    );
    citations.push(
      task.consentRuleCitation ||
        `Rule C-01: Explicit volunteer opt-in required for "${task.requiredConsentScope}".`
    );
  } else {
    citations.push(`Consent verified for "${task.requiredConsentScope}".`);
  }

  // 2. Safeguarding check
  let safeguardingOk = true;
  const sgStatus = volunteer.safeguardingStatus || 'pending-orientation';
  const sgRule = task.safeguardingRule || 'standard-desk';
  if (sgRule === 'adult-orientation-required' && sgStatus !== 'verified-orientation') {
    safeguardingOk = false;
    issues.push(
      `${volunteer.name} has safeguarding status "${sgStatus}" and cannot be placed on "${task.title}" without completed adult orientation.`
    );
    citations.push(
      task.safeguardingCitation ||
        'Rule SG-02: Completed adult safeguarding orientation required for senior or vulnerable-resident outreach.'
    );
  } else if (sgRule === 'paired-only' && !volunteer.pairedBuddyAvailable && sgStatus !== 'verified-orientation') {
    safeguardingOk = false;
    issues.push(
      `${volunteer.name} cannot take "${task.title}" solo because paired adult supervision is required.`
    );
    citations.push(
      task.safeguardingCitation ||
        'Rule SG-04: Paired supervision required for field/youth outreach.'
    );
  } else if (volunteer.ageBand === 'youth-16-17' && task.restrictMinors) {
    safeguardingOk = false;
    issues.push(
      `${volunteer.name} (youth volunteer 16–17) is restricted from unsupervised or sensitive document-desk handling.`
    );
    citations.push(
      task.safeguardingCitation ||
        'Rule SG-01: Youth volunteers (16–17) are restricted to supervised public-wayfinding or group logistics.'
    );
  } else {
    citations.push(`Safeguarding check passed (${sgStatus}).`);
  }

  // 3. Skill & language match
  const volSkills = new Set(volunteer.skills || []);
  const reqSkills = Array.isArray(task.requiredSkills) ? task.requiredSkills : [];
  const matchedSkills = reqSkills.filter((s) => volSkills.has(s));
  const missingSkills = reqSkills.filter((s) => !volSkills.has(s));

  const volLangs = new Set(volunteer.languages || []);
  const languageMatched = !task.preferredLanguage || volLangs.has(task.preferredLanguage);

  const totalCriteria = reqSkills.length + (task.preferredLanguage ? 1 : 0);
  const metCriteria = matchedSkills.length + (task.preferredLanguage && languageMatched ? 1 : 0);
  const skillMatchPct = totalCriteria > 0 ? Math.round((metCriteria / totalCriteria) * 100) : 100;

  if (missingSkills.length > 0) {
    issues.push(`Missing preferred skills: ${missingSkills.join(', ')}.`);
  }
  if (task.preferredLanguage && !languageMatched) {
    issues.push(`Task prefers ${task.preferredLanguage}; ${volunteer.name} lists ${[...volLangs].join(', ') || 'none'}.`);
  }

  // 4. Capacity / workload check
  const capacityOk = workloadEntry ? !workloadEntry.overloaded : true;
  if (!capacityOk) {
    issues.push(
      `Shift cap exceeded: ${workloadEntry.totalHours}h projected vs ${workloadEntry.maxShiftHours}h maximum.`
    );
    citations.push('Rule WF-03: Respect maximum volunteer shift hours and rest buffers.');
  }

  return {
    taskId: task.id,
    taskTitle: task.title,
    volunteerId: volunteer.id,
    volunteerName: volunteer.name,
    assigned: true,
    consentOk,
    safeguardingOk,
    capacityOk,
    skillMatchPct,
    matchedSkills,
    missingSkills,
    languageMatched,
    issues,
    evidenceCitations: citations,
  };
}

/**
 * Evaluate full allocation matrix for an allocation stage.
 */
export function evaluateDispatchAllocation(scenario, assignments = {}) {
  const volunteers = scenario?.volunteers || [];
  const tasks = scenario?.tasks || [];
  const volMap = new Map(volunteers.map((v) => [v.id, v]));
  const workloads = computeVolunteerWorkloads(volunteers, tasks, assignments);
  const workloadMap = new Map(workloads.map((w) => [w.volunteerId, w]));
  const fairness = computeFairnessMetrics(workloads);

  const taskResults = tasks.map((task) => {
    const volId = assignments[task.id];
    const volunteer = volId ? volMap.get(volId) : null;
    const workloadEntry = volId ? workloadMap.get(volId) : null;
    return evaluateTaskAssignment(task, volunteer, workloadEntry);
  });

  const allAssigned = taskResults.every((r) => r.assigned);
  const consentViolations = taskResults.filter((r) => r.assigned && !r.consentOk).length;
  const safeguardingViolations = taskResults.filter((r) => r.assigned && !r.safeguardingOk).length;
  const capacityViolations = taskResults.filter((r) => r.assigned && !r.capacityOk).length;

  const avgSkillMatch =
    taskResults.length > 0
      ? Math.round(taskResults.reduce((sum, r) => sum + r.skillMatchPct, 0) / taskResults.length)
      : 0;

  const consentScore =
    taskResults.length > 0
      ? Math.max(0, Math.round(((taskResults.filter((r) => r.assigned && r.consentOk).length) / taskResults.length) * 100))
      : 0;

  const safeguardingScore =
    taskResults.length > 0
      ? Math.max(0, Math.round(((taskResults.filter((r) => r.assigned && r.safeguardingOk).length) / taskResults.length) * 100))
      : 0;

  // Weighted practice score (educational reflection only)
  const overallScore = Math.round(
    avgSkillMatch * 0.25 +
      consentScore * 0.3 +
      safeguardingScore * 0.3 +
      fairness.fairnessScore * 0.15
  );

  const needsRemediation =
    !allAssigned ||
    consentViolations > 0 ||
    safeguardingViolations > 0 ||
    capacityViolations > 0 ||
    fairness.fairnessScore < 70;

  return {
    allAssigned,
    taskResults,
    workloads,
    fairness,
    consentViolations,
    safeguardingViolations,
    capacityViolations,
    avgSkillMatch,
    consentScore,
    safeguardingScore,
    fairnessScore: fairness.fairnessScore,
    overallScore,
    needsRemediation,
  };
}

/**
 * Build initial session state for a scenario.
 */
export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const firstStage = scenario?.stages?.[0];
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario?.slug || '',
    dataVersion: scenario?.dataVersion || '1.0.0',
    mode,
    currentStageId: firstStage?.id || null,
    visitedStageIds: firstStage?.id ? [firstStage.id] : [],
    assignments: {},
    allocationEvaluation: null,
    decisions: {},
    hintsRevealed: {},
    auditTrail: [
      {
        seq: 1,
        stageId: firstStage?.id || 'init',
        action: 'SESSION_STARTED',
        summary: `Started "${scenario?.title || 'Simulation'}" in ${mode === GAME_MODES.PRACTICE ? 'Untimed Practice' : 'Guided Audit Challenge'} mode.`,
        ruleRef: 'SIM-INIT',
        outcome: 'neutral',
      },
    ],
    reflectionNote: '',
    scoreBreakdown: {
      allocationScore: 0,
      decisionPoints: 0,
      maxDecisionPoints: 0,
      totalScore: 0,
    },
    completed: false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function getStageById(scenario, stageId) {
  return scenario?.stages?.find((s) => s.id === stageId) || null;
}

export function setGameMode(session, mode) {
  const nextMode = mode === GAME_MODES.GUIDED_AUDIT ? GAME_MODES.GUIDED_AUDIT : GAME_MODES.PRACTICE;
  return {
    ...session,
    mode: nextMode,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Assign a volunteer to a task during an allocation stage (does not commit stage yet).
 */
export function setTaskAssignment(session, taskId, volunteerId) {
  const nextAssignments = { ...(session.assignments || {}) };
  if (!volunteerId) {
    delete nextAssignments[taskId];
  } else {
    nextAssignments[taskId] = volunteerId;
  }
  return {
    ...session,
    assignments: nextAssignments,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Reveal next tiered hint for a given stage.
 */
export function revealHint(session, stage) {
  if (!stage || !Array.isArray(stage.hints) || stage.hints.length === 0) return session;
  const currentCount = Number(session.hintsRevealed?.[stage.id] || 0);
  if (currentCount >= stage.hints.length) return session;
  const nextCount = currentCount + 1;
  const nextSeq = (session.auditTrail?.length || 0) + 1;

  return {
    ...session,
    hintsRevealed: {
      ...(session.hintsRevealed || {}),
      [stage.id]: nextCount,
    },
    auditTrail: [
      ...(session.auditTrail || []),
      {
        seq: nextSeq,
        stageId: stage.id,
        action: 'HINT_VIEWED',
        summary: `Viewed hint ${nextCount} of ${stage.hints.length} for "${stage.title}".`,
        ruleRef: stage.hints[nextCount - 1]?.ruleRef || 'HINT',
        outcome: 'neutral',
      },
    ],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Submit and evaluate the allocation stage, appending deterministic audit-trail entries
 * and determining the next stage via branching rules.
 */
export function submitAllocationStage(session, scenario, stage) {
  if (!scenario || !stage) return session;
  const evalResult = evaluateDispatchAllocation(scenario, session.assignments);
  if (!evalResult.allAssigned) return session;

  const baseSeq = session.auditTrail?.length || 0;
  const taskEntries = evalResult.taskResults.map((res, idx) => ({
    seq: baseSeq + idx + 1,
    stageId: stage.id,
    action: 'VOLUNTEER_ASSIGNED',
    summary: `${res.volunteerName} -> ${res.taskTitle} (Skill match ${res.skillMatchPct}%, Consent: ${res.consentOk ? 'OK' : 'MISSING'}, Safeguarding: ${res.safeguardingOk ? 'OK' : 'BLOCKED'}, Capacity: ${res.capacityOk ? 'OK' : 'OVERLOAD'}).`,
    ruleRef: res.evidenceCitations[0] || 'ALLOC-RULE',
    outcome: res.consentOk && res.safeguardingOk && res.capacityOk ? 'aligned' : 'flagged',
  }));

  const fairnessEntry = {
    seq: baseSeq + taskEntries.length + 1,
    stageId: stage.id,
    action: 'WORKLOAD_FAIRNESS_CHECK',
    summary: `Workload fairness score ${evalResult.fairnessScore}/100 (shift spread ${evalResult.fairness.spreadHours}h across ${evalResult.workloads.length} volunteers).`,
    ruleRef: 'WF-01',
    outcome: evalResult.fairnessScore >= 70 ? 'aligned' : 'flagged',
  };

  const nextStageId = evalResult.needsRemediation
    ? stage.remediationNextStageId || stage.cleanNextStageId || null
    : stage.cleanNextStageId || null;

  const nextScoreBreakdown = recomputeScoreBreakdown(
    scenario,
    evalResult.overallScore,
    session.decisions
  );

  return {
    ...session,
    allocationEvaluation: evalResult,
    auditTrail: [...(session.auditTrail || []), ...taskEntries, fairnessEntry],
    scoreBreakdown: nextScoreBreakdown,
    pendingNextStageId: nextStageId,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Apply a branching decision option on a decision stage.
 */
export function applyStageDecision(session, scenario, stage, optionId) {
  if (!scenario || !stage || !Array.isArray(stage.options)) return session;
  const option = stage.options.find((o) => o.id === optionId);
  if (!option) return session;

  const nextDecisions = {
    ...(session.decisions || {}),
    [stage.id]: {
      optionId: option.id,
      isBestPractice: Boolean(option.isBestPractice),
      points: Number(option.points || 0),
      ruleRef: option.ruleRef || stage.ruleRef || 'DECISION',
      nextStageId: option.nextStageId || null,
    },
  };

  const nextSeq = (session.auditTrail?.length || 0) + 1;
  const auditEntry = {
    seq: nextSeq,
    stageId: stage.id,
    action: 'BRANCH_DECISION',
    summary: `${stage.title}: Selected "${option.label}" (${option.isBestPractice ? 'Aligned with consent/safeguarding standards' : 'Needs caution — see rule note'}).`,
    ruleRef: option.ruleRef || stage.ruleRef || 'DECISION',
    outcome: option.isBestPractice ? 'aligned' : 'flagged',
  };

  const allocScore = session.allocationEvaluation?.overallScore || 0;
  const nextScoreBreakdown = recomputeScoreBreakdown(scenario, allocScore, nextDecisions);

  return {
    ...session,
    decisions: nextDecisions,
    auditTrail: [...(session.auditTrail || []), auditEntry],
    scoreBreakdown: nextScoreBreakdown,
    pendingNextStageId: option.nextStageId || null,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Advance to the next stage (or mark scenario completed if no further stage).
 */
export function advanceStage(session, scenario) {
  if (!scenario) return session;
  const currentStage = getStageById(scenario, session.currentStageId);
  if (!currentStage) return session;

  let nextStageId = session.pendingNextStageId || null;
  if (!nextStageId && currentStage.type === 'decision') {
    const chosen = session.decisions?.[currentStage.id];
    nextStageId = chosen?.nextStageId || null;
  }

  if (!nextStageId) {
    const nextSeq = (session.auditTrail?.length || 0) + 1;
    return {
      ...session,
      completed: true,
      pendingNextStageId: null,
      auditTrail: [
        ...(session.auditTrail || []),
        {
          seq: nextSeq,
          stageId: currentStage.id,
          action: 'SIMULATION_COMPLETED',
          summary: `Completed "${scenario.title}" debrief and audit review.`,
          ruleRef: 'SIM-END',
          outcome: 'aligned',
        },
      ],
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  const visited = session.visitedStageIds.includes(nextStageId)
    ? session.visitedStageIds
    : [...session.visitedStageIds, nextStageId];

  return {
    ...session,
    currentStageId: nextStageId,
    visitedStageIds: visited,
    pendingNextStageId: null,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function updateReflectionNote(session, note) {
  return {
    ...session,
    reflectionNote: sanitizeReflectionNote(note),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

function recomputeScoreBreakdown(scenario, allocationScore, decisions = {}) {
  const decisionList = Object.values(decisions || {});
  const decisionPoints = decisionList.reduce((sum, d) => sum + Number(d.points || 0), 0);

  // Max points achievable along answered decision stages
  const stagesById = new Map((scenario?.stages || []).map((s) => [s.id, s]));
  let maxDecisionPoints = 0;
  for (const stageId of Object.keys(decisions || {})) {
    const st = stagesById.get(stageId);
    if (st && Array.isArray(st.options)) {
      maxDecisionPoints += Math.max(...st.options.map((o) => Number(o.points || 0)), 0);
    }
  }

  const decisionPct =
    maxDecisionPoints > 0 ? Math.round((decisionPoints / maxDecisionPoints) * 100) : 100;
  const totalScore = Math.round(allocationScore * 0.5 + decisionPct * 0.5);

  return {
    allocationScore,
    decisionPoints,
    maxDecisionPoints,
    totalScore,
  };
}

/**
 * Migrate or validate a saved progress snapshot loaded from storage.
 */
export function migrateProgressPayload(rawSnapshot, scenario) {
  if (!rawSnapshot || typeof rawSnapshot !== 'object' || !scenario) {
    return { status: 'empty', session: null, reason: null };
  }
  if (rawSnapshot.scenarioSlug !== scenario.slug) {
    return { status: 'empty', session: null, reason: 'slug_mismatch' };
  }
  const stageExists =
    rawSnapshot.completed || Boolean(getStageById(scenario, rawSnapshot.currentStageId));
  if (!stageExists) {
    return { status: 'migrated_reset', session: createSessionState(scenario), reason: 'stage_changed' };
  }

  return {
    status: 'ok',
    session: {
      ...createSessionState(scenario, rawSnapshot.mode),
      ...rawSnapshot,
      reflectionNote: sanitizeReflectionNote(rawSnapshot.reflectionNote || ''),
    },
    reason: null,
  };
}

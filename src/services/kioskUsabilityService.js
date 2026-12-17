/**
 * Data-driven Public Digital Kiosk Usability Challenge Engine (#3576).
 *
 * Reusable, deterministic, untimed practice engine:
 * - Validates scenario definitions, branching graphs, citations, and synthetic-only guardrails.
 * - Evaluates source currency (jurisdiction, version, effectiveDate, stale-source & unverified flags).
 * - Manages multi-stage gameplay: Stage 1 (Inspect Screen), Stage 2 (Branching Decision), Stage 3 (Measurable Fixes).
 * - Computes deterministic usability scores & measurable metric deltas with constructive, non-competitive feedback.
 * - Never treats game scores as a legal determination, eligibility decision, or risk assessment.
 */

import { KIOSK_USABILITY_SCENARIOS } from '../data/kioskUsabilityScenarios/index.js';

export const SCHEMA_VERSION = '1.0.0';
export const STALE_SOURCE_THRESHOLD_DAYS = 180;

export const SYNTHETIC_DATA_NOTICE =
  'Synthetic Practice Lab: All kiosk screens, resident profiles, and token IDs are fictional. Never enter real identity documents, passwords, OTPs, or financial details.';

export const NON_DETERMINATION_NOTICE =
  'Non-Determination Notice: Scores and metrics in this lab measure educational usability practice only. They are not a legal compliance audit, scheme eligibility decision, or official security risk assessment.';

export const ISSUE_CATEGORIES = [
  {
    id: 'confusing_label',
    label: 'Confusing Label',
    plainLabel: 'Confusing Words',
    description: 'Jargon, ambiguous buttons, dark-pattern checkboxes, or unclear error text.',
  },
  {
    id: 'inaccessible_control',
    label: 'Inaccessible Control',
    plainLabel: 'Hard-to-Use Button',
    description: 'Small touch targets, keyboard focus traps, low contrast, or misleading button styling.',
  },
  {
    id: 'language_barrier',
    label: 'Language Barrier',
    plainLabel: 'Language Barrier',
    description: 'Technical codes, English-only medical/legal phrasing, or untranslated language menus.',
  },
  {
    id: 'privacy_risk',
    label: 'Privacy Risk',
    plainLabel: 'Privacy Risk',
    description: 'Shoulder-surfing exposure, unnecessary personal/financial prompts, or missing auto-clear.',
  },
  {
    id: 'compliant',
    label: 'Accessible / Good Pattern',
    plainLabel: 'Works Well',
    description: 'Clear, accessible, privacy-safe control that helps residents complete their task.',
  },
];

export const ISSUE_CATEGORY_MAP = Object.fromEntries(ISSUE_CATEGORIES.map((c) => [c.id, c]));

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Prevent any scenario from containing or requesting real Aadhaar numbers, PANs, passwords, or financial inputs
const PROHIBITED_REAL_DATA_PATTERNS = [
  { name: 'AADHAAR_12_DIGIT', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { name: 'PAN_PATTERN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { name: 'LIVE_CREDENTIAL_PROMPT', regex: /\benter\s+your\s+(?:aadhaar|pan|password|pin|cvv|bank\s+account)\b/i },
];

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function checkNoProhibitedPatterns(text, where, errors) {
  if (typeof text !== 'string') return;
  for (const pat of PROHIBITED_REAL_DATA_PATTERNS) {
    if (pat.regex.test(text)) {
      errors.push(`${where}: contains prohibited real-credential/PII pattern (${pat.name})`);
    }
  }
}

/**
 * Validates a single kiosk usability scenario object against the data contract.
 */
export function validateKioskScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be a non-null object'] };
  }

  if (!isNonEmptyString(scenario.id)) errors.push('Scenario missing id');
  if (!isNonEmptyString(scenario.slug)) errors.push('Scenario missing slug');
  if (scenario.isSynthetic !== true) errors.push('Scenario must explicitly declare isSynthetic: true');
  if (!isNonEmptyString(scenario.title)) errors.push('Scenario missing title');
  if (!isNonEmptyString(scenario.subtitle)) errors.push('Scenario missing subtitle');

  checkNoProhibitedPatterns(scenario.title, 'scenario.title', errors);
  checkNoProhibitedPatterns(scenario.subtitle, 'scenario.subtitle', errors);

  // Resident & Kiosk metadata
  if (!scenario.residentProfile || !isNonEmptyString(scenario.residentProfile.name)) {
    errors.push('Scenario missing residentProfile.name');
  } else {
    checkNoProhibitedPatterns(scenario.residentProfile.name, 'residentProfile.name', errors);
  }
  if (!scenario.kioskMeta || !isNonEmptyString(scenario.kioskMeta.kioskId)) {
    errors.push('Scenario missing kioskMeta.kioskId');
  }

  // Provenance & legal currency
  const prov = scenario.provenance;
  const citationIds = new Set();
  if (!prov || typeof prov !== 'object') {
    errors.push('Scenario missing provenance metadata');
  } else {
    if (!isNonEmptyString(prov.jurisdiction)) errors.push('Provenance missing jurisdiction');
    if (!isNonEmptyString(prov.sourceVersion)) errors.push('Provenance missing sourceVersion');
    if (!ISO_DATE_RE.test(prov.effectiveDate || '')) errors.push('Provenance effectiveDate must be YYYY-MM-DD');
    if (!ISO_DATE_RE.test(prov.lastVerified || '')) errors.push('Provenance lastVerified must be YYYY-MM-DD');
    if (!['verified', 'stale', 'unverified'].includes(prov.verificationStatus)) {
      errors.push('Provenance verificationStatus must be verified, stale, or unverified');
    }
    const citations = Array.isArray(prov.citations) ? prov.citations : [];
    if (citations.length === 0) errors.push('Provenance must include at least one citation');
    citations.forEach((cit, idx) => {
      if (!isNonEmptyString(cit?.id)) errors.push(`Citation ${idx} missing id`);
      else citationIds.add(cit.id);
      if (!isNonEmptyString(cit?.title)) errors.push(`Citation ${idx} missing title`);
      if (!isNonEmptyString(cit?.sourceVersion)) errors.push(`Citation ${idx} missing sourceVersion`);
      if (!ISO_DATE_RE.test(cit?.effectiveDate || '')) errors.push(`Citation ${idx} effectiveDate must be YYYY-MM-DD`);
      if (!['verified', 'stale', 'unverified'].includes(cit?.verificationStatus)) {
        errors.push(`Citation ${idx} verificationStatus invalid`);
      }
    });
  }

  // Baseline metrics
  const base = scenario.baselineMetrics;
  if (!base || typeof base !== 'object') {
    errors.push('Scenario missing baselineMetrics');
  } else {
    ['tapTargetPx', 'contrastRatio', 'readingGradeLevel', 'exposedPersonalFields', 'estimatedCompletionPct'].forEach(
      (field) => {
        if (typeof base[field] !== 'number' || Number.isNaN(base[field])) {
          errors.push(`baselineMetrics.${field} must be a number`);
        }
      }
    );
  }

  // Stages
  const stages = Array.isArray(scenario.stages) ? scenario.stages : [];
  if (stages.length !== 3) {
    errors.push('Scenario must define exactly 3 stages (inspect, branch, fix)');
  } else {
    const [inspectStage, branchStage, fixStage] = stages;

    if (inspectStage?.id !== 'inspect') errors.push('Stage 1 must have id "inspect"');
    const elements = Array.isArray(inspectStage?.elements) ? inspectStage.elements : [];
    if (elements.length < 3) errors.push('Inspect stage must have at least 3 elements');
    const elIds = new Set();
    elements.forEach((el, idx) => {
      if (!isNonEmptyString(el?.id) || elIds.has(el.id)) errors.push(`Inspect element ${idx} needs unique id`);
      elIds.add(el?.id);
      if (!isNonEmptyString(el?.label)) errors.push(`Inspect element ${idx} missing label`);
      if (!ISSUE_CATEGORY_MAP[el?.expectedCategory]) {
        errors.push(`Inspect element ${idx} has invalid expectedCategory: ${el?.expectedCategory}`);
      }
      if (!isNonEmptyString(el?.explanation)) errors.push(`Inspect element ${idx} missing explanation`);
      if (!citationIds.has(el?.citationId)) errors.push(`Inspect element ${idx} references unknown citationId`);
      checkNoProhibitedPatterns(el?.label, `element[${idx}].label`, errors);
      checkNoProhibitedPatterns(el?.previewSnippet, `element[${idx}].previewSnippet`, errors);
    });

    if (branchStage?.id !== 'branch') errors.push('Stage 2 must have id "branch"');
    const nodes = branchStage?.nodes || {};
    if (!isNonEmptyString(branchStage?.startNodeId) || !nodes[branchStage.startNodeId]) {
      errors.push('Branch stage startNodeId must exist in nodes');
    }
    Object.entries(nodes).forEach(([nodeId, node]) => {
      if (!isNonEmptyString(node?.prompt)) errors.push(`Branch node ${nodeId} missing prompt`);
      const options = Array.isArray(node?.options) ? node.options : [];
      if (options.length < 2) errors.push(`Branch node ${nodeId} needs at least 2 options`);
      options.forEach((opt, idx) => {
        if (!isNonEmptyString(opt?.id)) errors.push(`Branch node ${nodeId} option ${idx} missing id`);
        if (!isNonEmptyString(opt?.label)) errors.push(`Branch node ${nodeId} option ${idx} missing label`);
        if (typeof opt?.points !== 'number') errors.push(`Branch node ${nodeId} option ${idx} points must be numeric`);
        if (opt?.nextNodeId !== null && opt?.nextNodeId !== undefined && !nodes[opt.nextNodeId]) {
          errors.push(`Branch node ${nodeId} option ${idx} points to missing node ${opt.nextNodeId}`);
        }
        if (!citationIds.has(opt?.citationId)) {
          errors.push(`Branch node ${nodeId} option ${idx} references unknown citationId`);
        }
      });
    });

    if (fixStage?.id !== 'fix') errors.push('Stage 3 must have id "fix"');
    const fixes = Array.isArray(fixStage?.fixes) ? fixStage.fixes : [];
    if (fixes.length < 3) errors.push('Fix stage must define at least 3 candidate fixes');
    const fixIds = new Set();
    fixes.forEach((fix, idx) => {
      if (!isNonEmptyString(fix?.id) || fixIds.has(fix.id)) errors.push(`Fix ${idx} needs unique id`);
      fixIds.add(fix?.id);
      if (!isNonEmptyString(fix?.title)) errors.push(`Fix ${idx} missing title`);
      if (typeof fix?.recommended !== 'boolean') errors.push(`Fix ${idx} must declare boolean recommended`);
      if (!isNonEmptyString(fix?.measurableOutcome)) errors.push(`Fix ${idx} missing measurableOutcome`);
      if (!citationIds.has(fix?.citationId)) errors.push(`Fix ${idx} references unknown citationId`);
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateAllKioskScenarios(scenarios = KIOSK_USABILITY_SCENARIOS) {
  const results = scenarios.map((sc) => ({
    id: sc?.id || 'unknown',
    slug: sc?.slug || 'unknown',
    ...validateKioskScenario(sc),
  }));
  return {
    allValid: results.every((r) => r.valid),
    results,
  };
}

/**
 * Assesses source currency, staleness (> STALE_SOURCE_THRESHOLD_DAYS), and unverified citations.
 */
export function assessSourceCurrency(scenario, referenceDateStr = new Date().toISOString().slice(0, 10)) {
  const prov = scenario?.provenance;
  if (!prov) {
    return {
      isStale: true,
      daysSinceVerified: null,
      hasUnverifiedContent: true,
      unverifiedCitations: [],
      staleCitations: [],
      warnings: ['Provenance metadata is missing; treat all kiosk rules as unverified.'],
    };
  }

  const refMs = Date.parse(`${referenceDateStr}T00:00:00Z`);
  const verMs = Date.parse(`${prov.lastVerified}T00:00:00Z`);
  const daysSinceVerified =
    Number.isFinite(refMs) && Number.isFinite(verMs)
      ? Math.max(0, Math.round((refMs - verMs) / (1000 * 60 * 60 * 24)))
      : null;

  const isStale =
    prov.verificationStatus === 'stale' ||
    (daysSinceVerified !== null && daysSinceVerified > STALE_SOURCE_THRESHOLD_DAYS);

  const citations = Array.isArray(prov.citations) ? prov.citations : [];
  const unverifiedCitations = citations.filter((c) => c.verificationStatus === 'unverified');
  const staleCitations = citations.filter((c) => {
    if (c.verificationStatus === 'stale') return true;
    const cMs = Date.parse(`${c.lastVerified}T00:00:00Z`);
    return Number.isFinite(refMs) && Number.isFinite(cMs) && Math.round((refMs - cMs) / 86400000) > STALE_SOURCE_THRESHOLD_DAYS;
  });

  const hasUnverifiedContent =
    prov.verificationStatus === 'unverified' || unverifiedCitations.length > 0;

  const warnings = [];
  if (isStale) {
    warnings.push(
      `Stale Source Warning: Primary kiosk reference was last verified on ${prov.lastVerified} (${daysSinceVerified ?? 'many'} days ago). Re-verify local rules before applying outside this lab.`
    );
  }
  if (hasUnverifiedContent) {
    warnings.push(
      `Unverified Content Flag: ${unverifiedCitations.length} citation(s) are marked unverified draft notes and should be confirmed with the issuing office.`
    );
  }
  if (!isStale && staleCitations.length > 0) {
    warnings.push(
      `Partial Stale Citation: ${staleCitations.length} supporting citation(s) are older than ${STALE_SOURCE_THRESHOLD_DAYS} days.`
    );
  }

  return {
    isStale,
    daysSinceVerified,
    hasUnverifiedContent,
    unverifiedCitations,
    staleCitations,
    warnings,
  };
}

export function listScenarios() {
  return KIOSK_USABILITY_SCENARIOS.filter((s) => s.available !== false);
}

export function findScenarioBySlug(slug, scenarios = KIOSK_USABILITY_SCENARIOS) {
  if (!slug) return null;
  return scenarios.find((s) => s.slug === slug) || null;
}

/**
 * Creates a fresh deterministic session state for a scenario.
 */
export function createInitialSession(scenario) {
  const branchStage = scenario.stages.find((s) => s.id === 'branch');
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioSlug: scenario.slug,
    stageIndex: 0,
    inspectedAnswers: {}, // elementId -> categoryId
    activeElementId: scenario.stages[0]?.elements?.[0]?.id || null,
    currentBranchNodeId: branchStage?.startNodeId || null,
    branchHistory: [], // [{ nodeId, optionId, quality, points }]
    selectedFixIds: [],
    hintsRevealed: {}, // stageId -> count
    completed: false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function selectInspectElement(session, elementId) {
  return {
    ...session,
    activeElementId: elementId,
  };
}

export function recordInspectionAnswer(session, scenario, elementId, categoryId) {
  if (!ISSUE_CATEGORY_MAP[categoryId]) return session;
  const inspectStage = scenario.stages.find((s) => s.id === 'inspect');
  const exists = inspectStage?.elements?.some((el) => el.id === elementId);
  if (!exists) return session;

  return {
    ...session,
    activeElementId: elementId,
    inspectedAnswers: {
      ...session.inspectedAnswers,
      [elementId]: categoryId,
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function revealStageHint(session, scenario, stageId) {
  const stage = scenario.stages.find((s) => s.id === stageId);
  const maxHints = Array.isArray(stage?.hints) ? stage.hints.length : 0;
  const current = session.hintsRevealed?.[stageId] || 0;
  if (current >= maxHints) return session;
  return {
    ...session,
    hintsRevealed: {
      ...session.hintsRevealed,
      [stageId]: current + 1,
    },
  };
}

export function selectBranchOption(session, scenario, optionId) {
  const branchStage = scenario.stages.find((s) => s.id === 'branch');
  const nodeId = session.currentBranchNodeId;
  const node = branchStage?.nodes?.[nodeId];
  if (!node) return session;

  const option = node.options.find((o) => o.id === optionId);
  if (!option) return session;

  // Prevent duplicate submission for the same node if user backtracks or double-clicks
  const filteredHistory = session.branchHistory.filter((h) => h.nodeId !== nodeId);

  return {
    ...session,
    currentBranchNodeId: option.nextNodeId ?? null,
    branchHistory: [
      ...filteredHistory,
      {
        nodeId,
        optionId: option.id,
        quality: option.quality,
        points: option.points,
      },
    ],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function toggleUsabilityFix(session, scenario, fixId) {
  const fixStage = scenario.stages.find((s) => s.id === 'fix');
  const exists = fixStage?.fixes?.some((f) => f.id === fixId);
  if (!exists) return session;

  const current = new Set(session.selectedFixIds || []);
  if (current.has(fixId)) current.delete(fixId);
  else current.add(fixId);

  return {
    ...session,
    selectedFixIds: Array.from(current),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function goToStage(session, stageIndex) {
  const clamped = Math.max(0, Math.min(2, stageIndex));
  return {
    ...session,
    stageIndex: clamped,
    completed: false,
  };
}

export function completeChallenge(session) {
  return {
    ...session,
    completed: true,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Computes deterministic projected kiosk usability metrics from baseline + selected fixes.
 */
export function calculateProjectedMetrics(scenario, selectedFixIds = []) {
  const base = scenario.baselineMetrics;
  const fixStage = scenario.stages.find((s) => s.id === 'fix');
  const fixes = fixStage?.fixes || [];
  const selectedSet = new Set(selectedFixIds);

  let tapTargetPx = base.tapTargetPx;
  let contrastRatio = base.contrastRatio;
  let readingGradeLevel = base.readingGradeLevel;
  let exposedPersonalFields = base.exposedPersonalFields;
  let estimatedCompletionPct = base.estimatedCompletionPct;

  fixes.forEach((fix) => {
    if (!selectedSet.has(fix.id)) return;
    const d = fix.metricDeltas || {};
    if (typeof d.tapTargetDelta === 'number') tapTargetPx += d.tapTargetDelta;
    if (typeof d.contrastDelta === 'number') contrastRatio += d.contrastDelta;
    if (typeof d.readingGradeDelta === 'number') readingGradeLevel += d.readingGradeDelta;
    if (typeof d.exposedFieldsDelta === 'number') exposedPersonalFields += d.exposedFieldsDelta;
    if (typeof d.completionDelta === 'number') estimatedCompletionPct += d.completionDelta;
  });

  return {
    tapTargetPx: Math.max(16, Math.round(tapTargetPx)),
    contrastRatio: Math.max(1, Number(contrastRatio.toFixed(1))),
    readingGradeLevel: Math.max(3, Math.round(readingGradeLevel)),
    exposedPersonalFields: Math.max(0, Math.round(exposedPersonalFields)),
    estimatedCompletionPct: Math.max(5, Math.min(98, Math.round(estimatedCompletionPct))),
  };
}

/**
 * Deterministic scoring and non-competitive readiness summary.
 */
export function computeUsabilityScore(session, scenario) {
  const inspectStage = scenario.stages.find((s) => s.id === 'inspect');
  const branchStage = scenario.stages.find((s) => s.id === 'branch');
  const fixStage = scenario.stages.find((s) => s.id === 'fix');

  const elements = inspectStage?.elements || [];
  const inspectResults = elements.map((el) => {
    const picked = session.inspectedAnswers?.[el.id] || null;
    const correct = picked === el.expectedCategory;
    return {
      elementId: el.id,
      label: el.label,
      expectedCategory: el.expectedCategory,
      pickedCategory: picked,
      correct,
      explanation: el.explanation,
      citationId: el.citationId,
    };
  });

  const inspectCorrectCount = inspectResults.filter((r) => r.correct).length;
  const inspectPoints = elements.length
    ? Math.round((inspectCorrectCount / elements.length) * 40)
    : 0;

  // Branching stage max is 40 points (two optimal steps of 20 each, or capped at 40)
  const branchRawPoints = (session.branchHistory || []).reduce((acc, h) => acc + (h.points || 0), 0);
  const branchPoints = Math.min(40, Math.max(0, branchRawPoints));
  const branchComplete = session.currentBranchNodeId === null && (session.branchHistory || []).length > 0;

  // Fix stage: max 20 points. Award for recommended fixes selected, subtract if harmful decoy selected (floor 0)
  const fixes = fixStage?.fixes || [];
  const recommendedFixes = fixes.filter((f) => f.recommended);
  const selectedSet = new Set(session.selectedFixIds || []);
  const chosenRecommended = recommendedFixes.filter((f) => selectedSet.has(f.id)).length;
  const chosenDecoys = fixes.filter((f) => !f.recommended && selectedSet.has(f.id)).length;

  const rawFixRatio = recommendedFixes.length
    ? chosenRecommended / recommendedFixes.length
    : 0;
  const fixPoints = Math.max(0, Math.round(rawFixRatio * 20) - chosenDecoys * 6);

  const totalScore = Math.min(100, inspectPoints + branchPoints + fixPoints);
  const projectedMetrics = calculateProjectedMetrics(scenario, session.selectedFixIds);

  let practiceBand = 'Kiosk Explorer';
  let constructiveSummary =
    'You started auditing the fictional kiosk. Review the uninspected controls and test recommended fixes to see how resident completion rises.';
  if (totalScore >= 85) {
    practiceBand = 'Inclusive Kiosk Architect';
    constructiveSummary =
      'Strong inclusive design practice! You spotted barriers across labels, controls, language, and privacy, and selected measurable fixes that lift projected completion.';
  } else if (totalScore >= 55) {
    practiceBand = 'Barrier Spotter';
    constructiveSummary =
      'Solid progress! You caught several barriers. Revisit the remaining explanations and contrast/privacy fixes to make the simulated kiosk even easier for every resident.';
  }

  const totalHintsUsed = Object.values(session.hintsRevealed || {}).reduce((a, b) => a + b, 0);

  return {
    totalScore,
    maxScore: 100,
    breakdown: {
      inspectPoints,
      inspectMax: 40,
      inspectCorrectCount,
      inspectTotal: elements.length,
      branchPoints,
      branchMax: 40,
      branchComplete,
      fixPoints,
      fixMax: 20,
      chosenRecommended,
      recommendedTotal: recommendedFixes.length,
      chosenDecoys,
    },
    projectedMetrics,
    baselineMetrics: scenario.baselineMetrics,
    practiceBand,
    constructiveSummary,
    totalHintsUsed,
    inspectResults,
    branchStageId: branchStage?.id || 'branch',
    nonDeterminationNotice: NON_DETERMINATION_NOTICE,
  };
}

/**
 * Validates and migrates a stored session snapshot so corrupted/tampered storage falls back cleanly.
 */
export function migrateProgressPayload(raw, scenario) {
  if (!raw || typeof raw !== 'object' || !scenario) return null;
  if (raw.scenarioSlug && raw.scenarioSlug !== scenario.slug) return null;

  const base = createInitialSession(scenario);
  const validElementIds = new Set(scenario.stages[0]?.elements?.map((e) => e.id) || []);
  const validFixIds = new Set(scenario.stages[2]?.fixes?.map((f) => f.id) || []);
  const branchNodes = scenario.stages[1]?.nodes || {};

  const sanitizedAnswers = {};
  if (raw.inspectedAnswers && typeof raw.inspectedAnswers === 'object') {
    for (const [elId, cat] of Object.entries(raw.inspectedAnswers)) {
      if (validElementIds.has(elId) && ISSUE_CATEGORY_MAP[cat]) {
        sanitizedAnswers[elId] = cat;
      }
    }
  }

  const sanitizedFixes = Array.isArray(raw.selectedFixIds)
    ? raw.selectedFixIds.filter((id) => validFixIds.has(id))
    : [];

  const sanitizedBranchHistory = Array.isArray(raw.branchHistory)
    ? raw.branchHistory.filter((h) => h && branchNodes[h.nodeId])
    : [];

  const currentBranchNodeId =
    raw.currentBranchNodeId === null || branchNodes[raw.currentBranchNodeId]
      ? raw.currentBranchNodeId
      : base.currentBranchNodeId;

  const stageIndex =
    typeof raw.stageIndex === 'number' && raw.stageIndex >= 0 && raw.stageIndex <= 2
      ? Math.trunc(raw.stageIndex)
      : 0;

  return {
    ...base,
    stageIndex,
    inspectedAnswers: sanitizedAnswers,
    activeElementId: validElementIds.has(raw.activeElementId) ? raw.activeElementId : base.activeElementId,
    currentBranchNodeId,
    branchHistory: sanitizedBranchHistory,
    selectedFixIds: Array.from(new Set(sanitizedFixes)),
    hintsRevealed: typeof raw.hintsRevealed === 'object' && raw.hintsRevealed ? raw.hintsRevealed : {},
    completed: Boolean(raw.completed),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };
}

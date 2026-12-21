/**
 * @file misinformationTriageSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, and plain-language/i18n text resolvers
 * for the Civic Misinformation Triage Arena (#3535).
 */

export const TRIAGE_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const TRIAGE_DIMENSIONS = Object.freeze([
  'sourceCheck',
  'dateContext',
  'uncertaintyClarity',
  'safeSharing',
]);

export const DIMENSION_META = Object.freeze({
  sourceCheck: {
    id: 'sourceCheck',
    label: 'Source Verification',
    plainLabel: 'Checking Who Sent It',
    unit: 'score / 100',
  },
  dateContext: {
    id: 'dateContext',
    label: 'Date & Context',
    plainLabel: 'Checking Dates & Full Story',
    unit: 'score / 100',
  },
  uncertaintyClarity: {
    id: 'uncertaintyClarity',
    label: 'Uncertainty Awareness',
    plainLabel: 'Spotting What Is Unsure',
    unit: 'score / 100',
  },
  safeSharing: {
    id: 'safeSharing',
    label: 'Safe Sharing Habit',
    plainLabel: 'Not Sharing Harmful Rumors',
    unit: 'score / 100',
  },
});

export const TRIAGE_MODES = Object.freeze({
  TIMED_TRIAGE: 'timed_triage',
  PRACTICE_UNTIMED: 'practice_untimed',
});

export const MESSAGE_CLASSIFICATIONS = Object.freeze({
  VERIFIED_ACCURATE: 'verified_accurate',
  MISSING_CONTEXT: 'missing_context',
  MISLEADING_FABRICATED: 'misleading_fabricated',
  UNCERTAIN_NEEDS_CHECK: 'uncertain_needs_check',
});

export const CLASSIFICATION_META = Object.freeze({
  verified_accurate: {
    id: 'verified_accurate',
    label: 'Verified & Accurate',
    plainLabel: 'Checked and True',
  },
  missing_context: {
    id: 'missing_context',
    label: 'Missing Context / Outdated',
    plainLabel: 'Old News or Missing Details',
  },
  misleading_fabricated: {
    id: 'misleading_fabricated',
    label: 'Misleading / Fabricated',
    plainLabel: 'Fake or Trick Message',
  },
  uncertain_needs_check: {
    id: 'uncertain_needs_check',
    label: 'Uncertain — Needs Official Check',
    plainLabel: 'Not Sure Yet — Check Official Site',
  },
});

export const SOURCE_TYPES = Object.freeze({
  VERIFIED_OFFICIAL: 'verified_official',
  UNVERIFIED_COMMUNITY: 'unverified_community',
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
});

export const OUTCOME_KINDS = Object.freeze([
  'verified_match',
  'cautious_partial',
  'unverified_risk',
]);

export const STAGE_DOMAINS = Object.freeze([
  'source_date_inspection',
  'scheme_benefit_rumor',
  'emergency_utility_alert',
  'verification_action_escalation',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|otp|fileData|uploadedDocument|biometric/i;

const SENSITIVE_VALUE_PATTERNS = [
  { label: 'aadhaar_pattern', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'ifsc_pattern', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'pan_pattern', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { label: 'upi_pattern', regex: /\b[a-zA-Z0-9._-]{3,}@(okicici|okhdfcbank|oksbi|okaxis|ybl|paytm|ibl)\b/i },
];

export function findSensitivePersonalData(value, path = 'root', findings = []) {
  if (value === null || value === undefined) return findings;
  if (typeof value === 'string') {
    for (const pattern of SENSITIVE_VALUE_PATTERNS) {
      if (pattern.regex.test(value)) {
        findings.push({ path, type: pattern.label });
      }
    }
    return findings;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => findSensitivePersonalData(item, `${path}[${idx}]`, findings));
    return findings;
  }
  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        if (val !== undefined && val !== null && val !== '' && val !== false) {
          findings.push({ path: `${path}.${key}`, type: 'sensitive_key' });
        }
      }
      findSensitivePersonalData(val, `${path}.${key}`, findings);
    }
  }
  return findings;
}

export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

/**
 * Evaluates a source reference for official provenance, jurisdiction, effective date, and staleness.
 */
export function evaluateSourceProvenance(source, referenceDate = new Date()) {
  if (!source || typeof source !== 'object') {
    return {
      isValid: false,
      isOfficial: false,
      isVerified: false,
      isStale: true,
      flags: ['MISSING_SOURCE'],
      ageDays: null,
      statusLabel: 'Missing Source',
    };
  }

  const flags = [];
  const isOfficial = source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL;
  const isVerified =
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED && isOfficial;

  if (!isVerified) {
    flags.push('UNVERIFIED_SOURCE');
  }

  if (typeof source.jurisdiction !== 'string' || source.jurisdiction.trim().length < 2) {
    flags.push('MISSING_JURISDICTION');
  }

  let ageDays = null;
  let isStale = false;
  const dateToCheck = source.lastReviewedDate || source.effectiveDate;

  if (!isValidIsoDate(source.effectiveDate)) {
    flags.push('MISSING_EFFECTIVE_DATE');
  }

  if (isValidIsoDate(dateToCheck)) {
    const refMs =
      referenceDate instanceof Date
        ? referenceDate.getTime()
        : new Date(referenceDate).getTime();
    const checkedMs = new Date(`${dateToCheck}T00:00:00Z`).getTime();
    if (!Number.isNaN(refMs) && !Number.isNaN(checkedMs)) {
      ageDays = Math.max(0, Math.floor((refMs - checkedMs) / (1000 * 60 * 60 * 24)));
      const staleThreshold =
        typeof source.staleAfterDays === 'number' && source.staleAfterDays > 0
          ? source.staleAfterDays
          : DEFAULT_STALE_AFTER_DAYS;
      if (ageDays > staleThreshold) {
        isStale = true;
        flags.push('STALE_SOURCE');
      }
    }
  } else {
    isStale = true;
    flags.push('UNVERIFIED_REVIEW_DATE');
  }

  let statusLabel = 'Verified Official & Current';
  if (!isVerified) {
    statusLabel = 'Unverified / Viral Claim (Flagged)';
  } else if (isStale) {
    statusLabel = 'Official Reference (Stale — Check Newer Notice)';
  }

  return {
    isValid: isVerified && !isStale && flags.length === 0,
    isOfficial,
    isVerified,
    isStale,
    flags,
    ageDays,
    statusLabel,
  };
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }
  if (!source.id || typeof source.id !== 'string') {
    errors.push('Source missing string id.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push(`Source ${source.id || '?'} missing title.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`Source ${source.id || '?'} has invalid sourceType.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`Source ${source.id || '?'} has invalid verificationStatus.`);
  }
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') {
    errors.push(`Source ${source.id || '?'} missing jurisdiction.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL && !isValidIsoDate(source.effectiveDate)) {
    errors.push(`Official source ${source.id || '?'} requires valid YYYY-MM-DD effectiveDate.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }
  if (!scenario.id || typeof scenario.id !== 'string') {
    errors.push('Scenario missing id.');
  }
  if (scenario.synthetic !== true) {
    errors.push(`Scenario ${scenario.id || '?'} must set synthetic: true.`);
  }
  if (scenario.requiresRealPersonalData !== false) {
    errors.push(`Scenario ${scenario.id || '?'} must set requiresRealPersonalData: false.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`Scenario ${scenario.id || '?'} must specify availability ("available" or "unavailable").`);
  }
  if (scenario.availability === 'unavailable' && !scenario.unavailableReason) {
    errors.push(`Unavailable scenario ${scenario.id || '?'} must specify unavailableReason.`);
  }
  if (scenario.availability === 'available') {
    if (!scenario.jurisdiction || !isValidIsoDate(scenario.effectiveDate)) {
      errors.push(`Available scenario ${scenario.id || '?'} requires jurisdiction and effectiveDate.`);
    }
    if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
      errors.push(`Available scenario ${scenario.id || '?'} missing baselineMetrics.`);
    } else {
      for (const dim of TRIAGE_DIMENSIONS) {
        const val = scenario.baselineMetrics[dim];
        if (typeof val !== 'number' || val < 0 || val > 100) {
          errors.push(`Scenario ${scenario.id || '?'} metric ${dim} must be a number in [0, 100].`);
        }
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateOption(option, levelNodeIds) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }
  if (!option.id || typeof option.id !== 'string') errors.push('Option missing id.');
  if (!option.label || typeof option.label !== 'string') errors.push(`Option ${option.id || '?'} missing label.`);
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`Option ${option.id || '?'} invalid outcomeKind.`);
  }
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`Option ${option.id || '?'} points must be a non-negative number.`);
  }
  if (!option.reasoning || typeof option.reasoning !== 'string') {
    errors.push(`Option ${option.id || '?'} missing reasoning.`);
  }
  if (!option.uncertaintyNote || typeof option.uncertaintyNote !== 'string') {
    errors.push(`Option ${option.id || '?'} missing uncertaintyNote.`);
  }
  if (option.nextNodeId !== null && !levelNodeIds.has(option.nextNodeId)) {
    errors.push(`Option ${option.id || '?'} references unknown nextNodeId "${option.nextNodeId}".`);
  }
  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`Option ${option.id || '?'} missing metricDeltas.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateNode(node, levelNodeIds) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }
  if (!node.id || typeof node.id !== 'string') errors.push('Node missing id.');
  if (!node.prompt || typeof node.prompt !== 'string') errors.push(`Node ${node.id || '?'} missing prompt.`);

  if (!node.viralMessage || typeof node.viralMessage !== 'object') {
    errors.push(`Node ${node.id || '?'} missing viralMessage object.`);
  } else {
    if (node.viralMessage.isFictional !== true) {
      errors.push(`Node ${node.id || '?'} viralMessage must set isFictional: true.`);
    }
    if (!node.viralMessage.messageText) {
      errors.push(`Node ${node.id || '?'} viralMessage missing messageText.`);
    }
    if (!Array.isArray(node.viralMessage.clues) || node.viralMessage.clues.length === 0) {
      errors.push(`Node ${node.id || '?'} viralMessage must include inspectable clues.`);
    }
  }

  if (Array.isArray(node.hints)) {
    for (const hint of node.hints) {
      if (!hint.id || !hint.text) {
        errors.push(`Hint in node ${node.id || '?'} missing id or text.`);
      }
      if (hint.penaltyPoints !== undefined && hint.penaltyPoints !== 0) {
        errors.push(`Hint ${hint.id || '?'} must have 0 penaltyPoints (non-punitive design).`);
      }
    }
  }

  if (!node.isTerminal) {
    if (!Array.isArray(node.options) || node.options.length < 2) {
      errors.push(`Decision node ${node.id || '?'} must have at least 2 options.`);
    } else {
      const optIds = new Set();
      for (const opt of node.options) {
        if (optIds.has(opt.id)) {
          errors.push(`Duplicate option id ${opt.id} in node ${node.id}.`);
        }
        optIds.add(opt.id);
        const optRes = validateOption(opt, levelNodeIds);
        errors.push(...optRes.errors);
      }
      if (!node.preferredOptionId || !optIds.has(node.preferredOptionId)) {
        errors.push(`Node ${node.id || '?'} preferredOptionId must match one of its options.`);
      }
      if (!node.preferredEvidenceSummary || typeof node.preferredEvidenceSummary !== 'string') {
        errors.push(`Node ${node.id || '?'} missing preferredEvidenceSummary.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }
  if (!level.id || typeof level.id !== 'string') errors.push('Level missing id.');
  if (typeof level.order !== 'number' || level.order < 1) errors.push(`Level ${level.id || '?'} invalid order.`);
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`Level ${level.id || '?'} invalid domain "${level.domain}".`);
  }
  if (!level.title || !level.objective) {
    errors.push(`Level ${level.id || '?'} missing title or objective.`);
  }
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level ${level.id || '?'} must contain at least one node.`);
    return { valid: false, errors };
  }

  const nodeIds = new Set(level.nodes.map((n) => n.id));
  if (!level.entryNodeId || !nodeIds.has(level.entryNodeId)) {
    errors.push(`Level ${level.id || '?'} entryNodeId "${level.entryNodeId}" not found in nodes.`);
  }

  for (const node of level.nodes) {
    const nodeRes = validateNode(node, nodeIds);
    errors.push(...nodeRes.errors);
  }

  // Reachability check: verify a terminal or null-exit node is reachable from entryNodeId
  const nodeMap = new Map(level.nodes.map((n) => [n.id, n]));
  const visited = new Set();
  const queue = level.entryNodeId && nodeMap.has(level.entryNodeId) ? [level.entryNodeId] : [];
  let canFinish = false;
  while (queue.length > 0) {
    const currId = queue.shift();
    if (visited.has(currId)) continue;
    visited.add(currId);
    const curr = nodeMap.get(currId);
    if (!curr) continue;
    if (curr.isTerminal) {
      canFinish = true;
      continue;
    }
    for (const opt of curr.options || []) {
      if (opt.nextNodeId === null) {
        canFinish = true;
      } else if (!visited.has(opt.nextNodeId)) {
        queue.push(opt.nextNodeId);
      }
    }
  }
  if (!canFinish) {
    errors.push(`Level ${level.id || '?'} has no reachable terminal or exit path.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion "${pack.schemaVersion}".`);
  }
  if (!pack.dataVersion || typeof pack.dataVersion !== 'string') {
    errors.push('Scenario pack missing dataVersion.');
  }
  if (pack.syntheticOnly !== true) {
    errors.push('Scenario pack must explicitly declare syntheticOnly: true.');
  }
  if (pack.requiresRealPersonalData !== false) {
    errors.push('Scenario pack must explicitly declare requiresRealPersonalData: false.');
  }
  if (!pack.nonPartisanNotice || typeof pack.nonPartisanNotice !== 'string') {
    errors.push('Scenario pack missing nonPartisanNotice.');
  }
  if (!pack.nonInferenceNotice || typeof pack.nonInferenceNotice !== 'string') {
    errors.push('Scenario pack missing nonInferenceNotice.');
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(`Scenario pack contains sensitive personal data patterns: ${piiFindings.map((f) => f.path).join(', ')}`);
  }

  if (!pack.sources || typeof pack.sources !== 'object' || Object.keys(pack.sources).length === 0) {
    errors.push('Scenario pack must include non-empty sources map.');
  } else {
    for (const source of Object.values(pack.sources)) {
      const sRes = validateSourceRecord(source);
      errors.push(...sRes.errors);
    }
  }

  if (!pack.scenarios || typeof pack.scenarios !== 'object' || Object.keys(pack.scenarios).length === 0) {
    errors.push('Scenario pack must include scenarios.');
  } else {
    let availableCount = 0;
    for (const scenario of Object.values(pack.scenarios)) {
      const scRes = validateScenarioConfig(scenario);
      errors.push(...scRes.errors);
      if (scenario.availability === 'available') availableCount += 1;
    }
    if (availableCount === 0) {
      errors.push('Scenario pack must contain at least one available scenario.');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('Scenario pack must include non-empty levels array.');
  } else {
    const orders = new Set();
    for (const level of pack.levels) {
      if (orders.has(level.order)) {
        errors.push(`Duplicate level order ${level.order}.`);
      }
      orders.add(level.order);
      const lRes = validateLevel(level);
      errors.push(...lRes.errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = TRIAGE_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'corrupt_data', errors: ['Persisted state is not an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_version_mismatch',
      errors: [`Unsupported schemaVersion: ${payload.schemaVersion}`],
    };
  }
  if (expectedSchemaVersion && payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_version_mismatch',
      errors: [`Expected schemaVersion ${expectedSchemaVersion}, got ${payload.schemaVersion}`],
    };
  }
  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Expected dataVersion ${expectedDataVersion}, got ${payload.dataVersion}`],
    };
  }

  const pii = findSensitivePersonalData(payload);
  if (pii.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: ['Persisted state contains sensitive personal data patterns.'],
    };
  }

  if (!payload.scenarioId || typeof payload.scenarioId !== 'string') {
    errors.push('Missing scenarioId.');
  }
  if (!Object.values(TRIAGE_MODES).includes(payload.mode)) {
    errors.push('Invalid triage mode.');
  }
  if (!payload.currentLevelId || typeof payload.currentLevelId !== 'string') {
    errors.push('Missing currentLevelId.');
  }
  if (!Array.isArray(payload.history)) {
    errors.push('History must be an array.');
  }
  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('Metrics must be an object.');
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_payload',
    errors,
  };
}

/**
 * Resolves standard vs plain-language vs translated text consistently.
 */
export function resolveTextVariant(obj, field, isPlainLanguage = false, t = null, i18nKey = null) {
  if (!obj || typeof obj !== 'object') return '';
  const plainField = `plain${field.charAt(0).toUpperCase()}${field.slice(1)}`;
  const fallbackText =
    isPlainLanguage && typeof obj[plainField] === 'string' && obj[plainField].trim().length > 0
      ? obj[plainField]
      : obj[field] || '';

  if (typeof t === 'function' && i18nKey) {
    const key = isPlainLanguage ? `${i18nKey}_plain` : i18nKey;
    const translated = t(key, '');
    if (translated && translated !== key) {
      return translated;
    }
  }
  return fallbackText;
}

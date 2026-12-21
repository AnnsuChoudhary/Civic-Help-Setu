/**
 * @file labourRightsSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, and plain-language/i18n text resolvers
 * for the Labour Rights Workplace Scenario Engine (#3542).
 */

export const LABOUR_RIGHTS_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const WORKPLACE_DIMENSIONS = Object.freeze([
  'wageProtection',
  'workplaceSafety',
  'contractClarity',
  'documentationReadiness',
  'safeEscalation',
]);

export const DIMENSION_META = Object.freeze({
  wageProtection: {
    id: 'wageProtection',
    label: 'Wage & Payment Security',
    plainLabel: 'Pay & Wage Safety',
    unit: 'score / 100',
  },
  workplaceSafety: {
    id: 'workplaceSafety',
    label: 'Occupational Safety',
    plainLabel: 'Physical Safety at Work',
    unit: 'score / 100',
  },
  contractClarity: {
    id: 'contractClarity',
    label: 'Contract & Shift Clarity',
    plainLabel: 'Clear Written Terms',
    unit: 'score / 100',
  },
  documentationReadiness: {
    id: 'documentationReadiness',
    label: 'Evidence & Recordkeeping',
    plainLabel: 'Proof & Written Records',
    unit: 'score / 100',
  },
  safeEscalation: {
    id: 'safeEscalation',
    label: 'Retaliation-Safe Escalation',
    plainLabel: 'Safe Next Steps',
    unit: 'score / 100',
  },
});

export const SIMULATOR_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  CHALLENGE_REFLECTION: 'challenge_reflection',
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
  'safe_preferred',
  'partial_caution',
  'retaliation_or_evidence_risk',
]);

export const STAGE_DOMAINS = Object.freeze([
  'wage_delays',
  'unsafe_conditions',
  'contract_ambiguity',
  'grievance_documentation',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|otp|fileData|uploadedDocument|biometric/i;

const SENSITIVE_VALUE_PATTERNS = [
  { label: 'aadhaar_pattern', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'ifsc_pattern', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'pan_pattern', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  {
    label: 'upi_pattern',
    regex: /\b[a-zA-Z0-9._-]{3,}@(okicici|okhdfcbank|oksbi|ybl|paytm|upi)\b/i,
  },
];

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidIsoDate(val) {
  if (!isNonEmptyString(val) || !ISO_DATE_RE.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
}

function isValidTextBlock(block) {
  if (isNonEmptyString(block)) return true;
  if (!block || typeof block !== 'object') return false;
  if (!isNonEmptyString(block.standard)) return false;
  if (block.plain !== undefined && !isNonEmptyString(block.plain)) return false;
  if (block.i18nKey !== undefined && !isNonEmptyString(block.i18nKey)) return false;
  return true;
}

/**
 * Resolves a text field or `{ standard, plain, i18nKey }` block with Plain Language
 * and LanguageContext translation fallback.
 */
export function resolveTextVariant(block, isPlainLanguage = false, t = null) {
  if (typeof block === 'string') return block;
  if (!block || typeof block !== 'object') return '';

  const fallbackText = isPlainLanguage
    ? block.plain || block.standard || ''
    : block.standard || block.plain || '';

  if (typeof t === 'function' && isNonEmptyString(block.i18nKey)) {
    const key = isPlainLanguage ? `${block.i18nKey}_plain` : block.i18nKey;
    const translated = t(key, fallbackText);
    if (isNonEmptyString(translated) && translated !== key) {
      return translated;
    }
  }

  return fallbackText;
}

/**
 * Recursively inspects an object or array for sensitive personal data keys or patterns.
 * Ensures no real Aadhaar, PAN, IFSC, bank, UPI, password, or OTP data enters scenarios or storage.
 */
export function findSensitivePersonalData(value, path = 'root') {
  const findings = [];

  if (value === null || value === undefined) return findings;

  if (typeof value === 'string') {
    for (const pattern of SENSITIVE_VALUE_PATTERNS) {
      if (pattern.regex.test(value)) {
        findings.push({ path, reason: pattern.label });
      }
    }
    return findings;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      findings.push(...findSensitivePersonalData(item, `${path}[${index}]`));
    });
    return findings;
  }

  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        findings.push({ path: `${path}.${key}`, reason: 'sensitive_key' });
      }
      findings.push(...findSensitivePersonalData(nested, `${path}.${key}`));
    }
  }

  return findings;
}

/**
 * Evaluates a source record's verification status and review freshness relative to referenceDate.
 */
export function evaluateSourceProvenance(
  source,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  if (!source || typeof source !== 'object') {
    return {
      sourceId: '',
      isVerifiedOfficial: false,
      isUnverified: true,
      isStale: true,
      daysSinceReview: null,
      flags: ['INVALID_SOURCE'],
      displayStatus: 'Invalid Source',
    };
  }

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();

  const reviewedTime = isValidIsoDate(source.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : Number.NaN;

  const daysSinceReview = Number.isNaN(reviewedTime)
    ? null
    : Math.max(0, Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24)));

  const isVerifiedOfficial =
    source.official === true &&
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  const isUnverified = !isVerifiedOfficial;
  const isStale = daysSinceReview === null || daysSinceReview > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let displayStatus = 'Verified Official';
  if (isUnverified && isStale) {
    displayStatus = 'Unverified & Stale';
  } else if (isUnverified) {
    displayStatus = 'Unverified Input';
  } else if (isStale) {
    displayStatus = 'Stale Review';
  }

  return {
    sourceId: source.id || '',
    isVerifiedOfficial,
    isUnverified,
    isStale,
    daysSinceReview,
    flags,
    displayStatus,
  };
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }

  if (!isNonEmptyString(source.id)) errors.push('source.id is required.');
  if (!isNonEmptyString(source.title)) errors.push('source.title is required.');
  if (!isNonEmptyString(source.jurisdiction)) errors.push('source.jurisdiction is required.');
  if (!isNonEmptyString(source.authorityName)) errors.push('source.authorityName is required.');
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`source(${source.id}).effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`source(${source.id}).reviewedAt must be YYYY-MM-DD.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`source(${source.id}).sourceType is invalid.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`source(${source.id}).verificationStatus is invalid.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`verified_official source(${source.id}) must set official: true.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`verified_official source(${source.id}) must have an https:// official URL.`);
    }
  }
  if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY && source.official !== false) {
    errors.push(`unverified_community source(${source.id}) must set official: false.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, knownSources = {}) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario config must be an object.'] };
  }

  if (!isNonEmptyString(scenario.id)) errors.push('scenario.id is required.');
  if (scenario.synthetic !== true) {
    errors.push(`scenario(${scenario.id}).synthetic must be true.`);
  }
  if (!isValidTextBlock(scenario.title)) {
    errors.push(`scenario(${scenario.id}).title is invalid.`);
  }
  if (!isNonEmptyString(scenario.jurisdictionCode)) {
    errors.push(`scenario(${scenario.id}).jurisdictionCode is required.`);
  }
  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push(`scenario(${scenario.id}).jurisdiction is required.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`scenario(${scenario.id}).availability must be available or unavailable.`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`unavailable scenario(${scenario.id}) must explain unavailableReason.`);
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push(`scenario(${scenario.id}).effectiveDate must be YYYY-MM-DD.`);
  }

  if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
    errors.push(`scenario(${scenario.id}).baselineMetrics is required.`);
  } else {
    for (const dim of WORKPLACE_DIMENSIONS) {
      const val = scenario.baselineMetrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`scenario(${scenario.id}).baselineMetrics.${dim} must be 0..100.`);
      }
    }
  }

  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push(`scenario(${scenario.id}).verifiedSourceIds must be non-empty.`);
  } else {
    for (const srcId of scenario.verifiedSourceIds) {
      if (!knownSources[srcId]) {
        errors.push(`scenario(${scenario.id}) references unknown source: ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateOption(option, knownSources = {}) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }

  if (!isNonEmptyString(option.id)) errors.push('option.id is required.');
  if (!isValidTextBlock(option.label)) errors.push(`option(${option.id}).label is invalid.`);
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`option(${option.id}).points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`option(${option.id}).outcomeKind is invalid.`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`option(${option.id}).reasoning is invalid.`);
  }
  if (option.nextNodeId !== null && !isNonEmptyString(option.nextNodeId)) {
    errors.push(`option(${option.id}).nextNodeId must be null or a node ID string.`);
  }

  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`option(${option.id}).metricDeltas is required.`);
  } else {
    for (const dim of WORKPLACE_DIMENSIONS) {
      const delta = option.metricDeltas[dim];
      if (typeof delta !== 'number' || Number.isNaN(delta)) {
        errors.push(`option(${option.id}).metricDeltas.${dim} must be a number.`);
      }
    }
  }

  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`option(${option.id}).evidenceSourceIds must contain at least one source.`);
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!knownSources[srcId]) {
        errors.push(`option(${option.id}) references unknown source: ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateNode(node, knownSources = {}, allNodeIds = new Set()) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }

  if (!isNonEmptyString(node.id)) errors.push('node.id is required.');
  if (!isValidTextBlock(node.prompt)) errors.push(`node(${node.id}).prompt is invalid.`);

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`node(${node.id}).hints must be an array.`);
    } else {
      for (const hint of node.hints) {
        if (!hint || !isNonEmptyString(hint.id) || !isValidTextBlock(hint.text)) {
          errors.push(`node(${node.id}) has an invalid hint.`);
        }
      }
    }
  }

  if (node.isTerminal) {
    return { valid: errors.length === 0, errors };
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`node(${node.id}).options must have at least 2 choices.`);
  } else {
    const optionIds = new Set();
    for (const option of node.options) {
      if (optionIds.has(option.id)) {
        errors.push(`node(${node.id}) has duplicate option id: ${option.id}.`);
      }
      optionIds.add(option.id);
      const res = validateOption(option, knownSources);
      errors.push(...res.errors);
      if (option.nextNodeId && !allNodeIds.has(option.nextNodeId)) {
        errors.push(`option(${option.id}) points to missing nextNodeId: ${option.nextNodeId}.`);
      }
    }
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`node(${node.id}).preferredOptionId must match an option id.`);
    }
    if (!isValidTextBlock(node.preferredEvidenceSummary)) {
      errors.push(`node(${node.id}).preferredEvidenceSummary is required.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, knownSources = {}) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }

  if (!isNonEmptyString(level.id)) errors.push('level.id is required.');
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`level(${level.id}).order must be >= 1.`);
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`level(${level.id}).domain is invalid.`);
  }
  if (!isValidTextBlock(level.title)) errors.push(`level(${level.id}).title is invalid.`);
  if (!isValidTextBlock(level.objective)) errors.push(`level(${level.id}).objective is invalid.`);

  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`level(${level.id}).nodes must be non-empty.`);
    return { valid: false, errors };
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (nodeMap.has(node.id)) {
      errors.push(`level(${level.id}) has duplicate node id: ${node.id}.`);
    }
    nodeMap.set(node.id, node);
  }
  const allNodeIds = new Set(nodeMap.keys());

  if (!isNonEmptyString(level.entryNodeId) || !nodeMap.has(level.entryNodeId)) {
    errors.push(`level(${level.id}).entryNodeId must point to an existing node.`);
  }

  for (const node of level.nodes) {
    const res = validateNode(node, knownSources, allNodeIds);
    errors.push(...res.errors);
  }

  // Reachability check: ensure a terminal node or null exit is reachable from entryNodeId
  if (nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const stack = [level.entryNodeId];
    let reachesExit = false;

    while (stack.length > 0) {
      const currId = stack.pop();
      if (visited.has(currId)) continue;
      visited.add(currId);
      const curr = nodeMap.get(currId);
      if (!curr) continue;
      if (curr.isTerminal) {
        reachesExit = true;
        continue;
      }
      for (const opt of curr.options || []) {
        if (opt.nextNodeId === null) {
          reachesExit = true;
        } else if (nodeMap.has(opt.nextNodeId) && !visited.has(opt.nextNodeId)) {
          stack.push(opt.nextNodeId);
        }
      }
    }

    if (!reachesExit) {
      errors.push(`level(${level.id}) cannot reach any terminal exit from entryNodeId.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }

  if (!isNonEmptyString(pack.id)) errors.push('pack.id is required.');
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported pack.schemaVersion: ${pack.schemaVersion}.`);
  }
  if (!isNonEmptyString(pack.dataVersion)) errors.push('pack.dataVersion is required.');
  if (pack.syntheticOnly !== true) errors.push('pack.syntheticOnly must be true.');
  if (!isValidTextBlock(pack.educationalDisclaimer)) {
    errors.push('pack.educationalDisclaimer is required.');
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(
      `Scenario pack contains sensitive PII patterns: ${piiFindings
        .map((f) => `${f.path}:${f.reason}`)
        .join(', ')}`
    );
  }

  const sources = pack.sources || {};
  const sourceEntries = Object.values(sources);
  if (sourceEntries.length === 0) {
    errors.push('pack.sources must include at least one source.');
  } else {
    for (const src of sourceEntries) {
      errors.push(...validateSourceRecord(src).errors);
    }
  }

  const scenarios = Object.values(pack.scenarios || {});
  if (scenarios.length === 0) {
    errors.push('pack.scenarios must include at least one scenario.');
  } else {
    let availableCount = 0;
    for (const scenario of scenarios) {
      if (scenario?.availability === 'available') availableCount += 1;
      errors.push(...validateScenarioConfig(scenario, sources).errors);
    }
    if (availableCount === 0) {
      errors.push('pack.scenarios must include at least one available scenario.');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('pack.levels must include at least one level.');
  } else {
    const levelIds = new Set();
    const orders = new Set();
    for (const level of pack.levels) {
      if (levelIds.has(level.id)) errors.push(`Duplicate level id: ${level.id}`);
      if (orders.has(level.order)) errors.push(`Duplicate level order: ${level.order}`);
      levelIds.add(level.id);
      orders.add(level.order);
      errors.push(...validateLevel(level, sources).errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = LABOUR_RIGHTS_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'invalid_payload', errors: ['Payload must be an object.'] };
  }

  if (payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Expected schemaVersion ${expectedSchemaVersion}, got ${payload.schemaVersion}.`],
    };
  }

  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Expected dataVersion ${expectedDataVersion}, got ${payload.dataVersion}.`],
    };
  }

  const piiFindings = findSensitivePersonalData(payload);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: piiFindings.map((f) => `${f.path}:${f.reason}`),
    };
  }

  if (!isNonEmptyString(payload.scenarioId)) errors.push('scenarioId is required.');
  if (!isNonEmptyString(payload.currentLevelId)) errors.push('currentLevelId is required.');
  if (!isNonEmptyString(payload.currentNodeId)) errors.push('currentNodeId is required.');
  if (!Array.isArray(payload.history)) errors.push('history must be an array.');

  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('metrics object is required.');
  } else {
    for (const dim of WORKPLACE_DIMENSIONS) {
      if (typeof payload.metrics[dim] !== 'number' || Number.isNaN(payload.metrics[dim])) {
        errors.push(`metrics.${dim} must be a number.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_payload',
    errors,
  };
}

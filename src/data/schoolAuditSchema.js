/**
 * @file schoolAuditSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & child-safety PII guards,
 * dated official-source provenance checks, complaint-channel models, and plain-language/i18n
 * text resolvers for the School Infrastructure Audit Quest (#3541).
 */

export const SCHOOL_AUDIT_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const INSPECTION_DIMENSIONS = Object.freeze([
  'toilets',
  'drinkingWater',
  'accessibility',
  'safety',
  'learningResources',
  'electricalSafety',
  'fireSafety',
]);

export const DIMENSION_META = Object.freeze({
  toilets: {
    id: 'toilets',
    label: 'Sanitation & Toilets',
    plainLabel: 'Clean & Working Toilets',
    unit: 'readiness / 100',
  },
  drinkingWater: {
    id: 'drinkingWater',
    label: 'Safe Drinking Water',
    plainLabel: 'Clean Drinking Water',
    unit: 'readiness / 100',
  },
  accessibility: {
    id: 'accessibility',
    label: 'Universal Accessibility',
    plainLabel: 'Ramps & Easy Access for All',
    unit: 'readiness / 100',
  },
  safety: {
    id: 'safety',
    label: 'Campus & Structural Safety',
    plainLabel: 'Safe Building & Playground',
    unit: 'readiness / 100',
  },
  learningResources: {
    id: 'learningResources',
    label: 'Learning Resources & Escalation',
    plainLabel: 'Classrooms, Books & Complaint Channels',
    unit: 'readiness / 100',
  },
  electricalSafety: {
    id: 'electricalSafety',
    label: 'Electrical Safety',
    plainLabel: 'Electrical Systems & Wiring',
    unit: 'readiness / 100',
  },
  fireSafety: {
    id: 'fireSafety',
    label: 'Fire Safety',
    plainLabel: 'Fire Exits & Equipment',
    unit: 'readiness / 100',
  },
});

export const QUEST_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  STRUCTURED_AUDIT: 'structured_audit',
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
  'actionable_evidence',
  'partial_observation',
  'weak_or_misrouted',
]);

export const SEVERITY_LEVELS = Object.freeze(['critical', 'moderate', 'advisory']);

export const STAGE_DOMAINS = Object.freeze([
  'sanitation_toilets',
  'drinking_water',
  'universal_accessibility',
  'campus_safety',
  'learning_and_escalation',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|otp|fileData|uploadedDocument|biometric|studentName|childFace|minorPhoto/i;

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
 * Resolves a string or `{ standard, plain, i18nKey }` block with Plain Language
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
 * Ensures no real Aadhaar, PAN, IFSC, bank, UPI, password, OTP, or child PII enters scenarios or storage.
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
    errors.push(`source(${source.id || '?'}).effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`source(${source.id || '?'}).reviewedAt must be YYYY-MM-DD.`);
  }

  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`source(${source.id || '?'}).sourceType is invalid.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`source(${source.id || '?'}).verificationStatus is invalid.`);
  }

  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`source(${source.id}).official must be true for verified_official.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`source(${source.id}).url must be an https:// official portal URL.`);
    }
  } else if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY) {
    if (source.official !== false) {
      errors.push(`source(${source.id}).official must be false for unverified_community.`);
    }
    if (source.verificationStatus !== VERIFICATION_STATUSES.UNVERIFIED) {
      errors.push(`source(${source.id}).verificationStatus must be unverified.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateComplaintChannel(channel) {
  const errors = [];
  if (!channel || typeof channel !== 'object') {
    return { valid: false, errors: ['Complaint channel must be an object.'] };
  }
  if (!isNonEmptyString(channel.id)) errors.push('channel.id is required.');
  if (!isValidTextBlock(channel.name)) errors.push(`channel(${channel.id}).name is invalid.`);
  if (!isNonEmptyString(channel.tier)) errors.push(`channel(${channel.id}).tier is required.`);
  if (!isValidTextBlock(channel.whenToUse)) {
    errors.push(`channel(${channel.id}).whenToUse is invalid.`);
  }
  if (!isValidTextBlock(channel.requiredEvidence)) {
    errors.push(`channel(${channel.id}).requiredEvidence is invalid.`);
  }
  if (!isNonEmptyString(channel.expectedResponseWindow)) {
    errors.push(`channel(${channel.id}).expectedResponseWindow is required.`);
  }
  if (!isNonEmptyString(channel.jurisdiction)) {
    errors.push(`channel(${channel.id}).jurisdiction is required.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, sourceIds = new Set()) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!isNonEmptyString(scenario.id)) errors.push('scenario.id is required.');
  if (scenario.synthetic !== true) {
    errors.push(`scenario(${scenario.id}).synthetic must be true.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`scenario(${scenario.id}).availability must be available or unavailable.`);
  }
  if (!isValidTextBlock(scenario.title)) {
    errors.push(`scenario(${scenario.id}).title is invalid.`);
  }
  if (!isValidTextBlock(scenario.schoolProfile)) {
    errors.push(`scenario(${scenario.id}).schoolProfile is invalid.`);
  }
  if (!isNonEmptyString(scenario.syntheticSchoolCode)) {
    errors.push(`scenario(${scenario.id}).syntheticSchoolCode is required.`);
  }
  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push(`scenario(${scenario.id}).jurisdiction is required.`);
  }
  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push(`scenario(${scenario.id}).effectiveDate must be YYYY-MM-DD.`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`scenario(${scenario.id}).unavailableReason is required when unavailable.`);
    }
    return { valid: errors.length === 0, errors };
  }

  if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
    errors.push(`scenario(${scenario.id}).baselineMetrics is required.`);
  } else {
    for (const dim of INSPECTION_DIMENSIONS) {
      const val = scenario.baselineMetrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`scenario(${scenario.id}).baselineMetrics.${dim} must be between 0 and 100.`);
      }
    }
  }

  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push(`scenario(${scenario.id}).verifiedSourceIds must be non-empty.`);
  } else {
    for (const srcId of scenario.verifiedSourceIds) {
      if (!sourceIds.has(srcId)) {
        errors.push(`scenario(${scenario.id}) references unknown source ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateOption(
  option,
  nodeId,
  levelNodeIds = new Set(),
  sourceIds = new Set(),
  channelIds = new Set()
) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: [`node(${nodeId}) option must be an object.`] };
  }

  if (!isNonEmptyString(option.id)) errors.push(`node(${nodeId}) option.id is required.`);
  if (!isValidTextBlock(option.label)) {
    errors.push(`option(${option.id}).label is invalid.`);
  }
  if (typeof option.points !== 'number' || option.points < 0) {
    errors.push(`option(${option.id}).points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`option(${option.id}).outcomeKind is invalid.`);
  }
  if (!SEVERITY_LEVELS.includes(option.severity)) {
    errors.push(`option(${option.id}).severity is invalid.`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`option(${option.id}).reasoning is invalid.`);
  }
  if (!isValidTextBlock(option.recordedFinding)) {
    errors.push(`option(${option.id}).recordedFinding is invalid.`);
  }
  if (!isValidTextBlock(option.evidenceCaptured)) {
    errors.push(`option(${option.id}).evidenceCaptured is invalid.`);
  }
  if (!isNonEmptyString(option.recommendedChannelId) || !channelIds.has(option.recommendedChannelId)) {
    errors.push(`option(${option.id}) references unknown complaint channel ${option.recommendedChannelId}.`);
  }

  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`option(${option.id}).metricDeltas is required.`);
  } else {
    for (const dim of INSPECTION_DIMENSIONS) {
      if (typeof option.metricDeltas[dim] !== 'number' || Number.isNaN(option.metricDeltas[dim])) {
        errors.push(`option(${option.id}).metricDeltas.${dim} must be a number.`);
      }
    }
  }

  if (option.nextNodeId !== null && !levelNodeIds.has(option.nextNodeId)) {
    errors.push(`option(${option.id}).nextNodeId(${option.nextNodeId}) not in level nodes.`);
  }

  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`option(${option.id}).evidenceSourceIds must be non-empty.`);
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!sourceIds.has(srcId)) {
        errors.push(`option(${option.id}) references unknown source ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateNode(
  node,
  levelId,
  levelNodeIds = new Set(),
  sourceIds = new Set(),
  channelIds = new Set()
) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: [`level(${levelId}) node must be an object.`] };
  }

  if (!isNonEmptyString(node.id)) errors.push(`level(${levelId}) node.id is required.`);
  if (!isValidTextBlock(node.title)) errors.push(`node(${node.id}).title is invalid.`);
  if (!isValidTextBlock(node.inspectionScene)) {
    errors.push(`node(${node.id}).inspectionScene is invalid.`);
  }
  if (!isValidTextBlock(node.prompt)) errors.push(`node(${node.id}).prompt is invalid.`);

  if (node.isTerminal === true) {
    return { valid: errors.length === 0, errors };
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`node(${node.id}) must have at least 2 options.`);
  } else {
    const optionIds = new Set();
    for (const opt of node.options) {
      const optRes = validateOption(opt, node.id, levelNodeIds, sourceIds, channelIds);
      errors.push(...optRes.errors);
      if (opt?.id) optionIds.add(opt.id);
    }
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`node(${node.id}).preferredOptionId must match one of its options.`);
    }
  }

  if (!isValidTextBlock(node.preferredEvidenceSummary)) {
    errors.push(`node(${node.id}).preferredEvidenceSummary is required.`);
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`node(${node.id}).hints must be an array.`);
    } else {
      for (const hint of node.hints) {
        if (!hint || !isNonEmptyString(hint.id) || !isValidTextBlock(hint.text)) {
          errors.push(`node(${node.id}) contains invalid hint entry.`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, sourceIds = new Set(), channelIds = new Set()) {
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

  const levelNodeIds = new Set(level.nodes.map((n) => n?.id).filter(Boolean));
  if (!isNonEmptyString(level.entryNodeId) || !levelNodeIds.has(level.entryNodeId)) {
    errors.push(`level(${level.id}).entryNodeId must exist in level.nodes.`);
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (node?.id) nodeMap.set(node.id, node);
    const nodeRes = validateNode(node, level.id, levelNodeIds, sourceIds, channelIds);
    errors.push(...nodeRes.errors);
  }

  // Verify at least one terminal or null-exit path is reachable from entryNodeId
  if (nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let reachesEnd = false;
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const current = nodeMap.get(currentId);
      if (!current) continue;
      if (current.isTerminal === true) {
        reachesEnd = true;
        break;
      }
      for (const opt of current.options || []) {
        if (opt.nextNodeId === null) {
          reachesEnd = true;
        } else if (nodeMap.has(opt.nextNodeId) && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
    if (!reachesEnd) {
      errors.push(`level(${level.id}) has no reachable terminal path from entryNodeId.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateObservationEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Observation entry must be an object.'] };
  }
  if (!isNonEmptyString(entry.id)) errors.push('observation.id is required.');
  if (!isNonEmptyString(entry.levelId)) errors.push('observation.levelId is required.');
  if (!isNonEmptyString(entry.domain)) errors.push('observation.domain is required.');
  if (!SEVERITY_LEVELS.includes(entry.severity)) {
    errors.push('observation.severity is invalid.');
  }
  if (!isNonEmptyString(entry.recommendedChannelId)) {
    errors.push('observation.recommendedChannelId is required.');
  }
  if (!Array.isArray(entry.evidenceSourceIds) || entry.evidenceSourceIds.length === 0) {
    errors.push('observation.evidenceSourceIds must be non-empty.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion: ${pack.schemaVersion}.`);
  }
  if (!isNonEmptyString(pack.id)) errors.push('pack.id is required.');
  if (!isNonEmptyString(pack.dataVersion)) errors.push('pack.dataVersion is required.');
  if (pack.syntheticOnly !== true) errors.push('pack.syntheticOnly must be true.');
  if (!isValidTextBlock(pack.childSafetyNotice)) {
    errors.push('pack.childSafetyNotice is required.');
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(`Sensitive personal data detected in pack (${piiFindings[0].path}).`);
  }

  const sourceEntries = Object.values(pack.sources || {});
  if (sourceEntries.length === 0) {
    errors.push('pack.sources must not be empty.');
  }
  const sourceIds = new Set();
  for (const src of sourceEntries) {
    const srcRes = validateSourceRecord(src);
    errors.push(...srcRes.errors);
    if (src?.id) sourceIds.add(src.id);
  }

  const channelEntries = Object.values(pack.complaintChannels || {});
  if (channelEntries.length === 0) {
    errors.push('pack.complaintChannels must not be empty.');
  }
  const channelIds = new Set();
  for (const channel of channelEntries) {
    const chRes = validateComplaintChannel(channel);
    errors.push(...chRes.errors);
    if (channel?.id) channelIds.add(channel.id);
  }

  const scenarioEntries = Object.values(pack.scenarios || {});
  if (scenarioEntries.length === 0) {
    errors.push('pack.scenarios must not be empty.');
  }
  let hasAvailableScenario = false;
  for (const scenario of scenarioEntries) {
    const scRes = validateScenarioConfig(scenario, sourceIds);
    errors.push(...scRes.errors);
    if (scenario?.availability === 'available') {
      hasAvailableScenario = true;
    }
  }
  if (!hasAvailableScenario) {
    errors.push('pack.scenarios must include at least one available scenario.');
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('pack.levels must be a non-empty array.');
  } else {
    for (const lvl of pack.levels) {
      const lvlRes = validateLevel(lvl, sourceIds, channelIds);
      errors.push(...lvlRes.errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = SCHOOL_AUDIT_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'corrupt_payload', errors: ['Payload must be an object.'] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported schemaVersion ${payload.schemaVersion}.`],
    };
  }
  if (expectedSchemaVersion && payload.schemaVersion !== expectedSchemaVersion) {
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

  if (!isNonEmptyString(payload.scenarioId)) errors.push('scenarioId is required.');
  if (!isNonEmptyString(payload.currentLevelId)) errors.push('currentLevelId is required.');
  if (typeof payload.score !== 'number' || payload.score < 0) {
    errors.push('score must be a non-negative number.');
  }
  if (!Array.isArray(payload.history)) errors.push('history must be an array.');
  if (!Array.isArray(payload.observations)) errors.push('observations must be an array.');
  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('metrics object is required.');
  }

  const piiFindings = findSensitivePersonalData(payload);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: [`Sensitive personal data blocked at ${piiFindings[0].path}.`],
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_payload',
    errors,
  };
}

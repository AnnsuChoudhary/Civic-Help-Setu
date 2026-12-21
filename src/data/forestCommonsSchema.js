/**
 * @file forestCommonsSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, and plain-language/i18n text resolvers
 * for the Forest Commons Stewardship Game (#3544).
 */

export const FOREST_GAME_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const STEWARDSHIP_DIMENSIONS = Object.freeze([
  'individualTenure',
  'communityCommons',
  'ecologicalIntegrity',
  'dutyCompliance',
  'participatoryEquity',
]);

export const DIMENSION_META = Object.freeze({
  individualTenure: {
    id: 'individualTenure',
    label: 'Individual & Family Tenure',
    plainLabel: 'Home & Farm Security',
    unit: 'score / 100',
  },
  communityCommons: {
    id: 'communityCommons',
    label: 'Community Commons Governance',
    plainLabel: 'Shared Village Forest Rights',
    unit: 'score / 100',
  },
  ecologicalIntegrity: {
    id: 'ecologicalIntegrity',
    label: 'Ecological Integrity',
    plainLabel: 'Forest & Wildlife Health',
    unit: 'score / 100',
  },
  dutyCompliance: {
    id: 'dutyCompliance',
    label: 'Statutory Duties & Safeguards',
    plainLabel: 'Forest Care Duties & Rules',
    unit: 'score / 100',
  },
  participatoryEquity: {
    id: 'participatoryEquity',
    label: 'Gram Sabha & Inclusive Equity',
    plainLabel: 'Fair Voice for Everyone',
    unit: 'score / 100',
  },
});

export const GAME_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  COLLABORATIVE_REFLECTION: 'collaborative_reflection',
});

export const COLLABORATOR_ROLES = Object.freeze([
  {
    id: 'gram_sabha_facilitator',
    label: 'Gram Sabha Facilitator',
    plainLabel: 'Village Meeting Helper',
    focus: 'Ensures open notice, women’s quorum, and fair resolution records.',
  },
  {
    id: 'frc_mapper',
    label: 'Forest Rights Committee (FRC) Mapper',
    plainLabel: 'Village Map Volunteer',
    focus: 'Cross-checks customary boundaries, oral histories, and Rule 13 evidence.',
  },
  {
    id: 'ecology_steward',
    label: 'CFR Biodiversity Steward',
    plainLabel: 'Forest & Wildlife Caretaker',
    focus: 'Protects headwaters, seasonal harvest limits, and wildlife corridors.',
  },
  {
    id: 'livelihood_delegate',
    label: 'NTFP & Grazing Representative',
    plainLabel: 'Forest Produce & Grazing Voice',
    focus: 'Safeguards equitable seasonal access for landless and pastoralist families.',
  },
]);

export const CLAIM_RIGHT_TYPES = Object.freeze({
  IFR: {
    id: 'IFR',
    label: 'Individual Forest Right (IFR)',
    plainLabel: 'Individual Family Land Right',
    badgeClass: 'fcg-pill--ifr',
    legalBasis: 'FRA Section 3(1)(a) — Individual/family habitation & self-cultivation',
  },
  CR: {
    id: 'CR',
    label: 'Community Right (CR)',
    plainLabel: 'Shared Village Use Right',
    badgeClass: 'fcg-pill--cr',
    legalBasis: 'FRA Section 3(1)(b)-(e) — Nistar, grazing, MFP & water bodies',
  },
  CFR: {
    id: 'CFR',
    label: 'Community Forest Resource (CFR)',
    plainLabel: 'Shared Forest Management Right',
    badgeClass: 'fcg-pill--cfr',
    legalBasis: 'FRA Section 3(1)(i) & Section 5 — Protect, regenerate & conserve commons',
  },
  DUTY_SAFEGUARD: {
    id: 'DUTY_SAFEGUARD',
    label: 'Statutory Duty & Ecological Safeguard',
    plainLabel: 'Protection Duty & Nature Rule',
    badgeClass: 'fcg-pill--duty',
    legalBasis: 'FRA Section 5 & Wildlife/Biodiversity safeguards — Sustainable duty of care',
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
  'optimal_stewardship',
  'tradeoff_caution',
  'commons_strain',
]);

export const STAGE_DOMAINS = Object.freeze([
  'rights_mapping_distinction',
  'ecological_safeguards_corridors',
  'gram_sabha_duties_equity',
  'dispute_resolution_stewardship',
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
    errors.push('source.effectiveDate must be a valid YYYY-MM-DD date.');
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push('source.reviewedAt must be a valid YYYY-MM-DD date.');
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push('source.sourceType is invalid.');
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push('source.verificationStatus is invalid.');
  }

  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) errors.push('Verified official source must set official=true.');
    if (source.verificationStatus !== VERIFICATION_STATUSES.VERIFIED) {
      errors.push('Verified official source must set verificationStatus="verified".');
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push('Verified official source must include an https:// url.');
    }
  } else if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY) {
    if (source.official !== false) errors.push('Unverified source must set official=false.');
    if (source.verificationStatus !== VERIFICATION_STATUSES.UNVERIFIED) {
      errors.push('Unverified source must set verificationStatus="unverified".');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateMapZone(zone) {
  const errors = [];
  if (!zone || typeof zone !== 'object') {
    return { valid: false, errors: ['Map zone must be an object.'] };
  }
  if (!isNonEmptyString(zone.id)) errors.push('zone.id is required.');
  if (!isValidTextBlock(zone.name)) errors.push('zone.name is required.');
  if (!isValidTextBlock(zone.resourceSummary)) errors.push('zone.resourceSummary is required.');
  if (!isValidTextBlock(zone.safeguardDuty)) errors.push('zone.safeguardDuty is required.');
  if (!Object.keys(CLAIM_RIGHT_TYPES).includes(zone.claimCategory)) {
    errors.push('zone.claimCategory must be IFR, CR, CFR, or DUTY_SAFEGUARD.');
  }
  if (!['low', 'moderate', 'high', 'critical'].includes(zone.ecologicalSensitivity)) {
    errors.push('zone.ecologicalSensitivity must be low, moderate, high, or critical.');
  }
  if (zone.synthetic !== true) {
    errors.push('zone.synthetic must be true.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, sourcesMap = {}) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario config must be an object.'] };
  }

  if (!isNonEmptyString(scenario.id)) errors.push('scenario.id is required.');
  if (!isValidTextBlock(scenario.label)) errors.push('scenario.label is required.');
  if (!isValidTextBlock(scenario.summary)) errors.push('scenario.summary is required.');
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push('scenario.availability must be "available" or "unavailable".');
  }
  if (scenario.synthetic !== true) {
    errors.push('scenario.synthetic must be true.');
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push('Unavailable scenario must provide unavailableReason.');
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push('Available scenario must include valid effectiveDate (YYYY-MM-DD).');
  }
  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push('Available scenario must include jurisdiction.');
  }
  if (!Array.isArray(scenario.mapZones) || scenario.mapZones.length < 3) {
    errors.push('Available scenario must include at least 3 synthetic mapZones.');
  } else {
    for (const zone of scenario.mapZones) {
      errors.push(...validateMapZone(zone).errors);
    }
  }
  if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
    errors.push('Available scenario must include baselineMetrics.');
  } else {
    for (const dim of STEWARDSHIP_DIMENSIONS) {
      const val = scenario.baselineMetrics[dim];
      if (typeof val !== 'number' || val < 0 || val > 100) {
        errors.push(`scenario.baselineMetrics.${dim} must be a number in [0, 100].`);
      }
    }
  }
  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push('Available scenario must cite at least one verifiedSourceId.');
  } else {
    for (const srcId of scenario.verifiedSourceIds) {
      if (!sourcesMap[srcId]) {
        errors.push(`Unknown scenario verifiedSourceId "${srcId}".`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (!isNonEmptyString(hint.id)) errors.push('hint.id is required.');
  if (!isValidTextBlock(hint.text)) errors.push('hint.text is required.');
  return { valid: errors.length === 0, errors };
}

export function validateOption(option, sourcesMap = {}, nodeIds = new Set()) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }

  if (!isNonEmptyString(option.id)) errors.push('option.id is required.');
  if (!isValidTextBlock(option.label)) errors.push('option.label is required.');
  if (typeof option.points !== 'number' || option.points < 0) {
    errors.push('option.points must be a non-negative number.');
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push('option.outcomeKind is invalid.');
  }
  if (!Object.keys(CLAIM_RIGHT_TYPES).includes(option.rightVsDutyTag)) {
    errors.push('option.rightVsDutyTag must be a valid CLAIM_RIGHT_TYPES key.');
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push('option.reasoning is required.');
  }
  if (
    option.nextNodeId !== null &&
    option.nextNodeId !== undefined &&
    !nodeIds.has(option.nextNodeId)
  ) {
    errors.push(`option.nextNodeId "${option.nextNodeId}" does not reference a node in this level.`);
  }
  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push('option.metricDeltas object is required.');
  } else {
    for (const dim of STEWARDSHIP_DIMENSIONS) {
      if (typeof option.metricDeltas[dim] !== 'number') {
        errors.push(`option.metricDeltas.${dim} must be a number.`);
      }
    }
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push('option.evidenceSourceIds must contain at least one source ID.');
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!sourcesMap[srcId]) {
        errors.push(`option references unknown evidenceSourceId "${srcId}".`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateNode(node, sourcesMap = {}, nodeIds = new Set()) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }
  if (!isNonEmptyString(node.id)) errors.push('node.id is required.');

  if (node.isTerminal) {
    if (!isValidTextBlock(node.summary)) {
      errors.push('Terminal node must include summary.');
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isValidTextBlock(node.prompt)) errors.push('Decision node must include prompt.');
  if (!isNonEmptyString(node.mapZoneId)) errors.push('Decision node must reference mapZoneId.');
  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push('Decision node must have at least 2 options.');
  } else {
    const optionIds = new Set();
    for (const opt of node.options) {
      if (opt?.id) optionIds.add(opt.id);
      errors.push(...validateOption(opt, sourcesMap, nodeIds).errors);
    }
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push('Decision node must specify a valid preferredOptionId matching one of its options.');
    }
    if (!isValidTextBlock(node.preferredEvidenceSummary)) {
      errors.push('Decision node must include preferredEvidenceSummary.');
    }
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push('node.hints must be an array.');
    } else {
      for (const hint of node.hints) {
        errors.push(...validateHint(hint).errors);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, sourcesMap = {}) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }

  if (!isNonEmptyString(level.id)) errors.push('level.id is required.');
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push('level.order must be a positive number.');
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push('level.domain is invalid.');
  }
  if (!isValidTextBlock(level.title)) errors.push('level.title is required.');
  if (!isValidTextBlock(level.objective)) errors.push('level.objective is required.');
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push('level.nodes must be a non-empty array.');
    return { valid: false, errors };
  }

  const nodeMap = new Map();
  const nodeIds = new Set();
  for (const node of level.nodes) {
    if (node?.id) {
      if (nodeIds.has(node.id)) errors.push(`Duplicate node.id "${node.id}".`);
      nodeIds.add(node.id);
      nodeMap.set(node.id, node);
    }
  }

  if (!isNonEmptyString(level.entryNodeId) || !nodeIds.has(level.entryNodeId)) {
    errors.push('level.entryNodeId must reference an existing node.');
  }

  for (const node of level.nodes) {
    errors.push(...validateNode(node, sourcesMap, nodeIds).errors);
  }

  // Reachability check: at least one terminal or null-exit path must reach completion from entryNodeId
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
      if (current.isTerminal) {
        reachesEnd = true;
        continue;
      }
      for (const opt of current.options || []) {
        if (opt.nextNodeId === null || opt.nextNodeId === undefined) {
          reachesEnd = true;
        } else if (nodeMap.has(opt.nextNodeId) && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }

    if (!reachesEnd) {
      errors.push(`Level "${level.id}" does not reach a terminal outcome from entryNodeId.`);
    }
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
  if (!isNonEmptyString(pack.id)) errors.push('pack.id is required.');
  if (!isNonEmptyString(pack.dataVersion)) errors.push('pack.dataVersion is required.');
  if (pack.syntheticOnly !== true) errors.push('pack.syntheticOnly must be true.');
  if (!isValidTextBlock(pack.educationalNotice)) {
    errors.push('pack.educationalNotice is required.');
  }

  const sensitiveFindings = findSensitivePersonalData(pack);
  if (sensitiveFindings.length > 0) {
    errors.push(`Scenario pack contains disallowed sensitive PII (${sensitiveFindings[0].reason}).`);
  }

  const sourcesMap = pack.sources || {};
  if (typeof sourcesMap !== 'object' || Object.keys(sourcesMap).length === 0) {
    errors.push('pack.sources must be a non-empty map.');
  } else {
    for (const [key, src] of Object.entries(sourcesMap)) {
      const res = validateSourceRecord(src);
      if (!res.valid) errors.push(...res.errors.map((e) => `sources.${key}: ${e}`));
    }
  }

  if (!pack.scenarios || typeof pack.scenarios !== 'object' || Object.keys(pack.scenarios).length === 0) {
    errors.push('pack.scenarios must be a non-empty object.');
  } else {
    const hasAvailable = Object.values(pack.scenarios).some(
      (s) => s?.availability === 'available'
    );
    if (!hasAvailable) {
      errors.push('pack.scenarios must include at least one available scenario.');
    }
    for (const [key, scenario] of Object.entries(pack.scenarios)) {
      const res = validateScenarioConfig(scenario, sourcesMap);
      if (!res.valid) errors.push(...res.errors.map((e) => `scenarios.${key}: ${e}`));
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('pack.levels must be a non-empty array.');
  } else {
    for (const level of pack.levels) {
      errors.push(...validateLevel(level, sourcesMap).errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = FOREST_GAME_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'corrupt_data', errors: ['Payload is not an object.'] };
  }

  if (
    !SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion) ||
    payload.schemaVersion !== expectedSchemaVersion
  ) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported or mismatched schemaVersion "${payload.schemaVersion}".`],
    };
  }

  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Data version "${payload.dataVersion}" differs from "${expectedDataVersion}".`],
    };
  }

  const errors = [];
  if (!isNonEmptyString(payload.scenarioId)) errors.push('scenarioId is required.');
  if (!isNonEmptyString(payload.currentLevelId)) errors.push('currentLevelId is required.');
  if (!isNonEmptyString(payload.currentNodeId)) errors.push('currentNodeId is required.');
  if (typeof payload.score !== 'number' || payload.score < 0) errors.push('score must be >= 0.');
  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('metrics object is required.');
  } else {
    for (const dim of STEWARDSHIP_DIMENSIONS) {
      const v = payload.metrics[dim];
      if (typeof v !== 'number' || v < 0 || v > 100) {
        errors.push(`metrics.${dim} must be a number in [0, 100].`);
      }
    }
  }
  if (!Array.isArray(payload.history)) errors.push('history must be an array.');
  if (!Array.isArray(payload.completedLevelIds)) errors.push('completedLevelIds must be an array.');
  if (!Array.isArray(payload.revealedHintIds)) errors.push('revealedHintIds must be an array.');

  if (errors.length > 0) {
    return { valid: false, reason: 'invalid_shape', errors };
  }

  return { valid: true, reason: null, errors: [] };
}

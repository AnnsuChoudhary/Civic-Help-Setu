/**
 * @file safeMigrationSchema.js
 * @description Reusable, versioned schemas and validators for the Safe Migration Planning Game (#3553).
 * Ensures synthetic-only data, zero sensitive PII, traceable official/unverified provenance,
 * plain-language localization blocks, and deterministic branching validation.
 */

export const SAFE_MIGRATION_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = ['1.0.0'];
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const LEVEL_DOMAINS = Object.freeze([
  'work_contract_checks',
  'housing_safety',
  'official_registration_docs',
  'helplines_safe_exit',
]);

export const OUTCOME_KINDS = Object.freeze([
  'safe_verified',
  'partial_caution',
  'risk_warning',
  'safe_exit_activated',
]);

export const SOURCE_TYPES = Object.freeze([
  'verified_requirement',
  'user_reported_experience',
]);

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'unverified',
]);

const SLUG_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CORRIDOR_CODE_PATTERN = /^IN-[A-Z]{2}(?:-TO-[A-Z]{2})?$/;

const SENSITIVE_KEY_NAMES = new Set([
  'aadhaar',
  'aadhar',
  'aadhaarnumber',
  'uidai',
  'bankaccount',
  'accountnumber',
  'ifsc',
  'ifsccode',
  'password',
  'passcode',
  'pin',
  'otp',
  'pan',
  'pannumber',
  'passport',
  'passportnumber',
  'filedata',
  'documentupload',
  'biometric',
  'upi',
  'upiid',
  'cvv',
]);

const SENSITIVE_VALUE_PATTERNS = [
  { label: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'ifsc_code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { label: 'otp_secret', regex: /\b(?:otp|one[- ]time password)\s*[:=#]?\s*\d{4,8}\b/i },
  { label: 'upi_handle', regex: /\b[\w.-]+@(?:okicici|okaxis|oksbi|okhdfcbank|ybl|paytm|upi)\b/i },
];

const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

export const isValidIsoDate = (value) => {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return false;
  return new Date(parsed).toISOString().slice(0, 10) === value;
};

/**
 * Recursively scans payloads to ensure no real identity data, bank details,
 * passwords, OTPs, or sensitive document payloads are present.
 */
export function findSensitivePersonalData(payload, path = '$') {
  const findings = [];
  const seen = new WeakSet();

  const walk = (node, currentPath) => {
    if (node === null || node === undefined) return;

    if (typeof node === 'string') {
      for (const { label, regex } of SENSITIVE_VALUE_PATTERNS) {
        if (regex.test(node)) {
          findings.push({ path: currentPath, kind: label });
        }
      }
      return;
    }

    if (typeof node !== 'object') return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${currentPath}[${idx}]`));
      return;
    }

    for (const [key, val] of Object.entries(node)) {
      const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      const childPath = `${currentPath}.${key}`;
      if (SENSITIVE_KEY_NAMES.has(normalizedKey)) {
        if (val !== undefined && val !== null && val !== '' && val !== false) {
          findings.push({ path: childPath, kind: `sensitive_key:${key}` });
        }
      }
      walk(val, childPath);
    }
  };

  walk(payload, path);
  return findings;
}

/**
 * Validates either a plain string or a localized/plain-language text block.
 */
export function validateTextBlock(block, fieldPath, errors) {
  if (typeof block === 'string') {
    if (!isNonEmptyString(block)) {
      errors.push(`${fieldPath}: must be a non-empty string`);
    }
    return;
  }

  if (!isPlainObject(block)) {
    errors.push(`${fieldPath}: must be a string or { standard, plain } object`);
    return;
  }

  if (!isNonEmptyString(block.standard)) {
    errors.push(`${fieldPath}.standard: must be a non-empty string`);
  }
  if (!isNonEmptyString(block.plain)) {
    errors.push(`${fieldPath}.plain: must be a non-empty string`);
  }
  if (block.i18nKey !== undefined && !isNonEmptyString(block.i18nKey)) {
    errors.push(`${fieldPath}.i18nKey: when provided, must be a non-empty string`);
  }
}

/**
 * Resolves localized/plain-language text blocks for rendering.
 */
export function resolveTextVariant(block, isPlainLanguage = false, t = null) {
  if (typeof block === 'string') {
    return block;
  }
  if (!isPlainObject(block)) {
    return '';
  }

  const fallback = isPlainLanguage
    ? block.plain || block.standard || ''
    : block.standard || block.plain || '';

  if (typeof t === 'function' && isNonEmptyString(block.i18nKey)) {
    const key = isPlainLanguage ? `${block.i18nKey}_plain` : block.i18nKey;
    const translated = t(key, '');
    if (isNonEmptyString(translated) && translated !== key) {
      return translated;
    }
    if (!isPlainLanguage) {
      const baseTranslated = t(block.i18nKey, '');
      if (isNonEmptyString(baseTranslated) && baseTranslated !== block.i18nKey) {
        return baseTranslated;
      }
    }
  }

  return fallback;
}

/**
 * Validates an official or user-reported source reference.
 */
export function validateSourceRecord(source, sourceId = source?.id) {
  const errors = [];
  if (!isPlainObject(source)) {
    return { valid: false, errors: ['Source record must be an object'] };
  }

  if (!isNonEmptyString(source.id) || !SLUG_PATTERN.test(source.id)) {
    errors.push(`source(${sourceId}).id: must be a lowercase slug`);
  } else if (sourceId && source.id !== sourceId) {
    errors.push(`source(${sourceId}).id: must match map key ${sourceId}`);
  }

  if (!isNonEmptyString(source.title)) {
    errors.push(`source(${sourceId}).title: required`);
  }
  if (!isNonEmptyString(source.authority)) {
    errors.push(`source(${sourceId}).authority: required`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`source(${sourceId}).jurisdiction: required`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`source(${sourceId}).effectiveDate: must be YYYY-MM-DD`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`source(${sourceId}).reviewedAt: must be YYYY-MM-DD`);
  }

  if (!SOURCE_TYPES.includes(source.sourceType)) {
    errors.push(`source(${sourceId}).sourceType: must be one of ${SOURCE_TYPES.join(', ')}`);
  }
  if (!VERIFICATION_STATUSES.includes(source.verificationStatus)) {
    errors.push(`source(${sourceId}).verificationStatus: must be verified or unverified`);
  }
  if (typeof source.official !== 'boolean') {
    errors.push(`source(${sourceId}).official: must be boolean`);
  }

  if (source.sourceType === 'verified_requirement') {
    if (!source.official || source.verificationStatus !== 'verified') {
      errors.push(`source(${sourceId}): verified_requirement must have official=true and verificationStatus=verified`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`source(${sourceId}).url: verified_requirement must use an https:// official URL`);
    }
  }

  if (source.sourceType === 'user_reported_experience') {
    if (source.official !== false || source.verificationStatus !== 'unverified') {
      errors.push(`source(${sourceId}): user_reported_experience must have official=false and verificationStatus=unverified`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Computes age in days between two ISO YYYY-MM-DD dates or Date objects.
 */
export function getAgeInDays(reviewedAt, referenceDate = new Date()) {
  if (!isValidIsoDate(reviewedAt)) return Infinity;
  const reviewedMs = Date.parse(`${reviewedAt}T00:00:00Z`);
  const refDate =
    referenceDate instanceof Date
      ? referenceDate
      : new Date(
          typeof referenceDate === 'string' && ISO_DATE_PATTERN.test(referenceDate)
            ? `${referenceDate}T00:00:00Z`
            : referenceDate
        );
  if (Number.isNaN(refDate.getTime())) return Infinity;
  return Math.floor((refDate.getTime() - reviewedMs) / (1000 * 60 * 60 * 24));
}

/**
 * Evaluates source provenance, unverified warnings, and staleness flags.
 */
export function evaluateSourceProvenance(
  source,
  { referenceDate = new Date(), staleAfterDays = DEFAULT_STALE_AFTER_DAYS } = {}
) {
  const validation = validateSourceRecord(source);
  const ageDays = getAgeInDays(source?.reviewedAt, referenceDate);
  const isStale = !Number.isFinite(ageDays) || ageDays > staleAfterDays;
  const isUnverified =
    !source ||
    source.verificationStatus !== 'verified' ||
    source.sourceType === 'user_reported_experience' ||
    source.official !== true;

  const flags = [];
  if (!validation.valid) flags.push('INVALID_PROVENANCE');
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  return {
    id: source?.id || 'unknown',
    valid: validation.valid,
    isOfficial: Boolean(source?.official),
    isVerified: !isUnverified,
    isStale,
    ageDays: Number.isFinite(ageDays) ? ageDays : null,
    flags,
    jurisdiction: source?.jurisdiction || 'Unspecified',
    effectiveDate: source?.effectiveDate || null,
    reviewedAt: source?.reviewedAt || null,
  };
}

/**
 * Validates a configurable migration corridor rule block.
 */
export function validateCorridorConfig(corridor, mapKey, sourcesMap = {}) {
  const errors = [];
  if (!isPlainObject(corridor)) {
    return { valid: false, errors: [`corridorRules.${mapKey}: must be an object`] };
  }

  if (!isNonEmptyString(corridor.corridorCode) || !CORRIDOR_CODE_PATTERN.test(corridor.corridorCode)) {
    errors.push(`corridorRules.${mapKey}.corridorCode: must match IN-XX or IN-XX-TO-YY`);
  } else if (mapKey && corridor.corridorCode !== mapKey) {
    errors.push(`corridorRules.${mapKey}.corridorCode: must match key ${mapKey}`);
  }

  if (!isNonEmptyString(corridor.corridorLabel)) {
    errors.push(`corridorRules.${mapKey}.corridorLabel: required`);
  }

  if (!['available', 'unavailable'].includes(corridor.availability)) {
    errors.push(`corridorRules.${mapKey}.availability: must be available or unavailable`);
  }

  if (corridor.availability === 'unavailable') {
    if (!isNonEmptyString(corridor.unavailableReason)) {
      errors.push(`corridorRules.${mapKey}.unavailableReason: required when availability is unavailable`);
    }
  } else {
    if (!isValidIsoDate(corridor.effectiveDate)) {
      errors.push(`corridorRules.${mapKey}.effectiveDate: must be YYYY-MM-DD`);
    }
    if (!isNonEmptyString(corridor.authorityName)) {
      errors.push(`corridorRules.${mapKey}.authorityName: required`);
    }
    if (!Array.isArray(corridor.verifiedSourceIds) || corridor.verifiedSourceIds.length === 0) {
      errors.push(`corridorRules.${mapKey}.verifiedSourceIds: must include at least one source ID`);
    } else {
      for (const id of corridor.verifiedSourceIds) {
        if (!sourcesMap[id]) {
          errors.push(`corridorRules.${mapKey}.verifiedSourceIds: unknown source ${id}`);
        } else if (sourcesMap[id].sourceType !== 'verified_requirement') {
          errors.push(`corridorRules.${mapKey}.verifiedSourceIds: ${id} must be verified_requirement`);
        }
      }
    }
  }

  if (corridor.communityNoteIds !== undefined) {
    if (!Array.isArray(corridor.communityNoteIds)) {
      errors.push(`corridorRules.${mapKey}.communityNoteIds: must be an array`);
    } else {
      for (const id of corridor.communityNoteIds) {
        if (!sourcesMap[id]) {
          errors.push(`corridorRules.${mapKey}.communityNoteIds: unknown source ${id}`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateHint(hint, fieldPath, errors) {
  if (!isPlainObject(hint)) {
    errors.push(`${fieldPath}: must be an object`);
    return;
  }
  if (!isNonEmptyString(hint.id)) {
    errors.push(`${fieldPath}.id: required`);
  }
  validateTextBlock(hint.text, `${fieldPath}.text`, errors);
}

export function validateOption(option, fieldPath, validNodeIds, sourcesMap, errors) {
  if (!isPlainObject(option)) {
    errors.push(`${fieldPath}: must be an object`);
    return;
  }

  if (!isNonEmptyString(option.id)) {
    errors.push(`${fieldPath}.id: required`);
  }
  validateTextBlock(option.label, `${fieldPath}.label`, errors);
  validateTextBlock(option.reasoning, `${fieldPath}.reasoning`, errors);

  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`${fieldPath}.points: must be a non-negative number`);
  }

  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`${fieldPath}.outcomeKind: must be one of ${OUTCOME_KINDS.join(', ')}`);
  }

  if (option.nextNodeId !== null && !validNodeIds.has(option.nextNodeId)) {
    errors.push(`${fieldPath}.nextNodeId: unknown node ${option.nextNodeId}`);
  }

  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`${fieldPath}.evidenceSourceIds: must contain at least one source ID`);
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!sourcesMap[srcId]) {
        errors.push(`${fieldPath}.evidenceSourceIds: unknown source ${srcId}`);
      }
    }
  }
}

export function validateNode(node, fieldPath, validNodeIds, sourcesMap, errors) {
  if (!isPlainObject(node)) {
    errors.push(`${fieldPath}: must be an object`);
    return;
  }

  if (!isNonEmptyString(node.id)) {
    errors.push(`${fieldPath}.id: required`);
  }

  if (node.isTerminal) {
    validateTextBlock(node.summary, `${fieldPath}.summary`, errors);
    return;
  }

  validateTextBlock(node.prompt, `${fieldPath}.prompt`, errors);

  if (node.verifiedRequirementSummary !== undefined) {
    validateTextBlock(node.verifiedRequirementSummary, `${fieldPath}.verifiedRequirementSummary`, errors);
  }
  if (node.userReportedSummary !== undefined) {
    validateTextBlock(node.userReportedSummary, `${fieldPath}.userReportedSummary`, errors);
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`${fieldPath}.hints: must be an array`);
    } else {
      node.hints.forEach((hint, idx) => validateHint(hint, `${fieldPath}.hints[${idx}]`, errors));
    }
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${fieldPath}.options: non-terminal node must have at least 2 options`);
  } else {
    node.options.forEach((opt, idx) =>
      validateOption(opt, `${fieldPath}.options[${idx}]`, validNodeIds, sourcesMap, errors)
    );
  }
}

export function validateLevel(level, idx, sourcesMap, errors) {
  const fieldPath = `levels[${idx}]`;
  if (!isPlainObject(level)) {
    errors.push(`${fieldPath}: must be an object`);
    return;
  }

  if (!isNonEmptyString(level.id) || !SLUG_PATTERN.test(level.id)) {
    errors.push(`${fieldPath}.id: must be a lowercase slug`);
  }
  if (!Number.isInteger(level.order) || level.order < 1) {
    errors.push(`${fieldPath}.order: must be a positive integer`);
  }
  if (!LEVEL_DOMAINS.includes(level.domain)) {
    errors.push(`${fieldPath}.domain: must be one of ${LEVEL_DOMAINS.join(', ')}`);
  }

  validateTextBlock(level.title, `${fieldPath}.title`, errors);
  validateTextBlock(level.summary, `${fieldPath}.summary`, errors);

  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`${fieldPath}.nodes: must contain at least one node`);
    return;
  }

  const validNodeIds = new Set();
  for (const node of level.nodes) {
    if (isPlainObject(node) && isNonEmptyString(node.id)) {
      if (validNodeIds.has(node.id)) {
        errors.push(`${fieldPath}.nodes: duplicate node id ${node.id}`);
      }
      validNodeIds.add(node.id);
    }
  }

  if (!isNonEmptyString(level.entryNodeId) || !validNodeIds.has(level.entryNodeId)) {
    errors.push(`${fieldPath}.entryNodeId: must reference a node in this level`);
  }

  level.nodes.forEach((node, nIdx) =>
    validateNode(node, `${fieldPath}.nodes[${nIdx}]`, validNodeIds, sourcesMap, errors)
  );

  // Verify at least one terminal node is reachable from entryNodeId
  const nodeMap = new Map(level.nodes.map((n) => [n.id, n]));
  const visited = new Set();
  const queue = level.entryNodeId && nodeMap.has(level.entryNodeId) ? [level.entryNodeId] : [];
  let reachedTerminal = false;

  while (queue.length > 0) {
    const currId = queue.shift();
    if (visited.has(currId)) continue;
    visited.add(currId);
    const curr = nodeMap.get(currId);
    if (!curr) continue;
    if (curr.isTerminal) {
      reachedTerminal = true;
      continue;
    }
    if (Array.isArray(curr.options)) {
      for (const opt of curr.options) {
        if (opt.nextNodeId === null) {
          reachedTerminal = true;
        } else if (nodeMap.has(opt.nextNodeId) && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
  }

  if (!reachedTerminal) {
    errors.push(`${fieldPath}: must reach at least one terminal node from entryNodeId`);
  }
}

/**
 * Validates an entire Safe Migration scenario pack against schema 1.0.0.
 */
export function validateScenarioPack(pack) {
  const errors = [];
  if (!isPlainObject(pack)) {
    return { valid: false, errors: ['Scenario pack must be an object'], sensitiveFindings: [] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`schemaVersion: unsupported version ${String(pack.schemaVersion)}`);
  }
  if (!isNonEmptyString(pack.id) || !SLUG_PATTERN.test(pack.id)) {
    errors.push('id: must be a lowercase slug');
  }
  if (!isNonEmptyString(pack.dataVersion)) {
    errors.push('dataVersion: required');
  }
  if (!isValidIsoDate(pack.reviewedAt)) {
    errors.push('reviewedAt: must be YYYY-MM-DD');
  }
  if (pack.isSynthetic !== true) {
    errors.push('isSynthetic: must be true to enforce synthetic-only practice data');
  }
  if (!isNonEmptyString(pack.syntheticNotice)) {
    errors.push('syntheticNotice: required');
  }
  if (!isNonEmptyString(pack.nonInferenceNotice)) {
    errors.push('nonInferenceNotice: required');
  }

  const sourcesMap = isPlainObject(pack.sources) ? pack.sources : {};
  if (!isPlainObject(pack.sources) || Object.keys(pack.sources).length === 0) {
    errors.push('sources: must be a non-empty object map');
  } else {
    for (const [key, source] of Object.entries(pack.sources)) {
      const res = validateSourceRecord(source, key);
      if (!res.valid) {
        errors.push(...res.errors);
      }
    }
  }

  if (!isPlainObject(pack.corridorRules) || Object.keys(pack.corridorRules).length === 0) {
    errors.push('corridorRules: must contain at least one corridor rule config');
  } else {
    for (const [key, corridor] of Object.entries(pack.corridorRules)) {
      const res = validateCorridorConfig(corridor, key, sourcesMap);
      if (!res.valid) {
        errors.push(...res.errors);
      }
    }
  }

  if (!isPlainObject(pack.scoringRubric)) {
    errors.push('scoringRubric: required');
  } else {
    if (typeof pack.scoringRubric.maxScorePerDecision !== 'number' || pack.scoringRubric.maxScorePerDecision <= 0) {
      errors.push('scoringRubric.maxScorePerDecision: must be positive number');
    }
    if (!Array.isArray(pack.scoringRubric.bands) || pack.scoringRubric.bands.length === 0) {
      errors.push('scoringRubric.bands: must be a non-empty array');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('levels: must contain at least one level');
  } else {
    const levelIds = new Set();
    pack.levels.forEach((level, idx) => {
      if (isPlainObject(level) && isNonEmptyString(level.id)) {
        if (levelIds.has(level.id)) {
          errors.push(`levels[${idx}].id: duplicate level id ${level.id}`);
        }
        levelIds.add(level.id);
      }
      validateLevel(level, idx, sourcesMap, errors);
    });
  }

  const sensitiveFindings = findSensitivePersonalData(pack);
  if (sensitiveFindings.length > 0) {
    errors.push(
      `sensitive_data_detected: ${sensitiveFindings.map((f) => `${f.path}(${f.kind})`).join(', ')}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    sensitiveFindings,
  };
}

/**
 * Validates persisted progress payloads against schema/data versions and PII guards.
 */
export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = SAFE_MIGRATION_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!isPlainObject(payload)) {
    return { valid: false, reason: 'invalid_shape', errors: ['Progress must be an object'] };
  }

  if (payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_version_mismatch',
      errors: [`Expected schemaVersion ${expectedSchemaVersion}, got ${String(payload.schemaVersion)}`],
    };
  }

  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Expected dataVersion ${expectedDataVersion}, got ${String(payload.dataVersion)}`],
    };
  }

  if (!isNonEmptyString(payload.packId)) errors.push('packId required');
  if (!isNonEmptyString(payload.corridorCode)) errors.push('corridorCode required');
  if (!isNonEmptyString(payload.currentLevelId)) errors.push('currentLevelId required');
  if (typeof payload.score !== 'number' || Number.isNaN(payload.score) || payload.score < 0) {
    errors.push('score must be a non-negative number');
  }
  if (!Array.isArray(payload.history)) errors.push('history must be an array');
  if (!Array.isArray(payload.completedLevelIds)) errors.push('completedLevelIds must be an array');

  const sensitiveFindings = findSensitivePersonalData(payload);
  if (sensitiveFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: sensitiveFindings.map((f) => `${f.path}:${f.kind}`),
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_fields',
    errors,
  };
}

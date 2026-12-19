/**
 * @file rtiStudioSchema.js
 * @description Reusable, versioned schemas and validators for RTI Request Design Studio (#3550).
 *
 * Enforces:
 * - Versioned scenario pack and progress contracts (`schemaVersion: "1.0.0"`).
 * - Plain-language and localisation-ready text blocks (`{ standard, plain, i18nKey }`).
 * - Synthetic-only practice labelling & sensitive PII rejection (Aadhaar, PAN, bank, OTP, passwords).
 * - Deterministic branching graph validation & source reference integrity.
 * - Jurisdiction, effective date, review date, and stale/unverified source flagging.
 */

export const RTI_STUDIO_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_RTI_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const STALE_SOURCE_THRESHOLD_DAYS = 180;

export const RTI_SKILL_TAGS = Object.freeze([
  'record_framing',
  'scope_narrowing',
  'custodian_routing',
  'severability_and_inspection',
]);

export const RTI_OUTCOME_TYPES = Object.freeze([
  'record_seeking',
  'asks_explanation',
  'too_broad',
  'wrong_custodian',
  'pii_risk',
  'bundle_overload',
]);

const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const FORBIDDEN_PII_KEYS = new Set([
  'aadhaar',
  'aadhar',
  'uidai',
  'pan',
  'pannumber',
  'bankaccount',
  'accountnumber',
  'ifsc',
  'otp',
  'password',
  'passcode',
  'pin',
  'biometric',
  'voterid',
  'passportnumber',
  'drivinglicence',
]);

const SENSITIVE_TEXT_PATTERNS = [
  { name: 'aadhaar_like_digits', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { name: 'pan_like_token', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { name: 'ifsc_like_token', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
];

/**
 * Resolves a string or `{ standard, plain, i18nKey, plainI18nKey }` text block.
 */
export function resolveTextVariant(
  value,
  { plainLanguage = false, t = null } = {}
) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value !== 'object') return String(value);

  const preferredFallback =
    (plainLanguage ? value.plain : value.standard) ||
    value.standard ||
    value.plain ||
    '';

  if (typeof t === 'function') {
    if (plainLanguage && value.plainI18nKey) {
      const translatedPlain = t(value.plainI18nKey, preferredFallback);
      if (translatedPlain && translatedPlain !== value.plainI18nKey) {
        return translatedPlain;
      }
    }
    if (value.i18nKey) {
      const key = plainLanguage ? `${value.i18nKey}_plain` : value.i18nKey;
      const translated = t(key, preferredFallback);
      if (translated && translated !== key) {
        return translated;
      }
    }
  }

  return preferredFallback;
}

function isValidTextBlock(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const hasStandard =
    typeof value.standard === 'string' && value.standard.trim().length > 0;
  const hasPlain =
    typeof value.plain === 'string' && value.plain.trim().length > 0;
  return hasStandard || hasPlain;
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

/**
 * Recursively inspects an object or string for forbidden PII fields or patterns.
 */
export function findSensitivePersonalData(value, path = 'root') {
  const findings = [];

  if (typeof value === 'string') {
    for (const { name, regex } of SENSITIVE_TEXT_PATTERNS) {
      if (regex.test(value)) {
        findings.push({ path, reason: name });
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

  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (FORBIDDEN_PII_KEYS.has(normalizedKey)) {
        findings.push({ path: `${path}.${key}`, reason: 'forbidden_pii_key' });
      } else {
        findings.push(...findSensitivePersonalData(val, `${path}.${key}`));
      }
    }
  }

  return findings;
}

/**
 * Classifies a legal or guidance source as `verified_official`, `stale`, or `unverified`.
 */
export function classifySourceRecord(source, referenceDate = new Date()) {
  if (!source || typeof source !== 'object') {
    return { status: 'unverified', isStale: false, isUnverified: true, ageDays: null };
  }

  const isUnverified =
    source.isUnverified === true ||
    source.verificationStatus === 'unverified' ||
    source.verificationStatus === 'draft';

  let ageDays = null;
  let isStale = false;

  if (isValidIsoDate(source.reviewedAt)) {
    const reviewed = new Date(`${source.reviewedAt}T00:00:00Z`);
    const refMs =
      referenceDate instanceof Date
        ? referenceDate.getTime()
        : new Date(referenceDate).getTime();
    if (!Number.isNaN(refMs)) {
      ageDays = Math.floor((refMs - reviewed.getTime()) / (1000 * 60 * 60 * 24));
      isStale = ageDays > STALE_SOURCE_THRESHOLD_DAYS;
    }
  } else {
    isStale = true;
  }

  if (isUnverified) {
    return { status: 'unverified', isStale, isUnverified: true, ageDays };
  }
  if (isStale) {
    return { status: 'stale', isStale: true, isUnverified: false, ageDays };
  }
  return { status: 'verified_official', isStale: false, isUnverified: false, ageDays };
}

export function validateSourceRecord(source, indexOrId = 0) {
  const errors = [];
  const label = `sources[${indexOrId}]`;

  if (!source || typeof source !== 'object') {
    return { valid: false, errors: [`${label} must be an object`] };
  }
  if (typeof source.id !== 'string' || !SLUG_PATTERN.test(source.id)) {
    errors.push(`${label}.id must be a lowercase slug`);
  }
  if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.push(`${label}.title is required`);
  }
  if (typeof source.jurisdiction !== 'string' || !source.jurisdiction.trim()) {
    errors.push(`${label}.jurisdiction is required`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`${label}.effectiveDate must be YYYY-MM-DD`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`${label}.reviewedAt must be YYYY-MM-DD`);
  }
  if (
    typeof source.url !== 'string' ||
    !/^https:\/\/[^\s]+$/.test(source.url)
  ) {
    errors.push(`${label}.url must be an https:// URL`);
  }
  if (typeof source.isUnverified !== 'boolean') {
    errors.push(`${label}.isUnverified must be a boolean`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateHint(hint, prefix = 'hint') {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: [`${prefix} must be an object`] };
  }
  if (typeof hint.id !== 'string' || !SLUG_PATTERN.test(hint.id)) {
    errors.push(`${prefix}.id must be a lowercase slug`);
  }
  if (!isValidTextBlock(hint.text)) {
    errors.push(`${prefix}.text must be a non-empty string or text block`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateOption(option, prefix = 'option') {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: [`${prefix} must be an object`] };
  }
  if (typeof option.id !== 'string' || !SLUG_PATTERN.test(option.id)) {
    errors.push(`${prefix}.id must be a lowercase slug`);
  }
  if (!isValidTextBlock(option.label)) {
    errors.push(`${prefix}.label is required`);
  }
  if (!RTI_OUTCOME_TYPES.includes(option.outcomeType)) {
    errors.push(`${prefix}.outcomeType must be one of ${RTI_OUTCOME_TYPES.join(', ')}`);
  }
  if (typeof option.scoreDelta !== 'number' || !Number.isInteger(option.scoreDelta)) {
    errors.push(`${prefix}.scoreDelta must be an integer`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`${prefix}.reasoning is required`);
  }
  if (!isValidTextBlock(option.evidence)) {
    errors.push(`${prefix}.evidence is required`);
  }
  if (!Array.isArray(option.sourceIds) || option.sourceIds.length === 0) {
    errors.push(`${prefix}.sourceIds must be a non-empty array`);
  }
  if (option.completesLevel !== true && typeof option.nextNodeId !== 'string') {
    errors.push(`${prefix} must either set nextNodeId or completesLevel: true`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateNode(node, prefix = 'node') {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: [`${prefix} must be an object`] };
  }
  if (typeof node.id !== 'string' || !SLUG_PATTERN.test(node.id)) {
    errors.push(`${prefix}.id must be a lowercase slug`);
  }
  if (!isValidTextBlock(node.prompt)) {
    errors.push(`${prefix}.prompt is required`);
  }
  if (!isValidTextBlock(node.rawCitizenQuery)) {
    errors.push(`${prefix}.rawCitizenQuery is required`);
  }
  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${prefix}.options must contain at least 2 choices`);
  } else {
    const optionIds = new Set();
    node.options.forEach((opt, i) => {
      const res = validateOption(opt, `${prefix}.options[${i}]`);
      errors.push(...res.errors);
      if (opt?.id) {
        if (optionIds.has(opt.id)) {
          errors.push(`${prefix}.options contains duplicate id "${opt.id}"`);
        }
        optionIds.add(opt.id);
      }
    });
  }
  if (!Array.isArray(node.hints) || node.hints.length === 0) {
    errors.push(`${prefix}.hints must contain at least 1 hint`);
  } else {
    node.hints.forEach((h, i) => {
      const res = validateHint(h, `${prefix}.hints[${i}]`);
      errors.push(...res.errors);
    });
  }
  if (!Array.isArray(node.clues)) {
    errors.push(`${prefix}.clues must be an array`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, prefix = 'level') {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: [`${prefix} must be an object`] };
  }
  if (typeof level.id !== 'string' || !SLUG_PATTERN.test(level.id)) {
    errors.push(`${prefix}.id must be a lowercase slug`);
  }
  if (!RTI_SKILL_TAGS.includes(level.skillTag)) {
    errors.push(`${prefix}.skillTag must be one of ${RTI_SKILL_TAGS.join(', ')}`);
  }
  if (!isValidTextBlock(level.title)) {
    errors.push(`${prefix}.title is required`);
  }
  if (!isValidTextBlock(level.summary)) {
    errors.push(`${prefix}.summary is required`);
  }
  if (typeof level.syntheticDepartment !== 'string' || !level.syntheticDepartment.trim()) {
    errors.push(`${prefix}.syntheticDepartment is required`);
  }
  if (typeof level.maxScore !== 'number' || level.maxScore <= 0) {
    errors.push(`${prefix}.maxScore must be a positive number`);
  }
  if (!level.nodes || typeof level.nodes !== 'object' || Array.isArray(level.nodes)) {
    errors.push(`${prefix}.nodes must be a keyed map`);
    return { valid: false, errors };
  }
  if (typeof level.startNodeId !== 'string' || !level.nodes[level.startNodeId]) {
    errors.push(`${prefix}.startNodeId must reference an existing node`);
  }

  const nodeEntries = Object.entries(level.nodes);
  if (nodeEntries.length === 0) {
    errors.push(`${prefix}.nodes cannot be empty`);
  }

  for (const [key, node] of nodeEntries) {
    const res = validateNode(node, `${prefix}.nodes.${key}`);
    errors.push(...res.errors);
    if (node && node.id !== key) {
      errors.push(`${prefix}.nodes.${key}.id must match map key "${key}"`);
    }
    if (Array.isArray(node?.options)) {
      for (const opt of node.options) {
        if (opt.nextNodeId) {
          if (opt.nextNodeId === node.id) {
            errors.push(`${prefix}.nodes.${key} option "${opt.id}" cannot loop to itself`);
          } else if (!level.nodes[opt.nextNodeId]) {
            errors.push(
              `${prefix}.nodes.${key} option "${opt.id}" references missing node "${opt.nextNodeId}"`
            );
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an entire RTI Request Design Studio scenario pack.
 */
export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    return { valid: false, errors: ['Scenario pack must be a non-null object'] };
  }

  if (!SUPPORTED_RTI_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(
      `Unsupported schemaVersion "${pack.schemaVersion}". Supported: ${SUPPORTED_RTI_SCHEMA_VERSIONS.join(', ')}`
    );
  }
  if (typeof pack.id !== 'string' || !SLUG_PATTERN.test(pack.id)) {
    errors.push('pack.id must be a lowercase slug');
  }
  if (typeof pack.dataVersion !== 'string' || !pack.dataVersion.trim()) {
    errors.push('pack.dataVersion is required');
  }
  if (!isValidIsoDate(pack.reviewedAt)) {
    errors.push('pack.reviewedAt must be YYYY-MM-DD');
  }
  if (pack.isSynthetic !== true) {
    errors.push('pack.isSynthetic must be true');
  }
  if (!isValidTextBlock(pack.syntheticNotice)) {
    errors.push('pack.syntheticNotice is required');
  }
  if (pack.practiceMode !== 'untimed') {
    errors.push('pack.practiceMode must be "untimed"');
  }
  if (!isValidTextBlock(pack.nonInferenceNotice)) {
    errors.push('pack.nonInferenceNotice is required');
  }

  if (!pack.sources || typeof pack.sources !== 'object' || Array.isArray(pack.sources)) {
    errors.push('pack.sources must be an object map');
  } else {
    for (const [id, src] of Object.entries(pack.sources)) {
      const res = validateSourceRecord(src, id);
      errors.push(...res.errors);
      if (src && src.id !== id) {
        errors.push(`sources.${id}.id must match key "${id}"`);
      }
    }
  }

  if (!pack.scoringRubric || !Array.isArray(pack.scoringRubric.bands) || pack.scoringRubric.bands.length === 0) {
    errors.push('pack.scoringRubric.bands must be a non-empty array');
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('pack.levels must be a non-empty array');
  } else {
    const levelIds = new Set();
    pack.levels.forEach((level, idx) => {
      const res = validateLevel(level, `levels[${idx}]`);
      errors.push(...res.errors);
      if (level?.id) {
        if (levelIds.has(level.id)) {
          errors.push(`Duplicate level id "${level.id}"`);
        }
        levelIds.add(level.id);
      }

      if (level?.nodes && pack.sources) {
        for (const node of Object.values(level.nodes)) {
          for (const opt of node?.options || []) {
            for (const srcId of opt?.sourceIds || []) {
              if (!pack.sources[srcId]) {
                errors.push(
                  `levels[${idx}].nodes.${node.id}.options.${opt.id} references unknown sourceId "${srcId}"`
                );
              }
            }
          }
        }
      }
    });
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(
      `Scenario pack contains sensitive personal data patterns: ${piiFindings
        .map((f) => `${f.path}(${f.reason})`)
        .join(', ')}`
    );
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates persisted progress payloads before resuming a session.
 */
export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = RTI_STUDIO_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'corrupted', errors: ['Progress payload must be an object'] };
  }
  if (!SUPPORTED_RTI_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported schemaVersion "${payload.schemaVersion}"`],
    };
  }
  if (expectedSchemaVersion && payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Expected schemaVersion "${expectedSchemaVersion}", got "${payload.schemaVersion}"`],
    };
  }
  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Expected dataVersion "${expectedDataVersion}", got "${payload.dataVersion}"`],
    };
  }
  if (typeof payload.currentLevelIndex !== 'number' || payload.currentLevelIndex < 0) {
    errors.push('currentLevelIndex must be a non-negative number');
  }
  if (!payload.levelStates || typeof payload.levelStates !== 'object') {
    errors.push('levelStates must be an object');
  }

  const piiFindings = findSensitivePersonalData(payload);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: piiFindings.map((f) => `${f.path}:${f.reason}`),
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_payload',
    errors,
  };
}

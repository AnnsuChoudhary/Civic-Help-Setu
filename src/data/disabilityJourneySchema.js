/**
 * Reusable schemas, validators, and versioning contracts for the
 * Disability Benefit Journey Simulator (#3554).
 *
 * Design guarantees:
 * - Zero React or DOM dependencies so validators run in Node, browser, and CI.
 * - Rejects sensitive personal data (Aadhaar numbers, bank accounts, IFSC,
 *   passwords, OTPs, and raw document uploads) anywhere in scenario packs,
 *   state configs, or session payloads.
 * - Separates verified statutory requirements from user-reported experiences
 *   and flags unverified or stale provenance records.
 */

export const DISABILITY_JOURNEY_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const SOURCE_TYPES = Object.freeze({
  VERIFIED_REQUIREMENT: 'verified_requirement',
  USER_REPORTED_EXPERIENCE: 'user_reported_experience',
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
  DISPUTED: 'disputed',
});

export const LEVEL_DOMAINS = Object.freeze([
  'certificate_steps',
  'accessibility_accommodations',
  'application_status',
  'appeal_preparation',
]);

const SENSITIVE_KEY_PATTERN =
  /(aadhaar|aadhar|pan.?number|bank.?account|account.?number|ifsc|upi|password|passwd|pin.?code|otp|one.?time|secret|token|biometric|medical.?record|file.?data|base64)/i;

const AADHAAR_VALUE_PATTERN = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const BANK_OR_IFSC_PATTERN = /\b[A-Z]{4}0[A-Z0-9]{6}\b/;
const OTP_VALUE_PATTERN = /\b(?:otp|one[- ]time[- ]password)\b\s*[:#-]?\s*\d{4,8}\b/i;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const isValidIsoDate = (value) => {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed)) return false;
  return new Date(parsed).toISOString().slice(0, 10) === value;
};

export const daysBetweenIsoDates = (fromIso, toIso) => {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const fromMs = Date.parse(`${fromIso}T00:00:00.000Z`);
  const toMs = Date.parse(`${toIso}T00:00:00.000Z`);
  return Math.floor((toMs - fromMs) / 86400000);
};

export const toIsoDate = (referenceDate = new Date()) => {
  if (typeof referenceDate === 'string' && isValidIsoDate(referenceDate)) {
    return referenceDate;
  }
  if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
    return referenceDate.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
};

/**
 * Recursively detects sensitive personal-data keys or values.
 * Returns an array of descriptive findings; empty means clean.
 */
export function findSensitivePersonalData(payload, path = '', depth = 0, findings = []) {
  if (depth > 10 || payload === null || payload === undefined) return findings;

  if (typeof payload === 'string') {
    if (AADHAAR_VALUE_PATTERN.test(payload)) {
      findings.push({ path: path || '(value)', reason: 'Contains Aadhaar-like 12-digit number.' });
    } else if (BANK_OR_IFSC_PATTERN.test(payload)) {
      findings.push({ path: path || '(value)', reason: 'Contains IFSC/bank routing pattern.' });
    } else if (OTP_VALUE_PATTERN.test(payload)) {
      findings.push({ path: path || '(value)', reason: 'Contains OTP-like value.' });
    }
    return findings;
  }

  if (Array.isArray(payload)) {
    payload.forEach((item, index) => {
      findSensitivePersonalData(item, `${path}[${index}]`, depth + 1, findings);
    });
    return findings;
  }

  if (isObject(payload)) {
    for (const [key, value] of Object.entries(payload)) {
      const nextPath = path ? `${path}.${key}` : key;
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        findings.push({
          path: nextPath,
          reason: 'Disallowed sensitive personal-data field name.',
        });
      }
      findSensitivePersonalData(value, nextPath, depth + 1, findings);
    }
  }

  return findings;
}

/**
 * Evaluates a provenance source entry for verification status and staleness.
 */
export function evaluateSourceProvenance(source, referenceDate = new Date()) {
  if (!isObject(source)) {
    return {
      valid: false,
      isVerified: false,
      isUnverified: true,
      isStale: true,
      ageDays: null,
      flags: ['INVALID_SOURCE'],
    };
  }

  const refIso = toIsoDate(referenceDate);
  const staleAfterDays =
    Number.isInteger(source.staleAfterDays) && source.staleAfterDays > 0
      ? source.staleAfterDays
      : DEFAULT_STALE_AFTER_DAYS;

  const ageDays = source.reviewedAt ? daysBetweenIsoDates(source.reviewedAt, refIso) : null;
  const isStale = ageDays === null || ageDays > staleAfterDays || ageDays < 0;
  const isVerified =
    source.sourceType === SOURCE_TYPES.VERIFIED_REQUIREMENT &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED &&
    source.official === true;
  const isUnverified = !isVerified;

  const flags = [];
  if (source.sourceType === SOURCE_TYPES.USER_REPORTED_EXPERIENCE) {
    flags.push('USER_REPORTED_EXPERIENCE');
  }
  if (isUnverified) {
    flags.push('UNVERIFIED_SOURCE');
  }
  if (isStale) {
    flags.push('STALE_SOURCE');
  }

  return {
    valid: typeof source.id === 'string' && typeof source.title === 'string',
    isVerified,
    isUnverified,
    isStale,
    ageDays,
    staleAfterDays,
    flags,
  };
}

/**
 * Validates a localized / plain-language text block.
 * Accepts either a plain non-empty string or `{ standard, plain, i18nKey? }`.
 */
function validateTextBlock(value, field, errors) {
  if (typeof value === 'string') {
    if (!value.trim()) errors.push({ field, reason: 'Text must not be empty.' });
    return;
  }
  if (isObject(value)) {
    if (typeof value.standard !== 'string' || !value.standard.trim()) {
      errors.push({ field: `${field}.standard`, reason: 'Standard text is required.' });
    }
    if (typeof value.plain !== 'string' || !value.plain.trim()) {
      errors.push({ field: `${field}.plain`, reason: 'Plain-language text is required.' });
    }
    return;
  }
  errors.push({ field, reason: 'Must be a non-empty string or { standard, plain } object.' });
}

/**
 * Validates a single source entry in the provenance registry.
 */
export function validateSourceRecord(source, indexPath = 'source') {
  const errors = [];
  if (!isObject(source)) {
    return [{ field: indexPath, reason: 'Source record must be an object.' }];
  }
  if (typeof source.id !== 'string' || !SLUG_PATTERN.test(source.id)) {
    errors.push({ field: `${indexPath}.id`, reason: 'Source id must be a lowercase slug.' });
  }
  if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.push({ field: `${indexPath}.title`, reason: 'Source title is required.' });
  }
  if (typeof source.jurisdiction !== 'string' || !source.jurisdiction.trim()) {
    errors.push({ field: `${indexPath}.jurisdiction`, reason: 'Jurisdiction is required.' });
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push({
      field: `${indexPath}.sourceType`,
      reason: `sourceType must be one of: ${Object.values(SOURCE_TYPES).join(', ')}`,
    });
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push({
      field: `${indexPath}.verificationStatus`,
      reason: `verificationStatus must be one of: ${Object.values(VERIFICATION_STATUSES).join(', ')}`,
    });
  }
  if (source.effectiveDate !== null && !isValidIsoDate(source.effectiveDate)) {
    errors.push({
      field: `${indexPath}.effectiveDate`,
      reason: 'effectiveDate must be null or a valid YYYY-MM-DD date.',
    });
  }
  if (source.reviewedAt !== null && !isValidIsoDate(source.reviewedAt)) {
    errors.push({
      field: `${indexPath}.reviewedAt`,
      reason: 'reviewedAt must be null or a valid YYYY-MM-DD date.',
    });
  }
  if (source.url !== null && (typeof source.url !== 'string' || !source.url.startsWith('https://'))) {
    errors.push({
      field: `${indexPath}.url`,
      reason: 'Source url must be null or start with https://.',
    });
  }
  return errors;
}

/**
 * Validates a configurable state rule object.
 */
export function validateStateRuleConfig(ruleConfig, sourcesMap = {}) {
  const errors = [];
  if (!isObject(ruleConfig)) {
    return { valid: false, errors: [{ field: 'stateRule', reason: 'State rule config must be an object.' }] };
  }

  if (typeof ruleConfig.stateCode !== 'string' || !/^IN-[A-Z0-9-]{2,20}$/.test(ruleConfig.stateCode)) {
    errors.push({ field: 'stateCode', reason: 'stateCode must follow IN-<CODE> format.' });
  }
  if (typeof ruleConfig.stateName !== 'string' || !ruleConfig.stateName.trim()) {
    errors.push({ field: 'stateName', reason: 'stateName is required.' });
  }
  if (!['available', 'unavailable'].includes(ruleConfig.availability)) {
    errors.push({ field: 'availability', reason: 'availability must be "available" or "unavailable".' });
  }

  if (ruleConfig.availability === 'unavailable') {
    if (typeof ruleConfig.unavailableReason !== 'string' || !ruleConfig.unavailableReason.trim()) {
      errors.push({
        field: 'unavailableReason',
        reason: 'unavailableReason is required when availability is "unavailable".',
      });
    }
  } else {
    if (!isValidIsoDate(ruleConfig.effectiveDate)) {
      errors.push({ field: 'effectiveDate', reason: 'effectiveDate must be YYYY-MM-DD.' });
    }
    if (typeof ruleConfig.authorityName !== 'string' || !ruleConfig.authorityName.trim()) {
      errors.push({ field: 'authorityName', reason: 'authorityName is required.' });
    }
    if (!Array.isArray(ruleConfig.verifiedSourceIds) || ruleConfig.verifiedSourceIds.length === 0) {
      errors.push({
        field: 'verifiedSourceIds',
        reason: 'At least one verifiedSourceIds entry is required for available state rules.',
      });
    } else {
      ruleConfig.verifiedSourceIds.forEach((srcId, i) => {
        if (Object.keys(sourcesMap).length > 0 && !sourcesMap[srcId]) {
          errors.push({
            field: `verifiedSourceIds[${i}]`,
            reason: `Unknown source id "${srcId}".`,
          });
        }
      });
    }
  }

  const sensitive = findSensitivePersonalData(ruleConfig);
  sensitive.forEach((item) => {
    errors.push({ field: item.path, reason: item.reason });
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Validates a full reusable scenario pack against schema v1.0.0.
 */
export function validateScenarioPack(pack) {
  const errors = [];

  if (!isObject(pack)) {
    return {
      valid: false,
      errors: [{ field: '(pack)', reason: 'Scenario pack must be a JSON object.' }],
    };
  }

  if (typeof pack.schemaVersion !== 'string' || !SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push({
      field: 'schemaVersion',
      reason: `Unsupported schemaVersion "${pack.schemaVersion}". Supported: ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}`,
    });
  }

  if (typeof pack.id !== 'string' || !SLUG_PATTERN.test(pack.id)) {
    errors.push({ field: 'id', reason: 'Pack id must be a lowercase slug.' });
  }

  if (typeof pack.dataVersion !== 'string' || !pack.dataVersion.trim()) {
    errors.push({ field: 'dataVersion', reason: 'dataVersion is required.' });
  }

  if (pack.isSynthetic !== true) {
    errors.push({
      field: 'isSynthetic',
      reason: 'Default simulator scenario packs must set isSynthetic: true.',
    });
  }

  if (typeof pack.syntheticNotice !== 'string' || !pack.syntheticNotice.trim()) {
    errors.push({ field: 'syntheticNotice', reason: 'syntheticNotice label is required.' });
  }

  if (typeof pack.nonInferenceNotice !== 'string' || !pack.nonInferenceNotice.trim()) {
    errors.push({ field: 'nonInferenceNotice', reason: 'nonInferenceNotice is required.' });
  }

  const sensitive = findSensitivePersonalData(pack);
  sensitive.forEach((item) => {
    errors.push({ field: item.path, reason: item.reason });
  });

  const sourcesMap = isObject(pack.sources) ? pack.sources : {};
  if (!isObject(pack.sources) || Object.keys(pack.sources).length === 0) {
    errors.push({ field: 'sources', reason: 'At least one source record is required.' });
  } else {
    for (const [key, source] of Object.entries(pack.sources)) {
      errors.push(...validateSourceRecord(source, `sources.${key}`));
      if (source?.id && source.id !== key) {
        errors.push({ field: `sources.${key}.id`, reason: 'Source id must match its map key.' });
      }
    }
  }

  if (!isObject(pack.stateRules) || Object.keys(pack.stateRules).length === 0) {
    errors.push({ field: 'stateRules', reason: 'At least one state rule config is required.' });
  } else {
    for (const [stateCode, ruleConfig] of Object.entries(pack.stateRules)) {
      const ruleCheck = validateStateRuleConfig(ruleConfig, sourcesMap);
      ruleCheck.errors.forEach((err) => {
        errors.push({ field: `stateRules.${stateCode}.${err.field}`, reason: err.reason });
      });
    }
  }

  if (!isObject(pack.scoringRubric) || typeof pack.scoringRubric.maxScorePerDecision !== 'number') {
    errors.push({
      field: 'scoringRubric',
      reason: 'scoringRubric with numeric maxScorePerDecision is required.',
    });
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push({ field: 'levels', reason: 'At least one level is required.' });
  } else {
    const levelIds = new Set();
    pack.levels.forEach((level, levelIdx) => {
      const lPath = `levels[${levelIdx}]`;
      if (!isObject(level)) {
        errors.push({ field: lPath, reason: 'Level must be an object.' });
        return;
      }
      if (typeof level.id !== 'string' || !SLUG_PATTERN.test(level.id)) {
        errors.push({ field: `${lPath}.id`, reason: 'Level id must be a lowercase slug.' });
      } else if (levelIds.has(level.id)) {
        errors.push({ field: `${lPath}.id`, reason: `Duplicate level id "${level.id}".` });
      } else {
        levelIds.add(level.id);
      }
      if (!LEVEL_DOMAINS.includes(level.domain)) {
        errors.push({
          field: `${lPath}.domain`,
          reason: `Level domain must be one of: ${LEVEL_DOMAINS.join(', ')}`,
        });
      }
      validateTextBlock(level.title, `${lPath}.title`, errors);
      validateTextBlock(level.summary, `${lPath}.summary`, errors);

      if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
        errors.push({ field: `${lPath}.nodes`, reason: 'Level must contain at least one node.' });
        return;
      }

      const nodeMap = new Map();
      level.nodes.forEach((node, nodeIdx) => {
        if (isObject(node) && typeof node.id === 'string') {
          if (nodeMap.has(node.id)) {
            errors.push({ field: `${lPath}.nodes[${nodeIdx}].id`, reason: `Duplicate node id "${node.id}".` });
          }
          nodeMap.set(node.id, node);
        }
      });

      if (!nodeMap.has(level.entryNodeId)) {
        errors.push({
          field: `${lPath}.entryNodeId`,
          reason: `entryNodeId "${level.entryNodeId}" does not match any node in level.`,
        });
      }

      level.nodes.forEach((node, nodeIdx) => {
        const nPath = `${lPath}.nodes[${nodeIdx}]`;
        if (!isObject(node)) {
          errors.push({ field: nPath, reason: 'Node must be an object.' });
          return;
        }
        validateTextBlock(node.prompt, `${nPath}.prompt`, errors);

        if (node.isTerminal) return;

        if (!Array.isArray(node.options) || node.options.length < 2) {
          errors.push({
            field: `${nPath}.options`,
            reason: 'Non-terminal decision nodes must offer at least 2 options.',
          });
        } else {
          node.options.forEach((opt, optIdx) => {
            const oPath = `${nPath}.options[${optIdx}]`;
            if (!isObject(opt)) {
              errors.push({ field: oPath, reason: 'Option must be an object.' });
              return;
            }
            if (typeof opt.id !== 'string' || !opt.id.trim()) {
              errors.push({ field: `${oPath}.id`, reason: 'Option id is required.' });
            }
            validateTextBlock(opt.label, `${oPath}.label`, errors);
            validateTextBlock(opt.reasoning, `${oPath}.reasoning`, errors);
            if (typeof opt.points !== 'number' || opt.points < 0) {
              errors.push({ field: `${oPath}.points`, reason: 'Option points must be a non-negative number.' });
            }
            if (opt.nextNodeId !== null && !nodeMap.has(opt.nextNodeId)) {
              errors.push({
                field: `${oPath}.nextNodeId`,
                reason: `nextNodeId "${opt.nextNodeId}" not found in level nodes.`,
              });
            }
            if (!Array.isArray(opt.evidenceSourceIds) || opt.evidenceSourceIds.length === 0) {
              errors.push({
                field: `${oPath}.evidenceSourceIds`,
                reason: 'Every scored decision option must cite at least one evidenceSourceIds entry.',
              });
            } else {
              opt.evidenceSourceIds.forEach((srcId, sIdx) => {
                if (!sourcesMap[srcId]) {
                  errors.push({
                    field: `${oPath}.evidenceSourceIds[${sIdx}]`,
                    reason: `Unknown evidence source id "${srcId}".`,
                  });
                }
              });
            }
          });
        }

        if (node.hints !== undefined) {
          if (!Array.isArray(node.hints)) {
            errors.push({ field: `${nPath}.hints`, reason: 'hints must be an array.' });
          } else {
            node.hints.forEach((hint, hIdx) => {
              if (!isObject(hint) || typeof hint.id !== 'string') {
                errors.push({ field: `${nPath}.hints[${hIdx}]`, reason: 'Hint must be an object with id.' });
              } else {
                validateTextBlock(hint.text, `${nPath}.hints[${hIdx}].text`, errors);
              }
            });
          }
        }
      });
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Helper to resolve standard vs plain-language copy uniformly.
 */
export function resolveTextVariant(textBlock, isPlainLanguage = false) {
  if (typeof textBlock === 'string') return textBlock;
  if (!isObject(textBlock)) return '';
  if (isPlainLanguage && typeof textBlock.plain === 'string') return textBlock.plain;
  return textBlock.standard || textBlock.plain || '';
}

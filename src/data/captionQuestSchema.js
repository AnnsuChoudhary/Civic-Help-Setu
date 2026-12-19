/**
 * @file captionQuestSchema.js
 * @description Reusable versioned schemas and validators for the Civic Accessibility Caption Quest (#3551).
 *
 * Covers scenario packs, levels, branching nodes, notice artifacts, automated check rules,
 * human-review prompts, progressive hints, source provenance, and consented progress persistence.
 */

export const CAPTION_QUEST_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze([CAPTION_QUEST_SCHEMA_VERSION]);

export const PRACTICE_MODES = Object.freeze(['untimed']);

export const NOTICE_SKILL_DOMAINS = Object.freeze([
  'headings',
  'reading_order',
  'alt_text',
  'captions',
  'plain_language',
  'multilingual',
]);

export const OUTCOME_KINDS = Object.freeze([
  'best_practice',
  'partial_fix',
  'needs_human_review',
  'barrier_remains',
]);

export const SOURCE_VERIFICATION_STATUSES = Object.freeze([
  'verified_official',
  'stale_official',
  'unverified_community',
]);

export const CHECK_SEVERITIES = Object.freeze(['pass', 'warning', 'fail']);

export const AUTOMATED_RULE_TYPES = Object.freeze([
  'heading_hierarchy',
  'visual_pseudo_headings',
  'reading_order_sequence',
  'alt_text_presence',
  'alt_text_filename_check',
  'captions_and_speakers',
  'transcript_presence',
  'plain_language_jargon',
  'multilingual_parity',
  'provenance_metadata',
]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { id: 'aadhaar_number', pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan_number', pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { id: 'ifsc_code', pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { id: 'otp_value', pattern: /\botp\s*[:=#-]?\s*\d{4,8}\b/i },
  { id: 'bank_account_value', pattern: /\b(?:account\s*(?:no|number)|bank\s*account(?:\s*no|\s*number)?)\s*[:=#-]?\s*\d{3,}\b/i },
  { id: 'password_value', pattern: /\bpassword\s*[:=]\s*\S+/i },
]);

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

/**
 * Validates either a plain string or a localized/plain-language text block:
 * { standard: string, plain?: string, i18nKey?: string }
 */
export function isValidTextBlock(block) {
  if (isNonEmptyString(block)) return true;
  if (!block || typeof block !== 'object' || Array.isArray(block)) return false;
  if (!isNonEmptyString(block.standard)) return false;
  if (block.plain !== undefined && !isNonEmptyString(block.plain)) return false;
  if (block.i18nKey !== undefined && !isNonEmptyString(block.i18nKey)) return false;
  return true;
}

/**
 * Resolves a string or text block against plain-language preference and i18n function.
 */
export function resolveTextVariant(block, isPlainLanguage = false, t = null) {
  if (!block) return '';
  if (typeof block === 'string') return block;

  const fallback = isPlainLanguage && isNonEmptyString(block.plain)
    ? block.plain
    : block.standard || '';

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
 * Scans arbitrary JSON-serializable payloads for accidental sensitive personal data
 * (Aadhaar, PAN, IFSC, OTP, bank account, password references).
 */
export function findSensitivePersonalData(payload, path = 'root') {
  const findings = [];
  if (payload === null || payload === undefined) return findings;

  if (typeof payload === 'string') {
    for (const rule of SENSITIVE_PII_PATTERNS) {
      if (rule.pattern.test(payload)) {
        findings.push({ path, rule: rule.id });
      }
    }
    return findings;
  }

  if (Array.isArray(payload)) {
    payload.forEach((item, index) => {
      findings.push(...findSensitivePersonalData(item, `${path}[${index}]`));
    });
    return findings;
  }

  if (typeof payload === 'object') {
    for (const [key, value] of Object.entries(payload)) {
      if (/(aadhaar|password|otp|bankAccount|ifsc|panNumber)/i.test(key) && isNonEmptyString(String(value ?? ''))) {
        findings.push({ path: `${path}.${key}`, rule: 'sensitive_field_key' });
      }
      findings.push(...findSensitivePersonalData(value, `${path}.${key}`));
    }
  }

  return findings;
}

export function validateSourceRecord(source, sourceId) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return [`Source "${sourceId}" must be an object.`];
  }
  if (!isNonEmptyString(source.id) || !SLUG_PATTERN.test(source.id)) {
    errors.push(`Source "${sourceId}" must have a lowercase slug id.`);
  }
  if (!isNonEmptyString(source.title)) {
    errors.push(`Source "${sourceId}" requires a non-empty title.`);
  }
  if (!isNonEmptyString(source.authority)) {
    errors.push(`Source "${sourceId}" requires an issuing authority.`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source "${sourceId}" requires a jurisdiction.`);
  }
  if (!isNonEmptyString(source.effectiveDate) || !ISO_DATE_PATTERN.test(source.effectiveDate)) {
    errors.push(`Source "${sourceId}" requires an ISO effectiveDate (YYYY-MM-DD).`);
  }
  if (!isNonEmptyString(source.reviewedAt) || !ISO_DATE_PATTERN.test(source.reviewedAt)) {
    errors.push(`Source "${sourceId}" requires an ISO reviewedAt date (YYYY-MM-DD).`);
  }
  if (!SOURCE_VERIFICATION_STATUSES.includes(source.verificationStatus)) {
    errors.push(`Source "${sourceId}" has invalid verificationStatus "${source.verificationStatus}".`);
  }
  if (!isNonEmptyString(source.url) || !/^https?:\/\//.test(source.url)) {
    errors.push(`Source "${sourceId}" requires an http/https provenance url.`);
  }
  return errors;
}

export function validateHint(hint, context = 'hint') {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!isNonEmptyString(hint.id)) {
    errors.push(`${context} requires an id.`);
  }
  if (!isValidTextBlock(hint.text)) {
    errors.push(`${context} requires valid text (standard/plain).`);
  }
  return errors;
}

export function validateAutomatedRule(rule, context = 'rule') {
  const errors = [];
  if (!rule || typeof rule !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!isNonEmptyString(rule.id)) {
    errors.push(`${context} requires an id.`);
  }
  if (!AUTOMATED_RULE_TYPES.includes(rule.type)) {
    errors.push(`${context} has unsupported automated rule type "${rule.type}".`);
  }
  if (!isNonEmptyString(rule.standardRef)) {
    errors.push(`${context} requires a standardRef (e.g. WCAG 2.2 SC 1.1.1).`);
  }
  if (!isValidTextBlock(rule.label)) {
    errors.push(`${context} requires a valid label.`);
  }
  return errors;
}

export function validateNoticeArtifact(artifact, context = 'noticeArtifact') {
  const errors = [];
  if (!artifact || typeof artifact !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!isNonEmptyString(artifact.noticeId)) {
    errors.push(`${context} requires noticeId.`);
  }
  if (!isValidTextBlock(artifact.title)) {
    errors.push(`${context} requires a valid title.`);
  }
  if (!isNonEmptyString(artifact.jurisdiction)) {
    errors.push(`${context} requires jurisdiction.`);
  }
  if (!isNonEmptyString(artifact.effectiveDate) || !ISO_DATE_PATTERN.test(artifact.effectiveDate)) {
    errors.push(`${context} requires ISO effectiveDate (YYYY-MM-DD).`);
  }
  if (!Array.isArray(artifact.blocks) || artifact.blocks.length === 0) {
    errors.push(`${context} must include at least one structural notice block.`);
  }
  return errors;
}

export function validateOption(option, { validNodeIds, sourceMap, context = 'option' }) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!isNonEmptyString(option.id)) {
    errors.push(`${context} requires an id.`);
  }
  if (!isValidTextBlock(option.label)) {
    errors.push(`${context} requires a valid label.`);
  }
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`${context} requires non-negative numeric points.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`${context} has invalid outcomeKind "${option.outcomeKind}".`);
  }
  if (option.nextNodeId !== null && (!isNonEmptyString(option.nextNodeId) || !validNodeIds.has(option.nextNodeId))) {
    errors.push(`${context} references unknown nextNodeId "${option.nextNodeId}".`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`${context} requires explanatory reasoning.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`${context} requires at least one evidenceSourceIds entry.`);
  } else if (sourceMap) {
    for (const sid of option.evidenceSourceIds) {
      if (!sourceMap[sid]) {
        errors.push(`${context} references unknown source id "${sid}".`);
      }
    }
  }
  if (option.skillTags !== undefined) {
    if (!Array.isArray(option.skillTags) || option.skillTags.some((tag) => !NOTICE_SKILL_DOMAINS.includes(tag))) {
      errors.push(`${context} contains invalid skillTags.`);
    }
  }
  return errors;
}

export function validateNode(node, { validNodeIds, sourceMap, context = 'node' }) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!isNonEmptyString(node.id)) {
    errors.push(`${context} requires an id.`);
  }

  if (node.isTerminal) {
    if (!isValidTextBlock(node.summary)) {
      errors.push(`${context} (terminal) requires a valid summary.`);
    }
    return errors;
  }

  if (!isValidTextBlock(node.prompt)) {
    errors.push(`${context} requires a valid prompt.`);
  }

  if (node.noticeArtifact) {
    errors.push(...validateNoticeArtifact(node.noticeArtifact, `${context}.noticeArtifact`));
  }

  if (node.automatedRules !== undefined) {
    if (!Array.isArray(node.automatedRules)) {
      errors.push(`${context}.automatedRules must be an array.`);
    } else {
      node.automatedRules.forEach((rule, idx) => {
        errors.push(...validateAutomatedRule(rule, `${context}.automatedRules[${idx}]`));
      });
    }
  }

  if (node.humanReviewChecks !== undefined) {
    if (!Array.isArray(node.humanReviewChecks)) {
      errors.push(`${context}.humanReviewChecks must be an array.`);
    } else {
      node.humanReviewChecks.forEach((check, idx) => {
        if (!check || !isNonEmptyString(check.id) || !isValidTextBlock(check.prompt)) {
          errors.push(`${context}.humanReviewChecks[${idx}] requires id and valid prompt.`);
        }
      });
    }
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`${context}.hints must be an array.`);
    } else {
      node.hints.forEach((hint, idx) => {
        errors.push(...validateHint(hint, `${context}.hints[${idx}]`));
      });
    }
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${context} must provide at least 2 branching options.`);
  } else {
    node.options.forEach((opt, idx) => {
      errors.push(...validateOption(opt, { validNodeIds, sourceMap, context: `${context}.options[${idx}]` }));
    });
  }

  return errors;
}

export function validateLevel(level, sourceMap) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return ['Level must be an object.'];
  }
  if (!isNonEmptyString(level.id) || !SLUG_PATTERN.test(level.id)) {
    errors.push(`Level "${level.id}" must use a lowercase slug id.`);
  }
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`Level "${level.id}" requires numeric order >= 1.`);
  }
  if (!Array.isArray(level.skillFocus) || level.skillFocus.length === 0) {
    errors.push(`Level "${level.id}" requires non-empty skillFocus array.`);
  } else {
    for (const skill of level.skillFocus) {
      if (!NOTICE_SKILL_DOMAINS.includes(skill)) {
        errors.push(`Level "${level.id}" references unsupported skill "${skill}".`);
      }
    }
  }
  if (!isValidTextBlock(level.title)) {
    errors.push(`Level "${level.id}" requires a valid title.`);
  }
  if (!isValidTextBlock(level.summary)) {
    errors.push(`Level "${level.id}" requires a valid summary.`);
  }
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level "${level.id}" must include nodes.`);
    return errors;
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (node?.id) nodeMap.set(node.id, node);
  }

  if (!isNonEmptyString(level.entryNodeId) || !nodeMap.has(level.entryNodeId)) {
    errors.push(`Level "${level.id}" entryNodeId "${level.entryNodeId}" does not exist in nodes.`);
  }

  const validNodeIds = new Set(nodeMap.keys());
  level.nodes.forEach((node, idx) => {
    errors.push(...validateNode(node, { validNodeIds, sourceMap, context: `level(${level.id}).nodes[${idx}]` }));
  });

  // Verify at least one terminal node is reachable from entryNodeId
  if (nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let reachedTerminal = false;
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const current = nodeMap.get(currentId);
      if (!current) continue;
      if (current.isTerminal) {
        reachedTerminal = true;
        continue;
      }
      for (const opt of current.options || []) {
        if (opt.nextNodeId && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
    if (!reachedTerminal) {
      errors.push(`Level "${level.id}" has no reachable terminal node from "${level.entryNodeId}".`);
    }
  }

  return errors;
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion "${pack.schemaVersion}". Supported: ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}`);
  }
  if (!isNonEmptyString(pack.id) || !SLUG_PATTERN.test(pack.id)) {
    errors.push('Scenario pack requires a lowercase slug id.');
  }
  if (!isNonEmptyString(pack.dataVersion)) {
    errors.push('Scenario pack requires a dataVersion.');
  }
  if (!isNonEmptyString(pack.reviewedAt) || !ISO_DATE_PATTERN.test(pack.reviewedAt)) {
    errors.push('Scenario pack requires ISO reviewedAt (YYYY-MM-DD).');
  }
  if (pack.isSynthetic !== true) {
    errors.push('Scenario pack must declare isSynthetic: true.');
  }
  if (!isValidTextBlock(pack.syntheticNotice)) {
    errors.push('Scenario pack requires syntheticNotice.');
  }
  if (!isValidTextBlock(pack.nonInferenceNotice)) {
    errors.push('Scenario pack requires nonInferenceNotice.');
  }
  if (!PRACTICE_MODES.includes(pack.practiceMode)) {
    errors.push(`Scenario pack practiceMode must be one of: ${PRACTICE_MODES.join(', ')}`);
  }

  if (!pack.sources || typeof pack.sources !== 'object' || Object.keys(pack.sources).length === 0) {
    errors.push('Scenario pack requires a non-empty sources map.');
  } else {
    for (const [sid, source] of Object.entries(pack.sources)) {
      errors.push(...validateSourceRecord(source, sid));
    }
  }

  if (!pack.scoringRubric || typeof pack.scoringRubric !== 'object') {
    errors.push('Scenario pack requires scoringRubric.');
  } else {
    if (typeof pack.scoringRubric.maxScorePerDecision !== 'number' || pack.scoringRubric.maxScorePerDecision <= 0) {
      errors.push('scoringRubric.maxScorePerDecision must be > 0.');
    }
    if (!Array.isArray(pack.scoringRubric.bands) || pack.scoringRubric.bands.length === 0) {
      errors.push('scoringRubric.bands must be a non-empty array.');
    }
  }

  if (!Array.isArray(pack.levels)) {
    errors.push('Scenario pack levels must be an array.');
  } else {
    for (const level of pack.levels) {
      errors.push(...validateLevel(level, pack.sources || {}));
    }
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(`Scenario pack contains sensitive PII patterns: ${piiFindings.map((f) => f.path).join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validatePersistedProgress(session, options = {}) {
  const { expectedSchemaVersion = CAPTION_QUEST_SCHEMA_VERSION, expectedDataVersion = null } = options;
  const errors = [];

  if (!session || typeof session !== 'object') {
    return { valid: false, reason: 'invalid_shape', errors: ['Saved progress must be an object.'] };
  }

  if (session.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_version_mismatch',
      errors: [`Saved schemaVersion "${session.schemaVersion}" does not match "${expectedSchemaVersion}".`],
    };
  }

  if (expectedDataVersion && session.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Saved dataVersion "${session.dataVersion}" does not match "${expectedDataVersion}".`],
    };
  }

  if (!isNonEmptyString(session.packId) || !isNonEmptyString(session.currentLevelId)) {
    errors.push('Persisted progress requires packId and currentLevelId.');
  }
  if (typeof session.totalScore !== 'number' || session.totalScore < 0) {
    errors.push('Persisted progress requires non-negative totalScore.');
  }
  if (!Array.isArray(session.decisions) || !Array.isArray(session.completedLevelIds)) {
    errors.push('Persisted progress requires decisions and completedLevelIds arrays.');
  }

  const piiFindings = findSensitivePersonalData(session);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: ['Saved progress contains prohibited sensitive personal data.'],
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_fields',
    errors,
  };
}

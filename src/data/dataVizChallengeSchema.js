/**
 * @file dataVizChallengeSchema.js
 * @description Versioned, reusable schemas and deterministic validators for the
 * Public Data Visualisation Challenge (#3549).
 */

export const DATA_VIZ_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);

export const VIZ_SKILL_DOMAINS = Object.freeze([
  'chart_and_scale',
  'denominator_normalisation',
  'aggregation_bias',
  'caveats_and_uncertainty',
]);

export const CHART_TYPES = Object.freeze([
  'bar',
  'grouped_bar',
  'dot',
  'line',
  'pie',
  'dual_axis',
]);

export const SCALE_MODES = Object.freeze([
  'zero_baseline',
  'truncated_axis',
  'dual_axis_unaligned',
]);

export const DENOMINATOR_MODES = Object.freeze([
  'raw_count',
  'per_10k_population',
  'percentage_rate',
  'disaggregated_rate',
]);

export const AGGREGATION_MODES = Object.freeze([
  'pooled_total',
  'disaggregated_subgroups',
  'full_window',
  'cherry_picked_window',
]);

export const OUTCOME_KINDS = Object.freeze([
  'honest_story',
  'partial_clarity',
  'misleading_visual',
  'remediated',
]);

export const SOURCE_VERIFICATION_STATUSES = Object.freeze([
  'verified_official',
  'stale_official',
  'unverified_community',
]);

const SENSITIVE_FIELD_PATTERNS = [
  { label: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { label: 'ifsc_code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  {
    label: 'sensitive_prompt',
    regex: /\b(enter aadhaar|aadhaar number|bank account|otp code|one-time password|password|cvv)\b/i,
  },
];

/**
 * Recursively scans a value for accidental sensitive PII patterns.
 */
export function findSensitivePersonalData(value, path = 'root') {
  const findings = [];

  if (typeof value === 'string') {
    for (const pattern of SENSITIVE_FIELD_PATTERNS) {
      if (pattern.regex.test(value)) {
        findings.push({ path, pattern: pattern.label });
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
    for (const [key, nested] of Object.entries(value)) {
      findings.push(...findSensitivePersonalData(nested, `${path}.${key}`));
    }
  }

  return findings;
}

/**
 * Resolves a plain-language, standard, or i18n text block.
 */
export function resolveTextVariant(value, isPlainLanguage = false, t = null) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';

  const standard = typeof value.standard === 'string' ? value.standard : '';
  const plain = typeof value.plain === 'string' ? value.plain : standard;
  const fallback = isPlainLanguage ? plain : standard;

  if (typeof t === 'function' && value.i18nKey) {
    const key = isPlainLanguage ? `${value.i18nKey}_plain` : value.i18nKey;
    const translated = t(key, fallback);
    if (translated && translated !== key) {
      return translated;
    }
  }

  return fallback;
}

function isNonEmptyTextBlock(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (!value || typeof value !== 'object') return false;
  return typeof value.standard === 'string' && value.standard.trim().length > 0;
}

export function validateSourceRecord(sourceId, source) {
  const errors = [];
  if (!sourceId || !/^[a-z0-9_-]+$/.test(sourceId)) {
    errors.push(`Source key "${sourceId}" must be a lowercase slug.`);
  }
  if (!source || typeof source !== 'object') {
    return [`Source "${sourceId}" must be an object.`];
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push(`Source "${sourceId}" requires a title.`);
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push(`Source "${sourceId}" requires an authority.`);
  }
  if (!source.jurisdiction || typeof source.jurisdiction !== 'string') {
    errors.push(`Source "${sourceId}" requires a jurisdiction.`);
  }
  if (!source.effectiveDate || !/^\d{4}-\d{2}-\d{2}$/.test(source.effectiveDate)) {
    errors.push(`Source "${sourceId}" requires an ISO effectiveDate (YYYY-MM-DD).`);
  }
  if (!source.reviewedAt || !/^\d{4}-\d{2}-\d{2}$/.test(source.reviewedAt)) {
    errors.push(`Source "${sourceId}" requires an ISO reviewedAt (YYYY-MM-DD).`);
  }
  if (!SOURCE_VERIFICATION_STATUSES.includes(source.verificationStatus)) {
    errors.push(`Source "${sourceId}" has invalid verificationStatus.`);
  }
  if (!source.url || typeof source.url !== 'string' || !source.url.startsWith('https://')) {
    errors.push(`Source "${sourceId}" requires an https:// reference url.`);
  }
  return errors;
}

export function validateDataset(dataset, context = 'dataset') {
  const errors = [];
  if (!dataset || typeof dataset !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!dataset.datasetId || typeof dataset.datasetId !== 'string') {
    errors.push(`${context} requires datasetId.`);
  }
  if (!isNonEmptyTextBlock(dataset.title)) {
    errors.push(`${context} requires a title.`);
  }
  if (!dataset.jurisdiction || typeof dataset.jurisdiction !== 'string') {
    errors.push(`${context} requires jurisdiction.`);
  }
  if (!dataset.effectiveDate || !/^\d{4}-\d{2}-\d{2}$/.test(dataset.effectiveDate)) {
    errors.push(`${context} requires an ISO effectiveDate.`);
  }
  if (dataset.isSynthetic !== true) {
    errors.push(`${context} must explicitly set isSynthetic: true.`);
  }
  if (!Array.isArray(dataset.columns) || dataset.columns.length === 0) {
    errors.push(`${context} requires non-empty columns.`);
  }
  if (!Array.isArray(dataset.rows) || dataset.rows.length === 0) {
    errors.push(`${context} requires non-empty rows.`);
  }
  return errors;
}

export function validateVizSpec(vizSpec, context = 'vizSpec') {
  const errors = [];
  if (!vizSpec || typeof vizSpec !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!CHART_TYPES.includes(vizSpec.chartType)) {
    errors.push(`${context} has invalid chartType "${vizSpec.chartType}".`);
  }
  if (!SCALE_MODES.includes(vizSpec.scaleMode)) {
    errors.push(`${context} has invalid scaleMode "${vizSpec.scaleMode}".`);
  }
  if (typeof vizSpec.yAxisMin !== 'number' || Number.isNaN(vizSpec.yAxisMin)) {
    errors.push(`${context} requires numeric yAxisMin.`);
  }
  if (!DENOMINATOR_MODES.includes(vizSpec.denominatorMode)) {
    errors.push(`${context} has invalid denominatorMode "${vizSpec.denominatorMode}".`);
  }
  if (!AGGREGATION_MODES.includes(vizSpec.aggregationMode)) {
    errors.push(`${context} has invalid aggregationMode "${vizSpec.aggregationMode}".`);
  }
  if (!Array.isArray(vizSpec.caveats)) {
    errors.push(`${context} requires caveats array.`);
  }
  if (!Array.isArray(vizSpec.misleadingFlags)) {
    errors.push(`${context} requires misleadingFlags array.`);
  }
  return errors;
}

export function validateDetectionCheck(check, context = 'detectionCheck') {
  const errors = [];
  if (!check || typeof check !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!check.id || typeof check.id !== 'string') {
    errors.push(`${context} requires id.`);
  }
  if (!isNonEmptyTextBlock(check.label)) {
    errors.push(`${context} requires label.`);
  }
  if (typeof check.isMisleading !== 'boolean') {
    errors.push(`${context} requires boolean isMisleading.`);
  }
  if (!isNonEmptyTextBlock(check.explanation)) {
    errors.push(`${context} requires explanation.`);
  }
  return errors;
}

export function validateOption(opt, validSourceIds, nodeMap, context = 'option') {
  const errors = [];
  if (!opt || typeof opt !== 'object') {
    return [`${context} must be an object.`];
  }
  if (!opt.id || typeof opt.id !== 'string') {
    errors.push(`${context} requires id.`);
  }
  if (!isNonEmptyTextBlock(opt.label)) {
    errors.push(`${context} requires label.`);
  }
  if (
    typeof opt.interpretabilityPoints !== 'number' ||
    opt.interpretabilityPoints < 0 ||
    typeof opt.honestyPoints !== 'number' ||
    opt.honestyPoints < 0
  ) {
    errors.push(`${context} requires non-negative interpretabilityPoints and honestyPoints.`);
  } else if (opt.points !== opt.interpretabilityPoints + opt.honestyPoints) {
    errors.push(`${context} points must equal interpretabilityPoints + honestyPoints.`);
  }
  if (!OUTCOME_KINDS.includes(opt.outcomeKind)) {
    errors.push(`${context} has invalid outcomeKind "${opt.outcomeKind}".`);
  }
  if (!opt.nextNodeId || !nodeMap.has(opt.nextNodeId)) {
    errors.push(`${context} references unknown nextNodeId "${opt.nextNodeId}".`);
  }
  if (!isNonEmptyTextBlock(opt.reasoning)) {
    errors.push(`${context} requires reasoning.`);
  }
  if (!isNonEmptyTextBlock(opt.readerImpact)) {
    errors.push(`${context} requires readerImpact.`);
  }
  if (!Array.isArray(opt.evidenceSourceIds) || opt.evidenceSourceIds.length === 0) {
    errors.push(`${context} requires non-empty evidenceSourceIds.`);
  } else {
    for (const srcId of opt.evidenceSourceIds) {
      if (!validSourceIds.has(srcId)) {
        errors.push(`${context} references unknown source "${srcId}".`);
      }
    }
  }
  return errors;
}

export function validateNode(node, validSourceIds, nodeMap, levelId) {
  const errors = [];
  const ctx = `Level "${levelId}" node "${node?.id || 'unknown'}"`;
  if (!node || typeof node !== 'object') {
    return [`${ctx} must be an object.`];
  }
  if (!node.id || typeof node.id !== 'string') {
    errors.push(`${ctx} requires id.`);
  }

  if (node.isTerminal === true) {
    if (!isNonEmptyTextBlock(node.summary)) {
      errors.push(`${ctx} terminal node requires summary.`);
    }
    return errors;
  }

  if (!isNonEmptyTextBlock(node.prompt)) {
    errors.push(`${ctx} requires prompt.`);
  }
  if (node.vizSpec) {
    errors.push(...validateVizSpec(node.vizSpec, `${ctx}.vizSpec`));
  }
  if (node.detectionChecks) {
    if (!Array.isArray(node.detectionChecks)) {
      errors.push(`${ctx}.detectionChecks must be an array.`);
    } else {
      node.detectionChecks.forEach((chk, idx) => {
        errors.push(...validateDetectionCheck(chk, `${ctx}.detectionChecks[${idx}]`));
      });
    }
  }
  if (node.hints) {
    if (!Array.isArray(node.hints)) {
      errors.push(`${ctx}.hints must be an array.`);
    } else {
      node.hints.forEach((hint, idx) => {
        if (!hint?.id || !isNonEmptyTextBlock(hint.text)) {
          errors.push(`${ctx}.hints[${idx}] requires id and text.`);
        }
      });
    }
  }
  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${ctx} requires at least 2 options.`);
  } else {
    node.options.forEach((opt, idx) => {
      errors.push(...validateOption(opt, validSourceIds, nodeMap, `${ctx}.options[${idx}]`));
    });
  }

  return errors;
}

export function validateLevel(level, validSourceIds) {
  const errors = [];
  const ctx = `Level "${level?.id || 'unknown'}"`;
  if (!level || typeof level !== 'object') {
    return [`${ctx} must be an object.`];
  }
  if (!level.id || typeof level.id !== 'string') {
    errors.push(`${ctx} requires id.`);
  }
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`${ctx} requires positive order.`);
  }
  if (!Array.isArray(level.skillFocus) || level.skillFocus.length === 0) {
    errors.push(`${ctx} requires non-empty skillFocus.`);
  } else {
    for (const skill of level.skillFocus) {
      if (!VIZ_SKILL_DOMAINS.includes(skill)) {
        errors.push(`${ctx} has unknown skillFocus "${skill}".`);
      }
    }
  }
  if (!isNonEmptyTextBlock(level.title)) {
    errors.push(`${ctx} requires title.`);
  }
  if (!isNonEmptyTextBlock(level.summary)) {
    errors.push(`${ctx} requires summary.`);
  }
  errors.push(...validateDataset(level.dataset, `${ctx}.dataset`));
  if (level.initialVizSpec) {
    errors.push(...validateVizSpec(level.initialVizSpec, `${ctx}.initialVizSpec`));
  }

  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`${ctx} requires non-empty nodes.`);
    return errors;
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (node?.id) {
      if (nodeMap.has(node.id)) {
        errors.push(`${ctx} has duplicate node id "${node.id}".`);
      }
      nodeMap.set(node.id, node);
    }
  }

  if (!level.entryNodeId || !nodeMap.has(level.entryNodeId)) {
    errors.push(`${ctx} references missing entryNodeId "${level.entryNodeId}".`);
  }

  for (const node of level.nodes) {
    errors.push(...validateNode(node, validSourceIds, nodeMap, level.id));
  }

  // BFS reachability check to ensure at least one terminal node is reachable
  if (level.entryNodeId && nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let hasReachableTerminal = false;
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const currentNode = nodeMap.get(currentId);
      if (!currentNode) continue;
      if (currentNode.isTerminal === true) {
        hasReachableTerminal = true;
        continue;
      }
      for (const opt of currentNode.options || []) {
        if (opt.nextNodeId && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
    if (!hasReachableTerminal) {
      errors.push(`${ctx} has no reachable terminal node from entryNodeId "${level.entryNodeId}".`);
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
    errors.push(`Unsupported schemaVersion "${pack.schemaVersion}".`);
  }
  if (!pack.id || typeof pack.id !== 'string') {
    errors.push('Scenario pack requires id.');
  }
  if (!pack.dataVersion || typeof pack.dataVersion !== 'string') {
    errors.push('Scenario pack requires dataVersion.');
  }
  if (!pack.reviewedAt || !/^\d{4}-\d{2}-\d{2}$/.test(pack.reviewedAt)) {
    errors.push('Scenario pack requires ISO reviewedAt.');
  }
  if (pack.isSynthetic !== true) {
    errors.push('Scenario pack must set isSynthetic: true.');
  }
  if (!isNonEmptyTextBlock(pack.syntheticNotice)) {
    errors.push('Scenario pack requires syntheticNotice.');
  }
  if (pack.practiceMode !== 'untimed') {
    errors.push('Scenario pack must set practiceMode: "untimed".');
  }
  if (!isNonEmptyTextBlock(pack.nonInferenceNotice)) {
    errors.push('Scenario pack requires nonInferenceNotice.');
  }

  const validSourceIds = new Set();
  if (!pack.sources || typeof pack.sources !== 'object' || Array.isArray(pack.sources)) {
    errors.push('Scenario pack requires a sources map.');
  } else {
    for (const [srcId, src] of Object.entries(pack.sources)) {
      validSourceIds.add(srcId);
      errors.push(...validateSourceRecord(srcId, src));
    }
  }

  if (!pack.scoringRubric || typeof pack.scoringRubric !== 'object') {
    errors.push('Scenario pack requires scoringRubric.');
  } else {
    if (
      typeof pack.scoringRubric.maxInterpretabilityPerDecision !== 'number' ||
      typeof pack.scoringRubric.maxHonestyPerDecision !== 'number'
    ) {
      errors.push('scoringRubric requires maxInterpretabilityPerDecision and maxHonestyPerDecision.');
    }
    if (!Array.isArray(pack.scoringRubric.bands) || pack.scoringRubric.bands.length === 0) {
      errors.push('scoringRubric requires non-empty learning bands.');
    }
  }

  if (!Array.isArray(pack.levels)) {
    errors.push('Scenario pack requires levels array.');
  } else {
    for (const level of pack.levels) {
      errors.push(...validateLevel(level, validSourceIds));
    }
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(
      `Scenario pack contains sensitive PII patterns: ${piiFindings
        .map((f) => `${f.label}@${f.path}`)
        .join(', ')}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validatePersistedProgress(
  progress,
  { expectedSchemaVersion = DATA_VIZ_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!progress || typeof progress !== 'object') {
    return { valid: false, reason: 'corrupted', errors: ['Progress payload is not an object.'] };
  }
  if (progress.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'version_mismatch',
      errors: [`Schema version mismatch: expected ${expectedSchemaVersion}, got ${progress.schemaVersion}.`],
    };
  }
  if (expectedDataVersion && progress.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'version_mismatch',
      errors: [`Data version mismatch: expected ${expectedDataVersion}, got ${progress.dataVersion}.`],
    };
  }

  const piiFindings = findSensitivePersonalData(progress);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: ['Progress payload rejected due to sensitive personal data pattern.'],
    };
  }

  if (!progress.currentLevelId || typeof progress.currentLevelId !== 'string') {
    errors.push('Progress requires currentLevelId.');
  }
  if (!progress.currentNodeId || typeof progress.currentNodeId !== 'string') {
    errors.push('Progress requires currentNodeId.');
  }
  if (!progress.levelStates || typeof progress.levelStates !== 'object') {
    errors.push('Progress requires levelStates.');
  }
  if (!Array.isArray(progress.history)) {
    errors.push('Progress requires history array.');
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'corrupted',
    errors,
  };
}

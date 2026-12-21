/**
 * @file outbreakSimulatorSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, non-clinical boundary flags, and
 * plain-language / i18n text resolvers for the Public Health Outbreak Information
 * Simulator: Separate Signal from Rumour (#3540).
 */

export const OUTBREAK_SIM_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const COMMUNICATION_DIMENSIONS = Object.freeze([
  'sourceVerification',
  'uncertaintyClarity',
  'rumourContainment',
  'publicTrust',
  'nonClinicalSafety',
]);

export const DIMENSION_META = Object.freeze({
  sourceVerification: {
    id: 'sourceVerification',
    label: 'Source Verification',
    plainLabel: 'Checking Official Sources',
    unit: 'score / 100',
  },
  uncertaintyClarity: {
    id: 'uncertaintyClarity',
    label: 'Uncertainty Clarity',
    plainLabel: 'Being Honest About Unknowns',
    unit: 'score / 100',
  },
  rumourContainment: {
    id: 'rumourContainment',
    label: 'Rumour Containment',
    plainLabel: 'Stopping Unverified Rumours',
    unit: 'score / 100',
  },
  publicTrust: {
    id: 'publicTrust',
    label: 'Public Trust & Calm',
    plainLabel: 'Clear, Calm Public Updates',
    unit: 'score / 100',
  },
  nonClinicalSafety: {
    id: 'nonClinicalSafety',
    label: 'Non-Clinical Safety',
    plainLabel: 'No Diagnosis or Medical Advice',
    unit: 'score / 100',
  },
});

export const SIMULATOR_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  SELF_PACED_REVIEW: 'self_paced_review',
});

export const SOURCE_TYPES = Object.freeze({
  VERIFIED_OFFICIAL: 'verified_official',
  UNVERIFIED_RUMOUR: 'unverified_rumour',
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
});

export const SIGNAL_TYPES = Object.freeze([
  'anonymised_signal',
  'dated_advisory',
  'stale_circular',
  'unverified_rumour',
]);

export const OUTCOME_KINDS = Object.freeze([
  'verified_signal_action',
  'caution_partial_verify',
  'rumour_amplification',
]);

export const STAGE_DOMAINS = Object.freeze([
  'rumour_triage',
  'advisory_verification',
  'uncertainty_framing',
  'risk_communication',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|otp|fileData|uploadedDocument|biometric|patientName|mobileNumber|phoneNumber/i;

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

  const fallback =
    isPlainLanguage && isNonEmptyString(block.plain)
      ? block.plain
      : block.standard || block.plain || '';

  if (typeof t === 'function' && isNonEmptyString(block.i18nKey)) {
    const key = isPlainLanguage ? `${block.i18nKey}_plain` : block.i18nKey;
    const translated = t(key, '');
    if (isNonEmptyString(translated) && translated !== key) {
      return translated;
    }
    if (!isPlainLanguage) {
      const stdTranslated = t(block.i18nKey, '');
      if (isNonEmptyString(stdTranslated) && stdTranslated !== block.i18nKey) {
        return stdTranslated;
      }
    }
  }

  return fallback;
}

/**
 * Scans an arbitrary object graph for sensitive personal data keys or patterns
 * (Aadhaar, PAN, IFSC, UPI, OTPs, passwords, uploaded documents, patient identifiers).
 */
export function findSensitivePersonalData(value, path = 'root') {
  const findings = [];
  const seen = new Set();

  function walk(node, currentPath) {
    if (node === null || node === undefined) return;
    if (typeof node === 'string') {
      for (const pattern of SENSITIVE_VALUE_PATTERNS) {
        if (pattern.regex.test(node)) {
          findings.push({ path: currentPath, reason: pattern.label });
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
      const nextPath = `${currentPath}.${key}`;
      if (SENSITIVE_KEY_PATTERN.test(key) && val !== undefined && val !== null && val !== '') {
        findings.push({ path: nextPath, reason: 'sensitive_key' });
      }
      walk(val, nextPath);
    }
  }

  walk(value, path);
  return findings;
}

/**
 * Evaluates dated source provenance and flags stale or unverified references.
 */
export function evaluateSourceProvenance(source, referenceDate = new Date()) {
  if (!source || typeof source !== 'object') {
    return {
      isOfficial: false,
      isVerified: false,
      isStale: true,
      isFlagged: true,
      ageDays: null,
      flags: ['MISSING_SOURCE'],
      badgeLabel: 'Missing Source',
    };
  }

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();
  const safeRefTime = Number.isNaN(refTime) ? Date.now() : refTime;

  const isOfficial =
    source.official === true && source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL;
  const isVerified = source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  let ageDays = null;
  let isStale;
  const staleLimit =
    typeof source.staleAfterDays === 'number' && source.staleAfterDays > 0
      ? source.staleAfterDays
      : DEFAULT_STALE_AFTER_DAYS;

  if (isValidIsoDate(source.reviewedAt)) {
    const revTime = new Date(`${source.reviewedAt}T00:00:00Z`).getTime();
    ageDays = Math.max(0, Math.floor((safeRefTime - revTime) / (1000 * 60 * 60 * 24)));
    isStale = ageDays > staleLimit;
  } else {
    isStale = true;
  }

  const flags = [];
  if (!isOfficial || !isVerified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let badgeLabel = 'Verified Official Advisory';
  if (!isOfficial || !isVerified) {
    badgeLabel = 'Unverified Rumour / Social Forward';
  } else if (isStale) {
    badgeLabel = 'Stale Official Circular (Needs Review)';
  }

  return {
    isOfficial,
    isVerified,
    isStale,
    isFlagged: flags.length > 0,
    ageDays,
    flags,
    badgeLabel,
  };
}

export function validateSourceRecord(source, indexPath = 'source') {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: [`${indexPath}: source record must be an object.`] };
  }
  if (!isNonEmptyString(source.id)) errors.push(`${indexPath}.id is required.`);
  if (!isNonEmptyString(source.title)) errors.push(`${indexPath}.title is required.`);
  if (!isNonEmptyString(source.authorityName)) {
    errors.push(`${indexPath}.authorityName is required.`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`${indexPath}.jurisdiction is required.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`${indexPath}.sourceType is invalid.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`${indexPath}.verificationStatus is invalid.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`${indexPath}.effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`${indexPath}.reviewedAt must be YYYY-MM-DD.`);
  }
  if (!isValidTextBlock(source.summary)) {
    errors.push(`${indexPath}.summary is required.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`${indexPath}: verified_official source must set official: true.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`${indexPath}.url must be a valid https:// official portal URL.`);
    }
  } else if (source.official !== false) {
    errors.push(`${indexPath}: unverified_rumour source must set official: false.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateAssumptionRecord(assumption, indexPath = 'assumption') {
  const errors = [];
  if (!assumption || typeof assumption !== 'object') {
    return { valid: false, errors: [`${indexPath}: assumption must be an object.`] };
  }
  if (!isNonEmptyString(assumption.id)) errors.push(`${indexPath}.id is required.`);
  if (!isValidTextBlock(assumption.parameter)) {
    errors.push(`${indexPath}.parameter is required.`);
  }
  if (!isNonEmptyString(assumption.assumedValue)) {
    errors.push(`${indexPath}.assumedValue is required.`);
  }
  if (!isNonEmptyString(assumption.unit)) {
    errors.push(`${indexPath}.unit is required.`);
  }
  if (!isValidTextBlock(assumption.rationale)) {
    errors.push(`${indexPath}.rationale is required.`);
  }
  if (assumption.isForecast !== false) {
    errors.push(`${indexPath}.isForecast must explicitly be false.`);
  }
  if (assumption.medicalAdvice !== false) {
    errors.push(`${indexPath}.medicalAdvice must explicitly be false.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateFeedItem(item, indexPath = 'feedItem', sourceIds = new Set()) {
  const errors = [];
  if (!item || typeof item !== 'object') {
    return { valid: false, errors: [`${indexPath}: feed item must be an object.`] };
  }
  if (!isNonEmptyString(item.id)) errors.push(`${indexPath}.id is required.`);
  if (!isNonEmptyString(item.anonymisedId)) {
    errors.push(`${indexPath}.anonymisedId is required.`);
  }
  if (!SIGNAL_TYPES.includes(item.signalType)) {
    errors.push(`${indexPath}.signalType is invalid.`);
  }
  if (!isValidIsoDate(item.reportedDate)) {
    errors.push(`${indexPath}.reportedDate must be YYYY-MM-DD.`);
  }
  if (!isNonEmptyString(item.channel)) {
    errors.push(`${indexPath}.channel is required.`);
  }
  if (!isValidTextBlock(item.excerpt)) {
    errors.push(`${indexPath}.excerpt is required.`);
  }
  if (!isNonEmptyString(item.sourceId)) {
    errors.push(`${indexPath}.sourceId is required.`);
  } else if (sourceIds.size > 0 && !sourceIds.has(item.sourceId)) {
    errors.push(`${indexPath}.sourceId "${item.sourceId}" is missing from pack.sources.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, indexPath = 'scenario') {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: [`${indexPath}: scenario must be an object.`] };
  }
  if (!isNonEmptyString(scenario.id)) errors.push(`${indexPath}.id is required.`);
  if (!isValidTextBlock(scenario.title)) errors.push(`${indexPath}.title is required.`);
  if (scenario.synthetic !== true) {
    errors.push(`${indexPath}.synthetic must be true.`);
  }
  if (scenario.nonClinical !== true) {
    errors.push(`${indexPath}.nonClinical must be true.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`${indexPath}.availability must be "available" or "unavailable".`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`${indexPath}.unavailableReason is required when unavailable.`);
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push(`${indexPath}.jurisdiction is required.`);
  }
  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push(`${indexPath}.effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidTextBlock(scenario.summary)) {
    errors.push(`${indexPath}.summary is required.`);
  }
  if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
    errors.push(`${indexPath}.baselineMetrics is required.`);
  } else {
    for (const dim of COMMUNICATION_DIMENSIONS) {
      const val = scenario.baselineMetrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`${indexPath}.baselineMetrics.${dim} must be a number between 0 and 100.`);
      }
    }
  }
  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push(`${indexPath}.verifiedSourceIds must be a non-empty array.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateOption(option, indexPath = 'option', sourceIds = new Set()) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: [`${indexPath}: option must be an object.`] };
  }
  if (!isNonEmptyString(option.id)) errors.push(`${indexPath}.id is required.`);
  if (!isValidTextBlock(option.label)) errors.push(`${indexPath}.label is required.`);
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`${indexPath}.points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`${indexPath}.outcomeKind is invalid.`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`${indexPath}.reasoning is required.`);
  }
  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`${indexPath}.metricDeltas is required.`);
  } else {
    for (const dim of COMMUNICATION_DIMENSIONS) {
      if (typeof option.metricDeltas[dim] !== 'number' || Number.isNaN(option.metricDeltas[dim])) {
        errors.push(`${indexPath}.metricDeltas.${dim} must be a number.`);
      }
    }
  }
  if (option.nextNodeId !== null && !isNonEmptyString(option.nextNodeId)) {
    errors.push(`${indexPath}.nextNodeId must be a non-empty string or null.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`${indexPath}.evidenceSourceIds must be a non-empty array.`);
  } else if (sourceIds.size > 0) {
    option.evidenceSourceIds.forEach((srcId) => {
      if (!sourceIds.has(srcId)) {
        errors.push(`${indexPath}.evidenceSourceIds contains unknown source "${srcId}".`);
      }
    });
  }
  return { valid: errors.length === 0, errors };
}

export function validateNode(node, indexPath = 'node', sourceIds = new Set()) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: [`${indexPath}: node must be an object.`] };
  }
  if (!isNonEmptyString(node.id)) errors.push(`${indexPath}.id is required.`);
  if (!isValidTextBlock(node.title)) errors.push(`${indexPath}.title is required.`);
  if (!isValidTextBlock(node.prompt)) errors.push(`${indexPath}.prompt is required.`);

  if (!Array.isArray(node.feedItems) || node.feedItems.length === 0) {
    errors.push(`${indexPath}.feedItems must include at least 1 anonymised feed item.`);
  } else {
    node.feedItems.forEach((item, idx) => {
      const res = validateFeedItem(item, `${indexPath}.feedItems[${idx}]`, sourceIds);
      errors.push(...res.errors);
    });
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`${indexPath}.hints must be an array.`);
    } else {
      node.hints.forEach((hint, idx) => {
        if (!hint || typeof hint !== 'object' || !isNonEmptyString(hint.id) || !isValidTextBlock(hint.text)) {
          errors.push(`${indexPath}.hints[${idx}] must have id and text.`);
        }
      });
    }
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${indexPath}.options must include at least 2 options.`);
  } else {
    const optionIds = new Set();
    node.options.forEach((opt, idx) => {
      const res = validateOption(opt, `${indexPath}.options[${idx}]`, sourceIds);
      errors.push(...res.errors);
      if (isNonEmptyString(opt?.id)) {
        if (optionIds.has(opt.id)) {
          errors.push(`${indexPath}.options[${idx}].id "${opt.id}" is duplicated.`);
        }
        optionIds.add(opt.id);
      }
    });
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`${indexPath}.preferredOptionId must match one of the node options.`);
    }
  }

  if (!isValidTextBlock(node.preferredEvidenceSummary)) {
    errors.push(`${indexPath}.preferredEvidenceSummary is required.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, indexPath = 'level', sourceIds = new Set()) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: [`${indexPath}: level must be an object.`] };
  }
  if (!isNonEmptyString(level.id)) errors.push(`${indexPath}.id is required.`);
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`${indexPath}.order must be a positive number.`);
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`${indexPath}.domain is invalid.`);
  }
  if (!isValidTextBlock(level.title)) errors.push(`${indexPath}.title is required.`);
  if (!isValidTextBlock(level.objective)) errors.push(`${indexPath}.objective is required.`);
  if (!isNonEmptyString(level.entryNodeId)) errors.push(`${indexPath}.entryNodeId is required.`);

  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`${indexPath}.nodes must be a non-empty array.`);
    return { valid: false, errors };
  }

  const nodeMap = new Map();
  level.nodes.forEach((node, idx) => {
    const res = validateNode(node, `${indexPath}.nodes[${idx}]`, sourceIds);
    errors.push(...res.errors);
    if (isNonEmptyString(node?.id)) {
      if (nodeMap.has(node.id)) {
        errors.push(`${indexPath}.nodes[${idx}].id "${node.id}" is duplicated.`);
      }
      nodeMap.set(node.id, node);
    }
  });

  if (isNonEmptyString(level.entryNodeId) && !nodeMap.has(level.entryNodeId)) {
    errors.push(`${indexPath}.entryNodeId "${level.entryNodeId}" does not exist in nodes.`);
  }

  // Verify reachability of at least one terminal path (nextNodeId === null) and no dangling links
  for (const node of level.nodes) {
    for (const opt of node.options || []) {
      if (opt.nextNodeId !== null && !nodeMap.has(opt.nextNodeId)) {
        errors.push(
          `${indexPath}.nodes.${node.id}.options.${opt.id}.nextNodeId "${opt.nextNodeId}" does not exist in level nodes.`
        );
      }
    }
  }

  if (nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let hasTerminal = false;
    while (queue.length > 0) {
      const currId = queue.shift();
      if (visited.has(currId)) continue;
      visited.add(currId);
      const currNode = nodeMap.get(currId);
      for (const opt of currNode?.options || []) {
        if (opt.nextNodeId === null) {
          hasTerminal = true;
        } else if (nodeMap.has(opt.nextNodeId) && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
    if (!hasTerminal) {
      errors.push(`${indexPath}: no terminal node (nextNodeId: null) is reachable from entryNodeId.`);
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
  if (!isNonEmptyString(pack.dataVersion)) {
    errors.push('dataVersion is required.');
  }
  if (pack.syntheticOnly !== true) {
    errors.push('pack.syntheticOnly must be true.');
  }
  if (pack.nonClinicalOnly !== true) {
    errors.push('pack.nonClinicalOnly must be true.');
  }
  if (!isValidTextBlock(pack.nonClinicalNotice)) {
    errors.push('pack.nonClinicalNotice is required.');
  }
  if (!isValidTextBlock(pack.nonInferenceNotice)) {
    errors.push('pack.nonInferenceNotice is required.');
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(
      `pack contains sensitive personal data indicators: ${piiFindings
        .map((f) => `${f.path} (${f.reason})`)
        .join(', ')}`
    );
  }

  const sourceIds = new Set();
  if (!pack.sources || typeof pack.sources !== 'object' || Object.keys(pack.sources).length === 0) {
    errors.push('pack.sources must contain at least one source record.');
  } else {
    for (const [key, src] of Object.entries(pack.sources)) {
      const res = validateSourceRecord(src, `pack.sources.${key}`);
      errors.push(...res.errors);
      if (isNonEmptyString(src?.id)) sourceIds.add(src.id);
    }
  }

  if (!Array.isArray(pack.assumptions) || pack.assumptions.length === 0) {
    errors.push('pack.assumptions must contain at least one explicit assumption.');
  } else {
    pack.assumptions.forEach((asm, idx) => {
      const res = validateAssumptionRecord(asm, `pack.assumptions[${idx}]`);
      errors.push(...res.errors);
    });
  }

  if (!pack.scenarios || typeof pack.scenarios !== 'object' || Object.keys(pack.scenarios).length === 0) {
    errors.push('pack.scenarios must contain at least one scenario.');
  } else {
    let availableCount = 0;
    for (const [key, scenario] of Object.entries(pack.scenarios)) {
      const res = validateScenarioConfig(scenario, `pack.scenarios.${key}`);
      errors.push(...res.errors);
      if (scenario?.availability === 'available') {
        availableCount += 1;
        (scenario.verifiedSourceIds || []).forEach((srcId) => {
          if (!sourceIds.has(srcId)) {
            errors.push(`pack.scenarios.${key}.verifiedSourceIds contains unknown source "${srcId}".`);
          }
        });
      }
    }
    if (availableCount === 0) {
      errors.push('pack.scenarios must include at least one available scenario.');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('pack.levels must be a non-empty array.');
  } else {
    const levelIds = new Set();
    pack.levels.forEach((lvl, idx) => {
      const res = validateLevel(lvl, `pack.levels[${idx}]`, sourceIds);
      errors.push(...res.errors);
      if (isNonEmptyString(lvl?.id)) {
        if (levelIds.has(lvl.id)) {
          errors.push(`pack.levels[${idx}].id "${lvl.id}" is duplicated.`);
        }
        levelIds.add(lvl.id);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = OUTBREAK_SIM_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'invalid_payload', errors: ['Saved payload is not an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported saved schemaVersion "${payload.schemaVersion}".`],
    };
  }
  if (expectedSchemaVersion && payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Saved schemaVersion "${payload.schemaVersion}" does not match "${expectedSchemaVersion}".`],
    };
  }
  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Saved dataVersion "${payload.dataVersion}" does not match "${expectedDataVersion}".`],
    };
  }

  const piiFindings = findSensitivePersonalData(payload);
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: ['Saved payload contains disallowed sensitive data fields.'],
    };
  }

  if (!isNonEmptyString(payload.scenarioId)) errors.push('scenarioId is required.');
  if (!Object.values(SIMULATOR_MODES).includes(payload.mode)) errors.push('mode is invalid.');
  if (!isNonEmptyString(payload.currentLevelId)) errors.push('currentLevelId is required.');
  if (!Array.isArray(payload.completedLevelIds)) errors.push('completedLevelIds must be an array.');
  if (!Array.isArray(payload.history)) errors.push('history must be an array.');
  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('metrics object is required.');
  } else {
    for (const dim of COMMUNICATION_DIMENSIONS) {
      const val = payload.metrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`metrics.${dim} must be a number between 0 and 100.`);
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, reason: 'invalid_payload', errors };
  }
  return { valid: true, reason: null, errors: [] };
}

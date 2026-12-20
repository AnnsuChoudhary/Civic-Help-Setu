/**
 * @file civicLanguageDecoderSchema.js
 * @description Reusable schema definitions, validators, synthetic-notice & PII guards,
 * dated official-source provenance evaluators, and plain-language/i18n resolvers
 * for the Civic Language Decoder (#3546).
 */

export const DECODER_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const DECODER_SKILLS = Object.freeze([
  'jargonTranslation',
  'deadlineExtraction',
  'requiredActionMapping',
  'appealRouteVerification',
]);

export const SKILL_META = Object.freeze({
  jargonTranslation: {
    id: 'jargonTranslation',
    label: 'Clause & Jargon Translation',
    plainLabel: 'Turning Legal Words into Plain Words',
    unit: 'score / 100',
  },
  deadlineExtraction: {
    id: 'deadlineExtraction',
    label: 'Deadline & Grace-Window Clarity',
    plainLabel: 'Spotting Exact Due Dates',
    unit: 'score / 100',
  },
  requiredActionMapping: {
    id: 'requiredActionMapping',
    label: 'Required Action & Safe Docs',
    plainLabel: 'Knowing What Action to Take Safely',
    unit: 'score / 100',
  },
  appealRouteVerification: {
    id: 'appealRouteVerification',
    label: 'Appeal Route & Remedy Precision',
    plainLabel: 'Finding the Right Appeal Office',
    unit: 'score / 100',
  },
});

export const DECODER_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  GUIDED_CHALLENGE: 'guided_challenge',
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
  'accurate_decode',
  'partial_decode',
  'misread_notice',
]);

export const STAGE_DOMAINS = Object.freeze([
  'jargon_translation',
  'deadline_extraction',
  'required_action_mapping',
  'appeal_route_verification',
]);

export const CLAUSE_CATEGORIES = Object.freeze([
  'statutory_basis',
  'deadline',
  'required_action',
  'appeal_route',
  'consequence_notice',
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
 * Resolves a text string or `{ standard, plain, i18nKey }` block with Plain Language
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
 * Recursively scans an object or array for sensitive personal data keys or patterns.
 * Ensures no real Aadhaar, PAN, IFSC, bank, UPI, password, or OTP data enters notices or storage.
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
      const nextPath = `${path}.${key}`;
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        findings.push({ path: nextPath, reason: 'sensitive_key' });
      }
      findings.push(...findSensitivePersonalData(nested, nextPath));
    }
  }

  return findings;
}

/**
 * Evaluates whether a dated source reference is verified official, unverified, or stale.
 */
export function evaluateSourceProvenance(
  source,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  if (!source || typeof source !== 'object') {
    return {
      isOfficial: false,
      isVerified: false,
      isUnverified: true,
      isStale: false,
      ageDays: null,
      statusLabel: 'Invalid Source Record',
      flags: ['INVALID_SOURCE'],
    };
  }

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();
  const reviewedTime = isValidIsoDate(source.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : Number.NaN;

  const ageDays = Number.isFinite(reviewedTime) && Number.isFinite(refTime)
    ? Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24))
    : null;

  const isOfficial =
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL && source.official === true;
  const isVerified =
    isOfficial && source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;
  const isUnverified = !isVerified;
  const isStale = ageDays === null || ageDays > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let statusLabel = 'Verified Official Reference';
  if (isUnverified && isStale) {
    statusLabel = 'Unverified & Stale Reference';
  } else if (isUnverified) {
    statusLabel = 'Unverified Community Note';
  } else if (isStale) {
    statusLabel = 'Stale Official Reference (Needs Re-check)';
  }

  return {
    isOfficial,
    isVerified,
    isUnverified,
    isStale,
    ageDays,
    statusLabel,
    flags,
  };
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }

  if (!isNonEmptyString(source.id)) errors.push('Source missing id.');
  if (!isNonEmptyString(source.title)) errors.push(`Source ${source.id || '?'} missing title.`);
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source ${source.id || '?'} missing jurisdiction.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`Source ${source.id || '?'} invalid effectiveDate.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`Source ${source.id || '?'} invalid reviewedAt.`);
  }

  const validSourceTypes = Object.values(SOURCE_TYPES);
  if (!validSourceTypes.includes(source.sourceType)) {
    errors.push(`Source ${source.id || '?'} invalid sourceType.`);
  }

  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`Verified source ${source.id} must set official: true.`);
    }
    if (source.verificationStatus !== VERIFICATION_STATUSES.VERIFIED) {
      errors.push(`Verified source ${source.id} must set verificationStatus: "verified".`);
    }
    if (!isNonEmptyString(source.authorityName)) {
      errors.push(`Verified source ${source.id} missing authorityName.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`Verified source ${source.id} requires an https:// url.`);
    }
  } else if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY) {
    if (source.official !== false) {
      errors.push(`Unverified source ${source.id} must set official: false.`);
    }
    if (source.verificationStatus !== VERIFICATION_STATUSES.UNVERIFIED) {
      errors.push(
        `Unverified source ${source.id} must set verificationStatus: "unverified".`
      );
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateNoticeClause(clause) {
  const errors = [];
  if (!clause || typeof clause !== 'object') {
    return { valid: false, errors: ['Notice clause must be an object.'] };
  }
  if (!isNonEmptyString(clause.id)) errors.push('Clause missing id.');
  if (!isNonEmptyString(clause.label)) errors.push(`Clause ${clause.id || '?'} missing label.`);
  if (!CLAUSE_CATEGORIES.includes(clause.category)) {
    errors.push(`Clause ${clause.id || '?'} invalid category.`);
  }
  if (!isNonEmptyString(clause.bureaucraticText)) {
    errors.push(`Clause ${clause.id || '?'} missing bureaucraticText.`);
  }
  if (!isValidTextBlock(clause.reviewedPlainText)) {
    errors.push(`Clause ${clause.id || '?'} invalid reviewedPlainText.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, sourceMap = {}) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!isNonEmptyString(scenario.id)) errors.push('Scenario missing id.');
  if (!isValidTextBlock(scenario.title)) {
    errors.push(`Scenario ${scenario.id || '?'} missing title.`);
  }
  if (!isValidTextBlock(scenario.summary)) {
    errors.push(`Scenario ${scenario.id || '?'} missing summary.`);
  }
  if (scenario.synthetic !== true) {
    errors.push(`Scenario ${scenario.id || '?'} must set synthetic: true.`);
  }
  if (!isNonEmptyString(scenario.fictionalBadge)) {
    errors.push(`Scenario ${scenario.id || '?'} missing fictionalBadge.`);
  }
  if (scenario.availability !== 'available' && scenario.availability !== 'unavailable') {
    errors.push(`Scenario ${scenario.id || '?'} invalid availability.`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(
        `Unavailable scenario ${scenario.id || '?'} requires unavailableReason.`
      );
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push(`Scenario ${scenario.id || '?'} missing jurisdiction.`);
  }
  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push(`Scenario ${scenario.id || '?'} invalid effectiveDate.`);
  }
  if (!isNonEmptyString(scenario.noticeCode)) {
    errors.push(`Scenario ${scenario.id || '?'} missing noticeCode.`);
  }
  if (!isNonEmptyString(scenario.issuingAuthority)) {
    errors.push(`Scenario ${scenario.id || '?'} missing issuingAuthority.`);
  }

  if (!scenario.baselineSkills || typeof scenario.baselineSkills !== 'object') {
    errors.push(`Scenario ${scenario.id || '?'} missing baselineSkills.`);
  } else {
    for (const skill of DECODER_SKILLS) {
      const val = scenario.baselineSkills[skill];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`Scenario ${scenario.id || '?'} invalid baselineSkills.${skill}.`);
      }
    }
  }

  if (!Array.isArray(scenario.clauses) || scenario.clauses.length < 3) {
    errors.push(`Scenario ${scenario.id || '?'} requires at least 3 notice clauses.`);
  } else {
    const clauseIds = new Set();
    for (const clause of scenario.clauses) {
      const cRes = validateNoticeClause(clause);
      errors.push(...cRes.errors);
      if (clause?.id) {
        if (clauseIds.has(clause.id)) {
          errors.push(`Scenario ${scenario.id} has duplicate clause id ${clause.id}.`);
        }
        clauseIds.add(clause.id);
      }
    }
  }

  if (
    !scenario.reviewedPlainBrief ||
    typeof scenario.reviewedPlainBrief !== 'object' ||
    !isValidTextBlock(scenario.reviewedPlainBrief.summary) ||
    !isValidTextBlock(scenario.reviewedPlainBrief.deadlineSummary) ||
    !isValidTextBlock(scenario.reviewedPlainBrief.requiredActionSummary) ||
    !isValidTextBlock(scenario.reviewedPlainBrief.appealRouteSummary)
  ) {
    errors.push(`Scenario ${scenario.id || '?'} missing complete reviewedPlainBrief.`);
  }

  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push(`Scenario ${scenario.id || '?'} requires verifiedSourceIds.`);
  } else {
    for (const srcId of scenario.verifiedSourceIds) {
      if (!sourceMap[srcId]) {
        errors.push(`Scenario ${scenario.id} references unknown source ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateOption(option, sourceMap = {}, validNodeIds = new Set()) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }

  if (!isNonEmptyString(option.id)) errors.push('Option missing id.');
  if (!isValidTextBlock(option.label)) {
    errors.push(`Option ${option.id || '?'} missing label.`);
  }
  if (!isValidTextBlock(option.decodedAnswerText)) {
    errors.push(`Option ${option.id || '?'} missing decodedAnswerText.`);
  }
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`Option ${option.id || '?'} invalid points.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`Option ${option.id || '?'} invalid outcomeKind.`);
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`Option ${option.id || '?'} missing reasoning.`);
  }

  if (!option.skillDeltas || typeof option.skillDeltas !== 'object') {
    errors.push(`Option ${option.id || '?'} missing skillDeltas.`);
  } else {
    for (const skill of DECODER_SKILLS) {
      const delta = option.skillDeltas[skill];
      if (typeof delta !== 'number' || Number.isNaN(delta)) {
        errors.push(`Option ${option.id || '?'} invalid skillDeltas.${skill}.`);
      }
    }
  }

  if (option.nextNodeId !== null && option.nextNodeId !== undefined) {
    if (!isNonEmptyString(option.nextNodeId) || !validNodeIds.has(option.nextNodeId)) {
      errors.push(`Option ${option.id || '?'} points to unknown nextNodeId.`);
    }
  }

  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`Option ${option.id || '?'} requires non-empty evidenceSourceIds.`);
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!sourceMap[srcId]) {
        errors.push(`Option ${option.id} references unknown source ${srcId}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateNode(node, sourceMap = {}, validNodeIds = new Set()) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }

  if (!isNonEmptyString(node.id)) errors.push('Node missing id.');
  if (!isNonEmptyString(node.clauseId)) {
    errors.push(`Node ${node.id || '?'} missing clauseId.`);
  }
  if (!isValidTextBlock(node.prompt)) {
    errors.push(`Node ${node.id || '?'} missing prompt.`);
  }
  if (!isValidTextBlock(node.preferredEvidenceSummary)) {
    errors.push(`Node ${node.id || '?'} missing preferredEvidenceSummary.`);
  }

  if (
    !node.reviewedPlainComparison ||
    typeof node.reviewedPlainComparison !== 'object' ||
    !isValidTextBlock(node.reviewedPlainComparison.categoryLabel) ||
    !isValidTextBlock(node.reviewedPlainComparison.reviewedPlainExplanation) ||
    !isValidTextBlock(node.reviewedPlainComparison.keyTakeaway) ||
    !isNonEmptyString(node.reviewedPlainComparison.clauseCitation)
  ) {
    errors.push(`Node ${node.id || '?'} missing complete reviewedPlainComparison.`);
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`Node ${node.id || '?'} hints must be an array.`);
    } else {
      for (const hint of node.hints) {
        if (!hint || !isNonEmptyString(hint.id) || !isValidTextBlock(hint.text)) {
          errors.push(`Node ${node.id || '?'} has invalid hint.`);
        }
      }
    }
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`Node ${node.id || '?'} requires at least 2 options.`);
  } else {
    const optionIds = new Set();
    for (const option of node.options) {
      const optResult = validateOption(option, sourceMap, validNodeIds);
      errors.push(...optResult.errors);
      if (option?.id) optionIds.add(option.id);
    }
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`Node ${node.id || '?'} preferredOptionId must match one of its options.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, sourceMap = {}) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }

  if (!isNonEmptyString(level.id)) errors.push('Level missing id.');
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`Level ${level.id || '?'} invalid order.`);
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`Level ${level.id || '?'} invalid domain.`);
  }
  if (!isValidTextBlock(level.title)) errors.push(`Level ${level.id || '?'} missing title.`);
  if (!isValidTextBlock(level.objective)) {
    errors.push(`Level ${level.id || '?'} missing objective.`);
  }
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level ${level.id || '?'} requires at least 1 node.`);
    return { valid: false, errors };
  }

  const nodeIds = new Set(level.nodes.map((n) => n?.id).filter(Boolean));
  if (!isNonEmptyString(level.entryNodeId) || !nodeIds.has(level.entryNodeId)) {
    errors.push(`Level ${level.id || '?'} invalid entryNodeId.`);
  }

  for (const node of level.nodes) {
    const nodeRes = validateNode(node, sourceMap, nodeIds);
    errors.push(...nodeRes.errors);
  }

  // Verify at least one terminal path (nextNodeId === null) is reachable from entryNodeId
  if (nodeIds.has(level.entryNodeId)) {
    const nodeById = Object.fromEntries(level.nodes.map((n) => [n.id, n]));
    const visited = new Set();
    const stack = [level.entryNodeId];
    let canComplete = false;

    while (stack.length > 0) {
      const currentId = stack.pop();
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const currentNode = nodeById[currentId];
      if (!currentNode || !Array.isArray(currentNode.options)) continue;
      for (const opt of currentNode.options) {
        if (opt.nextNodeId === null || opt.nextNodeId === undefined) {
          canComplete = true;
        } else if (!visited.has(opt.nextNodeId)) {
          stack.push(opt.nextNodeId);
        }
      }
    }

    if (!canComplete) {
      errors.push(`Level ${level.id} has no reachable completion path.`);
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
    errors.push(`Unsupported schemaVersion: ${pack.schemaVersion || 'missing'}.`);
  }
  if (!isNonEmptyString(pack.dataVersion)) {
    errors.push('Scenario pack missing dataVersion.');
  }
  if (pack.syntheticOnly !== true) {
    errors.push('Scenario pack must set syntheticOnly: true.');
  }
  if (!isValidTextBlock(pack.educationalDisclaimer)) {
    errors.push('Scenario pack missing educationalDisclaimer.');
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(
      `Scenario pack contains sensitive personal data patterns: ${piiFindings
        .map((f) => `${f.path}:${f.reason}`)
        .join(', ')}`
    );
  }

  if (!pack.sources || typeof pack.sources !== 'object' || Object.keys(pack.sources).length === 0) {
    errors.push('Scenario pack missing sources map.');
    return { valid: false, errors };
  }
  for (const source of Object.values(pack.sources)) {
    const srcRes = validateSourceRecord(source);
    errors.push(...srcRes.errors);
  }

  if (
    !pack.scenarios ||
    typeof pack.scenarios !== 'object' ||
    Object.keys(pack.scenarios).length === 0
  ) {
    errors.push('Scenario pack missing scenarios map.');
  } else {
    let availableCount = 0;
    for (const scenario of Object.values(pack.scenarios)) {
      const scRes = validateScenarioConfig(scenario, pack.sources);
      errors.push(...scRes.errors);
      if (scenario?.availability === 'available') availableCount += 1;
    }
    if (availableCount === 0) {
      errors.push('Scenario pack must include at least one available scenario.');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('Scenario pack missing levels array.');
  } else {
    for (const level of pack.levels) {
      const lvlRes = validateLevel(level, pack.sources);
      errors.push(...lvlRes.errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = DECODER_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'invalid_shape', errors: ['Progress payload invalid.'] };
  }
  if (payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Expected schema ${expectedSchemaVersion}, got ${payload.schemaVersion}.`],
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
      errors: ['Persisted progress contained forbidden personal data patterns.'],
    };
  }

  if (!isNonEmptyString(payload.scenarioId) || !isNonEmptyString(payload.currentLevelId)) {
    return {
      valid: false,
      reason: 'missing_session_fields',
      errors: ['Missing scenarioId or currentLevelId.'],
    };
  }

  if (!payload.skills || typeof payload.skills !== 'object') {
    return {
      valid: false,
      reason: 'missing_skills',
      errors: ['Missing skills object.'],
    };
  }

  return { valid: true, reason: 'ok', errors: [] };
}

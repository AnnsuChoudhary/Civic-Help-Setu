/**
 * @file streetVendorSimulatorSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, and plain-language/i18n text resolvers
 * for the Street Vendor Livelihood Simulator (#3543).
 */

export const VENDOR_SIM_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const PLANNING_DIMENSIONS = Object.freeze([
  'permitCompliance',
  'livelihoodStability',
  'publicSpaceHarmony',
  'evictionProtection',
  'incomeContinuity',
]);

export const DIMENSION_META = Object.freeze({
  permitCompliance: {
    id: 'permitCompliance',
    label: 'Permit & Legal Standing',
    plainLabel: 'Valid Vending Papers',
    unit: 'score / 100',
  },
  livelihoodStability: {
    id: 'livelihoodStability',
    label: 'Livelihood Stability',
    plainLabel: 'Steady Stall & Work Security',
    unit: 'score / 100',
  },
  publicSpaceHarmony: {
    id: 'publicSpaceHarmony',
    label: 'Public Space Harmony',
    plainLabel: 'Clear Walkways & Shared Space',
    unit: 'score / 100',
  },
  evictionProtection: {
    id: 'evictionProtection',
    label: 'Eviction & Seizure Safeguards',
    plainLabel: 'Protection From Sudden Removal',
    unit: 'score / 100',
  },
  incomeContinuity: {
    id: 'incomeContinuity',
    label: 'Income & Stock Continuity',
    plainLabel: 'Protecting Daily Earnings & Stock',
    unit: 'score / 100',
  },
});

export const SIMULATOR_MODES = Object.freeze({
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
  'optimal_balance',
  'tradeoff_caution',
  'livelihood_strain',
]);

export const STAGE_DOMAINS = Object.freeze([
  'vendor_certificates_survey',
  'vending_zones_public_space',
  'permit_renewal_seizure_safeguards',
  'relocation_notice_livelihood',
]);

export const EVIDENCE_CATEGORIES = Object.freeze([
  'survey_slip',
  'certificate',
  'zone_map',
  'fee_receipt',
  'notice',
  'seizure_memo',
  'scheme_brief',
  'livelihood_ledger',
]);

export const STAKEHOLDER_ROLES = Object.freeze([
  'tvc_member',
  'ulb_officer',
  'vendor_union',
  'rwa_commuter',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|(?:^|[_-])otp(?:$|[_-])|otpCode|oneTimePassword|fileData|uploadedDocument|biometric/i;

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
    : NaN;

  const daysSinceReview =
    Number.isFinite(refTime) && Number.isFinite(reviewedTime)
      ? Math.max(0, Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24)))
      : null;

  const isVerifiedOfficial =
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.official === true &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  const isUnverified = !isVerifiedOfficial;
  const isStale = daysSinceReview === null || daysSinceReview > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let displayStatus = 'Verified Official';
  if (isUnverified) {
    displayStatus = 'Unverified Input (Flagged)';
  } else if (isStale) {
    displayStatus = `Stale Official Reference (${daysSinceReview ?? '?'}d since review)`;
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
  if (!isNonEmptyString(source.id)) errors.push('Source id is required.');
  if (!isNonEmptyString(source.title)) errors.push(`Source ${source.id || '?'} title is required.`);
  if (!isNonEmptyString(source.authorityName)) {
    errors.push(`Source ${source.id || '?'} authorityName is required.`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source ${source.id || '?'} jurisdiction is required.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`Source ${source.id || '?'} effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`Source ${source.id || '?'} reviewedAt must be YYYY-MM-DD.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`Source ${source.id || '?'} has invalid sourceType.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`Source ${source.id || '?'} has invalid verificationStatus.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true || source.verificationStatus !== VERIFICATION_STATUSES.VERIFIED) {
      errors.push(`Verified official source ${source.id} must have official:true and verificationStatus:"verified".`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`Verified official source ${source.id} must include an https:// official URL.`);
    }
  }
  if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY) {
    if (source.official !== false || source.verificationStatus !== VERIFICATION_STATUSES.UNVERIFIED) {
      errors.push(`Unverified source ${source.id} must have official:false and verificationStatus:"unverified".`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateStateUlbConfig(config, sourcesMap = {}) {
  const errors = [];
  if (!config || typeof config !== 'object') {
    return { valid: false, errors: ['State/ULB config must be an object.'] };
  }
  if (!isNonEmptyString(config.id)) errors.push('State/ULB id is required.');
  if (!isNonEmptyString(config.stateCode)) errors.push(`ULB ${config.id || '?'} stateCode is required.`);
  if (!isNonEmptyString(config.stateName)) errors.push(`ULB ${config.id || '?'} stateName is required.`);
  if (!isNonEmptyString(config.ulbName)) errors.push(`ULB ${config.id || '?'} ulbName is required.`);
  if (!isValidTextBlock(config.label)) errors.push(`ULB ${config.id || '?'} label is required.`);
  if (!isValidTextBlock(config.summary)) errors.push(`ULB ${config.id || '?'} summary is required.`);
  if (config.synthetic !== true) {
    errors.push(`ULB ${config.id || '?'} must set synthetic:true.`);
  }
  if (!['available', 'unavailable'].includes(config.availability)) {
    errors.push(`ULB ${config.id || '?'} availability must be "available" or "unavailable".`);
  }
  if (config.availability === 'unavailable') {
    if (!isValidTextBlock(config.unavailableReason)) {
      errors.push(`Unavailable ULB ${config.id} must provide unavailableReason.`);
    }
  } else {
    if (!isNonEmptyString(config.jurisdiction)) {
      errors.push(`ULB ${config.id} jurisdiction is required.`);
    }
    if (!isValidIsoDate(config.effectiveDate)) {
      errors.push(`ULB ${config.id} effectiveDate must be YYYY-MM-DD.`);
    }
    if (!config.baselineMetrics || typeof config.baselineMetrics !== 'object') {
      errors.push(`ULB ${config.id} baselineMetrics is required.`);
    } else {
      for (const dim of PLANNING_DIMENSIONS) {
        const val = config.baselineMetrics[dim];
        if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
          errors.push(`ULB ${config.id} baselineMetrics.${dim} must be between 0 and 100.`);
        }
      }
    }
    if (!Array.isArray(config.verifiedSourceIds) || config.verifiedSourceIds.length === 0) {
      errors.push(`ULB ${config.id} must reference at least one verifiedSourceId.`);
    } else {
      for (const srcId of config.verifiedSourceIds) {
        if (!sourcesMap[srcId]) {
          errors.push(`ULB ${config.id} references unknown sourceId ${srcId}.`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateEvidenceItem(item, sourcesMap = {}) {
  const errors = [];
  if (!item || typeof item !== 'object') {
    return { valid: false, errors: ['Evidence item must be an object.'] };
  }
  if (!isNonEmptyString(item.id)) errors.push('Evidence id is required.');
  if (!EVIDENCE_CATEGORIES.includes(item.category)) {
    errors.push(`Evidence ${item.id || '?'} has invalid category.`);
  }
  if (!isValidTextBlock(item.title)) errors.push(`Evidence ${item.id || '?'} title is required.`);
  if (!isValidTextBlock(item.summary)) errors.push(`Evidence ${item.id || '?'} summary is required.`);
  if (!isValidTextBlock(item.clueHighlight)) {
    errors.push(`Evidence ${item.id || '?'} clueHighlight is required.`);
  }
  if (item.synthetic !== true) {
    errors.push(`Evidence ${item.id || '?'} must set synthetic:true.`);
  }
  if (item.linkedSourceId && !sourcesMap[item.linkedSourceId]) {
    errors.push(`Evidence ${item.id || '?'} references unknown source ${item.linkedSourceId}.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateDialogueLine(dialogue) {
  const errors = [];
  if (!dialogue || typeof dialogue !== 'object') {
    return { valid: false, errors: ['Dialogue must be an object.'] };
  }
  if (!isNonEmptyString(dialogue.id)) errors.push('Dialogue id is required.');
  if (!STAKEHOLDER_ROLES.includes(dialogue.speakerRole)) {
    errors.push(`Dialogue ${dialogue.id || '?'} has invalid speakerRole.`);
  }
  if (!isNonEmptyString(dialogue.speakerName)) {
    errors.push(`Dialogue ${dialogue.id || '?'} speakerName is required.`);
  }
  if (!isValidTextBlock(dialogue.stance)) {
    errors.push(`Dialogue ${dialogue.id || '?'} stance is required.`);
  }
  if (!isValidTextBlock(dialogue.line)) {
    errors.push(`Dialogue ${dialogue.id || '?'} line is required.`);
  }
  if (!isValidTextBlock(dialogue.takeaway)) {
    errors.push(`Dialogue ${dialogue.id || '?'} takeaway is required.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (!isNonEmptyString(hint.id)) errors.push('Hint id is required.');
  if (!isValidTextBlock(hint.text)) errors.push(`Hint ${hint.id || '?'} text is required.`);
  return { valid: errors.length === 0, errors };
}

export function validateOption(option, sourcesMap = {}) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }
  if (!isNonEmptyString(option.id)) errors.push('Option id is required.');
  if (!isValidTextBlock(option.label)) errors.push(`Option ${option.id || '?'} label is required.`);
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`Option ${option.id || '?'} points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`Option ${option.id || '?'} has invalid outcomeKind.`);
  }
  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`Option ${option.id || '?'} metricDeltas is required.`);
  } else {
    for (const dim of PLANNING_DIMENSIONS) {
      const delta = option.metricDeltas[dim];
      if (typeof delta !== 'number' || Number.isNaN(delta)) {
        errors.push(`Option ${option.id || '?'} metricDeltas.${dim} must be a number.`);
      }
    }
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`Option ${option.id || '?'} reasoning is required.`);
  }
  if (option.nextNodeId !== null && !isNonEmptyString(option.nextNodeId)) {
    errors.push(`Option ${option.id || '?'} nextNodeId must be a non-empty string or null.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`Option ${option.id || '?'} must list at least one evidenceSourceId.`);
  } else {
    for (const srcId of option.evidenceSourceIds) {
      if (!sourcesMap[srcId]) {
        errors.push(`Option ${option.id || '?'} references unknown source ${srcId}.`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateNode(
  node,
  sourcesMap = {},
  evidenceMap = {},
  dialoguesMap = {}
) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }
  if (!isNonEmptyString(node.id)) errors.push('Node id is required.');
  if (!isValidTextBlock(node.title)) errors.push(`Node ${node.id || '?'} title is required.`);
  if (!isValidTextBlock(node.prompt)) errors.push(`Node ${node.id || '?'} prompt is required.`);

  if (node.evidenceIds !== undefined) {
    if (!Array.isArray(node.evidenceIds)) {
      errors.push(`Node ${node.id || '?'} evidenceIds must be an array.`);
    } else {
      for (const evId of node.evidenceIds) {
        if (!evidenceMap[evId]) {
          errors.push(`Node ${node.id || '?'} references unknown evidenceId ${evId}.`);
        }
      }
    }
  }

  if (node.dialogueIds !== undefined) {
    if (!Array.isArray(node.dialogueIds)) {
      errors.push(`Node ${node.id || '?'} dialogueIds must be an array.`);
    } else {
      for (const dId of node.dialogueIds) {
        if (!dialoguesMap[dId]) {
          errors.push(`Node ${node.id || '?'} references unknown dialogueId ${dId}.`);
        }
      }
    }
  }

  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`Node ${node.id || '?'} hints must be an array.`);
    } else {
      for (const hint of node.hints) {
        errors.push(...validateHint(hint).errors);
      }
    }
  }

  if (node.isTerminal) {
    return { valid: errors.length === 0, errors };
  }

  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`Decision node ${node.id || '?'} must have at least 2 options.`);
  } else {
    const optionIds = new Set();
    for (const opt of node.options) {
      if (optionIds.has(opt.id)) {
        errors.push(`Duplicate option id ${opt.id} in node ${node.id}.`);
      }
      optionIds.add(opt.id);
      errors.push(...validateOption(opt, sourcesMap).errors);
    }
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`Node ${node.id || '?'} preferredOptionId must match one of its options.`);
    }
  }

  if (!isValidTextBlock(node.preferredEvidenceSummary)) {
    errors.push(`Node ${node.id || '?'} preferredEvidenceSummary is required.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(
  level,
  sourcesMap = {},
  evidenceMap = {},
  dialoguesMap = {}
) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }
  if (!isNonEmptyString(level.id)) errors.push('Level id is required.');
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`Level ${level.id || '?'} order must be >= 1.`);
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`Level ${level.id || '?'} has invalid domain.`);
  }
  if (!isValidTextBlock(level.title)) errors.push(`Level ${level.id || '?'} title is required.`);
  if (!isValidTextBlock(level.objective)) {
    errors.push(`Level ${level.id || '?'} objective is required.`);
  }
  if (!isNonEmptyString(level.entryNodeId)) {
    errors.push(`Level ${level.id || '?'} entryNodeId is required.`);
  }
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level ${level.id || '?'} must contain at least one node.`);
    return { valid: false, errors };
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node id ${node.id} in level ${level.id}.`);
    }
    nodeMap.set(node.id, node);
    errors.push(...validateNode(node, sourcesMap, evidenceMap, dialoguesMap).errors);
  }

  if (!nodeMap.has(level.entryNodeId)) {
    errors.push(`Level ${level.id} entryNodeId ${level.entryNodeId} does not exist in nodes.`);
  } else {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let reachesTerminalOrNull = false;

    while (queue.length > 0) {
      const currId = queue.shift();
      if (visited.has(currId)) continue;
      visited.add(currId);
      const currNode = nodeMap.get(currId);
      if (!currNode) continue;

      if (currNode.isTerminal) {
        reachesTerminalOrNull = true;
        continue;
      }

      for (const opt of currNode.options || []) {
        if (opt.nextNodeId === null) {
          reachesTerminalOrNull = true;
        } else if (!nodeMap.has(opt.nextNodeId)) {
          errors.push(
            `Level ${level.id} option ${opt.id} points to missing node ${opt.nextNodeId}.`
          );
        } else if (!visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }

    if (!reachesTerminalOrNull) {
      errors.push(`Level ${level.id} must have a reachable terminal or stage-exit path.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }
  if (!isNonEmptyString(pack.id)) errors.push('Pack id is required.');
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion ${pack.schemaVersion}.`);
  }
  if (!isNonEmptyString(pack.dataVersion)) errors.push('Pack dataVersion is required.');
  if (pack.syntheticOnly !== true) errors.push('Pack must set syntheticOnly:true.');
  if (!isValidTextBlock(pack.disclaimerNotice)) {
    errors.push('Pack disclaimerNotice is required.');
  }

  const sensitiveFindings = findSensitivePersonalData(pack);
  if (sensitiveFindings.length > 0) {
    errors.push(
      `Pack contains prohibited sensitive data pattern at ${sensitiveFindings[0].path}.`
    );
  }

  const sourcesMap = pack.sources || {};
  const sourceEntries = Object.values(sourcesMap);
  if (sourceEntries.length === 0) {
    errors.push('Pack must define at least one source.');
  } else {
    for (const source of sourceEntries) {
      errors.push(...validateSourceRecord(source).errors);
    }
  }

  const evidenceMap = pack.evidenceItems || {};
  const evidenceEntries = Object.values(evidenceMap);
  if (evidenceEntries.length === 0) {
    errors.push('Pack must define at least one evidence item.');
  } else {
    for (const ev of evidenceEntries) {
      errors.push(...validateEvidenceItem(ev, sourcesMap).errors);
    }
  }

  const dialoguesMap = pack.dialogues || {};
  const dialogueEntries = Object.values(dialoguesMap);
  if (dialogueEntries.length === 0) {
    errors.push('Pack must define at least one stakeholder dialogue.');
  } else {
    for (const dlg of dialogueEntries) {
      errors.push(...validateDialogueLine(dlg).errors);
    }
  }

  const ulbConfigs = Object.values(pack.ulbConfigs || {});
  if (ulbConfigs.length === 0) {
    errors.push('Pack must define at least one State/ULB configuration.');
  } else {
    let availableCount = 0;
    for (const cfg of ulbConfigs) {
      errors.push(...validateStateUlbConfig(cfg, sourcesMap).errors);
      if (cfg.availability === 'available') availableCount += 1;
    }
    if (availableCount === 0) {
      errors.push('Pack must define at least one available State/ULB configuration.');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('Pack must define at least one level.');
  } else {
    const levelIds = new Set();
    for (const level of pack.levels) {
      if (levelIds.has(level.id)) {
        errors.push(`Duplicate level id ${level.id}.`);
      }
      levelIds.add(level.id);
      errors.push(...validateLevel(level, sourcesMap, evidenceMap, dialoguesMap).errors);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  snapshot,
  { expectedSchemaVersion = VENDOR_SIM_SCHEMA_VERSION, expectedDataVersion = null } = {}
) {
  const errors = [];
  if (!snapshot || typeof snapshot !== 'object') {
    return { valid: false, reason: 'invalid_shape', errors: ['Snapshot must be an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(snapshot.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported schemaVersion ${snapshot.schemaVersion}.`],
    };
  }
  if (expectedSchemaVersion && snapshot.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Expected schemaVersion ${expectedSchemaVersion}, got ${snapshot.schemaVersion}.`],
    };
  }
  if (expectedDataVersion && snapshot.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Expected dataVersion ${expectedDataVersion}, got ${snapshot.dataVersion}.`],
    };
  }

  const sensitiveFindings = findSensitivePersonalData(snapshot);
  if (sensitiveFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: [`Sensitive pattern detected at ${sensitiveFindings[0].path}.`],
    };
  }

  if (!isNonEmptyString(snapshot.ulbConfigId)) errors.push('ulbConfigId is required.');
  if (!isNonEmptyString(snapshot.currentLevelId)) errors.push('currentLevelId is required.');
  if (!isNonEmptyString(snapshot.currentNodeId)) errors.push('currentNodeId is required.');
  if (!Array.isArray(snapshot.completedLevelIds)) errors.push('completedLevelIds must be an array.');
  if (!Array.isArray(snapshot.history)) errors.push('history must be an array.');
  if (!Array.isArray(snapshot.gatheredEvidenceIds)) {
    errors.push('gatheredEvidenceIds must be an array.');
  }
  if (!Array.isArray(snapshot.inspectedDialogueIds)) {
    errors.push('inspectedDialogueIds must be an array.');
  }
  if (typeof snapshot.score !== 'number' || Number.isNaN(snapshot.score) || snapshot.score < 0) {
    errors.push('score must be a non-negative number.');
  }
  if (!snapshot.metrics || typeof snapshot.metrics !== 'object') {
    errors.push('metrics object is required.');
  } else {
    for (const dim of PLANNING_DIMENSIONS) {
      const val = snapshot.metrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`metrics.${dim} must be a number between 0 and 100.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_shape',
    errors,
  };
}

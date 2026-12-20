/**
 * @file municipalContractSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, and plain-language/i18n text resolvers
 * for the Municipal Contract Monitor: Detect Delays and Scope Changes (#3547).
 */

export const CONTRACT_MONITOR_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const MONITOR_DIMENSIONS = Object.freeze([
  'estimateAlignment',
  'milestoneAccuracy',
  'scopeDiscipline',
  'paymentIntegrity',
  'evidenceNeutrality',
]);

export const DIMENSION_META = Object.freeze({
  estimateAlignment: {
    id: 'estimateAlignment',
    label: 'Estimate & Rate Alignment',
    plainLabel: 'Costs Match Official Rates',
    unit: 'score / 100',
  },
  milestoneAccuracy: {
    id: 'milestoneAccuracy',
    label: 'Milestone & Delay Verification',
    plainLabel: 'Work Matches Schedule',
    unit: 'score / 100',
  },
  scopeDiscipline: {
    id: 'scopeDiscipline',
    label: 'Change-Order & Scope Control',
    plainLabel: 'Extra Work Properly Approved',
    unit: 'score / 100',
  },
  paymentIntegrity: {
    id: 'paymentIntegrity',
    label: 'Payment & Measurement Parity',
    plainLabel: 'Payments Match Measured Work',
    unit: 'score / 100',
  },
  evidenceNeutrality: {
    id: 'evidenceNeutrality',
    label: 'Evidence-Backed Neutrality',
    plainLabel: 'Fair, Document-Backed Follow-Up',
    unit: 'score / 100',
  },
});

export const ANOMALY_CATEGORIES = Object.freeze({
  ESTIMATE_VARIANCE: 'estimate_variance',
  SCHEDULE_SLIPPAGE: 'schedule_slippage',
  UNAPPROVED_CHANGE_ORDER: 'unapproved_change_order',
  SITE_REPORT_GAP: 'site_report_gap',
  PAYMENT_MISMATCH: 'payment_mismatch',
});

export const ANOMALY_CATEGORY_LABELS = Object.freeze({
  estimate_variance: 'Estimate / Rate Variance',
  schedule_slippage: 'Unexplained Schedule Delay',
  unapproved_change_order: 'Scope / Change-Order Deviation',
  site_report_gap: 'Site Report / Quality Gap',
  payment_mismatch: 'Payment vs. Measurement Mismatch',
});

export const SIMULATOR_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  CHALLENGE_REFLECTION: 'challenge_reflection',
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
  'strong_evidence',
  'needs_verification',
  'unverified_premise',
]);

export const STAGE_DOMAINS = Object.freeze([
  'estimates_baseline',
  'milestones_site_reports',
  'change_orders_payments',
  'evidence_followup',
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
    for (const [key, val] of Object.entries(value)) {
      const nextPath = `${path}.${key}`;
      if (SENSITIVE_KEY_PATTERN.test(key) && val !== null && val !== undefined && val !== '') {
        findings.push({ path: nextPath, reason: 'sensitive_key' });
      }
      findings.push(...findSensitivePersonalData(val, nextPath));
    }
  }

  return findings;
}

/**
 * Evaluates a source reference's dated provenance and verification status.
 * Unverified or stale sources are always flagged explicitly.
 */
export function evaluateSourceProvenance(
  source,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  if (!source || typeof source !== 'object') {
    return {
      isVerified: false,
      isUnverified: true,
      isStale: true,
      daysSinceVerified: null,
      statusLabel: 'UNVERIFIED',
      warningReason: 'Missing source provenance metadata.',
    };
  }

  const isVerifiedSource =
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();

  const verifiedDate = isValidIsoDate(source.lastVerifiedAt)
    ? new Date(`${source.lastVerifiedAt}T00:00:00Z`).getTime()
    : NaN;

  const thresholdDays =
    typeof source.staleAfterDays === 'number' && source.staleAfterDays > 0
      ? source.staleAfterDays
      : staleAfterDays;

  let daysSinceVerified = null;
  let isStale = true;

  if (!Number.isNaN(verifiedDate) && !Number.isNaN(refTime)) {
    daysSinceVerified = Math.max(0, Math.floor((refTime - verifiedDate) / (1000 * 60 * 60 * 24)));
    isStale = daysSinceVerified > thresholdDays;
  }

  if (!isVerifiedSource) {
    return {
      isVerified: false,
      isUnverified: true,
      isStale,
      daysSinceVerified,
      statusLabel: 'UNVERIFIED',
      warningReason:
        source.unverifiedReason ||
        'Unverified reference: not confirmed against an official procurement or municipal circular.',
    };
  }

  if (isStale) {
    return {
      isVerified: true,
      isUnverified: false,
      isStale: true,
      daysSinceVerified,
      statusLabel: 'STALE',
      warningReason: `Last verified ${daysSinceVerified ?? '?'} days ago (exceeds ${thresholdDays}-day review window).`,
    };
  }

  return {
    isVerified: true,
    isUnverified: false,
    isStale: false,
    daysSinceVerified,
    statusLabel: 'VERIFIED',
    warningReason: null,
  };
}

export function validateSourceReference(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return ['Source reference must be an object.'];
  }
  if (!isNonEmptyString(source.id)) errors.push('Source missing id.');
  if (!isNonEmptyString(source.title)) errors.push(`Source ${source.id || '?'} missing title.`);
  if (!isNonEmptyString(source.authority)) errors.push(`Source ${source.id || '?'} missing authority.`);
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source ${source.id || '?'} missing jurisdiction.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`Source ${source.id || '?'} has invalid effectiveDate (expected YYYY-MM-DD).`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`Source ${source.id || '?'} has invalid sourceType.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`Source ${source.id || '?'} has invalid verificationStatus.`);
  }
  if (
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED
  ) {
    if (!isNonEmptyString(source.url)) {
      errors.push(`Verified source ${source.id} missing url.`);
    }
    if (!isValidIsoDate(source.lastVerifiedAt)) {
      errors.push(`Verified source ${source.id} missing valid lastVerifiedAt.`);
    }
  }
  return errors;
}

export function validateAssumptionRecord(assumption) {
  const errors = [];
  if (!assumption || typeof assumption !== 'object') {
    return ['Assumption must be an object.'];
  }
  if (!isNonEmptyString(assumption.id)) errors.push('Assumption missing id.');
  if (!isValidTextBlock(assumption.parameter)) {
    errors.push(`Assumption ${assumption.id || '?'} missing parameter.`);
  }
  if (!isNonEmptyString(assumption.assumedValue)) {
    errors.push(`Assumption ${assumption.id || '?'} missing assumedValue.`);
  }
  if (!isNonEmptyString(assumption.unit)) {
    errors.push(`Assumption ${assumption.id || '?'} missing unit.`);
  }
  if (!isValidTextBlock(assumption.rationale)) {
    errors.push(`Assumption ${assumption.id || '?'} missing rationale.`);
  }
  if (assumption.isForecast !== false) {
    errors.push(`Assumption ${assumption.id || '?'} must explicitly declare isForecast: false.`);
  }
  return errors;
}

export function validateContractLedger(ledger, scenarioId = '?') {
  const errors = [];
  if (!ledger || typeof ledger !== 'object') {
    return [`Scenario ${scenarioId} missing contractLedger.`];
  }

  const requiredSections = [
    'estimates',
    'milestones',
    'changeOrders',
    'siteReports',
    'paymentReleases',
    'anomalySignals',
  ];

  for (const section of requiredSections) {
    if (!Array.isArray(ledger[section]) || ledger[section].length === 0) {
      errors.push(`Scenario ${scenarioId} contractLedger.${section} must be a non-empty array.`);
    }
  }

  if (Array.isArray(ledger.estimates)) {
    for (const item of ledger.estimates) {
      if (!isNonEmptyString(item?.id) || !isNonEmptyString(item?.item)) {
        errors.push(`Scenario ${scenarioId} has invalid estimate row.`);
      }
      if (typeof item?.sanctionedInr !== 'number' || typeof item?.billedOrQuotedInr !== 'number') {
        errors.push(`Scenario ${scenarioId} estimate ${item?.id || '?'} missing numeric INR amounts.`);
      }
    }
  }

  if (Array.isArray(ledger.milestones)) {
    for (const ms of ledger.milestones) {
      if (!isNonEmptyString(ms?.id) || !isNonEmptyString(ms?.title)) {
        errors.push(`Scenario ${scenarioId} has invalid milestone row.`);
      }
      if (!isValidIsoDate(ms?.plannedDate) || !isNonEmptyString(ms?.actualOrProjected)) {
        errors.push(`Scenario ${scenarioId} milestone ${ms?.id || '?'} missing plannedDate/actualOrProjected.`);
      }
    }
  }

  if (Array.isArray(ledger.changeOrders)) {
    for (const co of ledger.changeOrders) {
      if (!isNonEmptyString(co?.id) || !isNonEmptyString(co?.description) || !isNonEmptyString(co?.approvalStatus)) {
        errors.push(`Scenario ${scenarioId} has invalid changeOrder row.`);
      }
    }
  }

  if (Array.isArray(ledger.siteReports)) {
    for (const sr of ledger.siteReports) {
      if (!isNonEmptyString(sr?.id) || !isValidIsoDate(sr?.reportDate) || !isNonEmptyString(sr?.finding)) {
        errors.push(`Scenario ${scenarioId} has invalid siteReport row.`);
      }
    }
  }

  if (Array.isArray(ledger.paymentReleases)) {
    for (const pay of ledger.paymentReleases) {
      if (!isNonEmptyString(pay?.id) || !isNonEmptyString(pay?.billLabel) || typeof pay?.amountInr !== 'number') {
        errors.push(`Scenario ${scenarioId} has invalid paymentRelease row.`);
      }
    }
  }

  if (Array.isArray(ledger.anomalySignals)) {
    for (const sig of ledger.anomalySignals) {
      if (!isNonEmptyString(sig?.id) || !Object.values(ANOMALY_CATEGORIES).includes(sig?.category)) {
        errors.push(`Scenario ${scenarioId} has invalid anomalySignal ${sig?.id || '?'}.`);
      }
      if (!isValidTextBlock(sig?.summary)) {
        errors.push(`Scenario ${scenarioId} anomalySignal ${sig?.id || '?'} missing summary.`);
      }
    }
  }

  return errors;
}

export function validateScenarioConfig(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return ['Scenario must be an object.'];
  }
  if (!isNonEmptyString(scenario.id)) errors.push('Scenario missing id.');
  if (!isNonEmptyString(scenario.label)) errors.push(`Scenario ${scenario.id || '?'} missing label.`);
  if (scenario.synthetic !== true) {
    errors.push(`Scenario ${scenario.id || '?'} must explicitly mark synthetic: true.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`Scenario ${scenario.id || '?'} must declare availability ("available" | "unavailable").`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`Unavailable scenario ${scenario.id || '?'} must provide unavailableReason.`);
    }
    return errors;
  }

  if (!isNonEmptyString(scenario.jurisdiction)) {
    errors.push(`Scenario ${scenario.id} missing jurisdiction.`);
  }
  if (!isValidIsoDate(scenario.effectiveDate)) {
    errors.push(`Scenario ${scenario.id} missing valid effectiveDate.`);
  }
  if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
    errors.push(`Scenario ${scenario.id} missing baselineMetrics.`);
  } else {
    for (const dim of MONITOR_DIMENSIONS) {
      const val = scenario.baselineMetrics[dim];
      if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
        errors.push(`Scenario ${scenario.id} baselineMetrics.${dim} must be a number in 0..100.`);
      }
    }
  }
  if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
    errors.push(`Scenario ${scenario.id} must link at least one verifiedSourceIds entry.`);
  }
  if (!isNonEmptyString(scenario.contractCode) || !isNonEmptyString(scenario.sanctionedBudgetLabel)) {
    errors.push(`Scenario ${scenario.id} missing contractCode or sanctionedBudgetLabel.`);
  }
  errors.push(...validateContractLedger(scenario.contractLedger, scenario.id));

  return errors;
}

export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') return ['Hint must be an object.'];
  if (!isNonEmptyString(hint.id)) errors.push('Hint missing id.');
  if (!isValidTextBlock(hint.text)) errors.push(`Hint ${hint.id || '?'} missing text.`);
  return errors;
}

export function validateOption(option) {
  const errors = [];
  if (!option || typeof option !== 'object') return ['Option must be an object.'];
  if (!isNonEmptyString(option.id)) errors.push('Option missing id.');
  if (!isValidTextBlock(option.label)) errors.push(`Option ${option.id || '?'} missing label.`);
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`Option ${option.id || '?'} missing reasoning.`);
  }
  if (!isValidTextBlock(option.preferredEvidence)) {
    errors.push(`Option ${option.id || '?'} missing preferredEvidence.`);
  }
  if (typeof option.isPreferred !== 'boolean') {
    errors.push(`Option ${option.id || '?'} must declare boolean isPreferred.`);
  }
  if (typeof option.scoreDelta !== 'number' || Number.isNaN(option.scoreDelta)) {
    errors.push(`Option ${option.id || '?'} missing numeric scoreDelta.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`Option ${option.id || '?'} has invalid outcomeKind.`);
  }
  if (!option.dimensionDeltas || typeof option.dimensionDeltas !== 'object') {
    errors.push(`Option ${option.id || '?'} missing dimensionDeltas.`);
  } else {
    for (const dim of MONITOR_DIMENSIONS) {
      if (typeof option.dimensionDeltas[dim] !== 'number') {
        errors.push(`Option ${option.id} dimensionDeltas.${dim} must be a number.`);
      }
    }
  }
  return errors;
}

export function validateLevel(level) {
  const errors = [];
  if (!level || typeof level !== 'object') return ['Level must be an object.'];
  if (!isNonEmptyString(level.id)) errors.push('Level missing id.');
  if (typeof level.order !== 'number' || level.order < 1) {
    errors.push(`Level ${level.id || '?'} missing positive order.`);
  }
  if (!STAGE_DOMAINS.includes(level.domain)) {
    errors.push(`Level ${level.id || '?'} has invalid domain.`);
  }
  if (!isValidTextBlock(level.title)) errors.push(`Level ${level.id || '?'} missing title.`);
  if (!isValidTextBlock(level.objective)) errors.push(`Level ${level.id || '?'} missing objective.`);
  if (!isNonEmptyString(level.entryNodeId)) {
    errors.push(`Level ${level.id || '?'} missing entryNodeId.`);
  }
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level ${level.id || '?'} must have at least one node.`);
    return errors;
  }

  const nodeMap = new Map();
  for (const node of level.nodes) {
    if (!isNonEmptyString(node?.id)) {
      errors.push(`Level ${level.id} contains node missing id.`);
    } else if (nodeMap.has(node.id)) {
      errors.push(`Level ${level.id} has duplicate node id ${node.id}.`);
    } else {
      nodeMap.set(node.id, node);
    }
  }

  if (!nodeMap.has(level.entryNodeId)) {
    errors.push(`Level ${level.id} entryNodeId "${level.entryNodeId}" not found in nodes.`);
  }

  for (const node of level.nodes) {
    if (!isValidTextBlock(node.prompt)) {
      errors.push(`Node ${node.id} in level ${level.id} missing prompt.`);
    }
    if (!node.isTerminal) {
      if (!Array.isArray(node.options) || node.options.length < 2) {
        errors.push(`Decision node ${node.id} in level ${level.id} must have >= 2 options.`);
      } else {
        const preferredCount = node.options.filter((o) => o?.isPreferred === true).length;
        if (preferredCount !== 1) {
          errors.push(`Decision node ${node.id} in level ${level.id} must have exactly 1 preferred option.`);
        }
        for (const opt of node.options) {
          errors.push(...validateOption(opt));
          if (opt?.nextNodeId && !nodeMap.has(opt.nextNodeId)) {
            errors.push(
              `Option ${opt.id} in node ${node.id} points to missing nextNodeId "${opt.nextNodeId}".`
            );
          }
        }
      }
      if (node.hints !== undefined) {
        if (!Array.isArray(node.hints)) {
          errors.push(`Node ${node.id} hints must be an array.`);
        } else {
          node.hints.forEach((h) => errors.push(...validateHint(h)));
        }
      }
    }
  }

  // Verify reachability of at least one terminal/end state from entryNodeId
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
        } else if (!visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      }
    }
    if (!reachesEnd) {
      errors.push(`Level ${level.id} cannot reach any terminal/completion state from entryNodeId.`);
    }
  }

  return errors;
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }
  if (!isNonEmptyString(pack.id)) errors.push('Pack missing id.');
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(
      `Unsupported schemaVersion "${pack.schemaVersion}". Supported: ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}`
    );
  }
  if (!isNonEmptyString(pack.dataVersion)) errors.push('Pack missing dataVersion.');
  if (pack.syntheticOnly !== true) errors.push('Pack must explicitly declare syntheticOnly: true.');
  if (!isValidTextBlock(pack.nonForecastNotice)) {
    errors.push('Pack missing nonForecastNotice.');
  }

  if (!Array.isArray(pack.sources) || pack.sources.length === 0) {
    errors.push('Pack must provide non-empty sources list.');
  } else {
    pack.sources.forEach((src) => errors.push(...validateSourceReference(src)));
  }

  if (!Array.isArray(pack.assumptions) || pack.assumptions.length === 0) {
    errors.push('Pack must provide explicit modeling assumptions.');
  } else {
    pack.assumptions.forEach((a) => errors.push(...validateAssumptionRecord(a)));
  }

  const scenarioMap = pack.scenarios && typeof pack.scenarios === 'object' ? pack.scenarios : null;
  if (!scenarioMap || Object.keys(scenarioMap).length === 0) {
    errors.push('Pack must include at least one scenario.');
  } else {
    const scenarios = Object.values(scenarioMap);
    scenarios.forEach((s) => errors.push(...validateScenarioConfig(s)));
    if (!scenarios.some((s) => s?.availability === 'available')) {
      errors.push('Pack must include at least one scenario with availability: "available".');
    }
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('Pack must include at least one level.');
  } else {
    pack.levels.forEach((lvl) => errors.push(...validateLevel(lvl)));
  }

  const piiFindings = findSensitivePersonalData(pack, 'pack');
  if (piiFindings.length > 0) {
    errors.push(
      `Pack contains disallowed sensitive personal data patterns: ${piiFindings
        .map((f) => `${f.path} (${f.reason})`)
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
  {
    expectedSchemaVersion = CONTRACT_MONITOR_SCHEMA_VERSION,
    expectedDataVersion = null,
  } = {}
) {
  if (!progress || typeof progress !== 'object') {
    return { valid: false, reason: 'malformed_payload', errors: ['Progress payload must be an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(progress.schemaVersion)) {
    return {
      valid: false,
      reason: 'unsupported_schema_version',
      errors: [`Unsupported persisted schemaVersion: ${progress.schemaVersion}`],
    };
  }
  if (expectedSchemaVersion && progress.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Schema mismatch: expected ${expectedSchemaVersion}, got ${progress.schemaVersion}`],
    };
  }
  if (expectedDataVersion && progress.dataVersion !== expectedDataVersion) {
    return {
      valid: false,
      reason: 'data_version_mismatch',
      errors: [`Data version mismatch: expected ${expectedDataVersion}, got ${progress.dataVersion}`],
    };
  }

  const errors = [];
  if (!isNonEmptyString(progress.scenarioId)) errors.push('Missing scenarioId.');
  if (!isNonEmptyString(progress.currentLevelId)) errors.push('Missing currentLevelId.');
  if (!isNonEmptyString(progress.currentNodeId)) errors.push('Missing currentNodeId.');
  if (!Array.isArray(progress.history)) errors.push('Missing history array.');
  if (!Array.isArray(progress.completedLevelIds)) errors.push('Missing completedLevelIds array.');
  if (!Array.isArray(progress.flaggedAnomalyIds)) errors.push('Missing flaggedAnomalyIds array.');
  if (!progress.metrics || typeof progress.metrics !== 'object') {
    errors.push('Missing metrics object.');
  } else {
    for (const dim of MONITOR_DIMENSIONS) {
      if (typeof progress.metrics[dim] !== 'number' || Number.isNaN(progress.metrics[dim])) {
        errors.push(`Invalid persisted metric ${dim}.`);
      }
    }
  }

  const piiFindings = findSensitivePersonalData(progress, 'progress');
  if (piiFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_detected',
      errors: piiFindings.map((f) => `${f.path}: ${f.reason}`),
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_structure',
    errors,
  };
}

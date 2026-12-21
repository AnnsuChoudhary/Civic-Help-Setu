/**
 * @file cyberSafetySchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, mock-screen validators, and plain-language/i18n
 * text resolvers for the Civic Cyber-Safety Escape Room (#3539).
 */

export const CYBER_ESCAPE_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const DEFENSE_DIMENSIONS = Object.freeze([
  'phishingDefense',
  'otpHygiene',
  'urlVerification',
  'impersonationResistance',
  'safeReporting',
]);

export const DIMENSION_META = Object.freeze({
  phishingDefense: {
    id: 'phishingDefense',
    label: 'Phishing Detection',
    plainLabel: 'Spotting Fake Urgent Messages',
    unit: 'score / 100',
  },
  otpHygiene: {
    id: 'otpHygiene',
    label: 'OTP & Credential Hygiene',
    plainLabel: 'Never Sharing Codes or Passwords',
    unit: 'score / 100',
  },
  urlVerification: {
    id: 'urlVerification',
    label: 'Portal & Domain Verification',
    plainLabel: 'Checking Real .gov.in Websites',
    unit: 'score / 100',
  },
  impersonationResistance: {
    id: 'impersonationResistance',
    label: 'Impersonation Defense',
    plainLabel: 'Spotting Fake Officers & Helplines',
    unit: 'score / 100',
  },
  safeReporting: {
    id: 'safeReporting',
    label: 'Safe Reporting & Containment',
    plainLabel: 'Reporting Fraud & Locking Access',
    unit: 'score / 100',
  },
});

export const ROOM_DOMAINS = Object.freeze([
  'phishing',
  'otp_theft',
  'fake_portals',
  'impersonation',
  'safe_reporting',
]);

export const ESCAPE_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  GUIDED_CHALLENGE: 'guided_challenge',
});

export const MOCK_SCREEN_KINDS = Object.freeze([
  'mock_sms',
  'mock_portal',
  'mock_call_transcript',
  'mock_chat',
  'mock_report_checklist',
]);

export const SOURCE_TYPES = Object.freeze({
  VERIFIED_OFFICIAL: 'verified_official',
  UNVERIFIED_COMMUNITY: 'unverified_community',
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
});

export const OUTCOME_KINDS = Object.freeze([
  'safe_containment',
  'caution_exposure',
  'compromise_risk',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|userPassword|realPassword|passcode|otpCode|pinCode|cvv|fileData|uploadedDocument|biometric/i;

const SENSITIVE_VALUE_PATTERNS = [
  { label: 'aadhaar_pattern', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'ifsc_pattern', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'pan_pattern', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  {
    label: 'upi_pattern',
    regex: /\b[a-zA-Z0-9._-]{3,}@(okicici|okhdfcbank|oksbi|ybl|paytm|upi)\b/i,
  },
  {
    label: 'jwt_pattern',
    regex: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/,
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
 * Resolves a string or `{ standard, plain, i18nKey }` block using Plain Language Mode
 * and LanguageContext translation lookup.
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
    const translated = t(key, fallback);
    if (isNonEmptyString(translated)) return translated;
  }

  return fallback;
}

/**
 * Deeply inspects data structures for disallowed PII or credential fields/patterns.
 * Ensures the escape room never stores or transmits real Aadhaar, bank, password, or OTP data.
 */
export function findSensitivePersonalData(value, path = 'root') {
  const findings = [];
  if (value === null || value === undefined) return findings;

  if (typeof value === 'string') {
    for (const pattern of SENSITIVE_VALUE_PATTERNS) {
      if (pattern.regex.test(value)) {
        findings.push({ path, kind: pattern.label });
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
      if (SENSITIVE_KEY_PATTERN.test(key) && val !== undefined && val !== null && val !== '') {
        findings.push({ path: `${path}.${key}`, kind: 'forbidden_sensitive_key' });
      }
      findings.push(...findSensitivePersonalData(val, `${path}.${key}`));
    }
  }

  return findings;
}

/**
 * Evaluates a source record's verification status and staleness against referenceDate.
 */
export function evaluateSourceProvenance(
  source,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS
) {
  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();

  const reviewedTime = isValidIsoDate(source?.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : NaN;

  const ageDays = Number.isFinite(reviewedTime) && Number.isFinite(refTime)
    ? Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24))
    : null;

  const isVerifiedOfficial =
    source?.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source?.official === true &&
    source?.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  const isUnverified = !isVerifiedOfficial;
  const isStale = ageDays === null || ageDays > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  return {
    isVerifiedOfficial,
    isUnverified,
    isStale,
    ageDays,
    staleAfterDays,
    flags,
    badgeStatus: isUnverified ? 'unverified' : isStale ? 'stale' : 'verified',
  };
}

export function validateSourceRecord(source, indexLabel = 'source') {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: [`${indexLabel} must be an object.`] };
  }
  if (!isNonEmptyString(source.id)) errors.push(`${indexLabel}.id is required.`);
  if (!isNonEmptyString(source.title)) errors.push(`${indexLabel}.title is required.`);
  if (!isNonEmptyString(source.authorityName)) {
    errors.push(`${indexLabel}.authorityName is required.`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`${indexLabel}.jurisdiction is required.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`${indexLabel}.effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`${indexLabel}.reviewedAt must be YYYY-MM-DD.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`${indexLabel}.sourceType is invalid.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`${indexLabel}.verificationStatus is invalid.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`${indexLabel} verified_official must set official: true.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`${indexLabel} verified_official must provide an https:// URL.`);
    }
  }
  if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY && source.official === true) {
    errors.push(`${indexLabel} unverified_community cannot set official: true.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateMockScreen(screen, label = 'mockScreen') {
  const errors = [];
  if (!screen || typeof screen !== 'object') {
    return { valid: false, errors: [`${label} must be an object.`] };
  }
  if (!isNonEmptyString(screen.id)) errors.push(`${label}.id is required.`);
  if (!MOCK_SCREEN_KINDS.includes(screen.kind)) {
    errors.push(`${label}.kind must be one of ${MOCK_SCREEN_KINDS.join(', ')}.`);
  }
  if (screen.syntheticOnly !== true) {
    errors.push(`${label}.syntheticOnly must be true.`);
  }
  if (screen.collectsPersonalData !== false) {
    errors.push(`${label}.collectsPersonalData must be false.`);
  }
  if (!isValidTextBlock(screen.title)) {
    errors.push(`${label}.title is required.`);
  }
  if (!isNonEmptyString(screen.headerLine)) {
    errors.push(`${label}.headerLine is required.`);
  }
  if (!Array.isArray(screen.lines) || screen.lines.length === 0) {
    errors.push(`${label}.lines must be a non-empty array.`);
  } else {
    screen.lines.forEach((line, idx) => {
      if (!isValidTextBlock(line)) {
        errors.push(`${label}.lines[${idx}] must be a valid text block.`);
      }
    });
  }
  if (screen.clues !== undefined) {
    if (!Array.isArray(screen.clues)) {
      errors.push(`${label}.clues must be an array.`);
    } else {
      screen.clues.forEach((clue, idx) => {
        if (!isNonEmptyString(clue?.id)) errors.push(`${label}.clues[${idx}].id is required.`);
        if (!isValidTextBlock(clue?.label)) {
          errors.push(`${label}.clues[${idx}].label is required.`);
        }
        if (!isValidTextBlock(clue?.finding)) {
          errors.push(`${label}.clues[${idx}].finding is required.`);
        }
      });
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioConfig(scenario, sourceIds = new Set(), label = 'scenario') {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: [`${label} must be an object.`] };
  }
  if (!isNonEmptyString(scenario.id)) errors.push(`${label}.id is required.`);
  if (scenario.synthetic !== true) errors.push(`${label}.synthetic must be true.`);
  if (!isValidTextBlock(scenario.title)) errors.push(`${label}.title is required.`);
  if (!isValidTextBlock(scenario.summary)) errors.push(`${label}.summary is required.`);
  if (!isNonEmptyString(scenario.fictionalAccountAlias)) {
    errors.push(`${label}.fictionalAccountAlias is required.`);
  }
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`${label}.availability must be "available" or "unavailable".`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`${label}.unavailableReason is required when unavailable.`);
    }
  } else {
    if (!isNonEmptyString(scenario.jurisdiction)) {
      errors.push(`${label}.jurisdiction is required.`);
    }
    if (!isValidIsoDate(scenario.effectiveDate)) {
      errors.push(`${label}.effectiveDate must be YYYY-MM-DD.`);
    }
    if (!scenario.baselineMetrics || typeof scenario.baselineMetrics !== 'object') {
      errors.push(`${label}.baselineMetrics is required.`);
    } else {
      for (const dim of DEFENSE_DIMENSIONS) {
        const val = scenario.baselineMetrics[dim];
        if (typeof val !== 'number' || Number.isNaN(val) || val < 0 || val > 100) {
          errors.push(`${label}.baselineMetrics.${dim} must be a number 0..100.`);
        }
      }
    }
    if (!Array.isArray(scenario.verifiedSourceIds) || scenario.verifiedSourceIds.length === 0) {
      errors.push(`${label}.verifiedSourceIds must be non-empty.`);
    } else {
      for (const sid of scenario.verifiedSourceIds) {
        if (sourceIds.size > 0 && !sourceIds.has(sid)) {
          errors.push(`${label}.verifiedSourceIds references unknown source "${sid}".`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateOption(option, sourceIds = new Set(), label = 'option') {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: [`${label} must be an object.`] };
  }
  if (!isNonEmptyString(option.id)) errors.push(`${label}.id is required.`);
  if (!isValidTextBlock(option.label)) errors.push(`${label}.label is required.`);
  if (typeof option.points !== 'number' || Number.isNaN(option.points) || option.points < 0) {
    errors.push(`${label}.points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`${label}.outcomeKind must be one of ${OUTCOME_KINDS.join(', ')}.`);
  }
  if (!option.metricDeltas || typeof option.metricDeltas !== 'object') {
    errors.push(`${label}.metricDeltas is required.`);
  } else {
    for (const dim of DEFENSE_DIMENSIONS) {
      const delta = option.metricDeltas[dim];
      if (typeof delta !== 'number' || Number.isNaN(delta)) {
        errors.push(`${label}.metricDeltas.${dim} must be a number.`);
      }
    }
  }
  if (!isValidTextBlock(option.reasoning)) {
    errors.push(`${label}.reasoning is required.`);
  }
  if (option.nextNodeId !== null && !isNonEmptyString(option.nextNodeId)) {
    errors.push(`${label}.nextNodeId must be a non-empty string or null.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`${label}.evidenceSourceIds must be non-empty.`);
  } else {
    for (const sid of option.evidenceSourceIds) {
      if (sourceIds.size > 0 && !sourceIds.has(sid)) {
        errors.push(`${label}.evidenceSourceIds references unknown source "${sid}".`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateNode(node, sourceIds = new Set(), label = 'node') {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: [`${label} must be an object.`] };
  }
  if (!isNonEmptyString(node.id)) errors.push(`${label}.id is required.`);
  if (!isValidTextBlock(node.prompt)) errors.push(`${label}.prompt is required.`);
  if (node.mockScreen !== undefined && node.mockScreen !== null) {
    errors.push(...validateMockScreen(node.mockScreen, `${label}.mockScreen`).errors);
  }
  if (node.hints !== undefined) {
    if (!Array.isArray(node.hints)) {
      errors.push(`${label}.hints must be an array.`);
    } else {
      node.hints.forEach((hint, idx) => {
        if (!isNonEmptyString(hint?.id)) errors.push(`${label}.hints[${idx}].id is required.`);
        if (!isValidTextBlock(hint?.text)) {
          errors.push(`${label}.hints[${idx}].text is required.`);
        }
      });
    }
  }
  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`${label}.options must have at least 2 options.`);
  } else {
    const optionIds = new Set();
    node.options.forEach((opt, idx) => {
      if (opt?.id) optionIds.add(opt.id);
      errors.push(...validateOption(opt, sourceIds, `${label}.options[${idx}]`).errors);
    });
    if (!isNonEmptyString(node.preferredOptionId) || !optionIds.has(node.preferredOptionId)) {
      errors.push(`${label}.preferredOptionId must reference one of node.options.`);
    }
  }
  if (!isValidTextBlock(node.preferredEvidenceSummary)) {
    errors.push(`${label}.preferredEvidenceSummary is required.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateRoom(room, sourceIds = new Set(), label = 'room') {
  const errors = [];
  if (!room || typeof room !== 'object') {
    return { valid: false, errors: [`${label} must be an object.`] };
  }
  if (!isNonEmptyString(room.id)) errors.push(`${label}.id is required.`);
  if (typeof room.order !== 'number' || room.order < 1) {
    errors.push(`${label}.order must be >= 1.`);
  }
  if (!ROOM_DOMAINS.includes(room.domain)) {
    errors.push(`${label}.domain must be one of ${ROOM_DOMAINS.join(', ')}.`);
  }
  if (!isValidTextBlock(room.title)) errors.push(`${label}.title is required.`);
  if (!isValidTextBlock(room.objective)) errors.push(`${label}.objective is required.`);
  if (!Array.isArray(room.nodes) || room.nodes.length === 0) {
    errors.push(`${label}.nodes must be a non-empty array.`);
    return { valid: false, errors };
  }

  const nodeMap = new Map();
  room.nodes.forEach((node, idx) => {
    if (node?.id) nodeMap.set(node.id, node);
    errors.push(...validateNode(node, sourceIds, `${label}.nodes[${idx}]`).errors);
  });

  if (!isNonEmptyString(room.entryNodeId) || !nodeMap.has(room.entryNodeId)) {
    errors.push(`${label}.entryNodeId must exist in room.nodes.`);
  } else {
    const visited = new Set();
    const stack = [room.entryNodeId];
    let reachesExit = false;

    while (stack.length > 0) {
      const currId = stack.pop();
      if (visited.has(currId)) continue;
      visited.add(currId);
      const curr = nodeMap.get(currId);
      if (!curr) continue;
      for (const opt of curr.options || []) {
        if (opt.nextNodeId === null) {
          reachesExit = true;
        } else if (nodeMap.has(opt.nextNodeId)) {
          stack.push(opt.nextNodeId);
        } else {
          errors.push(`${label} option "${opt.id}" points to missing node "${opt.nextNodeId}".`);
        }
      }
    }

    if (!reachesExit) {
      errors.push(`${label} has no reachable exit path (nextNodeId: null).`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'], sensitiveFindings: [] };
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

  const sourceIds = new Set();
  if (!Array.isArray(pack.sources) || pack.sources.length === 0) {
    errors.push('pack.sources must be a non-empty array.');
  } else {
    pack.sources.forEach((src, idx) => {
      if (src?.id) sourceIds.add(src.id);
      errors.push(...validateSourceRecord(src, `pack.sources[${idx}]`).errors);
    });
  }

  const scenarioEntries = Object.values(pack.scenarios || {});
  if (scenarioEntries.length === 0) {
    errors.push('pack.scenarios must contain at least one scenario.');
  } else {
    let availableCount = 0;
    scenarioEntries.forEach((sc, idx) => {
      if (sc?.availability === 'available') availableCount += 1;
      errors.push(...validateScenarioConfig(sc, sourceIds, `pack.scenarios[${idx}]`).errors);
    });
    if (availableCount === 0) {
      errors.push('pack.scenarios must contain at least one available scenario.');
    }
  }

  if (!Array.isArray(pack.rooms) || pack.rooms.length === 0) {
    errors.push('pack.rooms must be a non-empty array.');
  } else {
    const roomIds = new Set();
    pack.rooms.forEach((room, idx) => {
      if (room?.id) {
        if (roomIds.has(room.id)) {
          errors.push(`Duplicate room id "${room.id}".`);
        }
        roomIds.add(room.id);
      }
      errors.push(...validateRoom(room, sourceIds, `pack.rooms[${idx}]`).errors);
    });
  }

  const sensitiveFindings = findSensitivePersonalData(pack);
  if (sensitiveFindings.length > 0) {
    errors.push(`Disallowed sensitive personal data pattern found (${sensitiveFindings.length}).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    sensitiveFindings,
  };
}

export function validatePersistedProgress(
  payload,
  { expectedSchemaVersion = CYBER_ESCAPE_SCHEMA_VERSION } = {}
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'corrupt_payload', errors: ['Payload is not an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [`Unsupported schemaVersion "${payload.schemaVersion}".`],
    };
  }
  if (payload.schemaVersion !== expectedSchemaVersion) {
    return {
      valid: false,
      reason: 'schema_mismatch',
      errors: [
        `Expected schemaVersion "${expectedSchemaVersion}", received "${payload.schemaVersion}".`,
      ],
    };
  }
  if (!isNonEmptyString(payload.dataVersion)) {
    errors.push('dataVersion is required.');
  }
  if (!isNonEmptyString(payload.scenarioId)) {
    errors.push('scenarioId is required.');
  }
  if (!Object.values(ESCAPE_MODES).includes(payload.mode)) {
    errors.push('mode is invalid.');
  }
  if (!payload.metrics || typeof payload.metrics !== 'object') {
    errors.push('metrics object is required.');
  }
  if (!Array.isArray(payload.history)) {
    errors.push('history array is required.');
  }
  if (!Array.isArray(payload.completedRoomIds)) {
    errors.push('completedRoomIds array is required.');
  }
  const sensitiveFindings = findSensitivePersonalData(payload);
  if (sensitiveFindings.length > 0) {
    return {
      valid: false,
      reason: 'sensitive_data_rejected',
      errors: ['Persisted progress contains disallowed sensitive data.'],
      sensitiveFindings,
    };
  }

  return {
    valid: errors.length === 0,
    reason: errors.length === 0 ? 'ok' : 'invalid_shape',
    errors,
  };
}

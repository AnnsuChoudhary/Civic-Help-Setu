/**
 * Reusable schemas and validators for the Public Works Site Diary Investigator (#3552).
 *
 * Enforces:
 * - Deterministic schema & data versioning
 * - Strict separation between verified official/measurement records and unverified claims
 * - Jurisdiction, effectiveDate, and reviewedAt provenance metadata
 * - Non-sensitive synthetic scenario enforcement (no Aadhaar, bank details, passwords, OTPs)
 * - Untimed, non-competitive, non-inference scoring rubric invariants
 */

export const SITE_DIARY_SCHEMA_VERSION = '1.0.0';
export const SITE_DIARY_DATA_VERSION = '2026.12.1';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const STALE_REVIEW_THRESHOLD_DAYS = 180;

export const EVIDENCE_KINDS = Object.freeze([
  'dated_photo',
  'measurement_sheet',
  'contractor_update',
  'citizen_observation',
]);

export const SOURCE_TYPES = Object.freeze([
  'official_record',
  'measurement_sheet',
  'contractor_update',
  'citizen_observation',
]);

export const VERIFICATION_STATUSES = Object.freeze(['verified', 'unverified']);

export const OUTCOME_KINDS = Object.freeze([
  'verified_finding',
  'cautious_verification',
  'unsupported_allegation_risk',
  'missed_gap',
]);

export const LEVEL_DOMAINS = Object.freeze([
  'photo_diary_crosscheck',
  'measurement_book_audit',
  'citizen_observation_corroboration',
  'chronology_synthesis',
]);

export const INVESTIGATOR_MODES = Object.freeze([
  'guided_practice',
  'self_check_practice',
]);

export const WORKSITE_AVAILABILITIES = Object.freeze(['available', 'unavailable']);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_KEY_RE =
  /^(aadhaar|aadhar|bankAccount|accountNumber|ifsc|password|passcode|otp|upiId|panNumber|fileData|documentUpload|biometric)$/i;

const SENSITIVE_VALUE_PATTERNS = [
  { label: 'aadhaar_pattern', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'ifsc_pattern', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'pan_pattern', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { label: 'upi_pattern', regex: /\b[\w.-]{3,}@(okaxis|okicici|oksbi|okhdfcbank|ybl|paytm|upi)\b/i },
];

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isIsoDate(value) {
  if (!isNonEmptyString(value) || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTextBlock(value) {
  if (isNonEmptyString(value)) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return isNonEmptyString(value.standard);
}

/**
 * Resolves standard vs plain-language vs localized text blocks safely.
 */
export function resolveTextVariant(block, isPlainLanguage = false, t = null) {
  if (typeof block === 'string') return block;
  if (!block || typeof block !== 'object') return '';

  const fallback =
    isPlainLanguage && isNonEmptyString(block.plain)
      ? block.plain
      : block.standard || block.plain || '';

  if (typeof t === 'function') {
    const key =
      isPlainLanguage && isNonEmptyString(block.i18nPlainKey)
        ? block.i18nPlainKey
        : block.i18nKey;
    if (isNonEmptyString(key)) {
      const translated = t(key, fallback);
      if (isNonEmptyString(translated) && translated !== key) {
        return translated;
      }
    }
  }

  return fallback;
}

/**
 * Recursively scans an object/value for prohibited PII or sensitive credential fields.
 */
export function findSensitivePersonalData(value, path = 'root', findings = []) {
  if (value === null || value === undefined) return findings;

  if (typeof value === 'string') {
    for (const pattern of SENSITIVE_VALUE_PATTERNS) {
      if (pattern.regex.test(value)) {
        findings.push(`${path}:${pattern.label}`);
      }
    }
    return findings;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      findSensitivePersonalData(item, `${path}[${index}]`, findings);
    });
    return findings;
  }

  if (typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(key) && entry !== null && entry !== undefined && entry !== '') {
        findings.push(`${path}.${key}:prohibited_key`);
      }
      findSensitivePersonalData(entry, `${path}.${key}`, findings);
    }
  }

  return findings;
}

export function validateSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }

  if (!isNonEmptyString(source.id)) errors.push('Source.id is required.');
  if (!isTextBlock(source.title)) errors.push(`Source(${source.id || 'unknown'}).title is required.`);
  if (!SOURCE_TYPES.includes(source.sourceType)) {
    errors.push(`Source(${source.id || 'unknown'}).sourceType must be one of ${SOURCE_TYPES.join(', ')}.`);
  }
  if (typeof source.official !== 'boolean') {
    errors.push(`Source(${source.id || 'unknown'}).official must be a boolean.`);
  }
  if (!VERIFICATION_STATUSES.includes(source.verificationStatus)) {
    errors.push(`Source(${source.id || 'unknown'}).verificationStatus must be verified or unverified.`);
  }
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source(${source.id || 'unknown'}).jurisdiction is required.`);
  }
  if (!isIsoDate(source.effectiveDate)) {
    errors.push(`Source(${source.id || 'unknown'}).effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isIsoDate(source.reviewedAt)) {
    errors.push(`Source(${source.id || 'unknown'}).reviewedAt must be YYYY-MM-DD.`);
  }
  if (!isNonEmptyString(source.authorityName)) {
    errors.push(`Source(${source.id || 'unknown'}).authorityName is required.`);
  }

  if (source.sourceType === 'official_record' || source.sourceType === 'measurement_sheet') {
    if (!source.official || source.verificationStatus !== 'verified') {
      errors.push(`Source(${source.id || 'unknown'}) official/measurement records must be official=true and verificationStatus="verified".`);
    }
    if (isNonEmptyString(source.url) && !source.url.startsWith('https://')) {
      errors.push(`Source(${source.id || 'unknown'}).url must use https://.`);
    }
  }

  if (source.sourceType === 'citizen_observation' || source.sourceType === 'contractor_update') {
    if (source.official || source.verificationStatus !== 'unverified') {
      errors.push(`Source(${source.id || 'unknown'}) field/contractor claims must be marked official=false and verificationStatus="unverified" unless corroborated.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function evaluateSourceProvenance(source, referenceDate = new Date()) {
  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate || Date.now()).getTime();
  const reviewedTime = isIsoDate(source?.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : Number.NaN;

  const daysSinceReview = Number.isNaN(reviewedTime)
    ? Infinity
    : Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24));

  const isStale = daysSinceReview > STALE_REVIEW_THRESHOLD_DAYS;
  const isUnverified = !source?.official || source?.verificationStatus !== 'verified';

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let statusLabel = 'Verified & Current';
  if (isUnverified && isStale) statusLabel = 'Unverified & Stale Review';
  else if (isUnverified) statusLabel = 'Unverified Field/Claim Material';
  else if (isStale) statusLabel = 'Stale Official Review (>180d)';

  return {
    sourceId: source?.id || null,
    isStale,
    isUnverified,
    daysSinceReview,
    flags,
    statusLabel,
  };
}

export function validateEvidenceItem(item, sourceIds = new Set()) {
  const errors = [];
  if (!item || typeof item !== 'object') {
    return { valid: false, errors: ['Evidence item must be an object.'] };
  }

  if (!isNonEmptyString(item.id)) errors.push('EvidenceItem.id is required.');
  if (!EVIDENCE_KINDS.includes(item.kind)) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).kind must be one of ${EVIDENCE_KINDS.join(', ')}.`);
  }
  if (!isIsoDate(item.date)) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).date must be YYYY-MM-DD.`);
  }
  if (!isTextBlock(item.title)) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).title is required.`);
  }
  if (!isTextBlock(item.summary)) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).summary is required.`);
  }
  if (!isNonEmptyString(item.sourceId) || (sourceIds.size > 0 && !sourceIds.has(item.sourceId))) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).sourceId must reference a valid source.`);
  }
  if (item.syntheticLabel !== true) {
    errors.push(`EvidenceItem(${item.id || 'unknown'}).syntheticLabel must be true.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateChronologyEvent(event, evidenceIds = new Set()) {
  const errors = [];
  if (!event || typeof event !== 'object') {
    return { valid: false, errors: ['ChronologyEvent must be an object.'] };
  }
  if (!isNonEmptyString(event.id)) errors.push('ChronologyEvent.id is required.');
  if (!Number.isInteger(event.expectedOrder) || event.expectedOrder < 1) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).expectedOrder must be a positive integer.`);
  }
  if (!isIsoDate(event.date)) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).date must be YYYY-MM-DD.`);
  }
  if (!isTextBlock(event.title)) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).title is required.`);
  }
  if (!isTextBlock(event.promiseClaim)) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).promiseClaim is required.`);
  }
  if (!isTextBlock(event.fieldReality)) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).fieldReality is required.`);
  }
  if (!isNonEmptyString(event.evidenceItemId) || (evidenceIds.size > 0 && !evidenceIds.has(event.evidenceItemId))) {
    errors.push(`ChronologyEvent(${event.id || 'unknown'}).evidenceItemId must reference a valid evidence item.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateWorksiteConfig(config, sourceIds = new Set()) {
  const errors = [];
  if (!config || typeof config !== 'object') {
    return { valid: false, errors: ['Worksite config must be an object.'] };
  }

  if (!isNonEmptyString(config.worksiteCode)) errors.push('Worksite.worksiteCode is required.');
  if (!isTextBlock(config.worksiteLabel)) errors.push('Worksite.worksiteLabel is required.');
  if (!WORKSITE_AVAILABILITIES.includes(config.availability)) {
    errors.push(`Worksite(${config.worksiteCode || 'unknown'}).availability must be available or unavailable.`);
  }
  if (!isNonEmptyString(config.jurisdiction)) {
    errors.push(`Worksite(${config.worksiteCode || 'unknown'}).jurisdiction is required.`);
  }
  if (!isNonEmptyString(config.syntheticCaseRef)) {
    errors.push(`Worksite(${config.worksiteCode || 'unknown'}).syntheticCaseRef is required.`);
  }

  if (config.availability === 'available') {
    if (!isIsoDate(config.effectiveDate)) {
      errors.push(`Worksite(${config.worksiteCode}).effectiveDate must be YYYY-MM-DD.`);
    }
    if (!isNonEmptyString(config.authorityName)) {
      errors.push(`Worksite(${config.worksiteCode}).authorityName is required.`);
    }
    if (!Array.isArray(config.verifiedSourceIds) || config.verifiedSourceIds.length === 0) {
      errors.push(`Worksite(${config.worksiteCode}).verifiedSourceIds must be non-empty.`);
    } else if (sourceIds.size > 0) {
      config.verifiedSourceIds.forEach((id) => {
        if (!sourceIds.has(id)) {
          errors.push(`Worksite(${config.worksiteCode}) references unknown source ${id}.`);
        }
      });
    }
  } else if (config.availability === 'unavailable') {
    if (!isTextBlock(config.unavailableReason)) {
      errors.push(`Worksite(${config.worksiteCode}).unavailableReason is required when unavailable.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScoringRubric(rubric) {
  const errors = [];
  if (!rubric || typeof rubric !== 'object') {
    return { valid: false, errors: ['scoringRubric must be an object.'] };
  }
  if (!isNonEmptyString(rubric.rubricId)) errors.push('scoringRubric.rubricId is required.');
  if (!isNonEmptyString(rubric.version)) errors.push('scoringRubric.version is required.');
  if (typeof rubric.maxPointsPerDecision !== 'number' || rubric.maxPointsPerDecision <= 0) {
    errors.push('scoringRubric.maxPointsPerDecision must be > 0.');
  }
  if (rubric.hintPenalty !== 0) {
    errors.push('scoringRubric.hintPenalty must be 0 (hints never deduct points).');
  }
  if (rubric.timed !== false) {
    errors.push('scoringRubric.timed must be false (practice is always untimed).');
  }
  if (rubric.competitiveRanking !== false) {
    errors.push('scoringRubric.competitiveRanking must be false.');
  }
  if (rubric.nonInferencePolicy !== true) {
    errors.push('scoringRubric.nonInferencePolicy must be true.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (!isNonEmptyString(hint.id)) errors.push('Hint.id is required.');
  if (!isTextBlock(hint.text)) errors.push(`Hint(${hint.id || 'unknown'}).text is required.`);
  return { valid: errors.length === 0, errors };
}

export function validateOption(option, nodeIds = new Set(), sourceIds = new Set(), evidenceIds = new Set()) {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: ['Option must be an object.'] };
  }
  if (!isNonEmptyString(option.id)) errors.push('Option.id is required.');
  if (!isTextBlock(option.label)) errors.push(`Option(${option.id || 'unknown'}).label is required.`);
  if (typeof option.points !== 'number' || option.points < 0 || Number.isNaN(option.points)) {
    errors.push(`Option(${option.id || 'unknown'}).points must be a non-negative number.`);
  }
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`Option(${option.id || 'unknown'}).outcomeKind must be one of ${OUTCOME_KINDS.join(', ')}.`);
  }
  if (option.nextNodeId !== null && (!isNonEmptyString(option.nextNodeId) || (nodeIds.size > 0 && !nodeIds.has(option.nextNodeId)))) {
    errors.push(`Option(${option.id || 'unknown'}).nextNodeId must be null or reference a valid node in the level.`);
  }
  if (!isTextBlock(option.reasoning)) {
    errors.push(`Option(${option.id || 'unknown'}).reasoning is required.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`Option(${option.id || 'unknown'}).evidenceSourceIds must be non-empty.`);
  } else if (sourceIds.size > 0) {
    option.evidenceSourceIds.forEach((srcId) => {
      if (!sourceIds.has(srcId)) {
        errors.push(`Option(${option.id || 'unknown'}) references unknown sourceId ${srcId}.`);
      }
    });
  }
  if (Array.isArray(option.evidenceItemIds) && evidenceIds.size > 0) {
    option.evidenceItemIds.forEach((evId) => {
      if (!evidenceIds.has(evId)) {
        errors.push(`Option(${option.id || 'unknown'}) references unknown evidenceItemId ${evId}.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateNode(node, nodeIds = new Set(), sourceIds = new Set(), evidenceIds = new Set()) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['Node must be an object.'] };
  }
  if (!isNonEmptyString(node.id)) errors.push('Node.id is required.');

  if (node.isTerminal) {
    if (!isTextBlock(node.summary)) {
      errors.push(`Terminal Node(${node.id || 'unknown'}).summary is required.`);
    }
    return { valid: errors.length === 0, errors };
  }

  if (!isTextBlock(node.prompt)) {
    errors.push(`Decision Node(${node.id || 'unknown'}).prompt is required.`);
  }
  if (Array.isArray(node.evidenceItemIds) && evidenceIds.size > 0) {
    node.evidenceItemIds.forEach((evId) => {
      if (!evidenceIds.has(evId)) {
        errors.push(`Node(${node.id || 'unknown'}) references unknown evidenceItemId ${evId}.`);
      }
    });
  }
  if (Array.isArray(node.hints)) {
    node.hints.forEach((hint) => {
      const res = validateHint(hint);
      if (!res.valid) errors.push(...res.errors);
    });
  }
  if (!Array.isArray(node.options) || node.options.length < 2) {
    errors.push(`Decision Node(${node.id || 'unknown'}) must have at least 2 options.`);
  } else {
    node.options.forEach((opt) => {
      const res = validateOption(opt, nodeIds, sourceIds, evidenceIds);
      if (!res.valid) errors.push(...res.errors);
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateLevel(level, sourceIds = new Set(), evidenceIds = new Set()) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level must be an object.'] };
  }

  if (!isNonEmptyString(level.id)) errors.push('Level.id is required.');
  if (!Number.isInteger(level.order) || level.order < 1) {
    errors.push(`Level(${level.id || 'unknown'}).order must be a positive integer.`);
  }
  if (!LEVEL_DOMAINS.includes(level.domain)) {
    errors.push(`Level(${level.id || 'unknown'}).domain must be one of ${LEVEL_DOMAINS.join(', ')}.`);
  }
  if (!isTextBlock(level.title)) errors.push(`Level(${level.id || 'unknown'}).title is required.`);
  if (!isTextBlock(level.summary)) errors.push(`Level(${level.id || 'unknown'}).summary is required.`);
  if (!Array.isArray(level.nodes) || level.nodes.length === 0) {
    errors.push(`Level(${level.id || 'unknown'}).nodes must be non-empty.`);
    return { valid: false, errors };
  }

  const nodeIds = new Set(level.nodes.map((n) => n?.id).filter(Boolean));
  if (!isNonEmptyString(level.entryNodeId) || !nodeIds.has(level.entryNodeId)) {
    errors.push(`Level(${level.id || 'unknown'}).entryNodeId must exist in level.nodes.`);
  }

  if (Array.isArray(level.chronologyEvents) && level.chronologyEvents.length > 0) {
    level.chronologyEvents.forEach((ev) => {
      const res = validateChronologyEvent(ev, evidenceIds);
      if (!res.valid) errors.push(...res.errors);
    });
  }

  const nodeMap = new Map();
  level.nodes.forEach((node) => {
    if (node?.id) nodeMap.set(node.id, node);
    const res = validateNode(node, nodeIds, sourceIds, evidenceIds);
    if (!res.valid) errors.push(...res.errors);
  });

  // Verify reachability to at least one terminal node from entryNodeId
  if (nodeMap.has(level.entryNodeId)) {
    const visited = new Set();
    const queue = [level.entryNodeId];
    let foundTerminal = false;
    while (queue.length > 0) {
      const curId = queue.shift();
      if (visited.has(curId)) continue;
      visited.add(curId);
      const curNode = nodeMap.get(curId);
      if (!curNode) continue;
      if (curNode.isTerminal) {
        foundTerminal = true;
        continue;
      }
      (curNode.options || []).forEach((opt) => {
        if (opt.nextNodeId && !visited.has(opt.nextNodeId)) {
          queue.push(opt.nextNodeId);
        }
      });
    }
    if (!foundTerminal) {
      errors.push(`Level(${level.id || 'unknown'}) has no reachable terminal node from entryNodeId.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['ScenarioPack must be an object.'] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion: ${pack.schemaVersion || 'missing'}.`);
  }
  if (!isNonEmptyString(pack.dataVersion)) {
    errors.push('ScenarioPack.dataVersion is required.');
  }
  if (!isNonEmptyString(pack.packId)) {
    errors.push('ScenarioPack.packId is required.');
  }
  if (!isTextBlock(pack.title)) {
    errors.push('ScenarioPack.title is required.');
  }
  if (pack.isSynthetic !== true) {
    errors.push('ScenarioPack.isSynthetic must be true (synthetic scenarios by default).');
  }

  const rubricRes = validateScoringRubric(pack.scoringRubric);
  if (!rubricRes.valid) errors.push(...rubricRes.errors);

  if (!Array.isArray(pack.sources) || pack.sources.length === 0) {
    errors.push('ScenarioPack.sources must be non-empty.');
  }
  const sourceIds = new Set();
  (pack.sources || []).forEach((src) => {
    const res = validateSource(src);
    if (!res.valid) errors.push(...res.errors);
    if (src?.id) sourceIds.add(src.id);
  });

  if (!Array.isArray(pack.evidenceItems) || pack.evidenceItems.length === 0) {
    errors.push('ScenarioPack.evidenceItems must be non-empty.');
  }
  const evidenceIds = new Set();
  (pack.evidenceItems || []).forEach((ev) => {
    const res = validateEvidenceItem(ev, sourceIds);
    if (!res.valid) errors.push(...res.errors);
    if (ev?.id) evidenceIds.add(ev.id);
  });

  if (!Array.isArray(pack.worksites) || pack.worksites.length === 0) {
    errors.push('ScenarioPack.worksites must be non-empty.');
  } else {
    pack.worksites.forEach((ws) => {
      const res = validateWorksiteConfig(ws, sourceIds);
      if (!res.valid) errors.push(...res.errors);
    });
  }

  if (!Array.isArray(pack.levels) || pack.levels.length === 0) {
    errors.push('ScenarioPack.levels must be non-empty.');
  } else {
    pack.levels.forEach((lvl) => {
      const res = validateLevel(lvl, sourceIds, evidenceIds);
      if (!res.valid) errors.push(...res.errors);
    });
  }

  const piiFindings = findSensitivePersonalData(pack);
  if (piiFindings.length > 0) {
    errors.push(`Prohibited personal/sensitive data detected: ${piiFindings.join(', ')}`);
  }

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(
  payload,
  expectedSchemaVersion = SITE_DIARY_SCHEMA_VERSION,
  expectedDataVersion = SITE_DIARY_DATA_VERSION
) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Persisted progress must be an object.'] };
  }
  if (payload.consentGranted !== true) {
    errors.push('Explicit consentGranted=true is required for persisted progress.');
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    errors.push(`Unsupported persisted schemaVersion: ${payload.schemaVersion || 'missing'}.`);
  }
  if (payload.schemaVersion !== expectedSchemaVersion) {
    errors.push(`Persisted schemaVersion mismatch (${payload.schemaVersion} !== ${expectedSchemaVersion}).`);
  }
  if (payload.dataVersion !== expectedDataVersion) {
    errors.push(`Persisted dataVersion mismatch (${payload.dataVersion} !== ${expectedDataVersion}).`);
  }
  if (!payload.session || typeof payload.session !== 'object') {
    errors.push('Persisted progress requires session state.');
  } else {
    if (!isNonEmptyString(payload.session.packId)) errors.push('session.packId is required.');
    if (!Number.isInteger(payload.session.currentLevelIndex) || payload.session.currentLevelIndex < 0) {
      errors.push('session.currentLevelIndex must be >= 0.');
    }
    if (!Array.isArray(payload.session.decisions)) {
      errors.push('session.decisions must be an array.');
    }
  }

  const piiFindings = findSensitivePersonalData(payload);
  if (piiFindings.length > 0) {
    errors.push(`Prohibited personal/sensitive data in persisted progress: ${piiFindings.join(', ')}`);
  }

  return { valid: errors.length === 0, errors };
}

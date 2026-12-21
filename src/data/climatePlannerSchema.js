/**
 * @file climatePlannerSchema.js
 * @description Reusable schema definitions, validators, synthetic-data & PII guards,
 * dated official-source provenance checks, localised adapter validation, and
 * plain-language / i18n text resolvers for the Climate Adaptation Town Planner (#3534).
 */

export const CLIMATE_PLANNER_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 180;

export const INTERVENTION_TYPES = Object.freeze([
  'shade',
  'drainage',
  'water_point',
  'accessible_route',
  'cooling_space',
]);

export const INTERVENTION_TYPE_META = Object.freeze({
  shade: {
    id: 'shade',
    label: 'Shade Canopy & Pergola',
    plainLabel: 'Shade Trees & Shelters',
  },
  drainage: {
    id: 'drainage',
    label: 'Permeable Drainage & Bioswale',
    plainLabel: 'Flood Drains & Soak Pits',
  },
  water_point: {
    id: 'water_point',
    label: 'Accessible Drinking Water Point',
    plainLabel: 'Safe Water Tap & Mist Point',
  },
  accessible_route: {
    id: 'accessible_route',
    label: 'Step-Free Tactile & Shaded Route',
    plainLabel: 'Smooth Ramp & Shaded Path',
  },
  cooling_space: {
    id: 'cooling_space',
    label: 'Community Cooling Shelter',
    plainLabel: 'Cool Rest Room',
  },
});

export const RESILIENCE_DIMENSIONS = Object.freeze([
  'heatSafety',
  'floodResilience',
  'waterSecurity',
  'universalAccess',
  'equityCoverage',
]);

export const DIMENSION_META = Object.freeze({
  heatSafety: {
    id: 'heatSafety',
    label: 'Heat-Stress Protection',
    plainLabel: 'Protection from Extreme Heat',
    unit: 'score / 100',
  },
  floodResilience: {
    id: 'floodResilience',
    label: 'Stormwater & Flood Resilience',
    plainLabel: 'Protection from Waterlogging',
    unit: 'score / 100',
  },
  waterSecurity: {
    id: 'waterSecurity',
    label: 'Safe Drinking Water Access',
    plainLabel: 'Clean Drinking Water Nearby',
    unit: 'score / 100',
  },
  universalAccess: {
    id: 'universalAccess',
    label: 'Step-Free & Sensory Accessibility',
    plainLabel: 'Easy Access for Wheelchairs & Elders',
    unit: 'score / 100',
  },
  equityCoverage: {
    id: 'equityCoverage',
    label: 'High-Need Ward Coverage',
    plainLabel: 'Reaching Most At-Risk Neighbourhoods',
    unit: 'score / 100',
  },
});

export const GAME_MODES = Object.freeze({
  PRACTICE_UNTIMED: 'practice_untimed',
  GUIDED_STUDIO: 'guided_studio',
});

export const STAGE_DOMAINS = Object.freeze([
  'hazard_audit',
  'intervention_placement',
  'climate_stress_branch',
  'debrief_replay',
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
  'preferred_resilient',
  'partial_tradeoff',
  'maladaptation_risk',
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
  { label: 'jwt_pattern', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+/i },
];

const PROHIBITED_LEGAL_OVERCLAIM_PATTERNS = [
  /legally binding entitlement/i,
  /guarantees compensation/i,
  /officially eligible for relief/i,
  /statutory credit score/i,
];

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidIsoDate(val) {
  if (!isNonEmptyString(val) || !ISO_DATE_RE.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
}

export function isValidTextBlock(block) {
  if (isNonEmptyString(block)) return true;
  if (!block || typeof block !== 'object') return false;
  if (!isNonEmptyString(block.standard)) return false;
  if (block.plain !== undefined && !isNonEmptyString(block.plain)) return false;
  if (block.i18nKey !== undefined && !isNonEmptyString(block.i18nKey)) return false;
  if (block.locales !== undefined) {
    if (typeof block.locales !== 'object' || Array.isArray(block.locales)) return false;
    for (const val of Object.values(block.locales)) {
      if (!isNonEmptyString(val)) return false;
    }
  }
  return true;
}

/**
 * Resolves a text block according to active language, LanguageContext t(), and Plain Language Mode.
 */
export function resolveTextVariant(
  block,
  isPlainLanguage = false,
  t = null,
  language = 'en'
) {
  if (typeof block === 'string') return block;
  if (!block || typeof block !== 'object') return '';

  const fallback = isPlainLanguage && block.plain ? block.plain : block.standard || '';

  if (language && language !== 'en' && block.locales?.[language]) {
    if (isPlainLanguage && block.locales[`${language}_plain`]) {
      return block.locales[`${language}_plain`];
    }
    return block.locales[language];
  }

  if (block.i18nKey && typeof t === 'function') {
    const key = isPlainLanguage ? `${block.i18nKey}_plain` : block.i18nKey;
    const translated = t(key, '');
    if (translated && translated !== key) {
      return translated;
    }
    if (!isPlainLanguage) {
      const stdTranslated = t(block.i18nKey, '');
      if (stdTranslated && stdTranslated !== block.i18nKey) {
        return stdTranslated;
      }
    }
  }

  return fallback;
}

/**
 * Recursively scans a payload for Aadhaar/PAN/IFSC/UPI/JWT or sensitive field keys.
 */
export function findSensitivePersonalData(payload, path = 'root') {
  const findings = [];
  if (payload === null || payload === undefined) return findings;

  if (typeof payload === 'string') {
    for (const rule of SENSITIVE_VALUE_PATTERNS) {
      if (rule.regex.test(payload)) {
        findings.push(`${path}: matches sensitive ${rule.label}`);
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
    for (const [key, val] of Object.entries(payload)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        findings.push(`${path}.${key}: prohibited sensitive field key`);
      }
      findings.push(...findSensitivePersonalData(val, `${path}.${key}`));
    }
  }

  return findings;
}

/**
 * Scans scenario copy for prohibited legal/entitlement over-claims.
 */
export function findProhibitedLegalClaims(payload, path = 'root') {
  const findings = [];
  if (typeof payload === 'string') {
    for (const pattern of PROHIBITED_LEGAL_OVERCLAIM_PATTERNS) {
      if (pattern.test(payload)) {
        findings.push(`${path}: contains prohibited legal/entitlement claim (${pattern.source})`);
      }
    }
    return findings;
  }
  if (Array.isArray(payload)) {
    payload.forEach((item, idx) => {
      findings.push(...findProhibitedLegalClaims(item, `${path}[${idx}]`));
    });
    return findings;
  }
  if (payload && typeof payload === 'object') {
    for (const [k, v] of Object.entries(payload)) {
      findings.push(...findProhibitedLegalClaims(v, `${path}.${k}`));
    }
  }
  return findings;
}

/**
 * Evaluates a single source record for verification status and staleness (>180 days default).
 */
export function evaluateSourceProvenance(
  source,
  { referenceDate = new Date(), staleAfterDays = DEFAULT_STALE_AFTER_DAYS } = {}
) {
  if (!source || typeof source !== 'object') {
    return {
      isVerifiedOfficial: false,
      isUnverified: true,
      isStale: true,
      ageDays: null,
      flags: ['UNVERIFIED_SOURCE', 'STALE_SOURCE'],
      badgeLabel: 'Unverified / Missing Metadata',
    };
  }

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();

  const reviewedTime = isValidIsoDate(source.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : NaN;

  const ageDays = Number.isFinite(reviewedTime) && Number.isFinite(refTime)
    ? Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24))
    : null;

  const isVerifiedOfficial =
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED &&
    source.official === true &&
    isNonEmptyString(source.url) &&
    source.url.startsWith('https://') &&
    isValidIsoDate(source.effectiveDate) &&
    isNonEmptyString(source.jurisdiction);

  const isUnverified = !isVerifiedOfficial;
  const isStale = ageDays === null || ageDays > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let badgeLabel = 'Verified Official Reference';
  if (isUnverified && isStale) {
    badgeLabel = 'Unverified & Needs Re-Verification';
  } else if (isUnverified) {
    badgeLabel = 'Unverified Field Observation';
  } else if (isStale) {
    badgeLabel = `Stale Reference (>${staleAfterDays}d)`;
  }

  return {
    isVerifiedOfficial,
    isUnverified,
    isStale,
    ageDays,
    flags,
    badgeLabel,
  };
}

export function validateSourceRecord(source, sourceId = 'unknown') {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: [`Source '${sourceId}' must be an object.`] };
  }
  if (!isNonEmptyString(source.id)) errors.push(`Source '${sourceId}': missing id.`);
  if (!isNonEmptyString(source.title)) errors.push(`Source '${sourceId}': missing title.`);
  if (!isNonEmptyString(source.authority)) errors.push(`Source '${sourceId}': missing authority.`);
  if (!isNonEmptyString(source.jurisdiction)) {
    errors.push(`Source '${sourceId}': missing jurisdiction.`);
  }
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`Source '${sourceId}': effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`Source '${sourceId}': reviewedAt must be YYYY-MM-DD.`);
  }
  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`Source '${sourceId}': invalid sourceType.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`Source '${sourceId}': invalid verificationStatus.`);
  }
  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true || source.verificationStatus !== VERIFICATION_STATUSES.VERIFIED) {
      errors.push(`Source '${sourceId}': verified_official requires official=true and verificationStatus='verified'.`);
    }
    if (!isNonEmptyString(source.url) || !source.url.startsWith('https://')) {
      errors.push(`Source '${sourceId}': verified_official requires https:// url.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateInterventionCatalogItem(item, index = 0) {
  const errors = [];
  const prefix = `Intervention[${index}]`;
  if (!item || typeof item !== 'object') {
    return { valid: false, errors: [`${prefix}: must be an object.`] };
  }
  if (!isNonEmptyString(item.id)) errors.push(`${prefix}: missing id.`);
  if (!INTERVENTION_TYPES.includes(item.type)) {
    errors.push(`${prefix}: invalid type '${item.type}'.`);
  }
  if (!isValidTextBlock(item.name)) errors.push(`${prefix}: invalid name text block.`);
  if (!isValidTextBlock(item.description)) errors.push(`${prefix}: invalid description text block.`);
  if (!isValidTextBlock(item.tradeoffNote)) errors.push(`${prefix}: invalid tradeoffNote text block.`);
  if (typeof item.costLakhs !== 'number' || item.costLakhs <= 0) {
    errors.push(`${prefix}: costLakhs must be a positive number.`);
  }
  if (!item.effects || typeof item.effects !== 'object') {
    errors.push(`${prefix}: missing effects map.`);
  }
  if (!Array.isArray(item.evidenceSourceIds) || item.evidenceSourceIds.length === 0) {
    errors.push(`${prefix}: evidenceSourceIds must be a non-empty array.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateWardZone(zone, index = 0) {
  const errors = [];
  const prefix = `Zone[${index}]`;
  if (!zone || typeof zone !== 'object') {
    return { valid: false, errors: [`${prefix}: must be an object.`] };
  }
  if (!isNonEmptyString(zone.id)) errors.push(`${prefix}: missing id.`);
  if (!isValidTextBlock(zone.name)) errors.push(`${prefix}: invalid name.`);
  if (!isValidTextBlock(zone.context)) errors.push(`${prefix}: invalid context.`);
  if (typeof zone.heatHazard !== 'number' || zone.heatHazard < 0 || zone.heatHazard > 100) {
    errors.push(`${prefix}: heatHazard must be 0..100.`);
  }
  if (typeof zone.floodHazard !== 'number' || zone.floodHazard < 0 || zone.floodHazard > 100) {
    errors.push(`${prefix}: floodHazard must be 0..100.`);
  }
  if (typeof zone.accessBarrier !== 'number' || zone.accessBarrier < 0 || zone.accessBarrier > 100) {
    errors.push(`${prefix}: accessBarrier must be 0..100.`);
  }
  if (!Array.isArray(zone.recommendedTypes) || zone.recommendedTypes.length === 0) {
    errors.push(`${prefix}: recommendedTypes must be non-empty.`);
  }
  if (!Array.isArray(zone.maxSlots) && typeof zone.maxSlots !== 'number') {
    errors.push(`${prefix}: maxSlots must be a positive integer.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateHint(hint, prefix = 'Hint') {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: [`${prefix}: must be an object.`] };
  }
  if (!isNonEmptyString(hint.id)) errors.push(`${prefix}: missing id.`);
  if (!isValidTextBlock(hint.text)) errors.push(`${prefix}: invalid text block.`);
  return { valid: errors.length === 0, errors };
}

export function validateStageOption(option, sourceMap = {}, prefix = 'Option') {
  const errors = [];
  if (!option || typeof option !== 'object') {
    return { valid: false, errors: [`${prefix}: must be an object.`] };
  }
  if (!isNonEmptyString(option.id)) errors.push(`${prefix}: missing id.`);
  if (!isValidTextBlock(option.label)) errors.push(`${prefix}: invalid label.`);
  if (!OUTCOME_KINDS.includes(option.outcomeKind)) {
    errors.push(`${prefix}: invalid outcomeKind '${option.outcomeKind}'.`);
  }
  if (typeof option.points !== 'number' || option.points < 0) {
    errors.push(`${prefix}: points must be a non-negative number.`);
  }
  if (!isValidTextBlock(option.reasoning)) errors.push(`${prefix}: invalid reasoning.`);
  if (!isValidTextBlock(option.tradeoffSummary)) {
    errors.push(`${prefix}: invalid tradeoffSummary.`);
  }
  if (!Array.isArray(option.evidenceSourceIds) || option.evidenceSourceIds.length === 0) {
    errors.push(`${prefix}: evidenceSourceIds must be a non-empty array.`);
  } else {
    for (const sid of option.evidenceSourceIds) {
      if (!sourceMap[sid]) {
        errors.push(`${prefix}: unknown evidenceSourceId '${sid}'.`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenario(scenario, scenarioId = 'unknown', sourceMap = {}) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: [`Scenario '${scenarioId}': must be an object.`] };
  }
  if (!isNonEmptyString(scenario.id)) errors.push(`Scenario '${scenarioId}': missing id.`);
  if (!isValidTextBlock(scenario.title)) errors.push(`Scenario '${scenarioId}': invalid title.`);
  if (!isValidTextBlock(scenario.summary)) errors.push(`Scenario '${scenarioId}': invalid summary.`);
  if (!['available', 'unavailable'].includes(scenario.availability)) {
    errors.push(`Scenario '${scenarioId}': availability must be 'available' or 'unavailable'.`);
  }
  if (scenario.isSynthetic !== true) {
    errors.push(`Scenario '${scenarioId}': isSynthetic must be true.`);
  }

  if (scenario.availability === 'unavailable') {
    if (!isValidTextBlock(scenario.unavailableReason)) {
      errors.push(`Scenario '${scenarioId}': unavailable scenarios require unavailableReason.`);
    }
    return { valid: errors.length === 0, errors };
  }

  if (typeof scenario.budgetLakhs !== 'number' || scenario.budgetLakhs <= 0) {
    errors.push(`Scenario '${scenarioId}': budgetLakhs must be positive.`);
  }
  if (!scenario.climateConstraints || typeof scenario.climateConstraints !== 'object') {
    errors.push(`Scenario '${scenarioId}': missing climateConstraints.`);
  }
  if (!Array.isArray(scenario.zones) || scenario.zones.length < 3) {
    errors.push(`Scenario '${scenarioId}': zones must have at least 3 zones.`);
  } else {
    scenario.zones.forEach((zone, idx) => {
      errors.push(...validateWardZone(zone, idx).errors);
    });
  }
  if (!Array.isArray(scenario.stages) || scenario.stages.length < 3) {
    errors.push(`Scenario '${scenarioId}': must have at least 3 stages.`);
  } else {
    scenario.stages.forEach((stage, sIdx) => {
      if (!isNonEmptyString(stage.id)) {
        errors.push(`Scenario '${scenarioId}'.stages[${sIdx}]: missing id.`);
      }
      if (!STAGE_DOMAINS.includes(stage.domain)) {
        errors.push(`Scenario '${scenarioId}'.stages[${sIdx}]: invalid domain '${stage.domain}'.`);
      }
      if (!isValidTextBlock(stage.title)) {
        errors.push(`Scenario '${scenarioId}'.stages[${sIdx}]: invalid title.`);
      }
      if (!isValidTextBlock(stage.objective)) {
        errors.push(`Scenario '${scenarioId}'.stages[${sIdx}]: invalid objective.`);
      }
      if (Array.isArray(stage.hints)) {
        stage.hints.forEach((h, hIdx) => {
          errors.push(
            ...validateHint(h, `Scenario '${scenarioId}'.stages[${sIdx}].hints[${hIdx}]`).errors
          );
        });
      }
      if (Array.isArray(stage.options)) {
        stage.options.forEach((opt, oIdx) => {
          errors.push(
            ...validateStageOption(
              opt,
              sourceMap,
              `Scenario '${scenarioId}'.stages[${sIdx}].options[${oIdx}]`
            ).errors
          );
        });
      }
    });
  }
  return { valid: errors.length === 0, errors };
}

export function validateLocalisedAdapter(adapter, adapterId = 'unknown') {
  const errors = [];
  if (!adapter || typeof adapter !== 'object') {
    return { valid: false, errors: [`Adapter '${adapterId}': must be an object.`] };
  }
  if (!isNonEmptyString(adapter.id)) errors.push(`Adapter '${adapterId}': missing id.`);
  if (!isValidTextBlock(adapter.label)) errors.push(`Adapter '${adapterId}': invalid label.`);
  if (!['available', 'unavailable'].includes(adapter.availability)) {
    errors.push(`Adapter '${adapterId}': availability must be available or unavailable.`);
  }
  if (adapter.availability === 'unavailable') {
    if (!isValidTextBlock(adapter.unavailableReason)) {
      errors.push(`Adapter '${adapterId}': unavailableReason required when unavailable.`);
    }
    return { valid: errors.length === 0, errors };
  }
  if (!isNonEmptyString(adapter.jurisdictionContext)) {
    errors.push(`Adapter '${adapterId}': missing jurisdictionContext.`);
  }
  if (!adapter.climateMultipliers || typeof adapter.climateMultipliers !== 'object') {
    errors.push(`Adapter '${adapterId}': missing climateMultipliers.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateScenarioPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Scenario pack must be an object.'] };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(pack.schemaVersion)) {
    errors.push(`Unsupported schemaVersion '${pack.schemaVersion}'.`);
  }
  if (!isNonEmptyString(pack.id)) errors.push('Scenario pack missing id.');
  if (!isNonEmptyString(pack.dataVersion)) errors.push('Scenario pack missing dataVersion.');
  if (!isValidIsoDate(pack.reviewedAt)) errors.push('Scenario pack reviewedAt must be YYYY-MM-DD.');
  if (pack.isSynthetic !== true) errors.push('Scenario pack isSynthetic must be true.');
  if (!isValidTextBlock(pack.syntheticNotice)) errors.push('Scenario pack missing syntheticNotice.');
  if (!isValidTextBlock(pack.nonInferenceNotice)) {
    errors.push('Scenario pack missing nonInferenceNotice.');
  }

  const sourceMap = pack.sources || {};
  if (typeof sourceMap !== 'object' || Object.keys(sourceMap).length === 0) {
    errors.push('Scenario pack must include non-empty sources map.');
  } else {
    for (const [sid, src] of Object.entries(sourceMap)) {
      errors.push(...validateSourceRecord(src, sid).errors);
    }
  }

  if (!Array.isArray(pack.interventions) || pack.interventions.length < 5) {
    errors.push('Scenario pack must define at least 5 interventions.');
  } else {
    const coveredTypes = new Set(pack.interventions.map((i) => i.type));
    for (const requiredType of INTERVENTION_TYPES) {
      if (!coveredTypes.has(requiredType)) {
        errors.push(`Scenario pack missing intervention type '${requiredType}'.`);
      }
    }
    pack.interventions.forEach((item, idx) => {
      errors.push(...validateInterventionCatalogItem(item, idx).errors);
    });
  }

  const scenarios = pack.scenarios || {};
  if (typeof scenarios !== 'object' || Object.keys(scenarios).length === 0) {
    errors.push('Scenario pack must include scenarios map.');
  } else {
    for (const [scId, sc] of Object.entries(scenarios)) {
      errors.push(...validateScenario(sc, scId, sourceMap).errors);
    }
  }

  const piiFindings = findSensitivePersonalData(pack);
  errors.push(...piiFindings);

  const legalOverclaims = findProhibitedLegalClaims(pack);
  errors.push(...legalOverclaims);

  return { valid: errors.length === 0, errors };
}

export function validatePersistedProgress(payload, expectedDataVersion, expectedSchemaVersion = CLIMATE_PLANNER_SCHEMA_VERSION) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'CORRUPTED_PAYLOAD' };
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(payload.schemaVersion)) {
    return { valid: false, reason: 'UNSUPPORTED_SCHEMA_VERSION' };
  }
  if (expectedSchemaVersion && payload.schemaVersion !== expectedSchemaVersion) {
    return { valid: false, reason: 'SCHEMA_VERSION_MISMATCH' };
  }
  if (expectedDataVersion && payload.dataVersion !== expectedDataVersion) {
    return { valid: false, reason: 'DATA_VERSION_MISMATCH' };
  }
  if (!isNonEmptyString(payload.scenarioId) || !isNonEmptyString(payload.adapterId)) {
    return { valid: false, reason: 'MISSING_SESSION_KEYS' };
  }
  const pii = findSensitivePersonalData(payload);
  if (pii.length > 0) {
    return { valid: false, reason: 'SENSITIVE_DATA_REJECTED' };
  }
  return { valid: true, reason: null };
}

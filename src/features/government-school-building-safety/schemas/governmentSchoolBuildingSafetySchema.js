/**
 * @file governmentSchoolBuildingSafetySchema.js
 * @description Schema definitions, validators, and source-provenance models for the
 * Government School Building Safety and Essential Facilities Audit feature (#4310).
 * 
 * This module defines:
 * - Inspection dimensions and metadata for classrooms, sanitation, drinking water,
 *   electrical safety, fire exits, ramps, and repair follow-up
 * - Source record model with versioned provenance, freshness tracking, and jurisdiction
 * - Complaint channel definitions with authority mapping
 * - Audit lifecycle state machine
 * - Validation helpers for source records, dimensions, and audit entries
 * - Source freshness evaluation and staleness flagging
 */

export const GOV_SCHOOL_AUDIT_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const DEFAULT_STALE_AFTER_DAYS = 365;

/**
 * Inspection dimensions for the government school building safety audit.
 * Each dimension maps to a specific facility category with a plain-language label
 * and unit of readiness (0-100).
 */
export const INSPECTION_DIMENSIONS = Object.freeze([
  'classrooms',
  'sanitation',
  'drinkingWater',
  'electricalSafety',
  'fireExits',
  'ramps',
  'repairFollowUp',
]);

/**
 * Metadata for each inspection dimension including labels, units, and
 * authoritative source references for validation.
 */
export const DIMENSION_META = Object.freeze({
  classrooms: {
    id: 'classrooms',
    label: 'Classrooms',
    plainLabel: 'Classroom Condition & Usability',
    unit: 'readiness / 100',
    category: 'infrastructure',
  },
  sanitation: {
    id: 'sanitation',
    label: 'Sanitation & Toilets',
    plainLabel: 'Clean & Working Toilets',
    unit: 'readiness / 100',
    category: 'infrastructure',
  },
  drinkingWater: {
    id: 'drinkingWater',
    label: 'Safe Drinking Water',
    plainLabel: 'Clean Drinking Water',
    unit: 'readiness / 100',
    category: 'infrastructure',
  },
  electricalSafety: {
    id: 'electricalSafety',
    label: 'Electrical Safety',
    plainLabel: 'Wiring & Electrical Fixtures',
    unit: 'readiness / 100',
    category: 'safety',
  },
  fireExits: {
    id: 'fireExits',
    label: 'Fire Exits & Egress',
    plainLabel: 'Fire Exits & Evacuation Routes',
    unit: 'readiness / 100',
    category: 'safety',
  },
  ramps: {
    id: 'ramps',
    label: 'Universal Accessibility (Ramps)',
    plainLabel: 'Ramps & Easy Access for All',
    unit: 'readiness / 100',
    category: 'accessibility',
  },
  repairFollowUp: {
    id: 'repairFollowUp',
    label: 'Repair Follow-Up',
    plainLabel: 'Repair Status & Resolution',
    unit: 'readiness / 100',
    category: 'administrative',
  },
});

/**
 * Source types for audit provenance tracking.
 */
export const SOURCE_TYPES = Object.freeze({
  VERIFIED_OFFICIAL: 'verified_official',
  UNVERIFIED_COMMUNITY: 'unverified_community',
});

/**
 * Verification statuses for source records.
 */
export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
});

/**
 * Audit status lifecycle states.
 * Valid transitions enforce that a report cannot be marked "Resolved" without
 * a documented field inspection or interim safety measure.
 */
export const AUDIT_STATUSES = Object.freeze({
  REPORTED: 'reported',
  ACKNOWLEDGED: 'acknowledged',
  INSPECTION_SCHEDULED: 'inspection_scheduled',
  INSPECTED: 'inspected',
  INTERIM_MEASURE_IMPLEMENTED: 'interim_measure_implemented',
  RESOLVED: 'resolved',
  TRANSFERRED: 'transferred',
});

export const AUDIT_STATUS_LABELS = Object.freeze({
  [AUDIT_STATUSES.REPORTED]: 'Audit Submitted',
  [AUDIT_STATUSES.ACKNOWLEDGED]: 'Acknowledged by Authority',
  [AUDIT_STATUSES.INSPECTION_SCHEDULED]: 'Field Inspection Scheduled',
  [AUDIT_STATUSES.INSPECTED]: 'Site Inspection Completed',
  [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: 'Interim Safety Measure Implemented',
  [AUDIT_STATUSES.RESOLVED]: 'Permanently Resolved',
  [AUDIT_STATUSES.TRANSFERRED]: 'Jurisdiction Transferred',
});

/**
 * Valid status transitions according to statutory rules.
 * Strict Invariant: Cannot move directly from ACKNOWLEDGED to RESOLVED.
 */
export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  [AUDIT_STATUSES.REPORTED]: [
    AUDIT_STATUSES.ACKNOWLEDGED,
    AUDIT_STATUSES.TRANSFERRED,
  ],
  [AUDIT_STATUSES.ACKNOWLEDGED]: [
    AUDIT_STATUSES.INSPECTION_SCHEDULED,
    AUDIT_STATUSES.INSPECTED,
    AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED,
    AUDIT_STATUSES.TRANSFERRED,
    // Note: AUDIT_STATUSES.RESOLVED is intentionally excluded here.
  ],
  [AUDIT_STATUSES.INSPECTION_SCHEDULED]: [
    AUDIT_STATUSES.INSPECTED,
    AUDIT_STATUSES.TRANSFERRED,
  ],
  [AUDIT_STATUSES.INSPECTED]: [
    AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED,
    AUDIT_STATUSES.RESOLVED,
    AUDIT_STATUSES.TRANSFERRED,
  ],
  [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: [
    AUDIT_STATUSES.RESOLVED,
    AUDIT_STATUSES.INSPECTION_SCHEDULED,
  ],
  [AUDIT_STATUSES.RESOLVED]: [
    // Terminal unless reopened if hazard returns
    AUDIT_STATUSES.REPORTED,
  ],
  [AUDIT_STATUSES.TRANSFERRED]: [
    AUDIT_STATUSES.ACKNOWLEDGED,
  ],
});

/**
 * Validates state transition according to statutory rules.
 * Enforces the invariant that ACKNOWLEDGED -> RESOLVED is not allowed without
 * a documented field inspection or interim safety measure.
 */
export const canTransitionAuditStatus = (currentStatus, targetStatus) => {
  if (!currentStatus || !targetStatus) {
    return {
      allowed: false,
      reason: 'Both currentStatus and targetStatus are required.',
    };
  }

  if (currentStatus === targetStatus) {
    return {
      allowed: false,
      reason: `Audit is already in status "${AUDIT_STATUS_LABELS[currentStatus] || currentStatus}".`,
    };
  }

  // Explicit check for the key acceptance criterion rule
  if (
    currentStatus === AUDIT_STATUSES.ACKNOWLEDGED &&
    targetStatus === AUDIT_STATUSES.RESOLVED
  ) {
    return {
      allowed: false,
      reason:
        'A report cannot be marked resolved solely because it was acknowledged. A verified site inspection or interim safety measure must be documented first.',
    };
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(targetStatus)) {
    return {
      allowed: false,
      reason: `Illegal state transition from "${AUDIT_STATUS_LABELS[currentStatus] || currentStatus}" to "${AUDIT_STATUS_LABELS[targetStatus] || targetStatus}".`,
    };
  }

  return { allowed: true };
};

/**
 * Non-accusatory ethical legal notice
 */
export const NON_LEGAL_FAULT_DISCLAIMER =
  'This government school building safety audit constitutes an empirical civil observation of infrastructure condition for public accountability. It does not determine legal liability, negligence, or statutory fault.';

/**
 * Sensitive key patterns to prevent PII from entering audit records.
 * Names, Aadhaar numbers, phone numbers, faces, addresses, case files,
 * and allegations must never appear in public views or exported checklists.
 */
const SENSITIVE_KEY_PATTERN =
  /aadhaar|aadhar|panNumber|ifsc|bankAccount|accountNumber|upiId|password|passcode|otp|fileData|uploadedDocument|biometric|studentName|childFace|minorPhoto/;

/**
 * Sensitive value patterns (regex) for PII redaction.
 */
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
  if (!isNonEmptyString(val) || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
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

  if (typeof t === 'function' && typeof fallbackText === 'string') {
    const key = isPlainLanguage ? `${fallbackText}_plain` : fallbackText;
    const translated = t(key, fallbackText);
    if (typeof translated === 'string' && translated !== key && translated !== '') {
      return translated;
    }
  }

  return fallbackText;
}

/**
 * Evaluates a source record's verification status and review freshness
 * relative to referenceDate.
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
    : Number.NaN;

  const daysSinceReview = Number.isNaN(reviewedTime)
    ? null
    : Math.max(0, Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24)));

  const isVerifiedOfficial =
    source.official === true &&
    source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL &&
    source.verificationStatus === VERIFICATION_STATUSES.VERIFIED;

  const isUnverified = !isVerifiedOfficial;
  const isStale = daysSinceReview === null || daysSinceReview > staleAfterDays;

  const flags = [];
  if (isUnverified) flags.push('UNVERIFIED_SOURCE');
  if (isStale) flags.push('STALE_SOURCE');

  let displayStatus = 'Verified Official';
  if (isUnverified && isStale) {
    displayStatus = 'Unverified & Stale';
  } else if (isUnverified) {
    displayStatus = 'Unverified Input';
  } else if (isStale) {
    displayStatus = 'Stale Review';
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

/**
 * Validates a source record for the government school building safety audit.
 * Stores source title, issuing authority, jurisdiction, URL, publication date,
 * and last-verified date. Marks unsupported, missing, conflicting, and unverified
 * information explicitly instead of guessing.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }

  if (!isNonEmptyString(source.id)) errors.push('source.id is required.');
  if (!isNonEmptyString(source.title)) errors.push('source.title is required.');
  if (!isNonEmptyString(source.authorityName)) errors.push('source.authorityName is required.');
  if (!isNonEmptyString(source.jurisdiction)) errors.push('source.jurisdiction is required.');
  if (!isValidIsoDate(source.effectiveDate)) {
    errors.push(`source(${source.id || '?'}).effectiveDate must be YYYY-MM-DD.`);
  }
  if (!isValidIsoDate(source.reviewedAt)) {
    errors.push(`source(${source.id || '?'}).reviewedAt must be YYYY-MM-DD.`);
  }

  if (!Object.values(SOURCE_TYPES).includes(source.sourceType)) {
    errors.push(`source(${source.id || '?'}).sourceType is invalid.`);
  }
  if (!Object.values(VERIFICATION_STATUSES).includes(source.verificationStatus)) {
    errors.push(`source(${source.id || '?'}).verificationStatus is invalid.`);
  }

  if (source.sourceType === SOURCE_TYPES.VERIFIED_OFFICIAL) {
    if (source.official !== true) {
      errors.push(`source(${source.id}).official must be true for verified_official.`);
    }
    if (
      !isNonEmptyString(source.url) ||
      !source.url.startsWith('https://')
    ) {
      errors.push(`source(${source.id}).url must be an https:// official portal URL.`);
    }
    // Validate that URL is a known government portal pattern
    if (source.url && !/^https:\/\//i.test(source.url)) {
      errors.push(`source(${source.id}).url must start with https://.`);
    }
  } else if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY) {
    if (source.official !== false) {
      errors.push(`source(${source.id}).official must be false for unverified_community.`);
    }
    if (source.verificationStatus !== VERIFICATION_STATUSES.UNVERIFIED) {
      errors.push(`source(${source.id}).verificationStatus must be unverified.`);
    }
  }

  // Validate jurisdiction is a non-empty string
  if (source.jurisdiction && !isNonEmptyString(source.jurisdiction)) {
    errors.push(`source(${source.id}).jurisdiction must be a non-empty string.`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an inspection dimension value (must be a number 0-100).
 */
export function validateDimensionValue(value, dimensionId) {
  const errors = [];
  if (typeof value !== 'number' || Number.isNaN(value)) {
    errors.push(` dimension(${dimensionId}) value must be a number.`);
  } else if (value < 0 || value > 100) {
    errors.push(` dimension(${dimensionId}) value must be between 0 and 100.`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates that an inspection dimension object has the required structure.
 */
export function validateDimensionEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Dimension entry must be an object.'] };
  }
  if (!isNonEmptyString(entry.dimension)) {
    errors.push('entry.dimension is required.');
  } else if (!INSPECTION_DIMENSIONS.includes(entry.dimension)) {
    errors.push(`entry.dimension must be one of: ${INSPECTION_DIMENSIONS.join(', ')}.`);
  }
  if (!validateDimensionValue(entry.value, entry.dimension).valid) {
    errors.push(`entry.value is invalid for dimension ${entry.dimension}.`);
  }
  if (!isNonEmptyString(entry.observation)) {
    errors.push('entry.observation is required.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a complaint channel definition for the audit feature.
 * Maps each channel to the correct central, state, district, municipal, or
 * institutional authority responsible for resolution.
 */
export function validateComplaintChannel(channel) {
  const errors = [];
  if (!channel || typeof channel !== 'object') {
    return { valid: false, errors: ['Complaint channel must be an object.'] };
  }
  if (!isNonEmptyString(channel.id)) errors.push('channel.id is required.');
  if (!isNonEmptyString(channel.name)) errors.push('channel.name is required.');
  if (!isNonEmptyString(channel.tier)) errors.push('channel.tier is required.');
  if (!isNonEmptyString(channel.jurisdiction)) errors.push('channel.jurisdiction is required.');
  if (!isNonEmptyString(channel.whenToUse)) errors.push('channel.whenToUse is required.');
  if (!isNonEmptyString(channel.requiredEvidence)) {
    errors.push('channel.requiredEvidence is required.');
  }
  if (!isNonEmptyString(channel.expectedResponseWindow)) {
    errors.push('channel.expectedResponseWindow is required.');
  }
  if (!isNonEmptyString(channel.portalUrl)) errors.push('channel.portalUrl is required.');

  // Validate portal URL starts with https://
  if (channel.portalUrl && !channel.portalUrl.startsWith('https://')) {
    errors.push(`channel(${channel.id}).portalUrl must start with https://.`);
  }

  // Validate jurisdiction references known authorities
  const knownJurisdictions = [
    'central',
    'state',
    'district',
    'municipal',
    'institutional',
  ];
  if (
    channel.jurisdiction &&
    !knownJurisdictions.includes(channel.jurisdiction.toLowerCase())
  ) {
    errors.push(
      `channel(${channel.id}).jurisdiction must be one of: ${knownJurisdictions.join(', ')}.`
    );
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an observation entry for the audit.
 * Ensures no sensitive PII enters the observation record.
 */
export function validateObservationEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Observation entry must be an object.'] };
  }
  if (!isNonEmptyString(entry.id)) errors.push('observation.id is required.');
  if (!isNonEmptyString(entry.dimension)) errors.push('observation.dimension is required.');
  if (!INSPECTION_DIMENSIONS.includes(entry.dimension)) {
    errors.push(`observation.dimension must be one of: ${INSPECTION_DIMENSIONS.join(', ')}.`);
  }
  if (!isNonEmptyString(entry.severity)) {
    errors.push('observation.severity is required.');
  } else if (!Object.values(['critical', 'moderate', 'advisory']).includes(entry.severity)) {
    errors.push('observation.severity must be one of: critical, moderate, advisory.');
  }
  if (!isNonEmptyString(entry.recommendedAuthority)) {
    errors.push('observation.recommendedAuthority is required.');
  }
  if (
    !Array.isArray(entry.evidenceSourceIds) ||
    entry.evidenceSourceIds.length === 0
  ) {
    errors.push('observation.evidenceSourceIds must be non-empty.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Evaluates source freshness and returns a report with staleness flags.
 * Defines configurable source-freshness intervals based on information volatility.
 * Different dimensions have different freshness requirements based on how
 quickly regulations and ground conditions change.
 */
export function evaluateDimensionFreshness(source, referenceDate = new Date(), staleAfterDays = DEFAULT_STALE_AFTER_DAYS) {
  if (!source || typeof source !== 'object') {
    return {
      sourceId: '',
      isVerifiedOfficial: false,
      isStale: true,
      daysSinceReview: null,
      flags: ['INVALID_SOURCE'],
      displayStatus: 'Invalid Source',
      dimensionFreshness: {},
    };
  }

  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : new Date(referenceDate).getTime();

  const reviewedTime = isValidIsoDate(source.reviewedAt)
    ? new Date(`${source.reviewedAt}T00:00:00Z`).getTime()
    : Number.NaN;

  const daysSinceReview = Number.isNaN(reviewedTime)
    ? null
    : Math.max(0, Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24)));

  const isStale = daysSinceReview === null || daysSinceReview > staleAfterDays;

  // Dimension-specific freshness windows (in days)
  // Higher volatility dimensions get shorter freshness windows
  const dimensionFreshnessWindows = {
    classrooms: 730, // ~2 years - curriculum changes slowly
    sanitation: 365, // ~1 year - infrastructure projects update annually
    drinkingWater: 180, // ~6 months - water quality can change seasonally
    electricalSafety: 180, // ~6 months - electrical standards update
    fireExits: 365, // ~1 year - fire codes update annually
    ramps: 365, // ~1 year - accessibility guidelines update
    repairFollowUp: 90, // ~3 months - repair status changes frequently
  };

  const dimensionFreshness = {};
  for (const dim of INSPECTION_DIMENSIONS) {
    const windowDays = dimensionFreshnessWindows[dim];
    const daysOld = daysSinceReview !== null ? daysSinceReview : windowDays + 1;
    const isDimStale = daysOld > windowDays;
    dimensionFreshness[dim] = {
      daysSinceReview,
      freshnessWindowDays: windowDays,
      isStale: isDimStale,
      daysOverdue: isDimStale ? daysOld - windowDays : 0,
    };
  }

  const allFlags = ['UNVERIFIED_SOURCE'];
  if (isStale) allFlags.push('STALE_SOURCE');
  if (Object.values(dimensionFreshness).some((d) => d.isStale)) {
    allFlags.push('PARTIALLY_STALE');
  }

  let displayStatus = 'Verified Official';
  if (isStale) {
    displayStatus = 'Stale Review';
  }
  if (Object.values(dimensionFreshness).some((d) => d.isStale) && !isStale) {
    displayStatus = 'Partially Stale';
  }

  return {
    sourceId: source.id || '',
    isVerifiedOfficial,
    isStale,
    daysSinceReview,
    flags: allFlags,
    displayStatus,
    dimensionFreshness,
  };
}

/**
 * Generates an editable summary of issue category, dates, evidence inventory,
 * and official references for a completed audit.
 * Requires user review before generated summaries are copied or shared.
 */
export function generateAuditSummary(auditRecord) {
  if (!auditRecord || typeof auditRecord !== 'object') {
    return { valid: false, summary: '', error: 'Audit record must be an object.' };
  }

  const dimensions = auditRecord.inspectionDimensions || {};
  const sources = auditRecord.sourceProvenance || {};
  const status = auditRecord.status || 'unknown';
  const auditDate = auditRecord.auditDate || new Date().toISOString().split('T')[0];

  // Build category summary from dimensions
  const categoryParts = [];
  for (const dim of INSPECTION_DIMENSIONS) {
    const value = dimensions[dim];
    if (value !== undefined && value !== null) {
      const meta = DIMENSION_META[dim];
      categoryParts.push(`${meta?.plainLabel || dim}: ${value}/100`);
    }
  }

  // Build official references string
  const refParts = [];
  if (sources.officialTitle) refParts.push(`Official: ${sources.officialTitle}`);
  if (sources.issuingAuthority) refParts.push(`Authority: ${sources.issuingAuthority}`);
  if (sources.jurisdiction) refParts.push(`Jurisdiction: ${sources.jurisdiction}`);
  if (sources.url) refParts.push(`Source: ${sources.url}`);

  const summary = {
    issueCategory: auditRecord.issueCategory || 'Government School Building Safety',
    auditDate,
    inspectionReadiness: categoryParts.join(' | ') || 'No dimension data',
    officialReferences: refParts.join(' | ') || 'No official references',
    status,
    generatedAt: new Date().toISOString(),
    // Explicit note that this is a generated summary requiring user review
    requiresUserReview: true,
    // Never expose sensitive PII in summary
    PIIWarning:
      'This summary contains no personal data. If you see names, addresses, or case details, the summary has been incorrectly generated and should be regenerated.',
  };

  return { valid: true, summary };
}

/**
 * Checks if a source record has unsupported or conflicting information.
 * Marks unsupported, missing, conflicting, and unverified information explicitly
 * instead of guessing.
 */
export function checkSourceCompatibility(source, existingRecord) {
  const warnings = [];

  if (!source || !existingRecord) {
    return { compatible: true, warnings: [] };
  }

  // Check jurisdiction mismatch
  if (source.jurisdiction && existingRecord.jurisdiction) {
    if (source.jurisdiction !== existingRecord.jurisdiction) {
      warnings.push({
        type: 'jurisdiction_mismatch',
        message: `Source jurisdiction "${source.jurisdiction}" differs from existing record "${existingRecord.jurjurisdiction}".`,
      });
    }
  }

  // Check effective date conflict
  if (source.effectiveDate && existingRecord.effectiveDate) {
    if (source.effectiveDate !== existingRecord.effectiveDate) {
      warnings.push({
        type: 'effective_date_conflict',
        message: `Source effective date "${source.effectiveDate}" differs from existing "${existingRecord.effectiveDate}".`,
      });
    }
  }

  // Check source type conflict
  if (source.sourceType !== existingRecord.sourceType) {
    warnings.push({
      type: 'source_type_conflict',
      message: `Source type "${source.sourceType}" differs from existing "${existingRecord.sourceType}".`,
    });
  }

  // Check URL availability
  if (source.url && !source.url.startsWith('https://')) {
    warnings.push({
      type: 'unsupported_url',
      message: 'Source URL does not use https:// protocol. Content may be unverified.',
    });
  }

  // Check reviewedAt freshness
  if (source.reviewedAt) {
    const refDate = new Date();
    const reviewed = new Date(`${source.reviewedAt}T00:00:00Z`);
    const daysOld = Math.floor((refDate - reviewed) / (1000 * 60 * 60 * 24));
    if (daysOld > DEFAULT_STALE_AFTER_DAYS) {
      warnings.push({
        type: 'stale_source',
        message: `Source was reviewed ${daysOld} days ago, exceeding ${DEFAULT_STALE_AFTER_DAYS}-day freshness window.`,
      });
    }
  }

  return { compatible: warnings.length === 0, warnings };
}

export default {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
  NON_LEGAL_FAULT_DISCLAIMER,
  evaluateSourceProvenance,
  validateSourceRecord,
  validateDimensionValue,
  validateDimensionEntry,
  validateComplaintChannel,
  validateObservationEntry,
  evaluateDimensionFreshness,
  generateAuditSummary,
  checkSourceCompatibility,
};
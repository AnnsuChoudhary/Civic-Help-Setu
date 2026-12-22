/**
 * @file sourceUtils.js
 * @description Utility functions for source record management, duplicate
 * prevention, and provenance tracking for the Government School Building
 * Safety and Essential Facilities Audit feature (#4310).
 */

import {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  validateSourceRecord,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';

/**
 * Generates a stable record identifier for a source record.
 * Format: src-{dimension}-{jurisdictionHash}-{timestamp}
 * Ensures unique identifiers during imports and refreshes.
 */
export function generateRecordId(source) {
  const { id, jurisdiction, effectiveDate, title } = source;
  if (id) return id; // Use existing stable ID

  // Generate a deterministic hash from key fields
  const hashSource = `${title || ''}-${jurisdiction || ''}-${effectiveDate || ''}`;
  let hash = 0;
  for (let i = 0; i < hashSource.length; i++) {
    hash = ((hash << 5) - hash + hashSource.charCodeAt(i)) | 0; // eslint-disable-line no-bitwise
  }
  const hashString = (Math.abs(hash).toString(36) + '000000000').slice(0, 8);
  return `src-${hashString}-${new Date(effectiveDate).getFullYear()}`;
}

/**
 * Checks if a source record already exists in the store, preventing
 * duplicate records during imports and refreshes.
 * Comparison is based on title + jurisdiction + effectiveDate combination.
 */
export function isDuplicateSource(newSource, existingSources) {
  if (!newSource || !newSource.id || !newSource.title || !newSource.jurisdiction) {
    return false;
  }

  return existingSources.some((existing) => {
    if (existing.id === newSource.id) {
      // Same ID - check if it's truly the same record (same title + jurisdiction + effectiveDate)
      return (
        existing.title === newSource.title &&
        existing.jurisdiction === newSource.jurisdiction &&
        existing.effectiveDate === newSource.effectiveDate
      );
    }
    // Check by title + jurisdiction + effectiveDate combination (no ID)
    return (
      existing.title === newSource.title &&
      existing.jurisdiction === newSource.jurisdiction &&
      existing.effectiveDate === newSource.effectiveDate
    );
  });
}

/**
 * Maps a jurisdiction string to the appropriate authority level.
 * Supports central, state, district, municipal, and institutional authorities.
 */
export function mapJurisdictionToAuthority(jurisdiction) {
  if (!jurisdiction) return 'institutional';

  const lower = jurisdiction.toLowerCase().trim();

  const jurisdictionMap = {
    // Central/government of India
    'central': 'central',
    'government of india': 'central',
    'india': 'central',
    'ministry': 'central',

    // State level
    'state': 'state',
    'state government': 'state',
    'government': 'state',

    // District level
    'district': 'district',
    'district education office': 'district',

    // Municipal level
    'municipal': 'municipal',
    'city municipal': 'municipal',

    // Institutional
    'institutional': 'institutional',
    'school': 'institutional',
    'education department': 'institutional',
  };

  return jurisdictionMap[lower] || 'institutional';
}

/**
 * Determines the responsible authority for a given inspection dimension.
 * Maps each dimension to the primary authority responsible for resolution.
 */
export function getResponsibleAuthorityForDimension(dimensionId) {
  const authorityMap = {
    classrooms: 'state', // State Education Department
    sanitation: 'district', // District Water & Sanitation
    drinkingWater: 'district', // PHED / JJM at district level
    electricalSafety: 'district', // Electrical Inspector / District
    fireExits: 'district', // District Disaster Management
    ramps: 'state', // State RPwD / Accessibility
    repairFollowUp: 'block', // Block Education Officer
  };

  return authorityMap[dimensionId] || 'institutional';
}

/**
 * Creates a fresh source record with default values and validation.
 * Ensures all required fields are present and properly formatted.
 */
export function createDefaultSourceRecord({
  id,
  title,
  authorityName,
  jurisdiction,
  effectiveDate,
  reviewedAt,
  sourceType = SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus = VERIFICATION_STATUSES.VERIFIED,
  official = true,
  url,
} = {}) {
  const recordId = id || generateRecordId({
    id: undefined,
    title,
    jurisdiction,
    effectiveDate,
  });

  const source = {
    id: recordId,
    title,
    authorityName,
    jurisdiction,
    effectiveDate: effectiveDate || new Date().toISOString().split('T')[0],
    reviewedAt: reviewedAt || new Date().toISOString().split('T')[0],
    sourceType,
    verificationStatus,
    official,
    url,
  };

  const validation = validateSourceRecord(source);
  if (!validation.valid) {
    throw new Error(`Invalid source record: ${validation.errors.join(', ')}`);
  }

  return source;
}

/**
 * Evaluates source freshness for all inspection dimensions.
 * Returns per-dimension freshness status with staleness flags.
 */
export function evaluateAllDimensionFreshness(source, referenceDate = new Date()) {
  const provenance = evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);
  const dimensionFreshness = evaluateDimensionFreshness(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  return {
    ...provenance,
    dimensionFreshness,
    isFullyFresh: !provenance.isStale && !Object.values(dimensionFreshness).some((d) => d.isStale),
    flags: [...new Set([...provenance.flags, ...dimensionFreshness.flags])],
  };
}

/**
 * Formats a source record for display, explicitly marking unsupported,
 * missing, conflicting, and unverified information.
 */
export function formatSourceForDisplay(source) {
  if (!source) return { display: 'No source data', flags: ['NO_SOURCE'] };

  const provenance = evaluateSourceProvenance(source);
  const freshness = evaluateAllDimensionFreshness(source);

  const displayParts = [
    source.title || 'Untitled source',
    `(${source.authorityName || 'Unknown authority'})`,
    `Jurisdiction: ${source.jurisdiction || 'Unknown'}`,
  ];

  const flags = [...provenance.flags, ...freshness.flags].filter(
    (flag, index, self) => self.indexOf(flag) === index
  );

  const display = {
    text: displayParts.join(' | '),
    flags,
    isVerifiedOfficial: provenance.isVerifiedOfficial,
    isUnverified: provenance.isUnverified,
    isStale: provenance.isStale || freshness.isStale,
    displayStatus: provenance.displayStatus,
  };

  // Explicitly mark any issues
  if (source.sourceType === SOURCE_TYPES.UNVERIFIED_COMMUNITY && !source.official) {
    display.unverifiedNote = 'This is community-contributed data, not officially verified.';
  }
  if (freshness.isStale) {
    display.staleNote = `Source review is ${freshness.daysSinceReview} days old, exceeding freshness window.`;
  }
  if (provenance.isVerifiedOfficial && !freshness.isStale) {
    display.freshNote = 'Source is verified and current.';
  }

  return display;
}

/**
 * Extracts inspection dimension values from an audit record,
 * handling missing or null values gracefully.
 */
export function extractDimensionValues(auditRecord) {
  if (!auditRecord || !auditRecord.inspectionDimensions) {
    return INSPECTION_DIMENSIONS.reduce((acc, dim) => {
      acc[dim] = null;
      return acc;
    }, {});
  }

  return INSPECTION_DIMENSIONS.reduce((acc, dim) => {
    acc[dim] = auditRecord.inspectionDimensions[dim] || null;
    return acc;
  }, {});
}

/**
 * Calculates overall readiness score from inspection dimensions.
 * Weights dimensions by category importance.
 */
export function calculateOverallReadiness(inspectionDimensions) {
  if (!inspectionDimensions) return 0;

  const weights = {
    classrooms: 15,
    sanitation: 20,
    drinkingWater: 20,
    electricalSafety: 15,
    fireExits: 15,
    ramps: 10,
    repairFollowUp: 5,
  };

  let totalScore = 0;
  let totalWeight = 0;

  for (const [dim, value] of Object.entries(inspectionDimensions)) {
    if (value !== null && value !== undefined) {
      totalScore += (value || 0) * (weights[dim] || 1);
      totalWeight += weights[dim] || 1;
    }
  }

  if (totalWeight === 0) return 0;
  return Math.round(totalScore / totalWeight);
}

export default {
  generateRecordId,
  isDuplicateSource,
  mapJurisdictionToAuthority,
  getResponsibleAuthorityForDimension,
  createDefaultSourceRecord,
  evaluateAllDimensionFreshness,
  formatSourceForDisplay,
  extractDimensionValues,
  calculateOverallReadiness,
};
// Source model for international travel compliance checker
// Represents official primary sources for medicine import regulations and guidance.

/**
 * Source model representing an official primary source for medicine import
 * regulations, prescribing guidelines, or travel compliance information.
 * Every rule or regulation in the system must be traceable to an official source.
 */
export const sourceSchema = {
  // Unique identifier for this source
  id: String,

  // Type of source (e.g., "government-regulation", "official-guideline", "policy-notice", "legislation", "court-order")
  type: String,

  // Issuing authority/organization name
  issuingAuthority: String,

  // Name/title of the source document/regulation/guideline
  title: String,

  // Canonical URL where the source can be accessed
  canonicalUrl: String,

  // Date the regulation/took effect (YYYY-MM-DD)
  effectiveDate: String,

  // Date the source was last verified/validated (YYYY-MM-DD)
  lastVerified: String,

  // Version of the source, if applicable
  version: String,

  // Human-readable description of the source's scope and relevance
  description: String,

  // Geographic scope of the source (country, region, international)
  geographicScope: String,

  // Specific focus area (e.g., "medicine-import", "controlled-substances", "prescription-requirements", "transit-rules")
  focusArea: String,

  // Metadata about freshness and freshness checks
  freshness: {
    // Number of days since last verification
    daysSinceLastVerified: Number,

    // Whether the source requires re-verification (typically >365 days)
    needsReVerification: Boolean,

    // Last freshness check timestamp
    lastFreshnessCheck: String,
  },

  // Human-readable summary of key requirements or restrictions
  keyRequirements: Array, // e.g., ["doctor-letter-required", "original-packaging-mandatory"]

  // Any known exceptions or special cases
  exceptions: Array, // List of { scenario, exceptionDetails }

  // Confidence level in the source's completeness (0.0 - 1.0)
  confidenceScore: Number,

  // Dependencies on other sources
  relatedSources: Array, // List of source IDs that this source references or relates to

  // Access level (public, restricted, classified)
  accessLevel: String, // "public", "restricted", "internal"

  // Status flags
  status: {
    // Whether the source is currently active/valid
    active: Boolean,

    // Whether the source has stale-content warnings
    staleWarning: Boolean,

    // Whether the source has been deprecated
    deprecated: Boolean,

    // Last status update timestamp
    lastStatusUpdate: String,
  },

  // Audit trail
  audit: {
    // Who last modified the source record
    lastModifiedBy: String,

    // When the record was created (YYYY-MM-DD)
    createdAt: String,

    // When the record was last modified (YYYY-MM-DD)
    modifiedAt: String,
  },
}

/**
 * Creates a new source model instance with default values.
 * @param {Object} opts - Options for creating the source
 * @param {string} opts.id - Source ID
 * @param {string} opts.type - Source type
 * @param {string} opts.issuingAuthority - Issuing authority
 * @param {string} opts.title - Source title
 * @param {string} opts.canonicalUrl - Canonical URL
 * @param {string} opts.effectiveDate - Effective date (YYYY-MM-DD)
 * @param {string} opts.lastVerified - Last verified date (YYYY-MM-DD)
 * @param {string} opts.version - Version
 * @param {string} opts.description - Description
 * @param {string} opts.geographicScope - Geographic scope
 * @param {string} opts.focusArea - Focus area
 * @param {Object} opts.freshness - Freshness metadata
 * @param {Array} opts.keyRequirements - Key requirements
 * @param {Array} opts.exceptions - Exceptions
 * @param {number} opts.confidenceScore - Confidence score (0-1)
 * @param {Array} opts.relatedSources - Related source IDs
 * @param {string} opts.accessLevel - Access level
 * @param {Object} opts.status - Status flags
 * @param {Object} opts.audit - Audit trail
 * @returns {Object} Source model instance
 */
export function createSource(opts = {}) {
  const defaultFreshness = {
    daysSinceLastVerified: 0,
    needsReVerification: false,
    lastFreshnessCheck: new Date().toISOString(),
  }

  const defaultStatus = {
    active: true,
    staleWarning: false,
    deprecated: false,
    lastStatusUpdate: new Date().toISOString(),
  }

  const defaultAudit = {
    lastModifiedBy: '',
    createdAt: new Date().toISOString(),
    modifiedAt: new Date().toISOString(),
  }

  return {
    id: opts.id || '',
    type: opts.type || 'government-regulation',
    issuingAuthority: opts.issuingAuthority || '',
    title: opts.title || '',
    canonicalUrl: opts.canonicalUrl || '',
    effectiveDate: opts.effectiveDate || '',
    lastVerified: opts.lastVerified || '',
    version: opts.version || '',
    description: opts.description || '',
    geographicScope: opts.geographicScope || '',
    focusArea: opts.focusArea || '',
    freshness: { ...defaultFreshness, ...opts.freshness },
    keyRequirements: opts.keyRequirements || [],
    exceptions: opts.exceptions || [],
    confidenceScore: opts.confidenceScore ?? 1.0,
    relatedSources: opts.relatedSources || [],
    accessLevel: opts.accessLevel || 'public',
    status: { ...defaultStatus, ...opts.status },
    audit: { ...defaultAudit, ...opts.audit },
  }
}

/**
 * Validates a source model instance.
 * @param {Object} source - Source model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateSource(source) {
  const errors = []

  if (!source.id) errors.push('Source ID is required')
  if (!source.type) errors.push('Source type is required')
  if (!source.issuingAuthority) errors.push('Issuing authority is required')
  if (!source.title) errors.push('Source title is required')
  if (!source.canonicalUrl) errors.push('Source canonical URL is required')
  if (!source.effectiveDate) errors.push('Source effective date is required')
  if (!source.lastVerified) errors.push('Source last verified date is required')

  // Validate freshness
  const freshness = source.freshness
  if (freshness.daysSinceLastVerified > 365) {
    freshness.needsReVerification = true
    errors.push(`Source has not been verified in ${freshness.daysSinceLastVerified} days (max 365)`)
  }

  // Validate confidence score range
  if (source.confidenceScore < 0 || source.confidenceScore > 1) {
    errors.push('Confidence score must be between 0.0 and 1.0')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Performs a freshness check on a source.
 * Updates the freshness metadata and returns whether the source needs re-verification.
 * @param {Object} source - Source model to check
 * @param {number} [maxDays=365] - Maximum days before re-verification is needed
 * @returns {Object} Freshness check result
 */
export function checkSourceFreshness(source, maxDays = 365) {
  const now = new Date()
  const lastVerified = new Date(source.lastVerified)
  const daysSinceLastVerified = Math.floor((now - lastVerified) / (1000 * 60 * 60 * 24))

  // Update freshness metadata
  source.freshness.daysSinceLastVerified = daysSinceLastVerified
  source.freshness.needsReVerification = daysSinceLastVerified > maxDays
  source.freshness.lastFreshnessCheck = now.toISOString()

  // Update status stale warning
  source.status.staleWarning = daysSinceLastVerified > 90 // Warning after 90 days

  return {
    daysSinceLastVerified,
    needsReVerification: source.freshness.needsReVerification,
    staleWarning: source.status.staleWarning,
    source,
  }
}

/**
 * Compares two sources to determine if they are related or conflicting.
 * @param {Object} sourceA - First source
 * @param {Object} sourceB - Second source
 * @returns {Object} Comparison result with relationship type
 */
export function compareSources(sourceA, sourceB) {
  // If same issuing authority, likely consistent
  if (sourceA.issuingAuthority === sourceB.issuingAuthority) {
    return { relationship: 'consistent', reason: 'Same issuing authority' }
  }

  // If same focus area and geographic scope, may have overlap
  if (sourceA.focusArea === sourceB.focusArea && sourceA.geographicScope === sourceB.geographicScope) {
    return { relationship: 'overlapping', reason: 'Same focus area and geographic scope' }
  }

  // If completely different, may be independent
  if (
    sourceA.focusArea !== sourceB.focusArea &&
    sourceA.geographicScope !== sourceB.geographicScope
  ) {
    return { relationship: 'independent', reason: 'Different focus and scope' }
  }

  return { relationship: 'unknown', reason: 'Could not determine relationship' }
}
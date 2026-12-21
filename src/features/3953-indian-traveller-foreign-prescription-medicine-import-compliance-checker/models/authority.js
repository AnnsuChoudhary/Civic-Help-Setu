// Authority model for international travel compliance checker
// Represents regulatory bodies and authorities that issue medicine import regulations.

/**
 * Authority model representing a regulatory body that issues medicine-related
 * rules, regulations, or guidance for international travel.
 */
export const authoritySchema = {
  // Unique identifier for this authority
  id: String,

  // Official name of the authority/regulatory body
  name: String,

  // Short name or acronym (e.g., "CDSCO", "FDA", "MPCB")
  shortName: String,

  // Jurisdiction level (national, state, municipal, international)
  jurisdictionLevel: String,

  // Geographic jurisdiction (country or region)
  jurisdiction: String,

  // Contact information
  contact: {
    // Official website/portal URL
    website: String,

    // General email contact
    email: String,

    // Phone number (if publicly available)
    phone: String,
  },

  // Areas of regulatory responsibility
  responsibilityAreas: Array, // e.g., ["medicine-import", "controlled-substances", " prescription-validation"]

  // Official documents or publications issued by this authority
  officialDocuments: Array, // List of { title, type, canonicalUrl, effectiveDate }

  // Whether this authority has specific rules for Indian travellers
  rulesForIndianTravellers: Boolean,

  // Metadata about when this authority's data was last updated
  lastUpdated: String,

  // Source/freshness metadata
  sourceFreshness: {
    // Days since last data update
    daysSinceLastUpdate: Number,

    // Whether the authority's data needs refreshing
    needsRefresh: Boolean,
  },

  // Operational status
  status: {
    // Whether the authority is active/operational
    active: Boolean,

    // Whether the authority's online services are currently available
    servicesAvailable: Boolean,
  },
}

/**
 * Creates a new authority model instance with default values.
 * @param {Object} opts - Options for creating the authority
 * @param {string} opts.id - Authority ID
 * @param {string} opts.name - Authority name
 * @param {string} opts.shortName - Authority short name/acronym
 * @param {string} opts.jurisdictionLevel - Jurisdiction level
 * @param {string} opts.jurisdiction - Geographic jurisdiction
 * @param {Object} opts.contact - Contact information
 * @param {Array} opts.responsibilityAreas - Areas of regulatory responsibility
 * @param {Array} opts.officialDocuments - Official documents
 * @param {boolean} opts.rulesForIndianTravellers - Whether rules exist for Indian travellers
 * @param {string} opts.lastUpdated - Last update timestamp
 * @param {Object} opts.sourceFreshness - Source freshness metadata
 * @param {Object} opts.status - Status flags
 * @returns {Object} Authority model instance
 */
export function createAuthority(opts = {}) {
  return {
    id: opts.id || '',
    name: opts.name || '',
    shortName: opts.shortName || '',
    jurisdictionLevel: opts.jurisdictionLevel || 'national',
    jurisdiction: opts.jurisdiction || '',
    contact: opts.contact || {
      website: '',
      email: '',
      phone: '',
    },
    responsibilityAreas: opts.responsibilityAreas || [],
    officialDocuments: opts.officialDocuments || [],
    rulesForIndianTravellers: opts.rulesForIndianTravellers || false,
    lastUpdated: opts.lastUpdated || new Date().toISOString(),
    sourceFreshness: {
      daysSinceLastUpdate: opts.sourceFreshness?.daysSinceLastUpdate ?? 0,
      needsRefresh: opts.sourceFreshness?.needsRefresh ?? false,
    },
    status: {
      active: opts.status?.active !== false,
      servicesAvailable: opts.status?.servicesAvailable !== false,
    },
  }
}

/**
 * Validates an authority model instance.
 * @param {Object} auth - Authority model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateAuthority(auth) {
  const errors = []

  if (!auth.id) errors.push('Authority ID is required')
  if (!auth.name) errors.push('Authority name is required')
  if (!auth.jurisdiction) errors.push('Jurisdiction is required')

  return {
    isValid: errors.length === 0,
    errors,
  }
}
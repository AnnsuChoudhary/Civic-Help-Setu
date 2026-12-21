// Destination model for international travel compliance checker
// Represents a country's prescription and medicine import regulations

/**
 * Country or region destination for medicine import compliance checking.
 * Contains regulatory information, official sources, and entry requirements.
 */
export const destinationSchema = {
  // Unique identifier (ISO 3166-1 alpha-2 country code or custom ID)
  id: String,

  // Official country name
  name: String,

	// ISO 3166-1 alpha-2 country code
  countryCode: String,

  // Official name of the regulatory authority governing medicine imports
  regulatoryAuthority: String,

  // Medicine classification system used (e.g., "Schedule H", "Schedule X", "PBS", etc.)
  medicineClassification: String,

  // Whether the country has reciprocal medicine recognition with India
  hasReciprocalAgreementWithIndia: Boolean,

  // List of controlled substances that have special restrictions
  controlledSubstances: Array,

  // General entry requirements for carrying medicines
  generalEntryRequirements: Array,

  // Official source links with metadata
  source: {
    // Issuing authority (e.g., "Ministry of Health", "FDA", "CDC")
    issuingAuthority: String,

    // Canonical URL to the official regulation/source
    canonicalUrl: String,

    // Date the regulation took effect (YYYY-MM-DD)
    effectiveDate: String,

    // Date the source was last verified/validated (YYYY-MM-DD)
    lastVerified: String,

    // Version of the regulation, if applicable
    version: String,

    // Freshness check metadata
    freshness: {
      // Number of days since last verification
      daysSinceLastVerified: Number,

      // Whether the source needs re-verification
      needsReVerification: Boolean,
    },
  },

  // Transit-specific requirements (for layovers, connecting flights)
  transitRequirements: {
    // Whether transit through this country has special rules
    hasSpecialTransitRules: Boolean,

    // Additional documentation needed for transit
    transitDocumentation: Array,

    // Minimum connection time considerations
    connectionTimeConsiderations: String,
  },

  // Airline-specific policies that may apply
  airlinePolicies: Array,

  // Status flags
  status: {
    // Whether regulations are currently active
    active: Boolean,

    // Whether data has stale-content warnings
    staleWarning: Boolean,

    // Last update timestamp
    lastUpdated: String,
  },
}

/**
 * Creates a new destination model instance with default values.
 * @param {Object} opts - Options for creating the destination
 * @param {string} opts.id - Destination ID
 * @param {string} opts.name - Country name
 * @param {string} opts.countryCode - ISO country code
 * @param {string} opts.regulatoryAuthority - Regulatory authority name
 * @param {string} opts.medicineClassification - Medicine classification system
 * @param {boolean} opts.hasReciprocalAgreementWithIndia - Whether reciprocal agreement exists
 * @param {Array} opts.controlledSubstances - List of controlled substances
 * @param {Array} opts.generalEntryRequirements - General entry requirements
 * @param {Object} opts.source - Source metadata
 * @param {boolean} opts.status.active - Whether regulations are active
 * @param {boolean} opts.status.staleWarning - Whether stale warning applies
 * @param {string} opts.status.lastUpdated - Last update timestamp
 * @param {Object} opts.transitRequirements - Transit-specific requirements
 * @param {Array} opts.airlinePolicies - Airline-specific policies
 * @returns {Object} Destination model instance
 */
export function createDestination(opts = {}) {
  const defaultSource = {
    issuingAuthority: '',
    canonicalUrl: '',
    effectiveDate: '',
    lastVerified: '',
    version: '',
    freshness: {
      daysSinceLastVerified: 0,
      needsReVerification: false,
    },
  }

  return {
    id: opts.id || '',
    name: opts.name || '',
    countryCode: opts.countryCode || '',
    regulatoryAuthority: opts.regulatoryAuthority || '',
    medicineClassification: opts.medicineClassification || '',
    hasReciprocalAgreementWithIndia: opts.hasReciprocalAgreementWithIndia || false,
    controlledSubstances: opts.controlledSubstances || [],
    generalEntryRequirements: opts.generalEntryRequirements || [],
    source: opts.source || { ...defaultSource },
    transitRequirements: opts.transitRequirements || {
      hasSpecialTransitRules: false,
      transitDocumentation: [],
      connectionTimeConsiderations: '',
    },
    airlinePolicies: opts.airlinePolicies || [],
    status: {
      active: opts.status?.active !== false,
      staleWarning: opts.status?.staleWarning || false,
      lastUpdated: opts.status?.lastUpdated || new Date().toISOString(),
    },
  }
}

/**
 * Validates a destination model instance.
 * @param {Object} dest - Destination model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateDestination(dest) {
  const errors = []

  if (!dest.id) errors.push('Destination ID is required')
  if (!dest.name) errors.push('Destination name is required')
  if (!dest.countryCode) errors.push('Country code is required')
  if (!dest.regulatoryAuthority) errors.push('Regulatory authority is required')
  if (!dest.medicineClassification) errors.push('Medicine classification is required')

  // Validate source metadata
  const source = dest.source
  if (!source.issuingAuthority) errors.push('Source issuing authority is required')
  if (!source.canonicalUrl) errors.push('Source canonical URL is required')
  if (!source.effectiveDate) errors.push('Source effective date is required')
  if (!source.lastVerified) errors.push('Source last verified date is required')

  // Validate freshness
  const freshness = source.freshness
  if (freshness.daysSinceLastVerified > 365) {
    errors.push(`Source has not been verified in ${freshness.daysSinceLastVerified} days (max 365)`)
    freshness.needsReVerification = true
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}
// Service provider model for international travel compliance checker
// Represents airlines, travel agencies, pharmacies, and other service providers
// that may have policies affecting medicine carriage.

/**
 * Service provider model representing airlines, travel agencies,
 * pharmacies, or other entities that may have policies affecting
 * medicine carriage during international travel.
 */
export const serviceProviderSchema = {
  // Unique identifier for this service provider
  id: String,

  // Type of service provider (e.g., "airline", "travel-agency", "pharmacy", "customs-bureau")
  providerType: String,

  // Name of the service provider
  name: String,

  // IATA code for airlines, or other identifying code
  identifierCode: String,

  // Country or region where the provider operates
  operatingCountry: String,

  // Policies related to medicine carriage
  medicinePolicies: {
    // Whether the provider allows carrying prescription medicines
    allowsPrescriptionMedicines: Boolean,

    // Whether the provider requires advance notification
    requiresAdvanceNotification: Boolean,

    // Maximum quantity allowed per passenger
    maximumQuantity: String,

    // Whether medicines must be in original packaging
    requiresOriginalPackaging: Boolean,

    // Whether a doctor's letter is required
    requiresDoctorLetter: Boolean,

    // Whether controlled substances are restricted
    restrictsControlledSubstances: Boolean,

    // Special handling requirements
    specialHandlingRequirements: String,

    // Country-specific policy overrides
    countryOverrides: Array, // List of { countryCode, policyDetails }
  },

  // General travel policies
  generalPolicies: Array,

  // Contact information
  contact: {
    // Customer service website/portal
    website: String,

    // Customer service email
    email: String,

    // Customer service phone
    phone: String,
  },

  // Availability status
  availability: {
    // Whether the provider's policies are currently active
    active: Boolean,

    // Whether policies are subject to change
    policiesSubjectToChange: Boolean,

    // Last update timestamp
    lastUpdated: String,
  },

  // Source/freshness metadata
  sourceFreshness: {
    // Days since policies were last updated
    daysSinceLastUpdate: Number,

    // Whether policies need refreshing
    needsRefresh: Boolean,
  },

  // Whether the provider's policies have been verified/validated
  policiesVerified: Boolean,
}

/**
 * Creates a new service provider model instance with default values.
 * @param {Object} opts - Options for creating the service provider
 * @param {string} opts.id - Provider ID
 * @param {string} opts.providerType - Type of provider
 * @param {string} opts.name - Provider name
 * @param {string} opts.identifierCode - Provider identifier code
 * @param {string} opts.operatingCountry - Operating country
 * @param {Object} opts.medicinePolicies - Medicine policies
 * @param {Array} opts.generalPolicies - General policies
 * @param {Object} opts.contact - Contact information
 * @param {Object} opts.availability - Availability status
 * @param {Object} opts.sourceFreshness - Source freshness metadata
 * @param {boolean} opts.policiesVerified - Whether policies are verified
 * @returns {Object} Service provider model instance
 */
export function createServiceProvider(opts = {}) {
  return {
    id: opts.id || '',
    providerType: opts.providerType || 'airline',
    name: opts.name || '',
    identifierCode: opts.identifierCode || '',
    operatingCountry: opts.operatingCountry || '',
    medicinePolicies: opts.medicinePolicies || {
      allowsPrescriptionMedicines: true,
      requiresAdvanceNotification: false,
      maximumQuantity: '',
      requiresOriginalPackaging: false,
      requiresDoctorLetter: false,
      restrictsControlledSubstances: false,
      specialHandlingRequirements: '',
      countryOverrides: [],
    },
    generalPolicies: opts.generalPolicies || [],
    contact: opts.contact || {
      website: '',
      email: '',
      phone: '',
    },
    availability: {
      active: true,
      policiesSubjectToChange: true,
      lastUpdated: new Date().toISOString(),
    },
    sourceFreshness: {
      daysSinceLastUpdate: 0,
      needsRefresh: false,
    },
    policiesVerified: false,
  }
}

/**
 * Validates a service provider model instance.
 * @param {Object} provider - Service provider model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateServiceProvider(provider) {
  const errors = []

  if (!provider.id) errors.push('Service provider ID is required')
  if (!provider.providerType) errors.push('Provider type is required')
  if (!provider.name) errors.push('Provider name is required')

  return {
    isValid: errors.length === 0,
    errors,
  }
}
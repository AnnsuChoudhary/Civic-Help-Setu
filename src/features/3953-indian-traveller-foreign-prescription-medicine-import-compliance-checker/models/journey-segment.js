// Journey segment model for international travel compliance checker
// Represents a segment of a traveller's journey with route, mode, and transit information.

/**
 * A segment of a traveller's international journey.
 * Links origin, destination(s), transit points, and mode of travel.
 */
export const journeySegmentSchema = {
  // Unique identifier for this journey segment
  id: String,

  // Origin country (where the traveller is departing from)
  origin: {
    countryId: String,
    countryCode: String,
    name: String,
  },

  // Primary destination country
  destination: {
    countryId: String,
    countryCode: String,
    name: String,
  },

  // List of transit countries (for connecting flights, cruises, etc.)
  transitCountries: Array,

  // Mode of travel (e.g., "international-flight", "sea-cruise", "land-border-crossing")
  travelMode: String,

  // Departure date/time
  departureDate: String,

  // Expected arrival date/time
  arrivalDate: String,

  // Total distance or duration
  duration: String,

  // Specific route path (airway codes, border crossings, etc.)
  routePath: Array,

  // Associated checklist/tracking data for this segment
  checklist: {
    // Whether the segment has been processed
    processed: Boolean,

    // List of rules that apply to this segment
    applicableRules: Array,

    // Summary of compliance status
    complianceSummary: {
      // Number of requirements met
      requirementsMet: Number,

      // Number of requirements not applicable
      requirementsNotApplicable: Number,

      // Number of requirements missing or flagged
      requirementsFlagged: Number,

      // Overall compliance status
      status: String, // "compliant", "non-compliant", "partial", "unknown"
    },
  },

  // Airline carrier for this segment
  carrier: {
    name: String,
    iataCode: String,
    specificPolicies: Array,
  },

  // Visa or entry requirements status
  entryRequirements: {
    visaRequired: Boolean,
    visaStatus: String, // "approved", "pending", "rejected", "notRequired"
    eTARequired: Boolean,
  },

  // Status flags
  status: {
    // Whether the segment data is complete
    dataComplete: Boolean,

    // Whether route selection is finalized
    routeFinalized: Boolean,

    // Last update timestamp
    lastUpdated: String,
  },
}

/**
 * Creates a new journey segment model instance with default values.
 * @param {Object} opts - Options for creating the journey segment
 * @param {string} opts.id - Segment ID
 * @param {Object} opts.origin - Origin country info
 * @param {Object} opts.destination - Destination country info
 * @param {Array} opts.transitCountries - List of transit country info
 * @param {string} opts.travelMode - Mode of travel
 * @param {string} opts.departureDate - Departure date/time
 * @param {string} opts.arrivalDate - Arrival date/time
 * @param {string} opts.duration - Duration
 * @param {Array} opts.routePath - Route path details
 * @param {Object} opts.carrier - Carrier info
 * @param {Object} opts.entryRequirements - Entry requirements
 * @param {boolean} opts.status.dataComplete - Whether data is complete
 * @param {boolean} opts.status.routeFinalized - Whether route is finalized
 * @param {string} opts.status.lastUpdated - Last update timestamp
 * @returns {Object} Journey segment model instance
 */
export function createJourneySegment(opts = {}) {
  return {
    id: opts.id || '',
    origin: opts.origin || {
      countryId: '',
      countryCode: '',
      name: '',
    },
    destination: opts.destination || {
      countryId: '',
      countryCode: '',
      name: '',
    },
    transitCountries: opts.transitCountries || [],
    travelMode: opts.travelMode || 'international-flight',
    departureDate: opts.departureDate || '',
    arrivalDate: opts.arrivalDate || '',
    duration: opts.duration || '',
    routePath: opts.routePath || [],
    checklist: {
      processed: false,
      applicableRules: [],
      complianceSummary: {
        requirementsMet: 0,
        requirementsNotApplicable: 0,
        requirementsFlagged: 0,
        status: 'unknown',
      },
    },
    carrier: opts.carrier || {
      name: '',
      iataCode: '',
      specificPolicies: [],
    },
    entryRequirements: {
      visaRequired: false,
      visaStatus: 'notRequired',
      eTARequired: false,
    },
    status: {
      dataComplete: false,
      routeFinalized: false,
      lastUpdated: new Date().toISOString(),
    },
  }
}

/**
 * Validates a journey segment model instance.
 * @param {Object} segment - Journey segment model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateJourneySegment(segment) {
  const errors = []

  if (!segment.id) errors.push('Journey segment ID is required')
  if (!segment.origin?.countryId) errors.push('Origin country ID is required')
  if (!segment.destination?.countryId) errors.push('Destination country ID is required')
  if (!segment.travelMode) errors.push('Travel mode is required')

  return {
    isValid: errors.length === 0,
    errors,
  }
}
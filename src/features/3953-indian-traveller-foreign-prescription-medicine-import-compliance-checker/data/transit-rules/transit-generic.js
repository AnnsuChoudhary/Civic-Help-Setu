// Generic transit rules for international travel
// Covers general transit requirements that apply across multiple countries and airlines.
// Important: Transit rules are separated from destination rules as per requirements.

/**
 * Transit rules that apply when passing through a country during international travel.
 * These rules are distinct from destination country regulations.
 */

/**
 * General transit medicine carry rules
 */
export const GENERAL_TRANSIT_RULES = {
  // Whether medicines can be carried in carry-on luggage
  carryOnMedicinesAllowed: true,

  // Whether medicines can be carried in checked luggage
  checkedLuggageMedicinesAllowed: true,

  // Whether medicines must remain with the traveller during transit
  medicinesMustStayWithTraveller: true,

  // Minimum documentation required for transit
  minimumDocumentation: [
    'Prescription copy',
    'Doctor\'s letter (for prescription medicines)',
  ],

  // Quantity limits during transit
  quantityLimits: {
    carryOn: 'Standard personal use quantity',
    checkedLuggage: 'Larger quantities allowed but may require declaration',
  },

  // Special handling for temperature-sensitive medicines
  temperatureSensitive: {
    refrigeratedMedicinesAllowedInCarryOn: true,
    airlineNotificationRequired: true,
    coolingPackAllowedInCarryOn: true,
  },
}

/**
 * Transit rules by region/route type.
 */

/**
 * Transit rules for Middle East carriers (Emirates, Etihad, Qatar Airways)
 * that Indian travellers commonly use.
 */
export const MIDDLE_EAST_CARRIER_TRANSIT = {
  airlineSpecificRules: true,

  // Emirates medicine policy summary
  emirates: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlled: true,
    maximumCarryOnQuantity: '15 tablets/capsules (conservative)',
    checkedLuggageAllowed: true,
    requiresDeclaration: false, // Unless controlled substance,
  },

  // Etihad medicine policy summary
  etihad: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlled: true,
    maximumCarryOnQuantity: 'As per destination country rules',
    checkedLuggageAllowed: true,
    requiresDeclaration: 'If exceeding 30-day supply',
  },

  // Qatar Airways medicine policy summary
  qatarAirways: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlled: true,
    maximumCarryOnQuantity: 'As per destination country regulations',
    checkedLuggageAllowed: true,
    requiresDeclaration: 'For controlled substances only',
  },
}

/**
 * Transit rules for European carriers (Lufthansa, Air France, etc.)
 */
export const EUROPEAN_CARRIER_TRANSIT = {
  airlineSpecificRules: true,

  // General European carrier policies
  general: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlled: true,
    maximumCarryOnQuantity: 'As per destination country',
    checkedLuggageAllowed: true,
    europeanUnionContext: {
      // EU has free movement, but non-EU countries have own rules
      euMemberStateRules: 'Vary by country - Schengen area has harmonized some rules',
      nonEuCountryRules: 'Each country has individual regulations',
    },
  },
}

/**
 * Transit rules for US-bound flights from India (direct or connecting).
 * Important: These are transit rules, not US destination rules.
 */
export const US_BOUND_TRANSIT = {
  // Transit through US airports (even if not final destination)
  transitThroughUSA: {
    requiresDeclarationAtUSPort: true,
    cbpInteraction: 'May be questioned by CBP even in transit',
    documentationRequired: [
      'Prescription copy',
      'Doctor\'s letter',
      'Medicine in original packaging',
    ],
    quantityLimits: '30-day supply recommended even in transit',
  },

  // Airline policies for US-bound flights
  airlinePolicies: {
    requiresAdvanceNotification: 'Some airlines require 72+ hours notice for '
      'controlled substances or large quantities',
    specialAssistance: ' Airlines may offer assistance but cannot provide '
      'legal advice on import rules',
  },
}

/**
 * Gets transit-specific rules for a given route.
 * @param {Object} routeInfo - Route information including transit countries and carrier
 * @returns {Object} Transit rules applicable to the route
 */
export function getTransitRules(routeInfo) {
  const rules = { ...GENERAL_TRANSIT_RULES }

  // Add region-specific rules based on transit countries
  if (routeInfo.transitCountries) {
    for (const transitCountry of routeInfo.transitCountries) {
      const countryCode = transitCountry.countryCode

      // Middle East transit
      if (['AE', 'BH', 'EG', 'IQ', 'JO', 'KW', 'LB', 'OM', 'QA', 'SA', 'SY', 'AE'].includes(
        countryCode
      )) {
        const middleEast = MIDDLE_EAST_CARRIER_TRANSIT
        if (middleEast.airlineSpecificRules) {
          // Merge carrier-specific rules
          Object.assign(rules, { ...middleEast })
        }
      }

      // Europe transit
      if (['AD', 'AL', 'AD', 'AT', 'BY', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI',
        'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'MD',
        'MC', 'ME', 'NL', 'NO', 'PL', 'PT', 'RO', 'RU', 'SM', 'RS', 'SK', 'SI', 'ES',
        'SE', 'CH', 'UA', 'GB'].includes(countryCode)
      ) {
        const europe = EUROPEAN_CARRIER_TRANSIT
        if (europe.airlineSpecificRules) {
          Object.assign(rules, { ...europe.general })
        }
      }

      // US transit
      if (countryCode === 'US') {
        Object.assign(rules, US_BOUND_TRANSIT)
      }
    }
  }

  return rules
}

/**
 * Validates transit compliance for a traveller's medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @param {Object} routeInfo - Route information with transit details
 * @returns {Object} Validation result with compliance status and notes
 */
export function validateTransitCompliance(travellerNeed, routeInfo) {
  const violations = []
  const notes = []

  const transitRules = getTransitRules(routeInfo || {})

  // Check carry-on allowance
  if (travellerNeed.requiresSpecialHandling && !transitRules.temperatureSensitive) {
    notes.push(
      'Medicine requires special handling - verify airline policies '
        'for carrying temperature-sensitive medicines in transit.',
    )
  }

  // Check documentation
  if (!travellerNeed.hasDoctorLetter && travellerNeed.classification !== 'OTC') {
    notes.push(
      'Recommendation: Carry doctor\'s letter for transit, as some '
        'countries may request documentation even for transit passengers.',
    )
  }

  // Check quantity limits
  if (travellerNeed.carriedQuantity) {
    const qty = travellerNeed.carriedQuantity
    const unit = travellerNeed.quantityUnit || 'tablets'

    // General transit recommendation: 30-day supply
    const maxRecommended = 30

    if (unit === 'tablets' || unit === 'capsules') {
      const qtyNum = parseInt(qty, 10)
      if (qtyNum > maxRecommended) {
        notes.push(
          `Quantity of ${qty} ${unit} exceeds 30-day supply recommendation for transit. `
            + 'Ensure you have proper documentation.',
        )
      }
    }
  }

  return {
    isCompliant: violations.length === 0,
    violations,
    notes,
    transitRulesApplied: transitRules,
  }
}
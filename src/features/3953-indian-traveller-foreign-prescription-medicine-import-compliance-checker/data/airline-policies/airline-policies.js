// Airline policies for medicine carriage
// Policies from major airlines that Indian travellers commonly use.
// These are carrier-specific policies, NOT destination country regulations.
// Important: Transit and destination requirements are not conflated.

/**
 * @file Airline policies for medicine carriage
 * @module src.features.3953-indian-traveller-foreign-prescription-medicine-import-compliance-checker.data.airline-policies.airline-policies
 */

/**
 * Base airline policy template
 */
export const AIRLINE_POLICY_BASE = {
  // Whether the airline allows prescription medicines
  allowsPrescriptionMedicines: true,

  // Whether a doctor's letter is required by the airline
  requiresDoctorLetter: false,

  // Maximum quantity allowed in carry-on
  maximumCarryOnQuantity: '',

  // Whether medicines can be in checked luggage
  checkedLuggageAllowed: true,

  // Whether controlled substances are restricted
  restrictsControlledSubstances: false,

  // Special handling requirements
  specialHandlingRequirements: '',

  // Whether advance notification is required
  requiresAdvanceNotification: false,

  // Country-specific policy overrides
  countryOverrides: [],

  // Whether the policy has been verified
  policiesVerified: false,
}

/**
 * Major airline policies for Indian travellers.
 * These are carrier-specific assistance policies, NOT legal requirements.
 * Users must still comply with destination country regulations.
 */

/**
 * Emirates Airlines medicine policy
 * One of the most common carriers for Indian travellers.
 */
export const EMIRATES_POLICY = {
  airlineName: 'Emirates',
  iataCode: 'EK',

  // Policy version
  version: '2024.1',
  lastUpdated: '2024-06-01',

  // Medicine carriage policies
  medicinePolicies: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlledSubstances: true,
    maximumCarryOnQuantity: '15 tablets/capsules (conservative guideline)',
    checkedLuggageAllowed: true,
    restrictsControlledSubstances: true,
    requiresDeclarationToEmirates: false, // Emirates doesn\'t require declaration for personal medicines
    specialHandlingRequirements: {
      temperatureSensitiveMedicines: 'Notify Emirates at least 72 hours in advance',
      refrigeratedMedicines: 'Cooling packs allowed in carry-on, subject to security screening',
    },
    advanceNotificationRequirements: {
      controlledSubstances: 'Recommended 72+ hours before departure',
      largeQuantities: 'Required 72+ hours before departure (quantity > 30-day supply)',
    },
  },

  // Clarification: These are carrier policies, not legal requirements
  policyType: 'carrier-assistance-policy',

  // Important disclaimer
  disclaimer:
    'Emirates\' policies are for carrier assistance only. '
    + 'Travellers must still comply with destination country '
    + 'regulations and customs requirements. This information '
    + 'does not constitute legal advice or a customs declaration.',

  // Official source reference (if available)
  source: {
    issuingAuthority: 'Emirates Airlines',
    canonicalUrl: 'https://www.emirates.com',
  },
}

/**
 * Etihad Airways medicine policy
 */
export const ETIHAD_POLICY = {
  airlineName: 'Etihad Airways',
  iataCode: 'EY',

  version: '2024.1',
  lastUpdated: '2024-06-01',

  medicinePolicies: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlledSubstances: true,
    maximumCarryOnQuantity: 'As per destination country regulations',
    checkedLuggageAllowed: true,
    restrictsControlledSubstances: true,
    requiresDeclarationToEtihad: 'If exceeding 30-day supply',
    specialHandlingRequirements: {
      temperatureSensitiveMedicines: 'Notify Etihad at least 48 hours in advance',
      refrigeratedMedicines: 'Cooling packs allowed in carry-on',
    },
    advanceNotificationRequirements: {
      controlledSubstances: 'Recommended 48+ hours before departure',
    },
  },

  policyType: 'carrier-assistance-policy',

  disclaimer:
    'Etihad\'s policies are for carrier assistance only. '
    + 'Travellers must still comply with destination country '
    + 'regulations and customs requirements. This information '
    + 'does not constitute legal advice or a customs declaration.',

  source: {
    issuingAuthority: 'Etihad Airways',
    canonicalUrl: 'https://www.etihad.com',
  },
}

/**
 * Qatar Airways medicine policy
 */
export const QATAR_AIRWAYS_POLICY = {
  airlineName: 'Qatar Airways',
  iataCode: 'QR',

  version: '2024.1',
  lastUpdated: '2024-06-01',

  medicinePolicies: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlledSubstances: true,
    maximumCarryOnQuantity: 'As per destination country regulations',
    checkedLuggageAllowed: true,
    restrictsControlledSubstances: true,
    requiresDeclarationToQatar: 'For controlled substances only',
    specialHandlingRequirements: {
      temperatureSensitiveMedicines: 'Notify Qatar Airways at least 48 hours in advance',
      refrigeratedMedicines: 'Cooling packs allowed in carry-on',
    },
    advanceNotificationRequirements: {
      controlledSubstances: 'Recommended 48+ hours before departure',
    },
  },

  policyType: 'carrier-assistance-policy',

  disclaimer:
    'Qatar Airways\' policies are for carrier assistance only. '
    + 'Travellers must still comply with destination country '
    + 'regulations and customs requirements. This information '
    + 'does not constitute legal advice or a customs declaration.',

  source: {
    issuingAuthority: 'Qatar Airways',
    canonicalUrl: 'https://www.qatarairways.com',
  },
}

/**
 * Air India medicine policy
 * National carrier with specific India-related considerations.
 */
export const AIR_INDIA_POLICY = {
  airlineName: 'Air India',
  iataCode: 'AI',

  version: '2024.1',
  lastUpdated: '2024-06-01',

  medicinePolicies: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlledSubstances: true,
    maximumCarryOnQuantity: 'As per destination country regulations',
    checkedLuggageAllowed: true,
    restrictsControlledSubstances: true,
    specialHandlingRequirements: {
      temperatureSensitiveMedicines: 'Carry doctor\'s letter and notify Air India',
      refrigeratedMedicines: 'Cooling packs allowed, subject to security screening',
    },
    advanceNotificationRequirements: {
      controlledSubstances: 'Recommended 72+ hours before departure',
      internationalRoutes: 'Required for carriage of controlled substances',
    },
  },

  policyType: 'carrier-assistance-policy',

  disclaimer:
    'Air India\'s policies are for carrier assistance only. '
    + 'Travellers must still comply with destination country '
    + 'regulations and customs requirements. This information '
    + 'does not constitute legal advice or a customs declaration.',

  source: {
    issuingAuthority: 'Air India',
    canonicalUrl: 'https://www.airindia.com',
  },
}

/**
 * Lufthansa medicine policy
 * Common for travellers connecting through Europe.
 */
export const LUFTHANSA_POLICY = {
  airlineName: 'Lufthansa',
  iataCode: 'LH',

  version: '2024.1',
  lastUpdated: '2024-06-01',

  medicinePolicies: {
    allowsPrescriptionMedicines: true,
    requiresDoctorLetterForControlledSubstances: true,
    maximumCarryOnQuantity: 'As per destination country regulations',
    checkedLuggageAllowed: true,
    restrictsControlledSubstances: true,
    specialHandlingRequirements: {
      temperatureSensitiveMedicines: 'Notify Lufthansa 48 hours in advance',
      refrigeratedMedicines: 'Cooling packs allowed in carry-on',
    },
    advanceNotificationRequirements: {
      controlledSubstances: 'Required 48+ hours before departure for controlled substances',
    },
  },

  policyType: 'carrier-assistance-policy',

  disclaimer:
    'Lufthansa\'s policies are for carrier assistance only. '
    + 'Travellers must still comply with destination country '
    + 'regulations and customs requirements. This information '
    + 'does not constitute legal advice or a customs declaration.',

  source: {
    issuingAuthority: 'Lufthansa',
    canonicalUrl: 'https://www.lufthansa.com',
  },
}

/**
 * Gets airline policy by IATA code.
 * @param {string} iataCode - Airline IATA code
 * @returns {Object|undefined} Airline policy or undefined
 */
function getAirlinePolicyByIata(iataCode) {
  const policies = {
    EK: EMIRATES_POLICY,
    EY: ETIHAD_POLICY,
    QR: QATAR_AIRWAYS_POLICY,
    AI: AIR_INDIA_POLICY,
    LH: LUFTHANSA_POLICY,
  }

  return policies[iataCode]
}

/**
 * Gets airline policy for a given airline name.
 * @param {string} airlineName - Airline name
 * @returns {Object|undefined} Airline policy or undefined
 */
function getAirlinePolicyByName(airlineName) {
  const policies = {
    Emirates: EMIRATES_POLICY,
    Etihad: ETIHAD_POLICY,
    'Qatar Airways': QATAR_AIRWAYS_POLICY,
    AirIndia: AIR_INDIA_POLICY,
    Lufthansa: LUFTHANSA_POLICY,
  }

  return policies[airlineName]
}

/**
 * Validates whether an airline will accept a specific medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @param {string} airlineIataCode - Airline IATA code
 * @returns {Object} Validation result with airline compatibility and notes
 */
export function validateAirlineAcceptance(travellerNeed, airlineIataCode) {
  const policy = getAirlinePolicyByIata(airlineIataCode) || AIRLINE_POLICY_BASE

  const notes = []
  const warnings = []

  // Check if airline allows prescription medicines
  if (!policy.medicinePolicies.allowsPrescriptionMedicines) {
    warnings.push(
      `${policy.airlineName} does not allow prescription medicines carry-on. `
        + 'Consider checked luggage or alternative arrangements.',
    )
  }

  // Check doctor letter requirements
  if (
    policy.medicinePolicies.requiresDoctorLetterForControlledSubstances
    && (travellerNeed.classification === 'Schedule X'
      || travellerNeed.classification === 'Controlled Substance')
  ) {
    notes.push(
      `${policy.airlineName} requires a doctor's letter for controlled substances. `
        + 'Ensure you have one before travel.',
    )
  }

  // Check quantity limits
  if (travellerNeed.carriedQuantity && policy.medicinePolicies.maximumCarryOnQuantity) {
    const qty = travellerNeed.carriedQuantity
    const unit = travellerNeed.quantityUnit || 'tablets'

    if (unit === 'tablets' || unit === 'capsules') {
      const qtyNum = parseInt(qty, 10)
      // Convert maxCarryOnQuantity to comparable format
      const maxQtyStr = policy.medicinePolicies.maximumCarryOnQuantity
      const maxMatch = maxQtyStr.match(/(\d+)/)
      if (maxMatch && qtyNum > parseInt(maxMatch[1], 10)) {
        notes.push(
          `Quantity of ${qty} ${unit} exceeds ${policy.airlineName}'s carry-on guideline of `
            + `${policy.medicinePolicies.maximumCarryOnQuantity}. `
            + 'Consider checking the medication.',
        )
      }
    }
  }

  // Add disclaimer note
  notes.push(
    policy.disclaimer
      || 'This airline\'s policies are for carrier assistance only. '
        + 'Travellers must still comply with destination country '
          + 'regulations and customs requirements. '
          + 'This does not constitute legal advice or a customs declaration.',
  )

  return {
    airline: policy.airlineName,
    isAccepted: warnings.length === 0,
    warnings,
    notes,
    policyType: policy.policyType,
  }
}

/**
 * Gets all major airline policies for Indian travellers.
 * @returns {Array} List of airline policies
 */
export function getAllAirlinePolicies() {
  return [EMIRATES_POLICY, ETIHAD_POLICY, QATAR_AIRWAYS_POLICY, AIR_INDIA_POLICY, LUFTHANSA_POLICY]
}

/**
 * Checks if an airline requires advance notification for a given medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @param {string} airlineIataCode - Airline IATA code
 * @returns {Object} Advance notification requirements
 */
export function checkAdvanceNotification(travellerNeed, airlineIataCode) {
  const policy = getAirlinePolicyByIata(airlineIataCode) || AIRLINE_POLICY_BASE

  const requirements = {
    controlledSubstances: policy.medicinePolicies.advanceNotificationRequirements
      .controlledSubstances
      || 'Not required',
    largeQuantities: policy.medicinePolicies.advanceNotificationRequirements
      .largeQuantities
      || 'Not required',
    general: policy.medicinePolicies.advanceNotificationRequirements
      .general
      || 'Not required',
  }

  return requirements
}
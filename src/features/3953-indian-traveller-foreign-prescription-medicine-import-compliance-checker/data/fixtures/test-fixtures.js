// Test fixtures for Indian Traveller Foreign Prescription and Medicine Import
// Compliance Checker - NSOC26 Issue #3953
// Includes fixtures for multiple destinations and transit combinations.

/**
 * Fixture: US-bound travel with prescription medicine
 * Common scenario: Indian traveller going to USA with chronic condition medicine
 */
export const US_BOUND_PRESCRIPTION_FIXTURE = {
  id: 'fixture-us-prescription',
  name: 'US-Bound Prescription Medicine',
  description: 'Indian traveller carrying prescription medicine to United States',

  // Route information
  origin: {
    countryCode: 'IN',
    name: 'India',
  },
  destination: {
    countryCode: 'US',
    name: 'United States',
  },
  transitCountries: [
    { countryCode: 'AE', name: 'United Arab Emirates' }, // Common transit via Dubai
  ],
  travelMode: 'international-flight',
  departureDate: '2025-01-15',
  arrivalDate: '2025-01-30',

  // Traveller need
  travellerNeed: {
    id: 'need-us-001',
    type: 'prescription-medicine',
    brandName: 'Telma 40 (Telmisartan)',
    genericName: 'Telmisartan',
    classification: 'Schedule H',
    prescriptionCountry: 'India',
    prescriptionDate: '2024-12-01',
    prescribingDoctor: {
      name: 'Dr. Sunil Sharma',
      licenseNumber: 'MC-12345',
      registrationNumber: 'RC-67890',
    },
    prescribedQuantity: '30',
    carriedQuantity: '30',
    quantityUnit: 'tablets',
    inOriginalPackaging: true,
    hasDoctorLetter: true,
    doctorLetterReference: 'DL-2024-12-001',
    storageRequirements: 'Store at room temperature (15-30°C)',
    requiresSpecialHandling: false,
    accessibilityNeeds: [],
    countryRestrictions: [],
    customsDeclaration: {
      declared: true,
      declarationReference: 'CD-2025-01-15',
      lastUpdated: '2025-01-10',
    },
    source: {
      issuingAuthority: 'Local Clinic',
      canonicalUrl: '',
      effectiveDate: '2024-12-01',
      lastVerified: '2025-01-10',
      version: '1.0',
    },
    status: {
      complete: true,
      hasConflictingRules: true, // US regulations may conflict
      rulesFullyKnown: true,
      lastUpdated: '2025-01-10',
    },
  },

  // Expected compliance results
  expectedCompliance: {
    overallStatus: 'potentially-compliant', // or 'conflicting' if violations found
    totalApplicable: 8,
    totalSatisfied: 5,
    totalFlagged: 1,
    totalConflicting: 2,
    notes: [
      'Doctor\'s letter present - good for US entry',
      'Quantity within 30-day supply',
      'Medicine in original packaging',
      'Controlled substance check recommended',
    ],
  },

  // Generated checklist summary
  generatedChecklist: {
    totalItems: 12,
    sections: ['Indian Export Requirements', 'Destination Country Regulations', 'Transit Requirements'],
    flaggedItems: 1, // Unknown rule or conflict
    conflictingItems: 2,
  },
}

/**
 * Fixture: UK-bound travel with controlled substance
 * Common scenario: Indian traveller going to UK with psychotropic medicine
 */
export const UK_BOUND_CONTROLLED_FIXTURE = {
  id: 'fixture-uk-controlled',
  name: 'UK-Bound Controlled Substance',
  description: 'Indian traveller carrying controlled substance to United Kingdom',

  // Route information
  origin: {
    countryCode: 'IN',
    name: 'India',
  },
  destination: {
    countryCode: 'GB',
    name: 'United Kingdom',
  },
  transitCountries: [],
  travelMode: 'international-flight',
  departureDate: '2025-02-01',
  arrivalDate: '2025-02-15',

  // Traveller need
  travellerNeed: {
    id: 'need-uk-001',
    type: 'controlled-substance',
    brandName: 'Clonazepam 2mg',
    genericName: 'Clonazepam',
    classification: 'Schedule X',
    prescriptionCountry: 'India',
    prescriptionDate: '2024-11-15',
    prescribingDoctor: {
      name: 'Dr. Anita Patel',
      licenseNumber: 'MC-54321',
      registrationNumber: 'RC-12345',
    },
    prescribedQuantity: '10',
    carriedQuantity: '10',
    quantityUnit: 'tablets',
    inOriginalPackaging: true,
    hasDoctorLetter: true,
    doctorLetterReference: 'DL-2024-11-001',
    storageRequirements: 'Keep refrigerated (2-8°C)',
    requiresSpecialHandling: true,
    accessibilityNeeds: ['hearing-impaired'],
    countryRestrictions: ['UK has specific controlled drug authorization requirements'],
    customsDeclaration: {
      declared: true,
      declarationReference: 'CD-2025-02-01',
      lastUpdated: '2025-01-20',
    },
    source: {
      issuingAuthority: 'Psychiatrist Clinic',
      canonicalUrl: '',
      effectiveDate: '2024-11-15',
      lastVerified: '2025-01-20',
      version: '1.0',
    },
    status: {
      complete: true,
      hasConflictingRules: true, // UK controlled drug rules are complex
      rulesFullyKnown: false, // Some UK rules uncertain
      lastUpdated: '2025-01-20',
    },
  },

  // Expected compliance results
  expectedCompliance: {
    overallStatus: 'conflicting',
    totalApplicable: 10,
    totalSatisfied: 4,
    totalFlagged: 3,
    totalConflicting: 3,
    notes: [
      'Doctor\'s letter present - required for UK controlled drugs',
      'Quantity within limits but special authorization may be needed',
      'Refrigeration requirement adds transit complexity',
      'Accessibility need (hearing-impaired) may affect documentation format',
    ],
  },

  // Generated checklist summary
  generatedChecklist: {
    totalItems: 15,
    sections: ['Indian Export Requirements', 'Destination Country Regulations', 'Transit Requirements', 'Carrier Policy'],
    flaggedItems: 3, // Some UK rules uncertain, accessibility needs
    conflictingItems: 3, // UK controlled drug rules, quantity limits
  },
}

/**
 * Fixture: UAE transit only (no final destination rules needed)
 * Common scenario: Indian traveller transiting through UAE
 */
export const UAE_TRANSIT_ONLY_FIXTURE = {
  id: 'fixture-uae-transit',
  name: 'UAE Transit Only',
  description: 'Indian traveller transiting through UAE without final destination rules',

  // Route information
  origin: {
    countryCode: 'IN',
    name: 'India',
  },
  destination: {
    countryCode: 'AE',
    name: 'United Arab Emirates',
  },
  transitCountries: [], // UAE is the destination/transit point
  travelMode: 'international-flight',
  departureDate: '2025-03-01',
  arrivalDate: '2025-03-02',

  // Traveller need
  travellerNeed: {
    id: 'need-uae-001',
    type: 'prescription-medicine',
    brandName: 'Insulin',
    genericName: 'Insulin',
    classification: 'Essential Medicine',
    prescriptionCountry: 'India',
    prescriptionDate: '2024-12-20',
    prescribingDoctor: {
      name: 'Dr. Raj Kumar',
      licenseNumber: 'MC-99887',
      registrationNumber: 'RC-77665',
    },
    prescribedQuantity: '30',
    carriedQuantity: '30',
    quantityUnit: 'ml (cartridges)',
    inOriginalPackaging: true,
    hasDoctorLetter: true,
    doctorLetterReference: 'DL-2024-12-020',
    storageRequirements: 'Refrigerate (2-8°C). Use cooling pack during travel.',
    requiresSpecialHandling: true,
    accessibilityNeeds: [],
    countryRestrictions: [],
    customsDeclaration: {
      declared: true,
      declarationReference: 'CD-2025-03-01',
      lastUpdated: '2025-02-25',
    },
    source: {
      issuingAuthority: 'Diabetes Clinic',
      canonicalUrl: '',
      effectiveDate: '2024-12-20',
      lastVerified: '2025-02-25',
      version: '1.0',
    },
    status: {
      complete: true,
      hasConflictingRules: false,
      rulesFullyKnown: true,
      lastUpdated: '2025-02-25',
    },
  },

  // Expected compliance results
  expectedCompliance: {
    overallStatus: 'potentially-compliant',
    totalApplicable: 6,
    totalSatisfied: 5,
    totalFlagged: 0,
    totalConflicting: 0,
    notes: [
      'Refrigerated medicine - airline notification required',
      'Cooling pack allowed in carry-on',
      'Doctor\'s letter present',
      'UAE has moderate medicine import rules',
    ],
  },

  // Generated checklist summary
  generatedChecklist: {
    totalItems: 8,
    sections: ['Indian Export Requirements', 'Destination Country Regulations', 'Transit Requirements'],
    flaggedItems: 0,
    conflictingItems: 0,
  },
}

/**
 * Fixture: Multiple transit countries (Europe + Middle East)
 * Complex route: India -> Europe -> Middle East -> Final Destination
 */
export const EUROPE_MIDDLE_EAST_TRANSIT_FIXTURE = {
  id: 'fixture-eu-me-transit',
  name: 'Europe-Middle East Transit',
  description: 'Indian traveller with complex transit through Europe and Middle East',

  // Route information
  origin: {
    countryCode: 'IN',
    name: 'India',
  },
  destination: {
    countryCode: 'CA',
    name: 'Canada',
  },
  transitCountries: [
    { countryCode: 'FR', name: 'France' },
    { countrycode: 'DE', name: 'Germany' },
    { countryCode: 'AE', name: 'United Arab Emirates' },
  ],
  travelMode: 'international-flight',
  departureDate: '2025-04-01',
  arrivalDate: '2025-04-20',

  // Traveller need
  travellerNeed: {
    id: 'need-emea-001',
    type: 'prescription-medicine',
    brandName: 'Eltroxin 100 (Levothyroxine)',
    genericName: 'Levothyroxine',
    classification: 'Schedule H',
    prescriptionCountry: 'India',
    prescriptionDate: '2024-12-10',
    prescribingDoctor: {
      name: 'Dr. Meera Singh',
      licenseNumber: 'MC-11223',
      registrationNumber: 'RC-33445',
    },
    prescribedQuantity: '60',
    carriedQuantity: '60',
    quantityUnit: 'tablets',
    inOriginalPackaging: true,
    hasDoctorLetter: true,
    doctorLetterReference: 'DL-2024-12-010',
    storageRequirements: 'Store at room temperature, protect from moisture',
    requiresSpecialHandling: false,
    accessibilityNeeds: [],
    countryRestrictions: [],
    customsDeclaration: {
      declared: true,
      declarationReference: 'CD-2025-04-01',
      lastUpdated: '2025-03-25',
    },
    source: {
      issuingAuthority: 'Endocrinology Clinic',
      canonicalUrl: '',
      effectiveDate: '2024-12-10',
      lastVerified: '2025-03-25',
      version: '1.0',
    },
    status: {
      complete: true,
      hasConflictingRules: true, // Multiple jurisdictions may have conflicting rules
      rulesFullyKnown: true,
      lastUpdated: '2025-03-25',
    },
  },

  // Expected compliance results
  expectedCompliance: {
    overallStatus: 'conflicting',
    totalApplicable: 14,
    totalSatisfied: 6,
    totalFlagged: 2,
    totalConflicting: 4,
    notes: [
      'Multiple transit countries - each has own rules',
      'Doctor\'s letter present - helps with multiple jurisdictions',
      '60-tablet quantity exceeds 30-day standard - may need explanation',
      'Levothyroxine regulations vary by country',
    ],
  },

  // Generated checklist summary
  generatedChecklist: {
    totalItems: 18,
    sections: ['Indian Export Requirements', 'Destination Country Regulations', 'Transit Requirements (3 countries)', 'Carrier Policy'],
    flaggedItems: 2, // Conflicting rules across transit countries
    conflictingItems: 4, // Rules from France, Germany, UAE, Canada may conflict
  },
}

/**
 * Fixture: OTC medicine - minimal restrictions
 * Common scenario: Indian traveller carrying OTC medicine
 */
export const OTC_MEDICINE_FIXTURE = {
  id: 'fixture-otc-minimal',
  name: 'OTC Medicine - Minimal Restrictions',
  description: 'Indian traveller carrying over-the-counter medicine with minimal restrictions',

  // Route information
  origin: {
    countryCode: 'IN',
    name: 'India',
  },
  destination: {
    countryCode: 'SG',
    name: 'Singapore',
  },
  transitCountries: [],
  travelMode: 'international-flight',
  departureDate: '2025-05-01',
  arrivalDate: '2025-05-10',

  // Traveller need
  travellerNeed: {
    id: 'need-otc-001',
    type: 'otc-medicine',
    brandName: 'Crocin Advance (Paracetamol 500mg)',
    genericName: 'Paracetamol',
    classification: 'OVER_THE_COUNTER',
    prescriptionCountry: 'India',
    prescriptionDate: '', // Not applicable for OTC
    prescribingDoctor: {
      name: '',
      licenseNumber: '',
      registrationNumber: '',
    },
    prescribedQuantity: '20',
    carriedQuantity: '20',
    quantityUnit: 'tablets',
    inOriginalPackaging: true,
    hasDoctorLetter: false, // Not needed for OTC
    doctorLetterReference: '',
    storageRequirements: 'Store in cool, dry place',
    requiresSpecialHandling: false,
    accessibilityNeeds: [],
    countryRestrictions: [],
    customsDeclaration: {
      declared: false,
      declarationReference: '',
      lastUpdated: '',
    },
    source: {
      issuingAuthority: 'Pharmacy Purchase',
      canonicalUrl: '',
      effectiveDate: '',
      lastVerified: new Date().toISOString().split('T')[0],
      version: '1.0',
    },
    status: {
      complete: true,
      hasConflictingRules: false,
      rulesFullyKnown: true,
      lastUpdated: new Date().toISOString().split('T')[0],
    },
  },

  // Expected compliance results
  expectedCompliance: {
    overallStatus: 'potentially-compliant',
    totalApplicable: 5,
    totalSatisfied: 5,
    totalFlagged: 0,
    totalConflicting: 0,
    notes: [
      'OTC medicine - no doctor\'s letter required',
      'Quantity within reasonable limit',
      'Medicine in original packaging',
      'Singapore has clear OTC import rules',
    ],
  },

  // Generated checklist summary
  generatedChecklist: {
    totalItems: 7,
    sections: ['Indian Export Requirements', 'Destination Country Regulations', 'Transit Requirements'],
    flaggedItems: 0,
    conflictingItems: 0,
  },
}

/**
 * Helper function to get a fixture by ID.
 * @param {string} fixtureId - The fixture ID to look up
 * @returns {Object|undefined} The fixture or undefined
 */
export function getFixture(fixtureId) {
  const fixtures = {
    'fixture-us-prescription': US_BOUND_PRESCRIPTION_FIXTURE,
    'fixture-uk-controlled': UK_BOUND_CONTROLLED_FIXTURE,
    'fixture-uae-transit': UAE_TRANSIT_ONLY_FIXTURE,
    'fixture-eu-me-transit': EUROPE_MIDDLE_EAST_TRANSIT_FIXTURE,
    'fixture-otc-minimal': OTC_MEDICINE_FIXTURE,
  }

  return fixtures[fixtureId]
}

/**
 * List all available fixture IDs.
 * @returns {Array} List of fixture IDs
 */
export function listFixtures() {
  return Object.keys({
    'fixture-us-prescription': US_BOUND_PRESCRIPTION_FIXTURE,
    'fixture-uk-controlled': UK_BOUND_CONTROLLED_FIXTURE,
    'fixture-uae-transit': UAE_TRANSIT_ONLY_FIXTURE,
    'fixture-eu-me-transit': EUROPE_MIDDLE_EAST_TRANSIT_FIXTURE,
    'fixture-otc-minimal': OTC_MEDICINE_FIXTURE,
  })
}

/**
 * Get fixtures for a specific destination country code.
 * @param {string} countryCode - ISO country code
 * @returns {Array} List of fixtures for that destination
 */
export function getFixturesByDestination(countryCode) {
  const allFixtures = listFixtures()
  return allFixtures
    .map(id => getFixture(id))
    .filter(fixture => fixture.destination.countryCode === countryCode)
}
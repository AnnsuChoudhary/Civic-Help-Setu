// Feature index for Indian Traveller Foreign Prescription and Medicine Import
// Compliance Checker - NSOC26 Issue #3953
// Exports all models, data, utilities, and components.

// Models
export * from './models/destination'
export * from './models/journey-segment'
export * from './models/traveller-need'
export * from './models/authority'
export * from './models/service-provider'
export * from './models/source'
export * from './models/workflow'

// Data - Indian rules
export {
  INDIAN_REGULATORY_AUTHORITY,
  REQUIRED_DOCUMENTATION,
  INDIAN_CONTROLLED_SUBSTANCES,
  ESSENTIAL_MEDICINE_PROVISIONS,
  QUANTITY_LIMITS_BY_CATEGORY,
  INDIAN_TRAVELLER_CHECKLIST,
  getMaxQuantity,
  requiresDoctorLetter as indianRequiresDoctorLetter,
  getCategoryLimits,
} from './data/indian-rules/indian-medicine-export-rules'

// Data - Destination regulations
export {
  US_OFFICIAL_SOURCES,
  US_MEDICINE_CLASSIFICATION,
  validateUSCompliance,
  getUSDeclarationRequirement,
  US_REGULATORY_AUTHORITY,
} from './data/destination-regulations/usa'

export {
  UK_OFFICIAL_SOURCES,
  UK_MEDICINE_CLASSIFICATION,
  validateUKCompliance,
  getUKDeclarationRequirement,
  UK_REGULATORY_AUTHORITY,
} from './data/destination-regulations/uk'

// Data - Transit rules
export {
  GENERAL_TRANSIT_RULES,
  MIDDLE_EAST_CARRIER_TRANSIT,
  EUROPEAN_CARRIER_TRANSIT,
  US_BOUND_TRANSIT,
  getTransitRules,
  validateTransitCompliance,
} from './data/transit-rules/transit-generic'

// Data - Airline policies
export {
  EMIRATES_POLICY,
  ETIHAD_POLICY,
  QATAR_AIRWAYS_POLICY,
  AIR_INDIA_POLICY,
  LUFTHANSA_POLICY,
  getAirlinePolicyByIata,
  validateAirlineAcceptance,
  checkAdvanceNotification,
  getAllAirlinePolicies,
} from './data/airline-policies/airline-policies'

// Data - Fixtures
export {
  US_BOUND_PRESCRIPTION_FIXTURE,
  UK_BOUND_CONTROLLED_FIXTURE,
  UAE_TRANSIT_ONLY_FIXTURE,
  EUROPE_MIDDLE_EAST_TRANSIT_FIXTURE,
  OTC_MEDICINE_FIXTURE,
  getFixture,
  listFixtures,
  getFixturesByDestination,
} from './data/fixtures/test-fixtures'

// Utilities / Engine
export {
  selectRoute,
  profileTravellerNeed,
  matchRules,
  generateChecklist,
  exportItinerary,
  runFullWorkflow,
  createDestination,
  createJourneySegment,
  createTravellerNeed,
  createAuthority,
  createServiceProvider,
  createSource,
  createWorkflow,
  advanceStage,
  completeWorkflow,
  validateDestination,
  validateJourneySegment,
  validateTravellerNeed,
  validateAuthority,
  validateServiceProvider,
  validateSource,
  validateWorkflow,
  checkSourceFreshness,
  compareSources,
} from './utils/route-engine'

// Default export for compatibility
const feature = {
  // Models
  destination: createDestination,
  journeySegment: createJourneySegment,
  travellerNeed: createTravellerNeed,
  authority: createAuthority,
  serviceProvider: createServiceProvider,
  source: createSource,
  workflow: createWorkflow,

  // Data exports
  INDIAN_REGULATORY_AUTHORITY,
  REQUIRED_DOCUMENTATION,
  INDIAN_CONTROLLED_SUBSTANCES,
  ESSENTIAL_MEDICINE_PROVISIONS,
  QUANTITY_LIMITS_BY_CATEGORY,
  INDIAN_TRAVELLER_CHECKLIST,
  US_OFFICIAL_SOURCES,
  UK_OFFICIAL_SOURCES,
  US_MEDICINE_CLASSIFICATION,
  UK_MEDICINE_CLASSIFICATION,
  GENERAL_TRANSIT_RULES,
  MIDDLE_EAST_CARRIER_TRANSIT,
  EUROPEAN_CARRIER_TRANSIT,
  US_BOUND_TRANSIT,
  EMIRATES_POLICY,
  ETIHAD_POLICY,
  QATAR_AIRWAYS_POLICY,
  AIR_INDIA_POLICY,
  LUFTHANSA_POLICY,

  // Utilities
  selectRoute,
  profileTravellerNeed,
  matchRules,
  generateChecklist,
  exportItinerary,
  runFullWorkflow,

  // Fixtures
  US_BOUND_PRESCRIPTION_FIXTURE,
  UK_BOUND_CONTROLLED_FIXTURE,
  UAE_TRANSIT_ONLY_FIXTURE,
  EUROPE_MIDDLE_EAST_TRANSIT_FIXTURE,
  OTC_MEDICINE_FIXTURE,
  getFixture,
  listFixtures,
  getFixturesByDestination,
}

export default feature
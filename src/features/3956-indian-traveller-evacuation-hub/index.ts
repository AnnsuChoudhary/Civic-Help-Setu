//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Public API exports for the hub feature.
//
// Re-exports all models, services, fixtures, and utilities.
// Usage: import { Country, Service, matchLocation, findServicesByLocation } from
//        '@civic-help-setu/features/3956-indian-traveller-evacuation-hub'
//

// Models
export type {
  Country,
  City,
  Authority,
  Service,
  ServiceType,
  ServiceCategory,
  Source,
  VerificationStatus,
  VerificationEvidence,
  UncertaintyLabel,
  WorkflowState,
  LocationMatchingResult,
  EmergencyInfoPriority,
  UserPlan,
  ConflictDisputeRecord,
} from './models'

// Core services
export {
  matchLocation,
  getDefaultCity,
  getSupportedCountries,
  isCountrySupported,
  getEmergencyPriority,
} from './services/locationMatching'

export {
  checkFreshness,
  determineUncertaintyLabel,
  getVersionHistory,
  updateVerificationEvidence,
  reportDispute,
  getPendingDisputes,
  resolveDispute,
  getDisputeById,
  updateWorkflowState,
  prioritiseEmergencyInfo,
  validateServiceSource,
  getOfflineFallbackData,
  getEmptyState,
} from './services/verification'

export {
  findServicesByLocation,
  findServicesByType,
  getServiceById,
  getAllCountries,
  getAllSources,
  searchServices,
  getServiceEmergencyPriority,
  reportServiceDispute,
  getPendingDisputesForReview,
  resolveDisputeReport,
  createUserPlan,
  updateUserPlan,
  expireUserPlan,
  getServiceUncertaintyLabel,
  getWorkflowTransition,
} from './services/hubService'

// Fixtures (for testing)
export {
  COUNTRIES,
  INDIAN_CITIES,
  AUTHORITIES,
  SERVICES,
  SOURCES,
  DISPUTE_RECORDS,
} from './fixtures/countries'
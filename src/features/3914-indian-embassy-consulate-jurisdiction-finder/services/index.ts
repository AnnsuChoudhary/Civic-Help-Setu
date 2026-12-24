//
// Indian Embassy and Consulate Jurisdiction Finder - Services Index
// Feature #3914 | Level 3 Implementation
//
// Re-exports all service modules for convenient importing.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

export { matchLocation, getSupportedCountries, isCountrySupported } from './locationMatching'
export {
  findServicesByLocation,
  findServicesByType,
  getServiceById,
  getAllCountries,
  getAllSources,
  searchServices,
  getServiceEmergencyPriority,
  getServiceUncertaintyLabel,
  getEmptyState,
  checkSourceFreshness,
  validateServiceSource,
  getOfflineFallbackData,
  getJurisdictionsForCountry,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from './serviceDirectory'
export { SUPPORTED_COUNTRIES_FIXTURE, UNSUPPORTED_COUNTRIES_FIXTURE, AUTHORITIES_FIXTURE, SERVICES_FIXTURE } from '../fixtures'
export type {
  Country,
  Service,
  Source,
  VerificationStatus,
  UncertaintyLabel,
  EmergencyInfoPriority,
  WorkflowState,
  ConflictDisputeRecord,
  CorrectionSubmission,
  StalenessCheckResult,
  LocationMatchingResult,
  ServiceSearchFilters,
  ServiceSearchResults,
  Jurisdiction,
  Authority,
  EligibilityContext,
  EvidenceItem,
  ServiceType,
  ServiceCategory,
  JurisdictionBoundary,
} from '../models'
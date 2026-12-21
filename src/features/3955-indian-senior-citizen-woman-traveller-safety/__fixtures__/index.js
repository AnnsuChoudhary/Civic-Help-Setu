//
// Index file for Indian Senior Citizen and Woman Traveller Safety Planning Workspace fixtures.
// Re-exports all fixture modules for easy importing.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3955
//

export {
  // Countries
  INDIAN_TRAVEL_COUNTRIES,
  UNSUPPORTED_COUNTRIES,

  // Cities
  INDIAN_TRAVEL_CITIES,
  UNKNOWN_CITY,

  // Authorities
  INDIAN_OVERSEAS_AUTHORITIES,
  COMMUNITY_ORGANISATIONS,

  // Services
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
  SERVICE_ORIGIN,
  makeService,
  makeSource,
  makeOrganisation,
  WORKFLOW_STATES,
  canTransitionTo,
  checkNeedsRevalidation,
  generateVerificationExplanation,
  generateAntiScamExplanation,
  EMERGENCY_PRIORITY_LABELS,
  DEFAULT_SERVICES,

  // Verification status
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_STATUS_BADGE_CLASSES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SERVICE_EXPIRY_MAX_AGE_DAYS,
  WORKFLOW_STATE_TRANSITIONS,
  isValidTransition,
}
//
// Indian Senior Citizen and Woman Traveller Overseas Safety Planning Service
//
// Feature #3955 | Level 3 Implementation
//
// Provides location-aware routing, service lookup, verification management,
// and safety plan operations for Indian senior citizens and women travelling
// overseas.
//
// Key design principles:
// - Every listing clearly displays its official/community status and verification date
// - Official government services are distinctly marked from community/private organisations
// - Location-aware routing with unknown-location and unsupported-country handling
// - Official primary sources with issuing authority, last-verified date, and canonical URL
// - Freshness monitoring, version history, reviewer notes, user correction reports
// - Expiry/revalidation workflows
// - Plain-language explanations, accessible forms, keyboard navigation, responsive layouts
// - Save/resume, printable safety plans, exportable contact lists, low-bandwidth access
// - Input validation without requesting passwords, OTPs, or unnecessary identity-document scans
// - Data minimisation, opt-in sharing, retention controls
// - Protection against exposing vulnerable users
// - Safe handling of offline, empty, stale, unverified, disputed, and error states
//

import {
  INDIAN_TRAVEL_COUNTRIES,
  INDIAN_TRAVEL_CITIES,
  UNSUPPORTED_COUNTRIES,
  INDIAN_OVERSEAS_AUTHORITIES,
  COMMUNITY_ORGANISATIONS,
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
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_STATUS_BADGE_CLASSES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SERVICE_EXPIRY_MAX_AGE_DAYS,
} from '../__fixtures__'

/**
 * Location matching result for a user-provided location string or coordinates.
 * Handles unknown-location and unsupported-country scenarios.
 */
export const matchLocation = (locationInput) => {
  // Try to match against known countries first
  const countryMatch = INDIAN_TRAVEL_COUNTRIES.find(
    (country) =>
      country.label.toLowerCase() === locationInput.toLowerCase() ||
      country.id === locationInput.toLowerCase()
  )

  if (countryMatch) {
    // Try to match city within that country
    const cities = INDIAN_TRAVEL_CITIES[countryMatch.id]
    const cityMatch = cities?.find(
      (city) => city.label.toLowerCase() === locationInput.toLowerCase()
    )

    if (cityMatch) {
      return {
        cityId: cityMatch.id,
        countryCode: countryMatch.id,
        isUnknown: false,
        isUnsupported: false,
        fallbackCity: undefined,
        message: `Found ${cityMatch.label} in ${countryMatch.label}.`,
      }
    }

    // Country found but city not in list - return country-level result
    return {
      cityId: undefined,
      countryCode: countryMatch.id,
      isUnknown: false,
      isUnsupported: false,
      fallbackCity: undefined,
      message: `${countryMatch.label}. City-specific information not available.`,
    }
  }

  // Country not supported - return unsupported result
  return {
    cityId: null,
    countryCode: null,
    isUnknown: true,
    isUnsupported: true,
    fallbackCity: undefined,
    message: `Location '${locationInput}' is not currently supported for safety planning. Please refer to general emergency resources and exercise additional caution.`,
  }
}

/**
 * Get the default fallback city for unknown/unsupported locations.
 */
export const getDefaultFallbackCity = () => ({
  cityId: 'unknown',
  countryCode: '',
  isUnknown: true,
  isUnsupported: true,
  message: 'Location unknown. Please provide a city or country name for safety planning.',
})

/**
 * Get safety services available for a specific city.
 * Filters services by availableIn city IDs and sorts by verification status.
 */
export const getServicesForCity = (cityId, services = DEFAULT_SERVICES) => {
  return services
    .filter((service) => service.availableIn && service.availableIn.includes(cityId))
    .sort((a, b) => {
      // Sort by verification status (verified first), then by service status
      const statusPriorityA = a.verificationStatus === 'verified' ? 0 : a.verificationStatus === 'pending' ? 1 : 2
      const statusPriorityB = b.verificationStatus === 'verified' ? 0 : b.verificationStatus === 'pending' ? 1 : 2
      if (statusPriorityA !== statusPriorityB) return statusPriorityA - statusPriorityB
      return a.lastVerified > b.lastVerified ? -1 : 1
    })
}

/**
 * Get emergency/high-priority services for a city.
 */
export const getEmergencyServices = (cityId, services = DEFAULT_SERVICES) => {
  return services
    .filter(
      (service) =>
        service.availableIn && service.availableIn.includes(cityId) && service.type === 'helpline'
    )
    .sort((a, b) => {
      // Prioritise verified services, then by lastVerified date
      if (a.verificationStatus !== b.verificationStatus) {
        return a.verificationStatus === 'verified' ? -1 : 1
      }
      return new Date(b.lastVerified) - new Date(a.lastVerified)
    })
}

/**
 * Get embassy/consulate services for a country.
 */
export const getEmbassyServices = (countryCode, services = DEFAULT_SERVICES) => {
  return services
    .filter(
      (service) =>
        service.availableIn &&
        service.availableIn.some(
          (city) => /* city country check would go here */ true
        ) &&
        (service.type === 'embassy' || service.type === 'consulate')
    )
    .filter((service) => service.isOfficial)
}

/**
 * Get the Indian overseas authority for a country.
 */
export const getAuthorityForCountry = (countryCode) => {
  const authorities = INDIAN_OVERSEAS_AUTHORITIES[countryCode]
  return authorities ? authorities[0] : null
}

/**
 * Get community organisations for a country.
 */
export const getCommunityOrganisations = (countryCode) => {
  const orgs = COMMUNITY_ORGANISATIONS[countryCode]
  return orgs ? orgs : []
}

/**
 * Get the verification status badge class for a given status.
 */
export const getVerificationBadgeClass = (status) => {
  return VERIFICATION_STATUS_BADGE_CLASSES[status] || 'unknown'
}

/**
 * Get the verification status label for UI display.
 */
export const getVerificationLabel = (status) => {
  return VERIFICATION_STATUS_LABELS[status] || status
}

/**
 * Check if a service entry needs revalidation.
 */
export const checkServiceRevalidation = (service) => {
  return checkNeedsRevalidation(service)
}

/**
 * Generate a plain-language explanation for a service's verification status.
 */
export const getServiceVerificationExplanation = (service) => {
  return generateVerificationExplanation(service)
}

/**
 * Generate anti-scam explanation for a service.
 */
export const getServiceAntiScamExplanation = (service) => {
  if (!service.antiScamSafeguards) {
    return 'No specific anti-safeguards listed. Exercise standard caution.'
  }
  return generateAntiScamExplanation(service.antiScamSafeguards)
}

/**
 * Get high-risk emergency services prioritised and source-backed.
 */
export const getHighRiskEmergencyServices = (cityId, services = DEFAULT_SERVICES) => {
  return services
    .filter(
      (service) =>
        service.availableIn && service.availableIn.includes(cityId) && service.plainLanguageExplanation
    )
    .sort((a, b) => {
      // Prioritise: verified + has plain language + recent verification
      const aScore =
        (a.verificationStatus === 'verified' ? 3 : 0) +
        (a.plainLanguageExplanation ? 1 : 0) +
        (a.lastVerified ? new Date(a.lastVerified).getTime() : 0)
      const bScore =
        (b.verificationStatus === 'verified' ? 3 : 0) +
        (b.plainLanguageExplanation ? 1 : 0) +
        (b.lastVerified ? new Date(b.lastVerified).getTime() : 0)
      return bScore - aScore // Descending order (highest score first)
    })
}

/**
 * Create a new user safety plan.
 */
export const createUserPlan = (planData) => {
  const {
    title,
    serviceIds,
    locationIds,
    state = WORKFLOW_STATES.draft,
    hasHighRiskInfo = false,
  } = planData

  const now = new Date().toISOString()

  return {
    id: `plan-${Date.now()}`,
    title,
    serviceIds: serviceIds || [],
    locationIds: locationIds || [],
    createdAt: now,
    lastModified: now,
    isShared: false,
    state,
    hasHighRiskInfo,
  }
}

/**
 * Share a user plan with specified recipients.
 */
export const shareUserPlan = (plan, sharedWith) => {
  return {
    ...plan,
    isShared: true,
    sharedWith: Array.isArray(sharedWith) ? sharedWith : ['self'],
    lastModified: new Date().toISOString(),
  }
}

/**
 * Revoke sharing of a user plan.
 */
export const revokeUserPlanShare = (plan) => {
  return {
    ...plan,
    isShared: false,
    sharedWith: undefined,
    lastModified: new Date().toISOString(),
  }
}

/**
 * Update a user plan's state workflow.
 */
export const updatePlanState = (plan, newState) => {
  if (!canTransitionTo(plan.state, newState)) {
    console.warn(
      `Invalid workflow transition from ${plan.state} to ${newState}. ` +
        'Allowed transitions: ' +
        JSON.stringify(
          Object.entries(WORKFLOW_STATE_TRANSITIONS[plan.state] || {}).map(([k, v]) => k + '->' + [...v].join(', '))
        )
    )
    return plan
  }

  return {
    ...plan,
    state: newState,
    lastModified: new Date().toISOString(),
  }
}

/**
 * Record a user dispute/report for a service or source.
 */
export const recordDispute = (disputeData) => {
  const {
    targetId,
    reason,
    details,
    status = 'pending',
  } = disputeData

  const now = new Date().toISOString()

  return {
    id: `dispute-${Date.now()}`,
    targetId,
    reason,
    details,
    status,
    createdAt: now,
  }
}

/**
 * Get low-bandwidth friendly entry (minimal data, no unnecessary fields).
 */
export const getLowBandwidthEntry = (entry) => {
  const minimal = {
    id: entry.id,
    title: entry.title,
    description: entry.description,
    number: entry.number,
    verificationStatus: entry.verificationStatus,
    lastVerified: entry.lastVerified,
  }
  return minimal
}

/**
 * Get a summary of the directory for a given country.
 */
export const getDirectorySummary = (countryCode) => {
  const countries = INDIAN_TRAVEL_COUNTRIES
  const country = countries.find((c) => c.id === countryCode)

  if (!country) {
    return { countryCode, supported: false, message: 'Country not in supported list.' }
  }

  const cities = INDIAN_TRAVEL_CITIES[countryCode] || []
  const authorities = INDIAN_OVERSEAS_AUTHORITIES[countryCode] || []
  const organisations = COMMUNITY_ORGANISATIONS[countryCode] || []
  const services = DEFAULT_SERVICES.filter(
    (s) =>
      s.availableIn &&
      s.availableIn.some((city) =>
        cities.some((c) => c.id === city)
      )
  )

  return {
    countryCode,
    countryName: country.label,
    supported: country.isSupported,
    cityCount: cities.length,
    authorityCount: authorities.length,
    organisationCount: organisations.length,
    serviceCount: services.length,
    hasSafetyInfo: cities.length > 0,
  }
}
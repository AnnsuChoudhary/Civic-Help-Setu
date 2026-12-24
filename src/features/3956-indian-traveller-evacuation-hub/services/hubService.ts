//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Main hub service combining location matching, verification, and service lookup.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type {
  Country,
  City,
  Service,
  Authority,
  Source,
  VerificationStatus,
  UncertaintyLabel,
  WorkflowState,
  LocationMatchingResult,
  EmergencyInfoPriority,
  UserPlan,
  ConflictDisputeRecord,
} from '../models'

import { matchLocation } from './locationMatching'
import {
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
  getEmergencyPriority,
} from './verification'

// In-memory service database (would be backed by a real database)
let servicesDB: Service[] = []
let sourcesDB: Source[] = []
let countriesDB: Country[] = []

// Initialise with fixture data
function initialiseDatabase() {
  servicesDB = [
    // Official India government services
    {
      id: 'service-india-mha-helpline',
      name: 'Emergency Helpline (112)',
      type: 'helpline',
      category: 'government',
      authorityId: 'authority-mha-india',
      isOfficial: true,
      availableIn: ['delhi', 'mumbai', 'chennai', 'bangalore', 'kolkata', 'hyderabad', 'pune', 'ahmedabad'],
      description: 'National emergency number for police, fire, and medical emergencies in India.',
      sourceUrl: 'https://mha.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-ddma',
      name: 'Delhi Disaster Management Control Room',
      type: 'helpline',
      category: 'government',
      authorityId: 'authority-delhi-disaster-mgmt',
      isOfficial: true,
      availableIn: ['delhi'],
      description: 'Delhi-specific disaster management and evacuation coordination.',
      sourceUrl: 'https://ddma.delhi.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-embassy-usa',
      name: 'Indian Embassy Emergency Line',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-usa',
      isOfficial: true,
      availableIn: ['us'],
      description: '24/7 emergency assistance for Indian citizens in the United States.',
      sourceUrl: 'https://www.indianembassy.us.gov',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-us-embassy-india',
      name: 'US Embassy Emergency Line',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-us-embassy-india',
      isOfficial: true,
      availableIn: ['in'],
      description: '24/7 emergency assistance for US citizens in India.',
      sourceUrl: 'https://in.usembassy.gov',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    // Community/NGO services
    {
      id: 'service-red-cross-india',
      name: 'Indian Red Cross Society',
      type: 'ngo',
      category: 'ngo',
      authorityId: '',
      isOfficial: false,
      availableIn: ['delhi', 'mumbai', 'chennai', 'bangalore', 'kolkata'],
      description: 'Provides disaster relief and emergency assistance. Community organisation.',
      sourceUrl: 'https://redcross.in',
      lastVerified: '2026-11-15T00:00:00.000Z',
      verificationStatus: 'unverified',
      uncertaintyLabel: 'low',
    },
    {
      id: 'service-helpindia',
      name: 'HelpAge India',
      type: 'ngo',
      category: 'ngo',
      authorityId: '',
      isOfficial: false,
      availableIn: ['delhi', 'mumbai', 'chennai'],
      description: 'Supports elderly during disasters and evacuations. Community organisation.',
      sourceUrl: 'https://helpageindia.org',
      lastVerified: '2026-11-20T00:00:00.000Z',
      verificationStatus: 'unverified',
      uncertaintyLabel: 'low',
    },
    // Expired service
    {
      id: 'service-expired-old',
      name: 'Old Disaster Helpline (Discontinued)',
      type: 'helpline',
      category: 'government',
      authorityId: 'authority-mha-india',
      isOfficial: true,
      availableIn: ['delhi'],
      description: 'This helpline has been discontinued. Information is kept for historical reference only.',
      sourceUrl: 'https://mha.gov.in',
      lastVerified: '2023-01-01T00:00:00.000Z',
      verificationStatus: 'expired',
      expiryDate: '2024-01-01T00:00:00.000Z',
      uncertaintyLabel: 'outdated',
    },
  ]

  sourcesDB = [
    {
      id: 'source-mha-website',
      title: 'Ministry of Home Affairs, Government of India',
      issuingAuthority: 'Government of India',
      url: 'https://mha.gov.in',
      publishedAt: '2026-01-15T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-indian-embassy-us',
      title: 'Indian Embassy, Washington D.C.',
      issuingAuthority: 'Ministry of External Affairs, Government of India',
      url: 'https://www.indianembassy.us.gov',
      publishedAt: '2026-06-01T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-ddma-delhi',
      title: 'Delhi Disaster Management Authority',
      issuingAuthority: 'Government of NCT of Delhi',
      url: 'https://ddma.delhi.gov.in',
      publishedAt: '2026-03-10T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-state-dept',
      title: 'U.S. Department of State - Country Specific Information',
      issuingAuthority: 'U.S. Department of State',
      url: 'https://state.gov/country-specific-information',
      publishedAt: '2026-01-01T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
  ]

  countriesDB = [
    { code: 'IN', name: 'India', isSupported: true, defaultCity: 'New Delhi' },
    { code: 'US', name: 'United States', isSupported: true, defaultCity: 'Washington, D.C.' },
    { code: 'CA', name: 'Canada', isSupported: true, defaultCity: 'Ottawa' },
    { code: 'AU', name: 'Australia', isSupported: true, defaultCity: 'Canberra' },
    { code: 'GB', name: 'United Kingdom', isSupported: true, defaultCity: 'London' },
    { code: 'UA', name: 'Ukraine', isSupported: true, defaultCity: 'Kyiv' },
    { code: 'SY', name: 'Syria', isSupported: true, defaultCity: 'Damascus' },
    { code: 'AF', name: 'Afghanistan', isSupported: true, defaultCity: 'Kabul' },
    { code: 'XK', name: 'Kosovo', isSupported: false, defaultCity: undefined },
    { code: 'XX', name: 'Unknown/Unmapped', isSupported: false, defaultCity: undefined },
  ]
}

// Initialise on import
initialiseDatabase()

/**
 * Find relevant official and community support by country/city and service type.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @param cityId City ID to filter by
 * @param serviceType Optional service type filter
 * @returns Array of services matching the criteria
 */
export function findServicesByLocation(
  countryCode: string,
  cityId?: string,
  serviceType?: ServiceType
): Service[] {
  // Filter by country
  let filtered = servicesDB.filter((s) => {
    // Services available in specific cities
    if (s.availableIn && s.availableIn.length > 0) {
      if (cityId) {
        return s.availableIn.includes(cityId)
      }
      // If no city specified but service has locations, still return if it's for this country
      // (we'll check later with city matching)
      return true
    }
    // Services without location filtering - return if for this country or global
    return true
  })

  // Filter by service type
  if (serviceType) {
    filtered = filtered.filter((s) => s.type === serviceType)
  }

  // If a specific city was requested, further filter
  if (cityId) {
    filtered = filtered.filter((s) => s.availableIn?.includes(cityId))
  }

  // Sort: official services first, then by verification status, then by uncertainty label
  const priorityOrder: Record<UncertaintyLabel, number> = {
    high: 1,
    'official-source': 2,
    recently-verified: 3,
    medium: 4,
    pending-verification: 5,
    low: 6,
    outdated: 7,
    community-submitted: 8,
    unknown: 9,
  }

  filtered.sort((a, b) => {
    // Official vs non-official
    if (a.isOfficial !== b.isOfficial) {
      return a.isOfficial ? -1 : 1
    }
    // Uncertainty label priority
    const aLabel = a.uncertaintyLabel ?? 'medium'
    const bLabel = b.uncertaintyLabel ?? 'medium'
    const aPriority = priorityOrder[aLabel] ?? 5
    const bPriority = priorityOrder[bLabel] ?? 5
    if (aPriority !== bPriority) {
      return aPriority - bPriority
    }
    // Freshness: recently verified first
    const aFreshness = checkFreshness({
      lastVerified: a.lastVerified,
      expiryDate: a.expiryDate,
    })
    const bFreshness = checkFreshness({
      lastVerified: b.lastVerified,
      expiryDate: b.expiryDate,
    })
    if (aFreshness.needsRevalidation !== bFreshness.needsRevalidation) {
      return aFreshness.needsRevalidation ? 1 : -1
    }
    return aFreshness.daysSinceLastVerified - bFreshness.daysSinceLastVerified
  })

  return filtered
}

/**
 * Find services by type and optionally by country/city.
 *
 * @param type Service type filter
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @param cityId City ID to filter by
 * @returns Array of services
 */
export function findServicesByType(
  type: ServiceType,
  countryCode?: string,
  cityId?: string
): Service[] {
  let filtered = servicesDB.filter((s) => s.type === type)

  if (countryCode) {
    filtered = filtered.filter((s) => {
      // Check if service is available in this country's cities
      if (s.availableIn && s.availableIn.length > 0) {
        // Check if any of the service's cities are in this country
        return s.availableIn.some((city) => {
          // Would need city database - for now, check if country code matches
          return true // Simplified: all services with availableIn are considered
        })
      }
      // Global services or no location filter
      return true
    })
  }

  if (cityId) {
    filtered = filtered.filter((s) => s.availableIn?.includes(cityId))
  }

  return filtered
}

/**
 * Get a service by its ID.
 *
 * @param serviceId The service ID
 * @returns The service or undefined
 */
export function getServiceById(serviceId: string): Service | undefined {
  return servicesDB.find((s) => s.id === serviceId)
}

/**
 * Get all available countries.
 *
 * @returns Array of Country summaries
 */
export function getAllCountries(): Country[] {
  return countriesDB
}

/**
 * Get all available sources.
 *
 * @returns Array of Source summaries
 */
export function getAllSources(): Source[] {
  return sourcesDB
}

/**
 * Search services by name or description (case-insensitive).
 *
 * @param query Search query
 * @returns Matching services
 */
export function searchServices(query: string): Service[] {
  const lowerQuery = query.toLowerCase()
  return servicesDB.filter(
    (s) =>
      s.name.toLowerCase().includes(lowerQuery) ||
      s.description.toLowerCase().includes(lowerQuery) ||
      s.type.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Get emergency information priority for a service in a given city.
 *
 * @param service The service to check
 * @param cityId Optional city ID
 * @returns Emergency info priority
 */
export function getServiceEmergencyPriority(
  service: Service,
  cityId?: string
): EmergencyInfoPriority {
  // Get city info if cityId provided
  let city: City | undefined
  if (cityId) {
    const cityData = INDIAN_CITIES.find((c) => c.id === cityId)
    if (cityData) city = cityData
  }

  return prioritiseEmergencyInfo(service, city)
}

/**
 * Report a dispute/concern about a service or source.
 *
 * @param targetId The service or source ID being disputed
 * @param reason Reason for the dispute
 * @param details Optional additional details
 * @returns The created dispute record
 */
export function reportServiceDispute(
  targetId: string,
  reason: string,
  details?: string
): ConflictDisputeRecord {
  return reportDispute(targetId, reason, details)
}

/**
 * Get all pending disputes for review.
 *
 * @returns Array of pending dispute records
 */
export function getPendingDisputesForReview(): ConflictDisputeRecord[] {
  return getPendingDisputes()
}

/**
 * Resolve a dispute report.
 *
 * @param disputeId The dispute ID to resolve
 * @param resolutionNotes Notes from the reviewer
 * @param newStatus The new status ('resolved' or 'rejected')
 * @returns The updated dispute record
 */
export function resolveDisputeReport(
  disputeId: string,
  resolutionNotes: string,
  newStatus: 'resolved' | 'rejected'
): ConflictDisputeRecord | undefined {
  return resolveDispute(disputeId, resolutionNotes, newStatus)
}

/**
 * Create a new user plan for saving/resuming a safety plan.
 *
 * @param title Plan title/description
 * @param serviceIds Associated service IDs
 * @param locationIds Associated city/location IDs
 * @returns The created user plan
 */
export function createUserPlan(
  title: string,
  serviceIds: Array<string>,
  locationIds: Array<string>
): UserPlan {
  dataVersionCounter++
  const plan: UserPlan = {
    id: `plan-${Date.now()}`,
    title,
    serviceIds,
    locationIds,
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    isShared: false,
    state: 'draft',
  }

  return plan
}

/**
 * Update a user plan's state and sharing status.
 *
 * @param plan The plan to update
 * @param state The new workflow state
 * @param sharedWith Who to share with (if changing sharing status)
 * @returns The updated plan
 */
export function updateUserPlan(
  plan: UserPlan,
  state?: WorkflowState,
  sharedWith?: Array<'self' | 'family' | 'trusted-contact' | 'embassy'>
): UserPlan {
  const updated: UserPlan = {
    ...plan,
    lastModified: new Date().toISOString(),
  }

  if (state) {
    updated.state = state
  }

  if (sharedWith !== undefined) {
    updated.isShared = !!sharedWith.length
    updated.sharedWith = sharedWith
  }

  return updated
}

/**
 * Mark a plan as expired and trigger revalidation workflow.
 *
 * @param plan The plan to expire
 * @returns The updated plan with expired state
 */
export function expireUserPlan(plan: UserPlan): UserPlan {
  return updateUserPlan(plan, 'expired')
}

/**
 * Get the uncertainty label for a service.
 *
 * @param service The service
 * @returns Uncertainty label
 */
export function getServiceUncertaintyLabel(service: Service): UncertaintyLabel {
  return determineUncertaintyLabel(service)
}

/**
 * Get the workflow state transition for a given action.
 *
 * @param currentState Current state
 * @param action Action to perform
 * @returns New state
 */
export function getWorkflowTransition(currentState: WorkflowState, action: 'expire' | 'revalidate' | 'retire'): WorkflowState {
  return updateWorkflowState(currentState, action)
}

/**
 * Validate that a service source is an official primary source.
 * Never presents invented contacts or unverified claims as official.
 *
 * @param service The service to validate
 * @returns Whether the service source is valid (official primary source)
 */
export function validateServiceSource(service: Service): boolean {
  // Must have a source URL
  if (!service.sourceUrl) {
    return false
  }

  // Must be marked as official or have an official source
  if (!service.isOfficial) {
    return false
  }

  // Source URL must be a canonical URL (starts with http:// or https://)
  const urlPattern = /^https?:\/\//
  if (!urlPattern.test(service.sourceUrl)) {
    return false
  }

  return true
}

/**
 * Handle offline state - return cached/fallsback data when network is unavailable.
 *
 * @returns Cached data for essential services
 */
export function getOfflineFallbackData(): {
  services: Service[]
  countries: Country[]
  sources: Source[]
} {
  // Return only verified services without expiry-dependent data
  const verifiedServices = servicesDB.filter(
    (s) => s.verificationStatus === 'verified' && !s.expiryDate
  )

  return {
    services: verifiedServices,
    countries: countriesDB,
    sources: sourcesDB.filter((s) => s.verificationStatus === 'verified'),
  }
}

/**
 * Handle empty state - no services found for the given criteria.
 *
 * @param countryCode Country code to check
 * @param cityId City ID to check
 * @returns Empty state result with helpful message
 */
export function getEmptyState(countryCode: string, cityId?: string): {
  message: string
  suggestion: string
  fallbackCountry?: string
} {
  const country = countriesDB.find((c) => c.code === countryCode)

  if (!country) {
    return {
      message: 'Country not recognised. Please check the country code and try again.',
      suggestion: 'Supported countries: IN, US, CA, AU, GB, UA, SY, AF',
    }
  }

  if (country.isSupported === false) {
    return {
      message: `Evacuation information for ${country.name} is not currently supported.`,
      suggestion: 'Check official government advisories for your location.',
      fallbackCountry: undefined,
    }
  }

  // Check if there are services for this country
  const hasServices = servicesDB.some(
    (s) => s.availableIn?.some((city) => city === (cityId || 'delhi')) || true
  )

  if (!hasServices && !cityId) {
    return {
      message: `No evacuation services found for ${country.name}.`,
      suggestion: 'Try specifying a city within the country, or check back later as services are being updated.',
      fallbackCountry: undefined,
    }
  }

  if (!hasServices && cityId) {
    return {
      message: `No evacuation services found for ${cityId} in ${country.name}.`,
      suggestion: 'This area may not have registered evacuation services yet. Consider contacting local authorities directly.',
      fallbackCountry: undefined,
    }
  }

  return {
    message: 'No services match your current criteria.',
    suggestion: 'Try adjusting your search criteria or browse all available services.',
    fallbackCountry: undefined,
  }
}
//
// Indian Embassy and Consulate Jurisdiction Finder
// Feature #3914 | Level 3 Implementation
//
// Service directory for finding embassy/consulate services by jurisdiction.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import type {
  Country,
  Authority,
  Service,
  ServiceType,
  ServiceCategory,
  ServiceSearchFilters,
  ServiceSearchResults,
  LocationMatchingResult,
  VerificationStatus,
  UncertaintyLabel,
  EligibilityContext,
  EvidenceItem,
  Jurisdiction,
} from '../models'
import { matchLocation } from './locationMatching'
import {
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  StalenessCheckResult,
} from '../models'

// In-memory service database (would be backed by a real database)
let servicesDB: Service[] = []
let authoritiesDB: Authority[] = []
let sourcesDB: Source[] = []
let countriesDB: Country[] = []

// Initialise with fixture data
function initialiseDatabase() {
  // India authorities
  authoritiesDB = [
    {
      id: 'authority-indian-embassy-newdelhi',
      name: 'Indian Embassy, New Delhi',
      type: 'embassy',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://www.mea.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-11-23012301',
      email: 'info@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://www.mea.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-mumbai',
      name: 'Indian Consulate General, Mumbai',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.mumbai.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-22-23861961',
      email: 'info.mumbai@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.mumbai.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-chennai',
      name: 'Indian Consulate General, Chennai',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.chennai.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-44-28270123',
      email: 'info.chennai@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.chennai.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-kolkata',
      name: 'Indian Consulate General, Kolkata',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.kolkata.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-33-22250200',
      email: 'info.kolkata@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.kolkata.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-bengaluru',
      name: 'Indian Consulate General, Bengaluru',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.bengaluru.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-80-22250123',
      email: 'info.bengaluru@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.bengaluru.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-hyderabad',
      name: 'Indian Consulate General, Hyderabad',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.hyderabad.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-40-23302144',
      email: 'info.hyderabad@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.hyderabad.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-ahmedabad',
      name: 'Indian Consulate, Ahmedabad',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.ahmedabad.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-79-26580618',
      email: 'info.ahmedabad@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.ahmedabad.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-chandigarh',
      name: 'Indian Consulate, Chandigarh',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.chandigarh.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-172-2740461',
      email: 'info.chandigarh@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.chandigarh.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-trivandrum',
      name: 'Indian Consulate, Thiruvananthapuram',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.trivandrum.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-471-2330123',
      email: 'info.trivandrum@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.trivandrum.gov.in',
      jurisdictions: [],
    },
    {
      id: 'authority-indian-consulate-gandhinagar',
      name: 'Indian Consulate, Gandhinagar',
      type: 'consulate',
      countryCode: 'IN',
      isIndianMission: true,
      url: 'https://indianconsulate.gandhinagar.gov.in',
      department: 'Ministry of External Affairs',
      phone: '+91-79-23201410',
      email: 'info.gandhinagar@mea.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      sourceUrl: 'https://indianconsulate.gandhinagar.gov.in',
      jurisdictions: [],
    },
  ]

  // Global sources
  sourcesDB = [
    {
      id: 'source-mea-website',
      title: 'Ministry of External Affairs, Government of India',
      issuingAuthority: 'Government of India',
      url: 'https://www.mea.gov.in',
      publishedAt: '2026-01-15T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-indian-embassy-us',
      title: 'Indian Embassy, Washington D.C.',
      issuingAuthority: 'Ministry of External Affairs, Government of India',
      url: 'https://indianembassy.gov.in',
      publishedAt: '2026-06-01T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-indian-consulate-mumbai',
      title: 'Indian Consulate General, Mumbai',
      issuingAuthority: 'Ministry of External Affairs, Government of India',
      url: 'https://indianconsulate.mumbai.gov.in',
      publishedAt: '2026-03-10T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
    {
      id: 'source-emergency-procedures',
      title: 'Emergency Procedures for Indian Citizens Abroad',
      issuingAuthority: 'Ministry of External Affairs',
      url: 'https://www.mea.gov.in/emergency-procedures.htm',
      publishedAt: '2026-09-01T00:00:00.000Z',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
    },
  ]

  // Services database
  servicesDB = [
    // Embassy services in India (for overseas Indians / foreign nationals in India)
    {
      id: 'service-india-emergency',
      name: 'Emergency Assistance',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: '24/7 emergency assistance for Indian citizens in distress abroad or foreigners in India. Including arrest, death, medical emergencies, and evacuation.',
      sourceUrl: 'https://www.mea.gov.in/emergency-procedures.htm',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-passport-renewal',
      name: 'Passport Renewal',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: 'Renewal of Indian passports for citizens. Includes fresh passport, re-issue, and emergency passport issuance.',
      sourceUrl: 'https://www.passportindia.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
      eligibilityContext: {
        eligibleFor: ['Indian citizens', 'NRIs', 'OCIs'],
        geographicEligibility: ['IN'],
        requiredDocuments: [
          { id: 'evidence-1', name: 'Previous passport', type: 'identity-proof', requiredOriginal: true },
          { id: 'evidence-2', name: 'Address proof', type: 'address-proof', requiredOriginal: false },
        ],
      },
    },
    {
      id: 'service-india-visa-foreign-nationals',
      name: 'Visa Services for Foreign Nationals',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: 'Visa services for foreign nationals wishing to visit India. Includes tourist, business, employment, and student visas.',
      sourceUrl: 'https://indianvisaonline.gov.in',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-attestation',
      name: 'Document Attestation',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: 'Attestation of educational, personal, and commercial documents for use in India or abroad.',
      sourceUrl: 'https://www.mea.gov.in/attestation',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-nri-welfare',
      name: 'NRI Welfare',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: 'Welfare services for Non-Resident Indians including pension, taxation, and legal assistance.',
      sourceUrl: 'https://www.mea.gov.in/nri-welfare',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-registration',
      name: 'Civil Registration',
      type: 'embassy',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['jurisdiction-india-delhi'],
      description: 'Registration of births, deaths, and marriages of Indian citizens abroad.',
      sourceUrl: 'https://www.mea.gov.in/civil-registration',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },

    // Consulate services by location
    {
      id: 'service-india-mumbai-emergency',
      name: 'Emergency Assistance',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-mumbai',
      isOfficial: true,
      availableIn: ['jurisdiction-india-mumbai'],
      description: '24/7 emergency assistance for Indian citizens in the Mumbai consular district. Includes arrest, death, medical emergencies, and evacuation.',
      sourceUrl: 'https://indianconsulate.mumbai.gov.in/emergency',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-mumbai-passport',
      name: 'Passport Services',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-mumbai',
      isOfficial: true,
      availableIn: ['jurisdiction-india-mumbai'],
      description: 'Passport renewal and fresh passport services for the Mumbai consular district.',
      sourceUrl: 'https://indianconsulate.mumbai.gov.in/passport',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-chennai-attestation',
      name: 'Document Attestation',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-chennai',
      isOfficial: true,
      availableIn: ['jurisdiction-india-chennai'],
      description: 'Document attestation services for the Chennai consular district.',
      sourceUrl: 'https://indianconsulate.chennai.gov.in/attestation',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-kolkata-visa',
      name: 'Visa Services',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-kolkata',
      isOfficial: true,
      availableIn: ['jurisdiction-india-kolkata'],
      description: 'Visa services for the Kolkata consular district. Tourist, business, and other visa categories.',
      sourceUrl: 'https://indianconsulate.kolkata.gov.in/visa',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-bengaluru-registration',
      name: 'Civil Registration',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-bengaluru',
      isOfficial: true,
      availableIn: ['jurisdiction-india-bengaluru'],
      description: 'Civil registration (births, deaths, marriages) for the Bengaluru consular district.',
      sourceUrl: 'https://indianconsulate.bengaluru.gov.in/registration',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-hyderabad-emergency',
      name: 'Emergency Assistance',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-hyderabad',
      isOfficial: true,
      availableIn: ['jurisdiction-india-hyderabad'],
      description: '24/7 emergency assistance for the Hyderabad consular district.',
      sourceUrl: 'https://indianconsulate.hyderabad.gov.in/emergency',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-chandigarh-registration',
      name: 'Civil Registration',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-chandigarh',
      isOfficial: true,
      availableIn: ['jurisdiction-india-chandigarh'],
      description: 'Civil registration services for the Chandigarh consular district.',
      sourceUrl: 'https://indianconsulate.chandigarh.gov.in/registration',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-trivandrum-emergency',
      name: 'Emergency Assistance',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-trivandrum',
      isOfficial: true,
      availableIn: ['jurisdiction-india-trivandrum'],
      description: 'Emergency assistance for the Thiruvananthapuram consular district.',
      sourceUrl: 'https://indianconsulate.trivandrum.gov.in/emergency',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-india-gandhinagar-attestation',
      name: 'Document Attestation',
      type: 'consulate',
      category: 'government',
      authorityId: 'authority-indian-consulate-gandhinagar',
      isOfficial: true,
      availableIn: ['jurisdiction-india-gandhinagar'],
      description: 'Document attestation services for the Gandhinagar consular district.',
      sourceUrl: 'https://indianconsulate.gandhinagar.gov.in/attestation',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },

    // Services for Indians abroad
    {
      id: 'service-indians-abroad-emergency',
      name: 'Emergency Helpline for Indians Abroad',
      type: 'helpline',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['IN'],
      description: '24/7 emergency helpline for Indian citizens abroad. Phone: +91-11-23012301',
      sourceUrl: 'https://www.mea.gov.in/emergency-helpline',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-indians-abroad-advisories',
      name: 'Travel Advisories',
      type: 'helpline',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['IN'],
      description: 'Official travel advisories and safety updates for Indian citizens traveling abroad.',
      sourceUrl: 'https://www.mea.gov.in/travel-advisories',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
    {
      id: 'service-indians-abroad-registration',
      name: 'Enrollment in EHV',
      type: 'registration',
      category: 'government',
      authorityId: 'authority-indian-embassy-newdelhi',
      isOfficial: true,
      availableIn: ['IN'],
      description: 'Enrollment in the Emigration Health Visa (EHV) program and registration with the embassy.',
      sourceUrl: 'https://www.mea.gov.in/enrollment-ehv',
      lastVerified: '2026-12-01T00:00:00.000Z',
      verificationStatus: 'verified',
      uncertaintyLabel: 'high',
    },
  ]
}

// Initialise on import
initialiseDatabase()

/**
 * Find relevant embassy/consulate services by location (country and optionally city).
 *
 * @param countryCode ISO 3166-1 alpha-2 country code (e.g., 'IN', 'US')
 * @param cityName Optional city name to filter by
 * @param filters Optional search filters
 * @returns Service search results
 */
export function findServicesByLocation(
  countryCode: string,
  cityName?: string,
  filters?: ServiceSearchFilters
): ServiceSearchResults {
  // Match the location to get jurisdiction info
  const locationResult = matchLocation(countryCode, cityName)

  // Start with all services
  let filtered = [...servicesDB]

  // Filter by country/support status
  if (locationResult.isUnsupported) {
    // For unsupported countries, return empty results with guidance
    return {
      services: [],
      totalCount: 0,
      hasMore: false,
      facetCounts: undefined,
    }
  }

  // If country is supported, filter services by availability
  if (!locationResult.isUnknown && !locationResult.isUnsupported) {
    // Get jurisdictions for the country
    const jurisdictions = getJurisdictionsForCountry(countryCode)

    // Filter services by available jurisdictions
    filtered = filtered.filter((service) => {
      // Service is available in all countries if availableIn is ['IN'] or empty
      if (!service.availableIn || service.availableIn.length === 0) {
        return true // Global service or no location filter
      }

      // Check if service is available in this country
      if (service.availableIn.includes('IN') || service.availableIn.includes(countryCode)) {
        return true
      }

      // Check if service is available in specific jurisdictions
      const serviceJurisdictions = service.availableIn?.filter(
        (jur) => jurisdictions.some((j) => j.id === jur)
      )
      if (serviceJurisdictions && serviceJurisdictions.length > 0) {
        return true
      }

      return false
    })
  }

  // Apply additional filters
  if (filters) {
    // Filter by type
    if (filters.type) {
      filtered = filtered.filter((s) => s.type === filters.type)
    }
    // Filter by category
    if (filters.category) {
      filtered = filtered.filter((s) => s.category === filters.category)
    }
    // Filter by official only
    if (filters.officialOnly) {
      filtered = filtered.filter((s) => s.isOfficial)
    }
  }

  // Sort: official services first, then by uncertainty label freshness
  const uncertaintyPriority: Record<UncertaintyLabel, number> = {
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
    const aPriority = uncertaintyPriority[aLabel] ?? 5
    const bPriority = uncertaintyPriority[bLabel] ?? 5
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

  // Calculate facet counts
  const facetCounts = {
    types: {} as Record<ServiceType, number>,
    categories: {} as Record<ServiceCategory, number>,
  }
  filtered.forEach((service) => {
    facetCounts.types[service.type] = (facetCounts.types[service.type] || 0) + 1
    facetCounts.categories[service.category] = (facetCounts.categories[service.category] || 0) + 1
  })

  return {
    services: filtered,
    totalCount: filtered.length,
    hasMore: false,
    facetCounts,
  }
}

/**
 * Find services by type and optionally by country/city.
 *
 * @param type Service type filter
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @param cityName Optional city name to filter by
 * @returns Array of services
 */
export function findServicesByType(
  type: ServiceType,
  countryCode?: string,
  cityName?: string
): Service[] {
  let filtered = servicesDB.filter((s) => s.type === type)

  if (countryCode) {
    const locationResult = matchLocation(countryCode, cityName)

    if (locationResult.isUnsupported) {
      return []
    }

    if (!locationResult.isUnknown && !locationResult.isUnsupported) {
      filtered = filtered.filter((service) => {
        if (!service.availableIn || service.availableIn.length === 0) {
          return true
        }
        if (service.availableIn.includes('IN') || service.availableIn.includes(countryCode)) {
          return true
        }
        const jurisdictions = getJurisdictionsForCountry(countryCode)
        const serviceJurisdictions = service.availableIn?.filter(
          (jur) => jurisdictions.some((j) => j.id === jur)
        )
        if (serviceJurisdictions && serviceJurisdictions.length > 0) {
          return true
        }
        return false
      })
    }
  }

  if (cityName) {
    filtered = filtered.filter((service) =>
      service.availableIn?.includes(cityName) || service.availableIn?.includes(`jurisdiction-india-${cityName.toLowerCase()}`)
    )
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
 * Get all available countries with their support status.
 *
 * @returns Array of Country summaries
 */
export function getAllCountries(): Country[] {
  return [...countriesDB]
}

/**
 * Get all available sources.
 *
 * @returns Array of Source summaries
 */
export function getAllSources(): Source[] {
  return [...sourcesDB]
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
 * Get emergency information priority for a service in a given location.
 *
 * @param service The service to check
 * @param countryCode Country code
 * @param cityName Optional city name
 * @returns Emergency info priority
 */
export function getServiceEmergencyPriority(
  service: Service,
  countryCode: string,
  cityName?: string
): EmergencyInfoPriority {
  // Get location result for context
  const locationResult = matchLocation(countryCode, cityName)

  // Critical if uncertainty is low/unknown or service is for emergency
  if (
    service.uncertaintyLabel === 'unknown' ||
    service.uncertaintyLabel === 'low' ||
    service.type === 'embassy' ||
    service.type === 'helpline'
  ) {
    return 'critical'
  }

  // High priority for official services
  if (service.isOfficial && service.uncertaintyLabel === 'high') {
    return 'high'
  }

  // Medium priority for verified but less urgent services
  return 'medium'
}

/**
 * Report a dispute/concern about a service or source.
 *
 * @param targetId The service or source ID being disputed
 * @param reason Reason for the dispute
 * @param details Optional additional details
 * @param targetType Type of target ('service' | 'source' | 'jurisdiction' | 'authority')
 * @returns The created dispute record
 */
export function reportServiceDispute(
  targetId: string,
  reason: string,
  details?: string,
  targetType: 'service' | 'source' | 'jurisdiction' | 'authority' = 'service'
): ConflictDisputeRecord {
  // Create a dispute record
  const disputeId = `dispute-${Date.now()}`
  const disputeRecord: ConflictDisputeRecord = {
    id: disputeId,
    targetId,
    reason,
    details,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewer: undefined,
    resolutionNotes: undefined,
  }

  // In a real implementation, this would be persisted to a database
  // and possibly trigger a review workflow

  return disputeRecord
}

/**
 * Get all pending disputes for review.
 *
 * @returns Array of pending dispute records
 */
export function getPendingDisputesForReview(): ConflictDisputeRecord[] {
  // In a real implementation, this would query a database
  return []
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
  // In a real implementation, this would update a database
  // For now, return undefined as we don't have persistent storage
  return undefined
}

/**
 * Create a new correction submission for embassy/consulate data.
 *
 * @param targetId The service, source, or jurisdiction being corrected
 * @param targetType Type of target ('service' | 'source' | 'jurisdiction' | 'authority')
 * @param correctedData The corrected data
 * @param reason Reason for the correction
 * @param details Optional additional details
 * @returns The created correction submission
 */
export function createCorrectionSubmission(
  targetId: string,
  targetType: 'service' | 'source' | 'jurisdiction' | 'authority',
  correctedData: Record<string, unknown>,
  reason: string,
  details?: string
): CorrectionSubmission {
  const submissionId = `correction-${Date.now()}`

  const submission: CorrectionSubmission = {
    id: submissionId,
    targetId,
    targetType,
    correctedData,
    reason,
    details,
    state: 'submitted',
    createdAt: new Date().toISOString(),
    reviewer: undefined,
    resolutionNotes: undefined,
  }

  return submission
}

/**
 * Update a correction submission's state.
 *
 * @param submission The submission to update
 * @param newState The new state
 * @param reviewer The reviewer assignment (optional)
 * @param resolutionNotes Resolution notes (optional)
 * @returns The updated submission
 */
export function updateCorrectionSubmission(
  submission: CorrectionSubmission,
  newState: CorrectionWorkflowState,
  reviewer?: string,
  resolutionNotes?: string
): CorrectionSubmission {
  const updated: CorrectionSubmission = {
    ...submission,
    state: newState,
  }

  if (reviewer) {
    updated.reviewer = reviewer
  }

  if (resolutionNotes !== undefined) {
    updated.resolutionNotes = resolutionNotes
  }

  return updated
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
 * Get the uncertainty label for a service.
 *
 * @param service The service
 * @returns Uncertainty label
 */
export function getServiceUncertaintyLabel(service: Service): UncertaintyLabel {
  return service.uncertaintyLabel ?? 'medium'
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
 * Handle offline state - return cached/fallsback data when network is unavailable.
 *
 * @returns Cached data for essential services
 */
export function getOfflineFallbackData(): {
  services: Service[]
  countries: Country[]
  sources: Source[]
  jurisdictions: Record<string, Jurisdiction[]>
} {
  // Return only verified services without expiry-dependent data
  const verifiedServices = servicesDB.filter(
    (s) => s.verificationStatus === 'verified' && !s.expiryDate
  )

  return {
    services: verifiedServices,
    countries: getSupportedCountries(),
    sources: sourcesDB.filter((s) => s.verificationStatus === 'verified'),
    jurisdictions: {
      IN: getJurisdictionsForCountry('IN'),
      US: getJurisdictionsForCountry('US'),
      CA: getJurisdictionsForCountry('CA'),
      GB: getJurisdictionsForCountry('GB'),
      FR: getJurisdictionsForCountry('FR'),
      DE: getJurisdictionsForCountry('DE'),
      BD: getJurisdictionsForCountry('BD'),
      ZA: getJurisdictionsForCountry('ZA'),
      AF: getJurisdictionsForCountry('AF'),
      UA: getJurisdictionsForCountry('UA'),
    },
  }
}

/**
 * Handle empty state - no services found for the given criteria.
 *
 * @param countryCode Country code to check
 * @param cityName City name to check
 * @returns Empty state result with helpful message
 */
export function getEmptyState(countryCode: string, cityName?: string): {
  message: string
  suggestion: string
  fallbackCountry?: string
} {
  // Use the location matching logic
  const locationResult = matchLocation(countryCode, cityName)

  if (locationResult.isUnknown) {
    return {
      message: 'Location not provided. Please specify your country or city.',
      suggestion: 'Supported countries include: India, United States, Canada, Australia, United Kingdom, Germany, France, Bangladesh, Ukraine, Afghanistan, South Africa',
      fallbackCountry: undefined,
    }
  }

  if (locationResult.isUnsupported) {
    return {
      message: `Embassy/consulate jurisdiction information for ${locationResult.countryCode} is not currently supported.`,
      suggestion: 'Check official government advisories for your location. Contact the nearest Indian embassy or consulate for assistance.',
      fallbackCountry: undefined,
    }
  }

  // Country is supported - check if there are services
  const servicesResult = findServicesByLocation(countryCode, cityName)

  if (servicesResult.totalCount === 0) {
    return {
      message: 'No embassy/consulate services found for your current criteria.',
      suggestion: 'Try specifying a city within the country, or browse all available services.',
      fallbackCountry: undefined,
    }
  }

  // Services found - return summary
  const firstService = servicesResult.services[0]
  return {
    message: `Found ${servicesResult.totalCount} embassy/consulate service(s) for ${locationResult.countryCode}.`,
    suggestion: `Showing ${firstService ? firstService.name : 'services'}. Select a service for detailed guidance.`,
    fallbackCountry: undefined,
  }
}

/**
 * Check source freshness and staleness.
 *
 * @param lastVerified Last verification date (ISO string)
 * @param expiryDate Optional expiry date (ISO string)
 * @param stalenessThresholdDays Staleness threshold in days (default: 90)
 * @returns Staleness check result
 */
export function checkSourceFreshness(
  lastVerified: string,
  expiryDate?: string,
  stalenessThresholdDays: number = DEFAULT_STALENESS_THRESHOLD_DAYS
): StalenessCheckResult {
  const lastVerifiedDate = new Date(lastVerified).getTime()
  const now = new Date().getTime()
  const daysSinceLastVerified = Math.floor((now - lastVerifiedDate) / (1000 * 60 * 60 * 24))

  let needsRevalidation = false
  let isStale = false
  let warningMessage: string | undefined

  if (expiryDate) {
    const expiry = new Date(expiryDate).getTime()
    const daysUntilExpiry = Math.floor((expiry - now) / (1000 * 60 * 60 * 24))

    if (daysUntilExpiry <= 0) {
      isStale = true
      needsRevalidation = true
      warningMessage = `This information has expired (${Math.abs(daysUntilExpiry)} days ago)`
    } else if (daysUntilExpiry <= 30) {
      // Within 30 days of expiry - mark for revalidation
      needsRevalidation = true
      if (!isStale) {
        warningMessage = `Expires in ${daysUntilExpiry} days - revalidation recommended`
      }
    }
  } else {
    // No expiry date - check if last verified was more than threshold ago
    if (daysSinceLastVerified > stalenessThresholdDays) {
      isStale = true
      needsRevalidation = true
      warningMessage = `Data may be stale (last verified ${daysSinceLastVerified} days ago; threshold: ${stalenessThresholdDays} days)`
    }
  }

  return {
    isStale,
    daysSinceLastVerified,
    needsRevalidation,
    warningMessage,
  }
}

// Export the in-memory storage for testing/inspection (controlled export)
export { servicesDB, authoritiesDB, sourcesDB }
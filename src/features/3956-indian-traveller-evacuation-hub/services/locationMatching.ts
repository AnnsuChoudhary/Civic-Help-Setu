//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Location-aware routing with unknown-location and unsupported-country handling.
//
// Provides location matching logic that handles:
// - Unknown location (no city provided)
// - Unsupported country (country not in supported list)
// - Known countries and cities with evacuation information
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type {
  Country,
  City,
  LocationMatchingResult,
} from '../models'

// Supported countries for which evacuation information is available
const SUPPORTED_COUNTRIES = new Set(['IN', 'US', 'CA', 'AU', 'GB', 'UA', 'SY', 'AF'])

// Unknown sentinel country code
const UNKNOWN_COUNTRY_CODE = 'XX'

/**
 * Match a user-provided country code and city name against known data.
 * Returns a LocationMatchingResult with the matched city or handling for
 * unknown/unsupported scenarios.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code (e.g., 'IN', 'US')
 * @param cityName Optional city name provided by the user
 * @returns LocationMatchingResult with matching information
 */
export function matchLocation(
  countryCode: string | undefined,
  cityName?: string
): LocationMatchingResult {
  // Normalise country code to uppercase
  const normalisedCountryCode = (countryCode || '').toUpperCase()

  // Case 1: No country code provided (unknown location)
  if (!normalisedCountryCode) {
    return {
      cityId: null,
      countryCode: null,
      isUnknown: true,
      isUnsupported: false,
      message: 'Location not provided. Please specify your country or city.',
      fallbackCity: undefined,
    }
  }

  // Case 2: Country is not in the supported list
  if (!SUPPORTED_COUNTRIES.has(normalisedCountryCode)) {
    return {
      cityId: null,
      countryCode: normalisedCountryCode,
      isUnknown: false,
      isUnsupported: true,
      message: `Evacuation information for ${normalisedCountryCode} is not currently supported. Please check official government advisories.`,
      fallbackCity: undefined,
    }
  }

  // Case 3: Country is supported - try to match city
  if (cityName) {
    const matchedCity = INDIAN_CITIES.find(
      (city) => city.countryCode === normalisedCountryCode && city.name.toLowerCase() === cityName.toLowerCase()
    )

    if (matchedCity) {
      return {
        cityId: matchedCity.id,
        countryCode: matchedCity.countryCode,
        isUnknown: false,
        isUnsupported: false,
        message: `Found evacuation information for ${matchedCity.name}.`,
        fallbackCity: matchedCity,
      }
    }

    // City not found in the known list - return with message
    return {
      cityId: null,
      countryCode: normalisedCountryCode,
      isUnknown: false,
      isUnsupported: false,
      message: `City "${cityName}" not found in known locations. Showing general information for ${normalisedCountryCode}.`,
      fallbackCity: undefined,
    }
  }

  // Case 4: Country supported but no city specified - use default
  const countryInfo = COUNTRIES.find((c) => c.code === normalisedCountryCode)
  const defaultCity = countryInfo?.defaultCity
    ? { id: 'default', name: countryInfo.defaultCity, countryCode: normalisedCountryCode }
    : undefined

  return {
    cityId: defaultCity?.id ?? null,
    countryCode: normalisedCountryCode,
    isUnknown: false,
    isUnsupported: false,
    message: `Showing general evacuation information for ${normalisedCountryCode}.`,
    fallbackCity: defaultCity,
  }
}

/**
 * Get the default city for a given country code.
 * Used when no city is specified by the user.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @returns The default city or undefined
 */
export function getDefaultCity(countryCode: string): City | undefined {
  const info = COUNTRIES.find((c) => c.code === countryCode)
  if (!info || !info.defaultCity) return undefined

  return {
    id: 'default',
    name: info.defaultCity,
    countryCode: info.code,
    hasEvacuationInfo: info.isSupported,
    riskPriority: undefined,
    relevantDisasters: undefined,
  } as City
}

/**
 * Get all supported countries.
 *
 * @returns Array of supported Country summaries
 */
export function getSupportedCountries(): Country[] {
  return COUNTRIES.filter((c) => c.isSupported)
}

/**
 * Check if a country code is supported.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @returns Whether the country is supported
 */
export function isCountrySupported(countryCode: string): boolean {
  return SUPPORTED_COUNTRIES.has(countryCode.toUpperCase())
}

/**
 * Get emergency priority based on risk priority and disaster types.
 *
 * @param city The city to assess
 * @returns Emergency info priority level
 */
export function getEmergencyPriority(city: City | undefined): EmergencyInfoPriority {
  if (!city) return 'low'

  const { riskPriority, relevantDisasters } = city

  if (!riskPriority) return 'medium'

  // High risk priority (4-5) or conflict-relevant disasters
  if (riskPriority >= 4 || relevantDisasters?.includes('conflict')) {
    return 'critical'
  }

  // Medium risk priority (2-3)
  if (riskPriority >= 2) {
    return 'high'
  }

  // Low risk priority (1)
  return 'low'
}

export { SUPPORTED_COUNTRIES, UNKNOWN_COUNTRY_CODE }
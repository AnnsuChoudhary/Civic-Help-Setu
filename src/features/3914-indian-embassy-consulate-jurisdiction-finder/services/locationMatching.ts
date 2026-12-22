//
// Indian Embassy and Consulate Jurisdiction Finder
// Feature #3914 | Level 3 Implementation
//
// Location-aware routing with unknown-location and unsupported-country handling.
//
// Provides location matching logic that handles:
// - Unknown location (no country provided)
// - Unsupported country (country not in supported list)
// - Known countries and cities with embassy/consulate jurisdiction information
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import type {
  Country,
  Jurisdiction,
  Authority,
  LocationMatchingResult,
} from '../models'

// Supported countries for which embassy/consulate jurisdiction information is available
const SUPPORTED_COUNTRIES = new Set([
  'AF', // Afghanistan
  'AU', // Australia
  'BD', // Bangladesh
  'CA', // Canada
  'FR', // France
  'DE', // Germany
  'IN', // India
  'GB', // United Kingdom
  'US', // United States
  'UA', // Ukraine
  'ZA', // South Africa
])

// Unknown sentinel country code
const UNKNOWN_COUNTRY_CODE = 'XX'

/**
 * Match a user-provided country code and city name against known embassy/consulate jurisdiction data.
 * Returns a LocationMatchingResult with the matched jurisdiction or handling for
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
      jurisdictionId: null,
      countryCode: null,
      isUnknown: true,
      isUnsupported: false,
      message: 'Location not provided. Please specify your country or city.',
      fallbackJurisdiction: undefined,
    }
  }

  // Case 2: Country is not in the supported list
  if (!SUPPORTED_COUNTRIES.has(normalisedCountryCode)) {
    return {
      jurisdictionId: null,
      countryCode: normalisedCountryCode,
      isUnknown: false,
      isUnsupported: true,
      message: `Embassy/consulate jurisdiction information for ${normalisedCountryCode} is not currently supported. Please check official government advisories.`,
      fallbackJurisdiction: undefined,
    }
  }

  // Case 3: Country is supported - try to match city
  if (cityName) {
    // Find a jurisdiction that matches the city name
    // In a full implementation, this would search a jurisdiction database
    // For now, we use a simple name match against known Indian cities
    const matchedJurisdiction = findJurisdictionByCity(normalisedCountryCode, cityName)

    if (matchedJurisdiction) {
      return {
        jurisdictionId: matchedJurisdiction.id,
        countryCode: matchedJurisdiction.countryCode,
        isUnknown: false,
        isUnsupported: false,
        message: `Found embassy/consulate jurisdiction for ${matchedJurisdiction.name}.`,
        fallbackJurisdiction: matchedJurisdiction,
      }
    }

    // City not found in the known list - return with message
    return {
      jurisdictionId: null,
      countryCode: normalisedCountryCode,
      isUnknown: false,
      isUnsupported: false,
      message: `City "${cityName}" not found in known embassy/consulate jurisdictions. Showing general information for ${normalisedCountryCode}.`,
      fallbackJurisdiction: undefined,
    }
  }

  // Case 4: Country supported but no city specified - use default
  // Return the national-level jurisdiction (Indian embassy in capital)
  const defaultJurisdiction = getDefaultJurisdiction(normalisedCountryCode)

  return {
    jurisdictionId: defaultJurisdiction.id,
    countryCode: normalisedCountryCode,
    isUnknown: false,
    isUnsupported: false,
    message: `Showing general embassy/consulate information for ${normalisedCountryCode}.`,
    fallbackJurisdiction: defaultJurisdiction,
  }
}

/**
 * Find a jurisdiction by city name for a given country code.
 * This is a simplified lookup - in production, this would use a comprehensive
 * geospatial/jurisdiction database.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @param cityName City name to match
 * @returns Matching jurisdiction or undefined
 */
function findJurisdictionByCity(
  countryCode: string,
  cityName: string
): Jurisdiction | undefined {
  // Known Indian cities and their consular jurisdictions
  const indianCityJurisdictions: Record<string, Jurisdiction> = {
    // Delhi NCR - President's Embassy
    delhi: {
      id: 'jurisdiction-india-delhi',
      level: 'national',
      name: 'Delhi',
      countryCode: 'IN',
      isConsularDistrict: false,
      areas: [
        { name: 'New Delhi', type: 'city' },
        { name: 'Old Delhi', type: 'city' },
      ],
      authorityId: 'authority-indian-embassy-newdelhi',
    },
    // Mumbai - Consulate General
    mumbai: {
      id: 'jurisdiction-india-mumbai',
      level: 'consular-district',
      name: 'Mumbai',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Mumbai City', type: 'city' },
        { name: 'Suburban Mumbai', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-mumbai',
    },
    // Chennai - Consulate General
    chennai: {
      id: 'jurisdiction-india-chennai',
      level: 'consular-district',
      name: 'Chennai',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Chennai City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-chennai',
    },
    // Kolkata - Consulate General
    kolkata: {
      id: 'jurisdiction-india-kolkata',
      level: 'consular-district',
      name: 'Kolkata',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Kolkata City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-kolkata',
    },
    // Bengaluru - Consulate General
    bengaluru: {
      id: 'jurisdiction-india-bengaluru',
      level: 'consular-district',
      name: 'Bengaluru',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Bengaluru City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-bengaluru',
    },
    // Hyderabad - Consulate General
    hyderabad: {
      id: 'jurisdiction-india-hyderabad',
      level: 'consular-district',
      name: 'Hyderabad',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Hyderabad City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-hyderabad',
    },
    // Ahmedabad - Consulate
    ahmedabad: {
      id: 'jurisdiction-india-ahmedabad',
      level: 'consular-district',
      name: 'Ahmedabad',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Ahmedabad City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-ahmedabad',
    },
    // Punjab region - Chandigarh
    chandigarh: {
      id: 'jurisdiction-india-chandigarh',
      level: 'consular-district',
      name: 'Chandigarh',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Chandigarh City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-chandigarh',
    },
    // Kerala - Thiruvananthapuram
    thiruvananthapuram: {
      id: 'jurisdiction-india-trivandrum',
      level: 'consular-district',
      name: 'Thiruvananthapuram',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Thiruvananthapuram City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-trivandrum',
    },
    // Gujarat - Gandhinagar
    gandhinagar: {
      id: 'jurisdiction-india-gandhinagar',
      level: 'consular-district',
      name: 'Gandhinagar',
      countryCode: 'IN',
      isConsularDistrict: true,
      areas: [
        { name: 'Gandhinagar City', type: 'city' },
      ],
      authorityId: 'authority-indian-consulate-gandhinagar',
    },
  }

  // Try to match the city name (case-insensitive)
  const lowerCity = cityName.toLowerCase().trim()
  for (const [key, jurisdiction] of Object.entries(indianCityJurisdictions)) {
    if (key === lowerCity || jurisdiction.name.toLowerCase() === lowerCity) {
      return jurisdiction
    }
  }

  // Check if the city is in any of the known jurisdictions' areas
  for (const jurisdiction of Object.values(indianCityJurisdictions)) {
    for (const area of jurisdiction.areas) {
      if (area.name.toLowerCase() === lowerCity) {
        return jurisdiction
      }
    }
  }

  return undefined
}

/**
 * Get the default jurisdiction for a given country code.
 * Used when no city is specified by the user - returns the national embassy.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @returns The default jurisdiction or undefined
 */
function getDefaultJurisdiction(countryCode: string): Jurisdiction | undefined {
  // Map country codes to their default embassy/consulate jurisdictions
  const defaultJurisdictions: Record<string, Jurisdiction> = {
    // India - the main embassy in New Delhi
    IN: {
      id: 'jurisdiction-india-delhi',
      level: 'national',
      name: 'Delhi (National Capital)',
      countryCode: 'IN',
      isConsularDistrict: false,
      areas: [
        { name: 'New Delhi', type: 'city' },
        { name: 'Old Delhi', type: 'city' },
      ],
      authorityId: 'authority-indian-embassy-newdelhi',
    },
    // United States - Embassy in Washington DC
    US: {
      id: 'jurisdiction-us-washington',
      level: 'national',
      name: 'Washington, D.C.',
      countryCode: 'US',
      isConsularDistrict: false,
      areas: [
        { name: 'Washington, D.C.', type: 'city' },
      ],
      authorityId: 'authority-us-embassy-washington',
    },
    // Canada - High Commission in Ottawa
    CA: {
      id: 'jurisdiction-ca-ottawa',
      level: 'national',
      name: 'Ottawa',
      countryCode: 'CA',
      isConsularDistrict: false,
      areas: [
        { name: 'Ottawa', type: 'city' },
      ],
      authorityId: 'authority-ca-highcommission-ottawa',
    },
    // Australia - High Commission in Canberra
    AU: {
      id: 'jurisdiction-au-canonberra',
      level: 'national',
      name: 'Canberra',
      countryCode: 'AU',
      isConsularDistrict: false,
      areas: [
        { name: 'Canberra', type: 'city' },
      ],
      authorityId: 'authority-au-highcommission-canonberra',
    },
    // United Kingdom - High Commission in London
    GB: {
      id: 'jurisdiction-gb-london',
      level: 'national',
      name: 'London',
      countryCode: 'GB',
      isConsularDistrict: false,
      areas: [
        { name: 'London', type: 'city' },
      ],
      authorityId: 'authority-gb-highcommission-london',
    },
    // France - Embassy in Paris
    FR: {
      id: 'jurisdiction-fr-paris',
      level: 'national',
      name: 'Paris',
      countryCode: 'FR',
      isConsularDistrict: false,
      areas: [
        { name: 'Paris', type: 'city' },
      ],
      authorityId: 'authority-fr-embassy-paris',
    },
    // Germany - Embassy in Berlin
    DE: {
      id: 'jurisdiction-de-berlin',
      level: 'national',
      name: 'Berlin',
      countryCode: 'DE',
      isConsularDistrict: false,
      areas: [
        { name: 'Berlin', type: 'city' },
      ],
      authorityId: 'authority-de-embassy-berlin',
    },
    // Bangladesh - High Commission in Dhaka
    BD: {
      id: 'jurisdiction-bd-dhaka',
      level: 'national',
      name: 'Dhaka',
      countryCode: 'BD',
      isConsularDistrict: false,
      areas: [
        { name: 'Dhaka', type: 'city' },
      ],
      authorityId: 'authority-bd-highcommission-dhaka',
    },
    // South Africa - High Commission in Pretoria
    ZA: {
      id: 'jurisdiction-za-prettoria',
      level: 'national',
      name: 'Pretoria',
      countryCode: 'ZA',
      isConsularDistrict: false,
      areas: [
        { name: 'Pretoria', type: 'city' },
      ],
      authorityId: 'authority-za-highcommission-prettoria',
    },
    // Afghanistan - Embassy in Kabul
    AF: {
      id: 'jurisdiction-af-kabul',
      level: 'national',
      name: 'Kabul',
      countryCode: 'AF',
      isConsularDistrict: false,
      areas: [
        { name: 'Kabul', type: 'city' },
      ],
      authorityId: 'authority-af-embassy-kabul',
    },
    // Ukraine - Embassy in Kyiv
    UA: {
      id: 'jurisdiction-ua-kyiv',
      level: 'national',
      name: 'Kyiv',
      countryCode: 'UA',
      isConsularDistrict: false,
      areas: [
        { name: 'Kyiv', type: 'city' },
      ],
      authorityId: 'authority-ua-embassy-kyiv',
    },
  }

  return defaultJurisdictions[countryCode]
}

/**
 * Get the default city for a given country code.
 * Used when no city is specified by the user.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @returns The default city or undefined
 */
export function getDefaultCity(countryCode: string): { id: string; name: string; countryCode: string } | undefined {
  const info = DEFAULT_JURISDICTIONS.find((j) => j.countryCode === countryCode)
  if (!info) return undefined

  return {
    id: info.id,
    name: info.name,
    countryCode: info.countryCode,
  }
}

/**
 * Get all supported countries.
 *
 * @returns Array of supported Country summaries
 */
export function getSupportedCountries(): Country[] {
  // Return countries from the predefined lists that are supported
  return [
    ...COUNTRIES_WITH_INDIAN_DIPLOMATIC_MISSIONS.filter((c) => c.isSupported),
    ...COUNTRIES_WITHOUT_INDIAN_DIPLOMATIC_MISSIONS.filter((c) => !c.isSupported),
  ]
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
 * Get embassy/consulate jurisdictions for a country.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code
 * @returns Array of jurisdictions for the country
 */
export function getJurisdictionsForCountry(countryCode: string): Jurisdiction[] {
  const code = countryCode.toUpperCase()

  // Known jurisdictions by country
  const countryJurisdictions: Record<string, Jurisdiction[]> = {
    IN: [
      {
        id: 'jurisdiction-india-delhi',
        level: 'national',
        name: 'Delhi (National Capital)',
        countryCode: 'IN',
        isConsularDistrict: false,
        areas: [
          { name: 'New Delhi', type: 'city' },
          { name: 'Old Delhi', type: 'city' },
        ],
        authorityId: 'authority-indian-embassy-newdelhi',
      },
      {
        id: 'jurisdiction-india-mumbai',
        level: 'consular-district',
        name: 'Mumbai',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Mumbai City', type: 'city' },
          { name: 'Suburban Mumbai', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-mumbai',
      },
      {
        id: 'jurisdiction-india-chennai',
        level: 'consular-district',
        name: 'Chennai',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Chennai City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-chennai',
      },
      {
        id: 'jurisdiction-india-kolkata',
        level: 'consular-district',
        name: 'Kolkata',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Kolkata City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-kolkata',
      },
      {
        id: 'jurisdiction-india-bengaluru',
        level: 'consular-district',
        name: 'Bengaluru',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Bengaluru City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-bengaluru',
      },
      {
        id: 'jurisdiction-india-hyderabad',
        level: 'consular-district',
        name: 'Hyderabad',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Hyderabad City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-hyderabad',
      },
      {
        id: 'jurisdiction-india-chandigarh',
        level: 'consular-district',
        name: 'Chandigarh',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Chandigarh City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-chandigarh',
      },
      {
        id: 'jurisdiction-india-trivandrum',
        level: 'consular-district',
        name: 'Thiruvananthapuram',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Thiruvananthapuram City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-trivandrum',
      },
      {
        id: 'jurisdiction-india-gandhinagar',
        level: 'consular-district',
        name: 'Gandhinagar',
        countryCode: 'IN',
        isConsularDistrict: true,
        areas: [
          { name: 'Gandhinagar City', type: 'city' },
        ],
        authorityId: 'authority-indian-consulate-gandhinagar',
      },
    ],
    US: [
      {
        id: 'jurisdiction-us-washington',
        level: 'national',
        name: 'Washington, D.C.',
        countryCode: 'US',
        isConsularDistrict: false,
        areas: [
          { name: 'Washington, D.C.', type: 'city' },
        ],
        authorityId: 'authority-us-embassy-washington',
      },
      {
        id: 'jurisdiction-us-newyork',
        level: 'consular-district',
        name: 'New York',
        countryCode: 'US',
        isConsularDistrict: true,
        areas: [
          { name: 'New York City', type: 'city' },
        ],
        authorityId: 'authority-us-consulate-newyork',
      },
      {
        id: 'jurisdiction-us-chicago',
        level: 'consular-district',
        name: 'Chicago',
        countryCode: 'US',
        isConsularDistrict: true,
        areas: [
          { name: 'Chicago City', type: 'city' },
        ],
        authorityId: 'authority-us-consulate-chicago',
      },
    ],
    CA: [
      {
        id: 'jurisdiction-ca-ottawa',
        level: 'national',
        name: 'Ottawa',
        countryCode: 'CA',
        isConsularDistrict: false,
        areas: [
          { name: 'Ottawa', type: 'city' },
        ],
        authorityId: 'authority-ca-highcommission-ottawa',
      },
      {
        id: 'jurisdiction-ca-toronto',
        level: 'consular-district',
        name: 'Toronto',
        countryCode: 'CA',
        isConsularDistrict: true,
        areas: [
          { name: 'Toronto City', type: 'city' },
        ],
        authorityId: 'authority-ca-consulate-toronto',
      },
    ],
    GB: [
      {
        id: 'jurisdiction-gb-london',
        level: 'national',
        name: 'London',
        countryCode: 'GB',
        isConsularDistrict: false,
        areas: [
          { name: 'London', type: 'city' },
        ],
        authorityId: 'authority-gb-highcommission-london',
      },
    ],
    FR: [
      {
        id: 'jurisdiction-fr-paris',
        level: 'national',
        name: 'Paris',
        countryCode: 'FR',
        isConsularDistrict: false,
        areas: [
          { name: 'Paris', type: 'city' },
        ],
        authorityId: 'authority-fr-embassy-paris',
      },
    ],
    DE: [
      {
        id: 'jurisdiction-de-berlin',
        level: 'national',
        name: 'Berlin',
        countryCode: 'DE',
        isConsularDistrict: false,
        areas: [
          { name: 'Berlin', type: 'city' },
        ],
        authorityId: 'authority-de-embassy-berlin',
      },
    ],
    BD: [
      {
        id: 'jurisdiction-bd-dhaka',
        level: 'national',
        name: 'Dhaka',
        countryCode: 'BD',
        isConsularDistrict: false,
        areas: [
          { name: 'Dhaka', type: 'city' },
        ],
        authorityId: 'authority-bd-highcommission-dhaka',
      },
    ],
    ZA: [
      {
        id: 'jurisdiction-za-prettoria',
        level: 'national',
        name: 'Pretoria',
        countryCode: 'ZA',
        isConsularDistrict: false,
        areas: [
          { name: 'Pretoria', type: 'city' },
        ],
        authorityId: 'authority-za-highcommission-prettoria',
      },
    },
    AF: [
      {
        id: 'jurisdiction-af-kabul',
        level: 'national',
        name: 'Kabul',
        countryCode: 'AF',
        isConsularDistrict: false,
        areas: [
          { name: 'Kabul', type: 'city' },
        ],
        authorityId: 'authority-af-embassy-kabul',
      },
    },
    UA: [
      {
        id: 'jurisdiction-ua-kyiv',
        level: 'national',
        name: 'Kyiv',
        countryCode: 'UA',
        isConsularDistrict: false,
        areas: [
          { name: 'Kyiv', type: 'city' },
        ],
        authorityId: 'authority-ua-embassy-kyiv',
      },
    ],
  }

  return countryJurisdictions[code] || []
}

/**
 * Handle offline state - return cached/fallsback data when network is unavailable.
 *
 * @returns Cached data for essential services
 */
export function getOfflineFallbackData(): {
  countries: Country[]
  jurisdictions: Record<string, Jurisdiction[]>
} {
  return {
    countries: getSupportedCountries(),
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
 * @param cityId City ID to check
 * @returns Empty state result with helpful message
 */
export function getEmptyState(countryCode: string, cityName?: string): {
  message: string
  suggestion: string
  fallbackCountry?: string
} {
  const countryCodeUpper = countryCode.toUpperCase()

  // Check if country is recognised
  const supportedCountries = getSupportedCountries()
  const country = supportedCountries.find((c) => c.code === countryCodeUpper)

  if (!country) {
    return {
      message: 'Country not recognised. Please check the country code and try again.',
      suggestion: `Supported countries: ${supportedCountries
        .filter((c) => c.isSupported)
        .map((c) => c.name)
        .join(', ')}`,
    }
  }

  if (country.isUnsupported === true) {
    return {
      message: `Embassy/consulate jurisdiction information for ${country.name} is not currently supported.`,
      suggestion: 'Check official government advisories for your location.',
      fallbackCountry: undefined,
    }
  }

  // If city name provided, check if it's known
  if (cityName) {
    const matched = findJurisdictionByCity(countryCodeUpper, cityName)
    if (matched) {
      return {
        message: `Embassy/consulate jurisdiction found for ${matched.name}.`,
        suggestion: 'Services and guidance are available for this location.',
        fallbackCountry: undefined,
      }
    }
    return {
      message: `City "${cityName}" not found in known embassy/consulate jurisdictions for ${country.name}.`,
      suggestion: 'Try specifying a major city or check the official embassy website for your area.',
      fallbackCountry: undefined,
    }
  }

  // No city specified - show general information
  return {
    message: `Embassy/consulate jurisdiction information for ${country.name}.`,
    suggestion: 'Select a specific city within the country for detailed jurisdiction information.',
    fallbackCountry: undefined,
  }
}
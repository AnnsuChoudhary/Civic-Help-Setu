//
// Countries relevant to Indian Senior Citizen and Woman Traveller Safety Planning.
// Each entry represents a country with significant Indian diaspora presence and/or
// relevant government travel advisories and safety services.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3955
//

/**
 * Countries with Indian diplomatic missions and relevant safety services.
 * These are the countries for which official safety planning information is available.
 */
export const INDIAN_TRAVEL_COUNTRIES = Object.freeze([
  { id: 'in', label: 'India', dialCode: '91', isSupported: true },
  { id: 'us', label: 'United States', dialCode: '1', isSupported: true },
  { id: 'ca', label: 'Canada', dialCode: '1', isSupported: true },
  { id: 'uk', label: 'United Kingdom', dialCode: '44', isSupported: true },
  { id: 'au', label: 'Australia', dialCode: '61', isSupported: true },
  { id: 'uae', label: 'United Arab Emirates', dialCode: '971', isSupported: true },
  { id: 'sg', label: 'Singapore', dialCode: '65', isSupported: true },
  { id: 'de', label: 'Germany', dialCode: '49', isSupported: true },
  { id: 'fr', label: 'France', dialCode: '33', isSupported: true },
  { id: 'jp', label: 'Japan', dialCode: '81', isSupported: true },
  { id: 'kr', label: 'South Korea', dialCode: '82', isSupported: true },
  { id: 'sa', label: 'Saudi Arabia', dialCode: '966', isSupported: true },
  { id: 'eg', label: 'Egypt', dialCode: '20', isSupported: true },
  { id: 'za', label: 'South Africa', dialCode: '27', isSupported: true },
  { id: 'nz', label: 'New Zealand', dialCode: '64', isSupported: true },
  { id: 'il', label: 'Israel', dialCode: '972', isSupported: true },
  { id: 'io', label: 'Italy', dialCode: '39', isSupported: true },
  { id: 'es', label: 'Spain', dialCode: '34', isSupported: true },
  { id: 'ca', label: 'Canada', dialCode: '1', isSupported: true },
  { id: 'in', label: 'India', dialCode: '91', isSupported: true },
])

/**
 * Unsupported countries - for locations without dedicated safety planning data.
 * Users should exercise additional caution and refer to general emergency resources.
 */
export const UNSUPPORTED_COUNTRIES = Object.freeze([
  { id: 'xx', label: 'Unsupported / Unknown', dialCode: '', isSupported: false }),
])
//
// Indian Embassy and Consulate Jurisdiction Finder - Test Fixtures
// Feature #3914 | Level 3 Implementation
//
// Representative test fixtures for multiple countries and at least one
// unsupported/uncertain jurisdiction for unit tests, integration tests, and
// end-to-end tests.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import type { Country } from '../models'

/**
 * Test fixture: Supported countries with Indian diplomatic missions.
 * These countries have embassy/consulate jurisdiction information available.
 */
export const SUPPORTED_COUNTRIES_FIXTURE: ReadonlyArray<Country> = Object.freeze([

  // India - the primary country with extensive missions
  {
    code: 'IN',
    name: 'India',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'New Delhi',
    regionalSubdivisions: [
      { name: 'Jammu and Kashmir', type: 'union-territory', code: 'JK' },
      { name: 'Ladakh', type: 'union-territory', code: 'LA' },
      { name: 'Delhi', type: 'union-territory', code: 'DL' },
      { name: 'Puducherry', type: 'union-territory', code: 'PY' },
      { name: 'Andhra Pradesh', type: 'state', code: 'AP' },
      { name: 'Arunachal Pradesh', type: 'state', code: 'AR' },
      { name: 'Assam', type: 'state', code: 'AS' },
      { name: 'Bihar', type: 'state', code: 'BR' },
      { name: 'Chhattisgarh', type: 'state', code: 'CT' },
      { name: 'Goa', type: 'state', code: 'GA' },
      { name: 'Gujarat', type: 'state', code: 'GJ' },
      { name: 'Haryana', type: 'state', code: 'HR' },
      { name: 'Himachal Pradesh', type: 'state', code: 'HP' },
      { name: 'Jharkhand', type: 'state', code: 'JH' },
      { name: 'Karnataka', type: 'state', code: 'KA' },
      { name: 'Kerala', type: 'state', code: 'KL' },
      { name: 'Madhya Pradesh', type: 'state', code: 'MP' },
      { name: 'Maharashtra', type: 'state', code: 'MH' },
      { name: 'Manipur', type: 'state', code: 'MN' },
      { name: 'Meghalaya', type: 'state', code: 'ME' },
      { name: 'Mizoram', type: 'state', code: 'MZ' },
      { name: 'Nagaland', type: 'state', code: 'NL' },
      { name: 'Odisha', type: 'state', code: 'OR' },
      { name: 'Punjab', type: 'state', code: 'PB' },
      { name: 'Rajasthan', type: 'state', code: 'RJ' },
      { name: 'Sikkim', type: 'state', code: 'SK' },
      { name: 'Tamil Nadu', type: 'state', code: 'TN' },
      { name: 'Telangana', type: 'state', code: 'TS' },
      { name: 'Tripura', type: 'state', code: 'TR' },
      { name: 'Uttar Pradesh', type: 'state', code: 'UP' },
      { name: 'Uttarakhand', type: 'state', code: 'UK' },
      { name: 'West Bengal', type: 'state', code: 'WB' },
    ],
  },

  // United States - major embassy/consulate network
  {
    code: 'US',
    name: 'United States',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Washington, D.C.',
    regionalSubdivisions: [
      { name: 'California', type: 'state', code: 'CA' },
      { name: 'Texas', type: 'state', code: 'TX' },
      { name: 'New York', type: 'state', code: 'NY' },
      { name: 'Florida', type: 'state', code: 'FL' },
    ],
  },

  // Canada - high commission network
  {
    code: 'CA',
    name: 'Canada',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Ottawa',
    regionalSubdivisions: [
      { name: 'Ontario', type: 'province', code: 'ON' },
      { name: 'Quebec', type: 'province', code: 'QC' },
      { name: 'British Columbia', type: 'province', code: 'BC' },
    ],
  },

  // Australia - high commission network
  {
    code: 'AU',
    name: 'Australia',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Canberra',
    regionalSubdivisions: [
      { name: 'New South Wales', type: 'state', code: 'NSW' },
      { name: 'Victoria', type: 'state', code: 'VIC' },
      { name: 'Queensland', type: 'state', code: 'QLD' },
    ],
  },

  // United Kingdom - high commission network
  {
    code: 'GB',
    name: 'United Kingdom',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'London',
    regionalSubdivisions: [
      { name: 'England', type: 'country', code: 'ENG' },
      { name: 'Scotland', type: 'country', code: 'SCO' },
      { name: 'Wales', type: 'country', code: 'WAL' },
      { name: 'Northern Ireland', type: 'country', code: 'NI' },
    ],
  },

  // France - embassy network
  {
    code: 'FR',
    name: 'France',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Paris',
  },

  // Germany - embassy network
  {
    code: 'DE',
    name: 'Germany',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Berlin',
  },

  // Bangladesh - high commission
  {
    code: 'BD',
    name: 'Bangladesh',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Dhaka',
  },

  // Ukraine - embassy
  {
    code: 'UA',
    name: 'Ukraine',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Kyiv',
  },

  // Afghanistan - embassy (note: limited operations)
  {
    code: 'AF',
    name: 'Afghanistan',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Kabul',
    // Note: Embassy operations may be limited; verification status may be 'disputed' or 'expired'
  },

  // South Africa - high commission
  {
    code: 'ZA',
    name: 'South Africa',
    hasDiplomaticMissions: true,
    isSupported: true,
    defaultCity: 'Pretoria',
  },
])

/**
 * Test fixture: Unsupported/uncertain countries.
 * These countries do NOT have Indian diplomatic mission coverage in the
 * current data set, representing the "unsupported country" user journey.
 */
export const UNSUPPORTED_COUNTRIES_FIXTURE: ReadonlyArray<Country> = Object.freeze([

  // Kosovo - no Indian embassy
  {
    code: 'XK',
    name: 'Kosovo',
    hasDiplomaticMissions: false,
    isSupported: false,
    // No default city since there's no mission
  },

  // Syria - diplomatic relations changed
  {
    code: 'SY',
    name: 'Syria',
    hasDiplomaticMissions: false,
    isSupported: false,
    lastVerified: '2023-01-01', // Data may be stale
  },

  // Unknown/unmapped country code
  {
    code: 'XX',
    name: 'Unknown/Unmapped',
    hasDiplomaticMissions: false,
    isSupported: false,
  },

  // Country with limited data
  {
    code: 'EI',
    name: 'Entity Island (Hypothetical)',
    hasDiplomaticMissions: false,
    isSupported: false,
    description: 'Test fixture for unknown country codes',
  },
])

/**
 * Test fixture: Authorities (embassies and consulates).
 * Representative authorities for supported countries.
 */
export const AUTHORITIES_FIXTURE: ReadonlyArray<{
  id: string
  name: string
  type: 'government' | 'embassy' | 'consulate' | 'mission'
  countryCode: string
  url?: string
  phone?: string
  email?: string
  lastVerified: string
  verificationStatus: import('./models').VerificationStatus
  sourceUrl: string
  jurisdictions?: Array<{
    id: string
    name: string
    level: string
    isConsularDistrict: boolean
  }>
}> = Object.freeze([

  // Indian Embassy in New Delhi
  {
    id: 'authority-indian-embassy-newdelhi',
    name: 'Indian Embassy, New Delhi',
    type: 'embassy',
    countryCode: 'IN',
    url: 'https://www.mea.gov.in',
    phone: '+91-11-23012301',
    email: 'info@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://www.mea.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-delhi', name: 'Delhi', level: 'national', isConsularDistrict: false },
      { id: 'jurisdiction-india-mumbai', name: 'Mumbai', level: 'consular-district', isConsularDistrict: true },
      { id: 'jurisdiction-india-chennai', name: 'Chennai', level: 'consular-district', isConsularDistrict: true },
      { id: 'jurisdiction-india-kolkata', name: 'Kolkata', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate General, Mumbai
  {
    id: 'authority-indian-consulate-mumbai',
    name: 'Indian Consulate General, Mumbai',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.mumbai.gov.in',
    phone: '+91-22-23861961',
    email: 'info.mumbai@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.mumbai.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-mumbai', name: 'Mumbai', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate General, Chennai
  {
    id: 'authority-indian-consulate-chennai',
    name: 'Indian Consulate General, Chennai',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.chennai.gov.in',
    phone: '+91-44-28270123',
    email: 'info.chennai@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.chennai.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-chennai', name: 'Chennai', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate General, Kolkata
  {
    id: 'authority-indian-consulate-kolkata',
    name: 'Indian Consulate General, Kolkata',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.kolkata.gov.in',
    phone: '+91-33-22250200',
    email: 'info.kolkata@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.kolkata.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-kolkata', name: 'Kolkata', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate General, Bengaluru
  {
    id: 'authority-indian-consulate-bengaluru',
    name: 'Indian Consulate General, Bengaluru',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.bengaluru.gov.in',
    phone: '+91-80-22250123',
    email: 'info.bengaluru@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.bengaluru.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-bengaluru', name: 'Bengaluru', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate General, Hyderabad
  {
    id: 'authority-indian-consulate-hyderabad',
    name: 'Indian Consulate General, Hyderabad',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.hyderabad.gov.in',
    phone: '+91-40-23302144',
    email: 'info.hyderabad@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.hyderabad.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-hyderabad', name: 'Hyderabad', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // Indian Consulate, Chandigarh
  {
    id: 'authority-indian-consulate-chandigarh',
    name: 'Indian Consulate, Chandigarh',
    type: 'consulate',
    countryCode: 'IN',
    url: 'https://indianconsulate.chandigarh.gov.in',
    phone: '+91-172-2740461',
    email: 'info.chandigarh@mea.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://indianconsulate.chandigarh.gov.in',
    jurisdictions: [
      { id: 'jurisdiction-india-chandigarh', name: 'Chandigarh', level: 'consular-district', isConsularDistrict: true },
    ],
  },

  // United States Embassy
  {
    id: 'authority-us-embassy-washington',
    name: 'US Embassy, Washington D.C.',
    type: 'embassy',
    countryCode: 'US',
    url: 'https://usembassy.gov',
    phone: '+1-202-555-0123',
    email: 'info@state.gov',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://usembassy.gov',
  },

  // United States Consulate General, New York
  {
    id: 'authority-us-consulate-newyork',
    name: 'US Consulate General, New York',
    type: 'consulate',
    countryCode: 'US',
    url: 'https://ny.ustraveldocs.com',
    phone: '+1-212-555-0123',
    email: 'nyinfo@traveldocs.com',
    lastVerified: '2026-11-15T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://ny.ustraveldocs.com',
  },

  // Canada High Commission
  {
    id: 'authority-ca-highcommission-ottawa',
    name: 'Canada High Commission, Ottawa',
    type: 'embassy',
    countryCode: 'CA',
    url: 'https://canada.ca',
    phone: '+1-613-996-9333',
    email: 'info@canada.ca',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://canada.ca',
  },

  // Afghanistan Embassy (limited operations)
  {
    id: 'authority-af-embassy-kabul',
    name: 'Afghanistan Embassy, Kabul',
    type: 'embassy',
    countryCode: 'AF',
    url: 'https://embassy.gov.af', // hypothetical
    phone: '+93-70-1234567',
    email: 'info@embassy.gov.af',
    lastVerified: '2021-08-15T00:00:00.000Z', // Old verification - may be stale
    verificationStatus: 'disputed', // Data may be unreliable due to situation
    sourceUrl: 'https://embassy.gov.af',
  },
])

/**
 * Test fixture: Services (embassy/consulate services).
 * Representative services for various countries and scenarios.
 */
export const SERVICES_FIXTURE: ReadonlyArray<{
  id: string
  name: string
  type: string
  category: string
  authorityId: string
  isOfficial: boolean
  availableIn: Array<string>
  description: string
  sourceUrl: string
  lastVerified: string
  verificationStatus: import('./models').VerificationStatus
  uncertaintyLabel?: import('./models').UncertaintyLabel
  expiryDate?: string
  eligibilityContext?: {
    eligibleFor: Array<string>
    geographicEligibility: Array<string>
    requiredDocuments?: Array<{
      id: string
      name: string
      type: string
      requiredOriginal: boolean
    }>
  }
}> = Object.freeze([

  // India Embassy services in New Delhi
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
    expiryDate: '2027-12-01T00:00:00.000Z',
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
    id: 'service-india-visa-foreign',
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

  // India Consulate services by location
  {
    id: 'service-india-mumbai-emergency',
    name: 'Emergency Assistance',
    type: 'consulate',
    category: 'government',
    authorityId: 'authority-indian-consulate-mumbai',
    isOfficial: true,
    availableIn: ['jurisdiction-india-mumbai'],
    description: '24/7 emergency assistance for Indian citizens in the Mumbai consular district.',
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
    description: 'Emergency assistance for the Hyderabad consular district.',
    sourceUrl: 'https://indianconsulate.hyderabad.gov.in/emergency',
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

  // Expired service (for testing stale data handling)
  {
    id: 'service-india-emergency-expired',
    name: 'Emergency Assistance (Discontinued)',
    type: 'embassy',
    category: 'government',
    authorityId: 'authority-indian-embassy-newdelhi',
    isOfficial: true,
    availableIn: ['jurisdiction-india-delhi'],
    description: 'This emergency assistance service has been discontinued. Information is kept for historical reference only.',
    sourceUrl: 'https://www.mea.gov.in/emergency-procedures.htm',
    lastVerified: '2020-01-01T00:00:00.000Z', // Very stale - last verified over 2 years ago
    verificationStatus: 'expired',
    expiryDate: '2024-01-01T00:00:00.000Z',
    uncertaintyLabel: 'outdated',
  },
])
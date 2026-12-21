//
// Fixture data for multiple countries with evacuation/disaster information.
// Used for unit testing location matching, verification status, and expiry logic.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type { Country, City, Service, Authority, Source, VerificationStatus, VerificationEvidence, UncertaintyLabel, ServiceType, ServiceCategory, EmergencyInfoPriority, WorkflowState, LocationMatchingResult, ConflictDisputeRecord } from '../models'

// ============================================================
// Country fixtures
// ============================================================

export const COUNTRIES: Country[] = [
  {
    code: 'IN',
    name: 'India',
    isSupported: true,
    localNames: [
      { language: 'hi', name: 'Bharat' },
      { language: 'en', name: 'India' },
    ],
    defaultCity: 'New Delhi',
  },
  {
    code: 'US',
    name: 'United States',
    isSupported: true,
    isUnsupported: false,
    defaultCity: 'Washington, D.C.',
  },
  {
    code: 'CA',
    name: 'Canada',
    isSupported: true,
    defaultCity: 'Ottawa',
  },
  {
    code: 'AU',
    name: 'Australia',
    isSupported: true,
    defaultCity: 'Canberra',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    isSupported: true,
    defaultCity: 'London',
  },
  {
    code: 'UA',
    name: 'Ukraine',
    isSupported: true,
    // Conflict-relevant country
    defaultCity: 'Kyiv',
  },
  {
    code: 'SY',
    name: 'Syria',
    isSupported: true,
    // Conflict-relevant country
    defaultCity: 'Damascus',
  },
  {
    code: 'AF',
    name: 'Afghanistan',
    isSupported: true,
    defaultCity: 'Kabul',
  },
  {
    code: 'XK', // Kosovo
    name: 'Kosovo',
    isSupported: false,
    // Unsupported country handling
    defaultCity: undefined,
  },
  {
    code: 'XX',
    name: 'Unknown/Unmapped',
    isSupported: false,
    // Unknown location handling
    defaultCity: undefined,
  },
]

// ============================================================
// India city fixtures
// ============================================================

export const INDIAN_CITIES: City[] = [
  { id: 'delhi', name: 'New Delhi', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 3, relevantDisasters: ['fire', 'chemical'] },
  { id: 'mumbai', name: 'Mumbai', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 4, relevantDisasters: ['fire', 'flood', 'chemical'] },
  { id: 'chennai', name: 'Chennai', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 2, relevantDisasters: ['flood', 'cyclone'] },
  { id: 'bangalore', name: 'Bengaluru', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 2, relevantDisasters: ['fire'] },
  { id: 'kolkata', name: 'Kolkata', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 3, relevantDisasters: ['fire', 'flood'] },
  { id: 'hyderabad', name: 'Hyderabad', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 2, relevantDisasters: ['fire'] },
  { id: 'pune', name: 'Pune', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 1, relevantDisasters: ['fire'] },
  { id: 'ahmedabad', name: 'Ahmedabad', countryCode: 'IN', hasEvacuationInfo: true, riskPriority: 2, relevantDisasters: ['earthquake', 'fire'] },
]

// ============================================================
// Authority fixtures (government/official)
// ============================================================

export const AUTHORITIES: Authority[] = [
  // India
  {
    id: 'authority-indian-embassy-usa',
    name: 'Indian Embassy, Washington D.C.',
    type: 'embassy',
    countryCode: 'US',
    url: 'https://www.indianembassy.us.gov',
    department: 'Ministry of External Affairs, Government of India',
    phone: '+1-202-939-7000',
    email: 'info@indianembassy.us.gov',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://www.indianembassy.us.gov',
  },
  {
    id: 'authority-indian-consulate-sanfran',
    name: 'Indian Consulate, San Francisco',
    type: 'consulate',
    countryCode: 'US',
    url: 'https://consulate.gov.in/san-francisco',
    department: 'Ministry of External Affairs, Government of India',
    phone: '+1-415-981-1234',
    email: 'sanfrancisco@consulate.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://consulate.gov.in/san-francisco',
  },
  {
    id: 'authority-mha-india',
    name: 'Ministry of Home Affairs, Government of India',
    type: 'government',
    countryCode: 'IN',
    url: 'https://mha.gov.in',
    department: 'Disaster Management Division',
    phone: '+91-11-23092107',
    email: 'disaster-mgmt@mha.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://mha.gov.in',
  },
  {
    id: 'authority-delhi-disaster-mgmt',
    name: 'Delhi Disaster Management Authority',
    type: 'local',
    countryCode: 'IN',
    url: 'https://ddma.delhi.gov.in',
    department: 'Government of NCT of Delhi',
    phone: '+91-11-23413438',
    email: 'control.room@ddma.delhi.gov.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://ddma.delhi.gov.in',
  },
  // United States
  {
    id: 'authority-us-state-dept',
    name: 'U.S. Department of State',
    type: 'government',
    countryCode: 'US',
    url: 'https://state.gov',
    department: 'Bureau of Consular Affairs',
    phone: '+1-202-485-7600',
    email: 'consular@state.gov',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://state.gov',
  },
  {
    id: 'authority-us-embassy-india',
    name: 'U.S. Embassy, New Delhi',
    type: 'embassy',
    countryCode: 'IN',
    url: 'https://in.usembassy.gov',
    department: 'U.S. Department of State',
    phone: '+91-11-2419-8000',
    email: 'info@in.usembassy.gov',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://in.usembassy.gov',
  },
  // Canada
  {
    id: 'authority-ca-high-commission-india',
    name: 'Canadian High Commission, India',
    type: 'embassy',
    countryCode: 'IN',
    url: 'https://www.canadianembassy.in',
    department: 'Global Affairs Canada',
    phone: '+91-11-4604-4700',
    email: 'info@canadianembassy.in',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    sourceUrl: 'https://www.canadianembassy.in',
  },
]

// ============================================================
// Service fixtures (mix of official and community)
// ============================================================

export const SERVICES: Service[] = [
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
  // Community/NGO services (clearly marked as non-official)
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
  // Expired service (for testing expiry/revalidation workflows)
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

// ============================================================
// Source fixtures (official primary sources)
// ============================================================

export const SOURCES: Source[] = [
  {
    id: 'source-mha-website',
    title: 'Ministry of Home Affairs, Government of India',
    issuingAuthority: 'Government of India',
    url: 'https://mha.gov.in',
    publishedAt: '2026-01-15T00:00:00.000Z',
    lastVerified: '2026-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    isOfficial: true,
    verificationEvidence: {
      verifiedBy: 'human',
      at: '2026-12-01T00:00:00.000Z',
      notes: 'Verified emergency helpline numbers and disaster management resources.',
      dataVersion: 'v1.0',
      conditions: 'Subject to change; verify before relying.',
    },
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
    verificationEvidence: {
      verifiedBy: 'human',
      at: '2026-12-01T00:00:00.000Z',
      notes: 'Verified emergency contact details for Indian citizens abroad.',
      dataVersion: 'v1.0',
      conditions: 'Consular services subject to local regulations.',
    },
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
    verificationEvidence: {
      verifiedBy: 'human',
      at: '2026-12-01T00:00:00.000Z',
      notes: 'Verified evacuation routes and shelter capacity data.',
      dataVersion: 'v1.0',
      conditions: 'Seasonal changes may affect route availability.',
    },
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
    verificationEvidence: {
      verifiedBy: 'human',
      at: '2026-12-01T00:00:00.000Z',
      notes: 'Verified travel advisories and evacuation routes for US citizens.',
      dataVersion: 'v1.0',
      conditions: 'Advisories change based on security situation.',
    },
  },
]

// ============================================================
// Dispute/fixture records
// ============================================================

export const DISPUTE_RECORDS: ConflictDisputeRecord[] = [
  {
    id: 'dispute-1',
    targetId: 'service-expired-old',
    reason: 'Service has been discontinued; information is outdated.',
    details: 'User reported that this helpline number is no longer active.',
    status: 'resolved',
    createdAt: '2026-11-25T00:00:00.000Z',
    reviewer: 'system',
    resolutionNotes: 'Marked as expired; user directed to current helpline 112.',
  },
]
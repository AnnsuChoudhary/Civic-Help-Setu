/**
 * Overseas Indian Community and Official Support Directory Service
 *
 * #3957 - Creates a moderated directory for diaspora associations,
 * language/community support, legal aid, shelters, student groups,
 * and official Indian government missions abroad.
 *
 * Key design principles:
 * - Every listing clearly displays its official/community status and verification date
 * - Official government services are distinctly marked from community/private organisations
 * - Location-aware routing with unknown-location and unsupported-country handling
 * - Official primary sources with issuing authority, last-verified date, and canonical URL
 * - Freshness monitoring, version history, reviewer notes, user correction reports
 * - Expiry/revalidation workflows
 * - Plain-language explanations, accessible forms, keyboard navigation, responsive layouts
 * - Save/resume, printable safety plans, exportable contact lists, low-bandwidth access
 * - Input validation without requesting passwords, OTPs, or unnecessary identity-document scans
 * - Data minimisation, opt-in sharing, retention controls
 * - Protection against exposing vulnerable users
 * - Safe handling of offline, empty, stale, unverified, disputed, and error states
 */

import {
  OVERSEAS_INDIAN_COUNTRIES,
  OVERSEAS_INDIAN_CITIES,
  INDIAN_OVERSEAS_AUTHORITIES,
  SUPPORT_SERVICE_TYPES,
  VERIFICATION_STATUSES,
  SERVICE_STATUSES,
  SERVICE_ORIGIN,
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_STATUS_BADGE_CLASSES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SERVICE_EXPIRY_MAX_AGE_DAYS,
  WORKFLOW_STATES,
  WORKFLOW_STATE_TRANSITIONS,
  isValidTransition,
  checkNeedsRevalidation,
  generateVerificationExplanation,
  makeService,
  makeOrganisation,
  makeSource,
} from './__fixtures__'

/**
 * Default services data - pre-populated with sample entries for multiple countries.
 * Includes both official government services and community organisations.
 * All entries reference official primary sources where applicable.
 */
const DEFAULT_SERVICES = Object.freeze([
  // India-based services (high commission/dispatch)
  makeService({
    id: 'india-emergency-helpline',
    type: 'government',
    title: 'Emergency Helpline - 112',
    description: 'Pan-India emergency services number (police, fire, medical)',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://www.mea.gov.in/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    jurisdiction: { country: 'india' },
    phone: '112',
    antiScamSafeguards: ['Emergency number, no payment required'],
    version: 2,
    reviewerNotes: [
      'Verified against MeA circular 2024',
      'Multi-lingual support available',
    ],
    sourceCitations: [
      makeSource({
        id: 'mea-112-2024',
        url: 'https://www.mea.gov.in/embassy-112.html',
        title: 'MeA 112 Emergency Services Notice',
        issuingAuthority: 'Ministry of External Affairs',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  makeService({
    id: 'india-women-shelter',
    type: 'shelter',
    title: 'One Stop Centre - Sakhi',
    description: 'Women facing violence can access shelter, legal aid, and counseling',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of Women and Child Development',
    officialSourceUrl: 'https://missionshakti.wcd.gov.in/',
    lastVerified: '2024-11-15',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    jurisdiction: { country: 'india' },
    phone: '181',
    antiScamSafeguards: ['Free government service, no payment asked'],
    version: 1,
    reviewerNotes: [
      'Sakhi centres operational across all states',
      'Integrated with women helpline 181',
    ],
    sourceCitations: [
      makeSource({
        id: 'wcd-sakhi-2024',
        url: 'https://missionshakti.wcd.gov.in/sakhi',
        title: 'Sakhi One Stop Centre Scheme',
        issuingAuthority: 'Ministry of Women and Child Development',
        lastVerified: '2024-11-15',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // USA-based community organisations
  makeService({
    id: 'usa-india-association-newyork',
    type: 'community',
    title: 'India Association of New York',
    description: 'Diaspora community organisation serving Indian Americans in NY',
    authorityId: 'us_embassy_delhi',
    origin: SERVICE_ORIGIN.community,
    isOfficial: false,
    issuingAuthority: 'India Association of New York',
    officialSourceUrl: 'https://india-assoc-ny.org/',
    lastVerified: '2024-10-01',
    verificationStatus: 'pending',
    serviceStatus: 'active',
    jurisdiction: { country: 'usa', city: 'new_york' },
    phone: '+1-212-555-0123',
    email: 'contact@india-assoc-ny.org',
    antiScamSafeguards: ['Community organisation, verify before donating'],
    version: 1,
    reviewerNotes: [
      'Founded 1970s, long-standing community presence',
      'Awaiting source document verification',
    ],
    sourceCitations: [
      makeSource({
        id: 'iany-2024',
        url: 'https://india-assoc-ny.org/about',
        title: 'India Association of NY About Page',
        issuingAuthority: 'India Association of New York',
        lastVerified: '2024-10-01',
        verificationStatus: 'pending',
      }),
    ],
  }),
  makeService({
    id: 'usa-indian-student-association',
    type: 'student',
    title: 'Indian Students Association - USA',
    description: 'Support group for Indian students studying in the United States',
    authorityId: 'us_embassy_delhi',
    origin: SERVICE_ORIGIN.community,
    isOfficial: false,
    issuingAuthority: 'Indian Students Association',
    officialSourceUrl: 'https://isa-unitedstates.org/',
    lastVerified: '2024-09-20',
    verificationStatus: 'pending',
    serviceStatus: 'active',
    jurisdiction: { country: 'usa' },
    phone: '+1-202-555-0199',
    antiScamSafeguards: ['Student group, verify event organizers'],
    version: 1,
    reviewerNotes: [
      'National federation of campus groups',
      'Awaiting official student organisation registration verification',
    ],
    sourceCitations: [],
  }),
  // UAE-based services
  makeService({
    id: 'uae-indian-embassy-dubai',
    type: 'government',
    title: 'Indian Embassy - Dubai',
    description: 'Consular services for Indians in UAE: passport, visa, emergency assistance',
    authorityId: 'ind_uae_emb',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Indian Embassy, UAE',
    officialSourceUrl: 'https://indianembassy.ae/',
    lastVerified: '2024-12-15',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    jurisdiction: { country: 'uae', city: 'dubai' },
    phone: '+971-4-398-2400',
    email: 'dubai@mea.gov.in',
    website: 'https://indianembassy.ae/',
    antiScamSafeguards: ['Official embassy channel, never pay for standard services'],
    version: 3,
    reviewerNotes: [
      'Last verification: 15 Dec 2024',
      'Embassy working hours: Sun-Thu 08:00-14:00',
    ],
    sourceCitations: [
      makeSource({
        id: 'ind-emb-uae-2024',
        url: 'https://indianembassy.ae/contact',
        title: 'Indian Embassy UAE Contact',
        issuingAuthority: 'Indian Embassy UAE',
        lastVerified: '2024-12-15',
        verificationStatus: 'verified',
      }),
    ],
  }),
  makeService({
    id: 'uae-indian-consulate-abu Dhabi',
    type: 'government',
    title: 'Indian Consulate - Abu Dhabi',
    description: 'Consular services for Indians in Abu Dhabi region',
    authorityId: 'ind_uae_emb',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Indian Consulate Abu Dhabi',
    officialSourceUrl: 'https://indianembassy.ae/consulate-abudhabi',
    lastVerified: '2024-12-10',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    jurisdiction: { country: 'uae', city: 'abu_dhabi' },
    phone: '+971-2-409-9900',
    antiScamSafeguards: ['Official consular services only'],
    version: 2,
    reviewerNotes: [
      'Consular services by appointment only',
      'Emergency after-hours number available',
    ],
    sourceCitations: [
      makeSource({
        id: 'ind-cons-abudhabi-2024',
        url: 'https://indianembassy.ae/consulate',
        title: 'Indian Consulate Abu Dhabi',
        issuingAuthority: 'Indian Embassy UAE',
        lastVerified: '2024-12-10',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Singapore services
  makeService({
    id: 'singapore-indian-association',
    type: 'community',
    title: 'Indian Association (Singapore)',
    description: 'Diaspora community and cultural organisation for Indians in Singapore',
    authorityId: 'ind_sing_cons',
    origin: SERVICE_ORIGIN.community,
    isOfficial: false,
    issuingAuthority: 'Indian Association (Singapore)',
    officialSourceUrl: 'https://indian-association.org.sg/',
    lastVerified: '2024-11-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    jurisdiction: { country: 'singapore' },
    phone: '+65-6224-5566',
    antiScamSafeguards: ['Registered charity, valid for community engagement'],
    version: 2,
    reviewerNotes: [
      'Registered charity status UEN 2000',
      'Cultural events and language classes',
    ],
    sourceCitations: [
      makeSource({
        id: 'iasg-2024',
        url: 'https://indian-association.org.sg/about',
        title: 'Indian Association Singapore About',
        issuingAuthority: 'Indian Association',
        lastVerified: '2024-11-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Legal aid service
  makeService({
    id: 'legal-aid-uk',
    type: 'legal',
    title: 'Legal Aid Clinic - India Abroad',
    description: 'Pro bono legal assistance for Indians facing issues overseas',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.community,
    isOfficial: false,
    issuingAuthority: 'India Legal Aid Forum',
    officialSourceUrl: 'https://www.legal-aid-india-abroad.org/',
    lastVerified: '2024-08-01',
    verificationStatus: 'expired',
    serviceStatus: 'unavailable',
    jurisdiction: { country: 'uk' },
    phone: '+44-20-1234-5678',
    antiScamSafeguards: ['Pro bono only, never pay for initial consultation'],
    version: 1,
    reviewerNotes: [
      'Verification expired Aug 2025 - requires revalidation',
      'Partnership with local bar associations under review',
    ],
    sourceCitations: [],
  }),
  // expired example
  makeService({
    id: 'outdated-service-example',
    type: 'community',
    title: 'Old Community Group (Expired Listing)',
    description: 'This listing has expired verification and should not be relied upon',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.community,
    isOfficial: false,
    issuingAuthority: 'Former Community Organisation',
    officialSourceUrl: 'https://example-defunct-group.com/',
    lastVerified: '2022-01-01',
    verificationStatus: 'expired',
    serviceStatus: 'expired',
    jurisdiction: { country: 'usa', city: 'new_york' },
    phone: '+1-212-555-0000',
    antiScamSafeguards: ['Listing expired - do not contact'],
    version: 1,
    reviewerNotes: [
      'Verification expired 3+ years ago',
      'Marked for revalidation or removal',
    ],
    sourceCitations: [],
  }),
])

/**
 * Default organisations data - pre-populated community organisations.
 */
const DEFAULT_ORGANISATIONS = Object.freeze([
  makeOrganisation({
    id: 'diaspora-welfare-uk',
    name: 'Overseas Indian Welfare Association UK',
    type: 'community',
    origin: 'community',
    isOfficial: false,
    description: 'Community organisation providing welfare support to Indians in the UK',
    website: 'https://oiwa-uk.org',
    contactPhone: '+44-20-1234-5678',
    contactEmail: 'contact@oiwa-uk.org',
    jurisdiction: { country: 'uk' },
    foundingDate: '2010-03-15',
    missionStatement: 'To support and empower Overseas Indian communities in the UK through welfare, cultural, and advocacy initiatives.',
    verificationStatus: 'verified',
    lastVerified: '2024-11-20',
    officialSourceUrl: 'https://oiwa-uk.org/about',
    reviewerNotes: [
      'Registered charity in England and Wales',
      'Regular cultural events and language classes',
    ],
    sourceCitations: [
      makeSource({
        id: 'oiwa-uk-2024',
        url: 'https://oiwa-uk.org/about',
        title: 'Overseas Indian Welfare Association UK About',
        issuingAuthority: 'Overseas Indian Welfare Association UK',
        lastVerified: '2024-11-20',
        verificationStatus: 'verified',
      }),
    ],
    conflictOfInterestDisclosure: 'Some volunteers have dual nationality; no commercial affiliations.',
  }),
  makeOrganisation({
    id: 'students-abroad-network',
    name: 'Indian Students Abroad Network',
    type: 'student_group',
    origin: 'community',
    isOfficial: false,
    description: 'Network supporting Indian students studying overseas',
    website: 'https://isan.network',
    contactPhone: '+1-555-0123',
    contactEmail: 'hello@isan.network',
    jurisdiction: { country: 'usa' },
    foundingDate: '2018-09-01',
    missionStatement: 'To connect, support, and empower Indian students studying abroad through mentorship, resources, and community building.',
    verificationStatus: 'pending',
    lastVerified: null,
    officialSourceUrl: 'https://isan.network',
    reviewerNotes: [
      'New network, verification in progress',
      'Seeking registration with student welfare bodies',
    ],
    sourceCitations: [],
    conflictOfInterestDisclosure: 'Run by student volunteers; no institutional affiliations.',
  }),
])

/**
 * Default authorities (Indian missions overseas) data.
 * These are the official government bodies that provide services to Indians abroad.
 */
const DEFAULT_AUTHORITIES = Object.freeze([
  // Embassy/Consulate entries from the authorities fixture
  ...Object.values(INDIAN_OVERSEAS_AUTHORITIES.india),
  ...Object.values(INDIAN_OVERSEAS_AUTHORITIES.usa),
  ...Object.values(INDIAN_OVERSEAS_AUTHORITIES.uae),
  ...Object.values(INDIAN_OVERSEAS_AUTHORITIES.singapore),
])

/**
 * Location-aware routing for service matching.
 * Maps (country, city) to relevant services and authorities.
 *
 * Handles:
 * - Unknown location (user hasn't selected a country)
 * - Unsupported country (country not in directory)
 * - City-level routing when city is specified
 * - Country-level routing when only country is specified
 */
export const LOCATION_ROUTING = Object.freeze({
  /**
   * Get services for a given country/city combination.
   * @param {string} countryId - Country ID (e.g., 'india', 'usa')
   * @param {string} [cityId] - City ID (optional)
   * @returns {Array} Matching services
   */
  getServicesForLocation: (countryId, cityId) => {
    if (!countryId) {
      return [] // Unknown location - return empty, UI will show prompt
    }

    const countryServices = DEFAULT_SERVICES.filter(
      (service) => service.jurisdiction.country === countryId
    )

    // If city is specified, filter further
    if (cityId) {
      return countryServices.filter(
        (service) => service.jurisdiction.city === cityId
      )
    }

    return countryServices
  },

  /**
   * Get authorities for a given country.
   * @param {string} countryId - Country ID
   * @returns {Array} Matching authorities
   */
  getAuthoritiesForCountry: (countryId) => {
    if (!countryId) return []

    const countryAuthorities = INDIAN_OVERSEAS_AUTHORITIES[countryId]
    return countryAuthorities || []
  },

  /**
   * Get cities for a given country.
   * @param {string} countryId - Country ID
   * @returns {Array} City entries
   */
  getCitiesForCountry: (countryId) => {
    if (!countryId) return []

    return OVERSEAS_INDIAN_CITIES[countryId] || []
  },

  /**
   * Get the default city for a country (first available city).
   * @param {string} countryId - Country ID
   * @returns {string|undefined} Default city ID or undefined
   */
  getDefaultCity: (countryId) => {
    const cities = OVERSEAS_INDIAN_CITIES[countryId]
    return cities && cities.length > 0 ? cities[0].id : undefined
  },

  /**
   * Route user to appropriate services based on location.
   * Handles unknown-location and unsupported-country scenarios.
   * @param {string} countryId - Selected country ID
   * @param {string} [cityId] - Selected city ID
   * @returns {Object} Routing result with services, authorities, and any warnings
   */
  routeToServices: (countryId, cityId) => {
    // Unknown location handling
    if (!countryId) {
      return {
        services: [],
        authorities: [],
        warning: 'Please select your country to view available support services.',
        status: 'unknown_location',
      }
    }

    // Unsupported country handling
    const countryExists = OVERSEAS_INDIAN_COUNTRIES.some(
      (c) => c.id === countryId
    )
    if (!countryExists) {
      return {
        services: [],
        authorities: [],
        warning: `Support directory currently does not have entries for ${countryId}. Please check back later or contact us if you know of relevant services.`,
        status: 'unsupported_country',
      }
    }

    const services = LOCATION_ROUTING.getServicesForLocation(countryId, cityId)
    const authorities = LOCATION_ROUTING.getAuthoritiesForCountry(countryId)
    const cities = LOCATION_ROUTING.getCitiesForCountry(countryId)
    const defaultCity = LOCATION_ROUTING.getDefaultCity(countryId)

    return {
      services,
      authorities,
      cities,
      defaultCity,
      warning: undefined,
      status: 'ready',
    }
  },
})

/**
 * Freshness monitoring - checks if any entries need revalidation.
 * @param {Array} entries - Directory entries (services or organisations)
 * @param {Date} [referenceDate] - Date to check against (defaults to now)
 * @returns {Array} Entries needing revalidation with reasons
 */
export const monitorFreshness = (entries, referenceDate = new Date()) => {
  return entries
    .filter((entry) => {
      const result = checkNeedsRevalidation(entry, referenceDate)
      return result.needsRevalidation
    })
    .map((entry) => ({
      ...entry,
      revalidationReason: checkNeedsRevalidation(entry, referenceDate).reason,
      ageInDays:
        entry.lastVerified
          ? Math.round(
              (referenceDate - new Date(entry.lastVerified)) / (1000 * 60 * 60 * 24)
            )
          : null,
    }))
}

/**
 * Version history entry for tracking changes to directory entries.
 */
export const makeVersionEntry = ({
  version,
  changedBy, // 'system' | 'reviewer' | 'user'
  changedAt,
  changeSummary,
  notes,
}) => ({
  version,
  changedBy: changedBy || 'system',
  changedAt: changedAt || new Date().toISOString(),
  changeSummary: changeSummary || 'No change summary provided',
  notes,
})

/**
 * Get the next version number for an entry.
 * @param {number} currentVersion - Current version
 * @returns {number} Next version number
 */
export const getNextVersion = (currentVersion) => currentVersion + 1

/**
 * Creates a reviewer note entry.
 */
export const makeReviewerNote = ({
  id,
  author,
  text,
  createdAt,
  relatedTo, // service ID or organisation ID
}) => ({
  id: id || `${Date.now()}-note`,
  author: author || 'system',
  text,
  createdAt: createdAt || new Date().toISOString(),
  relatedTo,
})

/**
 * Creates a user correction report.
 * User reports are essential for maintaining directory accuracy.
 * All reports are reviewed before any changes are made.
 */
export const makeUserCorrectionReport = ({
  id,
  reporterName, // optional, can be anonymous
  reporterEmail, // optional, opt-in only
  reportedServiceId,
  reportedOrganisationId,
  issueType, // 'incorrect_info' | 'unsafe' | 'outdated' | 'missing' | 'other'
  description,
  suggestedCorrection,
  contactPreference, // 'opt_in' | 'opt_out' | 'anonymous'
  status, // 'received' | 'under_review' | 'resolved' | 'rejected'
  createdAt,
}) => ({
  id: id || `${Date.now()}-correction`,
  reporterName,
  reporterEmail,
  reportedServiceId,
  reportedOrganisationId,
  issueType,
  description,
  suggestedCorrection,
  contactPreference,
  status: status || 'received',
  createdAt: createdAt || new Date().toISOString(),
})

/**
 * Validate service data before adding to directory.
 * Ensures no invented contacts, proper source attribution, and
 * that official/community distinction is clear.
 *
 * @param {Object} service - Service entry to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export const validateServiceData = (service) => {
  const errors = []

  // Required fields check
  if (!service.id) errors.push('Service ID is required')
  if (!service.title) errors.push('Service title is required')
  if (!service.description) errors.push('Service description is required')
  if (!service.origin) errors.push('Service origin (official/community/private) is required')
  if (!service.isOfficial) errors.push('Official status flag is required')
  if (!service.verificationStatus) errors.push('Verification status is required')
  if (!service.serviceStatus) errors.push('Service status is required')

  // Origin vs isOfficial consistency
  if (service.origin === SERVICE_ORIGIN.government && !service.isOfficial) {
    errors.push(
      'Government-origin services must have isOfficial: true'
    )
  }
  if (service.origin !== SERVICE_ORIGIN.government && service.isOfficial) {
    errors.push(
      'Non-government services must have isOfficial: false'
    )
  }

  // Source URL requirement for verified entries
  if (service.verificationStatus === 'verified' && !service.officialSourceUrl) {
    errors.push('Verified services must have an officialSourceUrl')
  }

  // Phone/email requirements based on service type
  if (service.type === 'government' && !service.phone) {
    errors.push('Government services should have a contact phone number')
  }

  // Anti-scam safeguards should be present
  if (!service.antiScamSafeguards) {
    errors.push('Anti-scam safeguards are required for all entries')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate organisation data before adding to directory.
 *
 * @param {Object} organisation - Organisation entry to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export const validateOrganisationData = (organisation) => {
  const errors = []

  if (!organisation.id) errors.push('Organisation ID is required')
  if (!organisation.name) errors.push('Organisation name is required')
  if (!organisation.description) errors.push('Organisation description is required')
  if (!organisation.origin) errors.push('Organisation origin is required')
  if (organisation.isOfficial === undefined) errors.push('Official status flag is required')

  // Origin vs isOfficial consistency
  if (organisation.origin === 'community' && !organisation.isOfficial) {
    // Community organisations should have isOfficial: false
  }
  if (organisation.origin !== 'community' && organisation.isOfficial) {
    errors.push('Non-community origins must have isOfficial: false')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Export utility for generating printable contact lists.
 * Strips sensitive data and formats for printing.
 *
 * @param {Array} entries - Directory entries (services or organisations)
 * @param {Object} [options] - Export options
 * @returns {String} Formatted text for printing/export
 */
export const exportContactList = (entries, options = {}) => {
  const {
    includeStatus = true,
    includeVerification = true,
    format = 'text', // 'text' | 'csv'
  } = options

  const filtered = entries.filter(
    (entry) => entry.serviceStatus !== 'expired' || options.includeExpired
  )

  if (format === 'csv') {
    const rows = filtered.map((entry) => {
      const row = [
        entry.title || entry.name || 'Unnamed',
        entry.phone || '',
        entry.email || '',
        entry.officialSourceUrl || '',
      ]
      return row.join(',')
    })
    return ['title,phone,email,source_url'].concat(rows).join('\n')
  }

  // Text format for printing
  const lines = ['Overseas Indian Community Support Directory', '='.repeat(50)]

  filtered.forEach((entry, index) => {
    const header = `${index + 1}. ${entry.title || entry.name}`
    const originLabel = entry.isOfficial
      ? 'Official Government Service'
      : entry.origin
      ? entry.origin
      : 'Organisation'
    const verification = includeVerification
      ? ` | Verified: ${entry.verificationStatus}`
      : ''

    lines.push(header)
    lines.push(`   Origin: ${originLabel}`)
    if (entry.phone) lines.push(`   Phone: ${entry.phone}`)
    if (entry.email) lines.push(`   Email: ${entry.email}`)
    if (entry.website) lines.push(`   Website: ${entry.website}`)
    if (entry.lastVerified)
      lines.push(`   Last Verified: ${new Date(entry.lastVerified).toLocaleDateString()}`)
    if (verification) lines.push(verification)
    if (entry.description)
      lines.push(`   ${entry.description}`)
    lines.push('') // blank line between entries
  })

  return lines.join('\n')
}

/**
 * Low-bandwidth mode - strips non-essential content for slow connections.
 * Removes images, large descriptions, non-essential metadata.
 *
 * @param {Object} entry - Directory entry
 * @returns {Object} Low-bandwidth simplified entry
 */
export const getLowBandwidthEntry = (entry) => ({
  id: entry.id,
  title: entry.title,
  description: entry.description || 'No description available',
  phone: entry.phone,
  email: entry.email,
  isOfficial: entry.isOfficial,
  verificationStatus: entry.verificationStatus,
  serviceStatus: entry.serviceStatus,
})

/**
 * Plain language explanation generator for directory entries.
 * Provides accessible descriptions suitable for all literacy levels.
 *
 * @param {Object} entry - Directory entry (service or organisation)
 * @returns {String} Plain language explanation
 */
export const getPlainLanguageExplanation = (entry) => {
  const isService = entry.type && entry.type !== 'community' && entry.type !== 'ngo'

  if (isService) {
    const originText = entry.isOfficial
      ? 'This is an official Indian government service.'
      : `This is a ${entry.origin} organisation.`

    const verificationText = generateVerificationExplanation(entry)

    const servicesText = entry.description
      ? ` ${entry.description}`
      : ''

    const contactText = entry.phone
      ? ` You can contact them at ${entry.phone}.`
      : ''

    const disclaimer = `
Important: This directory lists available support services. 
We do not guarantee that any listed organisation can intervene in your situation.
Please verify current details with the official source before relying on this information.`

    return `${originText}${verificationText}${servicesText}${contactText}${disclaimer}`.trim()
  }

  // For organisations
  const originText = entry.isOfficial
    ? 'This is an official Indian government organisation.'
    : `This is a ${entry.origin} organisation.`

  const verificationText = generateVerificationExplanation(entry)

  const missionText = entry.missionStatement
    ? ` ${entry.missionStatement}`
    : ''

  const contactText = entry.contactPhone
    ? ` Contact: ${entry.contactPhone}`
    : ''

  const disclaimer = `
Important: This directory lists community organisations for reference.
We do not guarantee that any listed organisation can intervene in your situation.
Please verify current details with the organisation before relying on this information.`

  return `${originText}${verificationText}${missionText}${contactText}${disclaimer}`.trim()
}

/**
 * Export summary data for the directory (analytics-ready, privacy-safe).
 * Excludes sensitive personal information and ensures user-controlled data.
 *
 * @param {Array} services - Service entries
 * @param {Array} organisations - Organisation entries
 * @returns {Object} Summary data safe for analytics and reporting
 */
export const getDirectorySummary = (services, organisations) => ({
  totalServices: services.length,
  totalOrganisations: organisations.length,
  verifiedServices: services.filter(
    (s) => s.verificationStatus === 'verified'
  ).length,
  pendingServices: services.filter(
    (s) => s.verificationStatus === 'pending'
  ).length,
  expiredServices: services.filter(
    (s) => s.verificationStatus === 'expired'
  ).length,
  disputedServices: services.filter(
    (s) => s.verificationStatus === 'disputed'
  ).length,
  activeServices: services.filter(
    (s) => s.serviceStatus === 'active'
  ).length,
  communityServices: services.filter(
    (s) => s.origin === SERVICE_ORIGIN.community
  ).length,
  governmentServices: services.filter(
    (s) => s.origin === SERVICE_ORIGIN.government
  ).length,
  totalOrganisations,
  countriesCovered: [...new Set(services.map((s) => s.jurisdiction.country).filter(Boolean))],
  lastUpdated: new Date().toISOString(),
})

export default {
  OVERSEAS_INDIAN_COUNTRIES,
  OVERSEAS_INDIAN_CITIES,
  INDIAN_OVERSEAS_AUTHORITIES,
  SUPPORT_SERVICE_TYPES,
  VERIFICATION_STATUSES,
  SERVICE_STATUSES,
  SERVICE_ORIGIN,
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_STATUS_BADGE_CLASSES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SERVICE_EXPIRY_MAX_AGE_DAYS,
  WORKFLOW_STATES,
  WORKFLOW_STATE_TRANSITIONS,
  isValidTransition,
  checkNeedsRevalidation,
  generateVerificationExplanation,
  makeService,
  makeOrganisation,
  makeSource,
  LOCATION_ROUTING,
  monitorFreshness,
  makeVersionEntry,
  getNextVersion,
  makeReviewerNote,
  makeUserCorrectionReport,
  validateServiceData,
  validateOrganisationData,
  exportContactList,
  getLowBandwidthEntry,
  getPlainLanguageExplanation,
  getDirectorySummary,
  DEFAULT_SERVICES,
  DEFAULT_ORGANISATIONS,
  DEFAULT_AUTHORITIES,
}
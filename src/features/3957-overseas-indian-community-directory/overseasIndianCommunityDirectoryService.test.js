/**
 * Test suite for the Overseas Indian Community Directory Service
 * #3957
 *
 * Tests cover:
 * - Service and organisation data models
 * - Verification status logic
 * - Location routing (unknown location, unsupported country)
 * - Freshness monitoring and expiry
 * - Validation logic
 * - Export functionality
 * - Plain language explanations
 */
import { describe, test, expect } from 'vitest'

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
  isValidTransition,
  checkNeedsRevalidation,
  generateVerificationExplanation,
  makeService,
  makeOrganisation,
  makeSource,
  LOCATION_ROUTING,
  monitorFreshness,
  validateServiceData,
  validateOrganisationData,
  exportContactList,
  getLowBandwidthEntry,
  getPlainLanguageExplanation,
  WORKFLOW_STATE_TRANSITIONS as WS_TRANSITIONS,
  DEFAULT_SERVICES,
  DEFAULT_ORGANISATIONS,
  DEFAULT_AUTHORITIES,
} from './__fixtures__'

describe('Overseas Indian Community Directory Service - Models and Constants', () => {
  describe('COUNTRIES', () => {
    test('contains expected overseas Indian countries', () => {
      const countryIds = OVERSEAS_INDIAN_COUNTRIES.map((c) => c.id)
      expect(countryIds).toContain('india')
      expect(countryIds).toContain('usa')
      expect(countryIds).toContain('uk')
      expect(countryIds).toContain('uae')
      expect(countryIds).toContain('canada')
    })

    test('all countries have required fields', () => {
      OVERSEAS_INDIAN_COUNTRIES.forEach((country) => {
        expect(country).toHaveProperty('id')
        expect(country).toHaveProperty('label')
        expect(country).toHaveProperty('dialCode')
      })
    })
  })

  describe('CITIES', () => {
    test('has cities for key countries', () => {
      expect(OVERSEAS_INDIAN_CITIES.india).toBeDefined()
      expect(OVERSEAS_INDIAN_CITIES.usa).toBeDefined()
      expect(OVERSEAS_INDIAN_CITIES.uae).toBeDefined()
      expect(OVERSEAS_INDIAN_CITIES.singapore).toBeDefined()
    })

    test('usa cities array has expected entries', () => {
      const usaCities = OVERSEAS_INDIAN_CITIES.usa
      expect(usaCities).toBeDefined()
      const cityIds = usaCities.map((c) => c.id)
      expect(cityIds).toContain('new_york')
      expect(cityIds).toContain('ca')
    })
  })

  describe('AUTHORITIES', () => {
    test('has Indian missions for key countries', () => {
      expect(Object.keys(INDIAN_OVERSEAS_AUTHORITIES)).toContain('india')
      expect(Object.keys(INDIAN_OVERSEAS_AUTHORITIES)).toContain('usa')
      expect(Object.keys(INDIAN_OVERSEAS_AUTHORITIES)).toContain('uae')
    })

    test('authorities have required fields', () => {
      INDIAN_OVERSEAS_AUTHORITIES.india.forEach((auth) => {
        expect(auth).toHaveProperty('id')
        expect(auth).toHaveProperty('name')
        expect(auth).toHaveProperty('type')
        expect(auth).toHaveProperty('isOfficial')
        expect(auth).toHaveProperty('sourceUrl')
        expect(auth).toHaveProperty('lastVerified')
        expect(auth).toHaveProperty('verificationStatus')
      })
    })

    test('government authorities have isOfficial: true', () => {
      INDIAN_OVERSEAS_AUTHORITIES.india
        .filter((a) => a.type === 'government')
        .forEach((auth) => {
          expect(auth.isOfficial).toBe(true)
        })
    })
  })

  describe('SERVICE TYPES AND ORIGINS', () => {
    test('supports all service types', () => {
      expect(SUPPORT_SERVICE_TYPES).toContain('government')
      expect(SUPPORT_SERVICE_TYPES).toContain('community')
      expect(SUPPORT_SERVICE_TYPES).toContain('private')
      expect(SUPPORT_SERVICE_TYPES).toContain('shelter')
      expect(SUPPORT_SERVICE_TYPES).toContain('legal')
      expect(SUPPORT_SERVICE_TYPES).toContain('student')
      expect(SUPPORT_SERVICE_TYPES).toContain('language')
    })

    test('origin labels are defined', () => {
      expect(SERVICE_ORIGIN.government).toBe('Official Indian Government Service')
      expect(SERVICE_ORIGIN.community).toBe('Diaspora Community Organisation')
      expect(SERVICE_ORIGIN.private).toBe('Private Entity')
    })
  })

  describe('VERIFICATION STATUSES', () => {
    test('has all verification statuses', () => {
      expect(VERIFICATION_STATUSES).toContain('verified')
      expect(VERIFICATION_STATUSES).toContain('pending')
      expect(VERIFICATION_STATUSES).toContain('expired')
      expect(VERIFICATION_STATUSES).toContain('disputed')
    })

    test('verification status labels', () => {
      expect(VERIFICATION_STATUS_LABELS.verified).toBe('Verified')
      expect(VERIFICATION_STATUS_LABELS.pending).toBe('Awaiting verification')
      expect(VERIFICATION_STATUS_LABELS.expired).toBe('Expired')
      expect(VERIFICATION_STATUS_LABELS.disputed).toBe('Disputed')
    })

    test('verification status badge classes', () => {
      expect(VERIFICATION_STATUS_BADGE_CLASSES.verified).toBe('verified')
      expect(VERIFICATION_STATUS_BADGE_CLASSES.pending).toBe('pending')
      expect(VERIFICATION_STATUS_BADGE_CLASSES.expired).toBe('danger')
      expect(VERIFICATION_STATUS_BADGE_CLASSES.disputed).toBe('warning')
    })
  })

  describe('SERVICE STATUSES', () => {
    test('has all service statuses', () => {
      expect(SERVICE_STATUSES).toContain('active')
      expect(SERVICE_STATUSES).toContain('expired')
      expect(SERVICE_STATUSES).toContain('paused')
      expect(SERVICE_STATUSES).toContain('unavailable')
      expect(SERVICE_STATUSES).toContain('awaiting_verification')
    })
  })
})

describe('Overseas Indian Community Directory Service - Service Models', () => {
  describe('makeService', () => {
    test('creates a service with default values', () => {
      const service = makeService({
        id: 'test-service',
        type: 'government',
        title: 'Test Service',
        description: 'A test service',
        authorityId: 'test-auth',
        origin: SERVICE_ORIGIN.government,
        isOfficial: true,
        issuingAuthority: 'Test Authority',
        officialSourceUrl: 'https://example.com',
        lastVerified: '2024-01-01',
        verificationStatus: 'verified',
        serviceStatus: 'active',
        jurisdiction: { country: 'india' },
      })

      expect(service.id).toBe('test-service')
      expect(service.type).toBe('government')
      expect(service.title).toBe('Test Service')
      expect(service.origin).toBe(SERVICE_ORIGIN.government)
      expect(service.isOfficial).toBe(true)
      expect(service.verificationStatus).toBe('verified')
      expect(service.serviceStatus).toBe('active')
      expect(service.jurisdiction.country).toBe('india')
      expect(service.lastVerified).toBe('2024-01-01')
    })

    test('creates a service with minimal fields', () => {
      const service = makeService({
        id: 'minimal-service',
        type: 'community',
        title: 'Minimal Service',
        description: 'Minimal',
        authorityId: 'auth-1',
        origin: SERVICE_ORIGIN.community,
        isOfficial: false,
      })

      expect(service.id).toBe('minimal-service')
      expect(service.verificationStatus).toBe('pending') // default
      expect(service.serviceStatus).toBe('awaiting_verification') // default
      expect(service.lastVerified).toBe(null) // default
      expect(service.version).toBe(1) // default
    })

    test('creates a service with all optional fields', () => {
      const service = makeService({
        id: 'full-service',
        type: 'legal',
        title: 'Full Service',
        description: 'Full description',
        authorityId: 'auth-1',
        origin: SERVICE_ORIGIN.legal,
        isOfficial: false,
        issuingAuthority: 'Legal Aid Org',
        officialSourceUrl: 'https://legal-aid.example.com',
        lastVerified: '2024-06-15',
        verificationStatus: 'verified',
        serviceStatus: 'active',
        jurisdiction: { country: 'usa', city: 'new_york' },
        phone: '+1-212-555-0123',
        email: 'contact@legal-aid.example.com',
        website: 'https://legal-aid.example.com',
        languageSupport: ['english', 'hindi'],
        conflictOfInterestDisclosure: 'No conflicts',
        antiScamSafeguards: ['Verify before donating'],
        expiryDate: '2025-06-15',
        version: 3,
        reviewerNotes: ['Verified 2024', 'Updated 2025'],
        sourceCitations: [
          {
            id: 'cit-1',
            url: 'https://legal-aid.example.com',
            title: 'Legal Aid Source',
            issuingAuthority: 'Legal Aid Org',
            lastVerified: '2024-06-15',
            verificationStatus: 'verified',
          },
        ],
      })

      expect(service.id).toBe('full-service')
      expect(service.issuingAuthority).toBe('Legal Aid Org')
      expect(service.officialSourceUrl).toBe('https://legal-aid.example.com')
      expect(service.lastVerified).toBe('2024-06-15')
      expect(service.verificationStatus).toBe('verified')
      expect(service.serviceStatus).toBe('active')
      expect(service.jurisdiction.city).toBe('new_york')
      expect(service.phone).toBe('+1-212-555-0123')
      expect(service.email).toBe('contact@legal-aid.example.com')
      expect(service.website).toBe('https://legal-aid.example.com')
      expect(service.languageSupport).toEqual(['english', 'hindi'])
      expect(service.conflictOfInterestDisclosure).toBe('No conflicts')
      expect(service.antiScamSafeguards).toContain('Verify before donating')
      expect(service.expiryDate).toBe('2025-06-15')
      expect(service.version).toBe(3)
      expect(service.reviewerNotes).toHaveLength(2)
      expect(service.sourceCitations).toHaveLength(1)
    })
  })

  describe('makeOrganisation', () => {
    test('creates an organisation with required fields', () => {
      const org = makeOrganisation({
        id: 'test-org',
        name: 'Test Organisation',
        type: 'community',
        origin: 'community',
        isOfficial: false,
        description: 'A test community organisation',
        website: 'https://test-org.example',
        contactPhone: '+1-212-555-0123',
        contactEmail: 'contact@test-org.example',
        jurisdiction: { country: 'uk' },
        foundingDate: '2018-03-15',
        missionStatement: 'To support the community',
        verificationStatus: 'verified',
        lastVerified: '2024-11-01',
        officialSourceUrl: 'https://test-org.example/about',
        reviewerNotes: ['Registered CIC'],
        sourceCitations: [],
        conflictOfInterestDisclosure: 'No commercial interests.',
      })

      expect(org.id).toBe('test-org')
      expect(org.name).toBe('Test Organisation')
      expect(org.type).toBe('community')
      expect(org.origin).toBe('community')
      expect(org.isOfficial).toBe(false)
      expect(org.verificationStatus).toBe('verified')
      expect(org.foundingDate).toBe('2018-03-15')
      expect(org.missionStatement).toBe('To support the community')
    })

    test('creates an organisation with default/optional values', () => {
      const org = makeOrganisation({
        id: 'minimal-org',
        name: 'Minimal Org',
        type: 'cultural',
        origin: 'community',
        isOfficial: false,
        description: 'Minimal description',
      })

      expect(org.id).toBe('minimal-org')
      expect(org.type).toBe('cultural')
      expect(org.verificationStatus).toBe('pending') // default
      expect(org.lastVerified).toBe(null) // default
      expect(org.conflictOfInterestDisclosure).toBeUndefined()
    })
  })

  describe('makeSource', () => {
    test('creates a source citation', () => {
      const source = makeSource({
        id: 'src-1',
        url: 'https://example.gov.in',
        title: 'Official Gazette',
        issuingAuthority: 'Ministry of Government',
        lastVerified: '2024-01-15',
        verificationStatus: 'verified',
        notes: 'Primary source for scheme rules',
      })

      expect(source.id).toBe('src-1')
      expect(source.url).toBe('https://example.gov.in')
      expect(source.title).toBe('Official Gazette')
      expect(source.issuingAuthority).toBe('Ministry of Government')
      expect(source.lastVerified).toBe('2024-01-15')
      expect(source.verificationStatus).toBe('verified')
      expect(source.notes).toBe('Primary source for scheme rules')
    })

    test('creates a source with minimal fields', () => {
      const source = makeSource({
        id: 'src-minimal',
        url: 'https://example.org',
        title: 'Source',
      })

      expect(source.id).toBe('src-minimal')
      expect(source.url).toBe('https://example.org')
      expect(source.title).toBe('Source')
      expect(source.issuingAuthority).toBeUndefined()
      expect(source.lastVerified).toBeUndefined()
      expect(source.verificationStatus).toBe('pending') // default
      expect(source.notes).toBeUndefined()
    })
  })
})

describe('Overseas Indian Community Directory Service - Location Routing', () => {
  describe('LOCATION_ROUTING', () => {
    describe('getServicesForLocation', () => {
      test('returns empty for unknown location', () => {
        const result = LOCATION_ROUTING.getServicesForLocation()
        expect(result).toEqual([])
      })

      test('returns services for a country', () => {
        const result = LOCATION_ROUTING.getServicesForLocation('india')
        expect(result.length).toBeGreaterThan(0)
        expect(result[0].title).toBeDefined
      })

      test('filters services by city when city is specified', () => {
        const result = LOCATION_ROUTING.getServicesForLocation('india', 'delhi')
        // Should only return services for Delhi
        expect(result.length).toBeLessThanOrEqual(
          LOCATION_ROUTING.getServicesForLocation('india').length
        )
      })
    })

    describe('getAuthoritiesForCountry', () => {
      test('returns authorities for India', () => {
        const result = LOCATION_ROUTING.getAuthoritiesForCountry('india')
        expect(result.length).toBeGreaterThan(0)
        expect(result[0].name).toBeDefined
      })

      test('returns empty for unknown country', () => {
        const result = LOCATION_ROUTING.getAuthoritiesForCountry('unknown')
        expect(result).toEqual([])
      })
    })

    describe('getCitiesForCountry', () => {
      test('returns cities for India', () => {
        const result = LOCATION_ROUTING.getCitiesForCountry('india')
        expect(result.length).toBeGreaterThan(0)
        expect(result[0].label).toBeDefined
      })

      test('returns empty for unknown country', () => {
        const result = LOCATION_ROUTING.getCitiesForCountry('unknown')
        expect(result).toEqual([])
      })
    })

    describe('getDefaultCity', () => {
      test('returns default city for india', () => {
        const result = LOCATION_ROUTING.getDefaultCity('india')
        expect(result).toBe('delhi') // first city in the list
      })

      test('returns undefined for unknown country', () => {
        const result = LOCATION_ROUTING.getDefaultCity('unknown')
        expect(result).toBeUndefined()
      })
    })

    describe('routeToServices', () => {
      test('handles unknown location', () => {
        const result = LOCATION_ROUTING.routeToServices()
        expect(result.status).toBe('unknown_location')
        expect(result.services).toEqual([])
        expect(result.warning).toBeDefined
      })

      test('handles unsupported country', () => {
        const result = LOCATION_ROUTING.routeToServices('mars')
        expect(result.status).toBe('unsupported_country')
        expect(result.services).toEqual([])
        expect(result.warning).toBeDefined
      })

      test('handles supported country with no city', () => {
        const result = LOCATION_ROUTING.routeToServices('india')
        expect(result.status).toBe('ready')
        expect(result.services.length).toBeGreaterThan(0)
        expect(result.authorities.length).toBeGreaterThan(0)
        expect(result.cities.length).toBeGreaterThan(0)
        expect(result.defaultCity).toBeDefined
      })

      test('handles supported country with city', () => {
        const result = LOCATION_ROUTING.routeToServices('india', 'mumbai')
        expect(result.status).toBe('ready')
        expect(result.services.length).toBeLessThanOrEqual(
          LOCATION_ROUTING.routeToServices('india').services.length
        )
      })
    })
  })
})

describe('Overseas Indian Community Directory Service - Freshness and Expiry', () => {
  describe('monitorFreshness', () => {
    test('identifies entries needing revalidation', () => {
      const entries = [
        {
          id: 'entry1',
          lastVerified: '2023-01-01', // over 180 days ago
          verificationStatus: 'verified',
        },
        {
          id: 'entry2',
          lastVerified: '2024-12-01', // recent
          verificationStatus: 'verified',
        },
      ]

      const staleEntries = monitorFreshness(entries)
      expect(staleEntries.length).toBeGreaterThan(0)
      expect(staleEntries[0].revalidationReason).toBeDefined
    })

    test('recent entries do not need revalidation', () => {
      const entries = [
        {
          id: 'entry1',
          lastVerified: '2024-12-01', // recent
          verificationStatus: 'verified',
        },
      ]

      const staleEntries = monitorFreshness(entries)
      expect(staleEntries.length).toBe(0)
    })

    test('entries without lastVerified need revalidation', () => {
      const entries = [
        {
          id: 'entry1',
          lastVerified: null,
          verificationStatus: 'verified',
        },
      ]

      const staleEntries = monitorFreshness(entries)
      expect(staleEntries.length).toBe(1)
      expect(staleEntries[0].revalidationReason).toBe('no_verification_history')
    })
  })

  describe('checkNeedsRevalidation', () => {
    test('returns needsRevalidation for expired verification', () => {
      const result = checkNeedsRevalidation({
        verificationStatus: 'expired',
        lastVerified: '2023-01-01',
      })
      expect(result.needsRevalidation).toBe(true)
      expect(result.reason).toBe('status_expired')
    })

    test('returns no needsRevalidation for current verification', () => {
      const result = checkNeedsRevalidation({
        verificationStatus: 'verified',
        lastVerified: '2024-12-01',
      })
      expect(result.needsRevalidation).toBe(false)
      expect(result.reason).toBe('current')
    })

    test('returns needsRevalidation for no verification history', () => {
      const result = checkNeedsRevalidation({
        lastVerified: null,
      })
      expect(result.needsRevalidation).toBe(true)
      expect(result.reason).toBe('no_verification_history')
    })
  })

  describe('generateVerificationExplanation', () => {
    test('generates explanation for verified active service', () => {
      const explanation = generateVerificationExplanation({
        verificationStatus: 'verified',
        serviceStatus: 'active',
        lastVerified: '2024-12-01',
      })
      expect(typeof explanation).toBe('string')
      expect(explanation.length).toBeGreaterThan(0)
    })

    test('generates explanation for pending service', () => {
      const explanation = generateVerificationExplanation({
        verificationStatus: 'pending',
        serviceStatus: 'active',
      })
      expect(typeof explanation).toBe('string')
    })

    test('generates explanation for expired service', () => {
      const explanation = generateVerificationExplanation({
        verificationStatus: 'expired',
        serviceStatus: 'expired',
      })
      expect(typeof explanation).toBe('string')
    })

    test('generates explanation for disputed service', () => {
      const explanation = generateVerificationExplanation({
        verificationStatus: 'disputed',
        serviceStatus: 'active',
      })
      expect(typeof explanation).toBe('string')
    })
  })
})

describe('Overseas Indian Community Directory Service - Validation', () => {
  describe('validateServiceData', () => {
    test('valid service data returns isValid: true', () => {
      const result = validateServiceData({
        id: 'test-service',
        title: 'Test Service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.government,
        isOfficial: true,
        verificationStatus: 'verified',
        serviceStatus: 'active',
        officialSourceUrl: 'https://example.com',
        phone: '+1-212-555-0123',
        antiScamSafeguards: ['Verify before donating'],
      })
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    test('service missing required ID', () => {
      const result = validateServiceData({
        title: 'Test Service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.government,
        isOfficial: true,
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Service ID is required')
    })

    test('service missing title', () => {
      const result = validateServiceData({
        id: 'test-service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.government,
        isOfficial: true,
        verificationStatus: 'verified',
        serviceStatus: 'active',
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Service title is required')
    })

    test('government origin without isOfficial fails', () => {
      const result = validateServiceData({
        id: 'test-service',
        title: 'Test Service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.government,
        isOfficial: false, // Should be true for government
        verificationStatus: 'verified',
        serviceStatus: 'active',
        officialSourceUrl: 'https://example.com',
        phone: '+1-212-555-0123',
        antiScamSafeguards: ['Verify'],
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain(
        'Government-origin services must have isOfficial: true'
      )
    })

    test('non-government without isOfficial fails', () => {
      const result = validateServiceData({
        id: 'test-service',
        title: 'Test Service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.community,
        isOfficial: true, // Should be false for non-government
        verificationStatus: 'verified',
        serviceStatus: 'active',
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain(
        'Non-government services must have isOfficial: false'
      )
    })

    test('verified service without source URL fails', () => {
      const result = validateServiceData({
        id: 'test-service',
        title: 'Test Service',
        description: 'A test service',
        origin: SERVICE_ORIGIN.government,
        isOfficial: true,
        verificationStatus: 'verified',
        serviceStatus: 'active',
        // missing officialSourceUrl
        phone: '+1-212-555-0123',
        antiScamSafeguards: ['Verify'],
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Verified services must have an officialSourceUrl')
    })
  })

  describe('validateOrganisationData', () => {
    test('valid organisation data returns isValid: true', () => {
      const result = validateOrganisationData({
        id: 'test-org',
        name: 'Test Organisation',
        description: 'A test organisation',
        origin: 'community',
        isOfficial: false,
      })
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    test('organisation missing ID fails', () => {
      const result = validateOrganisationData({
        name: 'Test Organisation',
        description: 'A test organisation',
        origin: 'community',
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Organisation ID is required')
    })

    test('organisation missing name fails', () => {
      const result = validateOrganisationData({
        id: 'test-org',
        description: 'A test organisation',
        origin: 'community',
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Organisation name is required')
    })

    test('community origin with isOfficial: true fails', () => {
      const result = validateOrganisationData({
        id: 'test-org',
        name: 'Test Organisation',
        description: 'A test organisation',
        origin: 'community',
        isOfficial: true, // Should be false for community
      })
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain(
        'Non-community origins must have isOfficial: false'
      )
    })
  })
})

describe('Overseas Indian Community Directory Service - Export and Utility', () => {
  describe('exportContactList', () => {
    test('exports in text format', () => {
      const services = [
        {
          id: 's1',
          title: 'Test Service',
          description: 'A test',
          isOfficial: true,
          phone: '+1-212-555-0123',
          email: 'test@example.com',
          officialSourceUrl: 'https://example.com',
          lastVerified: '2024-01-01',
          verificationStatus: 'verified',
          serviceStatus: 'active',
          origin: SERVICE_ORIGIN.government,
        },
      ]
      const orgs = [
        {
          id: 'o1',
          name: 'Test Org',
          description: 'An org',
          isOfficial: false,
          website: 'https://test.org',
          contactPhone: '+1-212-555-0123',
          contactEmail: 'contact@test.org',
          jurisdiction: { country: 'usa' },
          foundingDate: '2020-01-01',
          verificationStatus: 'verified',
          officialSourceUrl: 'https://test.org/about',
          reviewerNotes: [],
          sourceCitations: [],
          conflictOfInterestDisclosure: 'No conflicts.',
        },
      ]

      const text = exportContactList(services.concat(orgs), { format: 'text' })
      expect(typeof text).toBe('string')
      expect(text).toContain('Test Service')
      expect(text).toContain('Test Org')
    })

    test('exports in CSV format', () => {
      const services = [
        {
          id: 's1',
          title: 'Test Service',
          description: 'A test',
          isOfficial: true,
          phone: '+1-212-555-0123',
          email: 'test@example.com',
          officialSourceUrl: 'https://example.com',
        },
      ]

      const csv = exportContactList(services, { format: 'csv' })
      expect(typeof csv).toBe('string')
      expect(csv).toContain(',')
      // CSV should have header and data
      const lines = csv.split('\n')
      expect(lines[0]).toContain('source_url') // header includes source_url
    })
  })

  describe('getLowBandwidthEntry', () => {
    test('strips non-essential content', () => {
      const service = {
        id: 's1',
        title: 'Test Service',
        description: 'A very long description that should be truncated for low bandwidth',
        isOfficial: true,
        phone: '+1-212-555-0123',
        email: 'test@example.com',
        verificationStatus: 'verified',
        serviceStatus: 'active',
      }

      const lowBandwidth = getLowBandwidthEntry(service)
      expect(lowBandwidth.id).toBe('s1')
      expect(lowBandwidth.title).toBe('Test Service')
      expect(lowBandwidth.description).toBe('A very long description that should be truncated for low bandwidth')
      expect(lowBandwidth.phone).toBe('+1-212-555-0123')
      expect(lowBandwidth.email).toBe('test@example.com')
      expect(lowBandwidth.isOfficial).toBe(true)
      expect(lowBandwidth.verificationStatus).toBe('verified')
      expect(lowBandwidth.serviceStatus).toBe('active')
      // Non-essential fields should be stripped
      expect(lowBandwidth.website).toBeUndefined()
      expect(lowBandwidth.lastVerified).toBeUndefined()
    })
  })

  describe('getPlainLanguageExplanation', () => {
    test('generates plain language for government service', () => {
      const explanation = getPlainLanguageExplanation({
        type: 'government',
        title: 'Emergency Helpline - 112',
        description: 'Pan-India emergency services number (police, fire, medical)',
        isOfficial: true,
        issuingAuthority: 'Ministry of External Affairs',
        officialSourceUrl: 'https://www.mea.gov.in/',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
        serviceStatus: 'active',
        phone: '112',
        antiScamSafeguards: ['Emergency number, no payment required'],
      })
      expect(typeof explanation).toBe('string')
      expect(explanation.length).toBeGreaterThan(0)
    })

    test('generates plain language for community organisation', () => {
      const explanation = getPlainLanguageExplanation({
        type: 'community',
        title: 'India Association of New York',
        description: 'Diaspora community organisation serving Indian Americans in NY',
        isOfficial: false,
        origin: 'community',
        issuingAuthority: 'India Association of New York',
        officialSourceUrl: 'https://india-assoc-ny.org/',
        lastVerified: '2024-10-01',
        verificationStatus: 'pending',
        serviceStatus: 'active',
        phone: '+1-212-555-0123',
        antiScamSafeguards: ['Community organisation, verify before donating'],
      })
      expect(typeof explanation).toBe('string')
      expect(explanation.length).toBeGreaterThan(0)
    })
  })
})

describe('Overseas Indian Community Directory Service - Workflow', () => {
  describe('WORKFLOW_STATES', () => {
    test('has all workflow states', () => {
      expect(Object.values(WORKFLOW_STATES)).toContain('draft')
      expect(Object.values(WORKFLOW_STATES)).toContain('under_review')
      expect(Object.values(WORKFLOW_STATES)).toContain('verified')
      expect(Object.values(WORKFLOW_STATES)).toContain('expired')
      expect(Object.values(WORKFLOW_STATES)).toContain('disputed')
      expect(Object.values(WORKFLOW_STATES)).toContain('revalidating')
    })
  })

  describe('isValidTransition', () => {
    test('validates draft to under_review transition', () => {
      expect(isValidTransition(WORKFLOW_STATES.draft, WORKFLOW_STATES.under_review)).toBe(true)
    })

    test('validates under_review to verified transition', () => {
      expect(isValidTransition(WORKFLOW_STATES.under_review, WORKFLOW_STATES.verified)).toBe(true)
    })

    test('validates verified to expired transition', () => {
      expect(isValidTransition(WORKFLOW_STATES.verified, WORKFLOW_STATES.expired)).toBe(true)
    })

    test('validates expired to revalidating transition', () => {
      expect(isValidTransition(WORKFLOW_STATES.expired, WORKFLOW_STATES.revalidating)).toBe(true)
    })

    test('validates disputed to under_review transition', () => {
      expect(isValidTransition(WORKFLOW_STATES.disputed, WORKFLOW_STATES.under_review)).toBe(true)
    })

    test('invalidates impossible transitions', () => {
      expect(isValidTransition(WORKFLOW_STATES.verified, WORKFLOW_STATES.draft)).toBe(false)
      expect(isValidTransition(WORKFLOW_STATES.draft, WORKFLOW_STATES.verified)).toBe(false)
    })
  })

  describe('WORKFLOW_STATE_TRANSITIONS', () => {
    test('has transition definitions', () => {
      expect(typeof WS_TRANSITIONS.draft).toBe('object')
      expect(typeof WS_TRANSITIONS.under_review).toBe('object')
    })

    test('draft can transition to under_review and expired', () => {
      expect(WS_TRANSITIONS.draft.has(WORKFLOW_STATES.under_review)).toBe(true)
      expect(WS_TRANSITIONS.draft.has(WORKFLOW_STATES.expired)).toBe(true)
    })

    test('under_review can transition to verified, disputed, and expired', () => {
      expect(WS_TRANSITIONS.under_review.has(WORKFLOW_STATES.verified)).toBe(true)
      expect(WS_TRANSITIONS.under_review.has(WORKFLOW_STATES.disputed)).toBe(true)
      expect(WS_TRANSITIONS.under_review.has(WORKFLOW_STATES.expired)).toBe(true)
    })

    test('verified can transition to expired and revalidating', () => {
      expect(WS_TRANSITIONS.verified.has(WORKFLOW_STATES.expired)).toBe(true)
      expect(WS_TRANSITIONS.verified.has(WORKFLOW_STATES.revalidating)).toBe(true)
    })

    test('expired can transition to revalidating', () => {
      expect(WS_TRANSITIONS.expired.has(WORKFLOW_STATES.revalidating)).toBe(true)
    })

    test('disputed can transition to under_review', () => {
      expect(WS_TRANSITIONS.disputed.has(WORKFLOW_STATES.under_review)).toBe(true)
    })

    test('revalidating can transition to verified and expired', () => {
      expect(WS_TRANSITIONS.revalidating.has(WORKFLOW_STATES.verified)).toBe(true)
      expect(WS_TRANSITIONS.revalidating.has(WORKFLOW_STATES.expired)).toBe(true)
    })
  })
})

describe('Overseas Indian Community Directory Service - Directory Summary', () => {
  describe('getDirectorySummary', () => {
    test('generates summary with correct counts', () => {
      const services = [
        {
          id: 's1',
          verificationStatus: 'verified',
          serviceStatus: 'active',
          origin: SERVICE_ORIGIN.government,
        },
        {
          id: 's2',
          verificationStatus: 'pending',
          serviceStatus: 'active',
          origin: SERVICE_ORIGIN.community,
        },
        {
          id: 's3',
          verificationStatus: 'expired',
          serviceStatus: 'expired',
          origin: SERVICE_ORIGIN.government,
        },
      ]

      const organisations = [
        {
          id: 'o1',
          verificationStatus: 'verified',
        },
      ]

      const summary = getDirectorySummary(services, organisations)
      expect(summary.totalServices).toBe(3)
      expect(summary.totalOrganisations).toBe(1)
      expect(summary.verifiedServices).toBe(1)
      expect(summary.pendingServices).toBe(1)
      expect(summary.expiredServices).toBe(1)
      expect(summary.disputedServices).toBe(0)
      expect(summary.activeServices).toBe(2)
      expect(summary.communityServices).toBe(1)
      expect(summary.governmentServices).toBe(2)
      expect(summary.countriesCovered).toContain('india') // at least one service from india
      expect(summary.lastUpdated).toBeDefined
    })
  })
})
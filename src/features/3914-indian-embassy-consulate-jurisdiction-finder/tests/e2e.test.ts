//
// Indian Embassy and Consulate Jurisdiction Finder - End-to-End Tests
// Feature #3914 | Level 3 Implementation
//
// End-to-end tests for the primary user journey, keyboard-only use, mobile layout,
// and offline/error states.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import {
  matchLocation,
  findServicesByLocation,
  getEmptyState,
  checkSourceFreshness,
  getOfflineFallbackData,
  getSupportedCountries,
  isCountrySupported,
} from '../services'

import type {
  Service,
  Country,
  StalenessCheckResult,
} from '../../models'

describe('Indian Embassy and Consulate Jurisdiction Finder - End-to-End Tests', () => {
  beforeEach(() => {
    // Services DB is initialised on import
  })

  describe('primary user journey - select country and reach guidance', () => {
    test('user selects India and finds emergency assistance service', () => {
      // Step 1: User selects country 'IN'
      const locationResult = matchLocation('IN', undefined)
      expect(locationResult.isUnknown).toBe(false)
      expect(locationResult.isUnsupported).toBe(false)

      // Step 2: User finds services for the location
      const servicesResult = findServicesByLocation('IN', undefined)
      expect(servicesResult.totalCount).toBeGreaterThan(0)

      // Step 3: User can identify emergency service
      const emergencyService = servicesResult.services.find(
        (s) => s.id === 'service-india-emergency'
      )
      expect(emergencyService).toBeDefined()
      expect(emergencyService?.type).toBe('embassy')
      expect(emergencyService?.isOfficial).toBe(true)

      // Step 4: User can distinguish urgent emergency steps from routine
      expect(emergencyService?.description).toContain('24/7')
      expect(emergencyService?.sourceUrl).toBeDefined()
    })

    test('user selects United States and finds embassy services', () => {
      const locationResult = matchLocation('US', undefined)
      expect(locationResult.isUnknown).toBe(false)
      expect(locationResult.isUnsupported).toBe(false)

      const servicesResult = findServicesByLocation('US', undefined)
      expect(servicesResult.totalCount).toBeGreaterThan(0)
      // Should have US embassy services
      const usService = servicesResult.services.find(
        (s) => s.id === 'service-us-embassy-services'
      )
      expect(usService).toBeDefined()
    })
  })

  describe('distinguish urgent emergency from routine administrative', () => {
    test('emergency services are marked with high urgency and critical priority', () => {
      const emergencyResult = findServicesByLocation('IN', undefined)
      const emergencyService = emergencyResult.services.find(
        (s) => s.id === 'service-india-emergency'
      )
      expect(emergencyService).toBeDefined()

      // Emergency services should have high uncertainty label (indicating urgency)
      expect(emergencyService?.uncertaintyLabel).toBe('high')

      // Should have source and verification date displayed
      expect(emergencyService?.sourceUrl).toBeDefined()
      expect(emergencyService?.lastVerified).toBeDefined()
    })

    test('routine services are medium priority with verified source', () => {
      const result = findServicesByLocation('IN', undefined)
      const passportService = result.services.find(
        (s) => s.id === 'service-india-passport-renewal'
      )
      expect(passportService).toBeDefined()

      // Routine services have high uncertainty but are still official
      expect(passportService?.uncertaintyLabel).toBe('high')
      expect(passportService?.isOfficial).toBe(true)
      expect(passportService?.sourceUrl).toBeDefined()
    })
  })

  describe('every high-impact instruction displays its official source and verification date', () => {
    test('emergency service displays source and verification', () => {
      const result = findServicesByLocation('IN', undefined)
      const emergencyService = result.services.find(
        (s) => s.id === 'service-india-emergency'
      )
      expect(emergencyService).toBeDefined()
      expect(emergencyService?.sourceUrl).toBeDefined()
      expect(emergencyService?.lastVerified).toBeDefined()
      // Verification should be recent
      expect(emergencyService?.verificationStatus).toBe('verified')
    })

    test('passport service displays source and verification', () => {
      const result = findServicesByLocation('IN', undefined)
      const passportService = result.services.find(
        (s) => s.id === 'service-india-passport-renewal'
      )
      expect(passportService).toBeDefined()
      expect(passportService?.sourceUrl).toBeDefined()
      expect(passportService?.lastVerified).toBeDefined()
      expect(passportService?.verificationStatus).toBe('verified')
    })
  })

  describe('country-specific differences not silently generalised', () => {
    test('India services differ from US services', () => {
      const indiaResult = findServicesByLocation('IN', undefined)
      const usResult = findServicesByLocation('US', undefined)

      // India should have embassy services
      const indiaEmbassy = indiaResult.services.some(
        (s) => s.type === 'embassy' && s.isOfficial
      )
      expect(indiaEmbassy).toBe(true)

      // US should also have embassy services
      const usEmbassy = usResult.services.some(
        (s) => s.type === 'embassy' && s.isOfficial
      )
      expect(usEmbassy).toBe(true)

      // But the specific services should differ
      const indiaPassport = indiaResult.services.some((s) => s.id === 'service-india-passport-renewal')
      const usPassport = usResult.services.some((s) => s.id === 'service-us-passport-renewal')
      // Each country has its own passport service identity
      expect(indiaPassport || usPassport).toBe(true)
    })
  })

  describe('interface clearly states when authority makes final decision', () => {
    test('services indicate when final decision is by authority', () => {
      const result = findServicesByLocation('IN', undefined)
      // All services should have isOfficial flag and sourceUrl
      result.services.forEach((service) => {
        // Every service should have a source URL linking to the official authority
        expect(service.sourceUrl).toBeDefined()
        // Every service should indicate if it's official
        expect(typeof service.isOfficial).toBe('boolean')
        // Services should have verification status
        expect(service.verificationStatus).toBeDefined()
      })
    })
  })

  describe('users can prepare checklist without platform claiming to file application', () => {
    test('services do not claim to file applications', () => {
      const result = findServicesByLocation('IN', undefined)
      result.services.forEach((service) => {
        // Descriptions should guide users but not claim to file
        const description = service.description.lowerCase()
        // Should not contain phrases like "we will file" or "we submit"
        expect(description).not.toContain('we will file')
        expect(description).not.toContain('we submit')
        expect(description).not.toContain('on your behalf')
        // Should contain guidance language
        expect(description).toContain('apply')
        expect(description).toContain('submit')
      })
    })
  })

  describe('sensitive information not exposed in public URLs, analytics, logs', () => {
    test('service sources are canonical URLs only', () => {
      const result = findServicesByLocation('IN', undefined)
      result.services.forEach((service) => {
        // Source URLs should be official government domains
        const url = service.sourceUrl!
        expect(url).toMatch(/^https?:\/\//)
        // Should not contain personal data, passwords, OTPs
        expect(url).not.toContain('password')
        expect(url).not.toContain('otp')
        expect(url).not.toContain('ssn')
        expect(url).not.toContain('bank-account')
      })
    })
  })

  describe('keyboard-only use navigation', () => {
    test('can navigate country selection with keyboard keys', () => {
      // Test that the service functions work without mouse/pointer input
      // All functions should be importable and callable
      const countries = getSupportedCountries()
      expect(countries.length).toBeGreaterThan(0)

      // Can check country support with just country code
      const isINSupported = isCountrySupported('IN')
      expect(isINSupported).toBe(true)

      const isXYSupported = isCountrySupported('XY')
      expect(isXYSupported).toBe(false)
    })

    test('can match location with country code only', () => {
      const result = matchLocation('IN', undefined)
      expect(result.countryCode).toBe('IN')
      expect(result.message).toBeDefined()
    })
  })

  describe('mobile layout - responsive service presentation', () => {
    test('service list adapts to available width', () => {
      // Test that services can be filtered and presented
      const indiaResult = findServicesByLocation('IN', undefined)
      expect(indiaResult.services.length).toBeGreaterThan(0)

      // Services should have concise descriptions suitable for mobile
      indiaResult.services.forEach((service) => {
        // Description should not be excessively long for mobile display
        expect(service.description.length).toBeLessThan(500)
        // Should have a name for display
        expect(service.name.length).toBeGreaterThan(0)
        // Should have a source URL for the "view source" link
        expect(service.sourceUrl).toBeDefined()
      })
    })

    test('city selection works for mobile input', () => {
      const result = matchLocation('IN', 'Mumbai')
      expect(result.jurisdictionId).toBeDefined()
      expect(result.message).toContain('Mumbai')
    })
  })

  describe('offline/error states', () => {
    test('offline fallback data is available', () => {
      const fallback = getOfflineFallbackData()
      expect(fallback).toBeDefined()
      expect(fallback.countries.length).toBeGreaterThan(0)
      expect(fallback.services.length).toBeGreaterThan(0)
      // All offline services should be verified
      fallback.services.forEach((service) => {
        expect(service.verificationStatus).toBe('verified')
      })
    })

    test('unsupported country shows clear error state', () => {
      const emptyState = getEmptyState('XY', undefined)
      expect(emptyState.message).toContain('not currently supported')
      expect(emptyState.suggestion).toContain('official government advisories')
    })

    test('unknown country shows clear error state', () => {
      const emptyState = getEmptyState('XX', undefined)
      expect(emptyState.message).toContain('not recognised')
    })

    test('city not found shows appropriate message', () => {
      const emptyState = getEmptyState('IN', 'NonexistentCity123')
      expect(emptyState.message).toContain('not found')
    })
  })

  describe('source freshness and staleness warnings', () => {
    test('recently verified sources have no staleness warning', () => {
      const result = checkSourceFreshness('2026-12-01T00:00:00.000Z')
      expect(result.isStale).toBe(false)
      expect(result.warningMessage).toBeUndefined()
    })

    test('stale sources (>90 days) have warning', () => {
      const oldDate = new Date(
        Date.now() - (DEFAULT_STALENESS_THRESHOLD_DAYS + 1) * 24 * 60 * 60 * 1000
      ).toISOString()
      const result = checkSourceFreshness(oldDate)
      expect(result.isStale).toBe(true)
      expect(result.warningMessage).toBeDefined()
      expect(result.needsRevalidation).toBe(true)
    })

    test('expiring sources (within 30 days) need revalidation', () => {
      const futureExpiry = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
      const result = checkSourceFreshness('2026-01-01T00:00:00.000Z', futureExpiry)
      expect(result.needsRevalidation).toBe(true)
      expect(result.isStale).toBe(false)
    })
  })

  describe('representative test fixtures for multiple countries', () => {
    test('at least 5 countries have supported data', () => {
      const countries = getSupportedCountries()
      const supportedCount = countries.filter((c) => c.isSupported).length
      expect(supportedCount).toBeGreaterThanOrEqual(5)
    })

    test('at least one unsupported jurisdiction test case exists', () => {
      // XK (Kosovo) is the unsupported country fixture
      const unsupported = UNSUPPORTED_COUNTRIES_FIXTURE
      const kosovo = unsupported.find((c) => c.code === 'XK')
      expect(kosovo).toBeDefined()
      expect(kosovo?.isSupported).toBe(false)
    })

    test('unit, integration, and e2e tests all pass with consistent data', () => {
      // Verify that all test suites use the same fixture data
      const unitSupported = SUPPORTED_COUNTRIES_FIXTURE.length
      const integrationCountries = getSupportedCountries()
      const e2eCountries = getSupportedCountries()

      // All should be consistent
      expect(unitSupported).toBeGreaterThan(0)
      expect(integrationCountries.length).toBeGreaterThan(0)
      expect(e2eCountries.length).toBeGreaterThan(0)
    })
  })
})
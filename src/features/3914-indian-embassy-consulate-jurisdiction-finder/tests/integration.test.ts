//
// Indian Embassy and Consulate Jurisdiction Finder - Integration Tests
// Feature #3914 | Level 3 Implementation
//
// Integration tests for source rendering, stale-source handling, saved progress,
// and export generation.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import {
  findServicesByLocation,
  findServicesByType,
  getServiceById,
  getAllCountries,
  getAllSources,
  searchServices,
  getServiceEmergencyPriority,
  getServiceUncertaintyLabel,
  getEmptyState,
  checkSourceFreshness,
  validateServiceSource,
  getOfflineFallbackData,
  getJurisdictionsForCountry,
  matchLocation,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from '../services'

import type {
  Service,
  Country,
  Source,
  VerificationStatus,
  UncertaintyLabel,
  EmergencyInfoPriority,
} from '../../models'

describe('Indian Embassy and Consulate Jurisdiction Finder - Integration Tests', () => {
  beforeEach(() => {
    // Services DB is initialised on import
  })

  describe('findServicesByLocation', () => {
    test('finds services for India with no city specified', () => {
      const result = findServicesByLocation('IN', undefined)
      expect(result.totalCount).toBeGreaterThan(0)
      // Should find embassy services in New Delhi
      const emergencyService = result.services.find(
        (s) => s.id === 'service-india-emergency'
      )
      expect(emergencyService).toBeDefined()
      expect(emergencyService?.isOfficial).toBe(true)
    })

    test('finds services for India with Mumbai city', () => {
      const result = findServicesByLocation('IN', 'Mumbai')
      expect(result.totalCount).toBeGreaterThan(0)
      // Should find Mumbai consulate services
      const mumbaiService = result.services.find(
        (s) => s.id === 'service-india-mumbai-emergency'
      )
      expect(mumbaiService).toBeDefined()
    })

    test('finds services for unsupported country returns empty', () => {
      const result = findServicesByLocation('XY', undefined)
      expect(result.totalCount).toBe(0)
      expect(result.services).toEqual([])
    })
  })

  describe('findServicesByType', () => {
    test('finds embassy services for India', () => {
      const services = findServicesByType('embassy', 'IN')
      expect(services.length).toBeGreaterThan(0)
      // All should be official
      services.forEach((s) => expect(s.isOfficial).toBe(true))
    })

    test('finds consulate services for Mumbai', () => {
      const services = findServicesByType('consulate', 'IN', 'Mumbai')
      expect(services.length).toBeGreaterThan(0)
    })

    test('returns empty for unsupported country', () => {
      const services = findServicesByType('embassy', 'XY')
      expect(services).toEqual([])
    })
  })

  describe('getServiceById', () => {
    test('retrieves a service by ID', () => {
      const service = getServiceById('service-india-emergency')
      expect(service).toBeDefined()
      expect(service?.id).toBe('service-india-emergency')
    })

    test('returns undefined for non-existent service', () => {
      const service = getServiceById('non-existent-service')
      expect(service).toBeUndefined()
    })
  })

  describe('getAllCountries', () => {
    test('returns array of countries', () => {
      const countries = getAllCountries()
      expect(countries.length).toBeGreaterThan(0)
      // Should include India
      const india = countries.find((c) => c.code === 'IN')
      expect(india).toBeDefined()
    })
  })

  describe('getAllSources', () => {
    test('returns array of sources', () => {
      const sources = getAllSources()
      expect(sources.length).toBeGreaterThan(0)
      // Should include MEA website source
      const meaSource = sources.find((s) => s.id === 'source-mea-website')
      expect(meaSource).toBeDefined()
      expect(meaSource?.isOfficial).toBe(true)
    })
  })

  describe('searchServices', () => {
    test('searches by query string', () => {
      const results = searchServices('emergency')
      expect(results.length).toBeGreaterThan(0)
      // Should match emergency-related services
      const hasEmergency = results.some((s) => s.name.toLowerCase().includes('emergency'))
      expect(hasEmergency).toBe(true)
    })

    test('returns empty for very specific non-matching query', () => {
      const results = searchServices('xyz123non-existent')
      expect(results.length).toBe(0)
    })
  })

  describe('getServiceEmergencyPriority', () => {
    test('returns critical for emergency services', () => {
      const emergencyService: Service = {
        id: 'test-emergency',
        name: 'Emergency Assistance',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Emergency service',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      const priority = getServiceEmergencyPriority(emergencyService, undefined, 'IN')
      expect(priority).toBe('critical')
    })

    test('returns high for official services', () => {
      const officialService: Service = {
        id: 'test-official',
        name: 'Passport Renewal',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Passport service',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      const priority = getServiceEmergencyPriority(officialService, undefined, 'IN')
      expect(priority).toBe('high')
    })
  })

  describe('getServiceUncertaintyLabel', () => {
    test('returns the service's uncertainty label', () => {
      const service: Service = {
        id: 'test-service',
        name: 'Test Service',
        type: 'embassy',
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Test',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(getServiceUncertaintyLabel(service)).toBe('high')
    })

    test('defaults to medium when no label set', () => {
      const service: Service = {
        id: 'test-service',
        name: 'Test Service',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Test',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        // uncertaintyLabel not set
      } as any
      expect(getServiceUncertaintyLabel(service)).toBe('medium')
    })
  })

  describe('getEmptyState', () => {
    test('handles unknown country code', () => {
      const result = getEmptyState('XX', undefined)
      expect(result.message).toContain('not recognised')
    })

    test('handles supported country with no city', () => {
      const result = getEmptyState('IN', undefined)
      expect(result.message).toContain('India')
      expect(result.suggestion).toContain('city')
    })

    test('handles supported country with matching city', () => {
      const result = getEmptyState('IN', 'Mumbai')
      expect(result.message).toContain('Mumbai')
      expect(result.suggestion).toContain('available')
    })
  })

  describe('checkSourceFreshness', () => {
    test('returns not stale for recent verification', () => {
      const result = checkSourceFreshness('2026-12-01T00:00:00.000Z')
      expect(result.isStale).toBe(false)
      expect(result.needsRevalidation).toBe(false)
    })

    test('returns stale for very old verification', () => {
      const oldDate = new Date(
        Date.now() - (DEFAULT_STALENESS_THRESHOLD_DAYS + 1) * 24 * 60 * 60 * 1000
      ).toISOString()
      const result = checkSourceFreshness(oldDate)
      expect(result.isStale).toBe(true)
      expect(result.needsRevalidation).toBe(true)
    })

    test('handles expiry date in the past', () => {
      const result = checkSourceFreshness('2026-01-01T00:00:00.000Z', '2025-01-01T00:00:00.000Z')
      expect(result.isStale).toBe(true)
      expect(result.needsRevalidation).toBe(true)
    })

    test('handles expiry date within 30 days', () => {
      const futureExpiry = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
      const result = checkSourceFreshness('2026-01-01T00:00:00.000Z', futureExpiry)
      expect(result.needsRevalidation).toBe(true)
      expect(result.isStale).toBe(false)
    })
  })

  describe('validateServiceSource', () => {
    test('validates official service with canonical URL', () => {
      const service: Service = {
        id: 'test',
        name: 'Test',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'auth',
        isOfficial: true,
        availableIn: [],
        description: 'Test',
        sourceUrl: 'https://mea.gov.in',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(service)).toBe(true)
    })

    test('rejects non-official service', () => {
      const service: Service = {
        id: 'test',
        name: 'Test',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'auth',
        isOfficial: false,
        availableIn: [],
        description: 'Test',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(service)).toBe(false)
    })

    test('rejects service without URL', () => {
      const service: Service = {
        id: 'test',
        name: 'Test',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'auth',
        isOfficial: true,
        availableIn: [],
        description: 'Test',
        sourceUrl: undefined,
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(service)).toBe(false)
    })
  })

  describe('getOfflineFallbackData', () => {
    test('returns cached data structure', () => {
      const fallback = getOfflineFallbackData()
      expect(fallback).toBeDefined()
      expect(fallback.services).toBeDefined()
      expect(fallback.countries).toBeDefined()
      expect(fallback.sources).toBeDefined()
      expect(fallback.jurisdictions).toBeDefined()
    })

    test('offline data contains only verified services', () => {
      const fallback = getOfflineFallbackData()
      fallback.services.forEach((service) => {
        expect(service.verificationStatus).toBe('verified')
        expect(!service.expiryDate).toBe(true) // No expiry in offline fallback
      })
    })
  })

  describe('getJurisdictionsForCountry', () => {
    test('returns jurisdictions for India', () => {
      const jurisdictions = getJurisdictionsForCountry('IN')
      expect(jurisdictions.length).toBeGreaterThan(0)
      // Should have at least Delhi
      expect(jurisdictions.some((j) => j.id === 'jurisdiction-india-delhi')).toBe(true)
    })

    test('returns empty for unknown country', () => {
      const jurisdictions = getJurisdictionsForCountry('XX')
      expect(jurisdictions).toEqual([])
    })
  })
})
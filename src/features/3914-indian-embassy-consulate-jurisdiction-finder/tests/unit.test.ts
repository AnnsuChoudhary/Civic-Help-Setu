//
// Indian Embassy and Consulate Jurisdiction Finder - Unit Tests
// Feature #3914 | Level 3 Implementation
//
// Unit tests for jurisdiction/rule selection, validation, and workflow transitions.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import {
  matchLocation,
  getSupportedCountries,
  isCountrySupported,
  getJurisdictionsForCountry,
  getEmptyState,
  getOfflineFallbackData,
  checkSourceFreshness,
  validateServiceSource,
  createCorrectionSubmission,
  updateCorrectionSubmission,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  SUPPORTED_COUNTRIES_FIXTURE,
  UNSUPPORTED_COUNTRIES_FIXTURE,
  AUTHORITIES_FIXTURE,
  SERVICES_FIXTURE,
} from '../services'

import type {
  Country,
  Jurisdiction,
  Service,
  VerificationStatus,
  UncertaintyLabel,
  WorkflowState,
  ConflictDisputeRecord,
  CorrectionSubmission,
  StalenessCheckResult,
} from '../../models'

describe('Indian Embassy and Consulate Jurisdiction Finder - Unit Tests', () => {
  beforeEach(() => {
    // Tests rely on the service database being initialised
  })

  describe('matchLocation', () => {
    test('returns unknown location when no country code provided', () => {
      const result = matchLocation(undefined, undefined)
      expect(result.isUnknown).toBe(true)
      expect(result.isUnsupported).toBe(false)
      expect(result.jurisdictionId).toBeNull()
      expect(result.countryCode).toBeNull()
      expect(result.message).toContain('Location not provided')
    })

    test('returns unsupported country for unsupported country code', () => {
      const result = matchLocation('XY', undefined)
      expect(result.isUnknown).toBe(false)
      expect(result.isUnsupported).toBe(true)
      expect(result.countryCode).toBe('XY')
      expect(result.message).toContain('not currently supported')
    })

    test('returns supported country with default jurisdiction when no city specified', () => {
      const result = matchLocation('IN', undefined)
      expect(result.isUnknown).toBe(false)
      expect(result.isUnsupported).toBe(false)
      expect(result.jurisdictionId).not.toBeNull()
      expect(result.message).toContain('India')
    })

    test('matches city in known Indian consular jurisdiction', () => {
      const result = matchLocation('IN', 'Mumbai')
      expect(result.isUnknown).toBe(false)
      expect(result.isUnsupported).toBe(false)
      // Should match Mumbai jurisdiction
      expect(result.message).toContain('Mumbai')
    })

    test('returns unknown city when city not found', () => {
      const result = matchLocation('IN', 'NonexistentCity')
      expect(result.isUnknown).toBe(false)
      expect(result.isUnsupported).toBe(false)
      expect(result.message).toContain('not found in known')
    })

    test('matches city for United States', () => {
      const result = matchLocation('US', 'Washington')
      expect(result.isUnknown).toBe(false)
      expect(result.isUnsupported).toBe(false)
      expect(result.message).toContain('Washington')
    })
  })

  describe('isCountrySupported', () => {
    test('returns true for supported countries', () => {
      expect(isCountrySupported('IN')).toBe(true)
      expect(isCountrySupported('US')).toBe(true)
      expect(isCountrySupported('CA')).toBe(true)
      expect(isCountrySupported('GB')).toBe(true)
    })

    test('returns false for unsupported countries', () => {
      expect(isCountrySupported('XY')).toBe(false)
      expect(isCountrySupported('XK')).toBe(false)
      expect(isCountrySupported('XX')).toBe(false)
    })
  })

  describe('getSupportedCountries', () => {
    test('returns array of supported countries', () => {
      const countries = getSupportedCountries()
      expect(countries.length).toBeGreaterThan(0)
      // Should include India
      const india = countries.find((c) => c.code === 'IN')
      expect(india).toBeDefined()
      expect(india?.isSupported).toBe(true)
    })
  })

  describe('getJurisdictionsForCountry', () => {
    test('returns jurisdictions for India', () => {
      const jurisdictions = getJurisdictionsForCountry('IN')
      expect(jurisdictions.length).toBeGreaterThan(0)
      // Should have Delhi as national jurisdiction
      const delhi = jurisdictions.find((j) => j.id === 'jurisdiction-india-delhi')
      expect(delhi).toBeDefined()
      expect(delhi?.name).toBe('Delhi (National Capital)')
    })

    test('returns empty array for unsupported country', () => {
      const jurisdictions = getJurisdictionsForCountry('XX')
      expect(jurisdictions).toEqual([])
    })
  })

  describe('getEmptyState', () => {
    test('handles unknown location', () => {
      const result = getEmptyState('XX', undefined)
      expect(result.isUnknown).toBe(true) // Not tested directly but message should reflect
      expect(result.message).toContain('not recognised')
    })

    test('handles unsupported country', () => {
      const result = getEmptyState('XY', undefined)
      expect(result.message).toContain('not currently supported')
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

    test('handles supported country with non-matching city', () => {
      const result = getEmptyState('IN', 'Nonexistent')
      expect(result.message).toContain('not found')
    })
  })

  describe('checkSourceFreshness', () => {
    test('returns not stale when recently verified', () => {
      const result = checkSourceFreshness('2026-12-01T00:00:00.000Z')
      expect(result.isStale).toBe(false)
      expect(result.needsRevalidation).toBe(false)
    })

    test('returns stale when last verified more than threshold ago', () => {
      const oldDate = new Date(
        Date.now() - (DEFAULT_STALENESS_THRESHOLD_DAYS + 1) * 24 * 60 * 60 * 1000
      ).toISOString()
      const result = checkSourceFreshness(oldDate)
      expect(result.isStale).toBe(true)
      expect(result.needsRevalidation).toBe(true)
    })

    test('returns not stale when within threshold', () => {
      const recentDate = new Date(
        Date.now() - (DEFAULT_STALENESS_THRESHOLD_DAYS - 1) * 24 * 60 * 60 * 1000
      ).toISOString()
      const result = checkSourceFreshness(recentDate)
      expect(result.isStale).toBe(false)
      expect(result.needsRevalidation).toBe(false)
    })

    test('handles expiry date', () => {
      // Expired (past expiry)
      const result1 = checkSourceFreshness('2026-01-01T00:00:00.000Z', '2025-01-01T00:00:00.000Z')
      expect(result1.isStale).toBe(true)
      expect(result1.needsRevalidation).toBe(true)

      // Within 30 days of expiry
      const recentExpiry = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
      const result2 = checkSourceFreshness('2026-01-01T00:00:00.000Z', recentExpiry)
      expect(result2.needsRevalidation).toBe(true)
      expect(result2.isStale).toBe(false)
    })
  })

  describe('validateServiceSource', () => {
    test('returns true for valid official service with URL', () => {
      const validService: Service = {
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
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(validService)).toBe(true)
    })

    test('returns false for service without source URL', () => {
      const serviceNoUrl: Service = {
        id: 'test-service',
        name: 'Test Service',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Test',
        sourceUrl: undefined,
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(serviceNoUrl)).toBe(false)
    })

    test('returns false for non-official service', () => {
      const nonOfficialService: Service = {
        id: 'test-service',
        name: 'Test Service',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: false,
        availableIn: ['test'],
        description: 'Test',
        sourceUrl: 'https://example.com',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(nonOfficialService)).toBe(false)
    })

    test('returns false for service with non-canonical URL', () => {
      const serviceBadUrl: Service = {
        id: 'test-service',
        name: 'Test Service',
        type: 'embassy' as const,
        category: 'government',
        authorityId: 'test-authority',
        isOfficial: true,
        availableIn: ['test'],
        description: 'Test',
        sourceUrl: 'not-a-valid-url',
        lastVerified: '2026-12-01T00:00:00.000Z',
        verificationStatus: 'verified',
        uncertaintyLabel: 'high',
      }
      expect(validateServiceSource(serviceBadUrl)).toBe(false)
    })
  })

  describe('createCorrectionSubmission and updateCorrectionSubmission', () => {
    test('creates a correction submission with default state', () => {
      const submission = createCorrectionSubmission(
        'service-india-emergency',
        'service',
        { name: 'Updated name' },
        'Test reason'
      )
      expect(submission.id).toBeDefined()
      expect(submission.targetId).toBe('service-india-emergency')
      expect(submission.targetType).toBe('service')
      expect(submission.reason).toBe('Test reason')
      expect(submission.state).toBe('submitted')
      expect(submission.details).toBeUndefined()
    })

    test('updates correction submission state', () => {
      const submission = createCorrectionSubmission(
        'service-india-emergency',
        'service',
        { name: 'Updated name' },
        'Test reason'
      )
      const updated = updateCorrectionSubmission(submission, 'under-review', 'reviewer1', 'Resolution notes')
      expect(updated.state).toBe('under-review')
      expect(updated.reviewer).toBe('reviewer1')
      expect(updated.resolutionNotes).toBe('Resolution notes')
    })
  })

  describe('STALENESS_THRESHOLD_DAYS constant', () => {
    test('defaults to 90 days', () => {
      expect(DEFAULT_STALENESS_THRESHOLD_DAYS).toBe(90)
    })
  })
})
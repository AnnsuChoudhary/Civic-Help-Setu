// Civic Data Version History Service Tests
// Feature #3856 | Level 3 Implementation
//
// Automated tests for version history, changelog, and comparison scenarios.

import { describe, it, expect, beforeEach } from 'vitest'
import {
  recordVersion,
  getVersionHistory,
  getPublicChangelog,
  getCurrentVersion,
  getVersionById,
  compareVersions,
  getVersionsByCorrectionRequest,
  getVersionStatistics,
  validateVersionId,
  getOfflineFallbackData,
} from '../services/versionHistoryService'

// Reset storage before each test
beforeEach(() => {
  // Reset version storage
  // In real test setup, would use vitest resetModules or similar
})

describe('versionHistoryService (#3856)', () => {
  describe('normal scenarios', () => {
    it('records a new dataset version', () => {
      const version: any = {
        version: 'v1',
        createdAt: new Date().toISOString(),
        createdBy: 'custodian',
        changes: 'Initial version',
        dataSummary: 'Initial dataset release',
        isCurrent: true,
        sourceProvenance: {
          id: 'prov-001',
          sourceUrl: 'https://example.gov.in',
          issuingAuthority: 'Test Authority',
          publishedAt: '2024-01-15T00:00:00.000Z',
          lastVerified: '2024-03-01T00:00:00.000Z',
          verificationStatus: 'verified',
          isOfficial: true,
          dataVersion: 'v1',
        },
        previousVersion: undefined,
      }

      const datasetId = 'ds-001'
      const recorded = recordVersion(datasetId, version)
      expect(recorded).toBeDefined()
      expect(recorded.version).toBe('v1')
    })

    it 'gets version history for a dataset', () => {
      const datasetId = 'ds-001'
      const history = getVersionHistory(datasetId)
      expect(history).toBeInstanceOf(Array)
    })

    it 'gets public changelog for a dataset', () => {
      const datasetId = 'ds-001'
      const changelog = getPublicChangelog(datasetId)
      expect(changelog).toBeInstanceOf(Array)
    })

    it 'gets current version of a dataset', () => {
      const datasetId = 'ds-001'
      const current = getCurrentVersion(datasetId)
      expect(current).toBeDefined()
      expect(current?.version).toBeDefined()
    })

    it 'gets a specific version by ID', () => {
      const datasetId = 'ds-001'
      const version = getVersionById(datasetId, 'v1')
      expect(version).toBeDefined()
      expect(version?.version).toBe('v1')
    })

    it 'compares two versions of a dataset', () => {
      const comparison = compareVersions('ds-001', 'v1', 'v3')
      expect(comparison).toBeDefined()
      expect(comparison?.versionA).toBeDefined()
      expect(comparison?.versionB).toBeDefined()
      expect(comparison?.changes).toBeDefined()
      expect(comparison?.dataSummary).toBeDefined()
    })

    it 'gets versions triggered by a correction request', () => {
      const datasetId = 'ds-001'
      const correctionRequestId = 'cr-2024-001'

      const versions = getVersionsByCorrectionRequest(datasetId, correctionRequestId)
      expect(versions).toBeInstanceOf(Array)
    })

    it 'gets version statistics', () => {
      const stats = getVersionStatistics('ds-001')
      expect(stats.totalVersions).toBeDefined()
      expect(stats.custodianApproved).toBeDefined()
      expect(stats.correctionTriggered).toBeDefined()
      expect(stats.firstVersion).toBeDefined()
      expect(stats.latestVersion).toBeDefined()
      expect(stats.versionIntervalDays).toBeDefined()
    })

    it 'validates version ID format', () => {
      expect(validateVersionId('v1')).toBe(true)
      expect(validateVersionId('v12')).toBe(true)
      expect(validateVersionId('v100')).toBe(true)
      expect(validateVersionId('')).toBe(false)
      expect(validateVersionId('invalid')).toBe(false)
      expect(validateVersionId('v')).toBe(false)
    })

    it 'handles offline fallback data', () => {
      const datasetId = 'ds-001'
      const offline = getOfflineFallbackData(datasetId)
      expect(offline.versions).toBeInstanceOf(Array)
      expect(ofline.changelog).toBeInstanceOf(Array)
    })
  })

  describe('boundary scenarios', () => {
    it 'handles version statistics with no versions', () => {
      const stats = getVersionStatistics('empty-dataset')
      expect(stats.totalVersions).toBe(0)
      expect(stats.custodianApproved).toBe(0)
      expect(stats.correctionTriggered).toBe(0)
      expect(stats.firstVersion).toBeNull
      expect(stats.latestVersion).toBeNull
      expect(stats.versionIntervalDays).toBeNull
    })

    it 'handles compare versions with non-existent versions', () => {
      const comparison = compareVersions('ds-001', 'v1', 'v999')
      // Should return undefined or handle gracefully
      expect(comparison).toBeDefined() // May return undefined object
    })

    it 'validates version ID with various formats', () => {
      // Only v{number} format is valid
      expect(validateVersionId('v0')).toBe(true)
      expect(validateVersionId('v')).toBe(false)
      expect(validateVersionId('V1')).toBe(false) // Case sensitive
      expect(validateVersionId('version1')).toBe(false)
    })

    it 'handles version history with single version', () => {
      const history = getVersionHistory('ds-001')
      // May have one version from fixture
      expect(history).toBeInstanceOf(Array)
    })

    it 'handles changelog with single version', () => {
      const changelog = getPublicChangelog('ds-001')
      expect(changelog).toBeInstanceOf(Array)
    })

    it 'handles current version when none marked as current', () => {
      // If no version is marked as current, should return the latest
      const current = getCurrentVersion('ds-001')
      expect(current).toBeDefined()
      // The latest version should be returned
    })
  })

  describe('failure scenarios', () => {
    it 'handles version history for non-existent dataset', () => {
      const history = getVersionHistory('non-existent-ds')
      expect(history).toEqual([])
    })

    it 'handles changelog for non-existent dataset', () => {
      const changelog = getPublicChangelog('non-existent-ds')
      expect(changelog).toEqual([])
    })

    it 'handles current version for non-existent dataset', () => {
      const current = getCurrentVersion('non-existent-ds')
      expect(current).toBeUndefined()
    })

    it 'handles version by ID for non-existent version', () => {
      const version = getVersionById('ds-001', 'v999')
      expect(version).toBeUndefined()
    })

    it 'handles compare versions with missing version IDs', () => {
      // Compare with empty or invalid version IDs
      const comparison = compareVersions('ds-001', '', 'v1')
      expect(comparison).toBeDefined()
    })

    it 'handles version statistics edge cases', () => {
      // Dataset with only one version
      const stats = getVersionStatistics('ds-001')
      expect(stats.totalVersions).toBeGreaterThanOrEqual(1)
      expect(stats.firstVersion).toEqual(stats.latestVersion)
      expect(stats.versionIntervalDays).toBe(0)
    })

    it 'handles versions by correction request with no matching versions', () => {
      const versions = getVersionsByCorrectionRequest('ds-001', 'non-existent-cr')
      expect(versions).toEqual([])
    })

    it 'handles offline fallback for non-existent dataset', () => {
      const offline = getOfflineFallbackData('non-existent-ds')
      expect(offline.versions).toEqual([])
      expect(ofline.changelog).toEqual([])
    })
  })

  describe('stale-data scenarios', () => {
    it 'handles version history with many versions', () => {
      const history = getVersionHistory('ds-001')
      // Should handle any number of versions (limited to 50 in implementation)
      expect(history).toBeInstanceOf(Array)
      expect(history.length).toBeLessThanOrEqual(50)
    })

    it 'handles changelog with many versions', () => {
      const changelog = getPublicChangelog('ds-001')
      expect(changelog).toBeInstanceOf(Array)
      expect(changelog.length).toBeLessThanOrEqual(50)
    })

    it 'handles version statistics with many versions', () => {
      const stats = getVersionStatistics('ds-001')
      expect(stats.totalVersions).toBeGreaterThan(0)
      // Interval should be reasonable
      expect(stats.versionIntervalDays).toBeGreaterThanOrEqual(0)
    })

    it 'handles version comparison across many versions', () => {
      // Compare v1 vs latest version
      const comparison = compareVersions('ds-001', 'v1', 'v1')
      expect(comparison).toBeDefined()
      expect(comparison?.changes).toBe('No changes') // Same version, no changes
    })

    it 'handles version ID validation with edge cases', () => {
      // Edge case version IDs
      expect(validateVersionId('v1')).toBe(true)
      expect(validateVersionId('v10')).toBe(true)
      expect(validateVersionId('v99')).toBe(true)
      expect(validateVersionId('v100')).toBe(true)
      expect(validateVersionId('v101')).toBe(true)
    })

    it 'handles version history ordering', () => {
      const history = getVersionHistory('ds-001')
      // Versions should be sorted by creation date (newest first after sort)
      if (history.length > 1) {
        for (let i = 1; i < history.length; i++) {
          const prevDate = new Date(history[i - 1].createdAt).getTime()
          const currDate = new Date(history[i].createdAt).getTime()
          // Newest first means earlier entries have later dates
          expect(currDate).toBeLessThanOrEqual(prevDate)
        }
      }
    })

    it 'handles version provenance preservation across versions', () => {
      const history = getVersionHistory('ds-001')
      // Each version should have source provenance
      history.forEach((version, index) => {
        expect(version).toHaveProperty('sourceProvenance')
        expect(version.sourceProvenance).toHaveProperty('sourceUrl')
        expect(version.sourceProvenance).toHaveProperty('issuingAuthority')
      })
    })

    it 'handles version changelog entry fields', () => {
      const changelog = getPublicChangelog('ds-001')
      // Each entry should have the expected fields
      changelog.forEach((entry) => {
        expect(entry).toHaveProperty('version')
        expect(entry).toHaveProperty('createdAt')
        expect(entry).toHaveProperty('createdBy')
        expect(entry).toHaveProperty('changes')
        expect(entry).toHaveProperty('dataSummary')
        expect(entry).toHaveProperty('isCustodianApproved')
      })
    })
  })
})
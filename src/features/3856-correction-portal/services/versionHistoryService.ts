// Civic Data Version History Service
// Feature #3856 | Level 3 Implementation
//
// Service for managing public dataset version history, changelog,
// and version tracking. Provides APIs for retrieving version history,
// comparing versions, and ensuring transparency about data changes.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

import type {
  DatasetVersion,
  VersionChangelogEntry,
  DatasetMetadata,
  CorrectionRequest,
  CustodianDecision,
  SourceProvenance,
  VerificationStatus,
} from '../models'

// In-memory storage for version history entries (would be persisted in a real database)
let versionStorage: Map<string, DatasetVersion[]> = new Map()

/**
 * Initialise the version history service with dataset metadata.
 *
 * @param datasetMetadatas Initial dataset metadata to associate with version history
 */
function initialiseVersionHistory(datasetMetadatas: DatasetMetadata[]): void {
  for (const dataset of datasetMetadatas) {
    versionStorage.set(dataset.datasetId, dataset.versionHistory || [])
  }
}

/**
 * Record a new dataset version in the version history.
 *
 * This is typically called after a custodian decision on a correction request.
 *
 * @param datasetId The dataset ID
 * @param version The dataset version to record
 * @returns The recorded version
 */
export function recordVersion(datasetId: string, version: DatasetVersion): DatasetVersion {
  let versions = versionStorage.get(datasetId) || []
  // Check if this version already exists
  const existingIndex = versions.findIndex((v) => v.version === version.version)

  if (existingIndex >= 0) {
    // Update existing version
    versions[existingIndex] = version
  } else {
    // Add new version
    versions.push(version)
  }

  // Sort by version number (newest first) and keep a reasonable limit
  // In production, this would be managed more carefully with proper versioning
  versions.sort((a, b) => {
    const aNum = parseInt(a.version.replace('v', ''), 10) || 0
    const bNum = parseInt(b.version.replace('v', ''), 10) || 0
    return bNum - aNum
  })

  // Keep only the last 50 versions to prevent unbounded growth
  const maxVersions = 50
  if (versions.length > maxVersions) {
    versions = versions.slice(0, maxVersions)
  }

  versionStorage.set(datasetId, versions)
  return version
}

/**
 * Get the version history for a dataset.
 *
 * @param datasetId The dataset ID
 * @returns Array of dataset versions (newest first)
 */
export function getVersionHistory(datasetId: string): DatasetVersion[] {
  return versionStorage.get(datasetId) || []
}

/**
 * Get the public changelog for a dataset.
 *
 * @param datasetId The dataset ID
 * @returns Array of public changelog entries
 */
export function getPublicChangelog(datasetId: string): VersionChangelogEntry[] {
  const versions = getVersionHistory(datasetId)
  return versions.map((version) => ({
    version: version.version,
    createdAt: version.createdAt,
    createdBy: version.createdBy,
    changes: version.changes,
    dataSummary: version.dataSummary,
    isCustodianApproved: version.createdBy === 'custodian',
    relatedCorrectionRequestId: version.relatedCorrectionRequestId,
  }))
}

/**
 * Get the current active version of a dataset.
 *
 * @param datasetId The dataset ID
 * @returns The current version or undefined
 */
export function getCurrentVersion(datasetId: string): DatasetVersion | undefined {
  const versions = getVersionHistory(datasetId)
  if (versions.length === 0) return undefined

  // Find the version marked as current
  const current = versions.find((v) => v.isCurrent)
  if (current) return current

  // If no version is marked as current, return the latest
  return versions[0]
}

/**
 * Get a specific version by version ID.
 *
 * @param datasetId The dataset ID
 * @param version The version ID (e.g., 'v1', 'v2')
 * @returns The version or undefined
 */
export function getVersionById(datasetId: string, version: string): DatasetVersion | undefined {
  const versions = getVersionHistory(datasetId)
  return versions.find((v) => v.version === version)
}

/**
 * Compare two dataset versions and highlight differences.
 *
 * @param datasetId The dataset ID
 * @param versionA The first version ID
 * @param versionB The second version ID
 * @returns Comparison result highlighting changes
 */
export function compareVersions(
  datasetId: string,
  versionA: string,
  versionB: string
): {
  versionA: DatasetVersion
  versionB: DatasetVersion
  changes: string
  dataSummary: string
} | undefined {
  const vA = getVersionById(datasetId, versionA)
  const vB = getVersionById(datasetId, versionB)

  if (!vA || !vB) {
    return undefined
  }

  const changes = vB.changes !== vA.changes ? `Changed: ${vB.changes}` : 'No changes'
  const dataSummary = vB.dataSummary !== vA.dataSummary ? vB.dataSummary : 'No data summary change'

  return { versionA: vA, versionB: vB, changes, dataSummary }
}

/**
 * Get version history entries that were triggered by correction requests.
 *
 * @param datasetId The dataset ID
 * @returns Array of version entries with correction request links
 */
export function getVersionsByCorrectionRequest(
  datasetId: string,
  correctionRequestId: string
): DatasetVersion[] {
  const versions = getVersionHistory(datasetId)
  return versions.filter((v) => v.relatedCorrectionRequestId === correctionRequestId)
}

/**
 * Handle offline state - return last known version data when network is unavailable.
 *
 * @returns Cached version history
 */
export function getOfflineFallbackData(datasetId: string): {
  versions: DatasetVersion[]
  changelog: VersionChangelogEntry[]
} {
  const versions = getVersionHistory(datasetId)
  const changelog = getPublicChangelog(datasetId)
  return { versions, changelog }
}

/**
 * Validate that a version ID format is correct.
 *
 * @param version The version ID to validate
 * @returns Whether the version ID is valid
 */
export function validateVersionId(version: string): boolean {
  // Version IDs should follow the pattern v{number}
  return /^v\d+$/.test(version)
}

/**
 * Get statistics about version changes for a dataset.
 *
 * @param datasetId The dataset ID
 * @returns Version change statistics
 */
export function getVersionStatistics(datasetId: string): {
  totalVersions: number
  custodianApproved: number
  correctionTriggered: number
  firstVersion: string | null
  latestVersion: string | null
  versionIntervalDays: number | null
} {
  const versions = getVersionHistory(datasetId)

  if (versions.length === 0) {
    return {
      totalVersions: 0,
      custodianApproved: 0,
      correctionTriggered: 0,
      firstVersion: null,
      latestVersion: null,
      versionIntervalDays: null,
    }
  }

  const custodianApproved = versions.filter((v) => v.createdBy === 'custodian').length
  const correctionTriggered = versions.filter(
    (v) => v.relatedCorrectionRequestId !== undefined
  ).length

  // Sort by creation date
  const sorted = [...versions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  )

  const firstVersion = sorted[0]?.version || null
  const latestVersion = sorted[sorted.length - 1]?.version || null

  // Calculate interval between first and last version
  let versionIntervalDays: number | null = null
  if (sorted.length >= 2) {
    const firstDate = new Date(sorted[0].createdAt).getTime()
    const lastDate = new Date(sorted[sorted.length - 1].createdAt).getTime()
    versionIntervalDays = Math.floor((lastDate - firstDate) / (1000 * 60 * 60 * 24))
  }

  return {
    totalVersions: versions.length,
    custodianApproved,
    correctionTriggered,
    firstVersion,
    latestVersion,
    versionIntervalDays,
  }
}
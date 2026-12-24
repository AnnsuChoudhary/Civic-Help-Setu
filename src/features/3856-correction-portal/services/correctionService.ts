// Civic Data Correction Request Service
// Feature #3856 | Level 3 Implementation
//
// Service for managing structured correction requests, custodian decisions,
// and version history tracking. Provides APIs for submitting, reviewing,
// and publishing corrections while preserving source provenance.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

import type {
  CorrectionRequest,
  CorrectionRequestType,
  CorrectionSeverity,
  CorrectionStatus,
  CustodianDecision,
  DatasetMetadata,
  DatasetVersion,
  SourceProvenance,
  VerificationEvidence,
  VerificationStatus,
} from '../models'

// In-memory storage for correction requests (would be persisted in a real database)
const correctionRequests: Map<string, CorrectionRequest> = new Map()
const custodianDecisions: Map<string, CustodianDecision> = new Map()
const datasetMetadatas: Map<string, DatasetMetadata> = new Map()
let versionCounter = 0

/**
 * Initialise the correction service with default dataset metadata.
 *
 * @param initialDatasets Initial dataset metadata to populate the store
 */
function initialiseDatasets(initialDatasets: DatasetMetadata[]): void {
  for (const dataset of initialDatasets) {
    datasetMetadatas.set(dataset.datasetId, dataset)
  }
}

/**
 * Submit a new correction request.
 *
 * @param request The correction request to submit
 * @returns The submitted correction request with ID assigned
 */
export function submitCorrectionRequest(
  request: Omit<CorrectionRequest, 'id' | 'submittedAt' | 'metadata'>
): CorrectionRequest {
  const id = `cr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const now = new Date().toISOString()

  const correctionRequest: CorrectionRequest = {
    id,
    requestType: request.requestType,
    severity: request.severity,
    status: 'submitted',
    description: request.description,
    targetDatasetId: request.targetDatasetId,
    targetField: request.targetField,
    currentValue: request.currentValue,
    proposedValue: request.proposedValue,
    proposedSource: request.proposedSource,
    userContext: request.userContext,
    submittedAt: now,
    metadata: {
      reviewCount: 0,
      userNotified: false,
      lastStatusChange: now,
    },
  }

  correctionRequests.set(id, correctionRequest)
  return correctionRequest
}

/**
 * Get a correction request by ID.
 *
 * @param requestId The correction request ID
 * @returns The correction request or undefined
 */
export function getCorrectionRequest(requestId: string): CorrectionRequest | undefined {
  return correctionRequests.get(requestId)
}

/**
 * Get all correction requests for a specific dataset.
 *
 * @param datasetId The dataset ID
 * @returns Array of correction requests
 */
export function getCorrectionRequestsByDataset(datasetId: string): CorrectionRequest[] {
  return Array.from(correctionRequests.values()).filter(
    (req) => req.targetDatasetId === datasetId
  )
}

/**
 * Get all pending correction requests across all datasets.
 *
 * @returns Array of pending correction requests
 */
export function getPendingCorrectionRequests(): CorrectionRequest[] {
  return Array.from(correctionRequests.values()).filter(
    (req) => req.status === 'submitted' || req.status === 'under-review'
  )
}

/**
 * Get correction requests by status.
 *
 * @param status The status to filter by
 * @returns Array of correction requests with the given status
 */
export function getCorrectionRequestsByStatus(status: CorrectionStatus): CorrectionRequest[] {
  return Array.from(correctionRequests.values()).filter(
    (req) => req.status === status
  )
}

/**
 * Update the status of a correction request.
 *
 * @param requestId The correction request ID
 * @param newStatus The new status
 * @param reviewerId Optional reviewer ID
 * @param notes Optional reviewer notes
 * @returns The updated correction request or undefined
 */
export function updateCorrectionRequestStatus(
  requestId: string,
  newStatus: CorrectionStatus,
  reviewerId?: string,
  notes?: string
): CorrectionRequest | undefined {
  const request = correctionRequests.get(requestId)
  if (!request) return undefined

  const now = new Date().toISOString()
  const updatedRequest: CorrectionRequest = {
    ...request,
    status: newStatus,
    reviewerId,
    reviewerNotes: notes,
    metadata: {
      ...request.metadata,
      reviewCount: request.metadata.reviewCount + 1,
      lastStatusChange: now,
      userNotified: newStatus !== 'under-review', // Notify when not under review
    },
  }

  correctionRequests.set(requestId, updatedRequest)
  return updatedRequest
}

/**
 * Record a custodian decision on a correction request.
 *
 * @param correctionRequestId The correction request ID
 * @param decision The custodian decision
 * @param notes Notes from the custodian
 * @returns The custodian decision record
 */
export function recordCustodianDecision(
  correctionRequestId: string,
  decision: 'approve' | 'reject' | 'request-changes',
  notes: string
): CustodianDecision {
  const id = `cd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const now = new Date().toISOString()

  const custodianDecision: CustodianDecision = {
    id,
    correctionRequestId,
    decision,
    notes,
    decisionDate: now,
    isPublic: decision === 'approve',
    triggersVersion: decision === 'approve',
  }

  custodianDecisions.set(id, custodianDecision)
  return custodianDecision
}

/**
 * Get a custodian decision by ID.
 *
 * @param decisionId The decision ID
 * @returns The custodian decision or undefined
 */
export function getCustodianDecision(decisionId: string): CustodianDecision | undefined {
  return custodianDecisions.get(decisionId)
}

/**
 * Get all custodian decisions for a correction request.
 *
 * @param correctionRequestId The correction request ID
 * @returns Array of custodian decisions
 */
export function getCustodianDecisionsByRequest(correctionRequestId: string): CustodianDecision[] {
  return Array.from(custodianDecisions.values()).filter(
    (dec) => dec.correctionRequestId === correctionRequestId
  )
}

/**
 * Update dataset metadata after a correction is processed.
 *
 * @param datasetId The dataset ID
 * @param updates Updates to apply to the dataset metadata
 * @returns The updated dataset metadata or undefined
 */
export function updateDatasetMetadata(
  datasetId: string,
  updates: Partial<DatasetMetadata>
): DatasetMetadata | undefined {
  const existing = datasetMetadatas.get(datasetId)
  if (!existing) return undefined

  const updated: DatasetMetadata = {
    ...existing,
    ...updates,
    lastVerified: new Date().toISOString(),
  }

  datasetMetadatas.set(datasetId, updated)
  return updated
}

/**
 * Create a new dataset version based on a correction request.
 *
 * @param datasetId The dataset ID
 * @param correctionRequestId The correction request that triggered the version
 * @param decision The custodian decision
 * @returns The new dataset version
 */
export function createNewDatasetVersion(
  datasetId: string,
  correctionRequestId: string,
  decision: CustodianDecision['decision']
): { newVersion: DatasetVersion; updatedMetadata: DatasetMetadata } | undefined {
  const request = correctionRequests.get(correctionRequestId)
  if (!request) return undefined

  const dataset = datasetMetadatas.get(datasetId)
  if (!dataset) return undefined

  versionCounter++
  const newVersionId = `v${versionCounter}`
  const now = new Date().toISOString()

  // Determine changes summary based on decision
  let changesSummary: string
  let dataSummary: string

  if (decision === 'approve') {
    changesSummary = `Correction approved: ${request.description}`
    dataSummary = `Updated field '${request.targetField || 'data'}': "${request.currentValue}" -> "${request.proposedValue}"`
  } else if (decision === 'reject') {
    changesSummary = `Correction rejected: ${request.description}`
    dataSummary = `No changes applied. Original data maintained.`
  } else {
    // request-changes
    changesSummary = `Correction under revision: ${request.description}`
    dataSummary = `Request for additional information/clarification`
  }

  const newVersion: DatasetVersion = {
    version: newVersionId,
    createdAt: now,
    createdBy: 'custodian',
    changes: changesSummary,
    dataSummary,
    isCurrent: true,
    relatedCorrectionRequestId: correctionRequestId,
    sourceProvenance: {
      id: `prov-${Date.now()}`,
      sourceUrl: request.proposedSource?.sourceUrl || dataset.sourceProvenance.sourceUrl,
      issuingAuthority: request.proposedSource?.issuingAuthority || dataset.sourceProvenance.issuingAuthority,
      publishedAt: request.proposedSource?.publishedAt || dataset.sourceProvenance.publishedAt,
      lastVerified: new Date().toISOString(),
      verificationStatus: request.proposedSource?.verificationStatus || dataset.sourceProvenance.verificationStatus,
      isOfficial: request.proposedSource?.isOfficial ?? dataset.sourceProvenance.isOfficial,
      dataVersion: newVersionId,
    },
    previousVersion: dataset.currentVersion,
  }

  // Update the dataset metadata
  const updatedMetadata: DatasetMetadata = {
    ...dataset,
    currentVersion: newVersionId,
    versionHistory: [
      ...(dataset.versionHistory || []),
      {
        version: newVersionId,
        createdAt: now,
        createdBy: 'custodian',
        changes: changesSummary,
        dataSummary,
        isCurrent: false,
        relatedCorrectionRequestId: correctionRequestId,
        sourceProvenance: newVersion.sourceProvenance,
        previousVersion: dataset.currentVersion,
      },
    ],
    lastVerified: now,
  }

  // Mark the new version as current and demote previous versions
  // (simplified: only keep track, full version management would be more complex)

  return { newVersion, updatedMetadata }
}

/**
 * Get dataset metadata by ID.
 *
 * @param datasetId The dataset ID
 * @returns The dataset metadata or undefined
 */
export function getDatasetMetadata(datasetId: string): DatasetMetadata | undefined {
  return datasetMetadatas.get(datasetId)
}

/**
 * Get all dataset metadata.
 *
 * @returns Array of dataset metadata
 */
export function getAllDatasetMetadata(): DatasetMetadata[] {
  return Array.from(datasetMetadatas.values())
}

/**
 * Get the current version of a dataset.
 *
 * @param datasetId The dataset ID
 * @returns The current dataset version or undefined
 */
export function getCurrentDatasetVersion(datasetId: string): DatasetVersion | undefined {
  const dataset = datasetMetadatas.get(datasetId)
  if (!dataset) return undefined

  // Find the current version from version history
  const currentVersionEntry = dataset.versionHistory?.find((v) => v.isCurrent)
  return currentVersionEntry || undefined
}

/**
 * Get the full version history of a dataset.
 *
 * @param datasetId The dataset ID
 * @returns Array of dataset versions in chronological order
 */
export function getDatasetVersionHistory(datasetId: string): DatasetVersion[] {
  const dataset = datasetMetadatas.get(datasetId)
  if (!dataset) return []

  // Return versions sorted by creation date (newest first)
  return [...dataset.versionHistory || []].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

/**
 * Get the public version changelog for a dataset.
 *
 * @param datasetId The dataset ID
 * @returns Array of public changelog entries
 */
export function getPublicChangelog(datasetId: string): VersionChangelogEntry[] {
  const versions = getDatasetVersionHistory(datasetId)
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
 * Handle offline state - return last known data when network is unavailable.
 *
 * @returns Cached dataset metadata and correction requests
 */
export function getOfflineFallbackData(): {
  datasets: DatasetMetadata[]
  pendingRequests: CorrectionRequest[]
} {
  return {
    datasets: Array.from(datasetMetadatas.values()),
    pendingRequests: getPendingCorrectionRequests(),
  }
}

/**
 * Validate a correction request payload.
 *
 * @param request The correction request to validate
 * @returns Array of validation error messages (empty if valid)
 */
export function validateCorrectionRequest(request: unknown): string[] {
  const errors: string[] = []

  if (!request || typeof request !== 'object') {
    errors.push('Correction request must be an object')
    return errors
  }

  const r = request as Record<string, unknown>

  // Validate required fields
  if (typeof r.requestType !== 'string') {
    errors.push('requestType is required and must be a string')
  } else if (!Object.values(CorrectionRequestType).includes(r.requestType as CorrectionRequestType)) {
    errors.push(`Invalid requestType. Must be one of: ${Object.values(CorrectionRequestType).join(', ')}`)
  }

  if (typeof r.severity !== 'string') {
    errors.push('severity is required and must be a string')
  } else if (!Object.values(CorrectionSeverity).includes(r.severity as CorrectionSeverity)) {
    errors.push(`Invalid severity. Must be one of: ${Object.values(CorrectionSeverity).join(', ')}`)
  }

  if (typeof r.description !== 'string' || r.description.trim().length === 0) {
    errors.push('description is required and must be a non-empty string')
  }

  if (typeof r.targetDatasetId !== 'string' || r.targetDatasetId.trim().length === 0) {
    errors.push('targetDatasetId is required and must be a non-empty string')
  }

  // Validate based on request type
  const type = r.requestType as CorrectionRequestType | undefined

  if (type === 'data-error' || type === 'metadata-error') {
    if (typeof r.targetField !== 'string' || r.targetField.trim().length === 0) {
      errors.push('targetField is required for data/metadata error requests')
    }
    if (typeof r.currentValue !== 'string') {
      errors.push('currentValue is required for data/metadata error requests')
    }
    if (typeof r.proposedValue !== 'string') {
      errors.push('proposedValue is required for data/metadata error requests')
    }
  }

  if (type === 'licence-error') {
    if (typeof r.proposedValue !== 'string') {
      errors.push('proposedValue (new licence) is required for licence error requests')
    }
  }

  if (type === 'source-error') {
    if (typeof r.proposedSource !== 'object') {
      errors.push('proposedSource is required for source error requests')
    } else {
      const source = r.proposedSource as Record<string, unknown>
      if (typeof source.sourceUrl !== 'string') {
        errors.push('proposedSource.sourceUrl is required')
      }
      if (typeof source.issuingAuthority !== 'string') {
        errors.push('proposedSource.issuingAuthority is required')
      }
    }
  }

  // Reject sensitive personal information in proposed value
  const sensitivePatterns = [
    /\\b\\d{3}-\\d{2}-\\d{4}\\b/, // SSN pattern
    /\\b\\d{4}[- ]?\\d{4}[- ]?\\d{4}[- ]?\\d{4}\\b/, // Card pattern
    /\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b/i, // Email pattern
    /\\b\\d{3}\\b/, // Aadhaar-like pattern (3 groups)
  ]

  const proposedValue = typeof r.proposedValue === 'string' ? r.proposedValue : ''
  for (const pattern of sensitivePatterns) {
    if (pattern.test(proposedValue)) {
      errors.push('Proposed value contains sensitive personal information (e.g., Aadhaar, PAN, email, phone). Please remove or redact such data.')
      break
    }
  }

  return errors
}

/**
 * Handle empty state - no correction requests found for the given criteria.
 *
 * @param datasetId Dataset ID to check
 * @returns Empty state result
 */
export function getEmptyState(datasetId?: string): {
  message: string
  suggestion: string
} {
  if (datasetId) {
    const dataset = datasetMetadatas.get(datasetId)
    if (!dataset) {
      return {
        message: 'Dataset not found. Please check the dataset ID and try again.',
        suggestion: 'Verify the dataset ID or browse available datasets.',
      }
    }

    const requests = getCorrectionRequestsByDataset(datasetId)
    if (requests.length === 0) {
      return {
        message: 'No correction requests found for this dataset.',
        suggestion: 'Submit a new correction request if you have identified an issue.',
      }
    }

    return {
      message: 'No correction requests match your current view.',
      suggestion: 'Try viewing all datasets or filtering by status.',
    }
  }

  return {
    message: 'No datasets found. Start by submitting a correction request or browsing the dataset catalogue.',
    suggestion: 'Add a new dataset to the catalogue or explore existing datasets.',
  }
}
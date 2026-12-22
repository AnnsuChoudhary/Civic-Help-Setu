// Civic Data Correction Request and Public Dataset Version History Portal
// Feature #3856 | Level 3 Implementation
//
// Data models for structured correction requests, custodian decisions,
// and public version changelog. Enforces data minimisation, preserves
// source provenance, and clearly separates verified facts from user input.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

/**
 * CorrectionRequestType enum classifying the type of correction request.
 */
export type CorrectionRequestType =
  | 'data-error'       | 'metadata-error' | 'licence-error' | 'source-error'
  | 'version-dispute' | 'format-error'   | 'missing-data'  | 'other'

/**
 * CorrectionSeverity enum indicating the severity of the data error.
 */
export type CorrectionSeverity = 'low' | 'medium' | 'high' | 'critical'

/**
 * CorrectionStatus enum tracking the lifecycle of a correction request.
 */
export type CorrectionStatus =
  | 'submitted'        | 'under-review'   | 'custodian-decided' | 'published'
  | 'rejected'         | 'withdrawn'      | 'expired'

/**
 * SourceProvenance records where information came from, with verification metadata.
 * Used to preserve source provenance across version changes.
 */
export type SourceProvenance = {
  /** Unique identifier for the provenance record */
  id: string
  /** Canonical source URL */
  sourceUrl: string
  /** Issuing authority/organisation */
  issuingAuthority: string
  /** Publication date of the original source */
  publishedAt: string
  /** Last verification date of this data */
  lastVerified: string
  /** Verification status */
  verificationStatus: VerificationStatus
  /** Whether the source is official government */
  isOfficial: boolean
  /** Version of the data at time of verification */
  dataVersion: string
  /** Verification evidence record */
  verificationEvidence?: VerificationEvidence
}

/**
 * VerificationEvidence model recording who verified the data and when.
 * Used for audit trails and revalidation workflows.
 */
export type VerificationEvidence = {
  /** Who performed the verification */
  verifiedBy: 'system' | 'human' | 'auto'
  /** When the verification was performed */
  at: string
  /** Notes from the verifier */
  notes: string
  /** Version of the data at time of verification */
  dataVersion: string
  /** Any conditions or limitations noted during verification */
  conditions?: string
}

/**
 * VerificationStatus enum for tracking the verification state.
 */
export type VerificationStatus = 'verified' | 'unverified' | 'expired' | 'disputed'

/**
 * VersionChangelogEntry entry in the public version history changelog.
 * Records every change made to a dataset, including who made it and why.
 */
export type VersionChangelogEntry = {
  /** Version identifier */
  version: string
  /** When this version was created */
  createdAt: string
  /** Who created this version */
  createdBy: 'system' | 'human' | 'auto' | 'correction-request'
  /** Description of changes made */
  changes: string
  /** Summary of what data changed */
  dataSummary: string
  /** Whether changes were custodian-approved */
  isCustodianApproved: boolean
  /** Reference to related correction request (if any) */
  relatedCorrectionRequestId?: string
}

/**
 * DatasetVersion represents a specific version of a dataset.
 * Each dataset has a version history that is publicly visible.
 */
export type DatasetVersion = {
  /** Unique version identifier */
  version: string
  /** When this version was created */
  createdAt: string
  /** Who created this version (role) */
  createdBy: 'dataset-owner' | 'custodian' | 'system' | 'correction-request'
  /** Changes described */
  changes: string
  /** Summary of data changes */
  dataSummary: string
  /** Whether this is the current active version */
  isCurrent: boolean
  /** Related correction request that triggered this version */
  relatedCorrectionRequestId?: string
  /** Source provenance for this version */
  sourceProvenance: SourceProvenance
  /** Link to previous version (for change tracking) */
  previousVersion?: string
}

/**
 * CorrectionRequest represents a user-submitted structured correction request.
 * Users can request corrections to dataset metadata, data values, or licence information.
 */
export type CorrectionRequest = {
  /** Unique identifier for the correction request */
  id: string
  /** Type of correction being requested */
  requestType: CorrectionRequestType
  /** Severity of the issue */
  severity: CorrectionSeverity
  /** Current status of the request */
  status: CorrectionStatus
  /** Description of the issue/error */
  description: string
  /** Path or identifier of the dataset/record being corrected */
  targetDatasetId: string
  /** Specific field or data point affected */
  targetField?: string
  /** Current value (as stored in the dataset) */
  currentValue?: string
  /** Proposed corrected value */
  proposedValue?: string
  /** Source providing the corrected value (if different from dataset source) */
  proposedSource?: SourceProvenance
  /** User-provided context or explanation */
  userContext?: string
  /** Timestamp when the request was submitted */
  submittedAt: string
  /** Optional: custodian reviewer assigned */
  reviewerId?: string
  /** Optional: reviewer decision notes */
  reviewerNotes?: string
  /** Optional: date of custodian decision */
  decisionDate?: string
  /** Optional: new version created if decision was 'published' */
  newVersionId?: string
  /** Status tracking metadata */
  metadata: {
    /** Number of times the request has been reviewed */
    reviewCount: number
    /** Whether the user has been notified of status changes */
    userNotified: boolean
    /** Last status change timestamp */
    lastStatusChange: string
  }
}

/**
 * CustodianDecision represents a reviewer/custodian decision on a correction request.
 */
export type CustodianDecision = {
  /** Unique identifier for the decision */
  id: string
  /** The correction request being decided */
  correctionRequestId: string
  /** The decision made */
  decision: 'approve' | 'reject' | 'request-changes'
  /** Notes from the custodian/reviewer */
  notes: string
  /** Date the decision was made */
  decisionDate: string
  /** New version ID if decision was to publish a correction */
  newVersionId?: string
  /** Whether the decision is publicly visible */
  isPublic: boolean
  /** Whether the decision triggers a new dataset version */
  triggersVersion: boolean
}

/**
 * DatasetMetadata represents the metadata of a dataset in the catalogue.
 * Includes provenance, versioning, and licence information.
 */
export type DatasetMetadata = {
  /** Unique dataset identifier */
  datasetId: string
  /** Dataset title/name */
  title: string
  /** Dataset description */
  description: string
  /** Dataset licence information */
  licence: string
  /** Current active version */
  currentVersion: string
  /** List of all published versions */
  versionHistory: Array<DatasetVersion>
  /** List of open correction requests */
  openCorrectionRequests: Array<CorrectionRequest>
  /** Source provenance for the dataset */
  sourceProvenance: SourceProvenance
  /** Last verified date */
  lastVerified: string
  /** Verification status */
  verificationStatus: VerificationStatus
  /** Whether the dataset is publicly visible */
  isPublic: boolean
  /** Tags/categories for the dataset */
  tags: Array<string>
  /** Contact information for dataset owner (minimised - only public contact) */
  ownerContact: {
    /** Public name or identifier */
    name: string
    /** Public email only */
    email: string
  }
}

/**
 * CorrectionStatistics provides statistics about correction requests for a dataset.
 */
export type CorrectionStatistics = {
  /** Total number of correction requests submitted */
  totalRequests: number
  /** Number of pending review */
  pendingReview: number
  /** Number approved and published */
  published: number
  /** Number rejected */
  rejected: number
  /** Average resolution time in days */
  averageResolutionDays: number
  /** Breakdown by severity */
  bySeverity: Record<CorrectionSeverity, number>
  /** Breakdown by status */
  byStatus: Record<CorrectionStatus, number>
}
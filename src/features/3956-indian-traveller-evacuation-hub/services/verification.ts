//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Freshness monitoring, version history, reviewer notes, user correction reports,
// and expiry/revalidation workflows.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type {
  Service,
  Source,
  VerificationStatus,
  VerificationEvidence,
  UncertaintyLabel,
  EmergencyInfoPriority,
  WorkflowState,
  ConflictDisputeRecord,
} from '../models'

// In-memory storage for dispute reports (would be persisted in a real database)
const disputeReports: ConflictDisputeRecord[] = []

// Version counter for tracking data version changes
let dataVersionCounter = 0

/**
 * Freshness monitoring: Check if a service or source has expired or needs revalidation.
 *
 * @param item The service or source to check
 * @returns Freshness status and whether revalidation is needed
 */
export function checkFreshness(item: { lastVerified: string; expiryDate?: string }): {
  isExpired: boolean
  daysSinceLastVerified: number
  daysUntilExpiry?: number
  needsRevalidation: boolean
} {
  const lastVerified = new Date(item.lastVerified).getTime()
  const now = new Date().getTime()
  const daysSinceLastVerified = Math.floor((now - lastVerified) / (1000 * 60 * 60 * 24))

  let needsRevalidation = false
  let isExpired = false
  let daysUntilExpiry: number | undefined

  if (item.expiryDate) {
    const expiry = new Date(item.expiryDate).getTime()
    daysUntilExpiry = Math.floor((expiry - now) / (1000 * 60 * 60 * 24))

    if (daysUntilExpiry <= 0) {
      isExpired = true
      needsRevalidation = true
    } else if (daysUntilExpiry <= 30) {
      // Within 30 days of expiry - mark for revalidation
      needsRevalidation = true
    }
  } else {
    // No expiry date - check if last verified was more than 90 days ago
    if (daysSinceLastVerified > 90) {
      needsRevalidation = true
    }
  }

  return {
    isExpired,
    daysSinceLastVerified,
    daysUntilExpiry,
    needsRevalidation,
  }
}

/**
 * Version history entry for tracking changes to a service or source.
 */
export type VersionHistoryEntry = {
  /** Version identifier */
  version: string
  /** When this version was created */
  createdAt: string
  /** Who created this version */
  createdBy: 'system' | 'human' | 'auto'
  /** Changes described */
  changes: string
  /** Data snapshot or summary */
  dataSummary: string
}

/**
 * Get the current version of a service or source, including version history.
 *
 * @param item The service or source to get version info for
 * @returns Version history and current version
 */
export function getVersionHistory(
  item: Service | Source
): {
  currentVersion: VersionHistoryEntry
  history: VersionHistoryEntry[]
} {
  dataVersionCounter++
  const currentVersion: VersionHistoryEntry = {
    version: `v${dataVersionCounter}`,
    createdAt: new Date().toISOString(),
    createdBy: 'system',
    changes: 'Version incremented as part of freshness check',
    dataSummary: `Service/Source: ${item.name || item.title}, last verified: ${item.lastVerified}`,
  }

  // Build history from existing entries plus current
  const history: VersionHistoryEntry[] = [
    // Include any existing verification evidence as history entries
    ...(item.verificationEvidence
      ? [{ version: 'v0', createdAt: item.verificationEvidence.at, createdBy: item.verificationEvidence.verifiedBy, changes: 'Initial verification', dataSummary: 'Initial data load' }]
      : []),
    currentVersion,
  ]

  return { currentVersion, history }
}

/**
 * Update the verification evidence for a service or source.
 * Records who verified, when, and what notes were added.
 *
 * @param item The service or source to update
 * @param verifiedBy Who performed the verification
 * @param notes Notes from the verifier
 * @returns Updated item with new verification evidence
 */
export function updateVerificationEvidence(
  item: { verificationEvidence?: VerificationEvidence; lastVerified: string },
  verifiedBy: 'system' | 'human' | 'auto',
  notes: string
): {
  item: { verificationEvidence: VerificationEvidence; lastVerified: string }
  versionEntry: VersionHistoryEntry
} {
  const versionEntry: VersionHistoryEntry = {
    version: `v${++dataVersionCounter}`,
    createdAt: new Date().toISOString(),
    createdBy: verifiedBy,
    changes: notes,
    dataSummary: `Verification updated for ${item.lastVerified}`,
  }

  const verificationEvidence: VerificationEvidence = {
    verifiedBy,
    at: new Date().toISOString(),
    notes,
    dataVersion: `v${dataVersionCounter}`,
    conditions: item.verificationEvidence?.conditions,
  }

  return {
    item: {
      ...item,
      verificationEvidence,
      lastVerified: new Date().toISOString(),
    },
    versionEntry,
  }
}

/**
 * Record a user dispute/report of an incorrect or unsafe listing.
 * Users can report incorrect or unsafe listings for review.
 *
 * @param targetId The service or source ID being disputed
 * @param reason Reason for the dispute
 * @param details Optional additional details
 * @returns The created dispute record
 */
export function reportDispute(
  targetId: string,
  reason: string,
  details?: string
): ConflictDisputeRecord {
  const disputeId = `dispute-${Date.now()}`
  const disputeRecord: ConflictDisputeRecord = {
    id: disputeId,
    targetId,
    reason,
    details,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewer: undefined,
    resolutionNotes: undefined,
  }

  disputeReports.push(disputeRecord)
  return disputeRecord
}

/**
 * Get all pending dispute reports for review.
 *
 * @returns Array of pending dispute records
 */
export function getPendingDisputes(): ConflictDisputeRecord[] {
  return disputeReports.filter((d) => d.status === 'pending')
}

/**
 * Resolve a dispute report with reviewer notes.
 *
 * @param disputeId The dispute ID to resolve
 * @param resolutionNotes Notes from the reviewer
 * @param newStatus The new status ('resolved' or 'rejected')
 * @returns The updated dispute record
 */
export function resolveDispute(
  disputeId: string,
  resolutionNotes: string,
  newStatus: 'resolved' | 'rejected'
): ConflictDisputeRecord | undefined {
  const dispute = disputeReports.find((d) => d.id === disputeId)
  if (!dispute) return undefined

  dispute.status = newStatus
  dispute.resolutionNotes = resolutionNotes
  dispute.reviewer = 'human-reviewer' // In production, this would be the actual reviewer

  return dispute
}

/**
 * Get dispute report by ID.
 *
 * @param disputeId The dispute ID
 * @returns The dispute record or undefined
 */
export function getDisputeById(disputeId: string): ConflictDisputeRecord | undefined {
  return disputeReports.find((d) => d.id === disputeId)
}

/**
 * Apply uncertainty label based on verification status and freshness.
 *
 * @param service The service to determine uncertainty for
 * @returns The uncertainty label
 */
export function determineUncertaintyLabel(service: Service): UncertaintyLabel {
  // If explicitly set, respect it
  if (service.uncertaintyLabel) {
    return service.uncertaintyLabel
  }

  // Check freshness
  const freshness = checkFreshness({
    lastVerified: service.lastVerified,
    expiryDate: service.expiryDate,
  })

  // Check verification status
  const status = service.verificationStatus

  // Determine label based on status and freshness
  if (status === 'expired') {
    return 'outdated'
  }

  if (status === 'disputed') {
    return 'unknown'
  }

  if (status === 'unverified') {
    return 'community-submitted'
  }

  // verified status with freshness checks
  if (freshness.isExpired) {
    return 'outdated'
  }

  if (freshness.needsRevalidation && freshness.daysSinceLastVerified > 180) {
    return 'pending-verification'
  }

  if (freshness.daysSinceLastVerified > 365) {
    return 'outdated'
  }

  if (freshness.daysSinceLastVerified > 90) {
    return 'pending-verification'
  }

  // Recently verified and within acceptable period
  return 'high'
}

/**
 * Update the workflow state of a service or user plan.
 *
 * @param currentState Current workflow state
 * @param action The action to perform (e.g., 'expire', 'revalidate', 'retire')
 * @returns The new workflow state
 */
export function updateWorkflowState(currentState: WorkflowState, action: 'expire' | 'revalidate' | 'retire'): WorkflowState {
  const stateTransitions: Record<WorkflowState, Record<'expire' | 'revalidate' | 'retire', WorkflowState>> = {
    draft: {
      expire: 'expired',
      revalidate: 'active',
      retire: 'retired',
    },
    active: {
      expire: 'expired',
      revalidate: 'under-review', // Trigger revalidation workflow
      retire: 'retired',
    },
    underReview: {
      expire: 'expired',
      revalidate: 'active',
      retire: 'retired',
    },
    expired: {
      expire: 'expired',
      revalidate: 'under-review',
      retire: 'retired',
    },
    revalidating: {
      expire: 'expired',
      revalidate: 'active',
      retire: 'retired',
    },
    retired: {
      expire: 'retired',
      revalidate: 'retired',
      retire: 'retired',
    },
  }

  const transitions = stateTransitions[currentState]
  if (!transitions) return currentState
  return transitions[action] || currentState
}

/**
 * Prioritise emergency information based on risk and source backing.
 *
 * @param service The service to prioritise
 * @param city The city location
 * @returns Emergency info priority level
 */
export function prioritiseEmergencyInfo(
  service: Service,
  city: City | undefined
): EmergencyInfoPriority {
  // Critical: conflict-affected areas, high-risk disasters
  if (service.uncertaintyLabel === 'unknown' || service.uncertaintyLabel === 'low') {
    return 'critical'
  }

  // High priority for high-risk cities or official sources
  if (service.uncertaintyLabel === 'high' || service.isOfficial) {
    const priority = getEmergencyPriority(city)
    if (priority === 'critical') return 'critical'
    if (priority === 'high') return 'high'
  }

  // Medium priority for verified but less urgent services
  return 'medium'
}

// Export the in-memory storage for testing/inspection
export { disputeReports }
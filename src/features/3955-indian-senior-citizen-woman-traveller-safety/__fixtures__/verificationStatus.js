//
// Verification status types for the Indian Senior Citizen and Woman Traveller
// Safety Planning Workspace directory entries.
//
// - verified: Source has been validated against official primary source
// - pending: Awaiting initial verification
// - expired: Last verification date has passed
// - disputed: User or reviewer has flagged as incorrect or unsafe
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3955
//

/**
 * Verification status labels for UI display.
 */
export const VERIFICATION_STATUS_LABELS = Object.freeze({
  verified: 'Verified',
  pending: 'Awaiting verification',
  expired: 'Expired',
  disputed: 'Disputed',
})

/**
 * Verification status badge classes for CSS styling.
 */
export const VERIFICATION_STATUS_BADGE_CLASSES = Object.freeze({
  verified: 'verified',
  pending: 'pending',
  expired: 'danger',
  disputed: 'warning',
})

/**
 * Freshness/monitoring thresholds for source verification.
 * Sources stale beyond this many days trigger revalidation workflow.
 */
export const STALE_SOURCE_MAX_AGE_DAYS = 180

/**
 * Expiry thresholds for service status.
 * Services expired beyond this period require revalidation.
 */
export const SERVICE_EXPIRY_MAX_AGE_DAYS = 365

/**
 * Workflow state constants and transition logic.
 *
 * The workflow tracks the lifecycle of a directory entry from creation
 * through verification, potential dispute, and revalidation.
 *
 * States:
 * - draft: Initial creation, not yet submitted for review
 * - under_review: Under moderator/ reviewer examination
 * - verified: Passed verification, active in directory
 * - expired: Verification period has lapsed
 * - disputed: Flagged by user or reviewer as incorrect/unsafe
 * - revalidating: Active re-verification in progress
 * - retired: Permanently retired from directory
 */
export const WORKFLOW_STATES = Object.freeze({
  draft: 'draft',
  under_review: 'under_review',
  verified: 'verified',
  expired: 'expired',
  disputed: 'disputed',
  revalidating: 'revalidating',
  retired: 'retired',
})

/**
 * Workflow transition helpers.
 */
export const WORKFLOW_STATE_TRANSITIONS = {
  [WORKFLOW_STATES.draft]: new Set([WORKFLOW_STATES.under_review, WORKFLOW_STATES.expired]),
  [WORKFLOW_STATES.under_review]: new Set([WORKFLOW_STATES.verified, WORKFLOW_STATES.disputed, WORKFLOW_STATES.expired]),
  [WORKFLOW_STATES.verified]: new Set([WORKFLOW_STATES.expired, WORKFLOW_STATES.revalidating]),
  [WORKFLOW_STATES.expired]: new Set([WORKFLOW_STATES.revalidating]),
  [WORKFLOW_STATES.disputed]: new Set([WORKFLOW_STATES.under_review]),
  [WORKFLOW_STATES.revalidating]: new Set([WORKFLOW_STATES.verified, WORKFLOW_STATES.expired]),
  [WORKFLOW_STATES.retired]: new Set(), // terminal state
}

/**
 * Checks if a workflow state transition is valid.
 */
export const isValidTransition = (from, to) => {
  return WORKFLOW_STATE_TRANSITIONS[from]?.has(to) || false
}

/**
 * Expiry/revalidation logic for directory entries.
 *
 * Determines if an entry requires revalidation based on:
 * - How long ago it was last verified
 * - Whether it's marked as expired
 * - User dispute status
 */
export const checkNeedsRevalidation = (entry, referenceDate = new Date()) => {
  if (!entry.lastVerified) {
    return { needsRevalidation: true, reason: 'no_verification_history' }
  }

  const lastVerifiedDate = new Date(entry.lastVerified)
  const ageInDays = (referenceDate - lastVerifiedDate) / (1000 * 60 * 60 * 24)

  if (ageInDays > SERVICE_EXPIRY_MAX_AGE_DAYS) {
    return { needsRevalidation: true, reason: 'expired_verification', ageInDays: Math.round(ageInDays) }
  }

  if (entry.verificationStatus === 'expired') {
    return { needsRevalidation: true, reason: 'status_expired' }
  }

  if (entry.verificationStatus === 'disputed') {
    return { needsRevalidation: true, reason: 'user_disputed' }
  }

  return { needsRevalidation: false, reason: 'current', ageInDays: Math.round(ageInDays) }
}

/**
 * Generates a plain-language explanation for the verification status of a directory entry.
 *
 * @param entry - The directory entry (service or organisation)
 * @returns Human-readable explanation suitable for UI display
 */
export const generateVerificationExplanation = (entry) => {
  const { verificationStatus, lastVerified, serviceStatus } = entry

  if (verificationStatus === 'verified' && serviceStatus === 'active') {
    if (lastVerified) {
      return `Last verified on ${new Date(lastVerified).toLocaleDateString()}.`
    }
    return 'Verified source.'
  }

  if (verificationStatus === 'pending') {
    return 'This entry is awaiting verification. Details may be updated pending review.'
  }

  if (verificationStatus === 'expired') {
    return 'Verification has expired. The listing is retained for historical reference but may not be current.'
  }

  if (verificationStatus === 'disputed') {
    return 'This listing has been flagged for review. It is undergoing moderator assessment.'
  }

  return 'Verification status unknown. Please check official sources for latest information.'
}
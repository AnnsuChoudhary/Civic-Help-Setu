/**
 * Support service types for the Overseas Indian Community Directory.
 *
 * Distinguishes:
 * - 'government': Official Indian government services abroad
 * - 'community': Diaspora community organisations
 * - 'private': Private entities (listed with disclaimer)
 * - 'shelter': Emergency shelters and safe houses
 * - 'legal': Legal aid and assistance
 * - 'student': Student groups and support
 * - 'language': Language and cultural support
 *
 * Each service records:
 * - issuingAuthority: The organisation providing the service
 * - verificationStatus: verified | pending | expired | disputed
 * - lastVerified: Date of last source verification
 * - officialSourceUrl: Canonical primary source
 * - isOfficial: Distinguishes government from community/private
 */
export const SUPPORT_SERVICE_TYPES = Object.freeze([
  'government',
  'community',
  'private',
  'shelter',
  'legal',
  'student',
  'language',
])

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'pending',
  'expired',
  'disputed',
])

export const SERVICE_STATUSES = Object.freeze([
  'active',
  'expired',
  'paused',
  'unavailable',
  'awaiting_verification',
])

/**
 * Service origin distinction - government vs community vs private
 */
export const SERVICE_ORIGIN = Object.freeze({
  government: 'Official Indian Government Service',
  community: 'Diaspora Community Organisation',
  private: 'Private Entity',
  shelter: 'Emergency Shelter',
  legal: 'Legal Aid Service',
  student: 'Student Support Group',
  language: 'Language/Cultural Support',
})

/**
 * Represents a single support service entry in the directory.
 */
export const makeService = ({
  id,
  type,
  title,
  description,
  authorityId,
  origin,
  isOfficial,
  issuingAuthority,
  officialSourceUrl,
  lastVerified,
  verificationStatus,
  serviceStatus,
  jurisdiction, // { country, city? }
  phone,
  email,
  website,
  languageSupport,
  conflictOfInterestDisclosure,
  antiScamSafeguards,
  expiryDate,
  version,
  reviewerNotes,
  sourceCitations,
}) => ({
  id,
  type,
  title,
  description,
  authorityId,
  origin,
  isOfficial,
  issuingAuthority,
  officialSourceUrl,
  lastVerified: lastVerified || null,
  verificationStatus: verificationStatus || 'pending',
  serviceStatus: serviceStatus || 'awaiting_verification',
  jurisdiction,
  phone,
  email,
  website,
  languageSupport,
  conflictOfInterestDisclosure,
  antiScamSafeguards,
  expiryDate: expiryDate || null,
  version: version || 1,
  reviewerNotes: reviewerNotes || [],
  sourceCitations: sourceCitations || [],
})

/**
 * Represents a source citation for service verification.
 */
export const makeSource = ({
  id,
  url,
  title,
  issuingAuthority,
  lastVerified,
  verificationStatus,
  notes,
}) => ({
  id,
  url,
  title,
  issuingAuthority,
  lastVerified: lastVerified || null,
  verificationStatus: verificationStatus || 'pending',
  notes,
})

/**
 * Represents an organisation in the directory (community group, NGO, etc.)
 */
export const makeOrganisation = ({
  id,
  name,
  type, // 'community' | 'ngo' | 'cultural' | 'student_group' | 'language_group'
  origin, // 'community' | 'private'
  isOfficial,
  description,
  website,
  contactPhone,
  contactEmail,
  jurisdiction, // { country, city? }
  foundingDate,
  missionStatement,
  verificationStatus,
  lastVerified,
  officialSourceUrl,
  reviewerNotes,
  sourceCitations,
  conflictOfInterestDisclosure,
}) => ({
  id,
  name,
  type,
  origin,
  isOfficial,
  description,
  website,
  contactPhone,
  contactEmail,
  jurisdiction,
  foundingDate,
  missionStatement,
  verificationStatus: verificationStatus || 'pending',
  lastVerified: lastVerified || null,
  officialSourceUrl,
  reviewerNotes: reviewerNotes || [],
  sourceCitations: sourceCitations || [],
  conflictOfInterestDisclosure,
})

/**
 * Represents a workflow state for service review and revalidation.
 */
export const WORKFLOW_STATES = Object.freeze({
  draft: 'draft',
  under_review: 'under_review',
  verified: 'verified',
  expired: 'expired',
  disputed: 'disputed',
  revalidating: 'revalidating',
})

/**
 * Workflow transition helpers.
 */
export const canTransitionTo = (from, to) => {
  const transitions = {
    [WORKFLOW_STATES.draft]: [WORKFLOW_STATES.under_review, WORKFLOW_STATES.expired],
    [WORKFLOW_STATES.under_review]: [WORKFLOW_STATES.verified, WORKFLOW_STATES.disputed, WORKFLOW_STATES.expired],
    [WORKFLOW_STATES.verified]: [WORKFLOW_STATES.expired, WORKFLOW_STATES.revalidating],
    [WORKFLOW_STATES.expired]: [WORKFLOW_STATES.revalidating],
    [WORKFLOW_STATES.disputed]: [WORKFLOW_STATES.under_review],
    [WORKFLOW_STATES.revalidating]: [WORKFLOW_STATES.verified, WORKFLOW_STATES.expired],
  }
  return transitions[from]?.includes(to) || false
}
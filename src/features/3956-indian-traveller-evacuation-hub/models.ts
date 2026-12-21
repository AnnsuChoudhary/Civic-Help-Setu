//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Typed models and data structures for the hub.
//
// NOTE: These models enforce data minimisation, verify only official primary
// sources, and never present invented contacts or unverified claims as official.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

/**
 * Country model representing a country with its metadata.
 * Used for location-aware routing and unsupported-country handling.
 */
export type Country = {
  /** ISO 3166-1 alpha-2 country code (e.g., 'IN', 'US', 'CA') */
  code: string
  /** Official country name */
  name: string
  /** Official/local names in local script(s) */
  localNames?: Array<{ language: string; name: string }>
  /** Whether the country is supported for evacuation information */
  isSupported: boolean
  /** Default fallback city when location is unknown */
  defaultCity?: string
}

/**
 * City model representing a city or region within a country.
 * Used for location-aware routing and service filtering.
 */
export type City = {
  /** Unique identifier for the city */
  id: string
  /** Official city name */
  name: string
  /** Country code this city belongs to */
  countryCode: string
  /** Whether evacuation information is available for this city */
  hasEvacuationInfo: boolean
  /** Priority level for high-risk areas (1-5) */
  riskPriority?: number
  /** List of relevant disaster types for this area */
  relevantDisasters?: Array<'earthquake' | 'flood' | 'cyclone' | 'fire' | 'chemical' | 'conflict' | 'other'>
}

/**
 * Authority model representing a government authority or agency.
 * Distinguishes official government services from community/private organisations.
 */
export type Authority = {
  /** Unique identifier for the authority */
  id: string
  /** Official name of the authority */
  name: string
  /** Type of authority: 'government', 'mission', 'embassy', 'consulate', 'local' */
  type: 'government' | 'mission' | 'embassy' | 'consulate' | 'local' | 'regional'
  /** Country this authority operates in */
  countryCode: string
  /** Official website/URL */
  url?: string
  /** Department/division within the authority */
  department?: string
  /** Contact phone (public only, no emergency-only numbers) */
  phone?: string
  /** Email address (public only) */
  email?: string
  /** Last verification date of this authority's data */
  lastVerified: string
  /** Verification status */
  verificationStatus: VerificationStatus
  /** Canonical source URL */
  sourceUrl: string
}

/**
 * ServiceType enum for categorising services.
 */
export type ServiceType =
  | 'embassy'
  | 'consulate'
  | 'helpline'
  | 'shelter'
  | 'evacuationRoute'
  | 'transport'
  | 'medical'
  | 'security'
  | 'other'

/**
 * ServiceCategory enum for grouping services.
 */
export type ServiceCategory =
  | 'government'
  | 'community'
  | 'private'
  | 'ngo'
  | 'military'

/**
 * Service model representing a service type (e.g., embassy, helpline, shelter).
 * Distinguishes official government services from community and private organisations.
 */
export type Service = {
  /** Unique identifier for the service */
  id: string
  /** Service name/title */
  name: string
  /** Type of service */
  type: ServiceType
  /** Category of service (evacuation, helpline, shelter, etc.) */
  category: ServiceCategory
  /** Associated authority providing this service */
  authorityId: string
  /** Whether this is an official government service */
  isOfficial: boolean
  /** Location(s) where this service is available */
  availableIn: Array<City['id']>
  /** Description of the service */
  description: string
  /** Official source URL for this service */
  sourceUrl: string
  /** Last verification date */
  lastVerified: string
  /** Verification status */
  verificationStatus: VerificationStatus
  /** Expiry date after which the information needs revalidation */
  expiryDate?: string
  /** Uncertainty label for the service information */
  uncertaintyLabel?: UncertaintyLabel
}

/**
 * Source model representing a primary source with issuing authority and verification metadata.
 * All sources must be official primary sources with canonical URLs.
 */
export type Source = {
  /** Unique identifier for the source */
  id: string
  /** Title/name of the source */
  title: string
  /** Issuing authority/organisation */
  issuingAuthority: string
  /** Canonical URL */
  url: string
  /** Publication date */
  publishedAt: string
  /** Last verification date */
  lastVerified: string
  /** Verification status */
  verificationStatus: VerificationStatus
  /** Whether the source is official government */
  isOfficial: boolean
  /** Directory verification evidence record */
  verificationEvidence?: VerificationEvidence
}

/**
 * VerificationStatus enum for tracking the verification state of sources and services.
 */
export type VerificationStatus = 'verified' | 'unverified' | 'expired' | 'disputed'

/**
 * VerificationEvidence model recording directory verification evidence.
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
 * UncertaintyLabel enum for marking the confidence level of service information.
 */
export type UncertaintyLabel =
  | 'high'      | 'official-source' | 'recently-verified'
  | 'medium'    | 'pending-verification'
  | 'low'       | 'outdated' | 'community-submitted'
  | 'unknown'

/**
 * WorkflowState enum tracking the lifecycle of a service listing or user plan.
 */
export type WorkflowState =
  | 'draft'       | 'under-review' | 'active'
  | 'expired'     | 'revalidating' | 'retired'

/**
 * UserPlan model representing a user's personal safety/evacuation plan.
 * Users control whether and with whom any personal plan is shared.
 */
export type UserPlan = {
  /** Unique identifier for the plan */
  id: string
  /** Title/description given by the user */
  title: string
  /** Associated service IDs */
  serviceIds: Array<string>
  /** Associated city/location IDs */
  locationIds: Array<string>
  /** Created timestamp */
  createdAt: string
  /** Last modified timestamp */
  lastModified: string
  /** Whether the plan is shared with anyone */
  isShared: boolean
  /** With whom the plan is shared (if shared) */
  sharedWith?: Array<'self' | 'family' | 'trusted-contact' | 'embassy'>
  /** Workflow state */
  state: WorkflowState
  /** Reviewer notes (if under review) */
  reviewerNotes?: string
  /** Expiry timestamp for the plan */
  expiresAt?: string
}

/**
 * LocationMatchingResult result of matching a user-provided location against known cities.
 * Handles unknown-location and unsupported-country scenarios.
 */
export type LocationMatchingResult = {
  /** The matched city ID, or null if no match */
  cityId: string | null
  /** The country code, or null if unknown */
  countryCode: string | null
  /** Whether the location is unknown */
  isUnknown: boolean
  /** Whether the country is unsupported */
  isUnsupported: boolean
  /** Suggested fallback city (if any) */
  fallbackCity?: City
  /** Message describing the matching result */
  message: string
}

/**
 * EmergencyInfoPriority result for prioritising high-risk emergency information.
 */
export type EmergencyInfoPriority = 'critical' | 'high' | 'medium' | 'low'

/**
 * ConflictDisputeRecord records user reports of incorrect or unsafe listings.
 * Users can report incorrect or unsafe listings for review.
 */
export type ConflictDisputeRecord = {
  /** Unique identifier for the dispute report */
  id: string
  /** The service or source being disputed */
  targetId: string
  /** Reason for the dispute */
  reason: string
  /** Details provided by the user */
  details?: string
  /** Status of the dispute */
  status: 'pending' | 'under-review' | 'resolved' | 'rejected'
  /** Created timestamp */
  createdAt: string
  /** Assigned reviewer (if any) */
  reviewer?: string
  /** Resolution notes */
  resolutionNotes?: string
}
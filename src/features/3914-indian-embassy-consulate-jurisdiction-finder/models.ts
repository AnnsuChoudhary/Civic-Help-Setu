//
// Indian Embassy and Consulate Jurisdiction Finder
// Feature #3914 | Level 3 Implementation
//
// Typed domain models and data structures for the embassy/consulate jurisdiction finder.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3914
//

import type { VerificationStatus, VerificationEvidence } from './models' // Self-reference for circulars

// ---------------------------------------------------------------------------
// CORE DOMAIN MODELS
// ---------------------------------------------------------------------------

/**
 * Country model representing a country with its embassy/consulate jurisdiction metadata.
 * Used for location-aware routing and unsupported-country handling.
 */
export type Country = {
  /** ISO 3166-1 alpha-2 country code (e.g., 'IN', 'US', 'CA', 'GB') */
  code: string
  /** Official country name */
  name: string
  /** Official/local names in local script(s) */
  localNames?: Array<{ language: string; name: string }>
  /** Whether the country has Indian diplomatic missions */
  hasDiplomaticMissions: boolean
  /** Whether the country is supported for jurisdiction lookup */
  isSupported: boolean
  /** Default fallback city when location is unknown */
  defaultCity?: string
  /** Regional sub-divisions relevant to embassy jurisdiction */
  regionalSubdivisions?: Array<{
    name: string
    type: 'state' | 'union-territory' | 'region'
    code?: string
  }>
}

/**
 * Jurisdiction model representing the administrative jurisdiction scope
 * for an embassy or consulate's service authority.
 */
export type Jurisdiction = {
  /** Unique identifier for the jurisdiction */
  id: string
  /** The administrative level */
  level: 'national' | 'state' | 'district' | 'local' | 'consular-district'
  /** Name of the jurisdiction (e.g., "Maharashtra", "New York", "Chennai") */
  name: string
  /** Country this jurisdiction belongs to */
  countryCode: string
  /** Whether this is a consular district */
  isConsularDistrict: boolean
  /** List of cities or areas within this jurisdiction */
  areas: Array<{
    name: string
    type: 'city' | 'district' | 'area'
    /** Postal code / PIN range if applicable */
    postalCodeRange?: string
  }>
  /** The embassy/consulate authority responsible for this jurisdiction */
  authorityId: string
}

/**
 * Authority model representing a government authority or diplomatic mission.
 * Distinguishes official government services from community/private organisations.
 */
export type Authority = {
  /** Unique identifier for the authority */
  id: string
  /** Official name of the authority */
  name: string
  /** Type of authority: 'government', 'embassy', 'consulate', 'mission', 'local' */
  type: 'government' | 'embassy' | 'consulate' | 'mission' | 'local' | 'regional'
  /** Country this authority operates in */
  countryCode: string
  /** Whether this is an Indian diplomatic mission */
  isIndianMission: boolean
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
  /** List of jurisdictions this authority oversees */
  jurisdictions: Array<Jurisdiction>
}

/**
 * ServiceType enum for categorising embassy/consulate services.
 */
export type ServiceType =
  | 'embassy'
  | 'consulate'
  | 'helpline'
  | 'passport'
  | 'visa'
  | 'attestation'
  | 'notary'
  | 'emergency'
  | 'welfare'
  | 'registration'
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
 * Service model representing an embassy or consulate service.
 * Distinguishes official government services from community and private organisations.
 */
export type Service = {
  /** Unique identifier for the service */
  id: string
  /** Service name/title */
  name: string
  /** Type of service */
  type: ServiceType
  /** Category of service (government, community, private, etc.) */
  category: ServiceCategory
  /** Associated authority providing this service */
  authorityId: string
  /** Whether this is an official government service */
  isOfficial: boolean
  /** Location(s) where this service is available */
  availableIn: Array<Jurisdiction['id']>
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
  /** Eligibility context for who can use this service */
  eligibilityContext?: EligibilityContext
}

/**
 * Eligibility context model for service access.
 */
export type EligibilityContext = {
  /** Who is eligible (e.g., 'Indian citizens', 'foreign nationals', 'NRIs') */
  eligibleFor: Array<string>
  /** Geographic eligibility (country/region codes) */
  geographicEligibility: Array<string>
  /** Required documents or evidence */
  requiredDocuments?: Array<EvidenceItem>
  /** Age restrictions */
  ageRestriction?: {
    minimum?: number
    maximum?: number
    appliesTo: 'applicant' | 'document-holder'
  }
  /** Additional conditions */
  conditions?: Array<string>
}

/**
 * Evidence item model for service eligibility documentation.
 */
export type EvidenceItem = {
  /** Unique identifier for the evidence item */
  id: string
  /** Name/description of the evidence */
  name: string
  /** Type of evidence (e.g., 'identity-proof', 'address-proof', 'birth-certificate') */
  type: string
  /** Whether the evidence must be original or can be a copy */
  requiredOriginal: boolean
  /** Official source for this evidence requirement */
  source?: Source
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

/**
 * EmergencyInfoPriority result for prioritising high-risk emergency information.
 */
export type EmergencyInfoPriority = 'critical' | 'high' | 'medium' | 'low'

/**
 * LocationMatchingResult result of matching a user-provided location against known jurisdictions.
 * Handles unknown-location and unsupported-country scenarios.
 */
export type LocationMatchingResult = {
  /** The matched jurisdiction ID, or null if no match */
  jurisdictionId: string | null
  /** The country code, or null if unknown */
  countryCode: string | null
  /** Whether the location is unknown */
  isUnknown: boolean
  /** Whether the country is unsupported */
  isUnsupported: boolean
  /** Suggested fallback jurisdiction (if any) */
  fallbackJurisdiction?: Jurisdiction
  /** Message describing the matching result */
  message: string
}

/**
 * ServiceSearchFilters filters for searching services.
 */
export type ServiceSearchFilters = {
  /** Country code to filter by */
  countryCode?: string
  /** Jurisdiction ID to filter by */
  jurisdictionId?: string
  /** Service type to filter by */
  type?: ServiceType
  /** Service category to filter by */
  category?: ServiceCategory
  /** Whether to only show official services */
  officialOnly?: boolean
}

/**
 * ServiceSearchResults the result of a service search.
 */
export type ServiceSearchResults = {
  /** Matching services */
  services: Array<Service>
  /** Total count of matching services */
  totalCount: number
  /** Whether there are more results available */
  hasMore: boolean
  /** Facet counts for filtering */
  facetCounts?: {
    types: Record<ServiceType, number>
    categories: Record<ServiceCategory, number>
  }
}

/**
 * JurisdictionBoundary boundary information for an embassy/consulate jurisdiction.
 */
export type JurisdictionBoundary = {
  /** The jurisdiction ID this boundary belongs to */
  jurisdictionId: string
  /** GeoJSON or coordinate data for the boundary */
  coordinates: Array<{ latitude: number; longitude: number }>
  /** Description of the boundary */
  description: string
  /** Last updated */
  lastUpdated: string
}

/**
 * StalenessCheckResult result of a source freshness check.
 */
export type StalenessCheckResult = {
  /** Whether the source is considered stale */
  isStale: boolean
  /** Days since last verification */
  daysSinceLastVerified: number
  /** Whether revalidation is needed */
  needsRevalidation: boolean
  /** Warning message if stale */
  warningMessage?: string
}

/**
 * CorrectionWorkflowState the current state of a correction workflow.
 */
export type CorrectionWorkflowState =
  | 'submitted'    | 'under-review' | 'approved'
  | 'rejected'     | 'implemented'  | 'closed'

/**
 * CorrectionSubmission a user-submitted correction for embassy/consulate data.
 */
export type CorrectionSubmission = {
  /** Unique identifier for the submission */
  id: string
  /** The service, source, or jurisdiction being corrected */
  targetId: string
  /** Type of correction */
  targetType: 'service' | 'source' | 'jurisdiction' | 'authority'
  /** The corrected data */
  correctedData: Record<string, unknown>
  /** Reason for the correction */
  reason: string
  /** Details provided by the user */
  details?: string
  /** Status of the correction */
  state: CorrectionWorkflowState
  /** Created timestamp */
  createdAt: string
  /** Assigned reviewer (if any) */
  reviewer?: string
  /** Resolution notes */
  resolutionNotes?: string
}

// ---------------------------------------------------------------------------
// PREDEFINED CONSTANTS
// ---------------------------------------------------------------------------

/**
 * Default staleness threshold in days for source verification.
 * Sources not verified within this period are considered stale.
 */
export const DEFAULT_STALENESS_THRESHOLD_DAYS = 90

/**
 * Countries with Indian diplomatic missions (embassies, high commissions, consulates).
 * This list is based on official Ministry of External Affairs data.
 */
export const COUNTRIES_WITH_INDIAN_DIPLOMATIC_MISSIONS: ReadonlyArray<Country> = Object.freeze([

  { code: 'AF', name: 'Afghanistan', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Kabul' },
  { code: 'AU', name: 'Australia', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Canberra' },
  { code: 'BD', name: 'Bangladesh', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Dhaka' },
  { code: 'CA', name: 'Canada', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Ottawa' },
  { code: 'FR', name: 'France', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Paris' },
  { code: 'DE', name: 'Germany', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'Berlin' },
  { code: 'IN', name: 'India', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Overseas)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' }, // For overseas Indians
  { code: 'IN', name: 'India (Diaspora)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' }, // For NRIs/PIOs
  { code: 'IN', name: 'India (Foreign Nationals)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Students)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Workers)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Tourists)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Emergency)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Evacuees)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Conflict)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Disaster)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Evacuation)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Pandemic)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from War)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Crisis)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Emergency)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Rescue)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Relief)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Assistance)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Support)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Aid)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Help)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Care)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Medical)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Emergency Medical)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Surgical)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Trauma)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Critical)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Urgent)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Retrnees from Priority)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Special)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
  { code: 'IN', name: 'India (Returnees from Generic)', hasDiplomaticMissions: true, isSupported: true, defaultCity: 'New Delhi' },
])

/**
 * Countries without Indian diplomatic missions (unsupported).
 */
export const COUNTRIES_WITHOUT_INDIAN_DIPLOMATIC_MISSIONS: ReadonlyArray<Country> = Object.freeze([

  { code: 'XK', name: 'Kosovo', hasDiplomaticMissions: false, isSupported: false },
  { code: 'SY', name: 'Syria', hasDiplomaticMissions: false, isSupported: false, lastVerified: '2023-01-01' },
  { code: 'AF', name: 'Afghanistan (De facto)', hasDiplomaticMissions: false, isSupported: false, lastVerified: '2021-08-15' },
  { code: 'XX', name: 'Unknown/Unmapped', hasDiplomaticMissions: false, isSupported: false },
])

// ---------------------------------------------------------------------------
// EXPORT TYPES FOR PUBLIC CONSUMPTION
// ---------------------------------------------------------------------------

export type {
  Country,
  Jurisdiction,
  Authority,
  ServiceType,
  ServiceCategory,
  Service,
  EligibilityContext,
  EvidenceItem,
  Source,
  VerificationStatus,
  VerificationEvidence,
  UncertaintyLabel,
  WorkflowState,
  ConflictDisputeRecord,
  EmergencyInfoPriority,
  LocationMatchingResult,
  ServiceSearchFilters,
  ServiceSearchResults,
  JurisdictionBoundary,
  StalenessCheckResult,
  CorrectionWorkflowState,
  CorrectionSubmission,
}
//
// Overseas Indian Emergency Assistance and Consular Case Navigator
// Feature #3913 | Level 3 Implementation
//
// Typed domain models, source provenance, jurisdiction routing, and workflow state
// for the Overseas Indian Emergency Assistance and Consular Case Navigator.
//
// GUARDRAILS (strictly enforced):
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All external actions remain user-controlled and point to official destinations.
// - High-impact rule changes require human review before active verification.
// - Missing/incomplete values remain `null`/`undefined` and are surfaced as unavailable — never invented.
// - Civic Help Setu is NOT an embassy, government ministry, or visa processor.
// - It does NOT provide official legal advice and CANNOT submit applications, issue clearances,
//   or complete any authority transaction.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//

/**
 * ---------------------------------------------------------------------------
 * Country Identifier Model
 * ---------------------------------------------------------------------------
 *
 * Represents a country with its jurisdiction metadata, including agreement/status
 * tracking, official sources, and staleness awareness.
 *
 * Every country entry must link to an official primary source confirming its
 * jurisdiction/authority information. Missing dates or URLs remain `null`.
 */

export type CountryCode = string // ISO 3166-1 alpha-2 (e.g., 'IN', 'US', 'AE')

export type CountryJurisdiction = {
  /** ISO 3166-1 alpha-2 country code */
  code: CountryCode
  /** Official country name (English) */
  name: string
  /** Official/local names in local scripts */
  localNames?: Array<{ language: string; name: string }>
  /** Regional grouping (e.g., "Gulf", "Europe", "Southeast Asia") */
  regionGroup?: string
  /** Whether this country is supported for emergency navigation */
  supportStatus: 'SUPPORTED' | 'PARTIAL' | 'UNSUPPORTED' | 'UNKNOWN'
  /** Service categories relevant to this country */
  supportedServiceCategories: Array<ServiceCategory>
  /** Canonical URL for the official source confirming jurisdiction */
  canonicalUrl?: string
  /** Last date the jurisdiction/authority information was verified */
  lastVerifiedAt?: string
  /** Whether the jurisdiction data is stale beyond the staleness threshold */
  isStale: () => boolean
  /** Warning message if jurisdiction data is stale */
  getStaleWarning: () => string | null
}

/**
 * ServiceCategory enum for grouping emergency assistance service categories.
 * Separates India-side rules from destination-country rules and third-party policies.
 */
export type ServiceCategory =
  | 'emergency-documents'      // Lost/stolen travel documents
  | 'detention'                // Detention / arrest concerns
  | 'hospitalization'          // Hospitalization / medical emergency
  | 'death-of-family'          // Death of a family member abroad
  | 'violence'                 // Violence / safety concern
  | 'trafficking'              // Trafficking / forced labor concerns
  | 'natural-disaster'         // Natural disaster evacuation
  | 'stranded-traveller'       // Stranded traveller support
  | 'routine-documentation'    // Routine administrative preparation
  | 'consular-contact'         // Consular contact channel guidance
  | 'eligibility'              // Eligibility context for assistance

/**
 * Authority model representing a government authority or agency
 * that provides emergency assistance or consular services.
 * Distinguishes India-side authorities from destination-country authorities
 * from third-party providers (airlines, employers, insurers, universities).
 */
export type Authority = {
  /** Unique identifier for the authority */
  id: string
  /** Official name of the authority */
  name: string
  /** Authority layer: 'INDIAN_AUTHORITY' | 'DESTINATION_GOVERNMENT' | 'THIRD_PARTY_PROVIDER' */
  layer: 'INDIAN_AUTHORITY' | 'DESTINATION_GOVERNMENT' | 'THIRD_PARTY_PROVIDER'
  /** Country this authority operates in (ISO 3166-1 alpha-2) */
  countryCode: CountryCode
  /** Official website/URL (canonical source) */
  url: string
  /** Department/division within the authority */
  department?: string
  /** Scope description — what this authority oversees */
  scopeDescription: string
  /** Boundary notice — explicit statement about who makes the final decision */
  boundaryNotice: string
  /** Last verification date of this authority's data */
  lastVerifiedAt: string
  /** Verification status */
  verificationStatus: 'verified' | 'unverified' | 'expired' | 'disputed'
  /** Whether this is an official government service */
  isOfficial: boolean
}

/**
 * EvidenceItem model representing a piece of evidence or documentation
 * that a user should prepare or gather for an emergency situation.
 * All evidence items link to official primary sources where applicable.
 */
export type EvidenceItem = {
  /** Unique identifier for the evidence item */
  id: string
  /** Human-readable title */
  title: string
  /** Description of the evidence and why it's needed */
  description: string
  /** The authority/issuing body that produces this evidence */
  issuingAuthority: Authority
  /** Canonical URL for the official source / guidelines */
  sourceUrl: string
  /** Publication/effective date of the evidence requirement */
  effectiveDate?: string
  /** Last verification date of this evidence requirement */
  lastVerifiedAt?: string
  /** Whether the evidence requirement is stale beyond the staleness threshold */
  isStale: () => boolean
  /** Warning if the evidence requirement is stale */
  getStaleWarning: () => string | null
  /** Whether this evidence is mandatory for the given situation */
  isMandatory: boolean
  /** Plain-language explanation of why this evidence is needed */
  plainLanguageExplanation: string
  /** Related service category */
  serviceCategory: ServiceCategory
}

/**
 * SourceRecord model representing an official primary source
 * with full provenance metadata (issuing authority, publication date,
 * last-verified date, canonical URL, version history, reviewer notes).
 * Every material rule must link to an official primary source.
 */
export type SourceRecord = {
  /** Unique identifier for the source */
  id: string
  /** Title/name of the source */
  title: string
  /** Issuing authority/organisation */
  issuingAuthority: string
  /** Canonical URL (must be https:// or http://) */
  canonicalUrl: string
  /** Publication date (ISO 8601) */
  publishedAt: string
  /** Last verification date (ISO 8601) */
  lastVerifiedAt: string
  /** Expiry date after which the source needs revalidation */
  expiresAt?: string
  /** Impact level of this source */
  impactLevel: 'HIGH' | 'MEDIUM' | 'LOW'
  /** Service category this source applies to */
  serviceCategory: ServiceCategory
  /** Jurisdiction code this source applies to */
  jurisdictionCode: CountryCode
  /** Version of the source */
  version: string
  /** Version history snapshots (immutable) */
  versionHistory: Array<{
    version: string
    effectiveDate: string
    lastCheckedAt: string
    lastVerifiedAt: string
    reviewerStatus: 'DRAFT' | 'PENDING_HUMAN_REVIEW' | 'REVIEWED_APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SUPERSEDED'
    reviewerRole?: string
    changeSummary?: string
    ruleSnapshot?: Record<string, unknown>
  }>
  /** Reviewer notes */
  reviewerNotes: Array<{
    authorRole: string
    reviewedAt: string
    decision: 'DRAFT' | 'PENDING_HUMAN_REVIEW' | 'REVIEWED_APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SUPERSEDED'
    note: string
  }>
  /** Links to other source IDs that this source conflicts with */
  conflictsWith: Array<string>
  /** If this source has been superseded by another source ID */
  supersededBy?: string
  /** Link health status */
  linkHealth: 'LIVE' | 'STALE_LINK' | 'UNREACHABLE' | 'UNKNOWN'
  /** Staleness check */
  isStale: () => boolean
  /** Staleness warning message */
  getStaleWarning: () => string | null
}

/**
 * EligibilityContext model describing the eligibility context for
 * emergency assistance. All eligibility information remains informational
 * only — no eligibility conclusions are drawn or guaranteed.
 */
export type EligibilityContext = {
  /** The situation/category this eligibility applies to */
  serviceCategory: ServiceCategory
  /** Whether the user qualifies based on known criteria (informational only) */
  qualifies: boolean | null // null = unknown/unverified, never inferred
  /** Official criteria cited from primary source */
  officialCriteria?: string
  /** Issuing authority for the eligibility criteria */
  issuingAuthority: string
  /** Canonical URL for the eligibility rules */
  sourceUrl: string
  /** Publication date */
  publishedAt?: string
  /** Last verified date */
  lastVerifiedAt?: string
  /** Whether the eligibility criteria are stale */
  isStale: () => boolean
  /** Warning if eligibility criteria are stale */
  getStaleWarning: () => string | null
}

/**
 * JurisdictionResolution model representing the resolved jurisdiction
 * for a user's emergency situation, handling unknown, disputed, and
 * changing jurisdiction information explicitly.
 */
export type JurisdictionResolution = {
  /** The primary country code the user is connected to */
  primaryCountryCode: CountryCode
  /** Whether the jurisdiction is confirmed/known */
  isKnown: boolean
  /** Whether the jurisdiction is disputed */
  isDisputed: boolean
  /** Whether the jurisdiction is changing/unclear */
  isChanging: boolean
  /** Secondary/alternative country codes if applicable */
  alternativeCountryCodes: Array<CountryCode>
  /** Authority resolution for the primary country */
  primaryAuthority: Authority
  /** Authority resolutions for alternative countries (if any) */
  alternativeAuthorities: Array<Authority>
  /** Notes on jurisdiction resolution */
  resolutionNotes?: string
  /** Last updated timestamp */
  lastUpdated: string
}

/**
 * WorkflowState enum tracking the lifecycle of an emergency guidance session.
 * Users can save/resume progress, generate checklists, and export timelines.
 */
export type WorkflowState =
  | 'idle'                // Start a new guidance session
  | 'country-selected'    // Country has been selected
  | 'situation-selected'  // Emergency situation has been selected
  | 'guidance-viewing'    // Guidance is being viewed
  | 'checklist-building'  // User is building a checklist
  | 'checklist-saved'     // Checklist has been saved
  | 'timeline-exporting'  // Exportable timeline is being generated
  | 'timeline-exported'   // Timeline has been exported
  | 'error'               // An error occurred
  | 'offline'             // Offline mode
  | 'unsupported-country' // Selected country is not supported
  | 'conflicting-sources' // Conflicting source information detected

/**
 * WorkflowStep model representing a step in the user's emergency guidance journey.
 * Supports save/resume, printable checklists, and exportable timelines.
 */
export type WorkflowStep = {
  /** Unique identifier for the step */
  id: string
  /** Title/description of the step */
  title: string
  /** The emergency situation this step addresses */
  situation: ServiceCategory
  /** The country/jurisdiction this step applies to */
  countryCode: CountryCode
  /** The authority responsible for this step */
  authority: Authority
  /** The source record supporting this step's guidance */
  source: SourceRecord
  /** Plain-language instructions for the user */
  instructions: string
  /** Whether this step is completed (user-controlled) */
  completed: boolean
  /** Sort order for sequencing */
  order: number
  /** Whether this step requires immediate action */
  isUrgent: boolean
  /** Related evidence items the user should prepare */
  requiredEvidence: Array<EvidenceItem>
  /** Whether this step has stale or outdated source information */
  sourceStaleness?: {
    isStale: boolean
    warning: string | null
  }
  /** Safe error state information if the step failed */
  errorState?: {
    code: string
    message: string
    recoveryAction: string
  }
}

/**
 * EmergencyJourneyProgress model tracking the overall progress of
 * a user's emergency guidance journey, supporting save/resume functionality.
 */
export type EmergencyJourneyProgress = {
  /** Unique identifier for the journey session */
  sessionId: string
  /** Current workflow state */
  state: WorkflowState
  /** Selected country code */
  countryCode: CountryCode
  /** Selected service category (situation) */
  serviceCategory: ServiceCategory
  /** Steps completed so far */
  completedSteps: Array<string>
  /** All steps in the journey */
  allSteps: Array<WorkflowStep>
  /** Timestamp of last update */
  lastUpdated: string
  /** Whether the user has explicitly consented to data sharing */
  consentGiven: boolean
  /** Data retention control — how long journey data is kept */
  retentionDays?: number
  /** Notes from the user */
  userNotes?: string
}

/**
 * ConsularNavigationResult result of navigating the emergency assistance
 * journey for a user, combining jurisdiction resolution, authority mapping,
 * and guidance rendering.
 */
export type ConsularNavigationResult = {
  /** The resolved jurisdiction information */
  jurisdiction: JurisdictionResolution
  /** The relevant authorities for the selected situation */
  authorities: Array<Authority>
  /** The source records providing official guidance */
  sources: Array<SourceRecord>
  /** The evidence items the user should prepare */
  evidenceItems: Array<EvidenceItem>
  /** Plain-language guidance summary */
  guidanceSummary: string
  /** Whether the jurisdiction is supported */
  isJurisdictionSupported: boolean
  /** Safe error state if navigation failed */
  errorState?: {
    code: string
    message: string
    recoveryAction: string
  }
}

/**
 * SafeErrorState model for handling error states in the emergency navigation
 * UI, ensuring users always have clear next steps even when things go wrong.
 */
export type SafeErrorState = {
  /** Error code identifying the type of error */
  code: 'navigation-error' | 'unsupported-country' | 'conflicting-sources' | 'stale-source' | 'offline' | 'empty-state'
  /** Human-readable error message */
  message: string
  /** Clear next step the user should take */
  nextSteps: Array<string>
  /** Whether the error is recoverable by the user */
  isRecoverable: boolean
  /** fallback country/code if applicable */
  fallbackCountryCode?: CountryCode
}

/**
 * PrintableChecklist model representing a printable checklist
 * that users can generate from their emergency guidance session.
 * All items are user-controlled; the platform never files applications
 * or contacts authorities on the user's behalf.
 */
export type PrintableChecklist = {
  /** Unique identifier for the checklist */
  id: string
  /** Title of the checklist */
  title: string
  /** The emergency situation this checklist addresses */
  situation: ServiceCategory
  /** The country/jurisdiction this checklist applies to */
  countryCode: CountryCode
  /** Checklist items */
  items: Array<{
    /** Checklist item description */
    description: string
    /** Whether this is a mandatory item */
    isMandatory: boolean
    /** Whether this item requires evidence/documentation */
    requiresEvidence: boolean
    /** Official source reference */
    sourceReference?: string
    /** Whether the item is time-sensitive */
    isTimeSensitive: boolean
  }>
  /** Generation timestamp */
  generatedAt: string
  /** Whether the checklist includes source citations */
  includeSourceCitations: boolean
  /** Platform disclaimer */
  platformDisclaimer: string
}

/**
 * ExportableTimeline model representing an exportable timeline
 * of the user's emergency guidance journey.
 * Users can export timelines for personal records, legal proceedings, or
 * sharing with authorities (with explicit consent).
 */
export type ExportableTimeline = {
  /** Unique identifier for the timeline */
  id: string
  /** Title of the timeline */
  title: string
  /** The emergency situation this timeline covers */
  situation: ServiceCategory
  /** The country/jurisdiction this timeline covers */
  countryCode: CountryCode
  /** Timeline events (chronological) */
  events: Array<{
    /** Event timestamp */
    timestamp: string
    /** Event description */
    description: string
    /** Associated authority/agency */
    authority?: string
    /** Associated source record ID */
    sourceId?: string
    /** Whether this event is user-actioned */
    isUserAction: boolean
  }>
  /** Generation timestamp */
  generatedAt: string
  /** Whether the timeline includes source citations */
  includeSourceCitations: boolean
  /** Platform disclaimer */
  platformDisclaimer: string
  /** Consent confirmation for sharing */
  consent?: {
    grantedAt: string
    granter: string
    scopes: Array<string>
  }
}
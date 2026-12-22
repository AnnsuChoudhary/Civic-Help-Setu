//
// Overseas Indian Emergency Assistance and Consular Case Navigator — Feature Entry Point
// Feature #3913 | Level 3 Implementation
//
// Re-exports all public models, services, and data for use by the application.
//
// GUARDRAILS (inherited from all sub-modules):
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All external actions remain user-controlled and point to official destinations.
// - The platform never contacts authorities or guarantees intervention.
// - Country-specific differences are not silently generalised to other jurisdictions.
// - Privacy-by-design defaults, explicit consent for sharing, data minimisation, retention controls.
// - Safe error, empty, offline, unsupported-country, and conflicting-source states with clear next steps.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//

// ============================================================================
// Models
// ============================================================================

export type {
  CountryCode,
  CountryJurisdiction,
  ServiceCategory,
  Authority,
  EvidenceItem,
  SourceRecord,
  EligibilityContext,
  JurisdictionResolution,
  WorkflowState,
  WorkflowStep,
  EmergencyJourneyProgress,
  ConsularNavigationResult,
  SafeErrorState,
  PrintableChecklist,
  ExportableTimeline,
} from '../models/models'

// ============================================================================
// Data — Country Registry
// ============================================================================

export {
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  HIGH_IMPACT_STALENESS_THRESHOLD_DAYS,
  EXPIRING_SOON_WINDOW_DAYS,

  // Country jurisdictions
  INDIA,
  UAE,
  UK,
  DE,
  SG,
  SA,
  QA,
  XX,

  // India-side authorities
  MEAAuthority,
  eMigrateAuthority,
  MADADAuthority,

  // Destination authorities
  UAMOHREAuthority,
  UAEICPAuthority,
  GBUKVIAuthority,
  DEAAAuthority,

  // Source records
  MEA_PASSPORT_VALIDITY,
  MEA_EMIGRATE_ECR,
  MEA_MADAD_CONSULAR,
  UAE_MOHRE_CONTRACT,
  UAE_ICP_ENTRY,

  // Evidence items
  EV_PASSPORT,
  EV_ECNR_CERTIFICATE,
  EV_MEDICAL_RECORDS,
  EV_DEATH_CERTIFICATE,
  EV_POLICE_REPORT,
  EV_TRAVEL_ITINERARY,
  EV_INSURANCE_DOCS,
  EV_FAMILY_PROOF,
} from './data/country-models'

// ============================================================================
// Services
// ============================================================================

export {
  lookupCountryJurisdiction,
  lookupCountryJurisdictionSafe,
  resolveAuthorities,
  resolveSources,
  resolveEvidenceItems,
  resolveJurisdiction,
  buildConsularNavigationResult,
  buildGuidanceSummary,
  buildUnsupportedCountryError,
  buildConflictingSourcesError,
  buildStaleSourceError,
  buildOfflineError,
  getWorkflowStateLabel,
  isWorkflowStateTerminal,
  getNextWorkflowStates,
} from './services/navigation-service'

// ============================================================================
// Workflow State Helpers
// ============================================================================

export { DEFAULT_STALENESS_THRESHOLD_DAYS, HIGH_IMPACT_STALENESS_THRESHOLD_DAYS, EXPIRING_SOON_WINDOW_DAYS }

// ============================================================================
// Non-Inference Policy Statement
// ============================================================================

/**
 * The strict non-inference policy for the Overseas Indian Emergency Assistance
 * and Consular Case Navigator.
 * All missing financial/fee/deadline/eligibility values remain null.
 * The UI must never invent or promise benefit eligibility, fee amounts,
 * deadline dates, or legal conclusions.
 */
export const NON_INFERENCE_POLICY = {
  statement:
    'This portal separates official emergency assistance and consular guidance from personal eligibility determinations. Missing fees, deadlines, penalty rates, compensation entitlements, or legal conclusions are never invented or inferred from incomplete records.',
  noBenefitEligibility:
    'Guidance summaries document official source citations for administrative review. They do not determine consular eligibility, emergency assistance eligibility, or legal outcomes.',
  noFinancialGuarantees:
    'No fees, penalties, interest rates, or deadlines are stated unless explicitly cited from a dated official document. Where official sources do not specify a value, the UI displays "Not stated in verified source" rather than inventing a value.',
  scopeSeparation:
    'India-side rules are separated from destination-country rules. EPFO India rules are separated from foreign government rules. Individual provider policies (airlines, employers, insurers, universities) are not assumed to reflect official requirements. Final decisions always rest with the relevant authority.',
}

// ============================================================================
// Privacy & Safeguard Notices
// ============================================================================

export const PRIVACY_MINIMISATION_NOTICE =
  'Privacy & Zero-Credential Guarantee: Never enter passwords, OTPs, PINs, Aadhaar, PAN, passport/visa numbers, phone numbers, emails, or identity-document scans. Local persistence and sharing are off by default, time-bounded, and immediately revocable.'

export const AUTHORITY_BOUNDARY_NOTICE =
  'Informational Guidance Only: Civic Help Setu is NOT an embassy, government ministry, or visa processor. It does NOT provide official legal advice and CANNOT submit applications, issue clearances, or complete any authority transaction.'

export const RETROACTIVE_SAFEGUARD_NOTICE =
  'Prospective Rule Safeguard: Published immigration, consular, and labour rule amendments apply from the issuing authority effective date or official circular date unless the primary circular explicitly specifies transitional protection.'
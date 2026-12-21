/**
 * # Typed Models for Foreign Remittance Purpose Monitor (#3951)
 *
 * Defines the data models used throughout the application for residency status,
 * country, transaction categories, authorities, evidence, sources, and workflow state.
 *
 * Strict Non-Inference Rule:
 * - Missing fields remain `null` and are surfaced as unavailable/unconfirmed
 * - Never invent fees, deadlines, eligibility criteria, or regulatory thresholds
 */

/**
 * Residency status of the user
 */
export const ResidencyStatus = {
  RESIDENT_INDIA: 'resident_india',
  NRI: 'nri',
  PIO: 'pio',
  OCI: 'oci',
};

/**
 * Country representation with code and name
 */
export const Country = {
  INDIA: { code: 'IN', name: 'India', dialCode: '+91' },
  USA: { code: 'US', name: 'United States', dialCode: '+1' },
  UK: { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  UAE: { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  AUSTRALIA: { code: 'AU', name: 'Australia', dialCode: '+61' },
  CANADA: { code: 'CA', name: 'Canada', dialCode: '+1' },
  SINGAPORE: { code: 'SG', name: 'Singapore', dialCode: '+65' },
  // ... additional countries can be added
};

/**
 * Transaction/Purpose category for remittance
 * Maps to RBI LRS categories and destination-country requirements
 */
export const RemittancePurpose = {
  EDUCATION: 'education',
  FAMILY_MAINTENANCE: 'family_maintenance',
  MEDICAL_EXPENSES: 'medical_expenses',
  GIFT: 'gift',
  BUSINESS: 'business',
  INVESTMENT: 'investment',
  EMPLOYMENT_COMPENSATION: 'employment_compensation',
  PENSION: 'pension',
  PERSONAL: 'personal',
};

/**
 * Authority that issued a regulation or guideline
 */
export const Authority = {
  RBI: 'rbi',
  FEMA: 'fema',
  US_OFAC: 'us_ofac',
  UK_HMRC: 'uk_hmrc',
  UAE_CENTRAL_BANK: 'uae_central_bank',
  APRA_AUSTRALIA: 'apra_australia',
  WISE: 'wise',
  WESTERN_UNION: 'western_union',
  AUTHORISED_DEALER: 'authorised_dealer',
  GENERIC_BANK: 'generic_bank',
};

/**
 * Evidence type required for a remittance purpose
 * Documents that users may need to provide or keep on record
 */
export const EvidenceType = {
  ADMISSION_LETTER: 'admission_letter',
  MEDICAL_BILLS: 'medical_bills',
  PROOF_OF_RELATIONSHIP: 'proof_of_relationship',
  BANK_STATEMENTS: 'bank_statements',
  FLIGHT itinerary: 'flight_itinerary',
  // ... additional evidence types
};

/**
 * Source of a regulation or guideline
 * Links to an official primary source with metadata
 */
export const Source = {
  // RBI/FEMA sources
  LRS_CIRCULAR_2024: 'rbi-lrs-2024',
  EDUCATION_REMITTANCE: 'rbi-education-remit',
  MEDICAL_REMITTANCE: 'rbi-medical-remit',
  FAMILY_MAINTENANCE: 'rbi-family-maintenance',
  GIFT_REMITTANCE: 'rbi-gift-remit',
  FEMA_GUIDELINE_2023: 'fema-2023',

  // Destination country sources
  USA_OFAC: 'usa-ofac',
  UK_HMRC: 'uk-hmrc',
  UAE_CENTRAL_BANK: 'uae-central-bank',
  AUSTRALIA_APRA: 'australia-apra',

  // Bank/provider policy sources
  AUTHORISED_DEALER_GENERIC: 'authorized-dealer-general',
  WISE_POLICY: 'wise-policy',
  WESTERN_UNION_POLICY: 'western-union-policy',
};

/**
 * Workflow state tracks the user's progress through the remittance guidance flow
 */
export const WorkflowState = {
  INITIAL: 'initial',
  SELECT_RESIDENCY: 'select_residency',
  SELECT_COUNTRY: 'select_country',
  SELECT_PURPOSE: 'select_purpose',
  VIEW_GUIDANCE: 'view_guidance',
  VIEW_CHECKLIST: 'view_checklist',
  SAVE_RESUME: 'save_resume',
  EXPORT_TIMELINE: 'export_timeline',
  COMPLETE: 'complete',
};

/**
 * Represents a user's residency status and related information
 */
export type ResidencyInfo = {
  status: typeof ResidencyStatus[keyof typeof ResidencyStatus];
  countryOfResidence: typeof Country[keyof typeof Country];
  lastUpdated: string; // ISO date string
};

/**
 * Represents a remittance transaction with purpose, country, and residency context
 */
export type RemittanceTransaction = {
  id: string;
  purpose: typeof RemittancePurpose[keyof typeof RemittancePurpose];
  residency: ResidencyInfo;
  destinationCountry: typeof Country[keyof typeof Country];
  amount?: number; // in USD or local currency, optional
  status: typeof WorkflowState[keyof typeof WorkflowState];
  createdAt: string; // ISO date string
  lastUpdated: string; // ISO date string
};

/**
 * Represents an official source with metadata for citation and freshness tracking
 */
export type OfficialSource = {
  id: string;
  type: 'rbi_circular' | 'fema_guideline' | 'destination_country_regulation' | 'bank_policy';
  authority: typeof Authority[keyof typeof Authority];
  title: string;
  description: string;
  canonicalUrl: string | null; // null if bank-specific and not publicly available
  effectiveDate: string | null; // ISO date string, null if unavailable
  lastVerified: string; // ISO date string
  category: string; // purpose category this source applies to
  notes: string | null; // Any relevant notes, kept null if unavailable/unconfirmed
};

/**
 * Represents the routing decision for a given residency + country + purpose combination
 * Handles unknown rules by flagging them instead of assuming
 */
export type RoutingDecision = {
  residency: typeof ResidencyStatus[keyof typeof ResidencyStatus];
  destinationCountry: typeof Country[keyof typeof Country];
  purpose: typeof RemittancePurpose[keyof typeof RemittancePurpose];
  rbiApplicable: boolean;
  feraApplicable: boolean;
  destinationRegulations: Array<OfficialSource>;
  bankPolicyNotes: string | null; // null if unknown, never invented
  unknownRules: Array<{
    rule: string;
    impact: 'high' | 'medium' | 'low';
    suggestion: string; // Guidance on how to proceed when rule is unknown
  }>;
  lastChecked: string; // ISO date string
};

/**
 * Represents evidence requirements for a specific remittance purpose and destination
 */
export type EvidenceRequirements = {
  purpose: typeof RemittancePurpose[keyof typeof RemittancePurpose];
  destinationCountry: typeof Country[keyof typeof Country];
  requiredEvidence: Array<{
    evidenceType: typeof EvidenceType[keyof typeof EvidenceType];
    description: string;
    isMandatory: boolean;
    source: OfficialSource | null;
  }>;
  optionalEvidence: Array<{
    evidenceType: typeof EvidenceType[keyof typeof EvidenceType];
    description: string;
    source: OfficialSource | null;
  }>;
  missingWarning: string | null; // Warns if user hasn't provided mandatory evidence
};

/**
 * Freshness monitoring for sources
 * Tracks when sources were last verified and flags stale content
 */
export type SourceFreshness = {
  sourceId: string;
  lastVerified: string; // ISO date string
  daysSinceLastVerified: number;
  isStale: boolean; // true if beyond acceptable threshold (e.g., 90 days)
  reviewerNotes: string | null; // Notes from human reviewer
  versionHistory: Array<{
    version: string;
    date: string; // ISO date string
    changes: string;
    reviewedBy: string;
  }>;
};

/**
 * Represents a checklist item for a remittance purpose
 * Used for printable checklists and save/resume functionality
 */
export type ChecklistItem = {
  id: string;
  purpose: typeof RemittancePurpose[keyof typeof RemittancePurpose];
  category: 'required' | 'optional' | 'warning';
  title: string;
  description: string;
  evidenceType?: typeof EvidenceType[keyof typeof EvidenceType];
  source: OfficialSource | null;
  completed: boolean;
  lastChecked: string; // ISO date string
};

/**
 * Represents a printable timeline export for a remittance transaction
 */
export type TimelineExport = {
  transactionId: string;
  purpose: typeof RemittancePurpose[keyof typeof RemittancePurpose];
  residency: ResidencyInfo;
  destinationCountry: typeof Country[keyof typeof Country];
  sourcesReferenced: Array<OfficialSource>;
  keyDates: Array<{
    type: 'effectiveDate' | 'lastVerified' | 'createdAt';
    title: string;
    date: string; // ISO date string
    description: string;
  }>;
  checklist: Array<ChecklistItem>;
  generatedAt: string; // ISO date string
};

/**
 * Error state types for robust UI handling
 */
export const RemittanceError = {
  OFFLINE: 'offline',
  UNSUPPORTED_COUNTRY: 'unsupported_country',
  EMPTY_DATA: 'empty_data',
  CONFLICTING_SOURCES: 'conflicting_sources',
  VALIDATION_ERROR: 'validation_error',
  UNKNOWN_ERROR: 'unknown_error',
};

/**
 * Staleness threshold in days for source freshness monitoring
 */
export const STALENESS_THRESHOLD_DAYS = 90;

/**
 * Bank policy scope - indicates whether policy is RBI-mandated or bank-specific
 */
export const BANK_POLICY_SCOPE = {
  RBI_MANDATED: 'rbi_mandated',
  BANK_SPECIFIC: 'bank_specific',
  VARIABLE: 'variable',
};

/**
 * Residency status labels for UI display
 */
export const RESIDENCY_STATUS_LABELS = {
  resident_india: 'Resident India',
  nri: 'NRI',
  pio: 'Person of Indian Origin',
  oci: 'Overseas Citizen of India',
};

/**
 * Country codes mapping
 */
export const COUNTRY_CODES = {
  IN: 'India',
  US: 'United States',
  GB: 'United Kingdom',
  AE: 'United Arab Emirates',
  AU: 'Australia',
  CA: 'Canada',
  SG: 'Singapore',
};

/**
 * Transaction purpose labels for UI display
 */
export const TRANSACTION_PURPOSE_LABELS = {
  education: 'Education (tuition fees, school fees)',
  family_maintenance: 'Family maintenance (supporting family abroad)',
  medical_expenses: 'Medical expenses (treatment, hospitalization)',
  gift: 'Gift (money as gift to family or friends)',
  business: 'Business (business-related transactions)',
  investment: 'Investment (stocks, securities, property)',
  employment_compensation: 'Employment compensation (salary, bonuses)',
  pension: 'Pension (retirement pension)',
  personal: 'Personal (general personal transfers)',
};

/**
 * Authority labels for UI display
 */
export const AUTHORITY_LABELS = {
  rbi: 'Reserve Bank of India (RBI)',
  fema: 'Foreign Exchange Management Act (FEMA)',
  us_ofac: 'U.S. Office of Foreign Assets Control (OFAC)',
  uk_hmc: 'UK HM Revenue & Customs (HMRC)',
  uae_central_bank: 'UAE Central Bank',
  apra_australia: 'APRA Australia',
  wise: 'Wise (formerly TransferWise)',
  western_union: 'Western Union',
  authorised_dealer: 'Authorised Dealer Bank',
  generic_bank: 'Generic Bank',
};

/**
 * Evidence type labels for UI display
 */
export const EVIDENCE_TYPE_LABELS = {
  admission_letter: 'Admission letter',
  medical_bills: 'Medical bills and treatment records',
  proof_of_relationship: 'Proof of relationship',
  bank_statements: 'Bank statements',
  flight_itinerary: 'Flight itinerary',
};

/**
 * Source labels for UI display
 */
export const SOURCE_LABELS = {
  rbi_lrs_2024: 'RBI LRS Circular 2024',
  rbi_education_remit: 'RBI Education Remittance Circular',
  rbi_medical_remit: 'RBI Medical Remittance Circular',
  rbi_family_maintenance: 'RBI Family Maintenance Circular',
  rbi_gift_remit: 'RBI Gift Remittance Circular',
  fema_2023: 'FEMA Guideline 2023',
  usa_ofac: 'US OFAC Education Guidelines',
  uk_hmrc: 'UK HMRC International Remittance Guidance',
  uae_central_bank: 'UAE Central Bank Remittance Regulations',
  australia_apra: 'APRA Australia Remittance Guidelines',
  authorized_dealer_generic: 'Authorised Dealer Bank Policy',
  wise_policy: 'Wise Remittance Policy',
  western_union_policy: 'Western Union Remittance Policy',
};

/**
 * Rule status enum for tracking the confidence level of a rule
 */
export const RULE_STATUS = {
  CONFIRMED: 'confirmed',
  UNKNOWN: 'unknown',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  BANK_SPECIFIC: 'bank_specific',
};

/**
 * Rule status labels for UI display
 */
export const RULE_STATUS_LABELS = {
  [RULE_STATUS.CONFIRMED]: 'Confirmed - verified from official source',
  [RULE_STATUS.UNKNOWN]: 'Unknown - not found in official sources',
  [RULE_STATUS.STALE]: 'Stale - not verified within threshold',
  [RULE_STATUS.CONFLICTING]: 'Conflicting - sources provide different guidance',
  [RULE_STATUS.BANK_SPECIFIC]: 'Bank-specific - varies by institution',
};

/**
 * Represents an error state that can occur during remittance guidance
 */
export type RemittanceErrorState = {
  type: typeof RemittanceError[keyof typeof RemittanceError];
  message: string;
  recoverable: boolean;
  suggestion: string; // User-friendly suggestion for resolution
};
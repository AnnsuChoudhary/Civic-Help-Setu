/**
 * Domain Schemas & Constants for Overseas Indian Document Loss and Replacement Action Planner (#3915)
 *
 * Strictly models:
 * - Country, jurisdiction, authority, service category
 * - Eligibility context and evidence items for lost/stolen document scenarios
 * - Official primary sources with freshness, version history, reviewer notes & conflict flags
 * - Explicit workflow finite state machine for document-loss replacement journeys
 * - Separation of India-side rules from destination-country rules and from
 *   airline, employer, university, insurer, or private-provider policies
 */

export const FEATURE_ID = '3915-overseas-indian-document-loss-replacement'
export const SCHEMA_VERSION = '1.0.0'

/**
 * Jurisdiction layers MUST stay explicitly separated so users never confuse
 * Indian central law, foreign receiving requirements, airline policies,
 * employer/university insurance carrier rules, and private-provider policies.
 */
export const JURISDICTION_LAYERS = Object.freeze({
  INDIAN_CENTRAL: 'indian_central',
  INDIAN_EMBASY: 'indian_embassy',
  DESTINATION_LAW: 'destination_law',
  AIRLINE_POLICY: 'airline_policy',
  EMPLOYER_POLICY: 'employer_policy',
  UNIVERSITY_POLICY: 'university_policy',
  INSURER_POLICY: 'insurer_policy',
  PRIVATE_PROVIDER: 'private_provider',
})

export const JURISDICTION_LAYER_META = Object.freeze({
  [JURISDICTION_LAYERS.INDIAN_CENTRAL]: {
    id: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    label: 'Indian Central Government Rule',
    shortLabel: 'Indian Central',
    authorityScope: 'Ministry of External Affairs / Indian Missions',
    isBindingLaw: true,
    plainSummary:
      'Governs PCC/duplicate document application eligibility via PSK/RPO or Indian Missions abroad, and MEA apostille/attestation for use overseas.',
  },
  [JURISDICTION_LAYERS.INDIAN_EMBASY]: {
    id: JURISDICTION_LAYERS.INDIAN_EMBASY,
    label: 'Indian Embassy/Consulate Guidance',
    shortLabel: 'Indian Mission',
    authorityScope: 'Indian Embassy / High Commission / Consulate jurisdiction',
    isBindingLaw: true,
    plainSummary:
      'Issues emergency travel documents, attestation guidance, and replacement PCC for nationals residing outside India. Requirements vary by mission.',
  },
  [JURISDICTION_LAYERS.DESTINATION_LAW]: {
    id: JURISDICTION_LAYERS.DESTINATION_LAW,
    label: 'Destination-Country Receiving Requirement',
    shortLabel: 'Destination Law',
    authorityScope: 'Foreign Immigration, Regulatory, Employer, or Academic Authority',
    isBindingLaw: true,
    plainSummary:
      'Sets whether a replacement police clearance or identity document is required, which time period it must cover, and whether apostille, attestation, or certified translation applies.',
  },
  [JURISDICTION_LAYERS.AIRLINE_POLICY]: {
    id: JURISDICTION_LAYERS.AIRLINE_POLICY,
    label: 'Airline Policy (Carrier)',
    shortLabel: 'Airline Policy',
    authorityScope: 'Airline carrier (e.g., Air India, British Airways, Emirates)',
    isBindingLaw: false,
    plainSummary:
      'Each airline sets its own policy for accepting identity documents that are lost/stolen or replacement paperwork at check-in. Always verify with the carrier before travel.',
  },
  [JURISDICTION_LAYERS.EMPLOYER_POLICY]: {
    id: JURISDICTION_LAYERS.EMPLOYER_POLICY,
    label: 'Employer Policy',
    shortLabel: 'Employer Policy',
    authorityScope: 'Private employer or corporate HR',
    isBindingLaw: false,
    plainSummary:
      'Employers may require a valid police clearance or identity document for onboarding, role clearance, or background checks. Policies vary by company and role.',
  },
  [JURISDICTION_LAYERS.UNIVERSITY_POLICY]: {
    id: JURISDICTION_LAYERS.UNIVERSITY_POLICY,
    label: 'University Policy',
    shortLabel: 'University Policy',
    authorityScope: 'Educational institution admissions or placement office',
    isBindingLaw: false,
    plainSummary:
      'Universities may require a police clearance or verified identity document for admission, clinical placement, or scholarship. Requirements are institution-specific.',
  },
  [JURISDICTION_LAYERS.INSURER_POLICY]: {
    id: JURISDICTION_LAYERS.INSURER_POLICY,
    label: 'Insurer Policy',
    shortLabel: 'Insurer Policy',
    authorityScope: 'Insurance company or claims adjuster',
    isBindingLaw: false,
    plainSummary:
      'Insurers may require a police clearance or verified identity document for claims involving lost travel documents, stolen residence permits, or emergency medical treatment abroad.',
  },
  [JURISDICTION_LAYERS.PRIVATE_PROVIDER]: {
    id: JURISDICTION_LAYERS.PRIVATE_PROVIDER,
    label: 'Private Provider Policy (Non-Law)',
    shortLabel: 'Private Provider',
    authorityScope: 'Outsourcing Centres (e.g., VFS, BLS), Couriers, Translators, Facilitators',
    isBindingLaw: false,
    plainSummary:
      'Logistics, optional service fees, photo/courier rules, and booking slots set by third-party providers. Verify binding rules with the official government authority.',
  },
})

/**
 * Service categories for the different document-loss scenarios.
 */
export const SERVICE_CATEGORIES = Object.freeze({
  PASSPORT_LOSS_INDIABOUND: 'passport_loss_india_bound',
  PASSPORT_LOSS_ABROAD: 'passport_loss_abroad',
  VISA_STOLEN_ABROAD: 'visa_stolen_abroad',
  RESIDENCE_PERMIT_LOSS: 'residence_permit_loss',
  OTHER_DOCUMENT_LOSS: 'other_document_loss',
})

/**
 * Evidence categories relevant to document loss replacement.
 */
export const EVIDENCE_CATEGORIES = Object.freeze({
  POLICE_REPORT: 'police_report',
  IDENTITY_DOCUMENT: 'identity_document',
  EMERGENCY_TRAVEL_DOC: 'emergency_travel_document',
  AIRLINE_VERIFICATION: 'airline_verification',
  EMPLOYER_VERIFICATION: 'employer_verification',
  UNIVERSITY_VERIFICATION: 'university_verification',
  INSURANCE_CLAIM: 'insurance_claim',
  CONSUL_ASSISTANCE: 'consular_assistance',
})

/**
 * Workflow states specific to document-loss replacement journeys.
 */
export const WORKFLOW_STATES = Object.freeze({
  SELECT_SCENARIO: 'select_scenario',
  CONFIRM_COUNTRY: 'confirm_country',
  POLICE_REPORT_STEP: 'police_report',
  EMERGENCY_DOC_STEP: 'emergency_travel_doc',
  AIRLINE_CHECK_STEP: 'airline_check',
  EMPLOYER_UNIV_INSURER_CHECK: 'employer_univ_insurer',
  FINALISATION_STEP: 'finalisation',
  CHECKLIST_READY: 'checklist_ready',
})

/**
 * Workflow steps for keyboard navigation and tab indexing.
 */
export const WORKFLOW_STEPS = Object.freeze([
  { id: WORKFLOW_STATES.SELECT_SCENARIO, label: 'Select Scenario', shortLabel: 'Scenario' },
  { id: WORKFLOW_STATES.CONFIRM_COUNTRY, label: 'Confirm Country', shortLabel: 'Country' },
  { id: WORKFLOW_STATES.POLICE_REPORT, label: 'File Police Report', shortLabel: 'Police Report' },
  { id: WORKFLOW_STATES.EMERGENCY_DOC, label: 'Emergency Travel Document', shortLabel: 'Emergency Doc' },
  { id: WORKFLOW_STATES.AIRLINE_CHECK, label: 'Airline Document Check', shortLabel: 'Airline Check' },
  { id: WORKFLOW_STATES.EMPLOYER_UNIV_INSURER, label: 'Employer / University / Insurer', shortLabel: 'Employer/Uni/Ins' },
  { id: WORKFLOW_STATES.FINALISATION, label: 'Finalise & Export', shortLabel: 'Finalise' },
  { id: WORKFLOW_STATES.CHECKLIST_READY, label: 'Checklist & Export', shortLabel: 'Checklist' },
])

/**
 * Workflow transition matrix — which states can follow which.
 * Keep this explicitly in sync with the FSM used in the service file.
 */
export const WORKFLOW_TRANSITIONS = Object.freeze({
  [WORKFLOW_STATES.SELECT_SCENARIO]: [
    WORKFLOW_STATES.CONFIRM_COUNTRY,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.CONFIRM_COUNTRY]: [
    WORKFLOW_STATES.POLICE_REPORT,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.POLICE_REPORT]: [
    WORKFLOW_STATES.EMERGENCY_DOC,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.EMERGENCY_DOC]: [
    WORKFLOW_STATES.AIRLINE_CHECK,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.AIRLINE_CHECK]: [
    WORKFLOW_STATES.EMPLOYER_UNIV_INSURER,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.EMPLOYER_UNIV_INSURER]: [
    WORKFLOW_STATES.FINALISATION,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.FINALISATION]: [
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.CHECKLIST_READY]: [
    WORKFLOW_STATES.SELECT_SCENARIO,
    WORKFLOW_STATES.ADDRESS_HISTORY,
    WORKFLOW_STATES.APPOINTMENT_READINESS,
    WORKFLOW_STATES.STATUS_INTERPRETATION,
    WORKFLOW_STATES.AUTHENTICATION_PATHWAY,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
})

/**
 * Rule confidence states — what the UI banner conveys to the user.
 */
export const RULE_CONFIDENCE_STATES = Object.freeze({
  VERIFIED: 'verified',
  UNKNOWN: 'unknown',
  CONFLICTING_SOURCE: 'conflicting_source',
  STALE: 'stale',
  UNSUPPORTED: 'unsupported',
})

/**
 * Source freshness states — used for the 90-day verification window.
 */
export const SOURCE_FRESHNESS_STATES = Object.freeze({
  FRESH: 'fresh',
  EXPIRING_SOON: 'expiring_soon',
  STALE: 'stale',
  UNKNOWN: 'unknown',
})

export const STALE_SOURCE_MAX_AGE_DAYS = 90
export const EXPIRING_SOON_DAYS = 60

/**
 * Scenario types — the three high-level user journeys.
 */
export const SCENARIO_TYPES = Object.freeze({
  PASSPORT_LOSS_INDIABOUND: 'passport_loss_india_bound',
  PASSPORT_LOSS_ABROAD: 'passport_loss_abroad',
  VISA_STOLEN_ABROAD: 'visa_stolen_abroad',
  RESIDENCE_PERMIT_LOSS: 'residence_permit_loss',
  OTHER_DOCUMENT_LOSS: 'other_document_loss',
})

/**
 * Disclaimer statements — privacy, non-guarantee, and scope invariants.
 */
export const DISCLAIMER_STATEMENTS = Object.freeze([
  'This tool prepares guidance and checklists only. It does not file police reports, contact authorities, book appointments, submit applications, or claim insurance outcomes.',
  'This tool never promises document replacement, visa issuance, immigration acceptance, employment clearance, university admission, or insurance payout.',
  'Authentication pathways, filing rules, and private-provider policies are distinct. For binding legal, immigration, or tax advice, consult a qualified licensed professional and the relevant official authority.',
  'Never enter passwords, OTPs, Aadhaar/PAN numbers, passport numbers, or upload identity-document scans into this tool.',
  'Sensitive information is not exposed in public URLs, analytics events, logs, or default notifications.',
])

/**
 * Utility: create a version-entry record for source versionHistory.
 */
export function makeVersionEntry({ version, date, summary, author = 'Civic-Help-Setu Maintainers' }) {
  return Object.freeze({ version, date, summary, author })
}

/**
 * Utility: make an Authority record with jurisdiction layer assignment.
 */
export function makeAuthority({
  id,
  name,
  jurisdictionLayer,
  countryCode,
  officialUrl,
  role,
  isGovernment = true,
}) {
  return Object.freeze({
    id,
    name,
    jurisdictionLayer,
    countryCode,
    officialUrl,
    role,
    isGovernment,
  })
}

/**
 * Utility: make an Evidence Item record.
 */
export function makeEvidenceItem({
  id,
  label,
  purpose,
  jurisdictionLayer,
  required = 'verify',
  sourceId,
  notes = '',
  neverUploadWarning = true,
}) {
  return Object.freeze({
    id,
    label,
    purpose,
    jurisdictionLayer,
    required,
    sourceId,
    notes,
    neverUploadWarning,
  })
}

/**
 * Utility: make a Source record (official primary source citation).
 * Every material rule cites its issuing authority, effective date (where published),
 * last-verified date, version history, and reviewer notes.
 */
export function makeSource({
  id,
  title,
  canonicalUrl,
  issuingAuthority,
  jurisdictionLayer,
  documentCategory = 'general',
  effectiveDate = null,
  lastVerifiedDate,
  version = '1.0.0',
  reviewerNotes = [],
  versionHistory = [],
  isOfficialPrimary = true,
  conflictGroup = null,
  conflictSummary = null,
  statusNote = null,
}) {
  return Object.freeze({
    id,
    title,
    canonicalUrl,
    issuingAuthority,
    jurisdictionLayer,
    documentCategory,
    effectiveDate,
    lastVerifiedDate,
    version,
    reviewerNotes: Object.freeze([...reviewerNotes]),
    versionHistory: Object.freeze([...versionHistory]),
    isOfficialPrimary,
    conflictGroup,
    conflictSummary,
    statusNote,
  })
}

/**
 * Utility: make a Service Category rule that ties a destination country
 * to its document-loss replacement guidance.
 */
export function makeServiceRule({
  destinationCode,
  destinationName,
  scenario,
  hagueMember,
  hagueNote,
  authenticationPathway,
  authenticationSummary,
  indianCentralGuidance,
  embassyGuidance,
  destinationLawGuidance,
  airlinePolicyGuidance,
  employerPolicyGuidance,
  universityPolicyGuidance,
  insurerPolicyGuidance,
  privateProviderNotes,
  taxAndFeeNote,
  sourceIds,
  confidenceState = RULE_CONFIDENCE_STATES.VERIFIED,
  conflictDetails = null,
  unknowns = [],
  translationNote = null,
  lastReviewedDate,
}) {
  return Object.freeze({
    originCode: 'IN',
    pairKey: `IN-${destinationCode}`,
    destinationCode,
    destinationName,
    scenario,
    hagueMember,
    hagueNote,
    authenticationPathway,
    authenticationSummary,
    indianCentralGuidance,
    embassyGuidance,
    destinationLawGuidance,
    airlinePolicyGuidance,
    employerPolicyGuidance,
    universityPolicyGuidance,
    insurerPolicyGuidance,
    privateProviderNotes,
    taxAndFeeNote,
    sourceIds: Object.freeze([...sourceIds]),
    confidenceState,
    conflictDetails,
    unknowns: Object.freeze([...unknowns]),
    translationNote,
    lastReviewedDate,
  })
}

/**
 * Sample unsupported/jurisdiction-unknown fixtures used in the UI selector
 * and test fixtures to prove explicit unsupported-country handling without
 * fabricating rules.
 */
export const UNSUPPORTED_JURISDICTION_FIXTURES = Object.freeze([
  { destinationCode: 'XX', destinationName: 'Other / Unlisted Country', scenario: SERVICE_CATEGORIES.OTHER_DOCUMENT_LOSS },
  { destinationCode: 'JP', destinationName: 'Japan (not yet curated)', scenario: SERVICE_CATEGORIES.OTHER_DOCUMENT_LOSS },
  { destinationCode: 'KR', destinationName: 'South Korea (not yet curated)', scenario: SERVICE_CATEGORIES.OTHER_DOCUMENT_LOSS },
])

/**
 * All destination options populated from supported rules + unsupported fixtures.
 */
export const ALL_DESTINATION_OPTIONS = Object.freeze(
  [/* will be populated per supported rule set */]
    .concat(UNSUPPORTED_JURISDICTION_FIXTURES.map((u) => ({
      code: u.destinationCode,
      name: u.destinationName,
      supported: false,
      confidenceState: RULE_CONFIDENCE_STATES.UNSUPPORTED,
      scenario: u.scenario,
    })))
)

/**
 * placeholder so the selector can reference ALL_DESTINATION_OPTIONS without
 * errors until the full supported-set is wired in the service file.
 */
ALL_DESTINATION_OPTIONS
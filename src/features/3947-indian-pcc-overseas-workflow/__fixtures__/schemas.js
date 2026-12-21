/**
 * Domain Schemas & Constants for Indian PCC for Overseas Use Workflow (#3947)
 *
 * Strictly models:
 * - Country pairs (origin -> destination)
 * - Four separated jurisdiction layers (Indian central, Indian state, destination law, private provider)
 * - Document / tax-note categories
 * - Authorities
 * - Evidence items
 * - Official primary sources with freshness, version history, reviewer notes & conflict flags
 * - Explicit workflow finite state machine
 */

export const FEATURE_ID = '3947-indian-pcc-overseas-workflow'
export const SCHEMA_VERSION = '1.0.0'

/**
 * Jurisdiction layers MUST stay explicitly separated so users never confuse
 * Indian central law, state police procedures, foreign receiving requirements,
 * and private outsourcing/courier/translation policies.
 */
export const JURISDICTION_LAYERS = Object.freeze({
  INDIAN_CENTRAL: 'indian_central',
  INDIAN_STATE: 'indian_state',
  DESTINATION_LAW: 'destination_law',
  PRIVATE_PROVIDER: 'private_provider',
})

export const JURISDICTION_LAYER_META = Object.freeze({
  [JURISDICTION_LAYERS.INDIAN_CENTRAL]: {
    id: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    label: 'Indian Central Government Rule',
    shortLabel: 'Indian Central',
    authorityScope: 'Ministry of External Affairs / Passport Seva / Indian Missions',
    isBindingLaw: true,
    plainSummary:
      'Governs PCC application eligibility, issuance via PSK/RPO or Indian Missions abroad, and MEA Apostille/Attestation.',
  },
  [JURISDICTION_LAYERS.INDIAN_STATE]: {
    id: JURISDICTION_LAYERS.INDIAN_STATE,
    label: 'Indian State Police Procedure',
    shortLabel: 'State Police',
    authorityScope: 'State / UT Police Verification Unit & Local Police Station',
    isBindingLaw: true,
    plainSummary:
      'Local address verification procedures vary by State/UT police department and cannot be generalised nationwide.',
  },
  [JURISDICTION_LAYERS.DESTINATION_LAW]: {
    id: JURISDICTION_LAYERS.DESTINATION_LAW,
    label: 'Destination-Country Receiving Requirement',
    shortLabel: 'Destination Law',
    authorityScope: 'Foreign Immigration, Regulatory, Employer, or Academic Authority',
    isBindingLaw: true,
    plainSummary:
      'Sets whether a PCC is required, which time period it must cover, and whether apostille, attestation, or translation applies.',
  },
  [JURISDICTION_LAYERS.PRIVATE_PROVIDER]: {
    id: JURISDICTION_LAYERS.PRIVATE_PROVIDER,
    label: 'Private Provider Policy (Non-Law)',
    shortLabel: 'Private Provider',
    authorityScope: 'Outsourcing Centres (e.g., VFS/BLS), Couriers, Translators, Facilitators',
    isBindingLaw: false,
    plainSummary:
      'Logistics, optional service fees, photo/courier rules, and booking slots set by third-party providers. Verify binding rules with the official government authority.',
  },
})

export const PCC_PURPOSES = Object.freeze([
  {
    id: 'immigration',
    label: 'Immigration / Permanent Residency / Long-Term Visa',
    description:
      'Police clearance submitted to a foreign immigration authority for residency, citizenship, or long-term visa review.',
  },
  {
    id: 'employment',
    label: 'Overseas Employment / Work Permit',
    description:
      'Police clearance requested by a foreign employer, licensing board, or labour/immigration agency for a work permit.',
  },
  {
    id: 'study',
    label: 'Higher Education / Student Visa',
    description:
      'Police clearance requested by a foreign university, placement host, or student visa office.',
  },
  {
    id: 'other',
    label: 'Other / Unspecified Overseas Use',
    description:
      'General preparation when the exact receiving body has not yet confirmed its requirement.',
  },
])

export const APPLICANT_LOCATIONS = Object.freeze([
  {
    id: 'india',
    label: 'Currently residing in India',
    channelLabel: 'Passport Seva Kendra (PSK) / POPSK / Regional Passport Office (RPO)',
  },
  {
    id: 'abroad',
    label: 'Currently residing outside India',
    channelLabel: 'Indian Embassy / High Commission / Consulate (or authorised outsourcing partner)',
  },
])

export const DOCUMENT_CATEGORIES = Object.freeze({
  POLICE_CLEARANCE: 'police_clearance_certificate',
  AUTHENTICATION_APOSTILLE: 'authentication_apostille',
  AUTHENTICATION_ATTESTATION: 'authentication_attestation',
  ADDRESS_EVIDENCE: 'address_history_evidence',
  SWORN_TRANSLATION: 'certified_translation',
  TAX_FEE_NOTE: 'fee_and_tax_guidance_note',
})

export const AUTHENTICATION_PATHWAYS = Object.freeze({
  APOSTILLE: 'apostille',
  EMBASSY_ATTESTATION: 'embassy_attestation',
  DIRECT_OR_VERIFY: 'direct_or_verify',
  UNKNOWN: 'unknown',
})

export const RULE_CONFIDENCE_STATES = Object.freeze({
  VERIFIED: 'verified',
  UNKNOWN: 'unknown',
  CONFLICTING_SOURCE: 'conflicting_source',
  STALE: 'stale',
  UNSUPPORTED: 'unsupported',
})

export const SOURCE_FRESHNESS_STATES = Object.freeze({
  FRESH: 'fresh',
  EXPIRING_SOON: 'expiring_soon',
  STALE: 'stale',
  UNKNOWN: 'unknown',
})

export const STALE_SOURCE_MAX_AGE_DAYS = 90
export const EXPIRING_SOON_DAYS = 60

export const WORKFLOW_STATES = Object.freeze({
  SELECT_SCOPE: 'select_scope',
  ADDRESS_HISTORY: 'address_history',
  APPOINTMENT_READINESS: 'appointment_readiness',
  STATUS_INTERPRETATION: 'status_interpretation',
  AUTHENTICATION_PATHWAY: 'authentication_pathway',
  CHECKLIST_READY: 'checklist_ready',
})

export const WORKFLOW_STEPS = Object.freeze([
  { id: WORKFLOW_STATES.SELECT_SCOPE, label: 'Scope & Route', shortLabel: 'Scope' },
  { id: WORKFLOW_STATES.ADDRESS_HISTORY, label: 'Address History', shortLabel: 'Addresses' },
  { id: WORKFLOW_STATES.APPOINTMENT_READINESS, label: 'Appointment Readiness', shortLabel: 'Readiness' },
  { id: WORKFLOW_STATES.STATUS_INTERPRETATION, label: 'Status Interpretation', shortLabel: 'Statuses' },
  { id: WORKFLOW_STATES.AUTHENTICATION_PATHWAY, label: 'Destination Authentication', shortLabel: 'Authentication' },
  { id: WORKFLOW_STATES.CHECKLIST_READY, label: 'Checklist & Export', shortLabel: 'Checklist' },
])

export const WORKFLOW_TRANSITIONS = Object.freeze({
  [WORKFLOW_STATES.SELECT_SCOPE]: [
    WORKFLOW_STATES.ADDRESS_HISTORY,
    WORKFLOW_STATES.APPOINTMENT_READINESS,
    WORKFLOW_STATES.STATUS_INTERPRETATION,
    WORKFLOW_STATES.AUTHENTICATION_PATHWAY,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.ADDRESS_HISTORY]: [
    WORKFLOW_STATES.SELECT_SCOPE,
    WORKFLOW_STATES.APPOINTMENT_READINESS,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.APPOINTMENT_READINESS]: [
    WORKFLOW_STATES.SELECT_SCOPE,
    WORKFLOW_STATES.ADDRESS_HISTORY,
    WORKFLOW_STATES.STATUS_INTERPRETATION,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.STATUS_INTERPRETATION]: [
    WORKFLOW_STATES.SELECT_SCOPE,
    WORKFLOW_STATES.APPOINTMENT_READINESS,
    WORKFLOW_STATES.AUTHENTICATION_PATHWAY,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.AUTHENTICATION_PATHWAY]: [
    WORKFLOW_STATES.SELECT_SCOPE,
    WORKFLOW_STATES.STATUS_INTERPRETATION,
    WORKFLOW_STATES.CHECKLIST_READY,
  ],
  [WORKFLOW_STATES.CHECKLIST_READY]: [
    WORKFLOW_STATES.SELECT_SCOPE,
    WORKFLOW_STATES.ADDRESS_HISTORY,
    WORKFLOW_STATES.APPOINTMENT_READINESS,
    WORKFLOW_STATES.STATUS_INTERPRETATION,
    WORKFLOW_STATES.AUTHENTICATION_PATHWAY,
  ],
})

export const RETENTION_OPTIONS = Object.freeze([
  { id: 'session_only', label: 'Current browser session only', days: 0 },
  { id: '7_days', label: 'Keep locally for 7 days', days: 7 },
  { id: '30_days', label: 'Keep locally for 30 days', days: 30 },
])

export const DISCLAIMER_STATEMENTS = Object.freeze([
  'This tool prepares guidance and checklists only. It does not file applications, book appointments, submit returns, or contact any authority.',
  'This tool never promises PCC issuance, visa approval, immigration acceptance, employment clearance, university admission, or tax outcomes.',
  'Authentication pathways, filing rules, and private-provider policies are distinct. For binding legal, immigration, or tax advice, consult a qualified licensed professional and the relevant official authority.',
  'Never enter passwords, OTPs, Aadhaar/PAN numbers, passport numbers, or upload identity-document scans into this tool.',
])

export function makeVersionEntry({ version, date, summary, author = 'Civic-Help-Setu Maintainers' }) {
  return Object.freeze({ version, date, summary, author })
}

export function makeSource({
  id,
  title,
  canonicalUrl,
  issuingAuthority,
  jurisdictionLayer,
  documentCategory = DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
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

export function makeCountryPairRule({
  destinationCode,
  destinationName,
  hagueMember,
  hagueNote,
  authenticationPathway,
  authenticationSummary,
  receivingAuthorities,
  purposeGuidance,
  stateProcedureNote,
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
    hagueMember,
    hagueNote,
    authenticationPathway,
    authenticationSummary,
    receivingAuthorities: Object.freeze([...receivingAuthorities]),
    purposeGuidance: Object.freeze({ ...purposeGuidance }),
    stateProcedureNote,
    privateProviderNotes: Object.freeze([...privateProviderNotes]),
    taxAndFeeNote,
    sourceIds: Object.freeze([...sourceIds]),
    confidenceState,
    conflictDetails,
    unknowns: Object.freeze([...unknowns]),
    translationNote,
    lastReviewedDate,
  })
}

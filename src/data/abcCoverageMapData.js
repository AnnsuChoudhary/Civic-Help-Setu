/**
 * Municipal Animal Birth Control (ABC) Programme Coverage and
 * Sterilization Transparency Map — Structured Reference Data
 *
 * Civic Help Setu is an independent civic-information platform.
 * This module contains:
 * - Official national statutory/portal reference URLs (top-level public portals)
 * - Clearly labelled illustrative/template local transparency records demonstrating
 *   verified, stale, conflicting, incomplete, unavailable, and superseded states
 * - Aggregate-only schematic map zone definitions (zero feeder/animal coordinates)
 * - Zero fabricated live sterilization counts, contractor phone numbers, emails,
 *   tender values, fees, deadlines, or personal data.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_STALE_DAYS = 90;

export const CONTENT_TYPES = Object.freeze({
  OFFICIAL_SOURCE: 'official_source',
  GENERAL_GUIDANCE: 'general_guidance',
});

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'unverified',
  'stale',
  'conflicting',
  'incomplete',
  'unavailable',
  'superseded',
]);

export const RECORD_CATEGORIES = Object.freeze([
  {
    id: 'framework',
    label: 'Statutory Rule & Policy Framework',
    plainHint: 'National rules defining humane ABC procedures and monitoring.',
  },
  {
    id: 'facility',
    label: 'Verified Programme Location',
    plainHint: 'Registered ABC centres or municipal veterinary desks (aggregate area only).',
  },
  {
    id: 'contractor',
    label: 'Published Contractor / AWO Disclosure',
    plainHint: 'Authorized Animal Welfare Organisation or service agency disclosure records.',
  },
  {
    id: 'coverage',
    label: 'Aggregate Sterilization Coverage',
    plainHint: 'Zone-level published targets vs authority-reported totals (no live counts).',
  },
  {
    id: 'complaint_channel',
    label: 'Official Complaint & Escalation Channel',
    plainHint: 'Authority-specific grievance desks for programme compliance or service gaps.',
  },
]);

export const JURISDICTION_LEVELS = Object.freeze([
  {
    id: 'national',
    label: 'National / Central',
    shortLabel: 'National',
    ruleNote: 'Sets overarching ABC Rules, 2023 under the PCA Act, 1960 and AWBI recognition standards. Does not run daily ward captures.',
  },
  {
    id: 'state',
    label: 'State / UT',
    shortLabel: 'State / UT',
    ruleNote: 'State Animal Welfare Boards and Urban Development departments supervise compliance and state-level advisories.',
  },
  {
    id: 'district',
    label: 'District',
    shortLabel: 'District',
    ruleNote: 'District administration and SPCA units coordinate inter-agency monitoring and public-notice escalation.',
  },
  {
    id: 'municipal',
    label: 'Municipal / ULB',
    shortLabel: 'Municipal',
    ruleNote: 'Local bodies operate ABC centres, engage AWBI-recognised agencies, publish schedules, and handle ward complaints.',
  },
  {
    id: 'agency',
    label: 'Agency / Board',
    shortLabel: 'Agency',
    ruleNote: 'Statutory boards or authorised public health agencies publishing technical standards and medical referral guidance.',
  },
]);

export const COVERAGE_BANDS = Object.freeze([
  {
    id: 'verified_published',
    label: 'Official notice verified',
    shortLabel: 'Verified',
    fill: '#d1fae5',
    stroke: '#047857',
    text: '#065f46',
    description: 'Authoritative programme source reviewed within freshness window (not a live headcount).',
  },
  {
    id: 'partial_or_incomplete',
    label: 'Partial / incomplete disclosure',
    shortLabel: 'Incomplete',
    fill: '#fef3c7',
    stroke: '#b45309',
    text: '#78350f',
    description: 'Facility or contractor reference published without full period, AWBI recognition, or target breakdown.',
  },
  {
    id: 'stale_needs_reverify',
    label: 'Stale — needs re-verification',
    shortLabel: 'Stale',
    fill: '#ffedd5',
    stroke: '#c2410c',
    text: '#7c2d12',
    description: 'Past its review window; re-check the issuing authority portal before citing.',
  },
  {
    id: 'conflicting_records',
    label: 'Conflicting published claims',
    shortLabel: 'Conflicting',
    fill: '#fee2e2',
    stroke: '#b91c1c',
    text: '#7f1d1d',
    description: 'Two published notices differ on zone assignment or contractor period; flagged for review.',
  },
  {
    id: 'not_published',
    label: 'Data unavailable / not published',
    shortLabel: 'Unavailable',
    fill: '#e2e8f0',
    stroke: '#475569',
    text: '#1e293b',
    description: 'No current authority-verified zone coverage dataset is linked.',
  },
]);

/**
 * Aggregate-only schematic map zones (NO real addresses, NO GPS coordinates, NO feeder pins).
 * Illustrates how municipal coverage transparency maps organise zone-level disclosures safely.
 */
export const SCHEMATIC_MAP_ZONES = Object.freeze([
  {
    id: 'zone-north-template',
    code: 'Z-A',
    label: 'Illustrative Zone A (North Sector)',
    jurisdictionLevel: 'municipal',
    band: 'partial_or_incomplete',
    x: 24,
    y: 26,
    width: 184,
    height: 126,
    facilityCountNote: 'Template slot — verify local ULB list',
    contractorDisclosureNote: 'Sample incomplete disclosure linked below',
    coverageNote: 'No live municipal feed connected',
  },
  {
    id: 'zone-central-template',
    code: 'Z-B',
    label: 'Illustrative Zone B (Central Core)',
    jurisdictionLevel: 'municipal',
    band: 'verified_published',
    x: 228,
    y: 26,
    width: 184,
    height: 126,
    facilityCountNote: 'Template slot — municipal HQ reference',
    contractorDisclosureNote: 'See statutory benchmark record',
    coverageNote: 'Official rules linked; counts not fabricated',
  },
  {
    id: 'zone-east-template',
    code: 'Z-C',
    label: 'Illustrative Zone C (East Belt)',
    jurisdictionLevel: 'municipal',
    band: 'stale_needs_reverify',
    x: 432,
    y: 26,
    width: 184,
    height: 126,
    facilityCountNote: 'Template slot — review due',
    contractorDisclosureNote: 'Prior-period record flagged stale',
    coverageNote: 'Re-verify current notice on ULB portal',
  },
  {
    id: 'zone-west-template',
    code: 'Z-D',
    label: 'Illustrative Zone D (West Belt)',
    jurisdictionLevel: 'district',
    band: 'conflicting_records',
    x: 24,
    y: 176,
    width: 184,
    height: 126,
    facilityCountNote: 'Template slot — boundary dispute note',
    contractorDisclosureNote: 'Two notices cite differing periods',
    coverageNote: 'Flagged conflicting — do not merge',
  },
  {
    id: 'zone-south-template',
    code: 'Z-E',
    label: 'Illustrative Zone E (South Ward Group)',
    jurisdictionLevel: 'municipal',
    band: 'not_published',
    x: 228,
    y: 176,
    width: 184,
    height: 126,
    facilityCountNote: 'No verified centre record linked',
    contractorDisclosureNote: 'Not published in connected records',
    coverageNote: 'Request public disclosure from ULB',
  },
  {
    id: 'zone-state-oversight',
    code: 'REG',
    label: 'State / Agency Oversight Layer',
    jurisdictionLevel: 'state',
    band: 'verified_published',
    x: 432,
    y: 176,
    width: 184,
    height: 126,
    facilityCountNote: 'Policy & grievance escalation tier',
    contractorDisclosureNote: 'AWBI / SAWB monitoring layer',
    coverageNote: 'Supervises municipal compliance',
  },
]);

export const INITIAL_ABC_RECORDS = Object.freeze([
  {
    id: 'abc-nat-rules-2023',
    title: 'Animal Birth Control Rules, 2023 (National Statutory Framework)',
    category: 'framework',
    issuingAuthority: 'Ministry of Fisheries, Animal Husbandry & Dairying (DAHD)',
    jurisdictionLevel: 'national',
    jurisdictionName: 'All India (Central Statutory Rules)',
    state: 'All States / UTs',
    district: 'Not applicable',
    municipality: 'Not applicable',
    zoneId: 'zone-central-template',
    sourceUrl: 'https://dahd.nic.in/',
    publicationDate: '2023-03-10',
    effectiveDate: '2023-03-10',
    lastVerifiedAt: '2026-12-15',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'verified',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Establishes mandatory humane Catch-Neuter-Vaccinate-Release (CNVR) procedures, Local ABC Monitoring Committees, post-operative care, and release back to the same locality under the Prevention of Cruelty to Animals Act, 1960.',
    plainLanguageNextStep:
      'Use these national rules as your legal baseline, then check your specific municipal corporation page for local centres, tenders, and schedules.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: null,
    sourceVersion: 'v2.0',
    amendmentHistory: [
      {
        version: 'v1.0',
        date: '2001-12-24',
        note: 'Animal Birth Control (Dogs) Rules, 2001 — superseded by ABC Rules, 2023.',
      },
      {
        version: 'v2.0',
        date: '2023-03-10',
        note: 'Replaced 2001 rules; strengthened Local ABC Monitoring Committee & AWBI recognition mandates.',
      },
    ],
    reviewFlags: [],
    reviewerNotes: 'National top-level ministry portal verified; check Gazette/India Code for any later amendments.',
  },
  {
    id: 'abc-nat-awbi-recognition',
    title: 'AWBI Recognition Standards for ABC Implementing Agencies',
    category: 'contractor',
    issuingAuthority: 'Animal Welfare Board of India (AWBI)',
    jurisdictionLevel: 'agency',
    jurisdictionName: 'National Statutory Board',
    state: 'All States / UTs',
    district: 'Not applicable',
    municipality: 'Not applicable',
    zoneId: 'zone-state-oversight',
    sourceUrl: 'https://awbi.gov.in/',
    publicationDate: '2023-04-01',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-10',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'verified',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Under the ABC Rules, 2023, municipalities must assign sterilization work only to AWBI-recognised Animal Welfare Organisations (AWOs) or properly constituted municipal veterinary teams with compliant facilities.',
    plainLanguageNextStep:
      'When checking a published contractor in your town, confirm whether the agency appears on AWBI’s current recognition list — never rely on verbal claims.',
    contractorDisclosure: {
      entityName: 'Reference criterion (check specific municipal tender)',
      awbiRecognitionStatus: 'Required under ABC Rules, 2023',
      tenderRef: 'Not stated (varies by municipality)',
      contractPeriod: 'Not stated (varies by tender)',
      scope: 'Humane capture, sterilization, anti-rabies vaccination, post-op care, same-site release',
      disclosureStatus: 'Statutory benchmark',
    },
    coverageMetrics: null,
    complaintChannel: null,
    sourceVersion: 'v1.1',
    amendmentHistory: [
      {
        version: 'v1.0',
        date: '2023-04-01',
        note: 'Initial reference pointer to AWBI portal standards.',
      },
      {
        version: 'v1.1',
        date: '2026-12-10',
        note: 'Clarified distinction between national recognition criteria and local tender disclosure.',
      },
    ],
    reviewFlags: [],
    reviewerNotes: 'Top-level official statutory board portal.',
  },
  {
    id: 'abc-nat-old-2001-rules',
    title: 'Animal Birth Control (Dogs) Rules, 2001 [Historical — Superseded]',
    category: 'framework',
    issuingAuthority: 'Central Government / India Code Archive',
    jurisdictionLevel: 'national',
    jurisdictionName: 'All India (Historical)',
    state: 'All States / UTs',
    district: 'Not applicable',
    municipality: 'Not applicable',
    zoneId: 'zone-central-template',
    sourceUrl: 'https://www.indiacode.nic.in/',
    publicationDate: '2001-12-24',
    effectiveDate: '2001-12-24',
    lastVerifiedAt: '2026-10-01',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'superseded',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Kept strictly for amendment history and comparing older municipal tender documents. Replaced in full by the Animal Birth Control Rules, 2023.',
    plainLanguageNextStep:
      'If a municipal notice still cites the 2001 rules alone, flag the notice for update and reference the current ABC Rules, 2023.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: null,
    sourceVersion: 'v1.0-superseded',
    amendmentHistory: [
      {
        version: 'v1.0-superseded',
        date: '2023-03-10',
        note: 'Superseded by Animal Birth Control Rules, 2023 (abc-nat-rules-2023).',
      },
    ],
    reviewFlags: ['superseded'],
    reviewerNotes: 'Retained for audit lineage; do not cite as active law.',
  },
  {
    id: 'abc-agency-nrcp-rabies',
    title: 'National Rabies Control Programme (NRCP) — Human Care Boundary',
    category: 'complaint_channel',
    issuingAuthority: 'National Centre for Disease Control (NCDC), MoHFW',
    jurisdictionLevel: 'agency',
    jurisdictionName: 'National Public Health Agency',
    state: 'All States / UTs',
    district: 'Not applicable',
    municipality: 'Not applicable',
    zoneId: 'zone-state-oversight',
    sourceUrl: 'https://ncdc.mohfw.gov.in/',
    publicationDate: '2024-01-15',
    effectiveDate: '2024-01-15',
    lastVerifiedAt: '2026-11-30',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'verified',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Separates urgent human bite treatment (Post-Exposure Prophylaxis at public hospitals) from municipal dog sterilization tracking. Never delay medical care while submitting an ABC programme enquiry.',
    plainLanguageNextStep:
      'For any animal bite or scratch, visit a public hospital/clinic immediately for wound washing and ARV assessment; use this map only for municipal ABC programme transparency.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: {
      channelName: 'Public Hospital / NRCP Health Guidance (NOT an ABC complaint desk)',
      escalationTier: 'Emergency Medical Boundary',
      applicableMatter: 'Human bite/scratch medical care and ARV guidance',
      nonApplicableNote: 'Do not send sterilization tender or contractor complaints to clinical bite desks.',
    },
    sourceVersion: 'v1.0',
    amendmentHistory: [],
    reviewFlags: [],
    reviewerNotes: 'Verified official public-health boundary link.',
  },
  {
    id: 'abc-nat-cpgrams-channel',
    title: 'CPGRAMS — Central Public Grievance Portal (Central Matters Only)',
    category: 'complaint_channel',
    issuingAuthority: 'DARPG, Government of India',
    jurisdictionLevel: 'national',
    jurisdictionName: 'Central Government Jurisdiction Only',
    state: 'All States / UTs',
    district: 'Not applicable',
    municipality: 'Not applicable',
    zoneId: 'zone-central-template',
    sourceUrl: 'https://pgportal.gov.in/',
    publicationDate: '2024-06-01',
    effectiveDate: '2024-06-01',
    lastVerifiedAt: '2026-12-05',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'verified',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Central Government grievance portal. Municipal ABC centre operations, street captures, and contractor bills generally fall under State/ULB jurisdiction — use CPGRAMS only for central ministry or AWBI-level administrative matters.',
    plainLanguageNextStep:
      'First submit programme or contractor complaints to your municipality’s official portal or Veterinary Officer; escalate upward only within the right jurisdiction.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: {
      channelName: 'CPGRAMS (Central Grievance Portal)',
      escalationTier: 'Tier 3 — Central Ministries / Statutory Oversight',
      applicableMatter: 'Central department or statutory oversight issues only',
      nonApplicableNote: 'Routine ward-level sterilization complaints belong with the Municipal Corporation/ULB.',
    },
    sourceVersion: 'v1.0',
    amendmentHistory: [],
    reviewFlags: [],
    reviewerNotes: 'Jurisdiction boundary explicitly highlighted.',
  },
  {
    id: 'abc-state-services-portal',
    title: 'State & District Municipal Portal Discovery (India Services Portal)',
    category: 'complaint_channel',
    issuingAuthority: 'National Informatics Centre / State Urban Development Depts',
    jurisdictionLevel: 'state',
    jurisdictionName: 'State / UT Directory Gateway',
    state: 'Select your State / UT on official portal',
    district: 'Select your district on official portal',
    municipality: 'Not applicable',
    zoneId: 'zone-state-oversight',
    sourceUrl: 'https://services.india.gov.in/',
    publicationDate: '2024-02-01',
    effectiveDate: '2024-02-01',
    lastVerifiedAt: '2026-11-20',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'verified',
    contentType: CONTENT_TYPES.OFFICIAL_SOURCE,
    summary:
      'Use this official directory gateway to locate your State Urban Development Department, State Animal Welfare Board (SAWB), and municipal grievance portal without relying on unverified social media posts.',
    plainLanguageNextStep:
      'Locate your State/UT Urban Local Body portal, verify the responsible Veterinary/ABC Officer desk, and record the official notice date before acting.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: {
      channelName: 'State / UT Municipal Grievance Discovery Gateway',
      escalationTier: 'Tier 2 — State Urban Development / SAWB',
      applicableMatter: 'Locating state-level oversight and unresolved municipal escalations',
      nonApplicableNote: 'Does not accept direct complaints on Civic Help Setu.',
    },
    sourceVersion: 'v1.0',
    amendmentHistory: [],
    reviewFlags: [],
    reviewerNotes: 'Official portal gateway; individual state portals vary.',
  },
  {
    id: 'abc-muni-north-incomplete',
    title: 'Illustrative Zone A — ABC Centre & Contractor Disclosure Template',
    category: 'contractor',
    issuingAuthority: 'Example Municipal Veterinary Wing (Illustrative Template)',
    jurisdictionLevel: 'municipal',
    jurisdictionName: 'Illustrative Municipal Body — Zone A',
    state: 'Not stated (Template)',
    district: 'Not stated (Template)',
    municipality: 'Template ULB (Replace via verified review)',
    zoneId: 'zone-north-template',
    sourceUrl: 'https://mohua.gov.in/',
    publicationDate: '2026-08-01',
    effectiveDate: 'Not stated',
    lastVerifiedAt: '2026-11-01',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'incomplete',
    contentType: CONTENT_TYPES.GENERAL_GUIDANCE,
    summary:
      'Illustrative record demonstrating how an incomplete published contractor disclosure is flagged when effective dates, tender reference, or AWBI recognition validity are missing.',
    plainLanguageNextStep:
      'Ask the municipality via public enquiry or RTI for the missing AWBI recognition copy, contract period, and monthly zone-wise sterilization count.',
    contractorDisclosure: {
      entityName: 'Template — Authorized AWO Slot (Not a real entity)',
      awbiRecognitionStatus: 'Incomplete — certificate expiry not stated',
      tenderRef: 'Not stated',
      contractPeriod: 'Not stated',
      scope: 'Sterilization & anti-rabies vaccination (zone-level scope unconfirmed)',
      disclosureStatus: 'Incomplete disclosure',
    },
    coverageMetrics: null,
    complaintChannel: null,
    sourceVersion: 'v0.9-template',
    amendmentHistory: [],
    reviewFlags: ['incomplete'],
    reviewerNotes: 'Illustrative template — never treat as an actual municipal contract.',
  },
  {
    id: 'abc-muni-east-stale',
    title: 'Illustrative Zone C — Prior-Period Aggregate Coverage Disclosure',
    category: 'coverage',
    issuingAuthority: 'Example Municipal Health & ABC Cell (Illustrative Template)',
    jurisdictionLevel: 'municipal',
    jurisdictionName: 'Illustrative Municipal Body — Zone C',
    state: 'Not stated (Template)',
    district: 'Not stated (Template)',
    municipality: 'Template ULB (Replace via verified review)',
    zoneId: 'zone-east-template',
    sourceUrl: 'https://mohua.gov.in/',
    publicationDate: '2025-11-10',
    effectiveDate: '2025-11-10',
    lastVerifiedAt: '2026-04-12',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'stale',
    contentType: CONTENT_TYPES.GENERAL_GUIDANCE,
    summary:
      'Demonstrates stale-source detection when an aggregate sterilization disclosure passes its 90-day verification window. Planned targets are never shown as completed counts.',
    plainLanguageNextStep:
      'Treat expired coverage snapshots as historical only; check the municipal annual/monthly ABC report for current verified totals.',
    contractorDisclosure: null,
    coverageMetrics: {
      reportingPeriod: 'Historical Template Slot (FY period not live)',
      plannedTarget: 'Not stated (illustrative only)',
      authorityReportedCompleted: 'Not stated (no live feed connected)',
      arvDosesReported: 'Not stated',
      completionBasis: 'Must be backed by signed Monitoring Committee monthly return',
      isIllustrative: true,
    },
    complaintChannel: null,
    sourceVersion: 'v1.0-template',
    amendmentHistory: [
      {
        version: 'v1.0-template',
        date: '2026-04-12',
        note: 'Initial template verification date; subsequently expired past 90-day threshold.',
      },
    ],
    reviewFlags: ['stale'],
    reviewerNotes: 'Automatically flagged stale relative to current review cycle.',
  },
  {
    id: 'abc-dist-west-conflicting',
    title: 'Illustrative Zone D — Overlapping Municipal / District Boundary Notice',
    category: 'facility',
    issuingAuthority: 'Example District ABC Monitoring Coordination Note (Illustrative)',
    jurisdictionLevel: 'district',
    jurisdictionName: 'Illustrative District — Zone D Boundary',
    state: 'Not stated (Template)',
    district: 'Template District',
    municipality: 'Boundary under clarification',
    zoneId: 'zone-west-template',
    sourceUrl: 'https://services.india.gov.in/',
    publicationDate: '2026-09-15',
    effectiveDate: '2026-09-15',
    lastVerifiedAt: '2026-10-20',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'conflicting',
    contentType: CONTENT_TYPES.GENERAL_GUIDANCE,
    summary:
      'Demonstrates how conflicting jurisdiction notices (e.g., two agencies naming the same ward perimeter) are flagged for review rather than silently merged into one checklist.',
    plainLanguageNextStep:
      'Confirm in writing with the District Office or Municipal Commissioner which authority holds active ABC responsibility before filing a service complaint.',
    contractorDisclosure: null,
    coverageMetrics: null,
    complaintChannel: {
      channelName: 'District Office / Local ABC Monitoring Committee Enquiry',
      escalationTier: 'Tier 1/2 — Boundary Clarification',
      applicableMatter: 'Resolving overlapping municipal vs peri-urban/district jurisdiction',
      nonApplicableNote: 'Do not infer legal boundary ownership from schematic map placement.',
    },
    sourceVersion: 'v1.0-conflict',
    amendmentHistory: [
      {
        version: 'v1.0-conflict',
        date: '2026-10-20',
        note: 'Flagged conflicting due to overlapping peri-urban notice claims.',
      },
    ],
    reviewFlags: ['conflicting'],
    reviewerNotes: 'Pending official boundary clarification from district/ULB records.',
  },
  {
    id: 'abc-muni-south-unavailable',
    title: 'Illustrative Zone E — Live Municipal Coverage Feed Unavailable',
    category: 'coverage',
    issuingAuthority: 'Not linked (No live municipal API connected)',
    jurisdictionLevel: 'municipal',
    jurisdictionName: 'Illustrative Municipal Body — Zone E',
    state: 'Not stated (Template)',
    district: 'Not stated (Template)',
    municipality: 'Template ULB',
    zoneId: 'zone-south-template',
    sourceUrl: 'https://mohua.gov.in/',
    publicationDate: 'Not stated',
    effectiveDate: 'Not stated',
    lastVerifiedAt: '2026-12-01',
    freshnessDaysThreshold: DEFAULT_STALE_DAYS,
    verificationStatus: 'unavailable',
    contentType: CONTENT_TYPES.GENERAL_GUIDANCE,
    summary:
      'No verified live sterilization dashboard or facility dataset is currently published for this template zone. Civic Help Setu never fills unavailable gaps with estimates or guessed numbers.',
    plainLanguageNextStep:
      'Use the municipal grievance desk or file a concise RTI request asking for the number of sterilizations completed, AWBI-recognised agency name, and monitoring committee minutes.',
    contractorDisclosure: null,
    coverageMetrics: {
      reportingPeriod: 'Unavailable',
      plannedTarget: 'Unavailable',
      authorityReportedCompleted: 'Unavailable',
      arvDosesReported: 'Unavailable',
      completionBasis: 'Not published in connected records',
      isIllustrative: true,
    },
    complaintChannel: null,
    sourceVersion: 'v0.1-unavailable',
    amendmentHistory: [],
    reviewFlags: ['unavailable'],
    reviewerNotes: 'Honest data-gap marker; do not substitute synthetic counts.',
  },
]);

export const GUIDED_WORKFLOW_STEPS = Object.freeze([
  {
    step: 1,
    title: 'Confirm your exact local authority',
    description:
      'Identify whether your street falls under a Municipal Corporation, Municipality, Cantonment Board, or Gram Panchayat. Never combine rules from two different authorities.',
  },
  {
    step: 2,
    title: 'Separate emergency bite care from ABC oversight',
    description:
      'If someone was bitten or scratched, seek public hospital wound washing and ARV care immediately. Programme transparency enquiries come second.',
  },
  {
    step: 3,
    title: 'Verify the published centre & AWBI-recognised agency',
    description:
      'Check if the municipality lists an authorised ABC centre, valid AWBI recognition for the contractor/AWO, and a current contract period.',
  },
  {
    step: 4,
    title: 'Read aggregate coverage critically',
    description:
      'Separate planned targets from signed authority-reported completed sterilizations. Mark missing or stale numbers as unavailable rather than guessing.',
  },
  {
    step: 5,
    title: 'Keep observations safe, humane, and non-personal',
    description:
      'Do not attempt to capture or relocate animals, do not share feeder addresses or personal IDs, and keep private notes clearly labelled as non-official.',
  },
  {
    step: 6,
    title: 'Use the right complaint tier & save your acknowledgement',
    description:
      'Start with your Municipal Veterinary Officer or Local ABC Monitoring Committee, keep your reference number, and print a redacted summary if escalating upward.',
  },
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'abc-ev-jurisdiction',
    label: 'Confirmed exact municipality / ward / local body name',
    tier: 'required',
    hint: 'Avoid mixing municipal corporation rules with district or cantonment rules.',
  },
  {
    id: 'abc-ev-source-url',
    label: 'Saved official notice or portal URL and publication date',
    tier: 'required',
    hint: 'Social media screenshots alone are unverified; pair them with the official notice link.',
  },
  {
    id: 'abc-ev-emergency-check',
    label: 'Confirmed this is an ABC programme enquiry (not an active bite emergency)',
    tier: 'required',
    hint: 'Active bites/scratches must go directly to medical care (public hospital / NRCP guidance).',
  },
  {
    id: 'abc-ev-no-sensitive-data',
    label: 'Removed personal IDs, phone numbers, emails, and exact feeder addresses',
    tier: 'required',
    hint: 'Protects resident privacy and prevents retaliation or unlawful animal relocation.',
  },
  {
    id: 'abc-ev-awbi-check',
    label: 'Checked whether the implementing agency cites AWBI recognition',
    tier: 'optional',
    hint: 'Helpful when reviewing published contractor disclosures or preparing an RTI query.',
  },
  {
    id: 'abc-ev-target-vs-actual',
    label: 'Noted whether published numbers are planned targets or completed totals',
    tier: 'optional',
    hint: 'Do not treat an announced annual target as completed coverage.',
  },
  {
    id: 'abc-ev-rti-draft',
    label: 'Prepared concise question for missing/stale monthly Monitoring Committee returns',
    tier: 'optional',
    hint: 'Useful when a zone shows unavailable or stale disclosures.',
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'ABC Rules, 2023',
    plainMeaning:
      'National rules notified under the Prevention of Cruelty to Animals Act, 1960 governing humane sterilization, vaccination, and release of community dogs. Replaces the 2001 rules.',
  },
  {
    term: 'AWBI',
    plainMeaning:
      'Animal Welfare Board of India — the statutory advisory and recognition body that sets standards for ABC implementing agencies.',
  },
  {
    term: 'AWO',
    plainMeaning:
      'Animal Welfare Organisation — an NGO or society that must hold valid AWBI recognition before carrying out municipal ABC surgery.',
  },
  {
    term: 'CNVR',
    plainMeaning:
      'Catch-Neuter-Vaccinate-Release — the required humane process where dogs are captured humanely, sterilized, given anti-rabies vaccination, observed post-op, and returned to the same locality.',
  },
  {
    term: 'Local ABC Monitoring Committee',
    plainMeaning:
      'A mandatory local committee responsible for reviewing programme compliance, post-op care, monthly sterilization returns, and grievance resolution.',
  },
  {
    term: 'Ear-Notch (V-Notch)',
    plainMeaning:
      'A standard humane visual mark made during sterilization surgery so vaccinated/sterilized dogs are not unnecessarily recaptured.',
  },
  {
    term: 'Aggregate Coverage',
    plainMeaning:
      'Summary zone- or ward-level totals published by an authority (for example, monthly completed surgeries and ARV doses) without revealing exact private addresses or feeder locations.',
  },
  {
    term: 'Superseded Record',
    plainMeaning:
      'An older rule, tender, or notice replaced by a newer official version. Kept for transparency history but must not be cited as active law.',
  },
]);

export const RELATED_WORKSPACES = Object.freeze([
  {
    to: '/stray-animal-workspace',
    label: 'Stray Animal & Rabies PEP Workspace',
    scope: 'Emergency Rabies PEP calculator, ABC Rules 2023 compliance audit card, feeder charter & statutory drafter.',
  },
  {
    to: '/municipal-animal-birth-control-directory',
    label: 'Municipal ABC Service Directory',
    scope: 'Basic service-finder checklist for identifying the local municipal ABC authority.',
  },
  {
    to: '/animal-birth-control-schedule',
    label: 'ABC Schedule & Coverage Template',
    scope: 'Simple ward schedule note-taking template separating planned vs completed work.',
  },
  {
    to: '/municipal-animal-birth-control-transparency-register',
    label: 'ABC Transparency Register',
    scope: 'Form-style register checklist for service categories and safe-distance guidance.',
  },
]);

/**
 * @file communityPondEncroachmentData.js
 * @description Structured, jurisdiction-separated reference data and illustrative
 * synthetic records for the Community Pond Encroachment Complaint Evidence and
 * Restoration Follow-Up workspace (#6088).
 *
 * Honesty & provenance policy:
 * - Only verified authoritative national/public root URLs are referenced.
 * - Illustrative pond entries and notice placeholders are explicitly marked as
 *   synthetic (`SYNTH-CIVIC-SETU-v1`) with zero real personal data, live case
 *   numbers, phone numbers, emails, fees, deadlines, or guaranteed outcomes.
 * - Authority-specific checklists are strictly separated by jurisdiction tier
 *   and must never be merged into one unqualified checklist.
 */

export const POND_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_POND_SCHEMA_VERSIONS = ['1.0.0'];
export const POND_SYNTHETIC_WATERMARK = 'SYNTH-CIVIC-SETU-v1';
export const DEFAULT_POND_REFERENCE_DATE = '2026-12-27';

export const FRESHNESS_THRESHOLDS_DAYS = {
  staleAfterDays: 90,
  expiringSoonDays: 30,
};

export const JURISDICTION_TIERS = [
  {
    id: 'national',
    label: 'National / Central',
    shortLabel: 'National',
    authorityBoundary: 'Central ministries, statutory boards, and central tribunals',
    disclaimer:
      'National frameworks set policy, statutory standards, and central grievance portals. They do not replace state land-revenue or municipal encroachment notices.',
  },
  {
    id: 'state',
    label: 'State / UT',
    shortLabel: 'State / UT',
    authorityBoundary: 'State Revenue, Irrigation/Water Resources, Wetland Authority, and State Pollution Control Boards',
    disclaimer:
      'Land records, lake/pond protection acts, and statutory restoration rules vary by State/UT. Always confirm the notification published by your specific State/UT.',
  },
  {
    id: 'district',
    label: 'District',
    shortLabel: 'District',
    authorityBoundary: 'District Collector / Magistrate, Tehsil / Revenue Office, and District Survey Office',
    disclaimer:
      'District revenue offices maintain land classification and survey demarcation. Procedures depend on the applicable State land-revenue code.',
  },
  {
    id: 'municipal',
    label: 'Municipal / Local Body',
    shortLabel: 'Municipal / ULB',
    authorityBoundary: 'Municipal Corporation, Municipality, Nagar Panchayat, or Gram Panchayat',
    disclaimer:
      'Urban Local Bodies and Panchayats generally oversee local storm-water inlets, silt clearance, fencing, and routine pond upkeep within their boundary.',
  },
  {
    id: 'agency',
    label: 'Agency / Statutory Board',
    shortLabel: 'Agency / Board',
    authorityBoundary: 'Lake Development Authority, State Wetland Authority, or Pollution Control Board',
    disclaimer:
      'Special-purpose agencies and boards only hold authority over notified waterbodies or pollution standards specified in their mandate.',
  },
];

export const JURISDICTION_TIER_MAP = Object.freeze(
  Object.fromEntries(JURISDICTION_TIERS.map((tier) => [tier.id, tier]))
);

export const VERIFICATION_STATUS_META = Object.freeze({
  verified: {
    id: 'verified',
    label: 'Verified source',
    tone: 'success',
    description: 'Authoritative public source checked within the current 90-day review window.',
  },
  stale: {
    id: 'stale',
    label: 'Stale — re-verify',
    tone: 'warning',
    description: 'Last verified more than 90 days ago. Confirm current status directly on the official portal.',
  },
  conflicting: {
    id: 'conflicting',
    label: 'Conflicting info',
    tone: 'danger',
    description: 'Conflicting details exist across referenced sources; flagged for human review.',
  },
  incomplete: {
    id: 'incomplete',
    label: 'Incomplete record',
    tone: 'warning',
    description: 'One or more required provenance fields (authority, source URL, or dates) are missing.',
  },
  unavailable: {
    id: 'unavailable',
    label: 'Source unavailable',
    tone: 'danger',
    description: 'Official link or document could not be retrieved during the latest check.',
  },
  superseded: {
    id: 'superseded',
    label: 'Superseded',
    tone: 'neutral',
    description: 'Replaced by a newer notice or circular. Retained for amendment history only.',
  },
  expired: {
    id: 'expired',
    label: 'Expired window',
    tone: 'warning',
    description: 'The referenced consultation or notice period has passed its listed effective end date.',
  },
  unverified: {
    id: 'unverified',
    label: 'Unverified / pending review',
    tone: 'neutral',
    description: 'Not yet checked against an official source by a reviewer.',
  },
});

export const ORIGIN_TYPES = Object.freeze({
  OFFICIAL_RECORD: 'official_public_record',
  USER_NOTE: 'user_entered_note',
  GENERAL_GUIDANCE: 'general_guidance',
});

export const ORIGIN_LABELS = Object.freeze({
  official_public_record: 'Official public record (source-linked)',
  user_entered_note: 'User-entered observation (NOT official status)',
  general_guidance: 'General civic guidance (not legal advice)',
});

export const RECORD_TYPES = [
  { id: 'service', label: 'Official complaint / portal channel' },
  { id: 'notice', label: 'Public notice / directive' },
  { id: 'dataset', label: 'Public map / survey dataset' },
  { id: 'restoration_plan', label: 'Restoration work plan reference' },
  { id: 'tribunal_process', label: 'Tribunal / statutory process' },
];

export const WORKFLOW_STEPS = [
  {
    id: 'identify',
    stepNumber: 1,
    title: 'Identify the responsible authority',
    summary: 'Confirm whether your pond falls under Municipal/Panchayat, District Revenue, State Water/Wetland, or an Agency mandate.',
    guidanceType: 'general_guidance',
  },
  {
    id: 'verify_records',
    stepNumber: 2,
    title: 'Check published public records',
    summary: 'Review land classification, survey boundaries, and any active or superseded official notices — noting freshness warnings.',
    guidanceType: 'general_guidance',
  },
  {
    id: 'prepare_checklist',
    stepNumber: 3,
    title: 'Complete the authority-specific checklist',
    summary: 'Gather required vs optional evidence for your selected authority boundary only. Do not attach IDs, OTPs, or bank documents.',
    guidanceType: 'general_guidance',
  },
  {
    id: 'log_observations',
    stepNumber: 4,
    title: 'Record dated factual observations',
    summary: 'Build a neutral, dated chronology (e.g., dumping, blocked inlet, silt buildup). Your notes stay separate from official status.',
    guidanceType: 'user_entered_note',
  },
  {
    id: 'follow_up',
    stepNumber: 5,
    title: 'Track official complaint follow-up',
    summary: 'Keep reference codes (masked/short only) from official acknowledgements, inspection memos, or RTI responses.',
    guidanceType: 'general_guidance',
  },
  {
    id: 'print_packet',
    stepNumber: 6,
    title: 'Review & print your preparation packet',
    summary: 'Generate a redacted summary listing source caveats, checklist progress, and dated notes to carry to the official office or portal.',
    guidanceType: 'general_guidance',
  },
];

export const OBSERVATION_CATEGORIES = [
  { id: 'boundary_change', label: 'Visible boundary / earth-filling change' },
  { id: 'inlet_blockage', label: 'Blocked storm-water inlet or outlet' },
  { id: 'waste_dumping', label: 'Solid waste or construction debris dumping' },
  { id: 'wastewater_discharge', label: 'Untreated drain / wastewater inflow' },
  { id: 'restoration_work', label: 'Observed desilting, bund, or fencing work' },
  { id: 'notice_board', label: 'Official notice board observed / missing' },
  { id: 'official_followup', label: 'Acknowledgement or official follow-up noted' },
];

export const AUTHORITY_CHECKLISTS = Object.freeze({
  national: [
    {
      id: 'nat-01',
      label: 'Identify the central portal or statutory framework applicable to your query (e.g., CPGRAMS, RTI Online, MoEFCC Wetland rules).',
      requirement: 'required',
      plainExplanation: 'Central portals only route matters within central jurisdiction or forward state-subject grievances where supported.',
      sourceId: 'rec-nat-cpgrams',
    },
    {
      id: 'nat-02',
      label: 'Confirm whether the pond is a notified Ramsar site or covered under central environmental guidelines.',
      requirement: 'optional',
      plainExplanation: 'Most neighbourhood ponds are managed by state, district, or municipal bodies rather than central ministries.',
      sourceId: 'rec-nat-moefcc',
    },
    {
      id: 'nat-03',
      label: 'Remove personal ID numbers (Aadhaar, PAN, passport), bank details, and passwords before drafting any submission.',
      requirement: 'required',
      plainExplanation: 'Protects resident privacy in publicly inspectable grievance packets.',
      sourceId: 'rec-nat-cpgrams',
    },
  ],
  state: [
    {
      id: 'st-01',
      label: 'Check the State/UT land-revenue or waterbody protection act reference applicable to your State/UT.',
      requirement: 'required',
      plainExplanation: 'Encroachment removal powers and restoration rules differ significantly across States and Union Territories.',
      sourceId: 'rec-st-wetland-portal',
    },
    {
      id: 'st-02',
      label: 'Verify whether the State Wetland Authority or State Water Resources Department lists the pond in an official inventory.',
      requirement: 'optional',
      plainExplanation: 'Being listed in a state inventory may establish specific conservation rules or responsible agencies.',
      sourceId: 'rec-st-wetland-portal',
    },
    {
      id: 'st-03',
      label: 'Record any prior RTI reference code (short/masked) requesting official restoration plans or status copies.',
      requirement: 'optional',
      plainExplanation: 'Official RTI responses provide verifiable public records without guessing live case status.',
      sourceId: 'rec-nat-rti',
    },
  ],
  district: [
    {
      id: 'dist-01',
      label: 'Note the village/town, ward/tehsil, and general pond name used in local land records (avoid exact sensitive GPS pins).',
      requirement: 'required',
      plainExplanation: 'Survey and revenue offices locate plots by administrative unit and record name.',
      sourceId: 'rec-dist-revenue-template',
    },
    {
      id: 'dist-02',
      label: 'Request or note the public survey / Khasra / FMB reference number if available from the public land-record portal.',
      requirement: 'optional',
      plainExplanation: 'Land classification records clarify whether the parcel is recorded as a pond, tank, or public waterbody.',
      sourceId: 'rec-dist-revenue-template',
    },
    {
      id: 'dist-03',
      label: 'Keep date and summary of any official spot inspection memo (Panchnama) or demarcation request acknowledgement.',
      requirement: 'optional',
      plainExplanation: 'Do not assume encroachment is confirmed until the competent revenue authority issues an official finding.',
      sourceId: 'rec-dist-revenue-template',
    },
  ],
  municipal: [
    {
      id: 'mun-01',
      label: 'Record the municipal ward name/number and general landmark nearest to the community pond.',
      requirement: 'required',
      plainExplanation: 'Local civic engineers route field checks by ward boundary.',
      sourceId: 'rec-mun-pond-maintenance',
    },
    {
      id: 'mun-02',
      label: 'Log dated, objective observations of blocked inlets, waste dumping, or missing boundary signage.',
      requirement: 'required',
      plainExplanation: 'Clear dates and neutral descriptions help municipal teams verify maintenance needs faster.',
      sourceId: 'rec-mun-pond-maintenance',
    },
    {
      id: 'mun-03',
      label: 'Save masked acknowledgement/reference code from the municipal grievance desk or ward office.',
      requirement: 'optional',
      plainExplanation: 'A saved reference code supports polite follow-up without exposing private contact details.',
      sourceId: 'rec-mun-pond-maintenance',
    },
  ],
  agency: [
    {
      id: 'ag-01',
      label: 'Confirm the pond is explicitly listed under the statutory board or Pollution Control Board mandate.',
      requirement: 'required',
      plainExplanation: 'Special agencies typically accept complaints only for notified lakes or statutory water-quality breaches.',
      sourceId: 'rec-ag-cpcb',
    },
    {
      id: 'ag-02',
      label: 'Note visible discharge source descriptions (colour, odour, time observed) without making unverified health claims.',
      requirement: 'optional',
      plainExplanation: 'Only certified laboratory testing can confirm water safety or toxicity.',
      sourceId: 'rec-ag-cpcb',
    },
    {
      id: 'ag-03',
      label: 'Check if any published public notice is active, expired, stale, or superseded before referencing it.',
      requirement: 'required',
      plainExplanation: 'Older notices may have been amended or replaced by later statutory directives.',
      sourceId: 'rec-ag-ngt',
    },
  ],
});

export const POND_GLOSSARY = [
  {
    term: 'Cadastral Map / FMB (Field Measurement Book)',
    shortDefinition: 'Official scaled sketch showing recorded land parcel boundaries maintained by the revenue/survey department.',
    category: 'Land Records',
  },
  {
    term: 'Khasra / Survey Number',
    shortDefinition: 'Official plot identifier used in state land records to classify parcels (for example, pond, tank, or public path).',
    category: 'Land Records',
  },
  {
    term: 'Full Tank Level (FTL)',
    shortDefinition: 'The official highest water-spread boundary of a pond or tank when filled to designed capacity.',
    category: 'Waterbody Protection',
  },
  {
    term: 'Buffer Zone',
    shortDefinition: 'A notified area surrounding a waterbody where construction or dumping rules may be restricted under applicable state/local law.',
    category: 'Waterbody Protection',
  },
  {
    term: 'Panchnama / Spot Inspection Memo',
    shortDefinition: 'A written factual record prepared during an official site visit by authorised staff noting observed conditions on a given date.',
    category: 'Complaint Process',
  },
  {
    term: 'Desilting',
    shortDefinition: 'Scheduled removal of accumulated mud, silt, and debris from a pond bed to restore water-holding capacity.',
    category: 'Restoration',
  },
  {
    term: 'Superseded Notice',
    shortDefinition: 'An earlier public notice or circular that has been officially replaced by a newer amended version.',
    category: 'Record Status',
  },
  {
    term: 'RTI (Right to Information)',
    shortDefinition: 'A statutory mechanism to request copies of existing official records (such as restoration work orders, maps, or action-taken notes).',
    category: 'Transparency',
  },
];

/**
 * Structured public-record catalogue.
 * Authoritative national URLs are real root portals; synthetic local/illustrative
 * entries carry `isSynthetic: true` and `watermark: SYNTH-CIVIC-SETU-v1`.
 */
export const INITIAL_PUBLIC_RECORDS = [
  {
    recordId: 'rec-nat-cpgrams',
    referenceCode: 'NAT-CPGRAMS-REF',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    recordType: 'service',
    issuingAuthority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    jurisdictionTier: 'national',
    jurisdictionLabel: 'India (Central & Participating State Forwarding)',
    sourceUrl: 'https://pgportal.gov.in/',
    publicationDate: '2024-01-01',
    effectiveDate: '2024-01-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-12-10',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Official national portal for lodging and tracking public grievances for central ministries and participating departments. Local pond encroachment matters are normally handled by state/district/municipal authorities.',
    caveat: 'Civic Help Setu cannot submit grievances to CPGRAMS or display live status on your behalf.',
    version: 2,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2025-06-15',
        status: 'verified',
        summary: 'Initial portal reference recorded for central grievance routing.',
        changedBy: 'Editorial Team',
      },
      {
        version: 2,
        updatedAt: '2026-12-10',
        status: 'verified',
        summary: 'Re-verified official portal URL and scope caveat.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-nat-rti',
    referenceCode: 'NAT-RTI-REF',
    title: 'RTI Online — Request Copies of Central Public Records',
    recordType: 'service',
    issuingAuthority: 'Department of Personnel and Training (DoPT)',
    jurisdictionTier: 'national',
    jurisdictionLabel: 'India (Central Public Authorities)',
    sourceUrl: 'https://rtionline.gov.in/',
    publicationDate: '2024-01-01',
    effectiveDate: '2024-01-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-12-05',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Official online filing portal for RTI requests addressed to Central Government public authorities. State/municipal ponds require your State RTI portal or offline PIO office.',
    caveat: 'Check your State/UT portal for state, district, or municipal public information officers (PIOs).',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-12-05',
        status: 'verified',
        summary: 'Verified central RTI portal URL and state-boundary distinction.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-nat-moefcc',
    referenceCode: 'NAT-MOEFCC-WETLAND',
    title: 'MoEFCC — National Wetland & Environmental Guidelines Portal',
    recordType: 'dataset',
    issuingAuthority: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
    jurisdictionTier: 'national',
    jurisdictionLabel: 'India (National Policy Framework)',
    sourceUrl: 'https://moef.gov.in/',
    publicationDate: '2023-07-01',
    effectiveDate: '2023-07-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-11-28',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Authoritative ministry portal publishing environmental notifications, wetland rules, and statutory conservation frameworks.',
    caveat: 'Verify whether a specific community pond qualifies as a notified wetland under State rules.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-11-28',
        status: 'verified',
        summary: 'Added national ministry policy reference.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-nat-jalshakti',
    referenceCode: 'NAT-DOWR-WATER',
    title: 'Ministry of Jal Shakti — Water Resources & Waterbody Guidance',
    recordType: 'service',
    issuingAuthority: 'Ministry of Jal Shakti (Department of Water Resources)',
    jurisdictionTier: 'national',
    jurisdictionLabel: 'India (National Policy & Census Reference)',
    sourceUrl: 'https://jalshakti-dowr.gov.in/',
    publicationDate: '2023-04-01',
    effectiveDate: '2023-04-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-08-10',
    verificationStatus: 'stale',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'National water resources ministry portal covering waterbody conservation guidance and periodic public census information.',
    caveat: 'Last verification date is older than 90 days. Confirm latest circulars directly on the portal.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-08-10',
        status: 'verified',
        summary: 'Initial verification logged; now due for 90-day freshness review.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-st-wetland-portal',
    referenceCode: 'ST-WETLANDS-ATLAS',
    title: 'Wetlands of India Portal — State Wetland Inventory Reference',
    recordType: 'dataset',
    issuingAuthority: 'MoEFCC & Participating State Wetland Authorities',
    jurisdictionTier: 'state',
    jurisdictionLabel: 'State / UT (Check your State Wetland Authority page)',
    sourceUrl: 'https://wetlandsofindia.org/',
    publicationDate: '2024-02-02',
    effectiveDate: '2024-02-02',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-11-15',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Reference portal aggregating State/UT wetland inventories, brief documents, and authority contact links.',
    caveat: 'Coverage varies by State/UT; absence from this portal does not remove protection under local revenue records.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-11-15',
        status: 'verified',
        summary: 'Verified portal root URL and state-coverage caveat.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-st-superseded-notice',
    referenceCode: 'ST-DEMO-NOTICE-2024-V1',
    title: '[Illustrative] Superseded State Lake Buffer Guidance Placeholder (2024 Draft)',
    recordType: 'notice',
    issuingAuthority: 'State Waterbody Cell (Illustrative Synthetic Record)',
    jurisdictionTier: 'state',
    jurisdictionLabel: 'State / UT (Illustrative Placeholder Only)',
    sourceUrl: 'https://moef.gov.in/',
    publicationDate: '2024-03-01',
    effectiveDate: '2024-03-01',
    effectiveEndDate: '2025-12-31',
    lastVerifiedAt: '2026-06-01',
    verificationStatus: 'superseded',
    supersededBy: 'rec-st-wetland-portal',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: true,
    watermark: POND_SYNTHETIC_WATERMARK,
    summary:
      'Synthetic example showing how superseded guidance is preserved for amendment history instead of being silently deleted or overwritten.',
    caveat: 'Superseded placeholder — do NOT cite as a current statutory deadline or rule.',
    version: 2,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2024-03-01',
        status: 'verified',
        summary: 'Illustrative draft published for workflow demonstration.',
        changedBy: 'System Fixture',
      },
      {
        version: 2,
        updatedAt: '2026-06-01',
        status: 'superseded',
        summary: 'Marked superseded so users see historical version lineage.',
        changedBy: 'Editorial Reviewer',
      },
    ],
  },
  {
    recordId: 'rec-dist-revenue-template',
    referenceCode: 'DIST-DEMO-REV-01',
    title: '[Illustrative] District Revenue Pond Demarcation Process Reference',
    recordType: 'notice',
    issuingAuthority: 'District Collector / Revenue Office (Illustrative — verify locally)',
    jurisdictionTier: 'district',
    jurisdictionLabel: 'District (Illustrative Synthetic Entry)',
    sourceUrl: 'https://pgportal.gov.in/',
    publicationDate: '2026-01-15',
    effectiveDate: '2026-01-15',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-07-12',
    verificationStatus: 'conflicting',
    reviewStatus: 'needs_correction',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: true,
    watermark: POND_SYNTHETIC_WATERMARK,
    summary:
      'Demonstrates a conflicting-source flag: two local summary entries cite different office counters for survey-map requests.',
    caveat: 'Conflicting information — flagged for reviewer verification against your District Revenue website.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-07-12',
        status: 'conflicting',
        summary: 'Flagged because local counter details differ across secondary summaries.',
        changedBy: 'Editorial Reviewer',
      },
    ],
  },
  {
    recordId: 'rec-mun-pond-maintenance',
    referenceCode: 'MUN-DEMO-PLAN-02',
    title: '[Illustrative] Municipal Community Pond Maintenance & Inlet Clearance Notice',
    recordType: 'restoration_plan',
    issuingAuthority: 'Municipal Corporation Storm-Water & Lakes Cell (Illustrative)',
    jurisdictionTier: 'municipal',
    jurisdictionLabel: 'Ward 14 (Illustrative Synthetic Example)',
    sourceUrl: 'https://jalshakti-dowr.gov.in/',
    publicationDate: '2026-10-01',
    effectiveDate: '2026-10-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-12-02',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: true,
    watermark: POND_SYNTHETIC_WATERMARK,
    summary:
      'Illustrative template showing how a municipal pond inlet-clearance, fencing, or desilting notice is structured with jurisdiction and dates.',
    caveat: 'Synthetic demonstration record. Replace with your municipality’s published PDF or official notice board reference.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-12-02',
        status: 'verified',
        summary: 'Synthetic example reviewed for privacy and completeness.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-mun-unavailable-doc',
    referenceCode: 'MUN-DEMO-UNAVAIL-03',
    title: '[Illustrative] Archived Ward Pond Survey Attachment',
    recordType: 'dataset',
    issuingAuthority: 'Municipal Engineering Archive (Illustrative)',
    jurisdictionTier: 'municipal',
    jurisdictionLabel: 'Ward 14 (Illustrative Synthetic Example)',
    sourceUrl: 'https://jalshakti-dowr.gov.in/',
    publicationDate: '2025-05-10',
    effectiveDate: '2025-05-10',
    effectiveEndDate: '',
    lastVerifiedAt: '',
    verificationStatus: 'unavailable',
    reviewStatus: 'needs_correction',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: true,
    watermark: POND_SYNTHETIC_WATERMARK,
    summary:
      'Demonstrates an unavailable source attachment flagged instead of fabricating missing survey data.',
    caveat: 'Source document currently unavailable; consider filing an RTI request with the local PIO for the official record copy.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-11-01',
        status: 'unavailable',
        summary: 'Marked unavailable during scheduled link check.',
        changedBy: 'Editorial Reviewer',
      },
    ],
  },
  {
    recordId: 'rec-ag-cpcb',
    referenceCode: 'AG-CPCB-REF',
    title: 'Central Pollution Control Board (CPCB) — Water Quality Standards Reference',
    recordType: 'service',
    issuingAuthority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'agency',
    jurisdictionLabel: 'India (Statutory Pollution Standards & Monitoring)',
    sourceUrl: 'https://cpcb.nic.in/',
    publicationDate: '2024-01-01',
    effectiveDate: '2024-01-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-12-12',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Official CPCB portal publishing water quality criteria, monitoring information, and statutory guidance for pollution control.',
    caveat: 'Contact your State Pollution Control Board (SPCB) for local untreated-discharge inspections.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-12-12',
        status: 'verified',
        summary: 'Verified official CPCB root URL.',
        changedBy: 'Editorial Team',
      },
    ],
  },
  {
    recordId: 'rec-ag-ngt',
    referenceCode: 'AG-NGT-REF',
    title: 'National Green Tribunal (NGT) — Environmental Tribunal Portal',
    recordType: 'tribunal_process',
    issuingAuthority: 'National Green Tribunal (NGT)',
    jurisdictionTier: 'agency',
    jurisdictionLabel: 'India (Zonal Benches — verify your territorial bench)',
    sourceUrl: 'https://greentribunal.gov.in/',
    publicationDate: '2024-01-01',
    effectiveDate: '2024-01-01',
    effectiveEndDate: '',
    lastVerifiedAt: '2026-12-08',
    verificationStatus: 'verified',
    reviewStatus: 'approved',
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    isSynthetic: false,
    summary:
      'Official portal of the National Green Tribunal for published orders, cause lists, and environmental dispute procedures.',
    caveat: 'Civic Help Setu provides general information only — not legal advice or case outcome predictions.',
    version: 1,
    versionHistory: [
      {
        version: 1,
        updatedAt: '2026-12-08',
        status: 'verified',
        summary: 'Verified official NGT portal link and legal-advice disclaimer.',
        changedBy: 'Editorial Team',
      },
    ],
  },
];

export const INITIAL_SYNTHETIC_OBSERVATIONS = [
  {
    observationId: 'obs-demo-01',
    observedDate: '2026-12-14',
    category: 'inlet_blockage',
    jurisdictionTier: 'municipal',
    generalLocation: 'Sample Ward 14 — North inlet area (illustrative)',
    note: 'Observed construction debris near the northern storm-water inlet channel after overnight rain. No official determination claimed.',
    evidenceRef: 'photo-note-01 (keep raw photo locally)',
    origin: ORIGIN_TYPES.USER_NOTE,
    isSynthetic: true,
    createdAt: '2026-12-14T08:30:00.000Z',
  },
  {
    observationId: 'obs-demo-02',
    observedDate: '2026-12-20',
    category: 'official_followup',
    jurisdictionTier: 'municipal',
    generalLocation: 'Sample Ward 14 — Ward office desk (illustrative)',
    note: 'Logged visit to submit written observation packet; awaiting official acknowledgement copy. User note only — not an official case status.',
    evidenceRef: 'ack-pending',
    origin: ORIGIN_TYPES.USER_NOTE,
    isSynthetic: true,
    createdAt: '2026-12-20T11:15:00.000Z',
  },
];

export const RELATED_WORKSPACES = [
  {
    to: '/waterbody-restoration',
    title: 'Public Waterbody Restoration Milestone & Evidence Tracker',
    description: 'Track restoration work-plan milestones (inlet cleanup, desilting, water testing, boundary protection), lake review, and wetland reviews.',
  },
  {
    to: '/waterbody-safety-directory',
    title: 'Waterbody Safety & Access Notices',
    description: 'Check multi-authority recreation safety notices, seasonal access restrictions, and emergency rescue references.',
  },
  {
    to: '/grievance-department-routing',
    title: 'Grievance Department Routing',
    description: 'Identify the likely public department for local civic issues before filing through official channels.',
  },
  {
    to: '/rti-draft',
    title: 'RTI Request Draft Assistant',
    description: 'Prepare a structured Right to Information request for copies of official pond maps, notices, or restoration records.',
  },
];

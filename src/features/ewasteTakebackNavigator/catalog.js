/**
 * @file catalog.js
 * @description Official government source references, producer take-back obligations,
 * audience-specific guidance (households, institutions, bulk consumers), state/district/
 * department variations, registration reference explanations, handover receipt checklists,
 * misleading-claim categories, and clearly labeled privacy-safe sample records (#6478).
 *
 * Provenance policy:
 * - `dataKind: 'official_reference'` — verified government/statutory portals only.
 *   No fabricated phone numbers, emails, fees, deadlines, live counts, or fake certificate IDs.
 * - `dataKind: 'illustrative_demo'` — privacy-safe fictional sample collection route records
 *   created to demonstrate filtering, authority routing, freshness/staleness alerts, and
 *   unavailable/conflicting/incomplete/superseded states.
 */

export const DEFAULT_AS_OF_DATE = '2026-12-28';
export const STALE_AFTER_DAYS = 180;
export const AGING_AFTER_DAYS = 90;

export const DATA_KINDS = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
});

export const VERIFICATION_STATUSES = Object.freeze({
  verified: { id: 'verified', label: 'Verified reference', glyph: '[OK]' },
  stale: { id: 'stale', label: 'Needs re-verification (>180 days)', glyph: '[STALE]' },
  incomplete: { id: 'incomplete', label: 'Incomplete metadata', glyph: '[PARTIAL]' },
  conflicting: { id: 'conflicting', label: 'Conflicting notices', glyph: '[CONFLICT]' },
  unavailable: { id: 'unavailable', label: 'Source unavailable', glyph: '[OFFLINE]' },
  superseded: { id: 'superseded', label: 'Superseded version', glyph: '[OLD]' },
});

export const AUDIENCE_PROFILES = Object.freeze([
  {
    id: 'household',
    label: 'Household / Individual Resident',
    shortLabel: 'Household',
    eprPortalRegistrationRequired: false,
    summary:
      'Individual residents do not need to register on the CPCB EPR portal. Use brand/producer take-back programmes, municipal drop-off drives, or SPCB-listed authorized collection/recycling centres.',
    keyObligations: [
      'Do not discard covered electrical and electronic equipment (EEE) in regular mixed household trash.',
      'Prefer registered producer take-back drop-offs, authorized retail exchange schemes, or SPCB-listed recyclers/refurbishers.',
      'Back up and factory-reset personal devices before handover; never share OTPs, passwords, or ID scans.',
      'Ask for a written or digital handover acknowledgement noting the handler name, date, and device category.',
    ],
    documentsToKeep: [
      'Handover acknowledgement or drop-off receipt (device category, quantity/weight, date, handler name).',
      'Optional purchase invoice or warranty card if using a brand/producer take-back or exchange programme.',
      'Screenshot or URL of the official portal entry where you checked the collector name.',
    ],
    authorityPath: 'Urban Local Body (ULB) / Municipal Ward Office → State PCB / PCC → CPCB E-Waste Portal',
    primarySourceIds: ['src-cpcb-ewaste', 'src-cpcb-epr', 'src-meity'],
    lastVerifiedAt: '2026-12-28',
  },
  {
    id: 'institution',
    label: 'Institution (School, College, Hospital, Public Office)',
    shortLabel: 'Institution',
    eprPortalRegistrationRequired: false,
    summary:
      'Institutions generating periodic retired IT or lab electronics generally fall under institutional/bulk-consumer discipline: channelize only through registered producers, refurbishers, or authorized recyclers and retain disposal records.',
    keyObligations: [
      'Segregate retired IT assets, telecom items, lamps, and appliances from general campus or biomedical waste.',
      'Confirm whether the institution meets the Bulk Consumer threshold or specific departmental disposal rules.',
      'Verify the vendor’s current CPCB EPR registration / SPCB consent status directly on official portals before award.',
      'Keep an internal asset-retirement register recording handover dates, approximate weight, and receiving entity details.',
    ],
    documentsToKeep: [
      'Internal condemned/retired asset register signed by the responsible institutional officer.',
      'Handover receipt or collection manifest citing device categories, count/weight, and date.',
      'Copy/reference of the vendor’s official EPR/SPCB authorization as checked on the portal (verify renewal date).',
      'Data-sanitization sign-off (internal IT record only — do not attach raw serial/user lists publicly).',
    ],
    authorityPath: 'Line Department / Asset Disposal Committee → State PCB / PCC → CPCB EPR Registry',
    primarySourceIds: ['src-cpcb-ewaste', 'src-cpcb-epr', 'src-cpcb-faq'],
    lastVerifiedAt: '2026-12-28',
  },
  {
    id: 'bulk_consumer',
    label: 'Bulk Consumer (Enterprise, PSU, Bank, Large Facility)',
    shortLabel: 'Bulk Consumer',
    eprPortalRegistrationRequired: false,
    summary:
      'Under the E-Waste (Management) Rules, 2022 (effective 1 April 2023), bulk consumers are NOT required to register on the CPCB EPR portal, but must hand over e-waste exclusively to registered producers, refurbishers, or authorized recyclers.',
    keyObligations: [
      'Hand over Schedule-I e-waste only to registered producers, refurbishers, or authorized recyclers listed with CPCB/SPCB.',
      'Do not hand over retired electronic assets to informal or unregistered scrap dealers.',
      'Maintain records of e-waste generated and handed over for inspection or audit by SPCBs/PCCs or CPCB.',
      'Cross-check producer take-back agreements separately from recycler recycling-certificate claims.',
    ],
    documentsToKeep: [
      'E-waste generation and handover log (category, quantity/weight, handover date, authorized entity).',
      'Signed collection manifest / delivery challan / tax invoice from the authorized handler.',
      'Vendor’s CPCB EPR portal registration reference and SPCB Consent to Operate (CTO) validity check.',
      'Departmental or board-approved asset-disposal approval note for PSU/government bulk consumers.',
    ],
    authorityPath: 'State PCB / PCC (inspection & CTO checks) → CPCB E-Waste EPR Portal → CPGRAMS (for grievance escalation)',
    primarySourceIds: ['src-cpcb-epr', 'src-cpcb-faq', 'src-indiacode'],
    lastVerifiedAt: '2026-12-28',
  },
]);

export const CHANNEL_TYPES = Object.freeze([
  { id: 'producer_takeback', label: 'Producer / Brand EPR Take-Back' },
  { id: 'authorized_recycler', label: 'Authorized Recycler / Refurbisher' },
  { id: 'municipal_dropoff', label: 'Municipal / ULB Drop-Off Channel' },
  { id: 'spcb_registry', label: 'State PCB / PCC Official Directory' },
  { id: 'unverified_claim', label: 'Unverified / Misleading Collector Claim' },
]);

export const DEPARTMENT_VARIATIONS = Object.freeze([
  {
    id: 'general_environment',
    label: 'Environment / Pollution Control (CPCB / SPCB / PCC)',
    guidance:
      'Primary statutory regulator for e-waste authorization, Consent to Operate (CTO), EPR registration, and environmental compensation enforcement.',
  },
  {
    id: 'urban_local_body',
    label: 'Urban Local Body / Municipal Solid Waste Dept.',
    guidance:
      'Coordinates ward-level dry waste and periodic e-waste collection drives for households; check local schedules directly with your municipality.',
  },
  {
    id: 'it_telecom_public_office',
    label: 'IT / Electronics / Public Procurement Office',
    guidance:
      'Handles retired computers, servers, and peripherals via condemned-asset registers and authorized-handler vendor checks before auction or handover.',
  },
  {
    id: 'health_education',
    label: 'Health / Education Department Institution',
    guidance:
      'Separates Schedule-I electronic waste from biomedical or chemical waste streams; routes electronics solely through authorized recyclers/producers.',
  },
]);

export const JURISDICTION_TIERS = Object.freeze([
  { id: 'national', label: 'National (MoEFCC / CPCB / MeitY)' },
  { id: 'state', label: 'State / UT (SPCB / PCC)' },
  { id: 'district', label: 'District (Regional PCB Office / District Cell)' },
  { id: 'municipal', label: 'Municipal / ULB (Ward Collection Drives)' },
  { id: 'department', label: 'Line Department (Institutional Disposal)' },
]);

export const OFFICIAL_SOURCE_REFERENCES = Object.freeze([
  {
    id: 'src-cpcb-ewaste',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'CPCB E-Waste Management Portal',
    authority: 'Central Pollution Control Board (CPCB), MoEFCC',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'rules_and_directory',
    url: 'https://cpcb.nic.in/e-waste/',
    publishedAt: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Central regulatory portal covering E-Waste (Management) Rules, 2022, guidelines, registered entity notices, and public circulars.',
  },
  {
    id: 'src-cpcb-epr',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'CPCB Centralized E-Waste EPR Portal',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'registration_and_epr',
    url: 'https://eprewastecpcb.in/',
    publishedAt: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Official portal for registration of Producers, Manufacturers, Recyclers, and Refurbishers, quarterly/annual returns, and digital EPR certificate tracking.',
  },
  {
    id: 'src-cpcb-faq',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'CPCB E-Waste EPR Portal FAQs (PDF)',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'faqs_and_forms',
    url: 'https://eprewastecpcb.in/assets/PDF/faqewaste.pdf',
    publishedAt: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Official FAQ document clarifying producer obligations, recycler/refurbisher registration, and why bulk consumers are not required to register on the EPR portal.',
  },
  {
    id: 'src-meity',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'Ministry of Electronics and Information Technology (MeitY)',
    authority: 'MeitY, Government of India',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'awareness_and_policy',
    url: 'https://www.meity.gov.in/',
    publishedAt: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'National electronics policy, public awareness initiatives, and safe end-of-life electronics guidance for citizens and institutions.',
  },
  {
    id: 'src-indiacode',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'India Code — Environment (Protection) Act, 1986',
    authority: 'Legislative Department, Ministry of Law and Justice',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'legislation',
    url: 'https://www.indiacode.nic.in/',
    publishedAt: '1986-05-23',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Parent statutory repository under which the E-Waste (Management) Rules, 2022 and subsequent amendments are notified.',
  },
  {
    id: 'src-mpcb',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'Maharashtra Pollution Control Board (MPCB)',
    authority: 'MPCB, Government of Maharashtra',
    jurisdictionTier: 'state',
    state: 'Maharashtra',
    category: 'state_registry',
    url: 'https://mpcb.gov.in/',
    publishedAt: '2024-03-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'State PCB portal publishing authorized e-waste recycler/refurbisher directories and regional office jurisdictions across Maharashtra.',
  },
  {
    id: 'src-dpcc',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'Delhi Pollution Control Committee (DPCC)',
    authority: 'DPCC, Government of NCT of Delhi',
    jurisdictionTier: 'state',
    state: 'Delhi',
    category: 'state_registry',
    url: 'https://www.dpcc.delhigovt.nic.in/',
    publishedAt: null,
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'incomplete',
    summary:
      'UT pollution control portal listing e-waste dismantlers, recyclers, and collection notices. Publication date of latest list should be checked directly on portal.',
  },
  {
    id: 'src-kspcb',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'Karnataka State Pollution Control Board (KSPCB)',
    authority: 'KSPCB, Government of Karnataka',
    jurisdictionTier: 'state',
    state: 'Karnataka',
    category: 'state_registry',
    url: 'https://kspcb.karnataka.gov.in/',
    publishedAt: null,
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'State PCB portal for e-waste authorization lists, regional office contacts, and compliance notices in Karnataka.',
  },
  {
    id: 'src-tnpcb',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'Tamil Nadu Pollution Control Board (TNPCB)',
    authority: 'TNPCB, Government of Tamil Nadu',
    jurisdictionTier: 'state',
    state: 'Tamil Nadu',
    category: 'state_registry',
    url: 'https://tnpcb.gov.in/',
    publishedAt: '2025-01-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'State PCB portal providing recycler directory updates and district-level consent verification guidance in Tamil Nadu.',
  },
  {
    id: 'src-wbocmms',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'West Bengal OCMMS / Pollution Control Board Reference',
    authority: 'WBPCB, Government of West Bengal',
    jurisdictionTier: 'state',
    state: 'West Bengal',
    category: 'state_registry',
    url: 'https://wbocmms.nic.in/',
    publishedAt: null,
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Official online consent management portal referencing e-waste management and environmental authorization workflows in West Bengal.',
  },
  {
    id: 'src-cpgrams',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    title: 'CPGRAMS Public Grievance Portal',
    authority: 'DARPG, Government of India',
    jurisdictionTier: 'national',
    state: 'All India',
    category: 'grievance_portal',
    url: 'https://pgportal.gov.in/',
    publishedAt: '2020-01-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    summary:
      'Official central public grievance redressal portal for escalating unresolved complaints involving misleading authorization claims or public departments.',
  },
]);

export const STATE_AUTHORITY_MAP = Object.freeze({
  'All India': {
    authorityName: 'Central Pollution Control Board (CPCB)',
    portalUrl: 'https://cpcb.nic.in/e-waste/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'Select your State or UT to view the corresponding SPCB/PCC portal. Always confirm local renewal dates directly on the official portal.',
  },
  Maharashtra: {
    authorityName: 'Maharashtra Pollution Control Board (MPCB)',
    portalUrl: 'https://mpcb.gov.in/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'MPCB publishes authorized recycler/refurbisher lists statewide; confirm district-level regional office coverage and current CTO validity before handover.',
  },
  Delhi: {
    authorityName: 'Delhi Pollution Control Committee (DPCC)',
    portalUrl: 'https://www.dpcc.delhigovt.nic.in/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'DPCC regulates e-waste handlers in NCT of Delhi. Confirm the publication date of any downloaded list PDF on the DPCC portal.',
  },
  Karnataka: {
    authorityName: 'Karnataka State Pollution Control Board (KSPCB)',
    portalUrl: 'https://kspcb.karnataka.gov.in/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'KSPCB oversees authorization in Karnataka alongside municipal dry/e-waste drives in urban local bodies.',
  },
  'Tamil Nadu': {
    authorityName: 'Tamil Nadu Pollution Control Board (TNPCB)',
    portalUrl: 'https://tnpcb.gov.in/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'Check TNPCB’s latest recyclers directory updates and verify facility authorization before bulk institutional disposal.',
  },
  'West Bengal': {
    authorityName: 'West Bengal Pollution Control Board (WBPCB / OCMMS)',
    portalUrl: 'https://wbocmms.nic.in/',
    secondaryPortalUrl: 'https://eprewastecpcb.in/',
    regionalNote:
      'Verify consent-to-operate status via WBOCMMS / WBPCB notices and confirm CPCB EPR registration for producers/recyclers.',
  },
});

export const STATE_OPTIONS = Object.freeze(Object.keys(STATE_AUTHORITY_MAP));

export const PRODUCER_TAKEBACK_RULES = Object.freeze([
  {
    id: 'rule-nat-2022',
    jurisdictionTier: 'national',
    state: 'All India',
    title: 'E-Waste (Management) Rules, 2022 — Core Framework',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://cpcb.nic.in/e-waste/',
    summary:
      'Effective 1 April 2023 (superseding the 2016 Rules), producers, manufacturers, recyclers, and refurbishers dealing with Schedule-I EEE must register on the centralized CPCB EPR portal.',
    appliesTo: ['household', 'institution', 'bulk_consumer'],
    status: 'verified',
  },
  {
    id: 'rule-nat-epr-targets',
    jurisdictionTier: 'national',
    state: 'All India',
    title: 'Phased Producer Recycling Targets & Digital EPR Certificates',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://eprewastecpcb.in/',
    summary:
      'Producers meet phased annual recycling targets (60% for FY 2023-24/2024-25; 70% for FY 2025-26/2026-27 as cited in statutory rules/CPCB guidance) by purchasing digital EPR certificates from registered recyclers on the portal.',
    appliesTo: ['institution', 'bulk_consumer'],
    status: 'verified',
  },
  {
    id: 'rule-nat-bulk-exempt',
    jurisdictionTier: 'national',
    state: 'All India',
    title: 'Bulk Consumer Registration Clarification',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://eprewastecpcb.in/assets/PDF/faqewaste.pdf',
    summary:
      'Bulk consumers are not required to register on the CPCB EPR portal. Their core duty is handing over generated e-waste solely to registered producers, refurbishers, or authorized recyclers and keeping handover records.',
    appliesTo: ['institution', 'bulk_consumer'],
    status: 'verified',
  },
  {
    id: 'rule-state-spcb',
    jurisdictionTier: 'state',
    state: 'All India',
    title: 'State PCB / PCC Consent & Inspection Oversight',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://cpcb.nic.in/e-waste/',
    summary:
      'SPCBs/PCCs oversee local facility Consent to Operate (CTO), publish state authorized recycler lists, and may inspect bulk consumer handover records.',
    appliesTo: ['household', 'institution', 'bulk_consumer'],
    status: 'verified',
  },
  {
    id: 'rule-district-office',
    jurisdictionTier: 'district',
    state: 'All India',
    title: 'District & Regional Office Verification',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://cpcb.nic.in/e-waste/',
    summary:
      'Regional PCB offices verify whether a district-level facility holds active consent. Static PDF lists can lag behind suspensions or renewals — check dates before handover.',
    appliesTo: ['institution', 'bulk_consumer'],
    status: 'verified',
  },
  {
    id: 'rule-municipal-ulb',
    jurisdictionTier: 'municipal',
    state: 'All India',
    title: 'Municipal / ULB Household Collection Channels',
    effectiveDate: '2023-04-01',
    lastVerifiedAt: '2026-12-28',
    sourceUrl: 'https://www.meity.gov.in/',
    summary:
      'Urban Local Bodies operate periodic e-waste drives or dry-waste collection centres for households; confirm accepted device categories and active dates locally.',
    appliesTo: ['household'],
    status: 'verified',
  },
]);

export const REGISTRATION_REFERENCE_ITEMS = Object.freeze([
  {
    id: 'reg-epr-producer',
    title: 'Producer EPR Registration Reference',
    issuedBy: 'CPCB Centralized E-Waste EPR Portal',
    whoNeedsIt: 'Brands, importers, and manufacturers selling Schedule-I EEE in India.',
    whatToCheck:
      'Confirm the legal entity name matches the brand/take-back page and that the registration category covers the device type (e.g., IT/telecom, consumer appliances).',
    officialPortalUrl: 'https://eprewastecpcb.in/',
    caveat:
      'Civic Help Setu does NOT query or verify live registration numbers. Check directly on the official portal.',
  },
  {
    id: 'reg-recycler-refurb',
    title: 'Recycler / Refurbisher Portal Registration & State CTO',
    issuedBy: 'CPCB EPR Portal + concerned SPCB / PCC',
    whoNeedsIt: 'Facilities processing, refurbishing, or dismantling e-waste.',
    whatToCheck:
      'Verify both CPCB EPR portal listing and active State PCB Consent to Operate (CTO). A past-year PDF listing does not guarantee current active status.',
    officialPortalUrl: 'https://cpcb.nic.in/e-waste/',
    caveat:
      'A collector claiming "partnered with an authorized recycler" should provide verifiable documentation for the actual destination facility.',
  },
  {
    id: 'reg-bulk-no-portal',
    title: 'Bulk Consumer Handover Record (No EPR Portal Registration)',
    issuedBy: 'Maintained internally by Bulk Consumer / Institution',
    whoNeedsIt: 'Offices, schools, hospitals, banks, PSUs, and enterprises.',
    whatToCheck:
      'Retain handover manifests, dates, device categories, approximate weights, and the receiving entity’s official authorization details.',
    officialPortalUrl: 'https://eprewastecpcb.in/assets/PDF/faqewaste.pdf',
    caveat:
      'Do not pay third-party fees claiming "mandatory CPCB bulk consumer registration" without checking official CPCB FAQs first.',
  },
]);

export const RECEIPT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'rcpt-entity-name',
    label: 'Receiving entity legal name matches the official CPCB/SPCB or brand take-back listing',
    required: true,
    stage: 'Before handover',
  },
  {
    id: 'rcpt-device-category',
    label: 'Device categories and counts (or approximate weight) are clearly recorded',
    required: true,
    stage: 'At handover',
  },
  {
    id: 'rcpt-date-location',
    label: 'Handover date and drop-off locality/channel type are noted on the receipt',
    required: true,
    stage: 'At handover',
  },
  {
    id: 'rcpt-data-wiped',
    label: 'Personal data backed up and factory-reset (remove SIM/memory cards)',
    required: true,
    stage: 'Before handover',
  },
  {
    id: 'rcpt-no-sensitive-share',
    label: 'No OTPs, passwords, Aadhaar/PAN scans, or bank credentials shared with collector',
    required: true,
    stage: 'Privacy check',
  },
  {
    id: 'rcpt-ref-note',
    label: 'Non-sensitive portal reference note saved (e.g., list edition date / portal URL)',
    required: false,
    stage: 'After handover',
  },
  {
    id: 'rcpt-institutional-signoff',
    label: 'Institutional asset-retirement note signed (required for bulk consumers/public offices)',
    required: false,
    stage: 'After handover',
  },
]);

export const MISLEADING_CLAIM_CATEGORIES = Object.freeze([
  {
    id: 'fake_cpcb_badge',
    label: 'Claims "CPCB / SPCB Authorized" without verifiable portal listing or date',
  },
  {
    id: 'expired_list_claim',
    label: 'Uses an expired/superseded PDF listing as proof of active authorization',
  },
  {
    id: 'false_bulk_fee',
    label: 'Demands a fee claiming "mandatory bulk consumer EPR portal registration"',
  },
  {
    id: 'informal_takeback_claim',
    label: 'Informal collector claiming official brand/producer take-back tie-up with no receipt',
  },
  {
    id: 'refuses_receipt',
    label: 'Refuses to issue a basic handover receipt listing category, date, and entity name',
  },
  {
    id: 'requests_sensitive_data',
    label: 'Requests OTP, password, Aadhaar/PAN copy, or un-wiped device unlock codes',
  },
]);

/**
 * Clearly labeled fictional/illustrative sample routes to demonstrate UI states:
 * verified, stale (>180 days), unavailable, conflicting, incomplete, and superseded.
 * Zero real personal contacts, fake certificate IDs, or real street addresses.
 */
export const DEMO_COLLECTION_ROUTES = Object.freeze([
  {
    id: 'demo-mh-pune-producer',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Sample Brand EPR Drop-Off Counter (Pune Demonstration Entry)',
    channelType: 'producer_takeback',
    audienceSupport: ['household', 'institution'],
    state: 'Maharashtra',
    district: 'Pune',
    department: 'general_environment',
    jurisdictionTier: 'state',
    issuingAuthority: 'CPCB EPR Reference / MPCB Jurisdiction (Sample)',
    sourceUrl: 'https://eprewastecpcb.in/',
    publishedAt: '2026-06-15',
    lastVerifiedAt: '2026-11-20',
    verificationStatus: 'verified',
    acceptedCategories: ['Phones & Tablets', 'Laptops & Chargers', 'Small Appliances'],
    receiptPolicy: 'Issues printed/digital category acknowledgement (sample record).',
    notes:
      'Illustrative sample demonstrating an active producer take-back pointer. Verify actual store participation on the official brand or CPCB portal.',
  },
  {
    id: 'demo-dl-central-ulb',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Sample Municipal Ward E-Waste Collection Drive (Delhi Demonstration Entry)',
    channelType: 'municipal_dropoff',
    audienceSupport: ['household'],
    state: 'Delhi',
    district: 'Central Delhi',
    department: 'urban_local_body',
    jurisdictionTier: 'municipal',
    issuingAuthority: 'ULB / DPCC Reference (Sample)',
    sourceUrl: 'https://www.dpcc.delhigovt.nic.in/',
    publishedAt: '2025-11-01',
    lastVerifiedAt: '2026-01-10',
    verificationStatus: 'stale',
    acceptedCategories: ['Household Electronics', 'Cables & Adapters'],
    receiptPolicy: 'Basic ward handover slip (confirm active schedule before travelling).',
    notes:
      'Demonstrates a STALE entry (>180 days since last verification). Do not rely on old drive schedules without confirming with the local office.',
  },
  {
    id: 'demo-ka-bengaluru-recycler',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Sample Authorized IT Asset Recycler (Bengaluru Demonstration Entry)',
    channelType: 'authorized_recycler',
    audienceSupport: ['institution', 'bulk_consumer'],
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    department: 'it_telecom_public_office',
    jurisdictionTier: 'district',
    issuingAuthority: 'KSPCB Regional Office Reference (Sample)',
    sourceUrl: 'https://kspcb.karnataka.gov.in/',
    publishedAt: '2025-05-10',
    lastVerifiedAt: '2026-12-01',
    verificationStatus: 'verified',
    acceptedCategories: ['Servers & IT Assets', 'Desktops & Monitors', 'Office Printers'],
    receiptPolicy: 'Issues manifest with category, approximate weight, and date (sample).',
    notes:
      'Illustrative institutional/bulk-consumer route. Confirm active CTO and EPR portal status directly before handing over assets.',
  },
  {
    id: 'demo-tn-chennai-superseded',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Archived 2023 Recycler Directory Pointer (Chennai Demonstration Entry)',
    channelType: 'spcb_registry',
    audienceSupport: ['institution', 'bulk_consumer'],
    state: 'Tamil Nadu',
    district: 'Chennai',
    department: 'general_environment',
    jurisdictionTier: 'state',
    issuingAuthority: 'TNPCB Portal Archive (Sample)',
    sourceUrl: 'https://tnpcb.gov.in/',
    publishedAt: '2023-06-01',
    lastVerifiedAt: '2024-02-15',
    verificationStatus: 'superseded',
    supersededBy: 'Latest TNPCB Recyclers Directory on tnpcb.gov.in',
    acceptedCategories: ['All Schedule-I EEE'],
    receiptPolicy: 'Reference list only — verify current active facility.',
    notes:
      'Demonstrates a SUPERSEDED directory edition kept visibly flagged so users do not rely on archived lists.',
  },
  {
    id: 'demo-wb-kolkata-unavailable',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Sample Campus E-Waste Notice Mirror (Kolkata Demonstration Entry)',
    channelType: 'spcb_registry',
    audienceSupport: ['institution', 'bulk_consumer'],
    state: 'West Bengal',
    district: 'Kolkata',
    department: 'health_education',
    jurisdictionTier: 'department',
    issuingAuthority: 'WBPCB / OCMMS Reference (Sample)',
    sourceUrl: 'https://wbocmms.nic.in/',
    publishedAt: null,
    lastVerifiedAt: null,
    verificationStatus: 'unavailable',
    acceptedCategories: ['Lab & Office Electronics'],
    receiptPolicy: 'Unavailable — check primary official portal directly.',
    notes:
      'Demonstrates an UNAVAILABLE source state where a link or notice could not be reached during verification.',
  },
  {
    id: 'demo-mh-nagpur-conflicting',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    name: 'Sample Collector Claim with Conflicting Notices (Nagpur Demonstration Entry)',
    channelType: 'unverified_claim',
    audienceSupport: ['household', 'institution'],
    state: 'Maharashtra',
    district: 'Nagpur',
    department: 'general_environment',
    jurisdictionTier: 'district',
    issuingAuthority: 'Unverified — confirm with MPCB',
    sourceUrl: 'https://mpcb.gov.in/',
    publishedAt: null,
    lastVerifiedAt: '2026-08-01',
    verificationStatus: 'conflicting',
    acceptedCategories: ['Mixed Small Electronics'],
    receiptPolicy: 'Unclear — refuses to clarify destination recycler in sample scenario.',
    notes:
      'Demonstrates a CONFLICTING/UNVERIFIED claim where local signage conflicts with official SPCB/CPCB records. Use the reporting draft builder to document evidence safely.',
  },
]);

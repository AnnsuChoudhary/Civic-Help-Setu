/**
 * @file catalog.js
 * @description Structured catalog of statutory wetland authorities, state/UT &
 * district variations, official boundary/notification/status source links,
 * encroachment case lifecycle stages, evidence checklists, overlapping
 * jurisdiction rules, cross-links, and privacy-safe sample cases for Issue #6482.
 *
 * PROVENANCE POLICY:
 * - Official portal entries link ONLY to verified HTTPS government / statutory
 *   authority domains checked in this repository. Unverified local docket numbers,
 *   private phone numbers, and live submission endpoints are never fabricated.
 * - Source entries intentionally include `verified`, `stale` (>180 days),
 *   `unavailable`, `conflicting`, and `incomplete` states so the UI and tests
 *   demonstrate honest handling of outdated or unreachable official references.
 * - Sample cases carry `isIllustrativeSample: true` and masked synthetic refs.
 */

export const DEFAULT_REFERENCE_DATE = '2026-12-27';

export const STALE_AFTER_DAYS = 180;
export const AGING_AFTER_DAYS = 90;

export const ALLOWED_OFFICIAL_HOSTS = Object.freeze([
  'indianwetlands.in',
  'moef.gov.in',
  'egazette.gov.in',
  'vedas.sac.gov.in',
  'www.sac.gov.in',
  'parivesh.nic.in',
  'greentribunal.gov.in',
  'cpcb.nic.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'jalshakti-dowr.gov.in',
  'www.swak.kerala.gov.in',
  'swak.kerala.gov.in',
  'www.tnswa.tn.gov.in',
  'tnswa.tn.gov.in',
  'swa.delhi.gov.in',
  'epco.mp.gov.in',
  'upwetlands.in',
  'wildlife.odisha.gov.in',
]);

export const EMERGENCY_CALLOUT = Object.freeze({
  title: 'Active Flooding, Bank Breach, or Toxic Effluent Spill',
  helplines: [
    '112 (National Emergency)',
    '1077 (District Disaster Control Room)',
    '1070 (State Disaster Helpline)',
    'State Pollution Control Board (SPCB) / CPCB Control Room',
  ],
  note: 'This guide helps identify competent authorities, locate public records, and track user-entered case stages locally. It does NOT submit complaints, monitor live official case status, or handle emergencies.',
});

export const NON_IMPERSONATION_NOTICE =
  'Independent Civic Information — Not a Government Portal. Civic Help Setu cannot submit encroachment complaints, access official case databases, verify property ownership, determine illegality, or guarantee restoration outcomes. Always file evidence and confirm live status directly through the linked official authority channel.';

export const STATE_PROFILES = Object.freeze([
  {
    code: 'KL',
    name: 'Kerala',
    authorityName: 'State Wetland Authority Kerala (SWAK)',
    nodalDepartment: 'Environment Department, Government of Kerala',
    portalUrl: 'https://www.swak.kerala.gov.in/',
    notificationNote:
      'SWAK publishes Ramsar and state wetland notification PDFs and brief documents. Check the PDF page reference before citing a boundary schedule.',
    districts: [
      { id: 'kl-kollam', name: 'Kollam', localBodyNote: 'District Wetland Committee via District Collectorate, Kollam; cross-check coastal/CRZ overlap where estuarine.' },
      { id: 'kl-alappuzha', name: 'Alappuzha', localBodyNote: 'District Collectorate & local Panchayat/Municipality; verify paddy-wetland statutory exclusions separately.' },
      { id: 'kl-ernakulam', name: 'Ernakulam', localBodyNote: 'District Wetland Committee & municipal corporation; confirm tidal/CRZ interface with State Coastal Zone authority.' },
    ],
    sourceIds: ['src-swak-portal', 'src-swak-ashtamudi-pdf', 'src-swak-sasthamkotta-pdf'],
  },
  {
    code: 'TN',
    name: 'Tamil Nadu',
    authorityName: 'Tamil Nadu State Wetland Authority (TNSWA)',
    nodalDepartment: 'Department of Environment, Climate Change & Forests',
    portalUrl: 'https://www.tnswa.tn.gov.in/ramsar-site-information.php',
    notificationNote:
      'TNSWA lists Ramsar site information sheets and state notification material. Confirm district-level boundary demarcation with the Collectorate and Revenue Department.',
    districts: [
      { id: 'tn-chennai', name: 'Chennai', localBodyNote: 'Greater Chennai Corporation, Water Resources Dept. & TNSWA; verify marshland/forest division boundaries.' },
      { id: 'tn-kanchipuram', name: 'Kanchipuram', localBodyNote: 'District Collectorate, Revenue Dept. & Public Works / Water Resources Dept.' },
      { id: 'tn-ramanathapuram', name: 'Ramanathapuram', localBodyNote: 'District Forest Office, Revenue Dept. & coastal authority where marine/estuarine limits apply.' },
    ],
    sourceIds: ['src-tnswa-ramsar'],
  },
  {
    code: 'DL',
    name: 'NCT of Delhi',
    authorityName: 'Wetland Authority of Delhi',
    nodalDepartment: 'Department of Environment, GNCTD',
    portalUrl: 'https://swa.delhi.gov.in/',
    notificationNote:
      'Check Wetland Authority of Delhi disclosures alongside land-owning agencies (DDA, Irrigation & Flood Control, Revenue, or Municipal Corporation).',
    districts: [
      { id: 'dl-south', name: 'South Delhi', localBodyNote: 'Verify land-owning agency (Revenue / DDA / Forest Ridge Management Board) before filing.' },
      { id: 'dl-north', name: 'North Delhi', localBodyNote: 'Check flood-plain jurisdiction alongside Irrigation & Flood Control Dept.' },
    ],
    sourceIds: ['src-delhi-swa'],
  },
  {
    code: 'MP',
    name: 'Madhya Pradesh',
    authorityName: 'Madhya Pradesh State Wetland Authority (EPCO)',
    nodalDepartment: 'Environmental Planning & Coordination Organisation (EPCO)',
    portalUrl: 'https://epco.mp.gov.in/',
    notificationNote:
      'State portal acts as the nodal reference. Confirm municipal lake records and revenue khasra schedules with the District Collector.',
    districts: [
      { id: 'mp-bhopal', name: 'Bhopal', localBodyNote: 'District Collectorate, Bhopal Municipal Corporation & EPCO wetland cell.' },
      { id: 'mp-indore', name: 'Indore', localBodyNote: 'District Collectorate, Urban Local Body & State Wetland Authority.' },
    ],
    sourceIds: ['src-mp-epco'],
  },
  {
    code: 'UP',
    name: 'Uttar Pradesh',
    authorityName: 'Uttar Pradesh State Wetland Authority',
    nodalDepartment: 'Environment, Forest & Climate Change Department, UP',
    portalUrl: 'https://upwetlands.in/',
    notificationNote:
      'UP wetlands portal is flagged as stale in this catalog (>180 days since last verification). Confirm active notices directly with the Forest / Collectorate office.',
    districts: [
      { id: 'up-lucknow', name: 'Lucknow', localBodyNote: 'District Wetland Committee chaired by District Magistrate & Divisional Forest Officer.' },
      { id: 'up-varanasi', name: 'Varanasi', localBodyNote: 'District Wetland Committee, Revenue Dept. & Urban Local Body.' },
    ],
    sourceIds: ['src-up-wetlands'],
  },
  {
    code: 'OD',
    name: 'Odisha',
    authorityName: 'Odisha State Wetland Authority / Forest & Environment Dept.',
    nodalDepartment: 'Forest, Environment & Climate Change Department, Odisha',
    portalUrl: 'https://wildlife.odisha.gov.in/',
    notificationNote:
      'Check Forest/Wildlife and coastal lagoon authority overlaps separately before filing encroachment evidence.',
    districts: [
      { id: 'od-khordha', name: 'Khordha', localBodyNote: 'District Collectorate, Divisional Forest Officer & Chilika/coastal agencies where applicable.' },
      { id: 'od-puri', name: 'Puri', localBodyNote: 'Verify coastal/estuarine jurisdiction with state wildlife and revenue offices.' },
    ],
    sourceIds: ['src-odisha-wildlife'],
  },
  {
    code: 'OTHER',
    name: 'Other State / UT (National Fallback)',
    authorityName: 'Respective State / UT Wetland Authority (via MoEF&CC)',
    nodalDepartment: 'State Environment / Forest Department & District Collectorate',
    portalUrl: 'https://indianwetlands.in/',
    notificationNote:
      'State-specific portal links are not yet verified in this catalog. Use the National Wetlands of India Portal and District Collectorate / CPGRAMS fallback.',
    districts: [
      { id: 'other-district', name: 'Any District (Verify SWA / District Wetland Committee)', localBodyNote: 'Start with the District Magistrate / Collector (Chair of District Wetland Committee) and request the published Brief Document or Rule 7 notification status.' },
    ],
    sourceIds: ['src-indianwetlands', 'src-moef', 'src-pgportal'],
  },
]);

export const WETLAND_CATEGORIES = Object.freeze([
  {
    id: 'rule7_notified',
    label: 'Rule 7 Notified Wetland / Ramsar Site',
    statutoryBasis: 'Wetlands (Conservation and Management) Rules, 2017 — Rule 4 & Rule 7(4)',
    overlapWarning:
      'Operative Gazette restrictions apply strictly within the notified boundary and Zone of Influence. Cite the Gazette notification number and survey schedule.',
  },
  {
    id: 'draft_or_brief',
    label: 'Draft Notification / Brief Document Stage',
    statutoryBasis: 'Wetlands Rules, 2017 — Rule 7(1)–(3)',
    overlapWarning:
      'Draft boundaries are open to revision during the 60-day objection window. Do NOT claim statutory finality from a draft map alone.',
  },
  {
    id: 'inventory_only',
    label: 'NWIA / VEDAS Satellite Atlas Only (Unnotified)',
    statutoryBasis: 'MoEF&CC / SAC-ISRO Inventory Reference',
    overlapWarning:
      'Satellite atlas polygons (typically 1:50,000) are indicative only and do NOT by themselves establish legal notification or plot-level encroachment.',
  },
  {
    id: 'forest_or_protected',
    label: 'Wetland Inside Forest / Wildlife Sanctuary / Protected Area',
    statutoryBasis: 'Indian Forest Act, 1927 / Wildlife (Protection) Act, 1972 (Rule 3 Overlap)',
    overlapWarning:
      'Rule 3 of the Wetlands Rules, 2017 excludes areas already covered under Forest/Wildlife laws from duplicate Rule 7 notification. Route primarily to the Forest / Wildlife Department.',
  },
  {
    id: 'coastal_crz',
    label: 'Coastal / Estuarine / Mangrove Wetland (CRZ Overlap)',
    statutoryBasis: 'CRZ Notification & Wetlands Rules, 2017 (Rule 3 Overlap)',
    overlapWarning:
      'Coastal regulation zones are handled under separate CRZ authorities alongside the State Wetland Authority. Verify jurisdiction with SCZMA and SWA.',
  },
  {
    id: 'local_pond_revenue',
    label: 'Village Pond / Urban Lake / Revenue Waterbody',
    statutoryBasis: 'State Municipal / Revenue / Waterbody Protection Laws',
    overlapWarning:
      'Smaller ponds or constructed irrigation/drinking-water tanks may fall under Rule 3 exclusions. Route to Revenue/Tehsildar, Municipal Body, or State Lake Authority.',
  },
]);

export const ISSUE_TYPES = Object.freeze([
  {
    id: 'filling_construction',
    label: 'Earth filling, dumping debris, or permanent construction',
    primaryDepartment: 'State / UT Wetland Authority & District Collectorate',
    ruleReference: 'Rule 4(2)(i) & 4(2)(vi) — Conversion & Permanent Construction within 50 m Mean HFL',
    secondaryDepartments: ['Revenue / Land Records Department', 'Municipal / Urban Local Body'],
    needsUrgentFlag: false,
  },
  {
    id: 'solid_waste_sewage',
    label: 'Solid waste dumping or untreated sewage / industrial effluent',
    primaryDepartment: 'State Pollution Control Board (SPCB) / CPCB',
    ruleReference: 'Rule 4(2)(ii)–(v) — Waste & Untreated Discharge Prohibitions',
    secondaryDepartments: ['State / UT Wetland Authority', 'Municipal Corporation / Panchayat'],
    needsUrgentFlag: true,
  },
  {
    id: 'boundary_dispute_record',
    label: 'Missing boundary pillars, map mismatch, or notification check',
    primaryDepartment: 'District Wetland Committee & Revenue Survey Office',
    ruleReference: 'Rule 7(1)–(4) — Brief Document, Demarcation & Gazette Schedule',
    secondaryDepartments: ['State / UT Wetland Authority', 'RTI Nodal Officer'],
    needsUrgentFlag: false,
  },
  {
    id: 'tree_or_habitat_damage',
    label: 'Clearing marsh vegetation, mangroves, or wildlife habitat',
    primaryDepartment: 'State Forest & Wildlife Department',
    ruleReference: 'Forest / Wildlife Acts & Wetland Ecological Character Rules',
    secondaryDepartments: ['State / UT Wetland Authority', 'SCZMA (if coastal)'],
    needsUrgentFlag: false,
  },
  {
    id: 'illegal_abstraction_drain',
    label: 'Unauthorized water drainage, bund breach, or inlet blocking',
    primaryDepartment: 'Water Resources / Irrigation Department & District Collectorate',
    ruleReference: 'Rule 4 — Hydrological Integrity & Surface Water Flow',
    secondaryDepartments: ['State / UT Wetland Authority', 'District Disaster Control Room (1077)'],
    needsUrgentFlag: true,
  },
  {
    id: 'unanswered_complaint',
    label: 'Delayed / unanswered prior complaint needing escalation',
    primaryDepartment: 'CPGRAMS / State Grievance Portal / NGT (for statutory remedy)',
    ruleReference: 'Administrative Grievance Escalation & NGT Act, 2010',
    secondaryDepartments: ['RTI Online (to request file movement & inspection reports)', 'State Wetland Authority Appellate Desk'],
    needsUrgentFlag: false,
  },
]);

export const AUTHORITIES_DIRECTORY = Object.freeze([
  {
    id: 'auth-swa',
    tier: 'state',
    name: 'State / UT Wetland Authority (SWA / UTWA)',
    role: 'Primary statutory body under the Wetlands (Conservation and Management) Rules, 2017 for preparing Brief Documents, issuing notifications, monitoring ecological character, and coordinating enforcement.',
    officialUrl: 'https://indianwetlands.in/',
    filingChannelNote: 'Submit written, dated factual representations directly via the relevant SWA portal or official office address (state links shown in the Official Sources tab).',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-dwc',
    tier: 'district',
    name: 'District Wetland Committee / District Collectorate',
    role: 'District-level coordination body (typically chaired by the District Magistrate / Collector) responsible for ground-truthing, cadastral demarcation, revenue survey checks, and inter-department action.',
    officialUrl: 'https://pgportal.gov.in/',
    filingChannelNote: 'File at the District Collectorate grievance cell or official state public grievance portal. Request an official docket / receipt number.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-spcb',
    tier: 'agency',
    name: 'State Pollution Control Board (SPCB) / CPCB',
    role: 'Competent statutory agency for untreated sewage discharge, industrial effluents, chemical spills, and solid waste dumping affecting water quality.',
    officialUrl: 'https://cpcb.nic.in/',
    filingChannelNote: 'Use the relevant State PCB complaint portal or CPCB portal. For active toxic spills or acute public safety risks, also alert 112 / 1077.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-forest',
    tier: 'state',
    name: 'State Forest & Wildlife Department',
    role: 'Primary competent authority where the wetland lies inside a Reserve Forest, Protected Area, Sanctuary, or notified wildlife/mangrove zone (Rule 3 exclusion applies).',
    officialUrl: 'https://moef.gov.in/',
    filingChannelNote: 'Submit to the Divisional Forest Officer (DFO) / Chief Wildlife Warden with site landmark and date-stamped public photographs.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-local',
    tier: 'district',
    name: 'Revenue Department / Municipal Body / Water Resources Dept.',
    role: 'Custodian of village tanks, municipal lakes, storm-water inlets, and survey/khasra land records outside notified Rule 7 boundaries.',
    officialUrl: 'https://jalshakti-dowr.gov.in/',
    filingChannelNote: 'Request revenue map (shajra / FMB) verification and encroachment register inspection via the Tehsildar, ULB Commissioner, or Irrigation Executive Engineer.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-moef-parivesh',
    tier: 'national',
    name: 'MoEF&CC & PARIVESH Environmental Clearance Portal',
    role: 'Central nodal ministry and portal for verifying whether a large project holds Environmental / CRZ / Forest clearance conditions.',
    officialUrl: 'https://parivesh.nic.in/',
    filingChannelNote: 'Search published clearance letters on PARIVESH before alleging lack of permission.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-rti',
    tier: 'national',
    name: 'RTI Online (Central & State RTI Portals)',
    role: 'Statutory channel to obtain certified copies of Brief Documents, demarcation maps, inspection notes, show-cause notices, and complaint action-taken records.',
    officialUrl: 'https://rtionline.gov.in/',
    filingChannelNote: 'Request specific records (file number, inspection date, boundary map copy). Do NOT ask hypothetical questions or include unnecessary third-party personal data.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-cpgrams',
    tier: 'national',
    name: 'CPGRAMS (Centralized Public Grievance Portal)',
    role: 'Official escalation gateway for tracking unresolved administrative grievances routed to central ministries or participating state/UT departments.',
    officialUrl: 'https://pgportal.gov.in/',
    filingChannelNote: 'Attach your prior docket number, submission date, and masked reference only. Always verify receipt directly on pgportal.gov.in.',
    lastVerifiedDate: '2026-12-27',
  },
  {
    id: 'auth-ngt',
    tier: 'national',
    name: 'National Green Tribunal (NGT)',
    role: 'Specialized statutory tribunal for substantial environmental disputes and appeals involving wetland protection and non-compliance with environmental laws.',
    officialUrl: 'https://greentribunal.gov.in/',
    filingChannelNote: 'Verify filing procedures, limitation periods, and cause lists directly on greentribunal.gov.in. Seek qualified legal counsel before tribunal filing.',
    lastVerifiedDate: '2026-12-27',
  },
]);

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-moef',
    title: 'MoEF&CC — Wetlands (Conservation and Management) Rules, 2017',
    url: 'https://moef.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'Ministry of Environment, Forest and Climate Change',
    recordType: 'Statutory Rules & Notifications',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Primary central ministry portal publishing national wetland rules, advisories, and statutory amendments.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-egazette',
    title: 'e-Gazette of India — Official Gazette Notifications',
    url: 'https://egazette.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'Department of Publication, MoHUA',
    recordType: 'Official Gazette Publication',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Authoritative source for central Gazette notifications including G.S.R. 1203(E) and amendments.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-indianwetlands',
    title: 'Wetlands of India Portal (MoEF&CC)',
    url: 'https://indianwetlands.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'MoEF&CC / National Wetland Inventory',
    recordType: 'Inventory & Ramsar Site Profiles',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Public profiles for Ramsar sites and State Wetland Authority contacts; verify whether individual wetlands are legally notified.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-vedas',
    title: 'SAC-ISRO VEDAS — National Wetland Inventory Atlas',
    url: 'https://vedas.sac.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'Space Applications Centre (ISRO)',
    recordType: 'Remote Sensing Atlas (1:50,000 Indicative)',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Indicative satellite-mapped polygons only. Do NOT treat atlas layers as legally notified plot-level boundaries.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-parivesh',
    title: 'PARIVESH — Environmental, Forest & CRZ Clearance Portal',
    url: 'https://parivesh.nic.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'MoEF&CC Clearance Division',
    recordType: 'Clearance & Compliance Records',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Check published project clearance letters and compliance conditions before submitting an encroachment claim.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-cpcb',
    title: 'Central Pollution Control Board (CPCB)',
    url: 'https://cpcb.nic.in/',
    jurisdictionTier: 'agency',
    stateCode: 'ALL',
    department: 'CPCB / SPCBs',
    recordType: 'Water Quality & Pollution Reporting',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Pollution control rules, standards, and national water-quality reference links.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-pgportal',
    title: 'CPGRAMS — Public Grievance Registration & Status',
    url: 'https://pgportal.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'DARPG',
    recordType: 'Official Grievance & Status Link',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Official portal to submit administrative grievances and check live status using your own official docket.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-rtionline',
    title: 'RTI Online — Request Official Records & Inspection Notes',
    url: 'https://rtionline.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'DoPT (Central Ministries; State portals vary)',
    recordType: 'Records Access Portal',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Central RTI filing portal. For state departments, verify the respective State RTI portal or offline IPO/DD address.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-ngt',
    title: 'National Green Tribunal (NGT)',
    url: 'https://greentribunal.gov.in/',
    jurisdictionTier: 'national',
    stateCode: 'ALL',
    department: 'NGT Principal & Zonal Benches',
    recordType: 'Tribunal Orders & Cause Lists',
    lastVerifiedDate: '2026-12-27',
    availability: 'verified',
    statusNote: 'Verify published orders, bench jurisdiction, and filing status directly on the official NGT website.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-swak-portal',
    title: 'State Wetland Authority Kerala (SWAK)',
    url: 'https://www.swak.kerala.gov.in/',
    jurisdictionTier: 'state',
    stateCode: 'KL',
    department: 'Environment Department, Kerala',
    recordType: 'State Authority Portal',
    lastVerifiedDate: '2026-12-23',
    availability: 'verified',
    statusNote: 'Official Kerala authority portal hosting notification PDFs and brief document references.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-swak-ashtamudi-pdf',
    title: 'SWAK — Ashtamudi Wetland Notification Reference PDF',
    url: 'https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/2.Ashtamudi.pdf#page=16',
    jurisdictionTier: 'district',
    stateCode: 'KL',
    department: 'SWAK (Kollam District)',
    recordType: 'Published Notification / Boundary PDF',
    lastVerifiedDate: '2026-12-23',
    availability: 'verified',
    statusNote: 'Check page 16 map sheet and verify whether subsequent corrigenda were issued.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-swak-sasthamkotta-pdf',
    title: 'SWAK — Sasthamkotta Lake Notification Reference PDF',
    url: 'https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/17.Sasthamkotta-Lake.pdf',
    jurisdictionTier: 'district',
    stateCode: 'KL',
    department: 'SWAK (Kollam District)',
    recordType: 'Published Notification / Boundary PDF',
    lastVerifiedDate: '2026-12-23',
    availability: 'verified',
    statusNote: 'Verify publication date, map scale, and survey schedule directly inside the official PDF.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-tnswa-ramsar',
    title: 'TNSWA — Tamil Nadu Ramsar Site Information',
    url: 'https://www.tnswa.tn.gov.in/ramsar-site-information.php',
    jurisdictionTier: 'state',
    stateCode: 'TN',
    department: 'Tamil Nadu State Wetland Authority',
    recordType: 'State Ramsar & Boundary Index',
    lastVerifiedDate: '2026-12-23',
    availability: 'verified',
    statusNote: 'Official Ramsar site information directory; confirm local demarcation orders at District Collectorate.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-delhi-swa',
    title: 'Wetland Authority of Delhi',
    url: 'https://swa.delhi.gov.in/',
    jurisdictionTier: 'state',
    stateCode: 'DL',
    department: 'Department of Environment, GNCTD',
    recordType: 'State / UT Authority Portal',
    lastVerifiedDate: '2026-12-27',
    availability: 'conflicting',
    statusNote: 'Multiple land-owning agencies (DDA, Revenue, I&FC, MCD) share Delhi wetland records. Verify which agency holds the specific survey plot before filing.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-mp-epco',
    title: 'EPCO — Madhya Pradesh State Wetland Authority',
    url: 'https://epco.mp.gov.in/',
    jurisdictionTier: 'state',
    stateCode: 'MP',
    department: 'EPCO, Madhya Pradesh',
    recordType: 'State Authority Portal',
    lastVerifiedDate: null,
    availability: 'incomplete',
    statusNote: 'Last-verified date is pending manual confirmation. Confirm current contact officer and submission address before mailing physical evidence.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-up-wetlands',
    title: 'Uttar Pradesh State Wetland Authority Portal',
    url: 'https://upwetlands.in/',
    jurisdictionTier: 'state',
    stateCode: 'UP',
    department: 'UP Environment, Forest & Climate Change Dept.',
    recordType: 'State Authority Portal',
    lastVerifiedDate: '2026-04-10',
    availability: 'stale',
    statusNote: 'Last verified over 180 days ago. Recheck portal availability and active notifications directly before relying on archived links.',
    requiresLiveCheck: true,
  },
  {
    id: 'src-odisha-wildlife',
    title: 'Odisha Forest & Wildlife Portal (Wetland Reference)',
    url: 'https://wildlife.odisha.gov.in/',
    jurisdictionTier: 'state',
    stateCode: 'OD',
    department: 'Forest, Environment & Climate Change Dept., Odisha',
    recordType: 'State Authority Portal',
    lastVerifiedDate: '2026-05-02',
    availability: 'unavailable',
    statusNote: 'Flagged as temporarily unavailable during last check. Use District Collectorate, Indian Wetlands Portal, or CPGRAMS as backup reference.',
    requiresLiveCheck: true,
  },
]);

export const CASE_STAGES = Object.freeze([
  {
    id: 'observation_logged',
    order: 1,
    label: '1. Observation & Record Check',
    plainMeaning:
      'You observed a suspected change (filling, waste, drainage, or clearing) and checked published boundary/notification records first.',
    citizenNextStep:
      'Confirm whether the site is notified under Rule 7, draft, NWIA-only, forest, CRZ, or a local revenue/municipal pond. Avoid accusing named individuals.',
    typicalDocuments: [
      'Date-stamped wide-angle public landmark photos (without private faces or vehicle plates)',
      'Published Gazette / Brief Document or NWIA atlas sheet reference',
      'Coarse location description (village/ward/landmark — avoid exact nesting or private home GPS)',
    ],
  },
  {
    id: 'authority_routed',
    order: 2,
    label: '2. Competent Authority Identified',
    plainMeaning:
      'You identified the primary statutory authority and any overlapping departments responsible for that wetland type and issue.',
    citizenNextStep:
      'Confirm the official submission channel, mailing/portal address, and whether emergency pollution/flood response (112/1077/SPCB) is also needed.',
    typicalDocuments: [
      'Authority routing checklist printout',
      'PARIVESH clearance search note (if a large project is involved)',
      'Copy of prior local notice or signage (if publicly displayed)',
    ],
  },
  {
    id: 'evidence_submitted',
    order: 3,
    label: '3. Evidence Submitted via Official Channel',
    plainMeaning:
      'You personally filed your factual representation directly with the official authority portal, email, or physical inward desk.',
    citizenNextStep:
      'Save the submission confirmation, inward stamp, or portal receipt safely in your own records. Do NOT paste Aadhaar/OTP or raw private owner IDs here.',
    typicalDocuments: [
      'Signed representation with factual timeline',
      'Official inward receipt or portal confirmation screenshot (mask personal details before sharing)',
      'Index of annexed public records',
    ],
  },
  {
    id: 'acknowledgement_received',
    order: 4,
    label: '4. Official Acknowledgement / Docket Issued',
    plainMeaning:
      'The receiving authority assigned a complaint, grievance, or file reference number for tracking.',
    citizenNextStep:
      'Record only a masked reference (for example, `SWAK-****-204`) in local notes. Check live status solely on the official portal.',
    typicalDocuments: [
      'Official acknowledgement / docket notice',
      'Forwarding memo if transferred to another department',
    ],
  },
  {
    id: 'field_inspection',
    order: 5,
    label: '5. Joint Demarcation / Field Inspection',
    plainMeaning:
      'Officials (e.g., Revenue Surveyor, SWA nodal officer, Forest/SPCB staff) verify ground boundaries, survey numbers, and site conditions.',
    citizenNextStep:
      'If no inspection update is published after a reasonable wait, consider requesting the inspection date or copy of the field panchnama via RTI.',
    typicalDocuments: [
      'Public inspection notice or panchnama reference (if disclosed)',
      'Cadastral/FMB/shajra survey comparison note',
    ],
  },
  {
    id: 'show_cause_or_notice',
    order: 6,
    label: '6. Show-Cause / Removal / Restoration Notice',
    plainMeaning:
      'If an authority finds a prima facie statutory violation after official verification, it may issue a show-cause, stop-work, or restoration notice.',
    citizenNextStep:
      'Remember: only the competent authority can issue legal findings. Keep published notice dates and reply deadlines separate from unverified rumors.',
    typicalDocuments: [
      'Publicly issued notice / order reference number and date',
      'Hearing or compliance schedule (if publicly announced)',
    ],
  },
  {
    id: 'action_or_appeal',
    order: 7,
    label: '7. Compliance Action, Escalation, or Tribunal Appeal',
    plainMeaning:
      'Ongoing restoration, departmental penalty/enforcement, CPGRAMS administrative escalation, RTI follow-up, or NGT filing.',
    citizenNextStep:
      'Verify official hearing/cause-list dates on greentribunal.gov.in or state portals. Consult qualified legal aid for statutory appeals.',
    typicalDocuments: [
      'RTI response / Action Taken Report (ATR)',
      'Escalation docket or tribunal filing number (masked in public notes)',
    ],
  },
  {
    id: 'closed_or_verified',
    order: 8,
    label: '8. Closure / Published Compliance Record',
    plainMeaning:
      'The case is closed with an official compliance report, restoration completion note, or finding that no violation existed.',
    citizenNextStep:
      'Save the final official order reference and record whether monitoring or community follow-up is still needed.',
    typicalDocuments: [
      'Final official order / closure letter reference',
      'Post-action dated public observation photos (no private identifiers)',
    ],
  },
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'ev-location-landmark',
    category: 'Required Core',
    label: 'General location & public landmark (village, ward, taluk, district — avoid exact private residence or sensitive nesting GPS)',
    privacyCheck: 'Protects sensitive ecological habitats and private home addresses.',
  },
  {
    id: 'ev-notification-ref',
    category: 'Required Core',
    label: 'Boundary or notification status noted (Rule 7 Gazette PDF, draft notice, NWIA sheet, or marked "Not yet verified")',
    privacyCheck: 'Prevents false claims from indicative satellite overlays.',
  },
  {
    id: 'ev-dated-photos',
    category: 'Required Core',
    label: 'Date-stamped factual photographs taken safely from public access points (crop/blur faces, children, and vehicle plates)',
    privacyCheck: 'Never trespass onto private land or publish identifying images of bystanders.',
  },
  {
    id: 'ev-factual-description',
    category: 'Required Core',
    label: 'Neutral, chronological description of observed activity (what, where, when) without alleging criminal guilt or naming private landholders',
    privacyCheck: 'Reduces defamation/privacy risk and helps officials inspect accurately.',
  },
  {
    id: 'ev-clearance-check',
    category: 'Optional Strengthening',
    label: 'Cross-check note from PARIVESH / local public notice board showing whether a clearance or work order is publicly displayed',
    privacyCheck: 'Public record reference only.',
  },
  {
    id: 'ev-complainant-privacy',
    category: 'Privacy Safeguard',
    label: 'Confirm personal contact info (phone, email, address) is submitted ONLY on the official portal form — NOT pasted into public summaries or local exports',
    privacyCheck: 'Protects complainant identity and contact details from exposure.',
  },
  {
    id: 'ev-landholder-privacy',
    category: 'Privacy Safeguard',
    label: 'Exclude private landholder names, Aadhaar/PAN, bank details, and unverified ownership claims from shared checklists',
    privacyCheck: 'Protects third-party private landholder personal data.',
  },
]);

export const CROSS_LINKS = Object.freeze([
  {
    to: '/learn/wetland-boundary-notification-hub',
    title: 'Wetland Boundary Notification & Community Comment Hub',
    reason: 'Compare draft, final, amended, and withdrawn notification versions and map quality flags.',
  },
  {
    to: '/learn/wetland-boundary-notification-guide',
    title: 'Wetland Boundary Notification & Objection Preparation Guide',
    reason: 'Understand Rule 7 timelines, 50 m Mean HFL setbacks, and NWIA 1:50,000 map scale uncertainty.',
  },
  {
    to: '/community-pond-encroachment',
    title: 'Community Pond Encroachment Evidence & Restoration Follow-Up',
    reason: 'Organize local village/urban pond evidence packets and restoration chronologies.',
  },
  {
    to: '/waterbody-restoration',
    title: 'Waterbody Restoration Workspace',
    reason: 'Explore restoration milestones such as desilting, inlet cleanup, and boundary protection.',
  },
  {
    to: '/grievance-department-routing',
    title: 'Grievance Department Routing',
    reason: 'Cross-check general civic grievance pathways when issues span multiple municipal departments.',
  },
  {
    to: '/learn/rti-application-transfer-first-appeal-checklist',
    title: 'RTI Application Transfer & First Appeal Checklist',
    reason: 'Track RTI requests for Brief Documents, inspection notes, and demarcation records.',
  },
  {
    to: '/learn/biodiversity-management-committee-pbr-directory',
    title: 'District BMC & People’s Biodiversity Register Directory',
    reason: 'Coordinate local biodiversity register references alongside wetland habitat concerns.',
  },
]);

export const PRIVACY_SAFE_SAMPLE_CASES = Object.freeze([
  {
    id: 'sample-kl-01',
    maskedReference: 'DEMO-KL-****-204',
    title: '[Illustrative Sample] Debris dumping near estuarine channel edge',
    stateCode: 'KL',
    districtName: 'Kollam',
    wetlandCategoryId: 'rule7_notified',
    issueTypeId: 'filling_construction',
    authorityName: 'State Wetland Authority Kerala (SWAK)',
    stageId: 'field_inspection',
    submittedDate: '2026-10-14',
    lastUpdatedDate: '2026-11-08',
    sanitizedNotes:
      'Sample record only. Public landmark photo set referenced. Awaiting published joint demarcation inspection summary from District Wetland Committee. No private landholder or complainant data stored.',
    origin: 'illustrative_sample',
    officiallyConfirmed: false,
    isIllustrativeSample: true,
  },
  {
    id: 'sample-tn-02',
    maskedReference: 'DEMO-TN-****-119',
    title: '[Illustrative Sample] Blocked stormwater inlet check',
    stateCode: 'TN',
    districtName: 'Chennai',
    wetlandCategoryId: 'draft_or_brief',
    issueTypeId: 'illegal_abstraction_drain',
    authorityName: 'Tamil Nadu State Wetland Authority (TNSWA)',
    stageId: 'acknowledgement_received',
    submittedDate: '2026-11-22',
    lastUpdatedDate: '2026-12-03',
    sanitizedNotes:
      'Sample record only. Citizen verified draft record status first and submitted factual chronology through the official department channel. Not a live government docket.',
    origin: 'illustrative_sample',
    officiallyConfirmed: false,
    isIllustrativeSample: true,
  },
]);

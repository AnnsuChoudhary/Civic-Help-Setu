/**
 * @file catalog.js
 * @description Grounded official source catalog, state/UT water authority
 * profiles, lab tiers, sample-handling protocols, IS 10500:2012 reference
 * table (with Amendment No. 1 conflict transparency), advisories, and
 * escalation steps for Issue #7281.
 */

export const GUIDE_META = Object.freeze({
  issueNumber: 7281,
  routePath: '/learn/drinking-water-quality-testing-contamination-navigator',
  ruleVersion: '2026.12.29-r1',
  lastReviewedDate: '2026-12-29',
  reviewCycleDays: 180,
  disclaimer:
    'Independent informational workflow only. Civic Help Setu is not affiliated with BIS, MoJS/DDWS, JJM, NABL, MoHUA/CPHEEO, CPCB, MoHFW/IDSP, any State Water Board, or municipality. Nothing entered here is submitted externally, and no water reading here certifies water safe or diagnoses illness.',
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-bis-standards',
    title: 'Bureau of Indian Standards (BIS) — Standards Portal (IS 10500:2012)',
    authority: 'Bureau of Indian Standards (BIS)',
    jurisdiction: 'India (National)',
    category: 'standard',
    url: 'https://standards.bis.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official BIS portal to search IS 10500:2012 (Drinking Water Specification, Second Revision) and verify current amendments before relying on any parameter limit.',
    limitations:
      'Exact amendment PDF text and reaffirmation details must be checked directly on the BIS portal; packaged drinking water uses a separate standard (IS 14543).',
  },
  {
    id: 'src-bis-services',
    title: 'BIS Services Portal',
    authority: 'Bureau of Indian Standards (BIS)',
    jurisdiction: 'India (National)',
    category: 'standard',
    url: 'https://services.bis.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'General BIS services portal for standards access, testing references, and consumer information.',
    limitations:
      'Does not accept municipal tap-water contamination complaints directly.',
  },
  {
    id: 'src-jjm-wqmis-reports',
    title: 'JJM Water Quality Management Information System (WQMIS) — Public Reports & Lab Locator',
    authority: 'Department of Drinking Water and Sanitation, Ministry of Jal Shakti',
    jurisdiction: 'India (National; strongest rural coverage)',
    category: 'laboratory',
    url: 'https://ejalshakti.gov.in/WQMIS/Main/report',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official public portal listing state/UT reported water-quality test data and a utility to locate government or NABL-linked water testing laboratories.',
    limitations:
      'Civic Help Setu does not mirror live WQMIS records. Urban ward coverage may be absent; verify sample date, point, and fee directly with the listed lab.',
  },
  {
    id: 'src-jjm-wqmis-manual',
    title: 'JJM-WQMIS User Manual',
    authority: 'Department of Drinking Water and Sanitation, Ministry of Jal Shakti',
    jurisdiction: 'India (National)',
    category: 'sampling',
    url: 'https://ejalshakti.gov.in/WQMIS/Home/DownloadUserManualPDF',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official manual explaining laboratory roles, sample submission workflow, and public reporting fields in JJM-WQMIS.',
    limitations:
      'Publication date was not confirmed during verification; check the downloaded PDF header for revision date.',
  },
  {
    id: 'src-jjm-wqms-framework',
    title: 'Drinking Water Quality Monitoring & Surveillance (WQMS) Framework',
    authority: 'Jal Jeevan Mission, Ministry of Jal Shakti',
    jurisdiction: 'India (National — rural programme framework)',
    category: 'sampling',
    url: 'https://jaljeevanmission.gov.in/sites/default/files/guideline/WQMS-Framework.pdf',
    publishedDate: '2022-01-05',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'National framework covering water-quality parameters, reporting units, Field Test Kit (FTK) surveillance, and laboratory confirmation workflows.',
    limitations:
      'Rural programme framework; urban municipal procedures and state lab tariffs can differ.',
  },
  {
    id: 'src-jjm-guidelines',
    title: 'Jal Jeevan Mission — Guidelines Listing',
    authority: 'Jal Jeevan Mission, Ministry of Jal Shakti',
    jurisdiction: 'India (National)',
    category: 'policy',
    url: 'https://jaljeevanmission.gov.in/guidelines?page=1',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official guidelines archive for rural drinking-water monitoring, surveillance, and community water-quality programmes.',
    limitations:
      'Check individual documents for issue date and state-specific adoption.',
  },
  {
    id: 'src-pib-nabl-labs',
    title: 'PIB Release — NABL-Accredited Water Quality Testing Laboratories (PRID 2198887)',
    authority: 'Press Information Bureau, Ministry of Jal Shakti',
    jurisdiction: 'India (National)',
    category: 'laboratory',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2198887&lang=1&reg=3',
    publishedDate: '2025-12-04',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Public information note summarizing JJM-WQMIS integration with NABL-accredited and recognized water testing laboratories.',
    limitations:
      'Aggregate historical counts in press releases cannot confirm whether a specific local lab is currently operational or accredited today.',
  },
  {
    id: 'src-nabl-directory',
    title: 'NABL Official Directory — Search Accredited Testing Laboratories',
    authority: 'National Accreditation Board for Testing and Calibration Laboratories (NABL)',
    jurisdiction: 'India (National)',
    category: 'laboratory',
    url: 'https://nabl-india.org/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official directory to verify whether a private or government laboratory holds active accreditation and whether its approved scope explicitly covers drinking water / IS 10500 parameters.',
    limitations:
      'Accreditation covers only the parameters and methods listed in the lab scope schedule — verify certificate validity date before paying.',
  },
  {
    id: 'src-mohua-cpheeo',
    title: 'MoHUA Portal — CPHEEO Water Supply & Treatment Manuals',
    authority: 'Ministry of Housing and Urban Affairs (MoHUA) / CPHEEO',
    jurisdiction: 'India (National — urban water supply)',
    category: 'policy',
    url: 'https://mohua.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Technical wing manuals for urban piped water supply, disinfection, distribution monitoring, and municipal operations.',
    limitations:
      'Engineering guidance for urban utilities, not a citizen complaint-filing portal or binding SLA table.',
  },
  {
    id: 'src-cpcb-water',
    title: 'Central Pollution Control Board (CPCB) — Water Quality Monitoring',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdiction: 'India (National — surface/groundwater & industrial discharges)',
    category: 'authority',
    url: 'https://cpcb.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Oversees the National Water Quality Monitoring Programme (NWMP) with SPCBs/PCCs for rivers, lakes, groundwater, and industrial effluent enforcement.',
    limitations:
      'Ambient river/groundwater monitoring is distinct from household tap-water potability testing.',
  },
  {
    id: 'src-ncdc-mohfw',
    title: 'National Centre for Disease Control (NCDC) — IDSP & Outbreak Response',
    authority: 'Ministry of Health and Family Welfare (MoHFW) / NCDC',
    jurisdiction: 'India (National — public health surveillance)',
    category: 'health',
    url: 'https://ncdc.mohfw.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Nodal public health agency guiding epidemic-prone disease surveillance including acute diarrhoeal diseases, cholera, typhoid, and viral hepatitis.',
    limitations:
      'Not an individual medical triage service — call 112 or 108 in emergencies or visit a clinician immediately.',
  },
  {
    id: 'src-ihip-mohfw',
    title: 'Integrated Health Information Platform (IHIP) / IDSP Portal',
    authority: 'Ministry of Health and Family Welfare (MoHFW)',
    jurisdiction: 'India (National — public health reporting)',
    category: 'health',
    url: 'https://ihip.mohfw.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official platform used by authorized public health units for disease surveillance and outbreak tracking.',
    limitations:
      'Authorized health-unit reporting portal; citizens report suspected clusters through local PHC/CMO/District Surveillance Unit or helplines.',
  },
  {
    id: 'src-cpgrams',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    jurisdiction: 'India (National — central & routed state grievances)',
    category: 'escalation',
    url: 'https://pgportal.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official escalation portal for unresolved public-service grievances when utility/municipal channels fail to respond.',
    limitations:
      'State/local water grievances may be transferred to state portals with variable response times; no guaranteed resolution timeline.',
  },
  {
    id: 'src-ngt',
    title: 'National Green Tribunal (NGT)',
    authority: 'National Green Tribunal',
    jurisdiction: 'India (National — environmental disputes)',
    category: 'escalation',
    url: 'https://greentribunal.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Statutory environmental tribunal for substantial water pollution, industrial discharge, or systemic contamination disputes.',
    limitations:
      'Filing fees, territorial bench rules, and statutory limitation periods are not verified here — check the official portal or legal aid (DLSA/NALSA).',
  },
  {
    id: 'src-who-gdwq',
    title: 'WHO — Guidelines for Drinking-water Quality (Reference Portal)',
    authority: 'World Health Organization (WHO)',
    jurisdiction: 'International (Reference only)',
    category: 'standard',
    url: 'https://www.who.int/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Authoritative international health-based reference supporting national drinking-water standards and water safety plans.',
    limitations:
      'General international guidance only; Indian statutory limits follow BIS IS 10500:2012 and applicable state/UT orders.',
  },
  {
    id: 'src-cdc-advisories',
    title: 'Drinking Water Advisories: An Overview (Terminology Reference)',
    authority: 'US Centers for Disease Control and Prevention (CDC)',
    jurisdiction: 'International (Terminology reference only)',
    category: 'health',
    url: 'https://www.cdc.gov/water-emergency/about/drinking-water-advisories-an-overview.html/',
    publishedDate: '2024-09-16',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Explains plain-language differences between Boil Water, Do Not Drink, and Do Not Use advisories.',
    limitations:
      'US educational reference only — never replaces an active local Indian municipal or District Health Officer notice.',
  },
  {
    id: 'src-djb-quality',
    title: 'Delhi Jal Board — Daily Drinking Water Quality Reports',
    authority: 'Delhi Jal Board (DJB)',
    jurisdiction: 'NCT of Delhi',
    category: 'authority',
    url: 'https://delhijalboard.delhi.gov.in/daily-drinking-water-quality',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Publishes sample collection reports with separate posting dates across DJB supply areas.',
    limitations:
      'Confirm whether DJB serves your colony/area (NDMC and Delhi Cantonment have separate authorities).',
  },
  {
    id: 'src-djb-contact',
    title: 'Delhi Jal Board — Water Complaints & Helpline (1916)',
    authority: 'Delhi Jal Board (DJB)',
    jurisdiction: 'NCT of Delhi',
    category: 'authority',
    url: 'https://delhijalboard.delhi.gov.in/jalboard/contact-us',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Lists helpline 1916 and grievance contact channels for DJB water supply and quality issues.',
    limitations:
      'Testing fee/turnaround SLAs for resident-requested lab tests are not verified here — confirm directly with DJB.',
  },
  {
    id: 'src-bmc',
    title: 'BMC (Brihanmumbai Municipal Corporation) — Water Supply & Civic Portal',
    authority: 'Brihanmumbai Municipal Corporation (BMC)',
    jurisdiction: 'Mumbai, Maharashtra',
    category: 'authority',
    url: 'https://portal.mcgm.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official Mumbai municipal portal for water-department services, civic complaint routing (helpline 1916), and status lookup.',
    limitations:
      'Applies to BMC wards only; Thane/Navi Mumbai/Pune and rural areas have separate utilities.',
  },
  {
    id: 'src-mjp',
    title: 'Maharashtra Jeevan Pradhikaran (MJP)',
    authority: 'Maharashtra Jeevan Pradhikaran (MJP)',
    jurisdiction: 'Maharashtra (outside BMC jurisdiction)',
    category: 'authority',
    url: 'https://mjp.maharashtra.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State water-supply and sewerage board supporting regional schemes and district-level water systems across Maharashtra.',
    limitations:
      'Individual municipal corporations (e.g., PMC, TMC) operate local distribution and complaint desks separately.',
  },
  {
    id: 'src-bwssb',
    title: 'Bangalore Water Supply and Sewerage Board (BWSSB)',
    authority: 'BWSSB',
    jurisdiction: 'Bengaluru, Karnataka',
    category: 'authority',
    url: 'https://www.bwssb.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official utility for piped drinking-water supply, quality monitoring, and sewerage services in Bengaluru.',
    limitations:
      'Verify exact current complaint helpline, test fees, and turnaround schedule directly on bwssb.gov.in.',
  },
  {
    id: 'src-cmwssb',
    title: 'Chennai Metropolitan Water Supply and Sewerage Board (CMWSSB)',
    authority: 'CMWSSB',
    jurisdiction: 'Chennai, Tamil Nadu',
    category: 'authority',
    url: 'https://chennaimetrowater.tn.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official water and sewerage board for Chennai metropolitan supply, quality grievances, and lab services.',
    limitations:
      'Outside Chennai metropolitan area, verify jurisdiction with TWAD Board or the local urban body.',
  },
  {
    id: 'src-twad',
    title: 'Tamil Nadu Water Supply and Drainage Board (TWAD)',
    authority: 'TWAD Board',
    jurisdiction: 'Tamil Nadu (outside Chennai)',
    category: 'authority',
    url: 'https://www.twadboard.tn.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State board supporting rural and municipal drinking-water schemes and water testing laboratories across Tamil Nadu.',
    limitations:
      'Confirm district lab address, sample fee, and submission window before travelling.',
  },
  {
    id: 'src-hmwssb',
    title: 'Hyderabad Metropolitan Water Supply and Sewerage Board (HMWSSB)',
    authority: 'HMWSSB',
    jurisdiction: 'Hyderabad, Telangana',
    category: 'authority',
    url: 'https://www.hyderabadwater.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official portal for Hyderabad drinking-water supply, contamination complaints, and water-quality notices.',
    limitations:
      'Verify current lab fees and citizen complaint SLA directly on the official portal.',
  },
  {
    id: 'src-phed-rj',
    title: 'Public Health Engineering Department (PHED) — Rajasthan',
    authority: 'PHED Rajasthan',
    jurisdiction: 'Rajasthan',
    category: 'authority',
    url: 'https://phedwater.rajasthan.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State department responsible for urban and rural drinking-water supply and district water-testing laboratories in Rajasthan.',
    limitations:
      'Confirm exact lab tariff and fluoride/salinity panel availability locally.',
  },
  {
    id: 'src-upjn',
    title: 'Uttar Pradesh Jal Nigam (Rural) Portal',
    authority: 'UP Jal Nigam (Rural)',
    jurisdiction: 'Uttar Pradesh',
    category: 'authority',
    url: 'https://upjn.co.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-04-02',
    dataStatus: 'stale',
    dataKind: 'official_reference',
    summary:
      'State agency supporting rural water-supply infrastructure and JJM implementation in Uttar Pradesh.',
    limitations:
      'Verification date is older than 180 days relative to 2026-12-29; urban municipal supplies are handled separately by Nagar Nigams / Jal Sansthan.',
  },
  {
    id: 'src-kwa',
    title: 'Kerala Water Authority (KWA)',
    authority: 'Kerala Water Authority',
    jurisdiction: 'Kerala',
    category: 'authority',
    url: 'https://kwa.kerala.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State authority overseeing piped water supply, treatment, quality testing, and consumer grievances across Kerala.',
    limitations:
      'Verify laboratory testing fee schedule and sample collection hours on kwa.kerala.gov.in.',
  },
  {
    id: 'src-gwssb',
    title: 'Gujarat Water Supply and Sewerage Board (GWSSB)',
    authority: 'GWSSB Gujarat',
    jurisdiction: 'Gujarat',
    category: 'authority',
    url: 'https://gwssb.gujarat.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State board supporting regional/rural drinking-water supply schemes and water-quality monitoring in Gujarat.',
    limitations:
      'Major municipal corporations (e.g., AMC, SMC, VMC) run separate urban water departments.',
  },
  {
    id: 'src-wbphe',
    title: 'West Bengal Public Health Engineering Department (PHED)',
    authority: 'WB PHED',
    jurisdiction: 'West Bengal',
    category: 'authority',
    url: 'https://wbphed.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State department responsible for drinking-water supply, arsenic/iron monitoring zones, and public testing labs in West Bengal.',
    limitations:
      'Kolkata Municipal Corporation operates separate urban piped supply; confirm exact authority for your ward.',
  },
  {
    id: 'src-watco',
    title: 'Water Corporation of Odisha (WATCO)',
    authority: 'WATCO Odisha',
    jurisdiction: 'Odisha (urban service areas)',
    category: 'authority',
    url: 'https://www.watcoodisha.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Urban water utility managing piped water supply and quality programmes in covered cities of Odisha.',
    limitations:
      'Rural areas fall under RWSS / Gram Panchayat and JJM-WQMIS laboratories.',
  },
  {
    id: 'src-mpphed',
    title: 'Madhya Pradesh Public Health Engineering Department (MP PHED)',
    authority: 'MP PHED',
    jurisdiction: 'Madhya Pradesh',
    category: 'authority',
    url: 'https://mpphed.nic.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State department overseeing drinking-water supply and district/block laboratories across Madhya Pradesh.',
    limitations:
      'Confirm municipal vs rural jurisdiction and current lab fee chart locally.',
  },
  // Transparent illustrative edge cases demonstrating missing, conflicting, and expired states
  {
    id: 'src-unavailable-legacy-lab',
    title: 'Legacy District Lab Tariff & Turnaround PDF (Illustrative Unavailable Record)',
    authority: 'Unverified / Missing State Tariff Archive',
    jurisdiction: 'Illustrative Edge Case — State-Specific',
    category: 'laboratory',
    url: '',
    publishedDate: null,
    lastVerifiedDate: null,
    dataStatus: 'unavailable',
    dataKind: 'illustrative_edge_case',
    summary:
      'Demonstrates transparent handling when a state lab fee sheet or sample drop-off PDF URL is missing or offline. No fee or deadline is invented.',
    limitations:
      'Call or visit the official district PHED/ULB laboratory or check JJM-WQMIS to confirm current charges and submission hours.',
  },
  {
    id: 'src-conflicting-is10500-amendment',
    title: 'Arsenic & Iron Limit Conflict — Original 2012 Copies vs Amendment No. 1 (2015)',
    authority: 'Bureau of Indian Standards (BIS) — Verification Required',
    jurisdiction: 'India (National — Conflict Transparency Note)',
    category: 'standard',
    url: 'https://standards.bis.gov.in/',
    publishedDate: '2015-06-01',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'conflicting',
    dataKind: 'illustrative_edge_case',
    summary:
      'Older summaries (including some third-party PDFs) cite Arsenic permissible limit 0.05 mg/L and Iron acceptable limit 0.3 mg/L, whereas BIS IS 10500:2012 Amendment No. 1 (June 2015) revised Arsenic to "No relaxation" (0.01 mg/L max) and Iron acceptable limit to 1.0 mg/L.',
    limitations:
      'Always verify the latest consolidated IS 10500:2012 text and subsequent amendments (2018–2021+) directly at standards.bis.gov.in before interpreting lab reports.',
  },
  {
    id: 'src-expired-seasonal-advisory',
    title: 'Prior-Year Monsoon Boil-Water Bulletin (Illustrative Expired Record)',
    authority: 'Local Municipal Water Office (Example)',
    jurisdiction: 'Illustrative Edge Case — Expired Notice',
    category: 'health',
    url: '',
    publishedDate: '2025-07-15',
    lastVerifiedDate: '2025-11-10',
    dataStatus: 'expired',
    dataKind: 'illustrative_edge_case',
    summary:
      'Demonstrates that an archived or expired boil-water notice cannot be treated as proof that current water is either unsafe or newly safe.',
    limitations:
      'Only an active notice from the current issuing authority covering your supply area establishes official advisory status.',
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    id: 'delhi',
    label: 'NCT of Delhi',
    urbanAuthority: 'Delhi Jal Board (DJB) — Quality Control Lab & Zone Office',
    urbanCaveat: 'NDMC and Delhi Cantonment Board operate separate local water supplies.',
    ruralAuthority: 'DJB Rural / Block Water Supply & JJM-WQMIS linked labs',
    helplineLabel: '1916 (verified for DJB Delhi water complaints)',
    feeStatus: 'Not verified here — confirm resident testing fees and turnaround directly with DJB.',
    turnaroundSla: 'Not verified here — request expected report date when dropping off sample.',
    sourceIds: ['src-djb-quality', 'src-djb-contact', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'maharashtra',
    label: 'Maharashtra',
    urbanAuthority: 'BMC Hydraulic Engineer Dept. (Mumbai) / Local Municipal Corporation (PMC, TMC, NMC, etc.)',
    urbanCaveat: 'BMC covers Mumbai only; other cities operate independent municipal water offices.',
    ruralAuthority: 'Zilla Parishad / MJP / Gram Panchayat & JJM-WQMIS District Lab',
    helplineLabel: '1916 (verified for BMC Mumbai only; verify local helpline outside Mumbai)',
    feeStatus: 'Not verified here — check municipal/MJP/JJM lab notice board for current tariff.',
    turnaroundSla: 'Not verified here — confirm written reporting timeline with the accepting lab.',
    sourceIds: ['src-bmc', 'src-mjp', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'karnataka',
    label: 'Karnataka',
    urbanAuthority: 'BWSSB (Bengaluru) / Local City Corporation or KUWSDB',
    urbanCaveat: 'BWSSB jurisdiction covers Bengaluru; other towns use local ULBs/KUWSDB.',
    ruralAuthority: 'RDPR / Gram Panchayat & JJM-WQMIS District Lab',
    helplineLabel: 'Not verified in this directory — confirm official helpline on utility portal.',
    feeStatus: 'Not verified here — confirm testing fee by parameter panel with BWSSB/ULB/lab.',
    turnaroundSla: 'Not verified here — request report delivery date on sample receipt.',
    sourceIds: ['src-bwssb', 'src-jjm-wqmis-reports', 'src-nabl-directory'],
  },
  {
    id: 'tamil_nadu',
    label: 'Tamil Nadu',
    urbanAuthority: 'CMWSSB (Chennai Metro) / Local Corporation & TWAD Board (other towns)',
    urbanCaveat: 'Outside Chennai metro limits, check whether your ULB or TWAD manages supply.',
    ruralAuthority: 'TWAD Board / Rural Development & JJM-WQMIS District/Block Lab',
    helplineLabel: 'Not verified in this directory — check CMWSSB/TWAD official portal.',
    feeStatus: 'Not verified here — verify current citizen testing tariff at the lab counter.',
    turnaroundSla: 'Not verified here — request written turnaround estimate at submission.',
    sourceIds: ['src-cmwssb', 'src-twad', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'telangana',
    label: 'Telangana',
    urbanAuthority: 'HMWSSB (Hyderabad) / Municipal Corporation Water Wing',
    urbanCaveat: 'HMWSSB covers Hyderabad metro area; other municipalities have local desks.',
    ruralAuthority: 'Rural Water Supply / Mission Bhagiratha & JJM-WQMIS linked labs',
    helplineLabel: 'Not verified in this directory — check official portal for active numbers.',
    feeStatus: 'Not verified here — confirm fee and sample volume directly with the lab.',
    turnaroundSla: 'Not verified here — request sample receipt with expected report date.',
    sourceIds: ['src-hmwssb', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'rajasthan',
    label: 'Rajasthan',
    urbanAuthority: 'PHED Rajasthan / Local Municipal Body Water Desk',
    urbanCaveat: 'Confirm whether fluoride/TDS/nitrate panels are run at the nearest PHED lab.',
    ruralAuthority: 'PHED Rajasthan District/Block Lab & Gram Panchayat (JJM-WQMIS)',
    helplineLabel: 'Not verified in this directory — check phedwater.rajasthan.gov.in.',
    feeStatus: 'Not verified here — confirm nominal/subsidized vs commercial charges locally.',
    turnaroundSla: 'Not verified here — verify reporting timeline at drop-off.',
    sourceIds: ['src-phed-rj', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'uttar_pradesh',
    label: 'Uttar Pradesh',
    urbanAuthority: 'Local Nagar Nigam / Jal Sansthan Water Works Dept.',
    urbanCaveat: 'UP Jal Nigam (Rural) reference is flagged stale (>180 days) — re-verify live portal URL.',
    ruralAuthority: 'UP Jal Nigam (Rural) / District Water Testing Lab & JJM-WQMIS',
    helplineLabel: 'Not verified in this directory — check local Nagar Nigam / Jal Sansthan notice.',
    feeStatus: 'Not verified here — confirm lab charges on-site before sample submission.',
    turnaroundSla: 'Not verified here — request expected completion date on receipt.',
    sourceIds: ['src-upjn', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'kerala',
    label: 'Kerala',
    urbanAuthority: 'Kerala Water Authority (KWA) Section Office / Municipal Water Wing',
    urbanCaveat: 'Private wells and community schemes may require accredited third-party lab tests.',
    ruralAuthority: 'KWA / Jalanidhi / Gram Panchayat & JJM-WQMIS Quality Lab',
    helplineLabel: 'Not verified in this directory — check kwa.kerala.gov.in.',
    feeStatus: 'Not verified here — confirm parameter-wise fee schedule directly with KWA.',
    turnaroundSla: 'Not verified here — verify expected report date on receipt.',
    sourceIds: ['src-kwa', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'gujarat',
    label: 'Gujarat',
    urbanAuthority: 'Municipal Corporation Water Dept. (AMC/SMC/VMC/etc.) / GWSSB',
    urbanCaveat: 'Major municipal corporations operate independently of GWSSB rural schemes.',
    ruralAuthority: 'GWSSB / WASMO / Gram Panchayat & JJM-WQMIS linked labs',
    helplineLabel: 'Not verified in this directory — verify on gwssb.gujarat.gov.in or city portal.',
    feeStatus: 'Not verified here — verify lab tariff before submitting.',
    turnaroundSla: 'Not verified here — ask for expected report date at intake.',
    sourceIds: ['src-gwssb', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'west_bengal',
    label: 'West Bengal',
    urbanAuthority: 'Local Municipality / Kolkata Municipal Corporation / WB PHED',
    urbanCaveat: 'In arsenic- or iron-affected districts, specifically request certified laboratory testing.',
    ruralAuthority: 'WB PHED District/Sub-Divisional Lab & Gram Panchayat (JJM-WQMIS)',
    helplineLabel: 'Not verified in this directory — check wbphed.gov.in or local ULB notice.',
    feeStatus: 'Not verified here — confirm govt lab charges vs NABL private lab quotes.',
    turnaroundSla: 'Not verified here — check lab turnaround schedule directly.',
    sourceIds: ['src-wbphe', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'odisha',
    label: 'Odisha',
    urbanAuthority: 'WATCO (covered cities) / Local Urban Body Water Wing',
    urbanCaveat: 'Check whether your municipality is served by WATCO or a separate ULB office.',
    ruralAuthority: 'RWSS / Gram Panchayat & JJM-WQMIS District/Block Lab',
    helplineLabel: 'Not verified in this directory — verify on watcoodisha.in.',
    feeStatus: 'Not verified here — verify current citizen fee with the testing lab.',
    turnaroundSla: 'Not verified here — confirm expected date on sample slip.',
    sourceIds: ['src-watco', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'madhya_pradesh',
    label: 'Madhya Pradesh',
    urbanAuthority: 'Local Municipal Corporation / Nagar Palika & MP PHED',
    urbanCaveat: 'Check which department manages your ward water tank or distribution line.',
    ruralAuthority: 'MP PHED District/Block Lab & Gram Panchayat (JJM-WQMIS)',
    helplineLabel: 'Not verified in this directory — verify on mpphed.nic.in.',
    feeStatus: 'Not verified here — confirm official fee chart at the district lab.',
    turnaroundSla: 'Not verified here — ask for written reporting date.',
    sourceIds: ['src-mpphed', 'src-jjm-wqmis-reports'],
  },
  {
    id: 'generic',
    label: 'Other State / Union Territory',
    urbanAuthority: 'Local Urban Local Body (ULB) / State Water Supply Board / PHED',
    urbanCaveat: 'State-specific authority details are not listed yet; locate your nearest lab via JJM-WQMIS or NABL.',
    ruralAuthority: 'State PHED / Rural Water Supply Dept. & Gram Panchayat (JJM-WQMIS)',
    helplineLabel: 'Not verified here — check your water bill or official state portal.',
    feeStatus: 'Not verified here — confirm fee directly with the official laboratory.',
    turnaroundSla: 'Not verified here — request written expected report date on receipt.',
    sourceIds: ['src-jjm-wqmis-reports', 'src-nabl-directory', 'src-cpgrams'],
  },
]);

export const SUPPLY_SETTING_META = Object.freeze({
  urban_piped: {
    label: 'Urban Municipal Piped Water',
    description: 'House tap or public standpost fed by a city water board or municipal pipeline.',
  },
  rural_jjm_handpump: {
    label: 'Rural Piped / JJM / Handpump',
    description: 'Gram Panchayat tap, community standpost, or public handpump.',
  },
  municipal_tanker: {
    label: 'Municipal or Relief Water Tanker',
    description: 'Temporary supply delivered by government or contracted tanker.',
  },
  borewell_open_well: {
    label: 'Public Borewell / Open Community Well',
    description: 'Shared groundwater extraction source or sanitary dug well.',
  },
  school_anganwadi: {
    label: 'Government School / Anganwadi Tap',
    description: 'Drinking-water point serving children at an educational or nutrition centre.',
  },
  private_society: {
    label: 'Private Housing Society / Vendor / Tank',
    description: 'Building overhead/underground tank, private borewell, or private tanker.',
  },
});

export const ISSUE_CATEGORY_META = Object.freeze({
  discoloured_turbid_water: {
    label: 'Discoloured, Muddy, or Cloudy Water',
    description: 'Brown, yellow, milky, or sediment-heavy water from the tap.',
    defaultTestPurpose: 'physicochemical',
    chemicalBoilingRisk: false,
    priority: 'elevated',
  },
  odour_taste_chemical: {
    label: 'Chemical, Metallic, Fuel, or Strong Unusual Odour/Taste',
    description: 'Smell of petrol, solvent, bleach spike, rotten eggs, or bitter metallic taste.',
    defaultTestPurpose: 'heavy_metals_toxics',
    chemicalBoilingRisk: true,
    priority: 'high',
  },
  sewage_cross_connection: {
    label: 'Sewage Smell / Suspected Drain Cross-Connection',
    description: 'Foul sewage odour, black particles, or visible leak near sewer/drain lines.',
    defaultTestPurpose: 'bacteriological',
    chemicalBoilingRisk: false,
    priority: 'urgent',
  },
  suspected_illness_outbreak: {
    label: 'Suspected Waterborne Illness / Multiple Sick People',
    description: 'Diarrhoea, vomiting, jaundice, or fever affecting multiple households sharing supply.',
    defaultTestPurpose: 'bacteriological',
    chemicalBoilingRisk: false,
    priority: 'emergency',
  },
  industrial_runoff_nearby: {
    label: 'Suspected Industrial Effluent or Chemical Runoff',
    description: 'Foam, oily sheen, factory discharge, or dumping near source/pipeline/well.',
    defaultTestPurpose: 'heavy_metals_toxics',
    chemicalBoilingRisk: true,
    priority: 'urgent',
  },
  conflicting_lab_reports: {
    label: 'Conflicting Test Reports or Disputed Advisory',
    description: 'Two labs or utility notices show different numbers, units, or safety claims.',
    defaultTestPurpose: 'comprehensive_is10500',
    chemicalBoilingRisk: true,
    priority: 'elevated',
  },
  routine_safety_check: {
    label: 'Routine / Post-Monsoon Safety Verification',
    description: 'Periodic check without active illness or visible contamination event.',
    defaultTestPurpose: 'comprehensive_is10500',
    chemicalBoilingRisk: false,
    priority: 'standard',
  },
});

export const LAB_TIERS = Object.freeze([
  {
    id: 'govt_phed_ulb_lab',
    name: 'Government District / Block PHED or ULB Water Testing Lab',
    badge: 'Recommended First Official Check',
    bestFor: 'Public piped supply, rural JJM/handpumps, school/anganwadi taps, and complaint follow-up.',
    feeGuidance:
      'Often nominal or subsidized for citizens in government labs, but exact charges vary by state and parameter panel. Fee is NOT verified here — confirm directly.',
    turnaroundGuidance:
      'Not verified here — ask for the written report date on the intake receipt.',
    credibilityNote:
      'Verify via JJM-WQMIS whether the lab holds active NABL accreditation or recognition (e.g., for testing scope covering IS 10500 parameters).',
    sourceIds: ['src-jjm-wqmis-reports', 'src-pib-nabl-labs', 'src-unavailable-legacy-lab'],
  },
  {
    id: 'nabl_accredited_lab',
    name: 'NABL-Accredited Private / Third-Party Testing Lab (ISO/IEC 17025)',
    badge: 'Independent Confirmation Option',
    bestFor:
      'Private societies/wells, disputed/conflicting utility results, heavy metals, pesticides, or independent documentation.',
    feeGuidance:
      'Commercial fees vary widely by parameter package (basic vs metals vs pesticides). Not verified here — request an itemized quote before submitting.',
    turnaroundGuidance:
      'Not verified here — confirm turnaround time and chain-of-custody receipt in writing.',
    credibilityNote:
      'Search nabl-india.org and verify TWO things: (1) active certificate validity date, and (2) that drinking water / your exact target parameter is inside the approved scope.',
    sourceIds: ['src-nabl-directory', 'src-bis-standards'],
  },
  {
    id: 'ftk_field_kit',
    name: 'Field Test Kit (FTK) / Community Surveillance Screening',
    badge: 'Preliminary Screening Only',
    bestFor: 'Quick rural awareness checks (e.g., pH, turbidity, residual chlorine, H2S vial screen).',
    feeGuidance:
      'Community programme kits are generally run by trained village/ward personnel; check local Gram Panchayat / JJM office.',
    turnaroundGuidance:
      'Rapid screening indicator only; H2S or colour-strip results are NOT a substitute for lab confirmation.',
    credibilityNote:
      'Never use an FTK "clear" reading alone to declare contaminated or chemical-affected water safe to drink. Follow up any abnormal or high-risk case at a certified lab.',
    sourceIds: ['src-jjm-wqms-framework', 'src-jjm-wqmis-manual'],
  },
  {
    id: 'spcb_cpcb_referral',
    name: 'SPCB / PCC or CPCB Environmental Lab Referral',
    badge: 'Industrial / Environmental Source Cases',
    bestFor:
      'Suspected industrial effluent, chemical spills, oily sheen, or river/groundwater dumping near the water source.',
    feeGuidance:
      'Complaint-driven regulatory inspections are initiated by SPCB/PCC; private sample tariffs are not verified here.',
    turnaroundGuidance:
      'Regulatory inspection timelines vary by state board; retain written complaint receipts.',
    credibilityNote:
      'CPCB/SPCB monitor ambient water and effluent compliance — still request municipal/NABL IS 10500 testing for household tap potability.',
    sourceIds: ['src-cpcb-water', 'src-ngt'],
  },
]);

export const SAMPLE_PROTOCOLS = Object.freeze({
  bacteriological: {
    id: 'bacteriological',
    label: 'Bacteriological Testing (Total Coliform / E. coli)',
    container:
      'Sterile, lab-issued glass or autoclavable plastic bottle (pre-treated with sodium thiosulfate if sampling chlorinated public supply).',
    volumeHint: 'Follow the accepting lab bottle size (commonly 250 mL–500 mL sterile bottle; verify with lab).',
    collectionSteps: [
      'Wash hands thoroughly and remove any tap aerator/strainer if safe to do so.',
      'Run the tap freely for 2–3 minutes to clear stagnant pipe water (skip flushing only if the lab specifically instructs a "first-draw" sample).',
      'Open the sterile bottle carefully; DO NOT rinse it with tap water and DO NOT touch the inner neck or inside of the cap.',
      'Fill smoothly leaving a small air gap (~2–3 cm) for lab mixing, then cap immediately.',
      'Label outside the bottle with date, exact time, sampling point label, and water source type (avoid personal IDs if sharing publicly).',
    ],
    transportAndHolding:
      'Keep dark and chilled in an insulated box with ice packs at about 4 °C (±2 °C). Standard guidance prefers analysis within 6 hours, with an upper ceiling of 24 hours ONLY if kept continuously chilled at 4 °C — verify your accepting lab exact cut-off.',
    commonRejectionReasons: [
      'Non-sterile household bottle used or bottle rinsed before collection.',
      'Sample transported warm without ice packs or delivered past holding-time cut-off.',
      'Chlorinated sample collected without sodium thiosulfate preservative (causes false negatives).',
    ],
    safetyNote:
      'Do not handle visibly sewage-soaked outlets barehanded; ask municipal/health staff to collect samples from hazardous manholes or sumps.',
    sourceIds: ['src-jjm-wqms-framework', 'src-jjm-wqmis-manual', 'src-bis-standards'],
  },
  physicochemical: {
    id: 'physicochemical',
    label: 'Physicochemical Panel (pH, Turbidity, TDS, Hardness, Chloride, Fluoride, Nitrate)',
    container: 'Clean, lab-supplied HDPE or neutral plastic/glass bottle (confirm bottle type with lab).',
    volumeHint: 'Confirm required volume with lab (typically 1 L–2 L depending on parameters requested).',
    collectionSteps: [
      'Flush the tap or pump for 2–3 minutes so the sample reflects active distribution/aquifer water.',
      'Unless instructed otherwise by the lab, rinse the clean non-sterile bottle 2–3 times with the sample water and discard.',
      'Fill to the top (minimizing trapped air for pH/volatile checks) and seal tightly.',
      'Record collection date, time, visible colour/odour notes, and whether water comes straight from supply or a storage tank.',
    ],
    transportAndHolding:
      'Protect from heat and direct sunlight; deliver as soon as possible. Some parameters (like pH, turbidity, residual chlorine, and nitrate) shift quickly during storage — confirm holding times with your lab.',
    commonRejectionReasons: [
      'Insufficient sample volume for requested panel.',
      'Confusion between direct tap sample vs stored overhead-tank water.',
      'Delayed delivery causing pH/turbidity drift.',
    ],
    safetyNote:
      'Never open acid-preserved bottles carelessly; follow the accepting lab printed handling sheet.',
    sourceIds: ['src-jjm-wqms-framework', 'src-bis-standards'],
  },
  residual_chlorine: {
    id: 'residual_chlorine',
    label: 'Free Residual Chlorine (On-Site / Rapid Check)',
    container: 'On-site DPD colorimetric kit / meter used immediately at the tap by trained staff or utility.',
    volumeHint: 'Measured immediately at point of collection — chlorine dissipates rapidly in transit.',
    collectionSteps: [
      'Flush tap briefly to draw flowing supply water.',
      'Measure immediately at the tap rather than waiting to transport a bottle across town.',
      'Record the exact reading, time, date, and whether water had a strong bleach smell or none at all.',
    ],
    transportAndHolding:
      'Immediate on-site test required. Delayed lab bottle readings often under-report true tap residual chlorine.',
    commonRejectionReasons: [
      'Delayed bottle delivery instead of immediate on-site DPD measurement.',
      'Expired reagent tablets or uncalibrated pocket meter.',
    ],
    safetyNote:
      'If free chlorine smells overpoweringly chemical or stings eyes/skin, stop drinking and contact the utility immediately.',
    sourceIds: ['src-jjm-wqms-framework', 'src-bis-standards'],
  },
  heavy_metals_toxics: {
    id: 'heavy_metals_toxics',
    label: 'Heavy Metals / Arsenic / Lead / Chemical Toxics',
    container:
      'Lab-issued acid-cleaned HDPE/glass container with parameter-specific preservative (DO NOT improvise home preservatives).',
    volumeHint: 'Request dedicated bottles from an NABL-accredited or state reference lab before sampling.',
    collectionSteps: [
      'Ask the lab in advance whether they need a "first-draw" stagnant sample (e.g., for plumbing lead) OR a flushed sample (e.g., for groundwater arsenic/supply metals).',
      'Collect directly into the lab-issued bottle without touching the rim or cap; note preservative label.',
      'Avoid adding household acids or chemicals; only use preservatives supplied by the lab with written safety instructions.',
      'Keep upright, sealed, labelled, and separated from food items during transport.',
    ],
    transportAndHolding:
      'Confirm holding time and refrigeration instructions directly with the NABL/state lab; organic solvents and pesticides often require dark glass, zero headspace, and strict cooling.',
    commonRejectionReasons: [
      'Using metal-contaminated containers or ordinary recycled water bottles.',
      'Mixing up flushed vs first-draw protocol.',
      'Sending to a lab whose accreditation scope excludes the target metal/toxic compound.',
    ],
    safetyNote:
      'WARNING: Do NOT boil water suspected of heavy metals, arsenic, lead, nitrate, fluoride, or chemical solvents — boiling evaporates water and can CONCENTRATE those contaminants.',
    sourceIds: ['src-bis-standards', 'src-nabl-directory', 'src-conflicting-is10500-amendment'],
  },
  comprehensive_is10500: {
    id: 'comprehensive_is10500',
    label: 'Comprehensive IS 10500 Verification (Separate Bottles Needed)',
    container:
      'Multiple lab-supplied containers — typically one sterile bottle (microbial) + one or more clean/preserved bottles (chemical & metals).',
    volumeHint: 'Request the full sampling kit from the chosen lab; one single bottle cannot validly run every IS 10500 test.',
    collectionSteps: [
      'Confirm the exact parameter list (general, toxic, bacteriological) and quote before collection.',
      'Collect the sterile bacteriological bottle first using aseptic technique without rinsing.',
      'Collect physicochemical and heavy-metal bottles separately according to the lab sheet.',
      'Request a signed Chain-of-Custody / sample intake slip showing bottle IDs, date, time, and lab scope.',
    ],
    transportAndHolding:
      'Transport bacteriological bottle chilled (~4 °C) within 6 h ideal / 24 h max; follow the lab sheet for chemical/toxic bottles.',
    commonRejectionReasons: [
      'Expecting one unsterilized plastic bottle to cover both coliforms and metals.',
      'Missing sample metadata (source, date, time, preserved/unpreserved flag).',
    ],
    safetyNote:
      'Always keep separate notes if comparing direct municipal line water against building storage-tank water.',
    sourceIds: ['src-bis-standards', 'src-nabl-directory', 'src-jjm-wqms-framework'],
  },
});

/**
 * IS 10500:2012 reference parameters aligned with src/data/waterQualityContract.js,
 * WITH transparent amendment conflict flags for Arsenic & Iron.
 */
export const IS_10500_REFERENCE_ROWS = Object.freeze([
  {
    code: 'ph',
    name: 'pH Value',
    unit: 'pH units',
    acceptable: '6.5 – 8.5',
    permissible: 'No relaxation',
    testMethod: 'IS 3025 (Part 11): 1983',
    meaning: 'Measures acidity or alkalinity — not a single contaminant concentration.',
    conflictNote: '',
  },
  {
    code: 'turbidity',
    name: 'Turbidity',
    unit: 'NTU',
    acceptable: '1.0',
    permissible: '5.0',
    testMethod: 'IS 3025 (Part 10): 1984',
    meaning: 'Measures cloudiness. Clear water can still contain invisible microbes or chemicals.',
    conflictNote: '',
  },
  {
    code: 'tds',
    name: 'Total Dissolved Solids (TDS)',
    unit: 'mg/L',
    acceptable: '500',
    permissible: '2,000',
    testMethod: 'IS 3025 (Part 16): 1984',
    meaning: 'Total dissolved minerals/salts combined; cannot tell which specific substance is present.',
    conflictNote: '',
  },
  {
    code: 'total_hardness',
    name: 'Total Hardness (as CaCO3)',
    unit: 'mg/L',
    acceptable: '200',
    permissible: '600',
    testMethod: 'IS 3025 (Part 21): 2009',
    meaning: 'Calcium/magnesium minerals affecting scaling and taste.',
    conflictNote: '',
  },
  {
    code: 'chloride',
    name: 'Chloride (as Cl)',
    unit: 'mg/L',
    acceptable: '250',
    permissible: '1,000',
    testMethod: 'IS 3025 (Part 32): 1988',
    meaning: 'Salinity/mineral parameter; sudden spikes can hint at sewage or brackish ingress.',
    conflictNote: '',
  },
  {
    code: 'fluoride',
    name: 'Fluoride (as F)',
    unit: 'mg/L',
    acceptable: '1.0',
    permissible: '1.5',
    testMethod: 'IS 3025 (Part 60): 2008',
    meaning: 'Dissolved mineral; long-term excess causes dental/skeletal fluorosis. Boiling does NOT remove it.',
    conflictNote: '',
  },
  {
    code: 'nitrate',
    name: 'Nitrate (as NO3)',
    unit: 'mg/L',
    acceptable: '45',
    permissible: 'No relaxation',
    testMethod: 'IS 3025 (Part 34): 1988',
    meaning: 'Check whether the lab reports Nitrate (NO3) vs Nitrate-Nitrogen (NO3-N). Boiling concentrates nitrate.',
    conflictNote: '',
  },
  {
    code: 'free_residual_chlorine',
    name: 'Free Residual Chlorine',
    unit: 'mg/L',
    acceptable: '0.2 (min) – 1.0',
    permissible: 'No relaxation',
    testMethod: 'IS 3025 (Part 26): 1986',
    meaning: 'Disinfectant residual expected in chlorinated piped water. Verify exact context with utility.',
    conflictNote: '',
  },
  {
    code: 'iron',
    name: 'Iron (as Fe)',
    unit: 'mg/L',
    acceptable: '1.0 (see conflict note)',
    permissible: 'No relaxation',
    testMethod: 'IS 3025 (Part 53): 2003',
    meaning: 'Causes metallic taste and reddish staining.',
    conflictNote:
      'Conflict/amendment check: Older copies list 0.3 mg/L acceptable limit; Amendment No. 1 (June 2015) revised Iron acceptable limit to 1.0 mg/L. Verify latest BIS text on standards.bis.gov.in.',
  },
  {
    code: 'arsenic',
    name: 'Arsenic (as As)',
    unit: 'mg/L',
    acceptable: '0.01',
    permissible: 'Amendment conflict — verify BIS',
    testMethod: 'IS 3025 (Part 37): 1988',
    meaning: 'Toxic heavy metal; boiling concentrates it. Requires accredited lab testing.',
    conflictNote:
      'Conflict/amendment check: Some unamended copies (and legacy code tables) cite 0.05 mg/L permissible limit, whereas BIS Amendment No. 1 (June 2015) removed relaxation ("No relaxation" above 0.01 mg/L). Confirm directly on standards.bis.gov.in.',
  },
  {
    code: 'lead',
    name: 'Lead (as Pb)',
    unit: 'mg/L',
    acceptable: '0.01',
    permissible: 'No relaxation',
    testMethod: 'IS 3025 (Part 47): 1994',
    meaning: 'Toxic heavy metal; boiling does NOT remove lead.',
    conflictNote: '',
  },
  {
    code: 'total_coliform',
    name: 'Total Coliform / E. coli',
    unit: 'per 100 mL sample',
    acceptable: 'Not detectable',
    permissible: 'No relaxation',
    testMethod: 'IS 1622: 1981',
    meaning: 'Microbial contamination indicators; a water test cannot diagnose illness in a person.',
    conflictNote: '',
  },
]);

export const REPORT_STAGE_META = Object.freeze({
  draft_prepared: { label: 'Draft Prepared (Not Sent)', order: 1 },
  reported_to_authority: { label: 'Reported to Utility / Ward', order: 2 },
  sample_collected: { label: 'Sample Collected', order: 3 },
  lab_test_pending: { label: 'Lab Test Pending', order: 4 },
  results_received: { label: 'Results Received', order: 5 },
  remediation_ordered: { label: 'Remediation Ordered / In Progress', order: 6 },
  retest_pending: { label: 'Post-Remediation Retest Pending', order: 7 },
  verified_closed: { label: 'Verified & Closed (Retest Reviewed)', order: 8 },
  escalated: { label: 'Escalated to Higher Authority', order: 9 },
});

export const EVIDENCE_CHECKLIST = Object.freeze([
  { id: 'ev-date-time', label: 'Observation date, time, and whether water was direct-tap vs storage-tank.' },
  { id: 'ev-photo', label: 'Clear daylight photo of discolouration/deposit (no faces, IDs, or door numbers).' },
  { id: 'ev-location-general', label: 'General ward/street/standpost landmark (omit flat/door number when sharing publicly).' },
  { id: 'ev-notice-check', label: 'Screenshot/copy of any current municipal notice or advisory (date & issuing body visible).' },
  { id: 'ev-lab-scope', label: 'Lab intake slip & NABL/JJM-WQMIS verification showing parameter scope and test method.' },
  { id: 'ev-receipt-private', label: 'Keep official complaint ticket/SMS receipt privately (do NOT paste public IDs here).' },
  { id: 'ev-retest-plan', label: 'Ask utility for a post-repair follow-up test confirming safe remediation.' },
]);

export const ESCALATION_LADDER = Object.freeze([
  {
    step: 1,
    level: 'Utility / Ward Water Engineer or Gram Panchayat',
    when: 'Initial report of dirty water, odour, suspected leak, or request for testing.',
    action:
      'Submit via the verified state/municipal portal or helpline (e.g., 1916 only where verified such as DJB Delhi / BMC Mumbai). Request a complaint reference privately and ask for an on-site sample check.',
    slaNote: 'Response timeline varies by city/state — NOT verified here.',
  },
  {
    step: 2,
    level: 'District Health Office / CMO / IDSP Surveillance Unit',
    when: 'Multiple households have diarrhoea, vomiting, jaundice, fever, or suspected sewage contamination.',
    action:
      'Alert local PHC/CMO/District Surveillance Unit immediately (and call 112/108 for emergencies or 104 health helpline where operational) so public-health investigation and precautionary advisories can begin.',
    slaNote: 'Public health emergency triage — do not wait for routine lab turnaround.',
  },
  {
    step: 3,
    level: 'State Water Board / District Collector / SPCB / CPGRAMS',
    when: 'No utility response, unresolved repeat contamination, or suspected industrial effluent.',
    action:
      'Escalate in writing with dates, redacted observation summary, and any independent lab findings. Use SPCB/PCC for industrial discharges and CPGRAMS (pgportal.gov.in) for routed public-service grievances.',
    slaNote: 'No guaranteed deadline — confirm acknowledgement status on the official portal.',
  },
  {
    step: 4,
    level: 'Statutory / Legal Remedies (RTI, Consumer Commission, DLSA, NGT)',
    when: 'Systemic failure, withheld public water test records, or serious environmental pollution.',
    action:
      'Request official sampling records under applicable transparency rules, seek free legal aid via DLSA/NALSA where eligible, or consult official guidance on NGT (greentribunal.gov.in) for major pollution disputes.',
    slaNote: 'Filing fees, eligibility rules, and limitation deadlines are NOT verified here.',
  },
]);

export const RELATED_INTERNAL_TOOLS = Object.freeze([
  {
    path: '/learn/drinking-water-quality-navigator',
    label: 'Drinking Water Quality & Contamination Response (Reading Checklist)',
    note: 'Companion tool focused on transcribing one lab parameter/advisory reading at a time.',
  },
  {
    path: '/learn/drinking-water-lab-report-provenance',
    label: 'Drinking-Water Lab Report Provenance & Ward Coverage Explorer',
    note: 'Companion tool focused on checking ward-coverage gaps in published water-report sources.',
  },
]);

export const CORRECTION_REASONS = Object.freeze([
  'Broken or moved official URL',
  'Outdated authority / jurisdiction mapping',
  'Conflicting standard limit or amendment update',
  'Missing state/UT water board entry',
  'Error in sample-handling guidance',
  'Other data gap or inaccuracy',
]);

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function getStateProfile(stateId) {
  return STATE_PROFILES.find((s) => s.id === stateId) || STATE_PROFILES.find((s) => s.id === 'generic');
}

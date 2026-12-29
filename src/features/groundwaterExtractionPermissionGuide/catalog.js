/**
 * @file catalog.js
 * @description Source-linked groundwater authority profiles, statutory rules,
 * fee/deadline matrix, cautious exemption caveats, compliance obligations,
 * complaint taxonomies, escalation ladder, and transparent edge-case records
 * for Issue #7282.
 *
 * Integrity policy:
 * - No State-specific fee, SLA, or portal URL is invented. Unverified values
 *   are marked `missing` / `unavailable` with plain-language guidance.
 * - Base CGWA Guidelines S.O. 3289(E) and Amendment S.O. 1509(E) are scoped
 *   strictly to CGWA-regulated jurisdictions and never silently generalized
 *   to independent State Ground Water Authorities.
 */

import { DEFAULT_REFERENCE_DATE, GUIDE_VERSION } from './schema.js';

export const GUIDE_META = Object.freeze({
  issueNumber: 7282,
  routePath: '/learn/groundwater-extraction-permission-guide',
  ruleVersion: GUIDE_VERSION,
  defaultReferenceDate: DEFAULT_REFERENCE_DATE,
  lastCatalogReviewDate: '2026-12-29',
  reviewCadenceDays: 90,
  disclaimer:
    'Informational civic guidance only. Not affiliated with CGWA, CGWB, or any State Ground Water Authority. Verify live rules, block stress categories, fees, and deadlines directly on the official linked portal before taking legal or financial action.',
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-cgwa-bhuneer',
    title: 'CGWA Bhu-Neer NOC Portal',
    authority: 'Central Ground Water Authority (Ministry of Jal Shakti)',
    jurisdiction: 'Central (CGWA-regulated States & UTs)',
    stateId: 'CENTRAL',
    url: 'https://cgwa-bhuneer.mowr.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Single-window online portal for groundwater NOC applications, eligibility and charge calculators, query responses, and QR-enabled digital NOCs in CGWA-regulated jurisdictions.',
    caveats:
      'Does not process primary NOC applications for States that operate their own independent State Ground Water Authority portal.',
  },
  {
    id: 'src-cgwa-2020-guidelines',
    title: 'CGWA Groundwater Extraction Guidelines — S.O. 3289(E)',
    authority: 'Ministry of Jal Shakti (DoWR, RD & GR)',
    jurisdiction: 'Central (CGWA-regulated States & UTs)',
    stateId: 'CENTRAL',
    url: 'https://jalshakti-dowr.gov.in/',
    publishedDate: '2020-09-24',
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Core national notification regulating groundwater abstraction for industry, infrastructure, and mining, including Clause 11.0(i) renewal window (>=90 days prior to expiry), flow meters, RWH, and environmental compensation.',
    caveats:
      'Must be read together with Amendment S.O. 1509(E) (2023-03-29) and any subsequent circulars. Stricter State rules prevail where applicable.',
  },
  {
    id: 'src-cgwa-2023-amendment',
    title: 'CGWA Amendment Notification — S.O. 1509(E)',
    authority: 'Central Ground Water Authority (CGWB / MoJS)',
    jurisdiction: 'Central (CGWA-regulated States & UTs)',
    stateId: 'CENTRAL',
    url: 'https://cgwb.gov.in/cgwbpnm/public/uploads/documents/168682522245941330file.pdf',
    publishedDate: '2023-03-29',
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'conflicting',
    dataKind: 'official_reference',
    conflictNote:
      'Amends S.O. 3289(E) exemptions (including drinking/domestic drawal up to 5 Cum/day for industry/mining/infrastructure), residential society rules, online water audits, and bulk tanker/saline provisions. Read alongside base 2020 notification and verify the active consolidated text before relying on any exemption.',
    summary:
      '2023 amendment updating specific NOC exemptions, commercial water audit mandates, and bulk water tanker / saline groundwater compliance rules.',
    caveats:
      'Do not rely solely on 2020 base summaries without checking the 2023 amendment and newer Gazette notifications.',
  },
  {
    id: 'src-cgwb-home',
    title: 'Central Ground Water Board (CGWB) & IN-GRES Reference',
    authority: 'Central Ground Water Board (MoJS)',
    jurisdiction: 'All India (scientific assessment)',
    stateId: 'CENTRAL',
    url: 'https://cgwb.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Publishes national Dynamic Ground Water Resources Assessments (with State agencies via IN-GRES) categorizing blocks/taluks/mandals as Safe, Semi-Critical, Critical, Over-Exploited, or Saline.',
    caveats:
      'Assessment categories update periodically. Verify the latest notified assessment year for your exact unit before applying.',
  },
  {
    id: 'src-india-wris',
    title: 'India-WRIS (Water Resources Information System)',
    authority: 'CWC & NRSC/ISRO (Ministry of Jal Shakti)',
    jurisdiction: 'All India (GIS reference)',
    stateId: 'CENTRAL',
    url: 'https://indiawris.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Single-window GIS platform hosting surface water, rainfall, groundwater level, and water quality reference datasets.',
    caveats:
      'Map layers are indicative reference datasets and do not establish legal plot boundaries, borewell legality, or aquifer yield guarantees.',
  },
  {
    id: 'src-bharatkosh',
    title: 'BharatKosh (Non-Tax Receipt Portal)',
    authority: 'Controller General of Accounts, Ministry of Finance',
    jurisdiction: 'Central (CGWA fee payments)',
    stateId: 'CENTRAL',
    url: 'https://bharatkosh.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official online payment gateway used for central CGWA NOC processing fees and groundwater abstraction/restoration charges.',
    caveats:
      'Used only for Central CGWA charges. State authorities use their own state treasuries, e-challans, or integrated portals.',
  },
  {
    id: 'src-epa-1986',
    title: 'Environment (Protection) Act, 1986 (India Code)',
    authority: 'Legislative Department, Ministry of Law and Justice',
    jurisdiction: 'All India (enabling statute)',
    stateId: 'CENTRAL',
    url: 'https://indiacode.nic.in/',
    publishedDate: '1986-05-23',
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Statutory basis under which CGWA was constituted and central groundwater extraction directions/guidelines are notified.',
    caveats:
      'Water is a State subject (Constitution Seventh Schedule, List II, Entry 17); State Groundwater Acts apply alongside or instead of CGWA NOC processes.',
  },
  {
    id: 'src-cpgrams',
    title: 'CPGRAMS (Centralized Public Grievance Redress & Monitoring System)',
    authority: 'DARPG, Government of India',
    jurisdiction: 'All India (grievance escalation)',
    stateId: 'CENTRAL',
    url: 'https://pgportal.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official public grievance portal for submitting complaints to Central/State departments when local authority redressal stalls.',
    caveats:
      'Civic Help Setu does not submit complaints to CPGRAMS or track live grievance status.',
  },
  {
    id: 'src-rti-online',
    title: 'RTI Online Portal (Central Public Authorities)',
    authority: 'DoPT, Government of India',
    jurisdiction: 'Central public authorities',
    stateId: 'CENTRAL',
    url: 'https://rtionline.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'File Right to Information requests for central public records (e.g., CGWA NOC status, inspection reports, or compliance directives).',
    caveats:
      'State groundwater departments use separate State RTI portals or offline applications; verify before filing.',
  },
  {
    id: 'src-ngt',
    title: 'National Green Tribunal (NGT)',
    authority: 'National Green Tribunal, Government of India',
    jurisdiction: 'All India (environmental judicial forum)',
    stateId: 'CENTRAL',
    url: 'https://greentribunal.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Specialized environmental tribunal handling substantial questions regarding illegal groundwater extraction, depletion, and regulatory non-enforcement.',
    caveats:
      'Filing fees, limitation periods, and procedural requirements depend on the NGT Rules; verify current tribunal rules or consult legal aid.',
  },
  {
    id: 'src-kgwa-ka',
    title: 'Karnataka Ground Water Authority — Antharjala Portal',
    authority: 'Karnataka Ground Water Authority (KGWA)',
    jurisdiction: 'Karnataka',
    stateId: 'KA',
    url: 'https://antharjala.karnataka.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official portal under the Karnataka Ground Water (Regulation and Control of Development and Management) Act, 2011 for borewell permissions, existing-well registration, and drilling-rig registration.',
    caveats:
      'Multiple urban assessment units can share a district name (e.g., Bengaluru Urban); confirm exact taluk/unit on Antharjala before relying on any notice.',
  },
  {
    id: 'src-upgwd-up',
    title: 'UP Ground Water Department (UPGWD)',
    authority: 'Ground Water Department, Uttar Pradesh',
    jurisdiction: 'Uttar Pradesh',
    stateId: 'UP',
    url: 'https://upgwd.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State department administering Uttar Pradesh groundwater conservation, block categorization, and registration/NOC notices.',
    caveats: 'Verify state online filing rules on `upgwdonline.in` before relying on central CGWA templates.',
  },
  {
    id: 'src-upgwd-online',
    title: 'UPGWD Online NOC & Registration Portal',
    authority: 'Ground Water Department, Uttar Pradesh',
    jurisdiction: 'Uttar Pradesh',
    stateId: 'UP',
    url: 'https://upgwdonline.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Dedicated UP online portal for groundwater NOC, well registration, and drilling rig compliance.',
    caveats: 'Fee schedules and block-level restrictions are not reproduced here; confirm live values on the portal.',
  },
  {
    id: 'src-gsda-mh',
    title: 'Maharashtra GSDA (Groundwater Surveys & Development Agency)',
    authority: 'GSDA, Government of Maharashtra',
    jurisdiction: 'Maharashtra',
    stateId: 'MH',
    url: 'https://gsda.maharashtra.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-04-12',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State technical agency for Maharashtra groundwater assessment, watershed programs, and notified-area inputs under state groundwater legislation.',
    caveats:
      'Verify whether your exact use case requires CGWA Bhu-Neer NOC, GSDA/district-level permissions, or both. Last checked >180 days ago relative to 2026-12-29 — flagged stale automatically until re-verified.',
  },
  {
    id: 'src-djb-dl',
    title: 'Delhi Jal Board (DJB)',
    authority: 'Delhi Jal Board, GNCTD',
    jurisdiction: 'NCT of Delhi',
    stateId: 'DL',
    url: 'https://delhijalboard.delhi.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Public water utility and local nodal body referenced in NCT of Delhi for borewell compliance, rainwater harvesting rules, and illegal extraction complaints alongside district authorities/CGWA.',
    caveats:
      'NCT of Delhi involves overlapping roles (DJB, District Magistrate/SDM, DPCC, CGWA); confirm current jurisdiction notice before applying or complaining.',
  },
  {
    id: 'src-hwra-hr',
    title: 'Haryana Water Resources Authority (HWRA)',
    authority: 'HWRA, Government of Haryana',
    jurisdiction: 'Haryana',
    stateId: 'HR',
    url: 'https://hwra.org.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Statutory authority under the Haryana Water Resources (Conservation, Regulation and Management) Authority Act, 2020 overseeing groundwater NOCs and tube-well regulation.',
    caveats: 'State fee slabs and renewal timelines are not hardcoded here — verify directly on HWRA portal.',
  },
  {
    id: 'src-pwrda-pb',
    title: 'Punjab Water Resources Dept / PWRDA Reference',
    authority: 'Punjab Water Regulation & Development Authority / WRD',
    jurisdiction: 'Punjab',
    stateId: 'PB',
    url: 'https://wrd.punjab.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'aging',
    dataKind: 'official_reference',
    summary:
      'State water resources department entry point associated with the Punjab Water Resources (Management and Regulation) Act, 2020 and PWRDA directions.',
    caveats:
      'PWRDA periodically revises groundwater extraction charges and online portal links; confirm active tariff notification before paying fees.',
  },
  {
    id: 'src-tn-wrd',
    title: 'Tamil Nadu WRD / Groundwater Data Centre',
    authority: 'Water Resources Department, Government of Tamil Nadu',
    jurisdiction: 'Tamil Nadu',
    stateId: 'TN',
    url: 'https://wrd.tn.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Primary state department overseeing Tamil Nadu groundwater NOCs, firka/block classifications, and hydrogeological clearance.',
    caveats: 'Do not substitute CGWA Bhu-Neer forms for Tamil Nadu state groundwater clearances without confirming applicability.',
  },
  {
    id: 'src-tn-sgswrdc',
    title: 'Tamil Nadu SGSWRDC Groundwater Portal',
    authority: 'State Ground & Surface Water Resources Data Centre (PWD/WRD)',
    jurisdiction: 'Tamil Nadu',
    stateId: 'TN',
    url: 'https://groundwatertnpwd.org.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-08-15',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'State data centre publishing block categorizations and clearance information for groundwater extraction in Tamil Nadu.',
    caveats: 'Aging verification window relative to 2026-12-29 — confirm current certificate/fee rules directly.',
  },
  {
    id: 'src-kl-sgwa',
    title: 'Kerala Ground Water Department / SGWA',
    authority: 'Ground Water Department, Government of Kerala',
    jurisdiction: 'Kerala',
    stateId: 'KL',
    url: 'https://groundwater.kerala.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official Kerala department portal supporting State Ground Water Authority notified-area permits, well registration, and hydrogeological services.',
    caveats: 'Verify notified-area status at panchayat/municipality level directly on the state portal.',
  },
  {
    id: 'src-wb-swid',
    title: 'West Bengal WRI&DD / SWID',
    authority: 'Water Resources Investigation & Development Dept, West Bengal',
    jurisdiction: 'West Bengal',
    stateId: 'WB',
    url: 'https://wbwridd.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Parent department of the State Water Investigation Directorate (SWID) governing groundwater permits and well registration in West Bengal.',
    caveats: 'Industrial single-window filings may route through state portals; confirm active procedure with SWID.',
  },
  {
    id: 'src-ga-wrd',
    title: 'Goa Water Resources Department',
    authority: 'Water Resources Department, Government of Goa',
    jurisdiction: 'Goa',
    stateId: 'GA',
    url: 'https://goawrd.gov.in/',
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official Goa portal providing well registration, applications to sink new wells, groundwater transport permits, and Goa Ground Water Regulation Act services.',
    caveats: 'Confirm current transport and renewal fees directly inside Goa WRD portal.',
  },
  {
    id: 'src-tg-missing-portal',
    title: 'Telangana Ground Water Dept / WALTA (Direct Portal Unverified)',
    authority: 'Telangana Ground Water Department / WALTA Authorities',
    jurisdiction: 'Telangana',
    stateId: 'TG',
    url: null,
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: null,
    catalogStatus: 'missing',
    dataKind: 'missing_reference_example',
    summary:
      'Telangana regulates groundwater and borewells under the Telangana Water, Land and Trees Act (WALTA). A single verified HTTPS citizen filing URL is intentionally omitted until confirmed from an official Gazette/portal notice.',
    caveats:
      'Do not trust third-party lookalike domains. Contact your District Ground Water Officer / Mandal Revenue Officer / official state portal directly.',
  },
  {
    id: 'src-legacy-window-expired',
    title: 'Legacy Pre-2020 CGWA Guidelines Notice (Superseded)',
    authority: 'Central Ground Water Authority',
    jurisdiction: 'Central (historical reference)',
    stateId: 'CENTRAL',
    url: 'https://environmentclearance.nic.in/',
    publishedDate: '2015-11-16',
    validTo: '2020-09-23',
    lastVerifiedDate: '2026-12-23',
    catalogStatus: 'expired',
    dataKind: 'illustrative_edge_case',
    summary:
      'Historical reference illustrating how pre-2020 guideline validity periods are flagged expired once superseded by S.O. 3289(E) (2020-09-24).',
    caveats: 'Do NOT use pre-2020 checklists or exemption claims for current applications.',
  },
  {
    id: 'src-live-api-unavailable',
    title: 'Live Bhu-Neer / IN-GRES / State NOC Status Feeds',
    authority: 'CGWA & State Ground Water Authorities',
    jurisdiction: 'All India (integration boundary)',
    stateId: 'CENTRAL',
    url: null,
    publishedDate: null,
    validTo: null,
    lastVerifiedDate: '2026-12-29',
    catalogStatus: 'unavailable',
    dataKind: 'illustrative_edge_case',
    summary:
      'This browser-only civic guide has no live API connection to Bhu-Neer, IN-GRES, Antharjala, UPGWD, HWRA, or district complaint dockets.',
    caveats:
      'Never rely on this guide to check whether a specific borewell holds an active NOC or whether a complaint has been resolved.',
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    id: 'CENTRAL_CGWA',
    label: 'CGWA-Regulated State / UT (General Central Path)',
    frameworkType: 'central_cgwa',
    primaryAuthority: 'Central Ground Water Authority (CGWA)',
    secondaryAuthority: 'District Collector / Magistrate & Municipal/ULB Body',
    governingLaw: 'Environment (Protection) Act, 1986 — S.O. 3289(E) read with S.O. 1509(E)',
    portalSourceIds: ['src-cgwa-bhuneer', 'src-cgwa-2020-guidelines', 'src-cgwa-2023-amendment'],
    complaintAuthorities: [
      'District Collector / District Magistrate (enforcement under EPA directions)',
      'CGWA Regional Office / CGWB Regional Director',
      'Local Municipal Corporation / Gram Panchayat & State Pollution Control Board',
    ],
    jurisdictionAssumptions:
      'Assumes your State/UT has not notified an overriding independent State Ground Water Authority. Confirm on Bhu-Neer and CGWB before filing.',
    conflictWarning:
      'CGWA 2020 base notification S.O. 3289(E) and 2023 Amendment S.O. 1509(E) interact on exemptions, water audits, and tanker supply. Verify the consolidated text.',
    verifiedFeesNote:
      'Standard CGWA renewal processing fee is ₹5,000 via BharatKosh (`bharatkosh.gov.in`); abstraction/restoration charges vary by category, volume, and block stress zone.',
    feesStatus: 'verified_partial',
    stateFeeSourceId: 'src-bharatkosh',
  },
  {
    id: 'KA',
    label: 'Karnataka (KGWA — Antharjala)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Karnataka Ground Water Authority (KGWA)',
    secondaryAuthority: 'District Ground Water Committee / BBMP or ULB / Drilling Rig Registrar',
    governingLaw: 'Karnataka Ground Water (Regulation and Control of Development and Management) Act, 2011',
    portalSourceIds: ['src-kgwa-ka', 'src-cgwb-home'],
    complaintAuthorities: [
      'District Ground Water Officer / KGWA District Committee',
      'ULB / BBMP / Gram Panchayat (local water & safety hazards)',
      'District Collector / Police (for unregistered rig drilling or open-borewell hazards)',
    ],
    jurisdictionAssumptions:
      'Uses Karnataka’s own statutory authority (KGWA), not central CGWA Bhu-Neer forms. Districts like Bengaluru Urban contain multiple distinct assessment units — verify your exact taluk/unit.',
    conflictWarning:
      'Do not apply central CGWA exemptions blindly; Karnataka notified areas and local urban orders impose separate prior-permission and rig-registration duties.',
    verifiedFeesNote:
      'Current KGWA fee slabs and SLA timelines are not hardcoded in this guide — verify directly on Antharjala.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-kgwa-ka',
  },
  {
    id: 'UP',
    label: 'Uttar Pradesh (UPGWD)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Ground Water Department, Uttar Pradesh (UPGWD)',
    secondaryAuthority: 'District Ground Water Management Council (DGWMC)',
    governingLaw: 'Uttar Pradesh Ground Water (Management and Regulation) Act, 2019 & Rules',
    portalSourceIds: ['src-upgwd-online', 'src-upgwd-up', 'src-cgwb-home'],
    complaintAuthorities: [
      'District Ground Water Management Council (DGWMC) / District Magistrate',
      'UPGWD Regional / Nodal Office',
      'Local Municipal Authority / UPPCB (if industrial contamination is suspected)',
    ],
    jurisdictionAssumptions:
      'Uttar Pradesh operates an independent online portal (`upgwdonline.in`). Central CGWA Bhu-Neer filings do not replace UPGWD NOC/registration.',
    conflictWarning: null,
    verifiedFeesNote:
      'UPGWD registration/NOC fees and renewal windows are not hardcoded here — verify directly on `upgwdonline.in`.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-upgwd-online',
  },
  {
    id: 'MH',
    label: 'Maharashtra (CGWA / GSDA Overlap)',
    frameworkType: 'dual_overlap',
    primaryAuthority: 'CGWA (Bhu-Neer) and/or Maharashtra GSDA / District Authority (verify scope)',
    secondaryAuthority: 'Local Municipal Corporation / Gram Panchayat & MPCB',
    governingLaw: 'Maharashtra Groundwater Act + Central CGWA S.O. 3289(E) / S.O. 1509(E)',
    portalSourceIds: ['src-cgwa-bhuneer', 'src-gsda-mh', 'src-cgwa-2023-amendment'],
    complaintAuthorities: [
      'District Collector / District Groundwater Authority',
      'CGWA Regional Office (for industrial/infrastructure/mining NOC violations)',
      'GSDA District Office & Municipal Water Department',
    ],
    jurisdictionAssumptions:
      'Maharashtra involves overlapping central CGWA NOC workflows and state/district rules (including notified watershed restrictions). Check both authorities.',
    conflictWarning:
      'Active conflict/review flag: base S.O. 3289(E) vs Amendment S.O. 1509(E) and local GSDA notified-area restrictions must be cross-checked. GSDA reference link is >180 days since last verification.',
    verifiedFeesNote:
      'CGWA renewal processing fee (₹5,000 via BharatKosh) applies only where CGWA governs. State/municipal fees are unverified — check official portal.',
    feesStatus: 'verified_partial',
    stateFeeSourceId: 'src-gsda-mh',
  },
  {
    id: 'DL',
    label: 'NCT of Delhi (DJB / District / CGWA Overlap)',
    frameworkType: 'dual_overlap',
    primaryAuthority: 'Delhi Jal Board (DJB) & District Magistrate / SDM (verify active order)',
    secondaryAuthority: 'CGWA (Bhu-Neer) & Delhi Pollution Control Committee (DPCC)',
    governingLaw: 'GNCTD Groundwater Directions / Environment (Protection) Act, 1986 directions',
    portalSourceIds: ['src-djb-dl', 'src-cgwa-bhuneer', 'src-cgwa-2023-amendment'],
    complaintAuthorities: [
      'Sub-Divisional Magistrate (SDM) / District Magistrate (sealing & enforcement)',
      'Delhi Jal Board (DJB) Groundwater / RWH Cell',
      'DPCC (industrial/environmental violations) or CGWA',
    ],
    jurisdictionAssumptions:
      'NCT of Delhi has strict urban borewell controls and overlapping utility (DJB), revenue (SDM/DM), pollution (DPCC), and central (CGWA) roles.',
    conflictWarning:
      'Do not assume individual domestic borewells are freely exempt in NCT of Delhi — prior permission from local competent authority/DJB/DM is commonly required in notified areas.',
    verifiedFeesNote:
      'DJB / SDM permission fees and timelines are not verified here — confirm directly with DJB or the concerned SDM office.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-djb-dl',
  },
  {
    id: 'HR',
    label: 'Haryana (HWRA)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Haryana Water Resources Authority (HWRA)',
    secondaryAuthority: 'District Administration / ULB & HSPCB',
    governingLaw: 'Haryana Water Resources (Conservation, Regulation and Management) Authority Act, 2020',
    portalSourceIds: ['src-hwra-hr', 'src-cgwb-home'],
    complaintAuthorities: [
      'HWRA Secretariat / District Nodal Officer',
      'Deputy Commissioner / District Collector',
      'Municipal Corporation / HSPCB (where applicable)',
    ],
    jurisdictionAssumptions:
      'Haryana manages groundwater extraction permissions through HWRA rather than central Bhu-Neer for state-regulated sectors.',
    conflictWarning: null,
    verifiedFeesNote:
      'HWRA tariff slabs and renewal deadlines are not verified in this catalog — confirm directly on `hwra.org.in`.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-hwra-hr',
  },
  {
    id: 'PB',
    label: 'Punjab (PWRDA)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Punjab Water Regulation and Development Authority (PWRDA)',
    secondaryAuthority: 'Department of Water Resources & District Collector',
    governingLaw: 'Punjab Water Resources (Management and Regulation) Act, 2020',
    portalSourceIds: ['src-pwrda-pb', 'src-cgwb-home'],
    complaintAuthorities: [
      'PWRDA / District Nodal Officer',
      'Deputy Commissioner / District Administration',
      'Punjab Pollution Control Board (if contamination suspected)',
    ],
    jurisdictionAssumptions:
      'Punjab directs non-exempt groundwater extraction, rig rules, and commercial tariffs through PWRDA orders.',
    conflictWarning:
      'PWRDA tariff and portal references carry an aging verification flag — confirm current extraction charges and online portal URL before paying.',
    verifiedFeesNote:
      'Current PWRDA extraction charges and exemptions are unverified here — confirm official tariff notifications.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-pwrda-pb',
  },
  {
    id: 'TN',
    label: 'Tamil Nadu (WRD / SGSWRDC)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Tamil Nadu Water Resources Department (WRD) / SGSWRDC',
    secondaryAuthority: 'District Collector / Municipal Body / TNPCB',
    governingLaw: 'Tamil Nadu groundwater clearance G.O.s & Metro/Local Water Acts (verify area)',
    portalSourceIds: ['src-tn-wrd', 'src-tn-sgswrdc', 'src-cgwb-home'],
    complaintAuthorities: [
      'WRD / SGSWRDC Chief Engineer / District Collector',
      'CMWSSB (Chennai Metro area, verify separate local rules)',
      'Local Municipal / Panchayat Office & TNPCB',
    ],
    jurisdictionAssumptions:
      'Tamil Nadu handles groundwater NOCs via state WRD/SGSWRDC channels, with separate metropolitan water-supply rules in Chennai.',
    conflictWarning:
      'Verify whether Chennai Metro (CMWSSB) or state firka/block restrictions apply — do not rely solely on central CGWA templates.',
    verifiedFeesNote:
      'State e-challan fees, certificate validity, and SLAs are unverified in this catalog — confirm on official TN WRD / SGSWRDC portals.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-tn-wrd',
  },
  {
    id: 'KL',
    label: 'Kerala (SGWA)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Kerala State Ground Water Authority (SGWA) / Ground Water Dept',
    secondaryAuthority: 'Local Self-Government Institution (Panchayat / Municipality)',
    governingLaw: 'Kerala Ground Water (Control and Regulation) Act, 2002',
    portalSourceIds: ['src-kl-sgwa', 'src-cgwb-home'],
    complaintAuthorities: [
      'District Officer, Ground Water Department / SGWA',
      'Local Panchayat / Municipality Secretary',
      'District Collector',
    ],
    jurisdictionAssumptions:
      'Kerala requires state-specific registration/permits in notified areas under its 2002 Act.',
    conflictWarning: null,
    verifiedFeesNote:
      'Kerala SGWA permit fees and timelines are unverified in this catalog — confirm directly on `groundwater.kerala.gov.in`.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-kl-sgwa',
  },
  {
    id: 'WB',
    label: 'West Bengal (SWID / WRI&DD)',
    frameworkType: 'state_authority',
    primaryAuthority: 'State Water Investigation Directorate (SWID), WRI&DD',
    secondaryAuthority: 'District Level Authority / Municipal Body / WBPCB',
    governingLaw: 'West Bengal Ground Water Resources (Management, Control and Regulation) Act, 2005',
    portalSourceIds: ['src-wb-swid', 'src-cgwb-home'],
    complaintAuthorities: [
      'SWID District Level Authority / WRI&DD',
      'District Magistrate / Collector',
      'WBPCB (for industrial pollution concerns)',
    ],
    jurisdictionAssumptions:
      'West Bengal issues permits and registrations via SWID / state single-window channels under its 2005 Act.',
    conflictWarning: null,
    verifiedFeesNote:
      'SWID permit fees and processing timelines are unverified in this catalog — check official WRI&DD notifications.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-wb-swid',
  },
  {
    id: 'GA',
    label: 'Goa (Goa WRD)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Water Resources Department (WRD), Government of Goa',
    secondaryAuthority: 'District Collector / Local Village Panchayat or Municipality',
    governingLaw: 'Goa Ground Water Regulation Act, 2002',
    portalSourceIds: ['src-ga-wrd', 'src-cgwb-home'],
    complaintAuthorities: [
      'Ground Water Cell, Goa WRD',
      'District Collector / Sub-Divisional Magistrate',
      'Local Panchayat / Municipality',
    ],
    jurisdictionAssumptions:
      'Goa administers well registration, new-well sinking, and groundwater transport permits directly via `goawrd.gov.in`.',
    conflictWarning: null,
    verifiedFeesNote:
      'Goa WRD fee schedules and renewal windows are unverified here — confirm inside `goawrd.gov.in`.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-ga-wrd',
  },
  {
    id: 'TG',
    label: 'Telangana (WALTA — Portal URL Unverified)',
    frameworkType: 'state_authority',
    primaryAuthority: 'Telangana Ground Water Department / WALTA Authority',
    secondaryAuthority: 'Mandal Revenue Officer (Tahsildar) / District Collector / Municipal Body',
    governingLaw: 'Telangana Water, Land and Trees Act (WALTA), 2002',
    portalSourceIds: ['src-tg-missing-portal', 'src-cgwb-home'],
    complaintAuthorities: [
      'Mandal Revenue Officer / WALTA Designated Authority',
      'District Ground Water Officer / District Collector',
      'Local Municipal / Gram Panchayat Office',
    ],
    jurisdictionAssumptions:
      'Telangana operates under WALTA. No single verified HTTPS NOC portal link is preloaded here to avoid guessing unverified domains.',
    conflictWarning:
      'Missing verified URL: confirm the active official Telangana Ground Water / WALTA portal via your District Office before uploading documents or paying fees.',
    verifiedFeesNote: 'Fees, deadlines, and SLA timelines are marked missing — verify with local WALTA authority.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-tg-missing-portal',
  },
  {
    id: 'OTHER',
    label: 'Other State / Union Territory (Unverified Fallback)',
    frameworkType: 'unknown',
    primaryAuthority: 'Verify whether CGWA (Bhu-Neer) or a State Ground Water Authority governs your State/UT',
    secondaryAuthority: 'District Collector / Municipal Corporation / Gram Panchayat',
    governingLaw: 'Verify applicable State Groundwater Act vs CGWA S.O. 3289(E) / S.O. 1509(E)',
    portalSourceIds: ['src-cgwa-bhuneer', 'src-cgwb-home', 'src-india-wris'],
    complaintAuthorities: [
      'District Collector / District Magistrate',
      'State Water / Groundwater Department or CGWA Regional Director',
      'CPGRAMS (if local response stalls)',
    ],
    jurisdictionAssumptions:
      'No State-specific profile is verified in this catalog for your selection. Never assume central exemptions apply until you verify whether your State enforces its own Act.',
    conflictWarning:
      'Missing state profile: check Bhu-Neer eligibility and your State Water Resources portal directly before acting.',
    verifiedFeesNote: 'State-specific fees and timelines are missing — do not estimate or rely on another State’s schedule.',
    feesStatus: 'missing',
    stateFeeSourceId: 'src-cgwa-bhuneer',
  },
]);

export const USAGE_CATEGORIES = Object.freeze([
  {
    id: 'domestic_individual',
    label: 'Individual Household (Drinking / Domestic)',
    plainSummary: 'Single household drawing groundwater solely for non-commercial drinking and domestic use.',
  },
  {
    id: 'residential_society',
    label: 'Residential Apartment / Group Housing Society (GHS)',
    plainSummary: 'Shared domestic/drinking water supply for residents inside a housing complex or apartment.',
  },
  {
    id: 'agriculture',
    label: 'Agriculture / Crop Irrigation',
    plainSummary: 'Traditional farming irrigation without commercial resale, bottling, or industrial processing.',
  },
  {
    id: 'msme_small',
    label: 'MSME / Small Enterprise (check <10 Cum/day threshold)',
    plainSummary: 'Micro or small enterprise drawing low daily volumes — exemption depends strictly on jurisdiction and notified rules.',
  },
  {
    id: 'industry',
    label: 'Industrial / Manufacturing Unit',
    plainSummary: 'Factory, plant, workshop, food/beverage processing, or cooling/greenbelt industrial water use.',
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure / Commercial Complex / Hotel / Hospital',
    plainSummary: 'Commercial buildings, malls, construction dewatering, IT parks, hotels, or large hospitals.',
  },
  {
    id: 'mining',
    label: 'Mining / Quarrying / Dewatering',
    plainSummary: 'Surface or underground mining projects involving active groundwater abstraction or dewatering.',
  },
  {
    id: 'bulk_water_tanker',
    label: 'Private Bulk Water Supplier / Tanker Filling',
    plainSummary: 'Drawing groundwater for off-site delivery or commercial sale via tankers.',
  },
  {
    id: 'commercial_bottled_packaged',
    label: 'Packaged / Bottled Drinking Water Plant',
    plainSummary: 'Commercial bottling or packaged drinking water extraction (typically subject to strict controls).',
  },
  {
    id: 'institutional_public',
    label: 'School / College / Public Institution',
    plainSummary: 'Educational or public institution — domestic vs non-domestic rules depend on volume and authority.',
  },
]);

export const STRESS_ZONES = Object.freeze([
  { id: 'unknown', label: 'Not sure (verify on CGWB / IN-GRES / State map)' },
  { id: 'safe', label: 'Safe' },
  { id: 'semi_critical', label: 'Semi-Critical' },
  { id: 'critical', label: 'Critical' },
  { id: 'over_exploited', label: 'Over-Exploited' },
  { id: 'saline', label: 'Saline' },
  { id: 'notified_area', label: 'Notified / Restricted Area' },
]);

export const BOREWELL_STATUSES = Object.freeze([
  { id: 'unknown_status', label: 'Not sure / checking a third-party well' },
  { id: 'proposed_new', label: 'Proposed new borewell (not yet drilled)' },
  { id: 'existing_unregistered', label: 'Existing borewell (no NOC / unregistered)' },
  { id: 'existing_registered', label: 'Existing borewell with active NOC / registration' },
  { id: 'renewal_due', label: 'Existing NOC nearing expiry or expired' },
]);

export const COMPLAINT_ISSUES = Object.freeze([
  {
    id: 'unpermitted_drilling',
    label: 'Suspected unpermitted borewell drilling / unregistered rig',
    urgencyNote: 'Note date, time, rig visibility from public road, and check State rig-registration rules.',
  },
  {
    id: 'commercial_extraction_in_residential',
    label: 'Commercial / industrial extraction from a residential borewell',
    urgencyNote: 'Domestic exemptions generally fail once water is used or sold commercially.',
  },
  {
    id: 'unlicensed_tanker_filling',
    label: 'Unlicensed bulk water tanker filling station',
    urgencyNote: 'Log approximate frequency and public street landmark only — avoid recording private plates unless reporting directly to authorities.',
  },
  {
    id: 'expired_noc_continuation',
    label: 'Suspected extraction after NOC expiry',
    urgencyNote: 'Do not assume a well is illegal without checking whether a timely renewal application qualifies for temporary extension.',
  },
  {
    id: 'missing_flow_meter_or_rwh',
    label: 'Missing required flow meter, piezometer, or rainwater harvesting',
    urgencyNote: 'Applies only to categories obligated under NOC conditions or municipal bye-laws.',
  },
  {
    id: 'open_abandoned_borewell',
    label: 'Open / uncovered / abandoned borewell (public safety risk)',
    urgencyNote: 'IMMEDIATE SAFETY PRIORITY: Keep distance and notify 112 / District Collector / local police right away.',
  },
  {
    id: 'groundwater_contamination_concern',
    label: 'Suspected industrial discharge or aquifer contamination',
    urgencyNote: 'Do not consume or touch suspect water; alert SPCB/PCC, local health authority, and groundwater office.',
  },
]);

/**
 * Linked rules, fees, and deadlines matrix. Every entry explicitly carries
 * `sourceId`, `jurisdictionScope`, and `dataStatus` (`verified` / `conflicting` / `missing`).
 */
export const RULE_FEE_DEADLINES = Object.freeze([
  {
    id: 'rule-cgwa-renewal-window',
    category: 'Renewal Deadline',
    jurisdictionScope: 'CGWA-regulated States & UTs only',
    value: 'Apply at least 90 days before NOC expiry (Clause 11.0(i))',
    detail:
      'Timely compliant filing supports deemed-extension protection pending decision. Late filings risk lapse and Environmental Compensation (EC).',
    sourceId: 'src-cgwa-2020-guidelines',
    status: 'verified',
    appliesToCentralOnly: true,
  },
  {
    id: 'rule-cgwa-renewal-fee',
    category: 'Renewal Processing Fee',
    jurisdictionScope: 'CGWA-regulated States & UTs only',
    value: '₹5,000 non-refundable processing fee via BharatKosh',
    detail:
      'Separate advance abstraction / restoration charges depend on use category, volume, and stress zone. Check the live Bhu-Neer calculator.',
    sourceId: 'src-bharatkosh',
    status: 'verified',
    appliesToCentralOnly: true,
  },
  {
    id: 'rule-cgwa-validity',
    category: 'Typical NOC Validity',
    jurisdictionScope: 'CGWA-regulated States & UTs only',
    value: 'Typically 3 years (industry/mining) or 5 years (infrastructure/public drinking)',
    detail:
      'Actual validity on the issued NOC certificate prevails; NOC may terminate earlier if public water supply becomes available.',
    sourceId: 'src-cgwa-2020-guidelines',
    status: 'verified',
    appliesToCentralOnly: true,
  },
  {
    id: 'rule-cgwa-amendment-5cum',
    category: 'Domestic Drawal Amendment (≤5 Cum/day)',
    jurisdictionScope: 'CGWA-regulated States & UTs only',
    value: 'Verify S.O. 1509(E) exemption for ≤5 Cum/day strictly for drinking/domestic use',
    detail:
      'Read alongside base S.O. 3289(E), local notified-area bans, and water-audit requirements for commercial users.',
    sourceId: 'src-cgwa-2023-amendment',
    status: 'conflicting',
    appliesToCentralOnly: true,
  },
  {
    id: 'rule-state-fees',
    category: 'State Authority Fees & Renewal Windows',
    jurisdictionScope: 'KGWA / UPGWD / HWRA / PWRDA / WRD / SGWA / SWID / Goa WRD / WALTA',
    value: 'Not verified — check official State portal',
    detail:
      'Do NOT reuse the CGWA ₹5,000 fee or 90-day window for independent State authorities. Each State notifies its own fee slabs, validity periods, and treasuries.',
    sourceId: 'src-cgwb-home',
    status: 'missing',
    appliesToCentralOnly: false,
  },
  {
    id: 'rule-complaint-sla',
    category: 'Illegal Extraction Inspection / Resolution SLA',
    jurisdictionScope: 'All States & UTs',
    value: 'Not verified — varies by District / State Citizen Charter',
    detail:
      'No uniform national response SLA is verified in this guide. Keep a masked copy of your acknowledgement number and verify your State Public Services Guarantee Act if applicable.',
    sourceId: 'src-cpgrams',
    status: 'missing',
    appliesToCentralOnly: false,
  },
  {
    id: 'rule-ngt-fees',
    category: 'NGT Filing Fee & Limitation Period',
    jurisdictionScope: 'All India (NGT)',
    value: 'Not verified — confirm active NGT Rules / legal aid',
    detail:
      'Do not rely on informal estimates for environmental compensation claims, court fees, or limitation timelines.',
    sourceId: 'src-ngt',
    status: 'missing',
    appliesToCentralOnly: false,
  },
]);

export const COMPLIANCE_OBLIGATIONS = Object.freeze([
  {
    id: 'ob-verify-unit',
    title: 'Confirm exact block / taluk / mandal stress category on official portal',
    appliesTo: ['all'],
    statuses: ['all'],
    detail: 'Do not assume your ward or village falls in a Safe zone. Neighbouring units in the same district can differ.',
    sourceId: 'src-cgwb-home',
  },
  {
    id: 'ob-check-rig',
    title: 'Confirm whether drilling rig registration is mandatory before drilling',
    appliesTo: ['all'],
    statuses: ['proposed_new', 'unknown_status'],
    detail: 'Several States (such as Karnataka under KGWA) mandate drilling-rig registration and prior permission.',
    sourceId: 'src-kgwa-ka',
  },
  {
    id: 'ob-existing-reg',
    title: 'Check existing borewell registration / regularization notice',
    appliesTo: ['all'],
    statuses: ['existing_unregistered', 'unknown_status'],
    detail: 'Even older wells may require registration, self-declaration, or NOC depending on State Act and use category.',
    sourceId: 'src-cgwa-bhuneer',
  },
  {
    id: 'ob-noc-renewal',
    title: 'File renewal with compliance report before expiry (>=90 days in CGWA areas)',
    appliesTo: ['industry', 'infrastructure', 'mining', 'bulk_water_tanker', 'commercial_bottled_packaged', 'msme_small', 'institutional_public'],
    statuses: ['existing_registered', 'renewal_due'],
    detail: 'Keep acknowledgement slip and check whether State timelines differ from CGWA Clause 11.0(i).',
    sourceId: 'src-cgwa-2020-guidelines',
  },
  {
    id: 'ob-flow-meter',
    title: 'Verify digital flow meter, logbook, and telemetry requirements',
    appliesTo: ['industry', 'infrastructure', 'mining', 'bulk_water_tanker', 'commercial_bottled_packaged', 'msme_small'],
    statuses: ['all'],
    detail: 'Mandatory on specified non-exempt borewells under NOC conditions; retain calibration certificates.',
    sourceId: 'src-cgwa-2020-guidelines',
  },
  {
    id: 'ob-piezometer',
    title: 'Check piezometer and periodic groundwater-level monitoring obligations',
    appliesTo: ['industry', 'infrastructure', 'mining', 'commercial_bottled_packaged'],
    statuses: ['all'],
    detail: 'High-volume abstractions often require dedicated observation wells / digital water-level recorders.',
    sourceId: 'src-cgwa-2020-guidelines',
  },
  {
    id: 'ob-rwh',
    title: 'Check rainwater harvesting (RWH) & artificial recharge compliance',
    appliesTo: ['all'],
    statuses: ['all'],
    detail: 'Even exempt domestic or residential societies frequently remain bound by municipal building bye-laws requiring RWH.',
    sourceId: 'src-djb-dl',
  },
  {
    id: 'ob-water-audit',
    title: 'Check online water audit obligation (CGWA S.O. 1509(E) commercial users)',
    appliesTo: ['industry', 'infrastructure', 'mining', 'bulk_water_tanker', 'commercial_bottled_packaged'],
    statuses: ['existing_registered', 'renewal_due'],
    detail: 'Verify applicability, auditor qualifications, and submission portal under the 2023 amendment or State rules.',
    sourceId: 'src-cgwa-2023-amendment',
  },
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'ev-public-vantage',
    label: 'Confirm facts were observed strictly from a public road/area without trespassing',
    issues: ['all'],
  },
  {
    id: 'ev-date-time',
    label: 'Note observation date, approximate duration, and repeated pattern (if any)',
    issues: ['all'],
  },
  {
    id: 'ev-public-landmark',
    label: 'Record nearest public landmark, road/ward name, or block/taluk (avoid private house numbers)',
    issues: ['all'],
  },
  {
    id: 'ev-rig-observation',
    label: 'Note drilling activity details factually (without confronting workers or recording faces)',
    issues: ['unpermitted_drilling'],
  },
  {
    id: 'ev-commercial-use',
    label: 'Document objective signs of non-domestic use (e.g., commercial supply signage, continuous pump piping)',
    issues: ['commercial_extraction_in_residential', 'unlicensed_tanker_filling'],
  },
  {
    id: 'ev-noc-display',
    label: 'Check whether any public statutory notice board or displayed QR/NOC status is visible from outside',
    issues: ['expired_noc_continuation', 'missing_flow_meter_or_rwh'],
  },
  {
    id: 'ev-safety-barrier',
    label: 'Do NOT cover or enter an open borewell yourself; alert 112 / District Collector immediately',
    issues: ['open_abandoned_borewell'],
  },
  {
    id: 'ev-water-odour',
    label: 'Note visible colour/odour/discharge strictly from safe distance without sampling or drinking',
    issues: ['groundwater_contamination_concern'],
  },
]);

export const ESCALATION_LADDER = Object.freeze([
  {
    step: 1,
    level: 'Local & District Authority',
    detail: 'Report suspected illegal extraction, open borewells, or missing RWH to the District Collector / SDM / Municipal or Gram Panchayat office and State Ground Water Officer.',
    sourceId: 'src-cgwb-home',
    caveat: 'Start locally for immediate inspection or safety cordoning. Keep your masked acknowledgement number.',
  },
  {
    step: 2,
    level: 'State Authority / CGWA Regional Office',
    detail: 'Escalate with factual date/landmark summary to the relevant SGWA (KGWA, UPGWD, HWRA, PWRDA, WRD, SWID, etc.) or CGWA Regional Director (in CGWA-regulated States).',
    sourceId: 'src-cgwa-bhuneer',
    caveat: 'For suspected pollution or industrial discharge, also notify the State Pollution Control Board (SPCB/PCC).',
  },
  {
    step: 3,
    level: 'Public Grievance Portal (CPGRAMS / State CM Portal)',
    detail: 'If local/departmental complaints receive no acknowledgement or stall beyond published citizen-charter timelines, file via CPGRAMS or your State grievance portal.',
    sourceId: 'src-cpgrams',
    caveat: 'Do not attach sensitive IDs publicly; verify the portal domain is `.gov.in`.',
  },
  {
    step: 4,
    level: 'Right to Information (RTI)',
    detail: 'Request copies of public records such as whether an active NOC exists, inspection reports, or action-taken summaries under the RTI Act.',
    sourceId: 'src-rti-online',
    caveat: 'Use `rtionline.gov.in` only for Central public authorities; use State RTI portals/offline modes for State departments.',
  },
  {
    step: 5,
    level: 'National Green Tribunal (NGT) / Legal Aid',
    detail: 'Persistent severe depletion, unpermitted commercial extraction, or non-enforcement may be raised before the NGT or High Court with qualified legal guidance.',
    sourceId: 'src-ngt',
    caveat: 'Check NGT filing rules, limitation windows, and legal aid eligibility before initiating proceedings.',
  },
]);

export const COMPANION_GUIDES = Object.freeze([
  {
    path: '/learn/groundwater-borewell-permission-navigator',
    title: 'Groundwater Borewell Permission & Aquifer Rule Navigator (#3141)',
    summary: 'Enter custom official rule records to detect source-level conflicts and build existing-well checklists.',
  },
  {
    path: '/groundwater-compliance',
    title: 'Groundwater Extraction Compliance Explainer (#3839)',
    summary: 'District-level schematic zone directory covering five curated assessment examples and moderation workflow.',
  },
  {
    path: '/learn/rainwater-harvesting-compliance-guide',
    title: 'Rainwater Harvesting Compliance Guide',
    summary: 'Companion reference for rooftop RWH and recharge obligations tied to borewell and building rules.',
  },
  {
    path: '/learn/wetland-waterbody-encroachment-reporting',
    title: 'Wetland and Waterbody Encroachment Reporting Workflow (#7318)',
    summary: 'Privacy-safe documentation and authority routing when local lakes, tanks, or recharge zones face encroachment.',
  },
  {
    path: '/learn/drinking-water-quality-navigator',
    title: 'Drinking Water Quality Navigator',
    summary: 'Interpret public water testing terms and escalation pathways when contamination is suspected.',
  },
]);

export const ILLUSTRATIVE_SAMPLE_ENTRIES = Object.freeze([
  {
    id: 'sample-gw-ka-01',
    maskedRef: 'SAMPLE-KA-01',
    entryKind: 'compliance_check',
    publicLabel: 'Illustrative Example — Community Apartment Borewell Check',
    stateId: 'KA',
    usageCategory: 'residential_society',
    issueType: 'missing_flow_meter_or_rwh',
    stage: 'draft_prepared',
    observedDate: '2026-12-10',
    approxCoords: '12.97, 77.59',
    notes: 'Fictional sample entry: verifying taluk stress unit on Antharjala and checking RWH pit maintenance records before meeting RWA committee.',
    safePublicVantageConfirmed: true,
    isIllustrativeSample: true,
    officiallyConfirmed: false,
    submittedByPlatform: false,
    dataKind: 'illustrative_sample',
    updatedAt: '2026-12-10T09:00:00Z',
    redactionFindings: [],
  },
  {
    id: 'sample-gw-mh-02',
    maskedRef: 'SAMPLE-MH-02',
    entryKind: 'illegal_extraction_note',
    publicLabel: 'Illustrative Example — Road-side Tanker Loading Observation',
    stateId: 'MH',
    usageCategory: 'bulk_water_tanker',
    issueType: 'unlicensed_tanker_filling',
    stage: 'acknowledgement_noted',
    observedDate: '2026-12-18',
    approxCoords: '18.52, 73.85',
    notes: 'Fictional sample entry: repeated daytime water loading observed from public road near municipal junction. No private identifiers stored.',
    safePublicVantageConfirmed: true,
    isIllustrativeSample: true,
    officiallyConfirmed: false,
    submittedByPlatform: false,
    dataKind: 'illustrative_sample',
    updatedAt: '2026-12-18T14:30:00Z',
    redactionFindings: [],
  },
]);

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function getStateProfileById(stateId) {
  return STATE_PROFILES.find((st) => st.id === stateId) || STATE_PROFILES[STATE_PROFILES.length - 1];
}

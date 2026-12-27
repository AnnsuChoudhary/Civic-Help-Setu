/**
 * Versioned, multi-state catalog of authoritative public sources for the
 * Road Excavation Permit and Post-Work Restoration Compliance Tracker (#4295).
 *
 * Provenance & no-fabrication policy:
 *  - Every URL points strictly to an authoritative Government of India / State /
 *    Municipal (.gov.in / .nic.in) destination already verified in Civic Help Setu.
 *  - `publicationDate` and `effectiveDate` are `null` wherever not directly
 *    confirmed on the published document header/title.
 *  - Official requirements (`officialRequirement`), resident tips (`explanatoryTip`),
 *    maintainer notes (`maintainerNote`), and scope limits (`limitationNotice`) are
 *    strictly separated so tips/observations are never presented as statutory law.
 *  - Missing local directories (e.g. District PWD phonebooks), partial state
 *    portals, and out-of-scope highway channels are explicitly flagged.
 */

import { ROAD_EXCAVATION_SCHEMA_VERSION } from '../constants/roadExcavationTracker.js';

export const ROAD_EXCAVATION_CATALOG_VERSION = '2026.12.2';

export const ROAD_EXCAVATION_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Maharashtra',
  'Tamil Nadu',
  'Delhi',
  'Karnataka',
  'Uttar Pradesh',
  'West Bengal',
]);

export const ROAD_EXCAVATION_SOURCE_CATALOG = Object.freeze([
  {
    id: 'REX-IN-MRTH-001',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoRTH National Highways Policy & Utility Corridors Reference',
    authorityLevel: 'central',
    category: 'national_policy_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Road Transport and Highways Official Portal',
      issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Govt. of India',
      jurisdiction: 'All India · National Highways only',
      url: 'https://morth.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: [
      'permit_clarification',
      'utility_ownership_mismatch',
      'safety_barriers_missing',
    ],
    officialRequirement:
      'MoRTH publishes national policy frameworks for National Highways. Highway right-of-way utility permissions and reinstatement terms are governed by the owning highway authority rather than municipal street-cut portals.',
    explanatoryTip:
      'Confirm whether the excavated stretch is a National Highway or a city municipal street before selecting a grievance destination.',
    maintainerNote:
      'Root ministry portal verified on .nic.in; specific circular publication dates must be checked directly on the published highway order.',
    limitationNotice:
      'National highway policy does not apply to municipal colony streets or replace city road-cut permits.',
  },
  {
    id: 'REX-IN-MOHU-002',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHUA Urban Infrastructure & Municipal Coordination Framework',
    authorityLevel: 'central',
    category: 'national_policy_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Housing and Urban Affairs Official Portal',
      issuingAuthority: 'Ministry of Housing and Urban Affairs (MoHUA), Govt. of India',
      jurisdiction: 'All India · Urban Policy Advisory',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: [
      'permit_clarification',
      'restoration_delay',
      'completion_record_missing',
    ],
    officialRequirement:
      'MoHUA issues national urban infrastructure advisory frameworks. Binding road-cutting permits, fees, deposits, and restoration inspections are governed by state and municipal authorities.',
    explanatoryTip:
      'Use municipal or state portals rather than central ministries for day-to-day street trench complaints.',
    maintainerNote:
      'Advisory portal verified on .gov.in; no single universal municipal fee or deadline exists at central level.',
    limitationNotice:
      'Does not issue individual street-cut approvals or specify local penalties.',
  },
  {
    id: 'REX-IN-CPWD-003',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPWD Works Manual — Public Civil Works Execution Reference',
    authorityLevel: 'central',
    category: 'national_policy_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'CPWD Works Manual & Publications',
      issuingAuthority: 'Central Public Works Department (CPWD)',
      jurisdiction: 'All India · Central Public Works',
      url: 'https://cpwd.gov.in/Publications/WorksManual',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: ['restoration_delay', 'surface_defect_after_restoration'],
    officialRequirement:
      'Documents central public works contracting and site supervision procedures for CPWD-managed assets.',
    explanatoryTip:
      'Relevant only where CPWD is confirmed as the executing agency (such as central government complexes or specific central corridors).',
    maintainerNote:
      'Marked partial because individual municipal corporations follow their own state/local schedule of rates and trench bylaws.',
    limitationNotice:
      'Do not cite CPWD rules as binding on municipal streets unless confirmed by the local work order.',
  },
  {
    id: 'REX-IN-CPGR-004',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS — Central Public Grievance Portal (Central Agencies Only)',
    authorityLevel: 'central',
    category: 'central_grievance_rti',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Centralized Public Grievance Redress and Monitoring System (CPGRAMS)',
      issuingAuthority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      jurisdiction: 'All India · Central Ministries & NHAI/Telecom Bodies',
      url: 'https://pgportal.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'utility_ownership_mismatch',
      'follow_up_or_reinspection',
      'safety_barriers_missing',
    ],
    officialRequirement:
      'CPGRAMS accepts public grievances concerning Central Government ministries, departments, and central undertakings (including central highway or PSU telecom infrastructure).',
    explanatoryTip:
      'Use your local municipal or state portal first for municipal street trenches; use CPGRAMS when a central agency (such as NHAI or a central PSU) is responsible or unresolved.',
    maintainerNote: 'HTTPS portal verified; response timelines depend on the receiving ministry.',
    limitationNotice:
      'Civic Help Setu does not submit grievances to CPGRAMS; you must submit directly on pgportal.gov.in.',
  },
  {
    id: 'REX-IN-RTIO-005',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Central RTI Online Portal (Central Public Authorities Only)',
    authorityLevel: 'central',
    category: 'central_grievance_rti',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal',
      issuingAuthority: 'Department of Personnel and Training (DoPT), Govt. of India',
      jurisdiction: 'All India · Central Public Authorities only',
      url: 'https://rtionline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['completion_record_missing', 'permit_clarification'],
    officialRequirement:
      'rtionline.gov.in handles RTI requests strictly for Central Government public authorities, not state municipal corporations or state PWDs.',
    explanatoryTip:
      'For municipal road-cut permits or restoration certificates, check your state or municipal RTI procedure instead of the Central portal.',
    maintainerNote:
      'Marked unsupported for municipal street records to prevent residents from filing RTI requests to the wrong tier.',
    limitationNotice:
      'Municipalities and State PWDs require state-level RTI channels or municipal record requests.',
  },
  {
    id: 'REX-MH-BMC-006',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'BMC Comprehensive Trench Policy Guidelines (Page 59)',
    authorityLevel: 'municipal',
    category: 'permit_procedure',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'Comprehensive Trench Policy Guidelines dtd. 18.05.2023 (p. 59)',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Mumbai · BMC Municipal Roads',
      url: 'https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Public%20Relation%20Officer/Press%20Release/Comprehensive%20Trench%20Policy%20Guidelines%20dtd.18.05.2023.pdf#page=59',
      publicationDate: '2023-05-18',
      effectiveDate: '2023-05-18',
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'permit_procedure_sop',
    supportedIssueTypes: [
      'permit_clarification',
      'utility_ownership_mismatch',
      'restoration_delay',
      'completion_record_missing',
    ],
    officialRequirement:
      'Describes recording the excavating utility agency, permit dates, and actual trench completion before moving into the road reinstatement stage.',
    explanatoryTip:
      'Ask the ward office to confirm the applicable policy amendment, permit dates, and responsible reinstatement contractor for your road stretch.',
    maintainerNote:
      'Publication date 2023-05-18 taken directly from the official BMC policy document title.',
    limitationNotice:
      'Applies to BMC-maintained municipal roads; check expressway or state PWD ownership separately.',
  },
  {
    id: 'REX-MH-BMC-007',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'BMC Civic Complaint Handling Procedure & Helpline 1916',
    authorityLevel: 'municipal',
    category: 'municipal_grievance',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'BMC Disaster Management / RTI Manual E04 · Complaint Procedure (p. 3)',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Mumbai · BMC Municipal Roads',
      url: 'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Disaster%20Management%20Department/RTI%20Manuals/Disaster_Management_Department_RTI_E04.pdf#page=3',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'safety_barriers_missing',
      'restoration_delay',
      'surface_defect_after_restoration',
    ],
    officialRequirement:
      'BMC accepts civic complaints through helpline 1916 and its municipal portal for routing to the responsible ward and engineering department.',
    explanatoryTip:
      'Request a ward inspection and safe temporary pedestrian passage. Describe the hazard without entering resident names or phone numbers here.',
    maintainerNote:
      'Official PDF URL and helpline 1916 verified against repo baseline; PDF header omits publication day.',
    limitationNotice:
      'Do not use Mumbai 1916 for roads outside BMC limits or non-municipal highways.',
  },
  {
    id: 'REX-MH-BMC-008',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MyBMC — Check Municipal Complaint Status',
    authorityLevel: 'municipal',
    category: 'complaint_status_followup',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'MyBMC Anonymous Complaint Status Lookup',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Mumbai · BMC Municipal Roads',
      url: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['follow_up_or_reinspection', 'completion_record_missing'],
    officialRequirement:
      'MyBMC provides complaint status lookup using the complaint reference number or by ward and complaint date.',
    explanatoryTip:
      'Compare the official closure remark against your latest site observation; request a fresh ward reinspection if an open trench or temporary patch remains.',
    maintainerNote: 'Portal link verified in #4315 baseline.',
    limitationNotice: 'Status lookup works only for complaints registered in BMC systems.',
  },
  {
    id: 'REX-MH-STATE-009',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Maharashtra Aaple Sarkar Grievance & State Service Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Maharashtra',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Aaple Sarkar State Citizen Portal',
      issuingAuthority: 'Government of Maharashtra',
      jurisdiction: 'Maharashtra (State & Urban Development / PWD escalation)',
      url: 'https://aaplesarkar.mahaonline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'follow_up_or_reinspection',
      'restoration_delay',
      'permit_clarification',
    ],
    officialRequirement:
      'State-level grievance and citizen service portal for Maharashtra departments including PWD and urban bodies outside or escalated from municipal channels.',
    explanatoryTip:
      'Use municipal complaint channels first for Mumbai/ULB streets; escalate to state departments if a State PWD road is involved or a municipal ticket stalls.',
    maintainerNote:
      'Marked partial because individual road-cut permit registers are hosted by local ULBs or PWD divisions rather than a single live map.',
    limitationNotice: 'Live road-cut permit lookup is not exposed through this portal link.',
  },
  {
    id: 'REX-TN-GCC-010',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation — Road Cut Restoration SOP',
    authorityLevel: 'municipal',
    category: 'trench_restoration_sop',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC Road Cut Restoration Standard Operating Procedure',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai · GCC Municipal Roads',
      url: 'https://chennaicorporation.gov.in/gcc/SOP/Roadcut_SOP.pdf',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'restoration_inspection_norm',
    supportedIssueTypes: [
      'permit_clarification',
      'restoration_delay',
      'completion_record_missing',
      'surface_defect_after_restoration',
    ],
    officialRequirement:
      'GCC describes a permitted work period and requires upload of site photographs and a completion certificate by the service provider.',
    explanatoryTip:
      'Ask GCC for the applicable road-cut permission and completion record; this SOP document is not itself a site-specific permit.',
    maintainerNote: 'SOP URL verified on chennaicorporation.gov.in; publication date kept null.',
    limitationNotice:
      'Covers GCC municipal roads only; CMWSSB utility completion differs from GCC road reinstatement sign-off.',
  },
  {
    id: 'REX-TN-GCC-011',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation — Register Civic Complaint',
    authorityLevel: 'municipal',
    category: 'municipal_grievance',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC Public Grievance Redressal Registration Form',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai · GCC Municipal Roads',
      url: 'https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'safety_barriers_missing',
      'restoration_delay',
      'surface_defect_after_restoration',
    ],
    officialRequirement:
      'The GCC online grievance form issues a complaint reference number upon submission for tracking and field routing.',
    explanatoryTip:
      'Describe the excavation, missing barriers, or damaged surface objectively. Give precise street landmarks only on the official GCC form and store the complaint number privately.',
    maintainerNote: 'Direct HTTPS endpoint verified on erp.chennaicorporation.gov.in.',
    limitationNotice: 'Civic Help Setu never submits this form automatically.',
  },
  {
    id: 'REX-TN-GCC-012',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation — PGR Status & Helpline 1913',
    authorityLevel: 'municipal',
    category: 'complaint_status_followup',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC Public Grievance Redressal Portal',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai · GCC Municipal Roads',
      url: 'https://erp.chennaicorporation.gov.in/pgr/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['follow_up_or_reinspection', 'completion_record_missing'],
    officialRequirement:
      'GCC provides online complaint status lookup and telephone complaint registration/follow-up via helpline 1913.',
    explanatoryTip:
      'If a reinstated trench settles or reopens after closure, record a fresh observation date and ask GCC how to reference the earlier ticket.',
    maintainerNote: 'Portal and helpline 1913 verified in #4315 baseline.',
    limitationNotice: 'Applies only to complaints registered within GCC jurisdiction.',
  },
  {
    id: 'REX-TN-STATE-013',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Tamil Nadu Chief Minister’s Special Cell (State Grievance Escalation)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Tamil Nadu',
      district: null,
      municipality: null,
    },
    source: {
      title: 'CM Cell Tamil Nadu Grievance Portal',
      issuingAuthority: 'Government of Tamil Nadu',
      jurisdiction: 'Tamil Nadu (State Highways / Municipal Escalation)',
      url: 'https://cmcell.tn.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['follow_up_or_reinspection', 'restoration_delay'],
    officialRequirement:
      'State-level grievance escalation portal routing complaints to Tamil Nadu municipal administration or State Highways departments.',
    explanatoryTip:
      'Use GCC PGR first for Chennai streets; use state grievance routing for Tamil Nadu State Highways or unresolved municipal escalations.',
    maintainerNote: 'Marked partial as ward-level permit PDFs are not hosted directly here.',
    limitationNotice: 'Does not replace local municipal engineering inspections.',
  },
  {
    id: 'REX-DL-MCD-014',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Municipal Corporation of Delhi (MCD) — Civic Services & Road Grievance Portal',
    authorityLevel: 'municipal',
    category: 'municipal_grievance',
    jurisdiction: {
      scope: 'municipal',
      state: 'Delhi',
      district: 'Delhi',
      municipality: 'Municipal Corporation of Delhi (MCD)',
    },
    source: {
      title: 'MCD Online Civic Portal',
      issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
      jurisdiction: 'Delhi · MCD Municipal Roads',
      url: 'https://mcdonline.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'permit_procedure_sop',
    supportedIssueTypes: [
      'permit_clarification',
      'safety_barriers_missing',
      'restoration_delay',
      'surface_defect_after_restoration',
    ],
    officialRequirement:
      'MCD portal hosts municipal notices and civic grievance entry for MCD-maintained internal roads in Delhi.',
    explanatoryTip:
      'Confirm whether the Delhi road belongs to MCD, NDMC, Delhi Cantonment, or Delhi PWD before filing.',
    maintainerNote:
      'Marked partial because individual zonal road-cutting SOP schedules vary across engineering zones.',
    limitationNotice: 'Arterial Delhi roads >60 ft are typically maintained by Delhi PWD rather than MCD.',
  },
  {
    id: 'REX-DL-PGMS-015',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi Public Grievance Monitoring System (PGMS) — PWD & Civic Escalation',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Delhi PGMS Public Grievance Portal',
      issuingAuthority: 'Government of NCT of Delhi',
      jurisdiction: 'Delhi · GNCTD Departments & PWD Roads',
      url: 'https://pgms.delhi.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'restoration_delay',
      'follow_up_or_reinspection',
      'safety_barriers_missing',
    ],
    officialRequirement:
      'GNCTD centralized grievance system for Delhi PWD arterial roads, Delhi Jal Board coordination, and municipal escalations.',
    explanatoryTip:
      'Attach your complaint reference and site observation dates directly on pgms.delhi.gov.in when escalating unresolved trench restoration.',
    maintainerNote: 'Verified .gov.in portal in repo service catalogs.',
    limitationNotice: 'Does not expose live utility trench permits publicly.',
  },
  {
    id: 'REX-KA-BBMP-016',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Municipal Infrastructure Portal',
    authorityLevel: 'municipal',
    category: 'municipal_grievance',
    jurisdiction: {
      scope: 'municipal',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      municipality: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    },
    source: {
      title: 'BBMP Official Portal',
      issuingAuthority: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
      jurisdiction: 'Bengaluru · BBMP Municipal Roads',
      url: 'https://bbmp.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'permit_procedure_sop',
    supportedIssueTypes: [
      'permit_clarification',
      'utility_ownership_mismatch',
      'restoration_delay',
      'surface_defect_after_restoration',
    ],
    officialRequirement:
      'BBMP serves as the municipal road custodian for Bengaluru city streets, separate from utility agencies such as BWSSB or BESCOM.',
    explanatoryTip:
      'Check zonal road-cutting permission separately from water/power connection sanctioning, as utility sanctioning does not itself certify road reinstatement.',
    maintainerNote:
      'Marked partial because ward-level road-cut circulars and sub-division contacts must be confirmed directly on bbmp.gov.in.',
    limitationNotice: 'National highways and state highways passing through Bengaluru follow NHAI/PWD jurisdiction.',
  },
  {
    id: 'REX-KA-IPGRS-017',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Karnataka iPGRS — Integrated Public Grievance Redressal System',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Karnataka',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Karnataka iPGRS Portal',
      issuingAuthority: 'Government of Karnataka',
      jurisdiction: 'Karnataka (State PWD & Urban Local Bodies)',
      url: 'https://ipgrs.karnataka.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['follow_up_or_reinspection', 'restoration_delay'],
    officialRequirement:
      'Statewide citizen grievance portal for Karnataka PWD, urban local bodies, and utility coordination follow-up.',
    explanatoryTip:
      'Keep your municipal or PWD docket number ready before escalating through iPGRS.',
    maintainerNote: 'Verified .gov.in portal in repo.',
    limitationNotice: 'Does not publish individual contractor bank-guarantee or inspection ledgers.',
  },
  {
    id: 'REX-UP-JANS-018',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Uttar Pradesh Jansunwai — Integrated Grievance Portal (PWD & Nagar Nigam)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Jansunwai Samadhan Portal (UP)',
      issuingAuthority: 'Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh (Nagar Nigam / PWD / Development Authorities)',
      url: 'https://jansunwai.up.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'safety_barriers_missing',
      'restoration_delay',
      'surface_defect_after_restoration',
      'follow_up_or_reinspection',
    ],
    officialRequirement:
      'Centralized Uttar Pradesh grievance portal routing road-cut, open-trench barrier, and resurfacing complaints to the relevant Nagar Nigam, PWD division, or Development Authority.',
    explanatoryTip:
      'Identify whether the stretch falls under Nagar Nigam, UP PWD, or a Development Authority (such as LDA/GDA/NOIDA) when filing on Jansunwai.',
    maintainerNote: 'Verified .nic.in portal; local ULB helpline 1533 noted in repo UP road-cut guidance.',
    limitationNotice:
      'Exact permissible restoration days vary by local tender/permit order — confirm the issued permit copy before asserting an SLA breach.',
  },
  {
    id: 'REX-WB-GOV-019',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'West Bengal Official Portal — Urban & PWD Directory Reference',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'West Bengal',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Government of West Bengal Official Portal',
      issuingAuthority: 'Government of West Bengal',
      jurisdiction: 'West Bengal (State PWD & Urban Local Bodies)',
      url: 'https://wb.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['permit_clarification', 'restoration_delay'],
    officialRequirement:
      'State reference portal linking to West Bengal Urban Development & Municipal Affairs and PWD resources.',
    explanatoryTip:
      'Confirm municipal vs state PWD road custody with your local corporation or municipality before filing.',
    maintainerNote:
      'Marked partial because individual ULB trench permit portals vary across municipalities.',
    limitationNotice: 'No city-specific road-cut SOP is bundled for West Bengal yet.',
  },
  {
    id: 'REX-IN-DIST-020',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'District PWD Executive Engineer & Collectorate Coordination Directory',
    authorityLevel: 'district',
    category: 'district_coordination',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'District-level (confirm locally)',
      municipality: null,
    },
    source: {
      title: 'District Administration & PWD Division Reference (Local Directory Unavailable)',
      issuingAuthority: 'District Collectorate / State PWD Division',
      jurisdiction: 'District & Major District Roads (MDR)',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'missing',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'utility_ownership_mismatch',
      'safety_barriers_missing',
      'follow_up_or_reinspection',
    ],
    officialRequirement:
      'District PWD divisions and District Road Safety / Collectorate offices coordinate major district roads and inter-agency utility disputes outside municipal limits.',
    explanatoryTip:
      'Civic Help Setu does not bundle district engineer phonebooks to avoid stale or invented contacts. Confirm your District Collectorate or PWD division contact on your State portal.',
    maintainerNote:
      'Intentionally marked missing with url: null until an authoritative verified district directory feed is onboarded.',
    limitationNotice:
      'Never use another district or city helpline when a Major District Road is affected.',
  },
  {
    id: 'REX-IN-INST-021',
    schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Institutional Campus, Industrial Estate & Private Enclave Roads',
    authorityLevel: 'institutional',
    category: 'institutional_boundary',
    jurisdiction: {
      scope: 'institutional',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Institutional Facilities & Estate Engineering Boundary Guidance',
      issuingAuthority: 'Institutional Estate / Facilities Management Office',
      jurisdiction: 'Internal campus, cantonment, port, or industrial estate roads',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'permit_procedure_sop',
    supportedIssueTypes: [
      'permit_clarification',
      'safety_barriers_missing',
      'completion_record_missing',
    ],
    officialRequirement:
      'Internal roads within universities, hospitals, industrial estates, or gated campuses are typically maintained by the institution’s own estate/facilities office rather than the municipal corporation.',
    explanatoryTip:
      'Confirm whether the excavated lane has been formally handed over to the municipality before raising a municipal road-cut complaint.',
    maintainerNote:
      'Institutional portals are site-specific; url remains null so users verify the campus engineering desk directly.',
    limitationNotice:
      'Municipal street-cut portals cannot enforce repairs on unvested private or institutional roads.',
  },
]);

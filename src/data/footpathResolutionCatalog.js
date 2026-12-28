/**
 * Versioned, multi-state catalog of authoritative public sources for the
 * Footpath Encroachment and Accessible Walking Route Resolution Planner (#4296).
 *
 * Provenance & no-fabrication policy:
 *  - Every non-null URL points strictly to an authoritative Government of India /
 *    State / Municipal (.gov.in / .nic.in) destination verified in Civic Help Setu.
 *  - `publicationDate` and `effectiveDate` remain `null` wherever not confirmed
 *    on the official document header.
 *  - Official requirements (`officialRequirement`), resident tips (`explanatoryTip`),
 *    maintainer notes (`maintainerNote`), and scope limits (`limitationNotice`) are
 *    strictly separated so explanatory guidance is never mistaken for statutory law.
 *  - Missing local directories (e.g. District PWD phonebooks), partial state
 *    portals, and out-of-scope central portals are flagged visibly.
 */

import { FOOTPATH_SCHEMA_VERSION } from '../constants/footpathResolution.js';

export const FOOTPATH_CATALOG_VERSION = '2026.12.1';

export const FOOTPATH_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Maharashtra',
  'Tamil Nadu',
  'Karnataka',
  'Delhi',
  'Uttar Pradesh',
  'West Bengal',
]);

export const FOOTPATH_SOURCE_CATALOG = Object.freeze([
  {
    id: 'FPR-IN-MOHU-001',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHUA Urban Infrastructure & Harmonised Accessibility Policy Reference',
    authorityLevel: 'central',
    category: 'national_policy_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Housing and Urban Affairs (MoHUA) Official Portal',
      issuingAuthority: 'Ministry of Housing and Urban Affairs (MoHUA), Govt. of India',
      jurisdiction: 'All India · Urban Infrastructure & Accessibility Policy',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
      'broken_footpath_missing_link',
    ],
    officialRequirement:
      'MoHUA publishes national urban planning and Harmonised Accessibility Guidelines for public pedestrian infrastructure. Local street enforcement, removal of obstructions, and maintenance sit with the owning municipal or road authority.',
    explanatoryTip:
      'Reference pedestrian accessibility expectations (step-free ramps, unobstructed clear width, tactile continuity) neutrally when requesting a municipal inspection.',
    maintainerNote:
      'Root ministry portal verified on .gov.in; publication dates of individual technical guidelines must be confirmed directly on the downloaded MoHUA circular.',
    limitationNotice:
      'Central advisory policies do not resolve individual ward footpath encroachments or establish local complaint SLAs.',
  },
  {
    id: 'FPR-IN-DEPD-002',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'RPwD Act Public Infrastructure Accessibility Reference (DEPwD)',
    authorityLevel: 'central',
    category: 'accessibility_standards',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Department of Empowerment of Persons with Disabilities (DEPwD) Official Portal',
      issuingAuthority: 'Ministry of Social Justice and Empowerment (DEPwD), Govt. of India',
      jurisdiction: 'All India · Rights of Persons with Disabilities Framework',
      url: 'https://disabilityaffairs.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: [
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
      'unsafe_crossing_or_detour',
    ],
    officialRequirement:
      'DEPwD administers central accessibility policy under the Rights of Persons with Disabilities framework for public roads, pedestrian environments, and civic facilities.',
    explanatoryTip:
      'Explain clearly how a blocked curb ramp, missing tactile tile, or step obstructs independent step-free passage without disclosing medical diagnoses.',
    maintainerNote:
      'Verified .gov.in portal; complaint handling for street infrastructure remains with the local road owner or State Commissioner where notified.',
    limitationNotice:
      'Civic Help Setu does not interpret statutory rights into legal verdicts or file disability-commissioner petitions.',
  },
  {
    id: 'FPR-IN-MRTH-003',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoRTH National Highway Pedestrian & Right-of-Way Scope Reference',
    authorityLevel: 'central',
    category: 'highway_scope_boundary',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Road Transport and Highways (MoRTH) Official Portal',
      issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Govt. of India',
      jurisdiction: 'All India · National Highways Only',
      url: 'https://morth.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_national_policy',
    supportedIssueTypes: [
      'broken_footpath_missing_link',
      'unsafe_crossing_or_detour',
      'blocked_footpath_encroachment',
    ],
    officialRequirement:
      'Pedestrian crossings, service-road walkways, and right-of-way encroachments along National Highways fall under MoRTH/NHAI or the designated highway project authority rather than city municipal wards.',
    explanatoryTip:
      'Check highway milestone signage or service-road custody before submitting a highway crossing or frontage walkway concern to a municipal helpline.',
    maintainerNote: 'Verified .nic.in portal; project-specific concessionaire contacts vary by corridor.',
    limitationNotice: 'Applies to National Highway corridors only, not internal colony or municipal lanes.',
  },
  {
    id: 'FPR-IN-CPGR-004',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS — Central Public Grievance Redressal Portal',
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
      jurisdiction: 'All India · Central Government Ministries & NHAI',
      url: 'https://pgportal.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'unsafe_crossing_or_detour',
      'repeat_obstruction_followup',
    ],
    officialRequirement:
      'CPGRAMS receives grievances concerning Central Government ministries, central departments, and central agencies such as NHAI, railways, or central PSUs.',
    explanatoryTip:
      'Use your municipal or state grievance portal first for city footpath encroachments; reserve CPGRAMS for central highway, railway frontage, or central PSU barriers.',
    maintainerNote: 'HTTPS portal verified; response timelines vary by receiving central department.',
    limitationNotice:
      'Civic Help Setu never submits grievances to CPGRAMS; you must log in and submit directly on pgportal.gov.in.',
  },
  {
    id: 'FPR-IN-RTIO-005',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Central RTI Online Portal — Out of Scope for Municipal Streets',
    authorityLevel: 'central',
    category: 'central_grievance_rti',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal (Central Public Authorities Only)',
      issuingAuthority: 'Department of Personnel and Training (DoPT), Govt. of India',
      jurisdiction: 'Central Public Authorities Only',
      url: 'https://rtionline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['repeat_obstruction_followup'],
    officialRequirement:
      'Central RTI Online covers Central Government public authorities only and does not process municipal corporation footpath complaints or state PWD road enquiries.',
    explanatoryTip:
      'Do not use Central RTI Online to request ward encroachment inspection records from a municipal body; use your State RTI or municipal public grievance channel.',
    maintainerNote: 'Explicitly marked unsupported so residents do not misroute local footpath requests.',
    limitationNotice: 'Not applicable to municipal corporations or state PWD offices.',
  },
  {
    id: 'FPR-MH-BMC-006',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Brihanmumbai Municipal Corporation (BMC) Civic Complaint Procedure & Helpline 1916',
    authorityLevel: 'municipal',
    category: 'encroachment_reporting',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'BMC General Procedure for Handling Complaints · RTI Manual E04 (Page 3)',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Mumbai · Municipal Corporation Wards',
      url: 'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Disaster%20Management%20Department/RTI%20Manuals/Disaster_Management_Department_RTI_E04.pdf#page=3',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
      'broken_footpath_missing_link',
      'vending_or_temporary_work_spill',
    ],
    officialRequirement:
      'BMC registers civic infrastructure and footpath complaints through the MyBMC portal and central helpline 1916 for routing to the concerned ward department.',
    explanatoryTip:
      'Describe the obstructed link neutrally, note step-free passage impact, and request ward inspection without naming individuals or posting personal contact numbers.',
    maintainerNote:
      'PDF manual URL verified on portal.mcgm.gov.in; publication date unavailable on manual header. Hand-off target: FPR-MH-BMC-007.',
    limitationNotice:
      'Applies to BMC municipal streets in Mumbai only; State PWD, MMRDA, or campus roads require confirmation of owning authority.',
    relatedRecordId: 'FPR-MH-BMC-007',
  },
  {
    id: 'FPR-MH-BMC-007',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MyBMC Public Grievance Status & Ward Follow-up Lookup',
    authorityLevel: 'municipal',
    category: 'complaint_status_followup',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'MyBMC Check Status of Complaint Service',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Mumbai · Municipal Grievance Follow-up',
      url: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['repeat_obstruction_followup', 'blocked_footpath_encroachment'],
    officialRequirement:
      'MyBMC provides complaint status lookup by complaint reference number or by ward and complaint date.',
    explanatoryTip:
      'Compare any closure or action update shown on MyBMC against a fresh on-site revisit observation before treating the path as passable.',
    maintainerNote: 'Anonymous status navigation URL verified on portal.mcgm.gov.in.',
    limitationNotice: 'Keep your private complaint number outside public views or shared community logs.',
  },
  {
    id: 'FPR-MH-STAT-008',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Maharashtra Aaple Sarkar State Citizen Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Maharashtra',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Aaple Sarkar — Government of Maharashtra Portal',
      issuingAuthority: 'Government of Maharashtra',
      jurisdiction: 'Maharashtra · State Services & Grievance Escalation',
      url: 'https://aaplesarkar.mahaonline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['repeat_obstruction_followup', 'unsafe_crossing_or_detour'],
    officialRequirement:
      'Aaple Sarkar provides state-level service and grievance routing for state departments such as Maharashtra PWD or urban development outside local municipal portals.',
    explanatoryTip:
      'Confirm whether the specific street belongs to a municipal body or State PWD before escalating on the state portal.',
    maintainerNote: 'Marked partial because individual ULB encroachment workflows reside on city portals like MyBMC.',
    limitationNotice: 'Specific ULB deadlines and fee schedules are not unified across Maharashtra.',
  },
  {
    id: 'FPR-TN-GCC-009',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation (GCC) Public Grievance Registration Form',
    authorityLevel: 'municipal',
    category: 'encroachment_reporting',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC Public Grievance Redressal — Register Complaint',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai · Municipal Footpaths & Streets',
      url: 'https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
      'broken_footpath_missing_link',
      'vending_or_temporary_work_spill',
    ],
    officialRequirement:
      'The Greater Chennai Corporation grievance form registers citizen complaints for municipal footpaths and issues a complaint tracking number upon submission.',
    explanatoryTip:
      'State the obstructed link and step-free barrier clearly as an observation. Share exact landmark details directly on GCC rather than storing personal details here.',
    maintainerNote:
      'Form endpoint verified on erp.chennaicorporation.gov.in; publication date unavailable. Hand-off target: FPR-TN-GCC-010.',
    limitationNotice:
      'Covers GCC municipal limits only; Chennai State Highways or campus walkways require separate authority confirmation.',
    relatedRecordId: 'FPR-TN-GCC-010',
  },
  {
    id: 'FPR-TN-GCC-010',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation PGR Status Lookup & Helpline 1913',
    authorityLevel: 'municipal',
    category: 'complaint_status_followup',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC Public Grievance Redressal Status Portal',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai · Complaint Tracking & Helpline 1913',
      url: 'https://erp.chennaicorporation.gov.in/pgr/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['repeat_obstruction_followup', 'blocked_footpath_encroachment'],
    officialRequirement:
      'GCC provides online complaint status lookup and phone registration/follow-up via helpline 1913 using the complaint reference number.',
    explanatoryTip:
      'If a footpath obstruction returns after closure, record a new dated revisit and ask GCC how to link the new observation to your earlier reference.',
    maintainerNote: 'Verified GCC PGR URL; helpline 1913 verified in existing GCC catalog.',
    limitationNotice: 'No guaranteed resolution deadline is published uniformly across all barrier classes.',
  },
  {
    id: 'FPR-TN-STAT-011',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Tamil Nadu State Public Grievance Portal (CM Cell)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Tamil Nadu',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Tamil Nadu CM Special Cell Grievance Portal',
      issuingAuthority: 'Government of Tamil Nadu',
      jurisdiction: 'Tamil Nadu · State Highways & Escalation',
      url: 'https://cmcell.tn.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['unsafe_crossing_or_detour', 'repeat_obstruction_followup'],
    officialRequirement:
      'State grievance portal accepting citizen petitions for Tamil Nadu state departments, including Tamil Nadu Highways where municipal limits do not govern the road.',
    explanatoryTip:
      'Use GCC PGR first within Chennai municipal limits; verify state department ownership before filing on the state portal.',
    maintainerNote: 'Marked partial because exact sub-department routing depends on road ownership.',
    limitationNotice: 'Does not replace municipal ward grievance registration for municipal streets.',
  },
  {
    id: 'FPR-KA-BBMP-012',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Bruhat Bengaluru Mahanagara Palike (BBMP) Footpath & Civic Portal',
    authorityLevel: 'municipal',
    category: 'encroachment_reporting',
    jurisdiction: {
      scope: 'municipal',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      municipality: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    },
    source: {
      title: 'BBMP Official Municipal Portal',
      issuingAuthority: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
      jurisdiction: 'Bengaluru · Municipal Streets & Footpaths',
      url: 'https://bbmp.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'encroachment_sop',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'missing_broken_curb_ramp',
      'broken_footpath_missing_link',
    ],
    officialRequirement:
      'BBMP is the municipal road custodian for Bengaluru city streets and footpaths, publishing ward contacts and civic grievance links on bbmp.gov.in.',
    explanatoryTip:
      'Check the current active Sahaaya / grievance link directly from bbmp.gov.in and note the ward number (for example Ward 150 or Ward 174) without inventing unverified deadlines.',
    maintainerNote:
      'Root municipal domain verified; marked partial until a permanent direct footpath-complaint form URL is confirmed.',
    limitationNotice: 'BBMP jurisdiction covers Bengaluru municipal limits only.',
  },
  {
    id: 'FPR-KA-DULT-013',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Directorate of Urban Land Transport (DULT) Karnataka Pedestrian Guidance',
    authorityLevel: 'state',
    category: 'accessibility_standards',
    jurisdiction: {
      scope: 'state',
      state: 'Karnataka',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Directorate of Urban Land Transport (DULT), Govt. of Karnataka',
      issuingAuthority: 'Directorate of Urban Land Transport (DULT), Karnataka',
      jurisdiction: 'Karnataka · Urban Pedestrian & Non-Motorised Transport',
      url: 'https://dult.karnataka.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'accessibility_standard_guideline',
    supportedIssueTypes: [
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
      'unsafe_crossing_or_detour',
    ],
    officialRequirement:
      'DULT coordinates urban pedestrian planning and accessibility design guidance across Karnataka urban corridors in coordination with municipal corporations.',
    explanatoryTip:
      'Use DULT pedestrian references for urban design background while routing day-to-day footpath clearance complaints to the local municipality.',
    maintainerNote: 'Verified official .gov.in portal; marked partial as enforcement stays with ULBs.',
    limitationNotice: 'DULT does not replace local municipal ward enforcement or maintenance.',
  },
  {
    id: 'FPR-KA-IPGR-014',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Karnataka Janaspandana / iPGRS Unified Grievance Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Karnataka',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Karnataka Integrated Public Grievance Redressal System (iPGRS)',
      issuingAuthority: 'Government of Karnataka',
      jurisdiction: 'Karnataka · State Departments & ULB Escalation',
      url: 'https://ipgrs.karnataka.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['repeat_obstruction_followup', 'unsafe_crossing_or_detour'],
    officialRequirement:
      'iPGRS / Janaspandana routes citizen grievances across Karnataka state departments, PWD roads, and urban local bodies with acknowledgement tracking.',
    explanatoryTip:
      'Select the exact municipal corporation or Karnataka PWD division matching your observed road corridor.',
    maintainerNote: 'Official Karnataka iPGRS URL verified.',
    limitationNotice: 'Does not auto-determine whether a street belongs to BBMP, BDA, or PWD.',
  },
  {
    id: 'FPR-DL-MCD-015',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Municipal Corporation of Delhi (MCD) Citizen Portal',
    authorityLevel: 'municipal',
    category: 'encroachment_reporting',
    jurisdiction: {
      scope: 'municipal',
      state: 'Delhi',
      district: 'New Delhi',
      municipality: 'Municipal Corporation of Delhi (MCD)',
    },
    source: {
      title: 'MCD Official Citizen Services Portal',
      issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
      jurisdiction: 'Delhi · MCD Municipal Zones & Wards',
      url: 'https://mcdonline.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'encroachment_sop',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'vending_or_temporary_work_spill',
      'broken_footpath_missing_link',
    ],
    officialRequirement:
      'MCD handles colony and municipal street maintenance and encroachment complaints within MCD zones; major arterial roads in Delhi may fall under Delhi PWD or NDMC.',
    explanatoryTip:
      'Verify whether the footpath is on an MCD lane, NDMC area, DDA land, or Delhi PWD arterial road before filing.',
    maintainerNote: 'Verified .nic.in portal; marked partial due to multi-agency road split in Delhi.',
    limitationNotice: 'Does not apply to NDMC, Delhi Cantonment, or Delhi PWD arterial stretches.',
  },
  {
    id: 'FPR-DL-PGMS-016',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi Public Grievance Monitoring System (PGMS)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'GNCTD Public Grievance Monitoring System (PGMS)',
      issuingAuthority: 'Government of NCT of Delhi',
      jurisdiction: 'Delhi · State Departments & Delhi PWD',
      url: 'https://pgms.delhi.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'missing_broken_curb_ramp',
      'unsafe_crossing_or_detour',
      'repeat_obstruction_followup',
    ],
    officialRequirement:
      'PGMS routes public grievances across GNCTD departments, including Delhi Public Works Department (PWD) arterial roads and pedestrian subways/footpaths.',
    explanatoryTip:
      'Choose Delhi PWD on PGMS when the blocked footpath runs along a Delhi PWD arterial road rather than an MCD colony lane.',
    maintainerNote: 'Official GNCTD PGMS URL verified.',
    limitationNotice: 'External portal submission required; no live status sync with Civic Help Setu.',
  },
  {
    id: 'FPR-UP-JANS-017',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Uttar Pradesh Jansunwai (IGRS) Grievance Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Jansunwai / Samadhan — Integrated Grievance Redressal System, UP',
      issuingAuthority: 'Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh · Municipal Bodies, Nagar Nigam & UP PWD',
      url: 'https://jansunwai.up.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'broken_footpath_missing_link',
      'repeat_obstruction_followup',
    ],
    officialRequirement:
      'Jansunwai (IGRS) provides unified complaint registration and tracking across UP urban local bodies (Nagar Nigam / Nagar Palika), district offices, and UP PWD.',
    explanatoryTip:
      'Select the exact municipal Nagar Nigam or district PWD division matching the street location and keep your registration slip privately.',
    maintainerNote: 'Official .nic.in portal verified; publication date unavailable.',
    limitationNotice: 'Does not replace city-specific emergency control rooms.',
  },
  {
    id: 'FPR-WB-STAT-018',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'West Bengal State Government Official Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'West Bengal',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Egiye Bangla — Government of West Bengal Official Portal',
      issuingAuthority: 'Government of West Bengal',
      jurisdiction: 'West Bengal · State Urban Development & PWD Directory',
      url: 'https://wb.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: ['blocked_footpath_encroachment', 'repeat_obstruction_followup'],
    officialRequirement:
      'Provides official navigation to West Bengal Urban Development & Municipal Affairs and PWD portals; local footpath complaints must be verified on the specific municipality portal.',
    explanatoryTip:
      'Use wb.gov.in to confirm the official municipal or PWD link rather than relying on unverified third-party directories.',
    maintainerNote: 'Marked partial until direct municipal footpath portal URLs for West Bengal ULBs are added and verified.',
    limitationNotice: 'No direct local complaint form is verified at this root state link.',
  },
  {
    id: 'FPR-IN-DIST-019',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'District PWD / Collectorate Road Directory (Unavailable Locally)',
    authorityLevel: 'district',
    category: 'district_coordination',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'District-level directory not bundled',
      municipality: null,
    },
    source: {
      title: 'District Road & PWD Executive Engineer Directory (Not Connected)',
      issuingAuthority: 'District Collectorate / District PWD Division',
      jurisdiction: 'District-level road custodians across States & UTs',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'missing',
    freshnessTier: 'grievance_helpline',
    supportedIssueTypes: [
      'broken_footpath_missing_link',
      'unsafe_crossing_or_detour',
      'repeat_obstruction_followup',
    ],
    officialRequirement:
      'District PWD divisions and District Magistrates oversee inter-municipal or district-road footpath segments where municipal limits do not apply.',
    explanatoryTip:
      'Use your State portal above to locate the verified District Collectorate or PWD division directory for your district.',
    maintainerNote:
      'Intentionally marked missing with url: null until a verified district directory feed is onboarded. Never invent district phone numbers.',
    limitationNotice: 'District phonebooks and email directories are unavailable in this release.',
  },
  {
    id: 'FPR-IN-INST-020',
    schemaVersion: FOOTPATH_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Institutional Campus, Cantonment & Industrial Estate Walkways',
    authorityLevel: 'institutional',
    category: 'institutional_boundary',
    jurisdiction: {
      scope: 'institutional',
      state: 'All-India / Central',
      district: null,
      municipality: 'Campus / Estate Facilities Office',
    },
    source: {
      title: 'Institutional Estate & Campus Pedestrian Access Governance Boundary',
      issuingAuthority: 'Owning University, Hospital, Cantonment, or Industrial Estate Authority',
      jurisdiction: 'Internal campus, railway station precinct, or private estate walkways',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'encroachment_sop',
    supportedIssueTypes: [
      'blocked_footpath_encroachment',
      'missing_broken_curb_ramp',
      'tactile_paving_discontinuity',
    ],
    officialRequirement:
      'Internal walkways inside universities, hospitals, industrial estates, cantonment boards, or gated complexes are maintained by their estate or facilities office unless officially handed over to the municipality.',
    explanatoryTip:
      'Ask the campus facilities office or institutional accessibility coordinator to inspect internal walkways rather than filing on a city street portal.',
    maintainerNote:
      'Explicit institutional boundary record; individual campus contact URLs are not enumerated centrally.',
    limitationNotice:
      'Municipal complaint channels generally cannot enforce works on unhanded-over internal institutional paths.',
  },
]);

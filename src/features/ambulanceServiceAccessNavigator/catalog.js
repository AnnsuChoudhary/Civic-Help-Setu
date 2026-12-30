/**
 * @file catalog.js
 * @description Source-first jurisdiction catalog, official references,
 * multi-level (central/state/district/local-body) routing rules, status
 * explanations, document checklists, escalation ladder, glossary, and
 * transparent data-quality edge cases for Ambulance Service Access, Referral
 * Transfer and Complaint Navigator (#6933).
 */

import { RULE_VERSION } from './schema.js';

export const GUIDE_META = {
  id: 'ambulance-service-referral-complaint-navigator',
  issueRef: '#6933',
  routePath: '/learn/ambulance-service-referral-complaint-navigator',
  ruleVersion: RULE_VERSION,
  lastReviewed: '2026-12-30',
  scopeDisclaimer:
    'Informational and navigation aid only. Civic Help Setu does not dispatch ambulances, verify availability, arrange hospital beds, accept or resolve official complaints, offer legal determinations, or guarantee any service outcome.',
  emergencyWarning:
    'Not an emergency dispatch system. In an immediate life-threatening emergency, call 112 (ERSS) or 108 / 102 (where active in your state) right away, or proceed to the nearest emergency department. Do not wait to complete this guide.',
};

export const OFFICIAL_SOURCES = [
  {
    id: 'src-erss-112',
    title: 'Emergency Response Support System (ERSS — 112)',
    authority: 'Ministry of Home Affairs (MHA), Government of India',
    level: 'central',
    geography: 'All India (integrated across Police, Fire, and Health)',
    url: 'https://112.gov.in/',
    lastVerifiedDate: '2026-12-28',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Unified pan-India emergency number (112) and companion portal for multi-agency emergency dispatch, including medical emergency routing where integrated with state 108/ambulance desks.',
  },
  {
    id: 'src-nhm-nas',
    title: 'National Health Mission (NHM) — National Ambulance Service & JSSK',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Government of India',
    level: 'central',
    geography: 'All India (operational guidelines adopted by States/UTs)',
    url: 'https://nhm.gov.in/',
    lastVerifiedDate: '2026-12-20',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Central operational framework for 108 emergency response, 102 maternal/newborn transport under Janani Shishu Suraksha Karyakram (JSSK), and inter-facility referral transport funding.',
  },
  {
    id: 'src-clinical-establishments',
    title: 'Clinical Establishments (Registration & Regulation) Act Portal',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Government of India',
    level: 'central',
    geography: 'States/UTs that have adopted the Central Act (check state-specific law)',
    url: 'https://clinicalestablishments.mohfw.gov.in/',
    lastVerifiedDate: '2026-11-18',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Standards and emergency stabilisation framework for registered clinical establishments. Several states operate under separate state Clinical Establishments Acts.',
  },
  {
    id: 'src-morth-good-samaritan',
    title: 'Road Safety & Good Samaritan Emergency Guidelines',
    authority: 'Ministry of Road Transport & Highways (MoRTH), Government of India',
    level: 'central',
    geography: 'All India',
    url: 'https://morth.gov.in/',
    lastVerifiedDate: '2026-11-10',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Central portal covering road accident emergency assistance frameworks and Good Samaritan protections when helping injured persons reach hospital care.',
  },
  {
    id: 'src-cpgrams',
    title: 'CPGRAMS — Centralised Public Grievance Redress & Monitoring System',
    authority: 'DARPG, Government of India',
    level: 'central',
    geography: 'Central Ministries & linked State/UT grievance cells',
    url: 'https://pgportal.gov.in/',
    lastVerifiedDate: '2026-12-22',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official escalation portal for unresolved administrative complaints regarding centrally funded programmes, or forwarded to the concerned State Health Department.',
  },
  {
    id: 'src-ejagriti',
    title: 'e-Jagriti — Consumer Commission Filing Portal',
    authority: 'Department of Consumer Affairs, Government of India',
    level: 'central',
    geography: 'All India (District / State / National Commissions)',
    url: 'https://e-jagriti.gov.in/',
    lastVerifiedDate: '2026-12-15',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official filing portal for deficiency-of-service or overcharging disputes against paid/private ambulance operators or commercial hospitals (distinct from free public NHM fleets).',
  },
  {
    id: 'src-umang',
    title: 'UMANG — Unified Mobile Application for New-age Governance',
    authority: 'MeitY / Digital India, Government of India',
    level: 'central',
    geography: 'All India (selected central & state services)',
    url: 'https://web.umang.gov.in/',
    lastVerifiedDate: '2026-12-12',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Cross-platform access gateway to selected health, grievance, and citizen services linked by participating states.',
  },
  {
    id: 'src-state-maharashtra',
    title: 'Maharashtra Emergency Medical Services (MEMS 108) & Public Health',
    authority: 'Public Health Department, Government of Maharashtra',
    level: 'state',
    geography: 'Maharashtra',
    url: 'https://www.maharashtra.gov.in/',
    lastVerifiedDate: '2026-12-18',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official state portal for Maharashtra health department notices, MEMS 108 ambulance governance, and district Civil Surgeon/DHO contacts.',
  },
  {
    id: 'src-state-delhi-cats',
    title: 'CATS — Centralised Accident & Trauma Services (Delhi)',
    authority: 'Department of Health & Family Welfare, GNCT of Delhi',
    level: 'state',
    geography: 'NCT of Delhi',
    url: 'https://cats.delhi.gov.in/',
    lastVerifiedDate: '2026-12-14',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official portal for Delhi CATS ambulance operations, coordination alongside ERSS 112, and ambulance service feedback/grievance channels.',
  },
  {
    id: 'src-state-delhi-health',
    title: 'Health & Family Welfare Department, GNCT of Delhi',
    authority: 'Government of NCT of Delhi',
    level: 'state',
    geography: 'NCT of Delhi',
    url: 'https://health.delhi.gov.in/',
    lastVerifiedDate: '2026-11-28',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Delhi state portal for hospital referral directives, Delhi Nursing Home/Clinical registration rules, and public hospital grievances.',
  },
  {
    id: 'src-state-karnataka',
    title: 'Karnataka Health & Family Welfare (108 Arogya Kavacha)',
    authority: 'Department of Health & Family Welfare, Government of Karnataka',
    level: 'state',
    geography: 'Karnataka',
    url: 'https://www.karnataka.gov.in/',
    lastVerifiedDate: '2026-12-10',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'State portal linking Karnataka 108 Arogya Kavacha, 104 health helpline, district health offices (DHO), and municipal corporation clinics.',
  },
  {
    id: 'src-state-tamilnadu',
    title: 'Tamil Nadu Health Systems Project & Health Department (108)',
    authority: 'Health & Family Welfare Department, Government of Tamil Nadu',
    level: 'state',
    geography: 'Tamil Nadu',
    url: 'https://tnhealth.tn.gov.in/',
    lastVerifiedDate: '2026-12-08',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official Tamil Nadu health portal governing 108 emergency ambulances, neonatal/maternal transport, and District Deputy Director of Health Services (DDHS) escalation.',
  },
  {
    id: 'src-state-kerala',
    title: 'Government of Kerala Health & KANIV-108 Ambulance Framework',
    authority: 'Health & Family Welfare Department / KMSCL, Government of Kerala',
    level: 'state',
    geography: 'Kerala',
    url: 'https://kerala.gov.in/',
    lastVerifiedDate: '2026-12-05',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official Kerala portal covering KANIV-108 emergency network, District Medical Officer (DMO) supervision, and local self-government (LSGD) primary care coordination.',
  },
  {
    id: 'src-state-up-stale',
    title: 'Uttar Pradesh Health Department & 108/102 Ambulance Framework',
    authority: 'Department of Medical Health & Family Welfare, Government of Uttar Pradesh',
    level: 'state',
    geography: 'Uttar Pradesh',
    url: 'https://up.gov.in/',
    lastVerifiedDate: '2026-04-12',
    ruleVersion: '2026.04.1',
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official UP portal reference for 108 emergency, 102 maternal/infant transport, and CMO district oversight. Intentionally flagged stale (>180 days) until operator tender & referral circulars are re-verified.',
  },
  {
    id: 'src-state-telangana',
    title: 'Telangana Health & Family Welfare (108 Emergency Services)',
    authority: 'Department of Health, Medical & Family Welfare, Government of Telangana',
    level: 'state',
    geography: 'Telangana',
    url: 'https://telangana.gov.in/',
    lastVerifiedDate: '2026-12-02',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'State portal covering Telangana 108 emergency services, 102 Amma Vodi maternal transport, and District Medical & Health Officer (DMHO) grievance routing.',
  },
  {
    id: 'src-state-andhra',
    title: 'Andhra Pradesh Health Department (108 & Referral Transport)',
    authority: 'Health, Medical & Family Welfare Department, Government of Andhra Pradesh',
    level: 'state',
    geography: 'Andhra Pradesh',
    url: 'https://ap.gov.in/',
    lastVerifiedDate: '2026-09-10',
    ruleVersion: '2026.09.1',
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'State portal for AP 108 emergency response, 104 mobile clinics, and district hospital referral supervision. Marked aging (>90 days) for periodic review.',
  },
  {
    id: 'src-state-odisha',
    title: 'Odisha Health & Family Welfare (108 & 102 Janani Express)',
    authority: 'Health & Family Welfare Department, Government of Odisha',
    level: 'state',
    geography: 'Odisha',
    url: 'https://odisha.gov.in/',
    lastVerifiedDate: '2026-11-26',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official Odisha portal covering 108 emergency ambulance, 102 Janani Express maternal/neonatal transport, and CDM&PHO district referral oversight.',
  },
  {
    id: 'src-state-wb',
    title: 'West Bengal Health & Family Welfare (102 Nishchay Yan / 108)',
    authority: 'Health & Family Welfare Department, Government of West Bengal',
    level: 'state',
    geography: 'West Bengal',
    url: 'https://wb.gov.in/',
    lastVerifiedDate: '2026-11-22',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official West Bengal portal for Nishchay Yan (102) maternal transport, 108 emergency services, and CMOH/BMOH referral desk oversight.',
  },
  {
    id: 'src-state-assam',
    title: 'Assam Health & Family Welfare (108 Mrityunjoy / 102 Adarani)',
    authority: 'Health & Family Welfare Department, Government of Assam',
    level: 'state',
    geography: 'Assam',
    url: 'https://assam.gov.in/',
    lastVerifiedDate: '2026-11-15',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'State portal for Assam Mrityunjoy 108 emergency ambulances, Adarani 102 drop-back transport, and riverine/remote district referral notes.',
  },
  {
    id: 'src-state-gujarat',
    title: 'Gujarat Health & Family Welfare (108 Emergency & Khilkhilat)',
    authority: 'Health & Family Welfare Department, Government of Gujarat',
    level: 'state',
    geography: 'Gujarat',
    url: 'https://gujarat.gov.in/',
    lastVerifiedDate: '2026-11-20',
    ruleVersion: RULE_VERSION,
    dataKind: 'official_reference',
    status: 'active',
    summary:
      'Official Gujarat portal covering 108 emergency response, Khilkhilat maternal/newborn drop-back service, and Chief District Health Officer (CDHO) oversight.',
  },
  // Transparent illustrative edge-case records (explicitly labeled, never real portals)
  {
    id: 'src-edge-conflicting-dual',
    title: 'Illustrative Case: Conflicting 108 vs 112 Dispatch Numbers During Transition',
    authority: 'State Control Room Transition Example (Illustrative Only)',
    level: 'state',
    geography: 'Example — Dual-Operator Transition District',
    url: 'https://112.gov.in/',
    lastVerifiedDate: '2026-09-01',
    ruleVersion: '2026.09.0-example',
    dataKind: 'illustrative_edge_case',
    status: 'conflicting',
    summary:
      'Illustrative conflict: when older hospital posters display a discontinued 10-digit ambulance number while the state integrates into 112/108, confirm the active number on the official state health portal or dial 112 first.',
  },
  {
    id: 'src-edge-legacy-http',
    title: 'Illustrative Case: Unavailable Non-HTTPS Municipal Transport Notice',
    authority: 'Local Body Transport Cell Example (Illustrative Only)',
    level: 'local_body',
    geography: 'Example — Municipal Ward Notice',
    url: 'http://legacy-ambulance-example.invalid/tariff',
    lastVerifiedDate: null,
    ruleVersion: 'unverified',
    dataKind: 'illustrative_edge_case',
    status: 'unavailable',
    summary:
      'Demonstrates safe handling when a local-body page is unavailable or uses insecure HTTP: no clickable link is rendered, and residents are directed to the District CMO/Municipal Health Officer desk.',
  },
  {
    id: 'src-edge-superseded-tariff',
    title: 'Illustrative Case: Superseded Local Private Ambulance Tariff Circular',
    authority: 'District Transport/Health Authority Example (Illustrative Only)',
    level: 'district',
    geography: 'Example — District Tariff Revision',
    url: 'https://nhm.gov.in/',
    lastVerifiedDate: '2025-12-10',
    ruleVersion: '2025.12.0-superseded',
    dataKind: 'illustrative_edge_case',
    status: 'superseded',
    summary:
      'Demonstrates how superseded per-kilometre rate caps are flagged rather than treated as current law. Always ask for the latest signed District Collector/RTO tariff order.',
  },
];

export const STATE_PROFILES = [
  {
    id: 'maharashtra',
    name: 'Maharashtra',
    emergencyNumbers: '112 / 108 (MEMS)',
    maternalNumber: '102 (JSSK / State referral)',
    stateOperatorLabel: 'Maharashtra Emergency Medical Services (MEMS 108) — Public Health Dept',
    districtAuthority: 'District Civil Surgeon / District Health Officer (DHO)',
    localBodyNote:
      'Major municipal corporations (e.g., BMC, PMC, NMC) also operate separate urban health posts and municipal hospital transfer fleets; verify which fleet handled the call.',
    clinicalLawNote: 'Verify whether facility falls under Maharashtra Nursing Homes Registration Act or municipal health licensing.',
    primarySourceId: 'src-state-maharashtra',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'delhi',
    name: 'NCT of Delhi',
    emergencyNumbers: '112 (ERSS) / CATS Ambulance',
    maternalNumber: '102 / Hospital JSSK desk',
    stateOperatorLabel: 'Centralised Accident & Trauma Services (CATS) — GNCT of Delhi',
    districtAuthority: 'Chief District Medical Officer (CDMO) & Hospital Medical Superintendent',
    localBodyNote:
      'Delhi has overlapping agencies (GNCT Delhi CATS, MCD hospitals, NDMC, Delhi Cantonment, and Central Govt hospitals like AIIMS/Safdarjung/RML). Match the complaint to the owning agency.',
    clinicalLawNote: 'Check Delhi Nursing Home Registration Act / Clinical Establishments status for private ambulance/hospital billing disputes.',
    primarySourceId: 'src-state-delhi-cats',
    secondarySourceIds: ['src-state-delhi-health', 'src-erss-112'],
    dataGapNote: 'Multi-agency overlap is common in NCT of Delhi; verify whether the ambulance belonged to CATS, a Central Govt hospital, MCD, or a private operator.',
  },
  {
    id: 'karnataka',
    name: 'Karnataka',
    emergencyNumbers: '112 / 108 (Arogya Kavacha)',
    maternalNumber: '102 / 104 Aarogya Sahayavani',
    stateOperatorLabel: '108 Arogya Kavacha — Health & Family Welfare Dept, Karnataka',
    districtAuthority: 'District Health & Family Welfare Officer (DHO) / District Surgeon',
    localBodyNote:
      'In Bengaluru and other city corporations, municipal PHCs/ward clinics coordinate alongside state 108 and government tertiary hospital referral desks.',
    clinicalLawNote: 'Karnataka Private Medical Establishments (KPME) Act governs private clinical establishments and grievance committees.',
    primarySourceId: 'src-state-karnataka',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'tamilnadu',
    name: 'Tamil Nadu',
    emergencyNumbers: '112 / 108 (TNHSP)',
    maternalNumber: '102 (JSSK maternal/neonatal)',
    stateOperatorLabel: 'Tamil Nadu Health Systems Project (TNHSP) — 108 Ambulance Network',
    districtAuthority: 'Deputy Director of Health Services (DDHS) / Dean of Govt Medical College',
    localBodyNote:
      'Urban local bodies (e.g., GCC, municipal corporations) maintain urban health centres while 108 runs under state TNHSP control room oversight.',
    clinicalLawNote: 'Tamil Nadu Clinical Establishments (Regulation) Act applies to registered private facilities.',
    primarySourceId: 'src-state-tamilnadu',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'kerala',
    name: 'Kerala',
    emergencyNumbers: '112 / 108 (KANIV-108)',
    maternalNumber: '102 / JSSK referral desk at Taluk/District Hospital',
    stateOperatorLabel: 'KANIV-108 — KMSCL / Health & Family Welfare Dept, Kerala',
    districtAuthority: 'District Medical Officer (DMO) — Health',
    localBodyNote:
      'Kerala Local Self-Government Institutions (LSGIs — Panchayats, Municipalities, Corporations) closely support FHCs/PHCs; note that KANIV-108 dispatch itself is state-managed.',
    clinicalLawNote: 'Kerala Clinical Establishments (Registration and Regulation) Act governs private facility standards.',
    primarySourceId: 'src-state-kerala',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'uttar_pradesh',
    name: 'Uttar Pradesh',
    emergencyNumbers: '112 / 108 (NAS)',
    maternalNumber: '102 (National Ambulance Service)',
    stateOperatorLabel: 'UP NHM — 108 Emergency & 102 Maternal/Infant Ambulance Services',
    districtAuthority: 'Chief Medical Officer (CMO) & Chief Medical Superintendent (CMS)',
    localBodyNote:
      'Rural CHC/PHC referrals rely heavily on ASHA/ANM coordination and written referral slips before transfer to District Hospital or Medical College.',
    clinicalLawNote: 'Verify current state Clinical Establishments registration notices directly with the CMO office.',
    primarySourceId: 'src-state-up-stale',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: 'State source record is older than 180 days (stale). Confirm current operator grievance email/toll-free details with the District CMO office.',
  },
  {
    id: 'telangana',
    name: 'Telangana',
    emergencyNumbers: '112 / 108',
    maternalNumber: '102 (Amma Vodi maternal transport)',
    stateOperatorLabel: 'Commissioner of Health & Family Welfare — 108/102 Services',
    districtAuthority: 'District Medical & Health Officer (DMHO)',
    localBodyNote:
      'Urban PHCs/Basti Dawakhanas in GHMC/municipalities coordinate non-emergency referrals; emergency dispatch routes via state 108/112 control rooms.',
    clinicalLawNote: 'Verify state Clinical Establishments registration & District Registering Authority contacts.',
    primarySourceId: 'src-state-telangana',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'andhra_pradesh',
    name: 'Andhra Pradesh',
    emergencyNumbers: '112 / 108',
    maternalNumber: '102 / 104 health service link',
    stateOperatorLabel: 'Health, Medical & Family Welfare Dept — 108 Emergency Network',
    districtAuthority: 'District Medical & Health Officer (DMHO) / District Coordinator of Hospital Services',
    localBodyNote:
      'Verify whether maternal drop-back or rural referral is scheduled through the PHC/CHC medical officer or state 108/102 call centre.',
    clinicalLawNote: 'Check active state Clinical Establishments / District Registering Authority rules.',
    primarySourceId: 'src-state-andhra',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: 'Source record is aging (>90 days). Cross-check current operator hotline details on ap.gov.in.',
  },
  {
    id: 'odisha',
    name: 'Odisha',
    emergencyNumbers: '112 / 108',
    maternalNumber: '102 (Janani Express)',
    stateOperatorLabel: 'NHM Odisha — 108 Emergency & 102 Janani Express',
    districtAuthority: 'Chief District Medical & Public Health Officer (CDM&PHO)',
    localBodyNote:
      'In tribal/remote blocks, verify boat/feeder-vehicle linkages and written CHC-to-DHH referral slips under state NHM provisions.',
    clinicalLawNote: 'Verify Odisha Clinical Establishments registration rules for private ambulance/hospital disputes.',
    primarySourceId: 'src-state-odisha',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'west_bengal',
    name: 'West Bengal',
    emergencyNumbers: '112 / 108',
    maternalNumber: '102 (Nishchay Yan)',
    stateOperatorLabel: 'Health & Family Welfare Dept — Nishchay Yan (102) & 108 Services',
    districtAuthority: 'Chief Medical Officer of Health (CMOH) / Block MOH (BMOH)',
    localBodyNote:
      'Rural maternity referrals often coordinate via ASHA/ANM and local Panchayat/Block PHC desks; municipal corporations handle local health wards.',
    clinicalLawNote: 'West Bengal Clinical Establishments (Registration, Regulation and Transparency) Act applies to covered private establishments.',
    primarySourceId: 'src-state-wb',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'assam',
    name: 'Assam',
    emergencyNumbers: '112 / 108 (Mrityunjoy)',
    maternalNumber: '102 (Adarani drop-back)',
    stateOperatorLabel: 'NHM Assam — Mrityunjoy 108 & Adarani 102',
    districtAuthority: 'Joint Director of Health Services (JDHS)',
    localBodyNote:
      'Char/riverine and hill districts may use boat ambulances or NHM feeder transport; confirm local pickup handover points with the Block PHC.',
    clinicalLawNote: 'Check whether the Central Clinical Establishments Act or state rules cover the facility.',
    primarySourceId: 'src-state-assam',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'gujarat',
    name: 'Gujarat',
    emergencyNumbers: '112 / 108',
    maternalNumber: 'Khilkhilat / 102 JSSK maternal drop-back',
    stateOperatorLabel: 'Health & Family Welfare Dept, Gujarat — 108 & Khilkhilat',
    districtAuthority: 'Chief District Health Officer (CDHO) / Civil Surgeon',
    localBodyNote:
      'Municipal corporations (AMC, SMC, VMC, RMC) manage Urban Health Centres alongside state 108 dispatch.',
    clinicalLawNote: 'Verify Gujarat Clinical Establishments / local body registration status for private disputes.',
    primarySourceId: 'src-state-gujarat',
    secondarySourceIds: ['src-erss-112', 'src-nhm-nas'],
    dataGapNote: '',
  },
  {
    id: 'other_india',
    name: 'Other State / Union Territory (Generic Fallback)',
    emergencyNumbers: '112 (ERSS) / 108 (confirm locally)',
    maternalNumber: '102 (confirm state JSSK scheme name)',
    stateOperatorLabel: 'State/UT Health Department & NHM State Programme Management Unit (SPMU)',
    districtAuthority: 'District CMO / CMHO / Civil Surgeon / District Collector Control Room',
    localBodyNote:
      'Local-body fleets, boat ambulances, and fee waivers vary significantly in smaller states and UTs. Verify on your State/UT official .gov.in portal.',
    clinicalLawNote: 'Confirm whether your State/UT adopted the Central Clinical Establishments Act or enacted a state law.',
    primarySourceId: 'src-nhm-nas',
    secondarySourceIds: ['src-erss-112', 'src-cpgrams'],
    dataGapNote:
      'Incomplete state-specific coverage: using the national fallback profile. Confirm local ambulance numbers, operator name, and tariff rules from your official State/UT .gov.in portal.',
  },
];

export const SERVICE_TIER_OPTIONS = [
  {
    id: 'emergency_108_112',
    label: 'Public Emergency Ambulance (108 / 112)',
    description: 'Free/publicly funded emergency response for acute illness, trauma, or accidents.',
  },
  {
    id: 'maternal_infant_102',
    label: 'Maternal / Newborn Transport (102 / JSSK)',
    description: 'Scheduled or urgent transport for pregnant women and sick infants up to 1 year (state JSSK rules).',
  },
  {
    id: 'inter_facility_referral',
    label: 'Inter-Facility Referral Transfer',
    description: 'Transfer between PHC/CHC/Sub-District Hospital and District Hospital/Medical College.',
  },
  {
    id: 'private_or_paid',
    label: 'Private / Paid / Hospital Ambulance',
    description: 'Commercial or private-hospital ambulance involving fare, tariff, or billing disputes.',
  },
  {
    id: 'municipal_fleet',
    label: 'Municipal / Local-Body / Hearse / Non-Emergency Van',
    description: 'City corporation, Panchayat, or special-purpose local transport fleets.',
  },
];

export const ISSUE_TYPE_OPTIONS = [
  {
    id: 'no_dispatch_or_delay',
    label: 'No Dispatch, Busy Line, or Long Delay',
    guidance: 'Record the call time, waiting duration, and alternative action taken (without saving personal phone numbers in shared drafts).',
  },
  {
    id: 'refusal_or_denial',
    label: 'Refusal of Pickup, Emergency Care, or JSSK Free Transport',
    guidance: 'Ask for the written reason or note the facility desk/shift time; check state emergency stabilisation and JSSK rules.',
  },
  {
    id: 'referral_transfer_gap',
    label: 'Referral Transfer Breakdown (No Slip / No Bed Handover / No Oxygen)',
    guidance: 'Request a signed referral slip stating clinical reason, receiving hospital, and whether stabilization/transfer ambulance was arranged.',
  },
  {
    id: 'overcharging_or_cash_demand',
    label: 'Overcharging, Illegal Cash Demand, or Missing Receipt',
    guidance: 'Free public 108/102 fleets generally prohibit out-of-pocket charges; for private ambulances, keep the itemised bill and check District RTO/health tariff notices.',
  },
  {
    id: 'staff_conduct_or_equipment',
    label: 'Equipment Failure, Oxygen/Monitor Missing, or Misconduct',
    guidance: 'Note vehicle type (BLS/ALS/PTV), shift time, and missing critical item factually for operator audit.',
  },
  {
    id: 'wrong_drop_or_routing',
    label: 'Dropped at Wrong / Private Hospital Without Informed Consent',
    guidance: 'Document the destination discrepancy, whether a government hospital was requested, and obtain discharge/admission timestamps.',
  },
];

export const LOCAL_CONTEXT_OPTIONS = [
  {
    id: 'rural_phc_chc',
    label: 'Rural Area / Sub-Centre / PHC / CHC',
    authorityNote: 'Coordinate first with the Block Medical Officer (BMO/BMOH) and ASHA/ANM referral desk.',
  },
  {
    id: 'district_hospital',
    label: 'District Hospital / Sub-District Hospital / Medical College',
    authorityNote: 'Use the Hospital Medical Superintendent / RMO / Emergency Casualty Desk and District CMO.',
  },
  {
    id: 'urban_municipal',
    label: 'Urban Ward / Municipal Corporation / UPHC',
    authorityNote: 'Confirm whether the fleet belongs to the state 108 operator or the Municipal Corporation Health Department.',
  },
  {
    id: 'private_hospital',
    label: 'Private Hospital / Nursing Home / Commercial Ambulance',
    authorityNote: 'District Registering Authority (Clinical Establishments) and Consumer Commission (e-Jagriti) handle paid-service disputes.',
  },
  {
    id: 'highway_or_transit',
    label: 'National / State Highway or Inter-State Border',
    authorityNote: 'Dial 112 (ERSS) for GPS/corridor coordination across district/state boundaries and highway patrol/toll ambulances.',
  },
];

export const STATUS_EXPLANATIONS = [
  {
    id: 'call_queued_unassigned',
    title: 'Call Logged — No Vehicle Assigned Yet',
    meaning:
      'The control room registered an emergency request, but no nearby ambulance is free or assigned yet. This does not confirm arrival.',
    nextSafeStep:
      'If life-threatening, do not wait silently: ask for ETA, inform 112 (ERSS), or arrange safe immediate transport to the nearest emergency department.',
    whoControls: 'State/UT Dispatch Control Room (108 / 112 / CATS)',
  },
  {
    id: 'referred_without_ambulance',
    title: 'Referred Out — No Public Transfer Vehicle Available',
    meaning:
      'The hospital doctor advised higher-centre care, but no hospital/108 transfer ambulance is immediately stationed at the facility.',
    nextSafeStep:
      'Politely request a written referral slip naming the receiving facility and clinical urgency, and ask the duty Medical Officer/RMO to call the district referral control room directly.',
    whoControls: 'Referring Facility Duty MO / District Referral Desk',
  },
  {
    id: 'receiving_hospital_unconfirmed',
    title: 'Transfer Initiated — Receiving Hospital Handover Unconfirmed',
    meaning:
      'A patient is being moved before the destination facility confirms bed/ICU/specialist readiness ("zero-handover" gap).',
    nextSafeStep:
      'Ask the referring nurse/MO to document pre-transfer stabilization and receiving-desk notification on the referral summary so emergency triage proceeds faster.',
    whoControls: 'Referring & Receiving Hospital Casualty Desks / District CMO',
  },
  {
    id: 'private_bill_dispute',
    title: 'Paid Ambulance Bill / Cash Demand Under Dispute',
    meaning:
      'A payment was demanded on a free public service (108/102), or a private ambulance billed without an itemised receipt or notified rate chart.',
    nextSafeStep:
      'Keep only factual receipts (avoid storing personal IDs in public tools). Report public-fleet cash demands to the District CMO/State NHM; report private overcharging to the District RTO/Registering Authority or e-Jagriti.',
    whoControls: 'State NHM / District CMO (public) or RTO / Consumer Commission (private)',
  },
  {
    id: 'grievance_pending_no_ack',
    title: 'Complaint Submitted — No Written Acknowledgement or Ticket',
    meaning:
      'A verbal complaint was made at a hospital desk or call centre without a tracked grievance ID or expected response window.',
    nextSafeStep:
      'Re-file a concise written summary (date, facility, issue type, no unnecessary personal IDs) with the District CMO/Medical Superintendent or state portal/CPGRAMS to create an auditable record.',
    whoControls: 'District Grievance Officer / State Health Department / CPGRAMS',
  },
  {
    id: 'closed_unsatisfactory',
    title: 'Ticket Marked Closed Without Resolution or Explanation',
    meaning:
      'An operator or facility closed a grievance record without addressing the core failure or sharing the corrective action taken.',
    nextSafeStep:
      'Escalate one tier up (District CMO → State NHM SPMU → State Grievance Portal / CPGRAMS) referencing the prior closure date and unresolved point.',
    whoControls: 'State NHM Appellate Authority / State Health Secretary / Ombudsman',
  },
];

export const DOCUMENT_CHECKLIST = [
  {
    id: 'doc-timeline',
    label: 'Factual event timeline (date, approximate call/arrival time, waiting window)',
    category: 'evidence',
    requiredFor: 'All complaint and delay escalations',
  },
  {
    id: 'doc-facility-role',
    label: 'Name/type of facility or fleet (e.g., CHC, District Hospital, 108/102, CATS, Municipal, Private)',
    category: 'routing',
    requiredFor: 'Matching the correct Central/State/District/Local-body authority',
  },
  {
    id: 'doc-referral-slip',
    label: 'Signed referral slip / transfer summary (clinical reason, stabilization note, destination)',
    category: 'referral',
    requiredFor: 'Inter-facility transfer breakdowns & bed-refusal complaints',
  },
  {
    id: 'doc-payment-receipt',
    label: 'Printed bill / receipt / rate chart photo (if money was demanded or charged)',
    category: 'billing',
    requiredFor: 'Public cash-demand complaints & private ambulance overcharging',
  },
  {
    id: 'doc-prior-ticket',
    label: 'Prior complaint date & official channel used (keep reference numbers out of public drafts)',
    category: 'escalation',
    requiredFor: 'Tier 2–4 escalation to CMO, State NHM, or CPGRAMS',
  },
  {
    id: 'doc-privacy-check',
    label: 'Privacy scrub completed (remove Aadhaar, phone numbers, diagnoses, and vehicle IDs before public posting)',
    category: 'privacy',
    requiredFor: 'Safe sharing, correction reports, and public issue filings',
  },
];

export const ESCALATION_LADDER = [
  {
    tier: 1,
    level: 'local_body',
    title: 'Facility Desk / Fleet Operator Supervisor / Block MO',
    timeframe: 'Immediate (urgent care) / 24–72 hrs (service feedback)',
    role: 'First point for immediate stabilization, signed referral slips, shift supervisor escalation, and 108/102 call-centre service complaints.',
    sourceIds: ['src-erss-112', 'src-nhm-nas'],
  },
  {
    tier: 2,
    level: 'district',
    title: 'District CMO / CMHO / Civil Surgeon / District Registering Authority',
    timeframe: '3–7 working days (administrative review)',
    role: 'Oversees district referral transport audits, JSSK compliance, CHC/DH accountability, and private Clinical Establishment complaints (where applicable).',
    sourceIds: ['src-clinical-establishments', 'src-nhm-nas'],
  },
  {
    tier: 3,
    level: 'state',
    title: 'State NHM SPMU / State Health Department Grievance Portal',
    timeframe: '7–30 days (depends on state Citizen Charter)',
    role: 'Controls state-wide 108/102 vendor contracts, SLA penalties, response-time audits, and inter-district transfer policy.',
    sourceIds: ['src-nhm-nas'],
  },
  {
    tier: 4,
    level: 'central',
    title: 'CPGRAMS (Central/State-forwarded) or e-Jagriti (Paid Services)',
    timeframe: 'Statutory / portal timelines apply',
    role: 'Use CPGRAMS for unresolved administrative escalation on centrally supported programmes; use e-Jagriti Consumer Commissions for paid private ambulance deficiency/overcharging disputes.',
    sourceIds: ['src-cpgrams', 'src-ejagriti', 'src-morth-good-samaritan'],
  },
];

export const GLOSSARY_TERMS = [
  {
    term: 'ERSS (112)',
    definition: 'Emergency Response Support System — India’s single pan-India emergency helpline integrating Police, Fire, and Health emergency response.',
  },
  {
    term: 'NAS (108 / 102)',
    definition: 'National Ambulance Service under NHM. 108 typically serves general medical/trauma emergencies; 102 primarily supports pregnant women and sick infants (naming varies by state).',
  },
  {
    term: 'JSSK',
    definition: 'Janani Shishu Suraksha Karyakram — entitles pregnant women and sick infants (up to 1 year) to free transport between home and public health facilities and inter-facility referrals under NHM.',
  },
  {
    term: 'BLS / ALS Ambulance',
    definition: 'Basic Life Support (BLS) carries oxygen and basic emergency equipment; Advanced Life Support (ALS) adds cardiac monitoring/defibrillator and ventilator capability for critical transfers.',
  },
  {
    term: 'Inter-Facility Referral Slip',
    definition: 'A written note from the referring Medical Officer recording condition, pre-transfer stabilization given, reason for referral, and receiving hospital.',
  },
  {
    term: 'CMO / CMHO / DMO / DDHS',
    definition: 'District-level Chief Medical Officer titles vary by state (e.g., CMO in UP, CMHO in MP/RJ, DMO in Kerala, DDHS in Tamil Nadu, DHO/Civil Surgeon in Maharashtra/Karnataka).',
  },
  {
    term: 'Data Freshness States',
    definition: 'Fresh (≤90 days since last verification), Aging (91–180 days), Stale (>180 days), Conflicting, Unavailable, Superseded, or Unverified.',
  },
];

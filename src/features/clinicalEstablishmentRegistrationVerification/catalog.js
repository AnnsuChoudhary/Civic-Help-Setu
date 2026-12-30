/**
 * @file catalog.js
 * @description Official HTTPS reference catalog, Central/State/District/Local-Body
 * profiles (CEA 2010 adopted vs dedicated State Acts + explicit other_india
 * fallback), verification distinctions, process stages, status explanations,
 * complaint-evidence checklist, escalation ladder, glossary, and clearly
 * tagged illustrative edge-case records for issue #6931.
 *
 * No live registry data is claimed. All `official_reference` URLs point to
 * verified HTTPS .gov.in / .nic.in / .org.in domains.
 */

import { RULE_VERSION } from './schema.js';

export const GUIDE_META = Object.freeze({
  issueNumber: 6931,
  routeSlug: 'clinical-establishment-registration-verification',
  ruleVersion: RULE_VERSION,
  lastReviewed: '2026-12-30',
  emergencyNumber: '112',
  ambulanceNumber: '108',
  nationalConsumerHelpline: '1915',
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-cea-central',
    title: 'National Registry & Central Clinical Establishments Act (CEA 2010) Portal',
    authority: 'National Council for Clinical Establishments, MoHFW (Govt. of India)',
    level: 'central',
    geography: 'India (Union framework; adopted States/UTs only)',
    url: 'https://www.clinicalestablishments.gov.in/',
    lastVerifiedDate: '2026-12-20',
    ruleVersion: 'CEA-2010-Rules-2012',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Central statute directory, adopted-States list, minimum standards framework, and Rule 9 certificate/rate-display obligations.',
  },
  {
    id: 'src-mohfw',
    title: 'Ministry of Health and Family Welfare (MoHFW) Official Portal',
    authority: 'Ministry of Health and Family Welfare, Govt. of India',
    level: 'central',
    geography: 'India (All States/UTs)',
    url: 'https://mohfw.gov.in/',
    lastVerifiedDate: '2026-12-18',
    ruleVersion: 'MoHFW-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Central health policy notices, Patient Rights Charter guidance, and links to central government hospital authorities.',
  },
  {
    id: 'src-nhm',
    title: 'National Health Mission (NHM) Portal',
    authority: 'National Health Mission, MoHFW (Govt. of India)',
    level: 'central',
    geography: 'India (Public health facilities across States/UTs)',
    url: 'https://nhm.gov.in/',
    lastVerifiedDate: '2026-12-15',
    ruleVersion: 'NHM-IPHS-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Framework for public health facilities (PHC/CHC/SDH/DH) and Indian Public Health Standards (IPHS) disclosures.',
  },
  {
    id: 'src-nmc-ethics',
    title: 'National Medical Commission (NMC) — Code of Medical Ethics & Register',
    authority: 'National Medical Commission (Govt. of India)',
    level: 'central',
    geography: 'India (All registered allopathic practitioners)',
    url: 'https://www.nmc.org.in/rules-regulations/code-of-medical-ethics-regulations-2002/',
    lastVerifiedDate: '2026-12-10',
    ruleVersion: 'NMC-IMR-2002',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Governs individual medical practitioner registration and ethics — distinct from facility/establishment registration.',
  },
  {
    id: 'src-indiacode',
    title: 'India Code — Official Repository of Central & State Acts',
    authority: 'Legislative Department, Ministry of Law and Justice',
    level: 'central',
    geography: 'India (Union and State statutes)',
    url: 'https://www.indiacode.nic.in/',
    lastVerifiedDate: '2026-12-08',
    ruleVersion: 'IndiaCode-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Authoritative bare-act text to check whether a State enforces CEA 2010 or its own Clinical Establishment / Nursing Home Act.',
  },
  {
    id: 'src-cpgrams',
    title: 'CPGRAMS — Centralized Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Ministry of Personnel, Public Grievances and Pensions',
    level: 'central',
    geography: 'India (Central & State public authorities)',
    url: 'https://pgportal.gov.in/',
    lastVerifiedDate: '2026-12-22',
    ruleVersion: 'CPGRAMS-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Formal grievance filing portal for administrative inaction involving central ministries, central hospitals, or participating state departments.',
  },
  {
    id: 'src-rti-online',
    title: 'RTI Online Portal (Public Authorities Information Requests)',
    authority: 'DoPT, Ministry of Personnel, Public Grievances and Pensions',
    level: 'central',
    geography: 'India (Central public authorities; states run own RTI portals)',
    url: 'https://rtionline.gov.in/',
    lastVerifiedDate: '2026-12-14',
    ruleVersion: 'RTI-Act-2005',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Request inspection reports, public-register extracts, or copies of regulatory orders held by public authorities (does not adjudicate disputes).',
  },
  {
    id: 'src-ejagriti',
    title: 'e-Jagriti — Consumer Commission e-Filing Portal',
    authority: 'Department of Consumer Affairs, Govt. of India',
    level: 'central',
    geography: 'India (District / State / National Consumer Commissions)',
    url: 'https://e-jagriti.gov.in/',
    lastVerifiedDate: '2026-12-19',
    ruleVersion: 'CPA-2019',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Filing channel for deficiency-in-service or unfair-billing disputes against private healthcare providers (separate from licensing cancellation).',
  },
  {
    id: 'src-nch',
    title: 'National Consumer Helpline (NCH — 1915)',
    authority: 'Department of Consumer Affairs, Govt. of India',
    level: 'central',
    geography: 'India (Pre-litigation consumer grievance assistance)',
    url: 'https://consumerhelpline.gov.in/',
    lastVerifiedDate: '2026-12-19',
    ruleVersion: 'NCH-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Pre-litigation helpline for consumer billing and service-transparency disputes; does not replace DRA inspection or legal remedies.',
  },
  {
    id: 'src-up-dgmh',
    title: 'UP Directorate General of Medical & Health Services (CEA 2010)',
    authority: 'Dept. of Medical Health & Family Welfare, Govt. of Uttar Pradesh',
    level: 'state',
    geography: 'Uttar Pradesh',
    url: 'https://dgmhup.gov.in/',
    lastVerifiedDate: '2026-12-16',
    ruleVersion: 'UP-CEA-Rules-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Uttar Pradesh implements Central CEA 2010 through the State Council and District Registering Authorities (DM chair, CMO member secretary).',
  },
  {
    id: 'src-up-lucknow-nic',
    title: 'District Portal Example — Lucknow District Administration (DRA Reference)',
    authority: 'District Administration Lucknow (CMO / DM Office)',
    level: 'district',
    geography: 'Lucknow District, Uttar Pradesh',
    url: 'https://lucknow.nic.in/',
    lastVerifiedDate: '2026-12-18',
    ruleVersion: 'UP-DRA-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Example official district NIC portal showing where district-level notices and CMO/DM office contacts are published.',
  },
  {
    id: 'src-rj-health',
    title: 'Rajasthan Medical, Health & Family Welfare Department',
    authority: 'Dept. of Medical, Health & Family Welfare, Govt. of Rajasthan',
    level: 'state',
    geography: 'Rajasthan',
    url: 'https://rajswasthya.nic.in/',
    lastVerifiedDate: '2026-12-12',
    ruleVersion: 'RJ-CEA-Rules-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Rajasthan applies CEA 2010 alongside state rules via the State Council and District Registering Authorities (CMHO).',
  },
  {
    id: 'src-mh-arogya',
    title: 'Maharashtra Public Health Department (BNHRA 1949)',
    authority: 'Public Health Department, Govt. of Maharashtra',
    level: 'state',
    geography: 'Maharashtra',
    url: 'https://arogya.maharashtra.gov.in/',
    lastVerifiedDate: '2026-12-10',
    ruleVersion: 'MH-BNHRA-1949-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Maharashtra enforces the Bombay Nursing Homes Registration Act, 1949 (Form C registration via ULB Health Officer / District Civil Surgeon), not Central CEA 2010.',
  },
  {
    id: 'src-wb-health',
    title: 'West Bengal Health & WBCERC Portal (WBCE Act 2017)',
    authority: 'Dept. of Health & Family Welfare, Govt. of West Bengal / WBCERC',
    level: 'state',
    geography: 'West Bengal',
    url: 'https://www.wbhealth.gov.in/',
    lastVerifiedDate: '2026-12-14',
    ruleVersion: 'WBCE-Act-2017',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'West Bengal enforces its 2017 State Act with package/tariff transparency norms and the West Bengal Clinical Establishment Regulatory Commission.',
  },
  {
    id: 'src-tn-health',
    title: 'Tamil Nadu Health & DMS Clinical Establishments Portal',
    authority: 'Directorate of Medical & Rural Health Services (DMS), Tamil Nadu',
    level: 'state',
    geography: 'Tamil Nadu',
    url: 'https://tnhealth.tn.gov.in/',
    lastVerifiedDate: '2026-12-12',
    ruleVersion: 'TN-CEA-1997-Rules-2018',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Tamil Nadu enforces its 1997 State Act (2018 Rules) via the District Competent Authority (JDHS/DMS).',
  },
  {
    id: 'src-ka-hfw',
    title: 'Karnataka Health & Family Welfare (KPME Act 2007)',
    authority: 'Dept. of Health & Family Welfare, Govt. of Karnataka',
    level: 'state',
    geography: 'Karnataka',
    url: 'https://karunadu.karnataka.gov.in/hfw/',
    lastVerifiedDate: '2026-12-05',
    ruleVersion: 'KA-KPME-2007-2026',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Karnataka regulates private medical establishments under KPME Act 2007 (not Central CEA 2010), with District Registration and Grievance Redressal Committees.',
  },
  {
    id: 'src-kl-dhs',
    title: 'Kerala Directorate of Health Services (Kerala CE Act 2018)',
    authority: 'Directorate of Health Services, Govt. of Kerala',
    level: 'state',
    geography: 'Kerala',
    url: 'https://dhs.kerala.gov.in/',
    lastVerifiedDate: '2026-12-09',
    ruleVersion: 'KL-CE-Act-2018',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Kerala enforces the Kerala Clinical Establishments (Registration and Regulation) Act, 2018 via State and District Registering Authorities.',
  },
  {
    id: 'src-dl-dghs',
    title: 'Delhi DGHS Nursing Homes Registration Cell (DNHR Act 1953)',
    authority: 'Directorate General of Health Services, GNCTD',
    level: 'state',
    geography: 'NCT of Delhi',
    url: 'https://health.delhi.gov.in/',
    lastVerifiedDate: '2026-07-01',
    ruleVersion: 'DL-DNHR-1953',
    dataKind: 'official_reference',
    registryStatus: 'conflicting',
    summary:
      'Delhi uses the 1953 Nursing Homes Registration Act for bedded facilities; outpatient clinics and certain labs face differing registration/disclosure coverage compared to CEA 2010.',
  },
  {
    id: 'src-gj-health',
    title: 'Gujarat Health & Family Welfare Portal (Gujarat CE Act 2021)',
    authority: 'Health & Family Welfare Department, Govt. of Gujarat',
    level: 'state',
    geography: 'Gujarat',
    url: 'https://gujhealth.gujarat.gov.in/',
    lastVerifiedDate: '2026-09-10',
    ruleVersion: 'GJ-CE-Act-2021',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Gujarat enacted its own Clinical Establishments (Registration and Regulation) Act, 2021. Record is aging (>90 days) and queued for rule-update verification.',
  },
  {
    id: 'src-od-health',
    title: 'Odisha Health & Family Welfare Portal (Odisha CE Act 1990)',
    authority: 'Health & Family Welfare Department, Govt. of Odisha',
    level: 'state',
    geography: 'Odisha',
    url: 'https://health.odisha.gov.in/',
    lastVerifiedDate: '2026-04-10',
    ruleVersion: 'OD-CE-Act-1990',
    dataKind: 'official_reference',
    registryStatus: 'active',
    summary:
      'Odisha regulates clinical establishments under the 1990 State Act (DMET / CDMO). Last verification exceeds 180 days — confirm current circular directly.',
  },
  // Clearly tagged illustrative edge-case records demonstrating transparent failure handling.
  {
    id: 'src-edge-conflicting-tariff',
    title: '[Illustrative Edge Case] Conflicting OPD Tariff Board Circulars',
    authority: 'Illustrative Dual-Notice Scenario (Not an Official Record)',
    level: 'district',
    geography: 'Illustrative Municipal Ward Comparison',
    url: '',
    lastVerifiedDate: '2026-11-01',
    ruleVersion: 'EDGE-CONFLICT-2026',
    dataKind: 'illustrative_edge_case',
    registryStatus: 'conflicting',
    summary:
      'Demonstrates how conflicting state vs local tariff-display notices are flagged instead of silently picking one rule.',
  },
  {
    id: 'src-edge-legacy-http',
    title: '[Illustrative Edge Case] Unavailable Legacy Non-HTTPS District Listing',
    authority: 'Illustrative Legacy Portal (Link Disabled for Safety)',
    level: 'district',
    geography: 'Illustrative District Registry',
    url: 'http://legacy-district-registry.example.invalid/list',
    lastVerifiedDate: '2026-06-15',
    ruleVersion: 'EDGE-LEGACY-HTTP',
    dataKind: 'illustrative_edge_case',
    registryStatus: 'unavailable',
    summary:
      'Demonstrates that non-HTTPS or unreachable portals are flagged unavailable and never rendered as clickable links.',
  },
  {
    id: 'src-edge-superseded-circular',
    title: '[Illustrative Edge Case] Superseded Provisional Renewal Extension Notice',
    authority: 'Illustrative Archived Notice (Replaced by Newer Rules)',
    level: 'state',
    geography: 'Illustrative State Archive',
    url: '',
    lastVerifiedDate: '2025-12-01',
    ruleVersion: 'EDGE-SUPERSEDED-2025',
    dataKind: 'illustrative_edge_case',
    registryStatus: 'superseded',
    summary:
      'Demonstrates how expired or superseded provisional-extension circulars are labeled so residents do not rely on outdated grace periods.',
  },
  {
    id: 'src-edge-unverified-notice',
    title: '[Illustrative Edge Case] Unverified Forwarded Screenshot / Flyer',
    authority: 'Unverified Third-Party Source (Not Accepted as Proof)',
    level: 'local',
    geography: 'Illustrative Local Notice',
    url: '',
    lastVerifiedDate: '',
    ruleVersion: 'EDGE-UNVERIFIED',
    dataKind: 'illustrative_edge_case',
    registryStatus: 'unverified',
    summary:
      'Demonstrates why social-media screenshots or undated notices without an official issuing authority are marked unverified.',
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    id: 'UP',
    name: 'Uttar Pradesh',
    regime: 'cea_2010_adopted',
    actName: 'Clinical Establishments (Registration and Regulation) Act, 2010 (UP Rules)',
    stateAuthority: 'UP State Council for Clinical Establishments (DGMH)',
    districtAuthority: 'District Registering Authority (District Magistrate Chair / CMO Member Secretary)',
    localBodyNote:
      'Municipal Nagar Nigam / Nagar Palika / Gram Panchayat trade licence & sanitation NOC do not substitute for CEA 2010 registration.',
    sourceIds: ['src-up-dgmh', 'src-up-lucknow-nic', 'src-cea-central'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'RJ',
    name: 'Rajasthan',
    regime: 'cea_2010_adopted',
    actName: 'Clinical Establishments (Registration and Regulation) Act, 2010 (Rajasthan Rules)',
    stateAuthority: 'Rajasthan State Council for Clinical Establishments',
    districtAuthority: 'District Registering Authority (District Collector / CMHO)',
    localBodyNote:
      'Local ULB trade licence and biomedical-waste tie-up are separate compliance layers from CEA registration.',
    sourceIds: ['src-rj-health', 'src-cea-central'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'MH',
    name: 'Maharashtra',
    regime: 'state_act',
    actName: 'Bombay Nursing Homes Registration Act, 1949 (Maharashtra Rules)',
    stateAuthority: 'Public Health Department, Govt. of Maharashtra',
    districtAuthority: 'Municipal Corporation Health Officer (urban) / District Civil Surgeon (other areas)',
    localBodyNote:
      'In Maharashtra municipal corporation limits, the local ULB Health Officer directly administers Form C nursing-home registration — verify the local municipal register.',
    sourceIds: ['src-mh-arogya', 'src-indiacode'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'WB',
    name: 'West Bengal',
    regime: 'state_act',
    actName: 'West Bengal Clinical Establishments (Registration, Regulation and Transparency) Act, 2017',
    stateAuthority: 'WB Dept. of Health & WBCERC (Regulatory Commission)',
    districtAuthority: 'Chief Medical Officer of Health (CMOH) / Licensing Authority',
    localBodyNote:
      'Municipal/Panchayat trade licence is separate from the WBCE Act 2017 licence ID issued via CMOH / Swasthya Bhawan.',
    sourceIds: ['src-wb-health', 'src-indiacode'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'TN',
    name: 'Tamil Nadu',
    regime: 'state_act',
    actName: 'Tamil Nadu Clinical Establishments (Regulation) Act, 1997 (2018 Rules)',
    stateAuthority: 'Directorate of Medical and Rural Health Services (DMS)',
    districtAuthority: 'District Competent Authority (Joint Director of Health Services — JDHS)',
    localBodyNote:
      'Corporation/Municipality health trade licence is separate from the 5-year TN Clinical Establishment registration certificate.',
    sourceIds: ['src-tn-health', 'src-indiacode'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'KA',
    name: 'Karnataka',
    regime: 'state_act',
    actName: 'Karnataka Private Medical Establishments Act, 2007 (KPME)',
    stateAuthority: 'Dept. of Health & Family Welfare, Govt. of Karnataka',
    districtAuthority: 'District Registration & Grievance Redressal Committee (DC Chair / DHO Member Secretary)',
    localBodyNote:
      'ULB (e.g., BBMP / City Corporation) trade licence does not replace KPME Act registration or rate-chart display.',
    sourceIds: ['src-ka-hfw', 'src-indiacode'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'KL',
    name: 'Kerala',
    regime: 'state_act',
    actName: 'Kerala Clinical Establishments (Registration and Regulation) Act, 2018',
    stateAuthority: 'Kerala State Council for Clinical Establishments / DHS',
    districtAuthority: 'District Registering Authority (District Collector / DMO)',
    localBodyNote:
      'LSGI (Municipality / Grama Panchayat) D&O / trade licence is distinct from clinical establishment registration.',
    sourceIds: ['src-kl-dhs', 'src-indiacode'],
    coverageStatus: 'covered',
    gapNote: '',
  },
  {
    id: 'DL',
    name: 'Delhi (NCT)',
    regime: 'state_act',
    actName: 'Delhi Nursing Homes Registration Act, 1953 (Single-Doctor OPD Coverage Ambiguity)',
    stateAuthority: 'Directorate General of Health Services (Nursing Homes Cell), GNCTD',
    districtAuthority: 'DGHS Nursing Homes Cell (Centralized) / District CDMO Coordination',
    localBodyNote:
      'MCD / NDMC / DCB licensing covers municipal trade/health premises separately. Outpatient single-doctor clinics may fall outside bedded nursing-home registration — verify current DGHS rule.',
    sourceIds: ['src-dl-dghs', 'src-edge-conflicting-tariff'],
    coverageStatus: 'conflicting',
    gapNote:
      'Delhi uses the 1953 Nursing Homes Act rather than Central CEA 2010, creating coverage differences for standalone outpatient clinics and labs. Confirm directly with GNCTD DGHS.',
  },
  {
    id: 'GJ',
    name: 'Gujarat',
    regime: 'state_act',
    actName: 'Gujarat Clinical Establishments (Registration and Regulation) Act, 2021',
    stateAuthority: 'Gujarat State Council for Clinical Establishments / HFW Dept.',
    districtAuthority: 'District Registering Authority (District Collector / CDHO / MOH)',
    localBodyNote:
      'Municipal Corporation / Nagarpalika shop-and-establishment or trade licences are separate from clinical establishment registration.',
    sourceIds: ['src-gj-health', 'src-indiacode'],
    coverageStatus: 'aging',
    gapNote:
      'Gujarat source record is aging (>90 days since last verification). Verify latest notification on the official portal.',
  },
  {
    id: 'OD',
    name: 'Odisha',
    regime: 'state_act',
    actName: 'Odisha Clinical Establishments (Control and Regulation) Act, 1990',
    stateAuthority: 'Directorate of Medical Education & Training (DMET), Odisha',
    districtAuthority: 'District Medical Authority (CDMO & Public Health Officer)',
    localBodyNote:
      'ULB / Gram Panchayat licences do not substitute for registration under the 1990 State Act.',
    sourceIds: ['src-od-health', 'src-indiacode'],
    coverageStatus: 'stale',
    gapNote:
      'Odisha source record is stale (>180 days since last verification). Confirm current forms and timelines directly with CDMO / DMET.',
  },
  {
    id: 'other_india',
    name: 'Other State / Union Territory (Jurisdiction Fallback)',
    regime: 'unknown_check_adoption',
    actName: 'Check CEA 2010 Adoption vs Independent State Act',
    stateAuthority: 'State Health Department / State Clinical Establishments Council (verify locally)',
    districtAuthority: 'District Registering Authority (DM/DC Office & CMO / Civil Surgeon / DHO)',
    localBodyNote:
      'Verify municipal or panchayat local health rules separately; trade licences never replace statutory clinical registration.',
    sourceIds: ['src-cea-central', 'src-indiacode', 'src-mohfw'],
    coverageStatus: 'incomplete',
    gapNote:
      'Detailed state-specific rules for your State/UT are not yet verified in this guide. Use the official MoHFW CEA 2010 portal and India Code to confirm whether Central CEA 2010 or a State Act applies.',
  },
]);

export const FACILITY_TYPE_OPTIONS = Object.freeze([
  {
    id: 'hospital_nursing_home',
    label: 'Inpatient Hospital / Nursing Home / Maternity Home',
    note: 'Typically covered under both CEA 2010 and State Nursing Home Acts with bed-slab registration.',
  },
  {
    id: 'outpatient_clinic',
    label: 'Single-Doctor / Outpatient Clinic / Polyclinic',
    note: 'Covered under CEA 2010 & several State Acts, but exempt or differently covered under older bedded-facility Acts (e.g., Delhi 1953).',
  },
  {
    id: 'diagnostic_lab_imaging',
    label: 'Pathology Lab / Diagnostic & Imaging Centre',
    note: 'Clinical registration applies alongside separate statutes where relevant (e.g., PCPNDT for ultrasound, AERB for X-ray/CT).',
  },
  {
    id: 'ayush_centre',
    label: 'AYUSH Clinic / Hospital',
    note: 'Verify system-specific practitioner council registration alongside state clinical establishment applicability.',
  },
  {
    id: 'dental_daycare',
    label: 'Dental Clinic / Day-Care Procedure Centre',
    note: 'Verify day-care/procedure scope, practitioner state dental council registration, and local facility listing.',
  },
  {
    id: 'central_govt_cantt',
    label: 'Central Govt / Armed Forces / Cantonment / CGHS Establishment',
    note: 'Establishments owned, controlled, or managed by Armed Forces are exempt from CEA 2010; use ministry/department grievance routes (e.g., CPGRAMS).',
  },
]);

export const ISSUE_CATEGORY_OPTIONS = Object.freeze([
  {
    id: 'verify_registration',
    label: 'Verify registration status, validity & displayed certificate',
    description: 'Check whether provisional/permanent registration is active and visibly displayed.',
  },
  {
    id: 'missing_rate_display',
    label: 'Missing rate chart / unclear package or tariff display',
    description: 'Statutory Rule 9 / state transparency norms require visible display of standard charges.',
  },
  {
    id: 'suspected_unregistered',
    label: 'Suspected unregistered or expired clinical establishment',
    description: 'Organize factual observations for official DRA/CMO verification — do not allege guilt publicly.',
  },
  {
    id: 'billing_receipt_dispute',
    label: 'Billing overcharge / missing itemized bill or receipt',
    description: 'Separate licensing complaints (DRA/Commission) from consumer billing remedies (NCH/e-Jagriti).',
  },
  {
    id: 'qualification_scope_concern',
    label: 'Missing practitioner qualification display / scope-of-service concern',
    description: 'Distinguishes individual practitioner registration (NMC/SMC) from facility licensing (DRA).',
  },
  {
    id: 'record_evidence_prep',
    label: 'Refusal to share medical records / organizing complaint evidence',
    description: 'Prepare a chronological, redacted evidence packet before approaching official authorities.',
  },
]);

export const LOCAL_BODY_OPTIONS = Object.freeze([
  { id: 'municipal_corporation', label: 'Municipal Corporation (ULB)' },
  { id: 'municipality_nagar_panchayat', label: 'Municipality / Nagar Panchayat' },
  { id: 'gram_panchayat_rural', label: 'Gram Panchayat / Rural Block' },
  { id: 'cantonment_board', label: 'Cantonment Board Area' },
]);

export const DISTINCTION_CARDS = Object.freeze([
  {
    id: 'dist-provisional-vs-permanent',
    title: 'Provisional vs Permanent Registration',
    whatItIs:
      'Under CEA 2010 and similar state laws, Provisional Registration (often 1 year) lets an establishment operate while meeting notified standards; Permanent Registration (often 5 years) follows inspection/compliance verification.',
    whatItDoesNotProve:
      'Provisional registration alone does not certify permanent compliance or clinical quality outcomes.',
  },
  {
    id: 'dist-trade-vs-clinical',
    title: 'Municipal Trade Licence / GST vs Clinical Registration',
    whatItIs:
      'A municipal trade licence, shop-and-establishment certificate, or GST registration covers commercial/tax permissions.',
    whatItDoesNotProve:
      'None of those documents prove statutory registration as a clinical establishment or compliance with medical minimum standards.',
  },
  {
    id: 'dist-facility-vs-practitioner',
    title: 'Facility Registration vs Practitioner Registration (NMC / SMC)',
    whatItIs:
      'DRA / State Councils register the physical establishment. NMC / State Medical, Dental, or AYUSH Councils register individual clinicians.',
    whatItDoesNotProve:
      'A doctor being registered does not mean the clinic premises are registered — and vice versa.',
  },
  {
    id: 'dist-statutory-vs-accreditation',
    title: 'Statutory Registration vs Voluntary Accreditation (e.g., NABH)',
    whatItIs:
      'Registration is legally required under the applicable Act. Accreditation is a voluntary quality certification program.',
    whatItDoesNotProve:
      'An accreditation logo or ISO sticker is not a replacement for an active government registration certificate.',
  },
]);

export const PROCESS_STAGES = Object.freeze([
  {
    step: 1,
    title: 'Identify Governing Act & Authority',
    detail:
      'Confirm whether the State/UT enforces Central CEA 2010, an independent State Act, or municipal nursing-home rules — and check Armed Forces / public-facility exemptions.',
  },
  {
    step: 2,
    title: 'Check Reception Disclosures & Official Portal',
    detail:
      'Look for the displayed registration certificate (validity date, bed/service category), rate chart in local language/English, and practitioner qualification board. Cross-check directly on the official state/central portal.',
  },
  {
    step: 3,
    title: 'Organize Safe, Redacted Complaint Evidence',
    detail:
      'Collect only resident-held facts: dated bills/receipts, prescription/discharge summary copies you legitimately hold, facility signage photos taken from public areas, and written replies. Redact sensitive third-party IDs before sharing.',
  },
  {
    step: 4,
    title: 'Submit to the Correct External Channel',
    detail:
      'Approach the District Registering Authority (CMO/DM/DHO/JDHS) or State Commission for registration/disclosure gaps; NMC/SMC for practitioner ethics; NCH/e-Jagriti for consumer billing disputes; CPGRAMS/RTI for public-authority inaction.',
  },
  {
    step: 5,
    title: 'Track Acknowledgement & Escalate Safely',
    detail:
      'Save your official diary/acknowledgement number locally (redacted in public posts). Follow up with the appellate authority or file an RTI on inspection status if no response is received within published timelines.',
  },
]);

export const STATUS_EXPLANATIONS = Object.freeze([
  {
    code: 'provisional_active',
    label: 'Provisional (Active)',
    meaning: 'Temporary registration allowing operation while minimum-standard compliance is verified (commonly 1 year under CEA 2010).',
    caveat: 'Check expiry date — operating past expiry without renewal may require DRA verification.',
  },
  {
    code: 'permanent_active',
    label: 'Permanent (Active)',
    meaning: 'Regular statutory registration following applicable inspection and compliance documentation (commonly 5 years).',
    caveat: 'Does not guarantee immunity from future complaints or substitute for live safety/service quality checks.',
  },
  {
    code: 'pending_renewal',
    label: 'Pending Renewal / Under Scrutiny',
    meaning: 'Renewal application submitted before expiry or awaiting district verification/inspection.',
    caveat: 'A receipt of application is not identical to a freshly issued certificate — confirm current status with the DRA.',
  },
  {
    code: 'not_found_public_list',
    label: 'Not Found in Public Listing',
    meaning: 'Facility does not appear in a public web search.',
    caveat: 'Do NOT assume it is illegally operating: state portals lag behind paper registers, names differ from trade names, or the clinic may fall under a State Act or exemption. Verify with the DRA.',
  },
  {
    code: 'suspended_or_cancelled',
    label: 'Suspended / Cancelled (Official Order)',
    meaning: 'Registering authority has officially paused or revoked registration after due process.',
    caveat: 'Only an official government order confirms suspension or cancellation — never rely on rumours or forwarded screenshots.',
  },
  {
    code: 'show_cause_issued',
    label: 'Complaint Acknowledged / Show-Cause Issued',
    meaning: 'Authority recorded the complaint and asked the establishment for a written explanation.',
    caveat: 'Acknowledgement or show-cause is a procedural step, not a final finding of violation or penalty.',
  },
]);

export const CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'doc-facility-identity',
    category: 'verify_registration',
    title: 'Facility Legal Name, Street Address & Branch Identifier',
    safeNote: 'Note the exact board name (branches of hospital chains are often registered separately).',
    requiredFor: ['verify_registration', 'missing_rate_display', 'suspected_unregistered', 'billing_receipt_dispute', 'qualification_scope_concern', 'record_evidence_prep'],
  },
  {
    id: 'doc-display-check',
    category: 'verify_registration',
    title: 'Note Whether Certificate & Rate Card Are Displayed at Reception',
    safeNote: 'Record date/time and what was visible. Avoid photographing patients or staff inside treatment areas.',
    requiredFor: ['verify_registration', 'missing_rate_display', 'suspected_unregistered'],
  },
  {
    id: 'doc-official-lookup-note',
    category: 'verify_registration',
    title: 'Date-Stamped Note of Official Portal Check (or "Not Listed")',
    safeNote: 'Capture screenshot of official portal search result only if needed; remove personal search parameters.',
    requiredFor: ['verify_registration', 'suspected_unregistered'],
  },
  {
    id: 'doc-itemized-bill',
    category: 'billing_receipt_dispute',
    title: 'Resident-Held Bills, Payment Receipts & Package Estimates',
    safeNote: 'Store originals safely. Share redacted copies (mask ABHA, phone, bank/UPI details) in drafts or public forums.',
    requiredFor: ['billing_receipt_dispute', 'missing_rate_display', 'record_evidence_prep'],
  },
  {
    id: 'doc-written-request',
    category: 'record_evidence_prep',
    title: 'Copy of Written Request for Records / Itemized Bill',
    safeNote: 'Polite written or email requests create a verifiable date trail without confrontation.',
    requiredFor: ['billing_receipt_dispute', 'record_evidence_prep'],
  },
  {
    id: 'doc-practitioner-note',
    category: 'qualification_scope_concern',
    title: 'Qualification / Prescription Header & Registration Council Name',
    safeNote: 'Helps check NMC / State Medical / Dental / AYUSH Council registers separately from facility licensing.',
    requiredFor: ['qualification_scope_concern', 'record_evidence_prep'],
  },
  {
    id: 'doc-chronology',
    category: 'evidence',
    title: 'Short Factual Timeline (Dates Only, No Speculation)',
    safeNote: 'Stick to observable dates and events ("Bill requested on X; itemized copy not provided by Y"). Avoid legal conclusions.',
    requiredFor: ['verify_registration', 'missing_rate_display', 'suspected_unregistered', 'billing_receipt_dispute', 'qualification_scope_concern', 'record_evidence_prep'],
  },
  {
    id: 'doc-redaction-pass',
    category: 'privacy',
    title: 'Privacy Redaction Check Before Submitting or Sharing',
    safeNote: 'Mask Aadhaar, ABHA, phone numbers, patient faces, bed/ward IDs, UPI/account numbers, and unrelated medical notes.',
    requiredFor: ['verify_registration', 'missing_rate_display', 'suspected_unregistered', 'billing_receipt_dispute', 'qualification_scope_concern', 'record_evidence_prep'],
  },
]);

export const ESCALATION_TIERS = Object.freeze([
  {
    id: 'tier-1-facility',
    level: 'Tier 1 — Facility Desk / Public Superintendent',
    whenToUse: 'First step for non-urgent requests: viewing the registration certificate, rate chart, itemized bill, or copies of your own medical records.',
    appliesTo: 'all',
    sourceIds: ['src-cea-central', 'src-mohfw'],
  },
  {
    id: 'tier-2-district',
    level: 'Tier 2 — District Registering Authority (DRA / CMO / Civil Surgeon / DHO / JDHS)',
    whenToUse: 'Missing registration certificate, expired validity, suspected unregistered establishment, or missing Rule 9 / state rate-display compliance.',
    appliesTo: 'private_or_general',
    sourceIds: ['src-cea-central', 'src-up-lucknow-nic'],
  },
  {
    id: 'tier-2-local',
    level: 'Tier 2B — Municipal / Local Body Health Officer (ULB / Cantonment)',
    whenToUse: 'Local municipal nursing-home registration (e.g., Maharashtra BNHRA in corporations), trade/premises licence, or sanitation/premises issues.',
    appliesTo: 'urban_or_local',
    sourceIds: ['src-mh-arogya'],
  },
  {
    id: 'tier-3-state',
    level: 'Tier 3 — State Council / Regulatory Commission / Directorate',
    whenToUse: 'No response from district authority, cross-district hospital chains, or dedicated statutory commissions (e.g., WBCERC in West Bengal, KPME GRC in Karnataka).',
    appliesTo: 'private_or_general',
    sourceIds: ['src-wb-health', 'src-ka-hfw', 'src-tn-health'],
  },
  {
    id: 'tier-4-practitioner',
    level: 'Tier 4A — NMC / State Medical, Dental or AYUSH Council',
    whenToUse: 'Concerns specifically about an individual practitioner’s registration, qualification, or professional ethics (separate from building registration).',
    appliesTo: 'qualification',
    sourceIds: ['src-nmc-ethics'],
  },
  {
    id: 'tier-4-consumer',
    level: 'Tier 4B — National Consumer Helpline (1915) / e-Jagriti',
    whenToUse: 'Private-facility billing overcharges, unfair practices, or deficiency-in-service refund/compensation claims.',
    appliesTo: 'billing',
    sourceIds: ['src-nch', 'src-ejagriti'],
  },
  {
    id: 'tier-4-public',
    level: 'Tier 4C — CPGRAMS / RTI Online (Public Authorities)',
    whenToUse: 'Administrative inaction at central/state government hospitals, regulatory offices, or requesting official register/inspection records held by a public authority.',
    appliesTo: 'public_or_inaction',
    sourceIds: ['src-cpgrams', 'src-rti-online'],
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'CEA 2010',
    definition:
      'Clinical Establishments (Registration and Regulation) Act, 2010 — Central law applicable only in States and Union Territories that have adopted it under Article 252(1).',
  },
  {
    term: 'DRA (District Registering Authority)',
    definition:
      'District-level body (commonly chaired by DM/DC with CMO/CMHO/DHO/Civil Surgeon as Member Secretary) responsible for registration scrutiny, renewals, and compliance action.',
  },
  {
    term: 'Provisional vs Permanent Registration',
    definition:
      'Provisional registration is time-limited pending standard-compliance verification; permanent registration follows applicable inspection/verification and typically runs for 5 years.',
  },
  {
    term: 'Rule 9 Display Obligation',
    definition:
      'Under CEA Central Rules 2012, registered establishments must display registration certificates and standard rates for procedures/services in the local language and English.',
  },
  {
    term: 'Trade Licence / Shop Act / GST',
    definition:
      'Municipal commercial or tax permissions. They do NOT establish statutory clinical registration.',
  },
  {
    term: 'NMC / State Medical Council',
    definition:
      'Statutory regulator for individual doctors/practitioners — separate from facility registration authorities.',
  },
  {
    term: 'Evidence Packet (Resident-Held)',
    definition:
      'Chronological, factual, privacy-redacted copies of documents you legitimately hold (receipts, written requests, portal check dates) prepared for external submission.',
  },
  {
    term: 'WBCERC / KPME / BNHRA',
    definition:
      'Examples of state-specific clinical establishment regimes operating independently of Central CEA 2010 in West Bengal (2017), Karnataka (2007), and Maharashtra (1949).',
  },
]);

export const ILLUSTRATIVE_SAMPLE_ENTRIES = Object.freeze([
  {
    id: 'sample-ce-001',
    shortLabel: 'Illustrative: Outpatient clinic rate-chart enquiry (no patient data)',
    stateId: 'UP',
    facilityType: 'outpatient_clinic',
    issueCategory: 'missing_rate_display',
    localBodyType: 'municipal_corporation',
    statusId: 'checked_official_portal',
    observedDate: '2026-12-10',
    nextReviewDate: '2026-12-24',
    notes: 'Sample entry only. Confirmed UP uses CEA 2010; noted official DRA portal check date before polite written enquiry.',
    provenance: 'illustrative_sample',
    officiallyConfirmed: false,
  },
  {
    id: 'sample-ce-002',
    shortLabel: 'Illustrative: Private nursing home itemized bill packet',
    stateId: 'WB',
    facilityType: 'hospital_nursing_home',
    issueCategory: 'billing_receipt_dispute',
    localBodyType: 'municipal_corporation',
    statusId: 'preparing_evidence',
    observedDate: '2026-12-15',
    nextReviewDate: '2026-12-29',
    notes: 'Sample entry only. Redacted receipts compiled for potential WBCERC / NCH review. Not filed through Civic Help Setu.',
    provenance: 'illustrative_sample',
    officiallyConfirmed: false,
  },
]);

export function getSourceById(id) {
  return OFFICIAL_SOURCES.find((src) => src.id === id) || null;
}

export function getStateProfileById(id) {
  return (
    STATE_PROFILES.find((state) => state.id === id) ||
    STATE_PROFILES.find((state) => state.id === 'other_india')
  );
}

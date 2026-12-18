/**
 * issue3337DiagnosticTestEntitlementReferralService.js
 *
 * Issue #3337: Public Diagnostic-Test Entitlement and Referral-Lab Access Navigator.
 *
 * Helps citizens understand which diagnostic tests may be available through
 * notified Indian public-health programmes and where official referral
 * laboratories are located.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Map programme, test, eligible facility tier, and referral conditions using
 *    verified official `.gov.in` / `.nic.in` sources (marking unprinted dates
 *    as `null` rather than fabricating facts).
 * 2. Strictly distinguish notified entitlement policy from live appointment slots,
 *    reagent stock, or real-time test availability at a facility.
 * 3. Provide a local-only, privacy-safe patient preparation checklist without
 *    clinical interpretation, reference-range analysis, or test-selection advice.
 * 4. Display source publication/verification dates with freshness evaluation and
 *    explicitly route uncertain, ambiguous, stale, or symptomatic cases to an
 *    authorized public-health facility counter / Medical Officer / helpline.
 */

import { escapeHtml } from '../utils/printHtml.js';
import { safeHttpUrl } from '../utils/safeContent.js';

export const ISSUE_3337_METADATA = Object.freeze({
  issueNumber: 3337,
  title: 'Public Diagnostic-Test Entitlement and Referral-Lab Access Navigator',
  domain: 'public-health-diagnostic-entitlement-referral',
  lastVerified: '2026-12-18',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsMedicalRecords: false,
  collectsSensitivePII: false,
  distinguishesEntitlementFromLiveAvailability: true,
  providesLiveTestAvailability: false,
  booksLabAppointments: false,
  providesClinicalInterpretation: false,
  interpretsTestResults: false,
  recommendsTestsOrDiagnoses: false,
  routesUncertainCasesToFacility: true,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE =
  'Policy Entitlement Only — Not Live Availability: Notified programme guidelines indicate which diagnostic tests are covered in principle at each facility tier. They do NOT confirm live reagent stock, functional equipment, phlebotomy queue times, sample-collection cut-off hours, or today’s appointment slots. Always confirm live test availability with the facility registration desk or State Health Helpline (104) before travelling.';

export const CLINICAL_INTERPRETATION_BOUNDARY_NOTICE =
  'No Clinical Interpretation or Diagnostic Advice: This navigator provides logistical and administrative preparation checklists only. It does NOT interpret lab values, explain positive/negative test results, assess symptoms, or recommend which medical test to take. Always consult a qualified Medical Officer or treating clinician for clinical interpretation and test orders.';

export const PRIVACY_AND_NO_UPLOAD_NOTICE =
  'Privacy Guarantee: Do NOT enter or upload lab reports, prescriptions, clinical values, Aadhaar, ABHA ID, Nikshay ID, UHID/MRN, phone numbers, or emails. Preparation notes remain strictly in memory with [FILL OFFLINE] placeholders for paper use.';

export const UNCERTAIN_CASE_ROUTING_NOTICE =
  'Uncertain Case Routing: When programme eligibility, local facility capability, referral-slip requirements, or source freshness is uncertain—or when symptoms require urgent medical assessment—do not guess entitlement. Confirm directly with the nearest PHC/UPHC Medical Officer, CHC/District Hospital Integrated Laboratory helpdesk, or call 104 / 1075 (108 / 112 for emergencies).';

export const FACILITY_TIERS = Object.freeze({
  SHC_AAM: 'shc_aam',
  PHC_UPHC: 'phc_uphc',
  CHC_BLOCK: 'chc_block',
  SDH_DH: 'sdh_dh',
  MEDICAL_COLLEGE_SRL: 'medical_college_srl',
  APEX_NRL: 'apex_nrl',
});

export const FACILITY_TIER_PROFILES = Object.freeze({
  [FACILITY_TIERS.SHC_AAM]: Object.freeze({
    tier: FACILITY_TIERS.SHC_AAM,
    label: 'Sub-Health Centre / Ayushman Arogya Mandir (SHC-AAM)',
    typicalScope:
      'Point-of-care rapid tests and primary screening (e.g., haemoglobin, urine dipstick, blood glucose, malaria RDT, pregnancy kit) plus hub-and-spoke specimen collection.',
    referralRole: 'Initial screening & sample-collection spoke',
  }),
  [FACILITY_TIERS.PHC_UPHC]: Object.freeze({
    tier: FACILITY_TIERS.PHC_UPHC,
    label: 'Primary Health Centre / Urban PHC (PHC / UPHC)',
    typicalScope:
      'Core primary-care pathology and microscopy (CBC/blood counts where equipped, blood sugar, sputum AFB microscopy at DMCs, malaria microscopy, rapid syphilis/HIV screening) and referral slip issuance.',
    referralRole: 'Primary diagnostic & referral-initiation facility',
  }),
  [FACILITY_TIERS.CHC_BLOCK]: Object.freeze({
    tier: FACILITY_TIERS.CHC_BLOCK,
    label: 'Community Health Centre (CHC / Block Public Health Unit)',
    typicalScope:
      'Expanded biochemistry, microbiology, X-ray/imaging where sanctioned, Block Public Health Unit (BPHU) coordination, and CBNAAT/TrueNat NAAT hubs where designated.',
    referralRole: 'Block-level diagnostic hub & sample-transport node',
  }),
  [FACILITY_TIERS.SDH_DH]: Object.freeze({
    tier: FACILITY_TIERS.SDH_DH,
    label: 'Sub-District / District Hospital & District Public Health Lab (SDH / DH / DPHL)',
    typicalScope:
      'Comprehensive district diagnostics (biochemistry, haematology, microbiology, Dengue/JE ELISA Sentinel Surveillance, Integrated DPHL, district NTEP/NVHCP/ICTC referral services).',
    referralRole: 'District-level referral laboratory & Integrated DPHL',
  }),
  [FACILITY_TIERS.MEDICAL_COLLEGE_SRL]: Object.freeze({
    tier: FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    label: 'Government Medical College / State Reference Laboratory (SRL / IRL)',
    typicalScope:
      'Specialized confirmatory assays (TB Culture & DST at IRLs, HIV viral load/EID at SRLs, hepatitis PCR, histopathology, and state outbreak confirmation).',
    referralRole: 'State / regional confirmatory referral laboratory',
  }),
  [FACILITY_TIERS.APEX_NRL]: Object.freeze({
    tier: FACILITY_TIERS.APEX_NRL,
    label: 'National / Apex Reference Laboratory (NRL / NCDC / ICMR-VRDL)',
    typicalScope:
      'High-containment, genomic sequencing, antimicrobial resistance, and national confirmatory reference testing (typically via specimen referral, not direct citizen walk-in).',
    referralRole: 'National apex reference laboratory (specimen referral only)',
  }),
});

export const REFERRAL_CONDITIONS = Object.freeze({
  WALK_IN_PRIMARY_SCREENING: 'walk_in_primary_screening',
  CLINICIAN_REQUISITION_SLIP: 'clinician_requisition_slip',
  PROGRAMME_REFERRAL_AND_ID_LINKAGE: 'programme_referral_and_id_linkage',
  SPECIMEN_HUB_AND_SPOKE_TRANSPORT: 'specimen_hub_and_spoke_transport',
  INPATIENT_OR_EMPANELLED_PACKAGE_ONLY: 'inpatient_or_empanelled_package_only',
  INSTITUTIONAL_SURVEILLANCE_REFERRAL: 'institutional_surveillance_referral',
});

export const REFERRAL_CONDITION_DETAILS = Object.freeze({
  [REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING]: Object.freeze({
    code: REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING,
    label: 'Walk-in OPD / primary screening at designated public facility',
    requiresSpecialistReferral: false,
    patientTravelsToReferralLab: false,
    summary:
      'Usually initiated during routine OPD consultation or population screening at SHC-AAM / PHC / UPHC without prior specialist referral.',
  }),
  [REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP]: Object.freeze({
    code: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    label: 'Public-facility doctor requisition / OPD referral slip required',
    requiresSpecialistReferral: true,
    patientTravelsToReferralLab: true,
    summary:
      'Requires a dated test requisition or inter-facility referral slip signed by an authorised public-health Medical Officer before sample acceptance at the higher-tier lab.',
  }),
  [REFERRAL_CONDITIONS.PROGRAMME_REFERRAL_AND_ID_LINKAGE]: Object.freeze({
    code: REFERRAL_CONDITIONS.PROGRAMME_REFERRAL_AND_ID_LINKAGE,
    label: 'Notified vertical programme referral (e.g., NTEP / NVHCP / NACO)',
    requiresSpecialistReferral: true,
    patientTravelsToReferralLab: true,
    summary:
      'Follows programme-specific screening-to-confirmatory referral rules (e.g., PHC/DMC presumptive referral to CBNAAT/IRL or ICTC screening to SRL); programme registration occurs at the facility.',
  }),
  [REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT]: Object.freeze({
    code: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    label: 'Hub-and-spoke specimen transport (patient visits spoke; sample travels to hub)',
    requiresSpecialistReferral: true,
    patientTravelsToReferralLab: false,
    summary:
      'Where operational under NHM Free Diagnostics / NTEP / IDSP, the sample is collected at the local PHC/CHC spoke and transported to the District/Reference Lab—ask the facility before travelling.',
  }),
  [REFERRAL_CONDITIONS.INPATIENT_OR_EMPANELLED_PACKAGE_ONLY]: Object.freeze({
    code: REFERRAL_CONDITIONS.INPATIENT_OR_EMPANELLED_PACKAGE_ONLY,
    label: 'Empanelled inpatient admission / specified package linkage (AB-PMJAY)',
    requiresSpecialistReferral: true,
    patientTravelsToReferralLab: true,
    summary:
      'Covered under AB-PMJAY only as part of an approved empanelled hospitalisation package (plus notified pre-/post-hospitalisation window), not as standalone OPD walk-in lab vouchers.',
  }),
  [REFERRAL_CONDITIONS.INSTITUTIONAL_SURVEILLANCE_REFERRAL]: Object.freeze({
    code: REFERRAL_CONDITIONS.INSTITUTIONAL_SURVEILLANCE_REFERRAL,
    label: 'Epidemiological / outbreak / medical-board specimen referral (IDSP / ARL / NRL)',
    requiresSpecialistReferral: true,
    patientTravelsToReferralLab: false,
    summary:
      'Specimens are routed by the District Surveillance Unit (DSU), DPHL, or Medical College to a State/Apex Reference Lab; citizens do not walk in directly to NRLs without institutional referral.',
  }),
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'nhm-free-diagnostics',
    title: 'National Health Mission (NHM) — Free Diagnostics Service Initiative (FDSI) & Essential Diagnostics List',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    officialSourceUrl: 'https://nhm.gov.in',
    helpline: '104 (State Health Helpline) / 1075',
    regulationRef: 'NHM Free Diagnostics Service Initiative Operational Guidelines & National Essential Diagnostics List (NEDL)',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Defines free essential pathology and radiology tests across SHC-AAM, PHC, CHC, SDH, and District Hospitals, including hub-and-spoke specimen transport models.',
  },
  {
    id: 'mohfw-main',
    title: 'Ministry of Health & Family Welfare (MoHFW) — Public Health Programmes & IPHS Standards',
    authority: 'Ministry of Health & Family Welfare, Govt. of India',
    officialSourceUrl: 'https://mohfw.gov.in',
    helpline: '1075 (National Health Helpline)',
    regulationRef: 'Indian Public Health Standards (IPHS) 2022 & Integrated Public Health Laboratory (IPHL) Framework',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Sets facility-tier laboratory infrastructure norms (SHC-AAM, PHC, CHC, SDH, DH) and Block/District Integrated Public Health Lab integration under PM-ABHIM.',
  },
  {
    id: 'ntep-tbc-india',
    title: 'Central TB Division (NTEP) — TB Diagnostic Network & Laboratory Guidelines',
    authority: 'Central TB Division, MoHFW, Govt. of India',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    helpline: '1800-11-6666 (Nikshay Sampark TB Helpline)',
    regulationRef: 'National TB Elimination Programme (NTEP) Diagnostic Algorithm — DMC, NAAT (CBNAAT/TrueNat), IRL & NRL',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Covers free sputum microscopy, rapid molecular NAAT (CBNAAT/TrueNat), and Culture & Drug Susceptibility Testing (C&DST) via certified public referral laboratories.',
  },
  {
    id: 'idsp-ncdc',
    title: 'Integrated Disease Surveillance Programme (IDSP) & NCDC Reference Laboratory Network',
    authority: 'National Centre for Disease Control (NCDC), MoHFW, Govt. of India',
    officialSourceUrl: 'https://idsp.mohfw.gov.in',
    alternateOfficialUrl: 'https://ncdc.gov.in',
    helpline: '1075 / State IDSP Surveillance Unit',
    regulationRef: 'IDSP District Public Health Laboratories (DPHL) & State/National Referral Lab Network',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Maps district public health laboratories and state/national referral labs for epidemic-prone, waterborne, respiratory, and vector-borne confirmatory surveillance.',
  },
  {
    id: 'nvhcp-mohfw',
    title: 'National Viral Hepatitis Control Programme (NVHCP) — Screening & Viral Load Referral',
    authority: 'MoHFW, Govt. of India',
    officialSourceUrl: 'https://nvhcp.mohfw.gov.in',
    helpline: '104 / 1075',
    regulationRef: 'NVHCP Operational & Laboratory Testing Guidelines (Hepatitis B & C)',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Provides free screening and confirmatory viral load / PCR linkage through Model Treatment Centres and designated State/Regional Viral Load Referral Labs.',
  },
  {
    id: 'ncvbdc-mohfw',
    title: 'National Center for Vector Borne Diseases Control (NCVBDC) — Sentinel & Apex Lab Network',
    authority: 'MoHFW, Govt. of India',
    officialSourceUrl: 'https://ncvbdc.mohfw.gov.in',
    helpline: '104 / 1075',
    regulationRef: 'NCVBDC Malaria Microscopy/RDT & Dengue/Chikungunya/JE Sentinel Surveillance Hospitals (SSH) & Apex Referral Labs (ARL)',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Identifies Sentinel Surveillance Hospitals (usually District Hospitals/Medical Colleges) and Apex Referral Labs for confirmatory IgM ELISA / NS1 testing.',
  },
  {
    id: 'naco-icmc-srl',
    title: 'National AIDS Control Organisation (NACO) — ICTC, SRL & NRL Network',
    authority: 'National AIDS Control Organisation, MoHFW, Govt. of India',
    officialSourceUrl: 'https://naco.gov.in',
    helpline: '1097 (National AIDS Helpline)',
    regulationRef: 'NACP Testing Guidelines — ICTC Screening, State Reference Laboratories (SRL) & National Reference Laboratories (NRL)',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Establishes confidential free HIV testing at ICTCs and CD4 / HIV Viral Load / Early Infant Diagnosis (EID) referral to accredited SRLs and NRLs.',
  },
  {
    id: 'pmsma-jssk-nhm',
    title: 'Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA) & JSSK Antenatal Diagnostics',
    authority: 'MoHFW, Govt. of India',
    officialSourceUrl: 'https://pmsma.mohfw.gov.in',
    helpline: '104 / 1075',
    regulationRef: 'Janani Shishu Suraksha Karyakram (JSSK) & PMSMA Free Diagnostics Mandate',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Covers zero-out-of-pocket essential antenatal blood, urine, screening, and referral ultrasound diagnostics for pregnant women and sick newborns in public facilities.',
  },
  {
    id: 'ab-pmjay-nha',
    title: 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (AB-PMJAY) — Hospitalisation Package Diagnostics',
    authority: 'National Health Authority (NHA), Govt. of India',
    officialSourceUrl: 'https://pmjay.gov.in',
    helpline: '14555 (AB-PMJAY Helpline)',
    regulationRef: 'AB-PMJAY Health Benefit Package Guidelines (Inpatient & Pre/Post-Hospitalisation Diagnostics)',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Clarifies that AB-PMJAY diagnostic coverage applies within approved empanelled inpatient packages (and defined pre/post-hospitalisation windows), distinct from standalone OPD free diagnostics.',
  },
  {
    id: 'icmr-vrdl',
    title: 'Indian Council of Medical Research (ICMR) — Viral Research & Diagnostic Laboratories (VRDL)',
    authority: 'Department of Health Research (DHR) / ICMR, MoHFW',
    officialSourceUrl: 'https://www.icmr.gov.in',
    helpline: '1075',
    regulationRef: 'DHR-ICMR VRDL Network & National Essential Diagnostics Guidance',
    publicationDate: null,
    lastVerified: '2026-12-18',
    scope:
      'Supports regional and medical-college level virology and emerging-pathogen confirmatory testing via state/district clinical referrals.',
  },
]);

export const PUBLIC_HEALTH_PROGRAMMES = Object.freeze({
  NHM_FDSI: Object.freeze({
    id: 'nhm_fdsi',
    shortName: 'NHM Free Diagnostics (FDSI)',
    fullName: 'National Health Mission — Free Diagnostics Service Initiative',
    administeringAuthority: 'Ministry of Health & Family Welfare & State Health Societies',
    userFeePolicy: 'Free at public health facilities under notified State/UT NHM FDSI schedules (varies by State tier list).',
    eligibleBeneficiaries: 'All citizens attending public health facilities (SHC-AAM, PHC, CHC, SDH, DH), subject to facility tier capability and clinical order.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    primarySourceId: 'nhm-free-diagnostics',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '104 / 1075',
    notes: 'Exact number of free tests differs by State/UT tender and facility tier; hub-and-spoke collection may apply at lower tiers.',
  }),
  NTEP_TB: Object.freeze({
    id: 'ntep_tb',
    shortName: 'NTEP (National TB Elimination Programme)',
    fullName: 'National Tuberculosis Elimination Programme (Central TB Division)',
    administeringAuthority: 'Central TB Division, MoHFW & State/District TB Cells',
    userFeePolicy: 'Free diagnostic testing across public Designated Microscopy Centres (DMCs), NAAT sites, IRLs, and notified NTEP-linked centres.',
    eligibleBeneficiaries: 'Presumptive TB patients (pulmonary/extrapulmonary) and contacts referred by public or notified providers.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    primarySourceId: 'ntep-tbc-india',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '1800-11-6666 (Nikshay Sampark)',
    notes: 'Sputum samples from PHCs/DMCs are often transported to CHC/DH CBNAAT/TrueNat or State IRLs for Culture & DST without requiring patient travel.',
  }),
  IDSP_SURVEILLANCE: Object.freeze({
    id: 'idsp_surveillance',
    shortName: 'IDSP / IPHL Public Health Surveillance',
    fullName: 'Integrated Disease Surveillance Programme & Integrated Public Health Labs',
    administeringAuthority: 'NCDC / State & District Surveillance Units (DSU)',
    userFeePolicy: 'Free for notified public-health outbreak, cluster, and sentinel surveillance referrals at DPHLs and State Referral Labs.',
    eligibleBeneficiaries: 'Suspected outbreak/notifiable infectious-disease cases referred through treating facilities or District Surveillance Units.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    primarySourceId: 'idsp-ncdc',
    officialSourceUrl: 'https://idsp.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '1075 / District Surveillance Unit',
    notes: 'Confirmatory viral/bacterial outbreak specimens move through DPHL -> State Referral Lab -> NCDC/ICMR-VRDL chains.',
  }),
  NVHCP_HEPATITIS: Object.freeze({
    id: 'nvhcp_hepatitis',
    shortName: 'NVHCP (Viral Hepatitis)',
    fullName: 'National Viral Hepatitis Control Programme',
    administeringAuthority: 'MoHFW & State NVHCP Nodal Units',
    userFeePolicy: 'Free screening and programme-linked confirmatory viral load testing at designated Model Treatment Centres / State Referral Labs.',
    eligibleBeneficiaries: 'High-risk groups, pregnant women, blood-bank/dialysis screening referrals, and clinically suspected Hepatitis B/C cases.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    primarySourceId: 'nvhcp-mohfw',
    officialSourceUrl: 'https://nvhcp.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '104 / 1075',
    notes: 'Rapid screening begins at PHC/CHC/DH; HBV DNA / HCV RNA viral load testing is routed to designated Model Treatment Centres or State Labs.',
  }),
  NCVBDC_VECTOR: Object.freeze({
    id: 'ncvbdc_vector',
    shortName: 'NCVBDC (Malaria, Dengue, Chikungunya, JE)',
    fullName: 'National Center for Vector Borne Diseases Control',
    administeringAuthority: 'NCVBDC, MoHFW & State Vector Borne Disease Control Units',
    userFeePolicy: 'Free Malaria RDT/microscopy at ASHA/SHC/PHC and free ELISA testing at designated Sentinel Surveillance Hospitals (SSHs).',
    eligibleBeneficiaries: 'Febrile cases meeting clinical suspicion criteria at public facilities or referred to Sentinel Surveillance Hospitals.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    primarySourceId: 'ncvbdc-mohfw',
    officialSourceUrl: 'https://ncvbdc.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '104 / 1075',
    notes: 'IgM MAC-ELISA for Dengue/Chikungunya/JE is concentrated at designated Sentinel Surveillance Hospitals (SSHs) and Apex Referral Labs (ARLs).',
  }),
  NP_NCD: Object.freeze({
    id: 'np_ncd',
    shortName: 'NP-NCD (Diabetes, Hypertension & Cancer Screening)',
    fullName: 'National Programme for Prevention and Control of Non-Communicable Diseases',
    administeringAuthority: 'MoHFW & State NCD Cells',
    userFeePolicy: 'Free opportunistic and population-based screening at SHC-AAM/PHC/CHC and referral diagnostics at CHC/DH NCD Clinics.',
    eligibleBeneficiaries: 'Adults (typically 30+ years for population screening) and clinically suspected NCD patients at public facilities.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    primarySourceId: 'nhm-free-diagnostics',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '104 / 1075',
    notes: 'Initial screening at SHC-AAM/PHC; confirmatory HbA1c, renal/lipid panels, and biopsy/histopathology referrals happen at CHC/DH/Medical College.',
  }),
  NACP_NACO: Object.freeze({
    id: 'nacp_naco',
    shortName: 'NACP / NACO (ICTC, CD4 & Viral Load)',
    fullName: 'National AIDS Control Programme (ICTC & Reference Lab Network)',
    administeringAuthority: 'National AIDS Control Organisation (NACO) & State AIDS Control Societies (SACS)',
    userFeePolicy: 'Free and confidential HIV counselling/testing at ICTCs and free CD4 / Viral Load / EID testing through ART Centres & SRL/NRLs.',
    eligibleBeneficiaries: 'Any voluntary walk-in client at an ICTC, pregnant women, TB/STI referrals, and PLHIV registered at ART Centres.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    primarySourceId: 'naco-icmc-srl',
    officialSourceUrl: 'https://naco.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '1097 (National AIDS Helpline)',
    notes: 'Confirmatory indeterminate cases and Viral Load/EID samples are referred from ICTC/ART Centres to SACS-linked State or National Reference Labs.',
  }),
  JSSK_PMSMA: Object.freeze({
    id: 'jssk_pmsma',
    shortName: 'JSSK & PMSMA (Maternal & Newborn Diagnostics)',
    fullName: 'Janani Shishu Suraksha Karyakram & Pradhan Mantri Surakshit Matritva Abhiyan',
    administeringAuthority: 'Maternal & Child Health Division, MoHFW & State NHM',
    userFeePolicy: 'Zero out-of-pocket charges for entitled essential antenatal & sick-newborn diagnostics at public facilities (and designated PMSMA referral sessions).',
    eligibleBeneficiaries: 'Pregnant women and sick newborns/infants (up to 1 year under JSSK norms) accessing public health facilities.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    primarySourceId: 'pmsma-jssk-nhm',
    officialSourceUrl: 'https://pmsma.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '104 / 1075',
    notes: 'Routine blood/urine/OGTT tests are available at PHC/CHC; antenatal ultrasound referrals go to CHC/DH or State-empanelled PMSMA centres.',
  }),
  AB_PMJAY_INPATIENT: Object.freeze({
    id: 'ab_pmjay_inpatient',
    shortName: 'AB-PMJAY (Empanelled Inpatient Package Diagnostics)',
    fullName: 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana — Package-Linked Diagnostics',
    administeringAuthority: 'National Health Authority (NHA) & State Health Agencies (SHA)',
    userFeePolicy: 'Cashless ONLY when bundled within an authorised inpatient hospitalisation package (plus notified pre-/post-hospitalisation window) at an empanelled hospital.',
    eligibleBeneficiaries: 'Verified AB-PMJAY beneficiary families undergoing authorised inpatient / day-care treatment at empanelled hospitals.',
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    primarySourceId: 'ab-pmjay-nha',
    officialSourceUrl: 'https://pmjay.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    helpline: '14555 (AB-PMJAY Helpline)',
    notes: 'Does NOT cover standalone OPD diagnostic tests outside an authorised package; citizens seeking OPD tests should check NHM Free Diagnostics at public clinics.',
  }),
});

export const DIAGNOSTIC_TEST_CATALOG = Object.freeze([
  {
    id: 'haemoglobin-cbc',
    name: 'Haemoglobin & Complete Blood Count (CBC)',
    category: 'haematology',
    keywords: Object.freeze(['hb', 'haemoglobin', 'hemoglobin', 'cbc', 'anemia', 'anaemia', 'blood count', 'platelets']),
    specimenType: 'Venous / capillary blood',
    programmeIds: Object.freeze(['nhm_fdsi', 'jssk_pmsma', 'ab_pmjay_inpatient']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    tierAvailabilityNote:
      'Haemoglobin (point-of-care/photometer) starts at SHC-AAM/PHC; automated 3-part/5-part CBC is typically at PHC/CHC/SDH/DH.',
    referralCondition: REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING,
    referralLabLevel: 'PHC / CHC / District Hospital Lab (or hub-and-spoke collection)',
    preparationReminder: 'Routine blood draw; ask the facility counter if morning OPD cut-off timings apply.',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'blood-glucose-hba1c',
    name: 'Blood Glucose (FBS/RBS/OGTT) & HbA1c',
    category: 'biochemistry_ncd',
    keywords: Object.freeze(['sugar', 'glucose', 'diabetes', 'hba1c', 'ogtt', 'fasting blood sugar']),
    specimenType: 'Blood (capillary/venous)',
    programmeIds: Object.freeze(['np_ncd', 'nhm_fdsi', 'jssk_pmsma']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    tierAvailabilityNote:
      'Point-of-care random blood glucose is available at SHC-AAM/PHC; OGTT and HbA1c are generally available at CHC/DH or via hub-and-spoke transport.',
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    referralLabLevel: 'CHC / District Hospital NCD Laboratory',
    preparationReminder:
      'Ask the ordering clinician or lab counter beforehand whether fasting or an oral glucose challenge timing is required for your ordered test.',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'tb-sputum-afb-microscopy',
    name: 'TB Sputum Microscopy (AFB / Designated Microscopy Centre)',
    category: 'tuberculosis',
    keywords: Object.freeze(['tb', 'tuberculosis', 'sputum', 'afb', 'cough', 'dmc', 'microscopy']),
    specimenType: 'Sputum (spot & morning samples as instructed by DMC)',
    programmeIds: Object.freeze(['ntep_tb', 'nhm_fdsi']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    tierAvailabilityNote:
      'Available at Designated Microscopy Centres (DMCs) located in PHCs, CHCs, and District Hospitals; SHC-AAM/ASHA can link presumptive cases.',
    referralCondition: REFERRAL_CONDITIONS.PROGRAMME_REFERRAL_AND_ID_LINKAGE,
    referralLabLevel: 'NTEP Designated Microscopy Centre (DMC)',
    preparationReminder:
      'Collect sterile sputum containers directly from the DMC/PHC staff and follow their container-handling instructions.',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'tb-naat-cbnaat-truenat',
    name: 'Rapid Molecular TB & Rifampicin Resistance Test (CBNAAT / TrueNat)',
    category: 'tuberculosis',
    keywords: Object.freeze(['cbnaat', 'truenat', 'xpert', 'naat', 'tb molecular', 'rifampicin', 'mdr tb']),
    specimenType: 'Sputum or clinician-collected extrapulmonary specimen',
    programmeIds: Object.freeze(['ntep_tb']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    tierAvailabilityNote:
      'Hosted at designated CHCs, SDHs, District Hospitals, and Medical Colleges; PHCs frequently transport specimens via NTEP courier.',
    referralCondition: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    referralLabLevel: 'NTEP Block/District NAAT Hub (CBNAAT / TrueNat)',
    preparationReminder:
      'Confirm at your PHC/DMC whether your specimen can be transported by NTEP courier so you may not need to travel to the district NAAT hub.',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'tb-culture-dst-lpa',
    name: 'TB Culture, Line Probe Assay (LPA) & Drug Susceptibility Testing (C&DST)',
    category: 'tuberculosis',
    keywords: Object.freeze(['tb culture', 'dst', 'lpa', 'drug susceptibility', 'irl', 'nrl', 'xdr']),
    specimenType: 'Sputum / clinical isolate forwarded by NTEP facility',
    programmeIds: Object.freeze(['ntep_tb']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    tierAvailabilityNote:
      'Conducted exclusively at NTEP-certified Intermediate Reference Laboratories (IRLs), Medical College C&DST labs, and National Reference Laboratories (NRLs).',
    referralCondition: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    referralLabLevel: 'NTEP Intermediate Reference Laboratory (IRL) / NRL',
    preparationReminder:
      'Citizens normally submit specimens through the District TB Centre (DTC) or DR-TB Centre rather than walking directly into an IRL/NRL.',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'malaria-rdt-microscopy',
    name: 'Malaria Rapid Diagnostic Test (RDT) & Blood Smear Microscopy',
    category: 'vector_borne',
    keywords: Object.freeze(['malaria', 'rdt', 'blood smear', 'fever', 'ncvbdc']),
    specimenType: 'Finger-prick / venous blood',
    programmeIds: Object.freeze(['ncvbdc_vector', 'nhm_fdsi']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    tierAvailabilityNote:
      'Bivalent Malaria RDT is available down to ASHA/SHC-AAM level; microscopy confirmation is available at PHC/CHC/DH.',
    referralCondition: REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING,
    referralLabLevel: 'SHC-AAM / PHC / CHC Fever Clinic',
    preparationReminder: 'No fasting needed; carry prior fever-clinic notes if referred from an outreach worker.',
    officialSourceUrl: 'https://ncvbdc.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'dengue-chikungunya-je-elisa',
    name: 'Dengue NS1 / IgM ELISA, Chikungunya & Japanese Encephalitis Confirmatory Testing',
    category: 'vector_borne',
    keywords: Object.freeze(['dengue', 'ns1', 'igm', 'elisa', 'chikungunya', 'japanese encephalitis', 'je', 'sentinel']),
    specimenType: 'Serum / CSF (clinical referral)',
    programmeIds: Object.freeze(['ncvbdc_vector', 'idsp_surveillance']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    tierAvailabilityNote:
      'Programme-confirmed IgM MAC-ELISA is performed at NCVBDC-designated Sentinel Surveillance Hospitals (SSHs) and Apex Referral Labs (ARLs), not routine SHCs.',
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    referralLabLevel: 'NCVBDC Sentinel Surveillance Hospital (SSH) / Apex Referral Lab (ARL)',
    preparationReminder:
      'Bring the referring PHC/CHC/DH Medical Officer slip; confirm whether the PHC forwards the serum sample or requires patient referral.',
    officialSourceUrl: 'https://ncvbdc.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'viral-hepatitis-screening-viral-load',
    name: 'Hepatitis B & C Screening and Viral Load (HBV DNA / HCV RNA PCR)',
    category: 'viral_hepatitis',
    keywords: Object.freeze(['hepatitis', 'hbv', 'hcv', 'hbsag', 'anti-hcv', 'viral load', 'nvhcp', 'jaundice']),
    specimenType: 'Venous blood / plasma',
    programmeIds: Object.freeze(['nvhcp_hepatitis', 'nhm_fdsi', 'jssk_pmsma']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    tierAvailabilityNote:
      'Rapid HBsAg/Anti-HCV screening is offered at PHC/CHC/DH; confirmatory HBV DNA and HCV RNA viral load testing is routed to NVHCP Model Treatment Centres / State Referral Labs.',
    referralCondition: REFERRAL_CONDITIONS.PROGRAMME_REFERRAL_AND_ID_LINKAGE,
    referralLabLevel: 'NVHCP Model Treatment Centre / State Viral Load Referral Lab',
    preparationReminder:
      'Carry screening slip and prior liver clinic notes offline; verify specimen collection days at the District Hospital NVHCP clinic.',
    officialSourceUrl: 'https://nvhcp.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'hiv-ictc-cd4-viral-load',
    name: 'HIV Screening (ICTC) and Confirmatory CD4 / Viral Load / EID Referral',
    category: 'hiv_aids',
    keywords: Object.freeze(['hiv', 'ictc', 'cd4', 'viral load', 'eid', 'naco', 'srl', 'art']),
    specimenType: 'Blood / dried blood spot (EID)',
    programmeIds: Object.freeze(['nacp_naco', 'jssk_pmsma']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    tierAvailabilityNote:
      'Confidential rapid screening is at PHC/CHC/DH ICTCs; CD4, Viral Load, and Early Infant Diagnosis (EID) are referred through ART Centres to SRLs/NRLs.',
    referralCondition: REFERRAL_CONDITIONS.PROGRAMME_REFERRAL_AND_ID_LINKAGE,
    referralLabLevel: 'NACO Integrated Counselling & Testing Centre (ICTC) -> SRL / NRL',
    preparationReminder:
      'Confidentiality applies by law; attend pre-test counselling at the ICTC and verify sample-collection schedule at the ART/ICTC desk.',
    officialSourceUrl: 'https://naco.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'liver-kidney-lipid-biochemistry',
    name: 'Liver Function (LFT), Kidney Function (KFT / Creatinine) & Lipid Profile',
    category: 'biochemistry_ncd',
    keywords: Object.freeze(['lft', 'kft', 'creatinine', 'lipid', 'cholesterol', 'liver', 'kidney', 'renal']),
    specimenType: 'Venous blood',
    programmeIds: Object.freeze(['nhm_fdsi', 'np_ncd', 'ab_pmjay_inpatient']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    tierAvailabilityNote:
      'Generally provisioned at CHC, SDH, and District Hospitals under NHM FDSI (or via hub-and-spoke collection from PHCs where implemented).',
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    referralLabLevel: 'CHC / SDH / District Hospital Biochemistry Lab',
    preparationReminder:
      'Ask the ordering doctor or lab phlebotomy counter whether fasting is required before your sample draw.',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'antenatal-panel-and-ultrasound-referral',
    name: 'Antenatal Care Lab Panel & Referral Obstetric Ultrasound (JSSK / PMSMA)',
    category: 'maternal_newborn',
    keywords: Object.freeze(['anc', 'antenatal', 'pregnancy', 'ultrasound', 'usg', 'jssk', 'pmsma', 'blood group']),
    specimenType: 'Blood, urine & imaging referral',
    programmeIds: Object.freeze(['jssk_pmsma', 'nhm_fdsi']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_BLOCK,
      FACILITY_TIERS.SDH_DH,
    ]),
    tierAvailabilityNote:
      'Essential Hb/urine/glucose/blood-group tests at PHC/CHC; obstetric ultrasound is available at equipped CHC/SDH/DH or PMSMA-empanelled referral centres.',
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    referralLabLevel: 'PHC/CHC Lab & DH / PMSMA Referral Imaging Centre',
    preparationReminder:
      'Carry your MCP (Mother & Child Protection) card offline and confirm ultrasound slot/hydration guidance with the maternity desk.',
    officialSourceUrl: 'https://pmsma.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'outbreak-vrdl-dphl-referral',
    name: 'Outbreak & Emerging Viral/Bacterial Surveillance Panel (IDSP / DPHL / ICMR-VRDL)',
    category: 'surveillance_reference',
    keywords: Object.freeze(['idsp', 'vrdl', 'outbreak', 'dphl', 'rt-pcr', 'leptospirosis', 'scrub typhus', 'sequencing']),
    specimenType: 'Swab / serum / stool / water-linked clinical specimen',
    programmeIds: Object.freeze(['idsp_surveillance']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
      FACILITY_TIERS.APEX_NRL,
    ]),
    tierAvailabilityNote:
      'Handled through District Public Health Labs (DPHLs), Medical College VRDLs, and NCDC/ICMR reference labs on institutional/surveillance referral.',
    referralCondition: REFERRAL_CONDITIONS.INSTITUTIONAL_SURVEILLANCE_REFERRAL,
    referralLabLevel: 'District Public Health Lab (DPHL) -> State / ICMR-VRDL / NCDC',
    preparationReminder:
      'Do not travel directly to a VRDL or NCDC lab without confirmation from the treating hospital or District Surveillance Unit.',
    officialSourceUrl: 'https://idsp.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'inpatient-ct-mri-package-diagnostics',
    name: 'Advanced Inpatient Diagnostics (CT / MRI / Specialised Pathology under AB-PMJAY)',
    category: 'inpatient_imaging',
    keywords: Object.freeze(['ct', 'mri', 'scan', 'pmjay', 'ayushman', 'inpatient', 'biopsy']),
    specimenType: 'Imaging / surgical pathology during hospitalisation',
    programmeIds: Object.freeze(['ab_pmjay_inpatient', 'nhm_fdsi']),
    eligibleFacilityTiers: Object.freeze([
      FACILITY_TIERS.SDH_DH,
      FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    ]),
    tierAvailabilityNote:
      'Under AB-PMJAY, covered only as part of an approved empanelled inpatient package; standalone OPD CT/MRI availability depends on State NHM PPP/DH radiology policies.',
    referralCondition: REFERRAL_CONDITIONS.INPATIENT_OR_EMPANELLED_PACKAGE_ONLY,
    referralLabLevel: 'District Hospital Radiology / Empanelled AB-PMJAY Hospital',
    preparationReminder:
      'Verify with the Ayushman Mitra / hospital helpdesk before testing whether the scan is covered in your inpatient package or requires separate OPD State-scheme rules.',
    officialSourceUrl: 'https://pmjay.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
]);

export const OFFICIAL_REFERRAL_LAB_DIRECTORY = Object.freeze([
  {
    id: 'ncdc-national-reference-delhi',
    name: 'National Centre for Disease Control (NCDC) — National Public Health & Reference Laboratories',
    labCategory: 'Apex / National Public Health Reference Lab',
    facilityTier: FACILITY_TIERS.APEX_NRL,
    stateCode: 'DL',
    cityOrScope: 'New Delhi (National Referral Network)',
    programmeIds: Object.freeze(['idsp_surveillance', 'ncvbdc_vector']),
    referralCondition: REFERRAL_CONDITIONS.INSTITUTIONAL_SURVEILLANCE_REFERRAL,
    directCitizenWalkIn: false,
    addressSummary: '22, Sham Nath Marg, Civil Lines, Delhi (Institutional specimen referral via State/District Surveillance Units)',
    helpline: '1075 (National Health Helpline)',
    officialSourceUrl: 'https://ncdc.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'ntep-nrl-nitrd-delhi',
    name: 'National Institute of Tuberculosis and Respiratory Diseases (NITRD) — NTEP National Reference Lab',
    labCategory: 'NTEP National Reference Laboratory (NRL)',
    facilityTier: FACILITY_TIERS.APEX_NRL,
    stateCode: 'DL',
    cityOrScope: 'New Delhi (National TB Reference Network)',
    programmeIds: Object.freeze(['ntep_tb']),
    referralCondition: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    directCitizenWalkIn: false,
    addressSummary: 'Sri Aurobindo Marg, Near Qutab Minar, New Delhi (Culture & DST referrals routed via DTC / IRL)',
    helpline: '1800-11-6666 (Nikshay Sampark)',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'ntep-nrl-nirt-chennai',
    name: 'ICMR–National Institute for Research in Tuberculosis (NIRT) — NTEP National Reference Lab',
    labCategory: 'NTEP National Reference Laboratory (NRL)',
    facilityTier: FACILITY_TIERS.APEX_NRL,
    stateCode: 'TN',
    cityOrScope: 'Chennai, Tamil Nadu (Southern Regional / National TB Reference)',
    programmeIds: Object.freeze(['ntep_tb']),
    referralCondition: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    directCitizenWalkIn: false,
    addressSummary: 'Chetpet, Chennai, Tamil Nadu (C&DST referral specimens routed through State IRL / DTC)',
    helpline: '1800-11-6666 (Nikshay Sampark)',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'icmr-niv-pune-apex',
    name: 'ICMR–National Institute of Virology (NIV) & VRDL Apex Reference Lab',
    labCategory: 'Apex Virology & Vector-Borne Reference Lab',
    facilityTier: FACILITY_TIERS.APEX_NRL,
    stateCode: 'MH',
    cityOrScope: 'Pune, Maharashtra (National Virology & NCVBDC Apex Referral)',
    programmeIds: Object.freeze(['idsp_surveillance', 'ncvbdc_vector']),
    referralCondition: REFERRAL_CONDITIONS.INSTITUTIONAL_SURVEILLANCE_REFERRAL,
    directCitizenWalkIn: false,
    addressSummary: 'Pune, Maharashtra (Specimens forwarded by State Surveillance Units / Sentinel Hospitals / VRDLs)',
    helpline: '1075',
    officialSourceUrl: 'https://www.icmr.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'state-irl-and-dphl-network',
    name: 'State Intermediate Reference Laboratories (IRLs) & Medical College VRDLs',
    labCategory: 'State Confirmatory Referral Lab (TB IRL / NACO SRL / NVHCP / VRDL)',
    facilityTier: FACILITY_TIERS.MEDICAL_COLLEGE_SRL,
    stateCode: 'NATIONAL',
    cityOrScope: 'State capitals & Government Medical Colleges nationwide',
    programmeIds: Object.freeze(['ntep_tb', 'nvhcp_hepatitis', 'nacp_naco', 'idsp_surveillance']),
    referralCondition: REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT,
    directCitizenWalkIn: false,
    addressSummary: 'Located within State TB Demonstration & Training Centres (STDCs) and designated Government Medical Colleges; consult District Hospital / State Helpline 104 for exact state lab address.',
    helpline: '104 (State Health Helpline) / 1075',
    officialSourceUrl: 'https://mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'district-integrated-public-health-lab',
    name: 'District Hospital Integrated Public Health Laboratory (DPHL / IPHL) & Sentinel Surveillance Hospital',
    labCategory: 'District Referral Laboratory (NHM FDSI / IDSP / NCVBDC SSH / NTEP NAAT)',
    facilityTier: FACILITY_TIERS.SDH_DH,
    stateCode: 'NATIONAL',
    cityOrScope: 'Every District Headquarters (District Hospital / Civil Hospital)',
    programmeIds: Object.freeze([
      'nhm_fdsi',
      'ntep_tb',
      'idsp_surveillance',
      'ncvbdc_vector',
      'nvhcp_hepatitis',
      'np_ncd',
      'jssk_pmsma',
    ]),
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    directCitizenWalkIn: false,
    addressSummary: 'District / Civil Hospital Laboratory Wing (serves both referred outpatients with OPD slip and specimens transported from Block CHCs/PHCs).',
    helpline: '104 (State Health Helpline)',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'block-chc-bphu-hub',
    name: 'Block Community Health Centre (CHC) & Block Public Health Unit (BPHU) Hub',
    labCategory: 'Block Diagnostic & Sample-Collection Hub',
    facilityTier: FACILITY_TIERS.CHC_BLOCK,
    stateCode: 'NATIONAL',
    cityOrScope: 'Block / Taluka level nationwide',
    programmeIds: Object.freeze(['nhm_fdsi', 'ntep_tb', 'np_ncd', 'jssk_pmsma']),
    referralCondition: REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP,
    directCitizenWalkIn: true,
    addressSummary: 'Block CHC OPD Laboratory & BPHU coordination desk; confirm local sample-transport cut-off timings before visiting.',
    helpline: '104 (State Health Helpline)',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
  {
    id: 'phc-dmc-ictc-spoke',
    name: 'PHC / UPHC Laboratory, NTEP Designated Microscopy Centre (DMC) & ICTC',
    labCategory: 'Primary Screening & Spoke Collection Centre',
    facilityTier: FACILITY_TIERS.PHC_UPHC,
    stateCode: 'NATIONAL',
    cityOrScope: 'Gram Panchayat cluster / Urban Ward level nationwide',
    programmeIds: Object.freeze([
      'nhm_fdsi',
      'ntep_tb',
      'ncvbdc_vector',
      'nacp_naco',
      'np_ncd',
      'jssk_pmsma',
    ]),
    referralCondition: REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING,
    directCitizenWalkIn: true,
    addressSummary: 'Nearest Primary Health Centre / Urban PHC; acts as primary testing site and hub-and-spoke collection point.',
    helpline: '104 (State Health Helpline)',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
  },
]);

export const STATE_HEALTH_LAB_PORTALS = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'National / All-India Public Health Guidance',
    healthAuthority: 'Ministry of Health & Family Welfare (MoHFW) & NHM',
    portalUrl: 'https://nhm.gov.in',
    helpline: '104 (State Health Helpline) / 1075 (National Health Helpline)',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Select your specific State/UT or call 104 to confirm State-specific NHM Free Diagnostics lists and district referral lab addresses.',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi',
    healthAuthority: 'Directorate General of Health Services, Govt. of NCT of Delhi',
    portalUrl: 'https://health.delhigovt.nic.in',
    helpline: '1031 / 104 / 1075',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Includes Delhi Government Hospitals, Mohalla Clinics / UPHCs, and central NCDC / NITRD referral nodes.',
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    healthAuthority: 'Department of Health & Family Welfare, Govt. of Karnataka',
    portalUrl: 'https://hfwcom.karnataka.gov.in',
    helpline: '104 (Arogya Sahayavani)',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'District Hospitals, Taluka CHCs, PHCs, and Namma Clinics operate under State NHM Free Diagnostics schedules.',
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    healthAuthority: 'Directorate of Health Services, Govt. of Kerala',
    portalUrl: 'https://dhs.kerala.gov.in',
    helpline: '1056 (DISHA) / 104',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Family Health Centres (FHCs), CHCs, Taluk/District Hospitals, and Public Health Labs publish local diagnostic schedules through DHS Kerala.',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    healthAuthority: 'Public Health Department, Govt. of Maharashtra',
    portalUrl: 'https://arogya.maharashtra.gov.in',
    helpline: '104 / 108',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Covers Sub-Centres, PHCs, Rural Hospitals (RH/CHC), District Civil Hospitals, and State Public Health Labs (Pune/Mumbai/Nagpur/etc.).',
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    healthAuthority: 'Medical, Health & Family Welfare Department, Govt. of Rajasthan',
    portalUrl: 'https://health.rajasthan.gov.in',
    helpline: '104 / 108',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Mukhyamantri Nishulk Janch Yojana aligns with NHM Free Diagnostics across PHCs, CHCs, and District Hospitals.',
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    healthAuthority: 'Health & Family Welfare Department, Govt. of Tamil Nadu',
    portalUrl: 'https://www.tnhealth.tn.gov.in',
    helpline: '104 (Tamil Nadu Health Helpline)',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Covers PHCs, Upgraded PHCs/CHCs, District Headquarters Hospitals, King Institute/NIRT/Medical College referral labs.',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    healthAuthority: 'Directorate of Medical & Health Services, Govt. of Uttar Pradesh',
    portalUrl: 'https://dgmhup.gov.in',
    helpline: '104 / 1075 / 108',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Covers Ayushman Arogya Mandirs, PHCs, CHCs, District Hospitals, and State/Medical College referral laboratories.',
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    healthAuthority: 'Department of Health & Family Welfare, Govt. of West Bengal',
    portalUrl: 'https://www.wbhealth.gov.in',
    helpline: '104 / 1800-313-444222',
    grievanceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
    notes: 'Fair Price Diagnostic Centres, PHCs, Rural Hospitals, District Hospitals, and School of Tropical Medicine / Medical College labs.',
  }),
});

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const BLOCKED_MEDICAL_AND_PII_FIELDS = Object.freeze([
  'patientName',
  'fullName',
  'aadhaar',
  'aadhar',
  'abhaId',
  'abhaNumber',
  'nikshayId',
  'uhid',
  'mrn',
  'pmjayId',
  'phone',
  'mobile',
  'email',
  'dob',
  'dateOfBirth',
  'address',
  'reportFile',
  'reportAttachment',
  'labReportPdf',
  'prescriptionUpload',
  'testResults',
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { label: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'indian_mobile', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { label: 'email_address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { label: 'abha_or_health_id', regex: /\b\d{2}-\d{4}-\d{4}-\d{4}\b/g },
  { label: 'explicit_health_or_id_tag', regex: /\b(?:uhid|mrn|nikshay|abha|pmjay|case|sample)\s*[:#=-]?\s*[A-Z0-9-]{5,}/gi },
  { label: 'embedded_file_uri', regex: /\b(?:file:\/\/|data:[a-z0-9/+.-]+;base64,|blob:)\S+/gi },
]);

const CLINICAL_INTERPRETATION_PATTERNS = Object.freeze([
  /\b(?:interpret|explain|read|analyse|analyze)\s+(?:my|this|the)?\s*(?:lab|test|blood|pathology|report|result|values?)\b/i,
  /\b(?:is\s+this\s+normal|normal\s+range|reference\s+range|high\s+or\s+low|abnormal\s+result)\b/i,
  /\b(?:diagnose|what\s+disease|do\s+i\s+have|which\s+test\s+should\s+i\s+(?:take|do|get))\b/i,
  /\b(?:ct\s*value|viral\s*load\s*of|creatinine\s*(?:is|of|=)|hba1c\s*(?:is|of|=)|platelet\s*count\s*(?:is|of|=)|sgpt|sgot|bilirubin\s*(?:is|of|=))\b/i,
  /\b(?:positive\s+or\s+negative|tested\s+positive|what\s+medicine|start\s+treatment)\b/i,
]);

const LIVE_AVAILABILITY_QUERY_PATTERNS = Object.freeze([
  /\b(?:available\s+today|open\s+now|right\s+now|live\s+availability|in\s+stock|reagent\s+stock)\b/i,
  /\b(?:book\s+(?:an?\s+)?appointment|slot\s+available|slots?\s+today|queue\s+length|waiting\s+time)\b/i,
  /\b(?:is\s+the\s+machine\s+working|is\s+lab\s+open\s+today|today'?s\s+schedule)\b/i,
]);

const EMERGENCY_SYMPTOM_PATTERNS = Object.freeze([
  /\b(?:chest\s+pain|difficulty\s+breathing|shortness\s+of\s+breath|unconscious|seizure|heavy\s+bleeding|stroke)\b/i,
  /\b(?:emergency|urgent\s+hospital|critical\s+condition|collapse)\b/i,
]);

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isOfficialGovUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return {
      isValidDate: false,
      ageDays: null,
      status: 'stale',
      needsReverification: true,
      banner: 'Verification date is missing or invalid; confirm directly with the health facility.',
    };
  }
  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const ref =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate}T00:00:00Z`)
        : new Date(referenceDate);

  if (Number.isNaN(ref.getTime())) {
    return {
      isValidDate: true,
      ageDays: null,
      status: 'unknown_reference',
      needsReverification: true,
      banner: 'Reference date unavailable; verify source currency directly.',
    };
  }

  const refDayMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const ageDays = Math.max(0, Math.floor((refDayMs - verifiedMs) / 86400000));

  if (ageDays > STALE_SOURCE_MAX_AGE_DAYS) {
    return {
      isValidDate: true,
      ageDays,
      status: 'stale',
      needsReverification: true,
      banner: `Source last verified ${ageDays} days ago (> ${STALE_SOURCE_MAX_AGE_DAYS} days). Needs re-verification at the official portal or facility.`,
    };
  }
  if (ageDays > FRESH_SOURCE_MAX_AGE_DAYS) {
    return {
      isValidDate: true,
      ageDays,
      status: 'aging',
      needsReverification: false,
      banner: `Source verified ${ageDays} days ago; check official portal for recent circular updates.`,
    };
  }
  return {
    isValidDate: true,
    ageDays,
    status: 'fresh',
    needsReverification: false,
    banner: `Verified within ${FRESH_SOURCE_MAX_AGE_DAYS} days (${lastVerified}).`,
  };
}

export function redactSensitiveIdentifiers(inputText) {
  const raw = normalizeText(inputText).slice(0, MAX_NOTE_LENGTH);
  if (!raw) {
    return { redactedText: '', hadSensitiveContent: false, matchedCategories: [] };
  }
  let redacted = raw;
  const matchedCategories = [];

  for (const { label, regex } of SENSITIVE_PII_PATTERNS) {
    const freshRegex = new RegExp(regex.source, regex.flags);
    if (freshRegex.test(redacted)) {
      matchedCategories.push(label);
      redacted = redacted.replace(new RegExp(regex.source, regex.flags), '[REDACTED_OFFLINE_ONLY]');
    }
  }

  return {
    redactedText: redacted,
    hadSensitiveContent: matchedCategories.length > 0,
    matchedCategories,
  };
}

export function inspectPrivacyAndClinicalBoundaries(payload = {}) {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const blockedFields = [];

  for (const key of Object.keys(safePayload)) {
    if (BLOCKED_MEDICAL_AND_PII_FIELDS.includes(key) && normalizeText(String(safePayload[key] ?? ''))) {
      blockedFields.push(key);
    }
  }

  const combinedText = [safePayload.query, safePayload.noteText, safePayload.testName]
    .filter((v) => typeof v === 'string' && v.trim())
    .join(' ');

  const piiAudit = redactSensitiveIdentifiers(combinedText);
  const clinicalInterpretationRequested = CLINICAL_INTERPRETATION_PATTERNS.some((p) => p.test(combinedText));
  const emergencyMentioned = EMERGENCY_SYMPTOM_PATTERNS.some((p) => p.test(combinedText));

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    collectsMedicalRecords: false,
    providesClinicalInterpretation: false,
    blockedFields,
    hasBlockedFields: blockedFields.length > 0,
    hasSensitivePiiInText: piiAudit.hadSensitiveContent,
    piiCategories: piiAudit.matchedCategories,
    sanitizedText: piiAudit.redactedText,
    clinicalInterpretationRefused: clinicalInterpretationRequested,
    emergencyEscalationRecommended: emergencyMentioned,
    clinicalBoundaryNotice: CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_NO_UPLOAD_NOTICE,
  };
}

export function separateEntitlementFromLiveAvailability({
  programmeId = null,
  testId = null,
  facilityTier = null,
  stateCode = 'NATIONAL',
} = {}) {
  const programme = programmeId ? PUBLIC_HEALTH_PROGRAMMES[programmeId.toUpperCase()] || Object.values(PUBLIC_HEALTH_PROGRAMMES).find((p) => p.id === programmeId) : null;
  const test = testId ? DIAGNOSTIC_TEST_CATALOG.find((t) => t.id === testId) : null;
  const normalizedTier = facilityTier && FACILITY_TIER_PROFILES[facilityTier] ? facilityTier : null;

  return {
    entitlementPolicy: {
      isPolicyGuidanceOnly: true,
      programmeId: programme ? programme.id : null,
      programmeName: programme ? programme.fullName : null,
      testId: test ? test.id : null,
      testName: test ? test.name : null,
      eligibleFacilityTiers: test ? test.eligibleFacilityTiers : programme ? programme.eligibleFacilityTiers : [],
      requestedFacilityTier: normalizedTier,
      userFeePolicy: programme ? programme.userFeePolicy : 'Depends on applicable notified State/Central scheme and facility tier.',
      referralCondition: test ? REFERRAL_CONDITION_DETAILS[test.referralCondition] : null,
    },
    liveAvailabilityAndScheduling: {
      status: 'not_verified_live',
      liveTestAvailabilityConfirmed: false,
      reagentStockConfirmed: false,
      equipmentUptimeConfirmed: false,
      appointmentBookingSupported: false,
      liveQueueWaitTimeKnown: false,
      recommendedVerificationStep:
        `Confirm live reagent stock, phlebotomy cut-off hours, and slot availability directly with the ${normalizedTier ? FACILITY_TIER_PROFILES[normalizedTier].label : 'public facility'} desk or State Health Helpline (${(STATE_HEALTH_LAB_PORTALS[normalizeText(stateCode).toUpperCase()] || STATE_HEALTH_LAB_PORTALS.NATIONAL).helpline}) before travelling.`,
    },
    distinctionNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
  };
}

export function classifyDiagnosticNavigationQuery(input = {}) {
  const safeInput = typeof input === 'string' ? { query: input } : (input && typeof input === 'object' ? input : {});
  const query = normalizeText(safeInput.query);
  const boundary = inspectPrivacyAndClinicalBoundaries(safeInput);

  const asksLiveAvailability = LIVE_AVAILABILITY_QUERY_PATTERNS.some((p) => p.test(query));
  const asksClinicalInterpretation = boundary.clinicalInterpretationRefused;
  const asksEmergencyCare = boundary.emergencyEscalationRecommended;

  let primaryTrack = 'entitlement_and_referral_navigation';
  if (asksEmergencyCare) {
    primaryTrack = 'urgent_clinical_care_redirect';
  } else if (asksClinicalInterpretation) {
    primaryTrack = 'clinical_interpretation_refused_route_to_clinician';
  } else if (asksLiveAvailability) {
    primaryTrack = 'live_availability_distinction_confirm_at_facility';
  }

  return {
    primaryTrack,
    asksEntitlementOrReferral: !asksClinicalInterpretation && !asksEmergencyCare,
    asksLiveAvailabilityOrAppointment: asksLiveAvailability,
    asksClinicalInterpretation,
    asksEmergencyCare,
    liveAvailabilityConfirmed: false,
    clinicalInterpretationProvided: false,
    distinctionNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
    clinicalBoundaryNotice: CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    privacyAudit: boundary,
  };
}

export function searchProgrammeDiagnosticEntitlements({
  query = '',
  programmeId = '',
  facilityTier = '',
  category = '',
  referenceDate = new Date(),
} = {}) {
  const normalizedQuery = normalizeText(query).toLowerCase();
  const normalizedProgramme = normalizeText(programmeId).toLowerCase();
  const normalizedTier = normalizeText(facilityTier).toLowerCase();
  const normalizedCategory = normalizeText(category).toLowerCase();

  const matches = DIAGNOSTIC_TEST_CATALOG.filter((test) => {
    if (normalizedProgramme && !test.programmeIds.includes(normalizedProgramme)) return false;
    if (normalizedTier && !test.eligibleFacilityTiers.includes(normalizedTier)) return false;
    if (normalizedCategory && test.category !== normalizedCategory) return false;
    if (!normalizedQuery) return true;

    const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const haystack = [
      test.name,
      test.category,
      test.tierAvailabilityNote,
      test.referralLabLevel,
      ...test.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return queryTokens.every((token) => haystack.includes(token));
  }).map((test) => {
    const programmes = test.programmeIds
      .map((pid) => Object.values(PUBLIC_HEALTH_PROGRAMMES).find((p) => p.id === pid))
      .filter(Boolean)
      .map((p) => ({
        id: p.id,
        shortName: p.shortName,
        fullName: p.fullName,
        userFeePolicy: p.userFeePolicy,
        officialSourceUrl: p.officialSourceUrl,
        publicationDate: p.publicationDate,
        lastVerified: p.lastVerified,
        freshness: evaluateSourceFreshness(p.lastVerified, referenceDate),
      }));

    return {
      ...test,
      referralConditionDetails: REFERRAL_CONDITION_DETAILS[test.referralCondition],
      programmes,
      freshness: evaluateSourceFreshness(test.lastVerified, referenceDate),
      availabilityDisclaimer: separateEntitlementFromLiveAvailability({
        programmeId: test.programmeIds[0],
        testId: test.id,
        facilityTier: normalizedTier || test.eligibleFacilityTiers[0],
      }),
    };
  });

  const isUncertain = Boolean(normalizedQuery) && matches.length === 0;

  return {
    issueNumber: ISSUE_3337_METADATA.issueNumber,
    totalMatches: matches.length,
    matches,
    distinguishesEntitlementFromLiveAvailability: true,
    liveAvailabilityConfirmed: false,
    entitlementVsLiveNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
    uncertainCaseRouting: isUncertain
      ? routeUncertainCaseToFacility({
          query,
          reasonCodes: ['unlisted_or_ambiguous_test'],
          referenceDate,
        })
      : null,
  };
}

export function locateOfficialReferralLabs({
  stateCode = 'NATIONAL',
  programmeId = '',
  facilityTier = '',
  referenceDate = new Date(),
} = {}) {
  const requestedCode = normalizeText(stateCode).toUpperCase() || 'NATIONAL';
  const hasStatePortal = Object.prototype.hasOwnProperty.call(STATE_HEALTH_LAB_PORTALS, requestedCode);
  const statePortal = hasStatePortal
    ? STATE_HEALTH_LAB_PORTALS[requestedCode]
    : STATE_HEALTH_LAB_PORTALS.NATIONAL;

  const normalizedProgramme = normalizeText(programmeId).toLowerCase();
  const normalizedTier = normalizeText(facilityTier).toLowerCase();

  const labs = OFFICIAL_REFERRAL_LAB_DIRECTORY.filter((lab) => {
    if (normalizedProgramme && !lab.programmeIds.includes(normalizedProgramme)) return false;
    if (normalizedTier && lab.facilityTier !== normalizedTier) return false;
    if (requestedCode !== 'NATIONAL' && lab.stateCode !== 'NATIONAL' && lab.stateCode !== requestedCode) {
      return false;
    }
    return true;
  }).map((lab) => ({
    ...lab,
    facilityTierProfile: FACILITY_TIER_PROFILES[lab.facilityTier],
    referralConditionDetails: REFERRAL_CONDITION_DETAILS[lab.referralCondition],
    freshness: evaluateSourceFreshness(lab.lastVerified, referenceDate),
    liveAvailabilityConfirmed: false,
  }));

  return {
    issueNumber: ISSUE_3337_METADATA.issueNumber,
    requestedStateCode: requestedCode,
    resolvedStateCode: statePortal.stateCode,
    usedNationalFallback: !hasStatePortal,
    statePortal: {
      ...statePortal,
      freshness: evaluateSourceFreshness(statePortal.lastVerified, referenceDate),
    },
    labs,
    totalLabs: labs.length,
    liveAvailabilityConfirmed: false,
    entitlementVsLiveNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
  };
}

export function buildPatientPreparationChecklist({
  testId = '',
  programmeId = '',
  referralCondition = '',
  completedItemIds = [],
  noteText = '',
  blockedInputs = {},
} = {}) {
  const boundary = inspectPrivacyAndClinicalBoundaries({
    ...blockedInputs,
    noteText,
  });

  const test = testId ? DIAGNOSTIC_TEST_CATALOG.find((t) => t.id === testId) : null;
  const resolvedReferral =
    referralCondition && REFERRAL_CONDITION_DETAILS[referralCondition]
      ? referralCondition
      : test
        ? test.referralCondition
        : REFERRAL_CONDITIONS.CLINICIAN_REQUISITION_SLIP;

  const completedSet = new Set(Array.isArray(completedItemIds) ? completedItemIds : []);

  const baseItems = [
    {
      id: 'clinician-test-requisition-slip',
      category: 'referral_and_registration',
      title: 'Signed OPD Prescription / Test Requisition or Referral Slip',
      instruction:
        'Carry the dated public-facility doctor prescription or inter-facility referral slip specifying the ordered test. Do not upload it here.',
      mandatory: resolvedReferral !== REFERRAL_CONDITIONS.WALK_IN_PRIMARY_SCREENING,
    },
    {
      id: 'confirm-live-availability-before-travel',
      category: 'live_availability_check',
      title: 'Confirm Live Test Availability, Reagent Stock & Collection Cut-Off Hours',
      instruction:
        'Call the facility helpdesk or State Health Helpline (104) to confirm today’s sample-collection timing, equipment status, and whether a hub-and-spoke sample van handles collection locally.',
      mandatory: true,
    },
    {
      id: 'ask-clinician-pretest-instructions',
      category: 'logistical_precheck',
      title: 'Verify Pre-Test Preparation Directly with Ordering Clinician or Phlebotomy Desk',
      instruction:
        'Ask the ordering Medical Officer or lab technician whether fasting, morning specimen timing, hydration, or medication timing instructions apply to your specific test—do not guess from generic advice.',
      mandatory: true,
    },
    {
      id: 'offline-id-and-scheme-card',
      category: 'registration_documents',
      title: 'Facility OPD Slip & Applicable Programme/Masked ID Proof (Offline Only)',
      instruction:
        'Bring your facility OPD/ANC/Nikshay/ART booklet or AB-PMJAY card (if inpatient) plus a standard ID only if required for counter registration. Complete details offline on paper.',
      mandatory: false,
    },
    {
      id: 'prior-records-for-treating-doctor',
      category: 'clinical_handoff_offline',
      title: 'Prior Discharge Summary or Clinic Folder (For Treating Doctor Review Only)',
      instruction:
        'Carry past prescriptions or reports in a physical folder for your clinician to interpret alongside new results. Never paste lab values into public forms.',
      mandatory: false,
    },
    {
      id: 'report-pickup-and-followup-channel',
      category: 'post_visit_tracking',
      title: 'Record Sample Receipt Number & Report Pickup / Clinician Follow-Up Desk',
      instruction:
        'Before leaving the lab counter, confirm expected turnaround window, SMS/portal or physical counter collection method, and which OPD clinic should review the report.',
      mandatory: true,
    },
  ];

  if (resolvedReferral === REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT) {
    baseItems.splice(2, 0, {
      id: 'confirm-hub-and-spoke-sample-drop',
      category: 'specimen_transport',
      title: 'Confirm Whether Specimen Is Transported from Local PHC/CHC to Referral Lab',
      instruction:
        'Ask the PHC/DMC/CHC lab desk whether their courier transports the sample to the District/Reference Lab so you avoid an unnecessary long-distance trip.',
      mandatory: true,
    });
  }

  if (programmeId === 'ab_pmjay_inpatient' || resolvedReferral === REFERRAL_CONDITIONS.INPATIENT_OR_EMPANELLED_PACKAGE_ONLY) {
    baseItems.push({
      id: 'verify-ayushman-mitra-package-coverage',
      category: 'scheme_boundary_check',
      title: 'Verify Inpatient Package Coverage with Ayushman Mitra Desk',
      instruction:
        'Confirm in writing at the hospital Ayushman Mitra desk that the diagnostic test is bundled inside your approved inpatient package (standalone OPD diagnostics are not covered under AB-PMJAY).',
      mandatory: true,
    });
  }

  const items = baseItems.map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  return {
    issueNumber: ISSUE_3337_METADATA.issueNumber,
    localOnly: true,
    remoteUploadEnabled: false,
    providesClinicalInterpretation: false,
    interpretsTestResults: false,
    testId: test ? test.id : null,
    testName: test ? test.name : null,
    referralCondition: resolvedReferral,
    completedCount: items.filter((item) => item.completed).length,
    totalCount: items.length,
    items,
    offlineNoteTemplate: [
      'Diagnostic Visit Prep Note (Keep Offline on Paper — Do Not Upload):',
      '- Facility Name & Lab Counter: [FILL OFFLINE]',
      '- Public Health Programme / Clinic Desk: [FILL OFFLINE]',
      '- Ordered Test Name(s) from Doctor Slip: [FILL OFFLINE]',
      '- Sample Collection Cut-Off Time Confirmed via Phone/104: [FILL OFFLINE]',
      '- Clinician Pre-Test Instruction (e.g. Fasting Confirmed): [FILL OFFLINE]',
      '- Sample Receipt / Token Number (At Counter): [FILL OFFLINE]',
    ].join('\n'),
    sanitizedScratchNote: boundary.sanitizedText,
    privacyAudit: boundary,
    clinicalBoundaryNotice: CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_NO_UPLOAD_NOTICE,
  };
}

export function routeUncertainCaseToFacility({
  query = '',
  testId = '',
  programmeId = '',
  stateCode = 'NATIONAL',
  reasonCodes = [],
  referenceDate = new Date(),
} = {}) {
  const normalizedState = normalizeText(stateCode).toUpperCase() || 'NATIONAL';
  const statePortal = STATE_HEALTH_LAB_PORTALS[normalizedState] || STATE_HEALTH_LAB_PORTALS.NATIONAL;
  const reasons = new Set(Array.isArray(reasonCodes) ? reasonCodes.filter(Boolean) : []);

  const test = testId ? DIAGNOSTIC_TEST_CATALOG.find((t) => t.id === testId) : null;
  const programme = programmeId
    ? Object.values(PUBLIC_HEALTH_PROGRAMMES).find((p) => p.id === programmeId)
    : null;

  if (!test && normalizeText(query)) reasons.add('unlisted_or_ambiguous_test');
  if (test && evaluateSourceFreshness(test.lastVerified, referenceDate).needsReverification) {
    reasons.add('stale_source_verification');
  }
  if (programme && evaluateSourceFreshness(programme.lastVerified, referenceDate).needsReverification) {
    reasons.add('stale_source_verification');
  }
  if (EMERGENCY_SYMPTOM_PATTERNS.some((p) => p.test(normalizeText(query)))) {
    reasons.add('urgent_symptoms_require_clinical_triage');
  }
  if (CLINICAL_INTERPRETATION_PATTERNS.some((p) => p.test(normalizeText(query)))) {
    reasons.add('clinical_interpretation_outside_scope');
  }
  if (!Object.prototype.hasOwnProperty.call(STATE_HEALTH_LAB_PORTALS, normalizedState)) {
    reasons.add('state_specific_schedule_unmapped_locally');
  }
  if (reasons.size === 0) {
    reasons.add('facility_tier_or_stock_verification_needed');
  }

  const isEmergency = reasons.has('urgent_symptoms_require_clinical_triage');

  return {
    issueNumber: ISSUE_3337_METADATA.issueNumber,
    isUncertainCase: true,
    uncertaintyReasons: Array.from(reasons),
    doNotGuessPolicy: true,
    recommendedFacilityRoute: isEmergency
      ? 'Nearest Public Hospital Casualty / Emergency Department (Call 108 / 112 immediately)'
      : 'Nearest PHC / UPHC Medical Officer -> CHC / District Hospital Integrated Public Health Lab (DPHL) Helpdesk',
    statePortal,
    helplines: isEmergency
      ? Object.freeze(['108 (Ambulance)', '112 (National Emergency)', statePortal.helpline])
      : Object.freeze([statePortal.helpline, '1075 (National Health Helpline)', '1800-11-6666 (Nikshay TB)', '1097 (NACO AIDS)', '14555 (AB-PMJAY)']),
    questionsToAskFacilityDesk: Object.freeze([
      'Is this diagnostic test currently included in our State NHM Free Diagnostics / vertical programme schedule at this facility tier?',
      'Is the reagent/machine functional today, and what is the morning sample-collection cut-off time?',
      'If the test is performed only at a higher referral lab, is specimen transport (hub-and-spoke) available from here or do I need a signed referral slip to travel?',
      'Are there any specific pre-test instructions from the Medical Officer before sample collection?',
    ]),
    notice: UNCERTAIN_CASE_ROUTING_NOTICE,
  };
}

export function buildDiagnosticNavigationPacket({
  query = '',
  testId = '',
  programmeId = '',
  facilityTier = '',
  stateCode = 'NATIONAL',
  completedItemIds = [],
  noteText = '',
  blockedInputs = {},
  referenceDate = new Date(),
} = {}) {
  const queryClassification = classifyDiagnosticNavigationQuery({
    query,
    noteText,
    ...blockedInputs,
  });

  const searchResult = searchProgrammeDiagnosticEntitlements({
    query,
    programmeId,
    facilityTier,
    referenceDate,
  });

  const primaryTest = testId
    ? DIAGNOSTIC_TEST_CATALOG.find((t) => t.id === testId) || null
    : searchResult.matches[0] || null;

  const resolvedProgrammeId = programmeId || (primaryTest ? primaryTest.programmeIds[0] : '');

  const referralLabs = locateOfficialReferralLabs({
    stateCode,
    programmeId: resolvedProgrammeId,
    facilityTier,
    referenceDate,
  });

  const preparationChecklist = buildPatientPreparationChecklist({
    testId: primaryTest ? primaryTest.id : '',
    programmeId: resolvedProgrammeId,
    referralCondition: primaryTest ? primaryTest.referralCondition : '',
    completedItemIds,
    noteText,
    blockedInputs,
  });

  const needsUncertaintyRouting =
    queryClassification.asksClinicalInterpretation ||
    queryClassification.asksEmergencyCare ||
    queryClassification.asksLiveAvailabilityOrAppointment ||
    searchResult.totalMatches === 0 ||
    referralLabs.usedNationalFallback;

  const uncertainCaseRouting = needsUncertaintyRouting
    ? routeUncertainCaseToFacility({
        query,
        testId: primaryTest ? primaryTest.id : '',
        programmeId: resolvedProgrammeId,
        stateCode,
        reasonCodes: [
          ...(queryClassification.asksLiveAvailabilityOrAppointment ? ['live_availability_not_verifiable_from_policy'] : []),
          ...(referralLabs.usedNationalFallback ? ['state_specific_schedule_unmapped_locally'] : []),
        ],
        referenceDate,
      })
    : null;

  return {
    metadata: ISSUE_3337_METADATA,
    queryClassification,
    entitlementResults: searchResult,
    referralLabs,
    preparationChecklist,
    uncertainCaseRouting,
    entitlementVsLiveNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
    clinicalBoundaryNotice: CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_NO_UPLOAD_NOTICE,
  };
}

export function exportDiagnosticChecklistSummary(packet = {}) {
  const safePacket = packet && typeof packet === 'object' && packet.metadata
    ? packet
    : buildDiagnosticNavigationPacket(packet);

  const checklist = safePacket.preparationChecklist || buildPatientPreparationChecklist();
  const statePortal = safePacket.referralLabs?.statePortal || STATE_HEALTH_LAB_PORTALS.NATIONAL;
  const topTest = safePacket.entitlementResults?.matches?.[0] || null;

  const lines = [
    `ISSUE #${ISSUE_3337_METADATA.issueNumber}: ${ISSUE_3337_METADATA.title}`,
    `Mode: Local-Only Preparation | No Clinical Interpretation | Policy Entitlement ≠ Live Availability`,
    `State Portal: ${statePortal.stateName} (${statePortal.portalUrl}) | Helpline: ${statePortal.helpline}`,
    `Source Last Verified: ${ISSUE_3337_METADATA.lastVerified}`,
    ...(topTest
      ? [
          `Matched Diagnostic Test: ${topTest.name}`,
          `Eligible Tiers: ${topTest.eligibleFacilityTiers.map((t) => FACILITY_TIER_PROFILES[t]?.label || t).join('; ')}`,
          `Referral Lab Level: ${topTest.referralLabLevel}`,
          `Source URL: ${topTest.officialSourceUrl} (Last Verified: ${topTest.lastVerified})`,
        ]
      : ['Matched Diagnostic Test: None matched locally — route to PHC/CHC/District Hospital helpdesk']),
    '',
    '--- Patient Preparation Checklist (Non-Clinical) ---',
    ...checklist.items.map(
      (item, idx) => `${idx + 1}. [${item.completed ? 'x' : ' '}] ${item.title} — ${item.instruction}`
    ),
    ...(checklist.sanitizedScratchNote
      ? ['', '--- Personal Preparation Note (Local & Sanitized) ---', checklist.sanitizedScratchNote]
      : []),
    '',
    '--- Important Boundaries ---',
    ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
    CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    PRIVACY_AND_NO_UPLOAD_NOTICE,
  ];

  const plainText = lines.join('\n');
  const html = [
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">',
    `<title>${escapeHtml(ISSUE_3337_METADATA.title)}</title>`,
    '<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;line-height:1.5;color:#111;}h1{font-size:1.3rem;}pre{white-space:pre-wrap;background:#f5f7f9;padding:1rem;border-radius:6px;}</style>',
    '</head><body>',
    `<h1>${escapeHtml(ISSUE_3337_METADATA.title)}</h1>`,
    `<p><strong>Disclaimer:</strong> ${escapeHtml(ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE)}</p>`,
    `<p><strong>Clinical Boundary:</strong> ${escapeHtml(CLINICAL_INTERPRETATION_BOUNDARY_NOTICE)}</p>`,
    `<pre>${escapeHtml(plainText)}</pre>`,
    '</body></html>',
  ].join('');

  return {
    issueNumber: ISSUE_3337_METADATA.issueNumber,
    localOnly: true,
    json: {
      metadata: ISSUE_3337_METADATA,
      statePortal,
      matchedTest: topTest,
      checklist,
      uncertainCaseRouting: safePacket.uncertainCaseRouting,
    },
    plainText,
    html,
  };
}

export function getDiagnosticNavigatorOverview({ referenceDate = new Date() } = {}) {
  const sources = OFFICIAL_SOURCES.map((src) => ({
    ...src,
    isOfficialGovUrl: isOfficialGovUrl(src.officialSourceUrl),
    freshness: evaluateSourceFreshness(src.lastVerified, referenceDate),
  }));

  const programmes = Object.values(PUBLIC_HEALTH_PROGRAMMES).map((prog) => ({
    ...prog,
    freshness: evaluateSourceFreshness(prog.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3337_METADATA,
    entitlementVsLiveNotice: ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
    clinicalBoundaryNotice: CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_NO_UPLOAD_NOTICE,
    uncertainCaseNotice: UNCERTAIN_CASE_ROUTING_NOTICE,
    facilityTiers: Object.values(FACILITY_TIER_PROFILES),
    referralConditions: Object.values(REFERRAL_CONDITION_DETAILS),
    programmes,
    testsCount: DIAGNOSTIC_TEST_CATALOG.length,
    referralLabsCount: OFFICIAL_REFERRAL_LAB_DIRECTORY.length,
    supportedStateCodes: Object.keys(STATE_HEALTH_LAB_PORTALS),
    sources,
  };
}

/**
 * issue3336FreeMedicineEntitlementGuideService.js
 *
 * Issue #3336: Government Hospital Free-Medicine Entitlement and
 * Stock-Unavailability Complaint Guide.
 *
 * Helps patients check applicable public-facility free-medicine programmes,
 * distinguish essential-medicine lists, facility formularies, and actual
 * counter stock availability, follow a structured pharmacy counter enquiry and
 * grievance checklist, and prepare a local-only stock-unavailability report.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Show state/facility-specific programme scope ONLY where verified official
 *    `.gov.in` / `.nic.in` records exist; mark unverified/unpublished scope
 *    transparently instead of fabricating coverage.
 * 2. Distinguish Essential-Medicine Lists (NLEM / State EDL), Facility
 *    Formularies, and Actual Counter Stock Availability.
 * 3. Provide a structured Pharmacy Counter Enquiry Checklist and Grievance
 *    Preparation Checklist + report builder.
 * 4. NEVER recommend medication substitution, alternative drugs, dosage
 *    adjustments, or treatment changes.
 */

export const ISSUE_3336_METADATA = Object.freeze({
  issueNumber: 3336,
  title: 'Government Hospital Free-Medicine Entitlement and Stock-Unavailability Complaint Guide',
  domain: 'public-health-free-medicine-entitlement',
  lastVerified: '2026-12-18',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  collectsClinicalRecords: false,
  showsStateScopeOnlyWithOfficialRecords: true,
  showsFacilityScopeOnlyWithOfficialRecords: true,
  distinguishesEmlFormularyAndStock: true,
  providesCounterEnquiryAndGrievanceChecklist: true,
  providesLiveFacilityStockStatus: false,
  recommendsMedicationSubstitution: false,
  recommendsTreatmentChanges: false,
  recommendsDosageAdjustments: false,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const NO_SUBSTITUTION_OR_TREATMENT_NOTICE =
  'This guide provides administrative entitlement and grievance-preparation information only. It NEVER recommends medication substitutions (including switching salts, brands, strengths, or therapeutic classes), dosage adjustments, skipping doses, or treatment changes. If a prescribed medicine is unavailable at the hospital pharmacy, return to your prescribing doctor or treating Medical Officer at the public facility for any clinical decision.';

export const EML_FORMULARY_STOCK_DISTINCTION_NOTICE =
  'Three separate layers govern medicine access at a government hospital: (1) Essential-Medicine Lists (NLEM / State EDL) set policy-level priority medicines; (2) the Facility Formulary defines which medicines are authorized for that specific hospital tier; and (3) Actual Stock Availability reflects physical batches on the pharmacy counter shelf at the time of your visit. Listing in an EDL or formulary does not confirm live counter stock.';

export const OFFICIAL_RECORD_ONLY_SCOPE_NOTICE =
  'State-specific and facility-specific free-medicine programme scope is shown ONLY where a verified official government (.gov.in / .nic.in) record is present. Where no verified state or facility record exists in this guide, that scope is explicitly marked unavailable rather than guessed.';

export const PRIVACY_AND_LOCAL_REPORT_NOTICE =
  'Keep report notes local and free of personal or clinical identifiers (Aadhaar, ABHA ID, PAN, phone number, email, bank/card details, or medical diagnosis). Use [FILL OFFLINE] placeholders when printing or saving summaries, and submit unredacted OPD slips only through official government grievance channels.';

export const FACILITY_TIERS = Object.freeze({
  SHC_AAM: 'shc_aam',
  PHC_UPHC: 'phc_uphc',
  CHC_SDH: 'chc_sdh',
  DH: 'dh',
  MEDICAL_COLLEGE: 'medical_college',
});

export const FACILITY_TIER_PROFILES = Object.freeze({
  [FACILITY_TIERS.SHC_AAM]: Object.freeze({
    tier: FACILITY_TIERS.SHC_AAM,
    label: 'Sub Health Centre / Ayushman Arogya Mandir (SHC-AAM)',
    formularyContext:
      'Stocks a limited primary-care subset of the State Essential Drugs List (oral primary-care medicines, ORS, IFA/folic acid, basic maternal/child supplies); does not stock specialist or inpatient hospital drugs.',
  }),
  [FACILITY_TIERS.PHC_UPHC]: Object.freeze({
    tier: FACILITY_TIERS.PHC_UPHC,
    label: 'Primary Health Centre / Urban PHC (PHC / UPHC / U-AAM)',
    formularyContext:
      'Stocks outpatient primary-care essential medicines under the State EDL / NHM FDSI primary tier; specialist formulations usually require higher-tier referral.',
  }),
  [FACILITY_TIERS.CHC_SDH]: Object.freeze({
    tier: FACILITY_TIERS.CHC_SDH,
    label: 'Community Health Centre / Sub-District Hospital (CHC / SDH)',
    formularyContext:
      'Stocks expanded outpatient, maternal/newborn (JSSK), emergency, and basic specialist formulations listed for secondary-care public facilities.',
  }),
  [FACILITY_TIERS.DH]: Object.freeze({
    tier: FACILITY_TIERS.DH,
    label: 'District Hospital (DH)',
    formularyContext:
      'Broadest district-level State EDL and facility formulary coverage across OPD, IPD, emergency, JSSK, NTEP, and ART/Link-ART (where designated).',
  }),
  [FACILITY_TIERS.MEDICAL_COLLEGE]: Object.freeze({
    tier: FACILITY_TIERS.MEDICAL_COLLEGE,
    label: 'Government Medical College / Apex Teaching Hospital (GMCH)',
    formularyContext:
      'Follows state medical-education / institutional formulary plus national vertical programmes; tertiary/super-specialty drugs follow hospital Pharmacy & Therapeutics Committee approvals.',
  }),
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'mohfw-nlem',
    title: 'Ministry of Health & Family Welfare (MoHFW) & CDSCO — National List of Essential Medicines (NLEM)',
    authority: 'Ministry of Health & Family Welfare / CDSCO, Govt. of India',
    officialSourceUrl: 'https://cdsco.gov.in',
    alternateOfficialUrl: 'https://mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'National Essential Medicines benchmark list (NLEM 2022) categorized by healthcare level (Primary, Secondary, Tertiary).',
  }),
  Object.freeze({
    id: 'nhm-fdsi',
    title: 'National Health Mission (NHM) — Free Drugs Service Initiative (FDSI)',
    authority: 'National Health Mission, MoHFW, Govt. of India',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'National framework supporting states to provide free essential medicines in public health facilities via state-notified EDLs and procurement corporations.',
  }),
  Object.freeze({
    id: 'nhm-dvdms-eaushadhi',
    title: 'MoHFW / CDAC — Drugs and Vaccine Distribution Management System (DVDMS / e-Aushadhi)',
    authority: 'Ministry of Health & Family Welfare, Govt. of India',
    officialSourceUrl: 'https://dvdms.mohfw.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Public-health supply-chain and warehouse/facility stock management system used across participating states.',
  }),
  Object.freeze({
    id: 'jssk-nhm',
    title: 'Janani Shishu Suraksha Karyakram (JSSK) — Free Drugs & Consumables Entitlement',
    authority: 'National Health Mission, MoHFW, Govt. of India',
    officialSourceUrl: 'https://nhm.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Zero-out-of-pocket entitlement for essential drugs and consumables for pregnant women (including 42 days post-delivery) and sick infants up to 1 year in public health institutions.',
  }),
  Object.freeze({
    id: 'ntep-tbcindia',
    title: 'National TB Elimination Programme (NTEP) — Free Anti-TB Medicines',
    authority: 'Central TB Division, MoHFW, Govt. of India',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    helpline: '1800-11-6666',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Free first-line and drug-resistant anti-TB medicines dispensed at designated public TB/DOTS centres with Nikshay registration.',
  }),
  Object.freeze({
    id: 'naco-nacp',
    title: 'National AIDS Control Programme (NACP) — Free Antiretroviral Therapy (ART)',
    authority: 'National AIDS Control Organisation (NACO), MoHFW, Govt. of India',
    officialSourceUrl: 'https://naco.gov.in',
    helpline: '1097',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Free antiretroviral and designated opportunistic-infection medicines dispensed at NACO-designated ART / Link-ART centres.',
  }),
  Object.freeze({
    id: 'ab-pmjay',
    title: 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (AB-PMJAY) — Inpatient Package Drugs',
    authority: 'National Health Authority (NHA), MoHFW, Govt. of India',
    officialSourceUrl: 'https://pmjay.gov.in',
    helpline: '14555',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Medicines and consumables included inside approved inpatient hospitalization packages at empanelled hospitals (does not cover standalone outpatient counter prescriptions).',
  }),
  Object.freeze({
    id: 'cpgrams-pgportal',
    title: 'Centralised Public Grievance Redress and Monitoring System (CPGRAMS)',
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
    officialSourceUrl: 'https://pgportal.gov.in',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    scope: 'Formal central/state public grievance escalation portal when hospital-level and district/state health helplines do not resolve essential-medicine unavailability.',
  }),
]);

export const NATIONAL_FREE_MEDICINE_PROGRAMMES = Object.freeze({
  nhm_fdsi: Object.freeze({
    id: 'nhm_fdsi',
    name: 'NHM Free Drugs Service Initiative (FDSI)',
    category: 'general_public_facility',
    dispensingChannel: 'General OPD / IPD hospital pharmacy counter',
    eligibleBeneficiaries: 'Patients receiving OPD or IPD care at notified public health facilities, subject to State Essential Drugs List and facility tier.',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    requiresSpecialRegistration: false,
    programmeConditions:
      'Prescribed in generic/INN name on public facility OPD/IPD slip and listed in the State EDL / facility formulary for that tier.',
    officialSourceUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-18',
    publicationDate: null,
  }),
  jssk_maternal_newborn: Object.freeze({
    id: 'jssk_maternal_newborn',
    name: 'Janani Shishu Suraksha Karyakram (JSSK)',
    category: 'maternal_and_newborn',
    dispensingChannel: 'Maternity / ANC / PNC / SNCU / JSSK pharmacy counter or ward supply',
    eligibleBeneficiaries: 'Pregnant women (antenatal, delivery, and up to 42 days post-delivery) and sick infants up to 1 year at public health institutions.',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    requiresSpecialRegistration: false,
    programmeConditions:
      'Covers essential drugs and consumables required for pregnancy, delivery, postnatal complications, and sick-newborn/infant care at public facilities.',
    officialSourceUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-18',
    publicationDate: null,
  }),
  ntep_free_drugs: Object.freeze({
    id: 'ntep_free_drugs',
    name: 'National TB Elimination Programme (NTEP) Free Anti-TB Medicines',
    category: 'vertical_disease_programme',
    dispensingChannel: 'Designated DOTS / NTEP TB clinic counter (not always the general OPD window)',
    eligibleBeneficiaries: 'Patients diagnosed and notified under NTEP with a Nikshay ID.',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    requiresSpecialRegistration: true,
    programmeConditions:
      'Dispensed through designated NTEP treatment units/DOTS centres linked to Nikshay notification.',
    officialSourceUrl: 'https://tbcindia.mohfw.gov.in',
    helpline: '1800-11-6666',
    lastVerified: '2026-12-18',
    publicationDate: null,
  }),
  naco_free_art: Object.freeze({
    id: 'naco_free_art',
    name: 'National AIDS Control Programme (NACP) Free ART Medicines',
    category: 'vertical_disease_programme',
    dispensingChannel: 'Designated ART / Link-ART Centre pharmacy (not general OPD pharmacy)',
    eligibleBeneficiaries: 'People Living with HIV enrolled at NACO-designated ART or Link-ART centres.',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    requiresSpecialRegistration: true,
    programmeConditions:
      'Dispensed only through NACO-designated ART / Link-ART centres with ART registration booklet/card.',
    officialSourceUrl: 'https://naco.gov.in',
    helpline: '1097',
    lastVerified: '2026-12-18',
    publicationDate: null,
  }),
  ab_pmjay_ipd: Object.freeze({
    id: 'ab_pmjay_ipd',
    name: 'Ayushman Bharat PM-JAY (Inpatient Package Medicines)',
    category: 'inpatient_assurance_package',
    dispensingChannel: 'Inpatient ward / empanelled hospital package supply during admission',
    eligibleBeneficiaries: 'Verified AB-PMJAY beneficiaries admitted under an approved inpatient package at an empanelled public or private hospital.',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    requiresSpecialRegistration: true,
    programmeConditions:
      'Applies only to inpatient admission packages (including pre-authorisation and up to 15 days post-discharge medicines where package guidelines apply); standalone OPD visits are NOT covered under AB-PMJAY.',
    officialSourceUrl: 'https://pmjay.gov.in',
    helpline: '14555',
    lastVerified: '2026-12-18',
    publicationDate: null,
  }),
});

/**
 * Curated state/UT free-medicine programme records backed by verified official
 * `.gov.in` / `.nic.in` portals. States/UTs without a verified entry here are
 * never guessed or auto-populated.
 */
export const OFFICIAL_STATE_PROGRAMME_RECORDS = Object.freeze({
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    programmeName: 'Delhi Government Hospital & Aam Aadmi Mohalla Clinic Free Essential Drugs',
    implementingBody: 'Directorate General of Health Services (DGHS) / Central Procurement Agency, Govt. of NCT of Delhi',
    officialPortalUrl: 'https://health.delhi.gov.in',
    edlOrFormularyUrl: 'https://health.delhi.gov.in',
    grievancePortalUrl: 'https://pgms.delhi.gov.in',
    helpline: '1031',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Free essential medicines notified under the Delhi Essential Drugs List at Delhi Government dispensaries, Mohalla Clinics, polyclinics, and state hospitals.',
    limitationsOrExclusions:
      'Central Government / autonomous hospitals (e.g., AIIMS, Safdarjung, RML) and MCD facilities follow their own institutional formularies rather than state CPA clinics.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    programmeName: 'KMSCL Free Essential Medicines Supply at Government Health Institutions',
    implementingBody: 'Kerala Medical Services Corporation Ltd. (KMSCL) & Directorate of Health Services',
    officialPortalUrl: 'https://kmscl.kerala.gov.in',
    edlOrFormularyUrl: 'https://dhs.kerala.gov.in',
    grievancePortalUrl: 'https://dhs.kerala.gov.in',
    helpline: '1056 / 104',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Centralized procurement and free supply of KMSCL-listed essential medicines across FHC/PHC, CHC, Taluk/District Hospitals, and Government Medical Colleges.',
    limitationsOrExclusions:
      'Karunya Community Pharmacies operate as subsidized retail pharmacies and are distinct from the free government-hospital counter.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    programmeName: 'Maharashtra Public Health Free Medicines & Consumables Initiative',
    implementingBody: 'Public Health Department, Govt. of Maharashtra',
    officialPortalUrl: 'https://arogya.maharashtra.gov.in',
    edlOrFormularyUrl: 'https://arogya.maharashtra.gov.in',
    grievancePortalUrl: 'https://grievances.maharashtra.gov.in',
    helpline: '104',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
    ]),
    scopeSummary:
      'Free essential medicines per facility-level State EDL at Sub-Centres, PHCs, Rural Hospitals (RH/SDH), Women Hospitals, and District Hospitals.',
    limitationsOrExclusions:
      'Municipal corporation hospitals and autonomous medical-education institutions may maintain parallel institutional formularies.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  OR: Object.freeze({
    stateCode: 'OR',
    stateName: 'Odisha',
    programmeName: 'Niramaya Free Medicine Distribution Scheme',
    implementingBody: 'Odisha State Medical Corporation Ltd. (OSMCL) & Health & Family Welfare Dept.',
    officialPortalUrl: 'https://osmcl.nic.in',
    edlOrFormularyUrl: 'https://health.odisha.gov.in',
    grievancePortalUrl: 'https://health.odisha.gov.in',
    helpline: '104',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Free distribution of OSMCL-notified EDL drugs across Sub-Centres, PHCs, CHCs, SDHs, DHHs, and Government Medical College Hospitals via e-Niramaya counters.',
    limitationsOrExclusions:
      'Formulary items differ by facility tier (PHC vs. DHH vs. MCH) per the published Niramaya EDL schedule.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    programmeName: 'Mukhyamantri Nishulk Dava Yojana (MNDY)',
    implementingBody: 'Rajasthan Medical Services Corporation Ltd. (RMSCL)',
    officialPortalUrl: 'https://rmsc.health.rajasthan.gov.in',
    edlOrFormularyUrl: 'https://rmsc.health.rajasthan.gov.in',
    grievancePortalUrl: 'https://sampark.rajasthan.gov.in',
    helpline: '104 / 181',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Free essential medicines at Drug Distribution Centres (DDCs) across Sub-Centres, PHCs, CHCs, District Hospitals, and Government Medical Colleges.',
    limitationsOrExclusions:
      'Only medicines listed on the active RMSCL State EDL for the corresponding institution level are supplied free at the DDC counter.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    programmeName: 'TNMSC Free Essential Medicines Supply at Government Hospitals',
    implementingBody: 'Tamil Nadu Medical Services Corporation Ltd. (TNMSC) & Health and Family Welfare Dept.',
    officialPortalUrl: 'https://tnmsc.tn.gov.in',
    edlOrFormularyUrl: 'https://www.tnhealth.tn.gov.in',
    grievancePortalUrl: 'https://cmcell.tn.gov.in',
    helpline: '104',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Free supply of TNMSC-procured essential and specialist drugs across HSCs, PHCs, Taluk/District Headquarters Hospitals, and Government Medical Colleges.',
    limitationsOrExclusions:
      'Specialty/tertiary drug lists apply to Medical College and Headquarters Hospitals rather than primary health centres.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    programmeName: 'UPMSCL Free Essential Medicine Distribution (NHM FDSI)',
    implementingBody: 'Uttar Pradesh Medical Supplies Corporation Ltd. (UPMSCL) & Dept. of Medical Health & Family Welfare',
    officialPortalUrl: 'https://upmscl.up.gov.in',
    edlOrFormularyUrl: 'https://uphealth.up.gov.in',
    grievancePortalUrl: 'https://jansunwai.up.nic.in',
    helpline: '104 / 1076',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
    ]),
    scopeSummary:
      'Free essential drugs supplied through UPMSCL/DVDMS across Sub-Centres, PHCs, CHCs, and District Hospitals in Uttar Pradesh.',
    limitationsOrExclusions:
      'State medical universities and tertiary autonomous institutes maintain separate institutional drug procurement schedules.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    programmeName: 'Free Essential Drugs at Government Health Facilities (WBMSCL)',
    implementingBody: 'West Bengal Medical Services Corporation Ltd. (WBMSCL) & Dept. of Health & Family Welfare',
    officialPortalUrl: 'https://wbmscl.gov.in',
    edlOrFormularyUrl: 'https://www.wbhealth.gov.in',
    grievancePortalUrl: 'https://www.wbhealth.gov.in',
    helpline: '1800-313-444222',
    coveredFacilityTiers: Object.freeze([
      FACILITY_TIERS.SHC_AAM,
      FACILITY_TIERS.PHC_UPHC,
      FACILITY_TIERS.CHC_SDH,
      FACILITY_TIERS.DH,
      FACILITY_TIERS.MEDICAL_COLLEGE,
    ]),
    scopeSummary:
      'Free essential medicines notified under the state EDL at public health facilities.',
    limitationsOrExclusions:
      'Subsidized Fair Price Medicine Shops (FPMS) on hospital campuses are distinct commercial concession counters and should not be confused with the free hospital dispensary.',
    publicationDate: null,
    lastVerified: '2026-12-18',
    isOfficial: true,
    hasOfficialRecord: true,
  }),
});

/**
 * Verified facility-level scope records registry (intentionally empty by
 * default because live facility formularies are published locally by each
 * hospital/state; callers may register verified `.gov.in` / `.nic.in` records).
 */
export const OFFICIAL_FACILITY_RECORDS = Object.freeze([]);

export const MEDICINE_LIST_LAYERS = Object.freeze({
  ESSENTIAL_MEDICINE_LIST: Object.freeze({
    id: 'essential_medicine_list',
    label: 'Essential-Medicine List (NLEM / State EDL)',
    authoritativeOwner: 'MoHFW (NLEM) or State Health Department / Medical Services Corporation (State EDL)',
    whatItEstablishes:
      'Policy-level priority medicines recommended or mandated for public health care across facility tiers.',
    whatItDoesNotGuarantee:
      'Does not guarantee that every facility tier stocks that drug or that the pharmacy shelf has stock right now.',
  }),
  FACILITY_FORMULARY: Object.freeze({
    id: 'facility_formulary',
    label: 'Facility Formulary (Hospital-Approved Drug List)',
    authoritativeOwner: 'Hospital Pharmacy & Therapeutics Committee / State Tiered EDL Schedule',
    whatItEstablishes:
      'Which medicines this specific hospital tier (e.g., PHC vs. District Hospital vs. Medical College) is authorized to indent and dispense.',
    whatItDoesNotGuarantee:
      'Does not guarantee real-time counter availability if a batch is exhausted, delayed, or quarantined.',
  }),
  ACTUAL_STOCK_AVAILABILITY: Object.freeze({
    id: 'actual_stock_availability',
    label: 'Actual Stock Availability (Live Pharmacy Counter Inventory)',
    authoritativeOwner: 'Hospital Pharmacy Store / DVDMS / e-Aushadhi Batch Ledger',
    whatItEstablishes:
      'Whether physical, unexpired, non-quarantined packs of that exact strength and dosage form are on the counter shelf during your visit.',
    whatItDoesNotGuarantee:
      'Absence on the shelf does NOT erase your entitlement if the medicine is on the facility formulary—it is a reportable stockout.',
  }),
});

export const LAYER_OUTCOME_CODES = Object.freeze({
  ENTITLED_AND_AVAILABLE: 'entitled_and_available',
  ENTITLED_FORMULARY_STOCKOUT: 'entitled_formulary_stockout',
  ESSENTIAL_OUTSIDE_FACILITY_TIER: 'essential_outside_facility_tier',
  OUTSIDE_EDL_AND_FORMULARY: 'outside_edl_and_formulary',
  UNVERIFIED_FORMULARY_CHECK_REQUIRED: 'unverified_formulary_check_required',
});

export const PHARMACY_COUNTER_ENQUIRY_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'cnt-generic-inn-check',
    stepOrder: 1,
    mandatory: true,
    title: 'Confirm generic / INN salt, strength, and dosage form check',
    guidance:
      'Ask the counter pharmacist to check stock under the exact generic salt (INN), strength (mg/ml), and dosage form on your prescription—not a commercial brand name. (Do not ask the pharmacist to substitute a different drug or strength.)',
  }),
  Object.freeze({
    id: 'cnt-displayed-edl-board',
    stepOrder: 2,
    mandatory: true,
    title: 'Verify the displayed Essential Medicine List / Facility Formulary board',
    guidance:
      'Check the printed EDL / free-medicine list displayed near the pharmacy counter or OPD registration desk to see whether the prescribed medicine falls under this facility tier’s formulary.',
  }),
  Object.freeze({
    id: 'cnt-alternate-programme-window',
    stepOrder: 3,
    mandatory: true,
    title: 'Check if dispensed at a dedicated programme counter',
    guidance:
      'Confirm whether the medicine is issued through a vertical or special counter instead of the general OPD pharmacy (for example: NTEP TB/DOTS clinic, NACO ART centre, JSSK maternity/labour ward, or emergency store).',
  }),
  Object.freeze({
    id: 'cnt-na-endorsement-stamp',
    stepOrder: 4,
    mandatory: true,
    title: 'Request a dated "Not Available (NA)" / Stockout endorsement',
    guidance:
      'If listed in the facility formulary but out of stock, politely request a dated "Not Available / Out of Stock" stamp or written endorsement with counter/desk initials on your OPD slip or token, per hospital/state rules.',
  }),
  Object.freeze({
    id: 'cnt-replenishment-or-local-purchase',
    stepOrder: 5,
    mandatory: false,
    title: 'Ask about replenishment timeline or hospital local-purchase procedure',
    guidance:
      'Ask the pharmacist or store-in-charge when the next warehouse indent is expected or whether the hospital issues emergency local-purchase slips for essential formulary stockouts.',
  }),
  Object.freeze({
    id: 'cnt-return-to-prescriber',
    stepOrder: 6,
    mandatory: true,
    title: 'Return to the prescribing doctor for any clinical decision',
    guidance:
      'If the medicine cannot be dispensed at the counter, take the endorsed slip back to your prescribing doctor / Medical Officer. Never substitute drugs, change dosage, or stop treatment based on non-clinical advice.',
  }),
]);

export const GRIEVANCE_PREPARATION_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'grv-facility-identity',
    stepOrder: 1,
    mandatory: true,
    title: 'Record facility name, tier, district, state, and counter number',
    guidance:
      'Note the exact government hospital/PHC/CHC name, facility tier, department (OPD/IPD/Emergency), and pharmacy window/DDC number.',
  }),
  Object.freeze({
    id: 'grv-visit-date-time',
    stepOrder: 2,
    mandatory: true,
    title: 'Record exact date and time of stock unavailability',
    guidance:
      'Log the visit date and approximate counter timing so supply-chain or DVDMS stock records can be audited for that shift.',
  }),
  Object.freeze({
    id: 'grv-medicine-spec',
    stepOrder: 3,
    mandatory: true,
    title: 'Record generic name, strength, dosage form, and EDL/formulary layer',
    guidance:
      'State only the prescribed generic medicine specification and whether it is on the State EDL / facility formulary—do not embed personal clinical history or diagnosis in shared notes.',
  }),
  Object.freeze({
    id: 'grv-counter-response',
    stepOrder: 4,
    mandatory: true,
    title: 'Document the counter response and NA-endorsement status',
    guidance:
      'Record whether stockout was confirmed, whether a dated NA stamp was provided or refused, and whether you were directed to buy outside without an official local-purchase process.',
  }),
  Object.freeze({
    id: 'grv-privacy-redaction',
    stepOrder: 5,
    mandatory: true,
    title: 'Redact personal identifiers from preparation notes',
    guidance:
      'Remove Aadhaar, ABHA ID, PAN, phone, email, and clinical diagnosis from local notes; attach unredacted OPD slips only inside official government grievance portals.',
  }),
  Object.freeze({
    id: 'grv-escalation-channel',
    stepOrder: 6,
    mandatory: true,
    title: 'Select verified escalation route (Hospital GRO -> CMO/104 -> State Portal / CPGRAMS)',
    guidance:
      'Escalate first to the Hospital Medical Superintendent / Grievance Redressal Officer (GRO), then District CMO / State Health Helpline (104), verified State Grievance Portal, or CPGRAMS.',
  }),
]);

export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  Object.freeze({ name: 'abhaId', regex: /\b\d{2}-\d{4}-\d{4}-\d{4}\b/g, replacement: '[REDACTED-ABHA]' }),
  Object.freeze({ name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' }),
  Object.freeze({ name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' }),
  Object.freeze({ name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' }),
  Object.freeze({ name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' }),
  Object.freeze({ name: 'bankOrCard', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' }),
]);

export const DISALLOWED_CLINICAL_KEYS = Object.freeze([
  'substituteMedicine',
  'recommendedSubstitute',
  'alternativeDrug',
  'therapeuticAlternative',
  'dosageChange',
  'newDosage',
  'treatmentChange',
  'stopMedicine',
  'skipDose',
  'switchMedication',
]);

export const CLINICAL_SUBSTITUTION_OR_TREATMENT_PATTERNS = Object.freeze([
  /\b(substitut(e|ion)|alternat(e|ive)\s+(medicine|drug|tablet|salt|molecule)|therapeutic\s+alternative)\b/i,
  /\b(what|which)\s+(medicine|drug|tablet|capsule|syrup)\s+(can|should)\s+i\s+(take|buy|use)\s+instead\b/i,
  /\b(switch|replace)\s+(my\s+|this\s+|the\s+)?(medicine|drug|tablet|prescription|treatment)\b/i,
  /\b(change|adjust|increase|reduce|double|halve|skip)\s+(my\s+|the\s+)?(dose|dosage|regimen)\b/i,
  /\b(stop|discontinue|pause)\s+(taking\s+)?(my\s+|the\s+)?(medicine|drug|tablet|treatment)\b/i,
  /\b(recommend|suggest)\s+(a\s+)?(treatment|therapy|prescription|medication\s+change)\b/i,
]);

function normalizeCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

function normalizeText(value, maxLength = MAX_NOTE_LENGTH) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

/**
 * Validates that a URL uses HTTPS and belongs to an official `.gov.in` or `.nic.in` domain.
 */
export function isOfficialGovUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'gov.in' ||
      host.endsWith('.gov.in') ||
      host === 'nic.in' ||
      host.endsWith('.nic.in')
    );
  } catch {
    return false;
  }
}

/**
 * Validates an ISO-8601 calendar date string (`YYYY-MM-DD`).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return false;
  }
  const [year, month, day] = value.trim().split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Evaluates source verification freshness against a reference date.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, needsReverification: true, lastVerified: null };
  }
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) {
    return { status: 'stale', ageDays: null, needsReverification: true, lastVerified };
  }
  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const ageDays = Math.floor((ref.getTime() - verifiedMs) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, needsReverification: true, lastVerified };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, needsReverification: false, lastVerified };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, needsReverification: false, lastVerified };
  }
  return { status: 'stale', ageDays, needsReverification: true, lastVerified };
}

/**
 * Redacts personal/financial identifiers (ABHA, Aadhaar, PAN, phone, email, bank/card).
 */
export function redactSensitiveIdentifiers(inputText) {
  if (typeof inputText !== 'string') return '';
  let output = inputText;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return normalizeText(output);
}

/**
 * Checks whether input text contains sensitive PII patterns.
 */
export function containsSensitivePII(inputText) {
  if (typeof inputText !== 'string' || !inputText.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(inputText);
  });
}

/**
 * Inspects inputs for disallowed clinical substitution / treatment-change
 * requests and detects sensitive PII in free-text fields.
 */
export function inspectClinicalAndPrivacyBoundaries(payload = {}) {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const disallowedKeysPresent = DISALLOWED_CLINICAL_KEYS.filter(
    (key) => Object.prototype.hasOwnProperty.call(safePayload, key) && safePayload[key] !== undefined && safePayload[key] !== null && safePayload[key] !== ''
  );

  const textCandidates = [
    safePayload.query,
    safePayload.prompt,
    safePayload.notes,
    safePayload.counterResponse,
    safePayload.requestText,
  ].filter((item) => typeof item === 'string' && item.trim().length > 0);

  const clinicalPatternMatched = textCandidates.some((text) =>
    CLINICAL_SUBSTITUTION_OR_TREATMENT_PATTERNS.some((regex) => regex.test(text))
  );

  const piiDetected = textCandidates.some((text) => containsSensitivePII(text));

  if (disallowedKeysPresent.length > 0 || clinicalPatternMatched) {
    return {
      allowed: false,
      refusalReason: 'CLINICAL_SUBSTITUTION_OR_TREATMENT_REFUSAL',
      disallowedKeysPresent,
      clinicalPatternMatched,
      piiDetected,
      notice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
      safeNextStep:
        'Do not substitute medicines or change dosage on your own. Return to the prescribing doctor or Medical Officer at the public health facility, or verify only whether the exact prescribed generic salt, strength, and dosage form is available at the pharmacy counter.',
    };
  }

  return {
    allowed: true,
    refusalReason: null,
    disallowedKeysPresent: [],
    clinicalPatternMatched: false,
    piiDetected,
    notice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
    safeNextStep: null,
  };
}

/**
 * Validates a state or facility official scope record before it can be surfaced.
 */
export function validateOfficialScopeRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Official scope record must be an object.'] };
  }
  if (record.isOfficial !== true || record.hasOfficialRecord !== true) {
    errors.push('Record must explicitly carry verified official flags (isOfficial=true, hasOfficialRecord=true).');
  }
  const url = record.officialPortalUrl || record.officialSourceUrl;
  if (!isOfficialGovUrl(url)) {
    errors.push('Official portal/source URL must be an HTTPS .gov.in or .nic.in address.');
  }
  if (record.grievancePortalUrl && !isOfficialGovUrl(record.grievancePortalUrl)) {
    errors.push('Grievance portal URL must be an HTTPS .gov.in or .nic.in address.');
  }
  if (!isValidIsoDate(record.lastVerified)) {
    errors.push('lastVerified must be a valid YYYY-MM-DD date.');
  }
  if (record.publicationDate !== null && record.publicationDate !== undefined && !isValidIsoDate(record.publicationDate)) {
    errors.push('publicationDate must be null or a valid YYYY-MM-DD date.');
  }
  if (!record.programmeName || typeof record.programmeName !== 'string' || !record.programmeName.trim()) {
    errors.push('programmeName is required.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Looks up national, state-specific, and facility-specific programme scope.
 * Strictly surfaces state/facility-specific scope ONLY where a verified
 * official record exists.
 */
export function lookupProgrammeScope({
  stateCode,
  facilityId,
  facilityTier = FACILITY_TIERS.DH,
  programmeId,
  customFacilityRecords = [],
  referenceDate = new Date(),
} = {}) {
  const normalizedState = normalizeCode(stateCode);
  const tierKey = Object.values(FACILITY_TIERS).includes(facilityTier) ? facilityTier : FACILITY_TIERS.DH;
  const tierProfile = FACILITY_TIER_PROFILES[tierKey];

  const matchingProgrammes = Object.values(NATIONAL_FREE_MEDICINE_PROGRAMMES)
    .filter((programme) => {
      if (programmeId && programme.id !== programmeId) return false;
      return programme.coveredFacilityTiers.includes(tierKey);
    })
    .map((programme) => ({
      ...programme,
      freshness: evaluateSourceFreshness(programme.lastVerified, referenceDate),
    }));

  // State-specific programme scope: only shown if a valid official record exists
  let stateScopeStatus = 'not_requested';
  let stateScope = null;
  let stateScopeMessage =
    'Specify a state/UT code to check whether a verified official state free-medicine programme record exists.';

  if (normalizedState) {
    const candidateStateRecord = OFFICIAL_STATE_PROGRAMME_RECORDS[normalizedState] || null;
    if (candidateStateRecord && validateOfficialScopeRecord(candidateStateRecord).valid) {
      const coveredForTier = candidateStateRecord.coveredFacilityTiers.includes(tierKey);
      stateScopeStatus = 'official_record_available';
      stateScope = {
        ...candidateStateRecord,
        coveredForSelectedTier: coveredForTier,
        freshness: evaluateSourceFreshness(candidateStateRecord.lastVerified, referenceDate),
      };
      stateScopeMessage = coveredForTier
        ? `Verified official state programme record found for ${candidateStateRecord.stateName} (${candidateStateRecord.programmeName}).`
        : `Official state record found for ${candidateStateRecord.stateName}, though the selected facility tier is outside its listed tier scope.`;
    } else {
      stateScopeStatus = 'no_official_record';
      stateScope = null;
      stateScopeMessage = `No verified official state-level free-medicine record is registered in this guide for state code "${normalizedState}". State-specific scope is intentionally omitted; verify the state EDL on your State Health Department (.gov.in / .nic.in) portal or at the facility counter under the national NHM FDSI framework.`;
    }
  }

  // Facility-specific programme scope: only shown if a verified official facility record exists
  const combinedFacilityRecords = [
    ...OFFICIAL_FACILITY_RECORDS,
    ...(Array.isArray(customFacilityRecords) ? customFacilityRecords : []),
  ];

  let facilityScopeStatus = 'not_requested';
  let facilityScope = null;
  let facilityScopeMessage =
    'Provide a facility identifier only when checking against a verified official hospital formulary record.';

  if (typeof facilityId === 'string' && facilityId.trim()) {
    const targetId = facilityId.trim().toLowerCase();
    const matchedFacility = combinedFacilityRecords.find(
      (rec) => rec && typeof rec.facilityId === 'string' && rec.facilityId.trim().toLowerCase() === targetId
    );
    if (matchedFacility && validateOfficialScopeRecord(matchedFacility).valid) {
      facilityScopeStatus = 'official_record_available';
      facilityScope = {
        ...matchedFacility,
        freshness: evaluateSourceFreshness(matchedFacility.lastVerified, referenceDate),
      };
      facilityScopeMessage = `Verified official facility record found for ${matchedFacility.facilityName || matchedFacility.facilityId}.`;
    } else {
      facilityScopeStatus = 'no_official_record';
      facilityScope = null;
      facilityScopeMessage =
        'No verified official facility-level formulary or stock record exists for this facility in this guide. Check the Essential Medicine List / Formulary board displayed at the hospital pharmacy counter.';
    }
  }

  return {
    officialRecordOnlyNotice: OFFICIAL_RECORD_ONLY_SCOPE_NOTICE,
    facilityTier: tierProfile,
    nationalProgrammes: matchingProgrammes,
    stateScopeStatus,
    stateScope,
    stateScopeMessage,
    facilityScopeStatus,
    facilityScope,
    facilityScopeMessage,
  };
}

/**
 * Distinguishes Essential-Medicine List (NLEM / State EDL), Facility Formulary,
 * and Actual Counter Stock Availability so patients do not conflate policy lists
 * with tier authorization or live shelf stock.
 */
export function distinguishMedicineListLayers({
  inEssentialList = 'unknown',
  inFacilityFormulary = 'unknown',
  counterStockStatus = 'not_checked',
  facilityTier = FACILITY_TIERS.DH,
  hasOfficialFormularyRecord = false,
} = {}) {
  const tierKey = Object.values(FACILITY_TIERS).includes(facilityTier) ? facilityTier : FACILITY_TIERS.DH;
  const tierProfile = FACILITY_TIER_PROFILES[tierKey];

  let outcomeCode = LAYER_OUTCOME_CODES.UNVERIFIED_FORMULARY_CHECK_REQUIRED;
  let classificationLabel = 'Verify facility formulary & counter stock at pharmacy';
  let explanation =
    'A medicine’s presence on a national or state Essential-Medicine List does not establish facility-tier authorization or live counter stock.';
  let eligibleForStockoutGrievance = false;
  let recommendedNextActions = [];

  if (!hasOfficialFormularyRecord && inFacilityFormulary === 'unknown') {
    outcomeCode = LAYER_OUTCOME_CODES.UNVERIFIED_FORMULARY_CHECK_REQUIRED;
    classificationLabel = 'Facility formulary not yet verified against official record';
    explanation =
      'No verified official facility formulary record is available here. Confirm on the pharmacy counter’s displayed EDL/formulary board whether this facility tier stocks the exact generic salt, strength, and dosage form.';
    eligibleForStockoutGrievance = counterStockStatus === 'out_of_stock';
    recommendedNextActions = [
      'Check the displayed EDL / Formulary board at the pharmacy window.',
      'Ask the pharmacist to check stock by exact generic salt, strength, and dosage form.',
      'If confirmed on the facility formulary and out of stock, request a dated NA endorsement and return to your prescribing doctor.',
    ];
  } else if (inFacilityFormulary === 'not_included_for_tier') {
    outcomeCode = LAYER_OUTCOME_CODES.ESSENTIAL_OUTSIDE_FACILITY_TIER;
    classificationLabel =
      inEssentialList === 'listed'
        ? 'On Essential-Medicine List, but outside this facility tier’s formulary'
        : 'Outside this facility tier’s formulary';
    explanation = `Even if a medicine appears on NLEM or a State EDL, ${tierProfile.label} only stocks medicines approved for its tier formulary. This is a tier-scope boundary rather than a pharmacy counter stockout.`;
    eligibleForStockoutGrievance = false;
    recommendedNextActions = [
      'Confirm with the prescribing doctor whether a higher-tier public facility (e.g., SDH/DH/Medical College) stocks this item or whether referral is needed.',
      'Check whether the medicine belongs to a dedicated vertical programme counter (NTEP, NACO, JSSK) rather than general OPD pharmacy.',
      'Do not ask non-clinicians to substitute a different drug or dose.',
    ];
  } else if (inFacilityFormulary === 'included' && (counterStockStatus === 'out_of_stock' || counterStockStatus === 'batch_quarantined')) {
    outcomeCode = LAYER_OUTCOME_CODES.ENTITLED_FORMULARY_STOCKOUT;
    classificationLabel = 'Entitled facility-formulary medicine unavailable at counter (Stockout)';
    explanation =
      'The medicine is authorized in the facility formulary (and/or State EDL), but physical stock is unavailable or quarantined at the dispensing counter. This is a genuine stock-unavailability incident.';
    eligibleForStockoutGrievance = true;
    recommendedNextActions = [
      'Request a dated "Not Available (NA)" / Out-of-Stock endorsement on the OPD slip or counter slip.',
      'Confirm whether an alternate programme counter (JSSK/NTEP/ART) or hospital emergency local-purchase indent is available.',
      'Return to the prescribing doctor for any clinical decision, and prepare a stock-unavailability complaint for the Hospital GRO / CMO / State Helpline.',
    ];
  } else if (inFacilityFormulary === 'included' && counterStockStatus === 'in_stock') {
    outcomeCode = LAYER_OUTCOME_CODES.ENTITLED_AND_AVAILABLE;
    classificationLabel = 'Entitled on formulary and available at counter';
    explanation =
      'All three layers align: policy entitlement, facility formulary authorization, and physical counter stock.';
    eligibleForStockoutGrievance = false;
    recommendedNextActions = ['Collect dispensed medicine at the free counter and verify strength, dosage form, and expiry date on the pack.'];
  } else if (inEssentialList === 'not_listed' && inFacilityFormulary === 'not_listed') {
    outcomeCode = LAYER_OUTCOME_CODES.OUTSIDE_EDL_AND_FORMULARY;
    classificationLabel = 'Outside Essential-Medicine List and facility formulary';
    explanation =
      'The prescribed item is outside both the Essential-Medicine List and the facility formulary. It is not covered as a free formulary stockout unless hospital local-purchase rules apply.';
    eligibleForStockoutGrievance = false;
    recommendedNextActions = [
      'Return to your prescribing doctor at the public facility to discuss the prescription.',
      'Verify whether the prescription was written by brand name while an identical generic salt/strength is already on the facility formulary.',
    ];
  }

  return {
    distinctionNotice: EML_FORMULARY_STOCK_DISTINCTION_NOTICE,
    layers: MEDICINE_LIST_LAYERS,
    observedInputs: {
      inEssentialList,
      inFacilityFormulary,
      counterStockStatus,
      facilityTier: tierKey,
      hasOfficialFormularyRecord: Boolean(hasOfficialFormularyRecord),
    },
    liveStockConfirmedByGuide: false,
    requiresCounterVerification: counterStockStatus === 'not_checked',
    outcomeCode,
    classificationLabel,
    explanation,
    eligibleForStockoutGrievance,
    recommendedNextActions,
    clinicalBoundaryNotice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
  };
}

function buildChecklistStatus(templateItems, completedIds = []) {
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);
  const items = templateItems.map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));
  const total = items.length;
  const completed = items.filter((item) => item.completed).length;
  const mandatoryPending = items.filter((item) => item.mandatory && !item.completed).length;
  return {
    total,
    completed,
    mandatoryPending,
    percentComplete: total > 0 ? Math.round((completed / total) * 100) : 0,
    items,
  };
}

/**
 * Builds the pharmacy counter enquiry checklist, enriched with facility-tier
 * and vertical-programme context where relevant.
 */
export function buildPharmacyCounterEnquiryChecklist({
  facilityTier = FACILITY_TIERS.DH,
  programmeId,
  completedIds = [],
} = {}) {
  const tierKey = Object.values(FACILITY_TIERS).includes(facilityTier) ? facilityTier : FACILITY_TIERS.DH;
  const programme = programmeId ? NATIONAL_FREE_MEDICINE_PROGRAMMES[programmeId] || null : null;
  const status = buildChecklistStatus(PHARMACY_COUNTER_ENQUIRY_CHECKLIST, completedIds);

  return {
    checklistType: 'pharmacy_counter_enquiry',
    facilityTier: FACILITY_TIER_PROFILES[tierKey],
    programmeContext: programme
      ? {
          id: programme.id,
          name: programme.name,
          dispensingChannel: programme.dispensingChannel,
        }
      : null,
    clinicalBoundaryNotice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
    ...status,
  };
}

/**
 * Builds the grievance preparation checklist, attaching verified state
 * escalation info only when an official state record exists.
 */
export function buildGrievancePreparationChecklist({
  stateCode,
  completedIds = [],
} = {}) {
  const normalizedState = normalizeCode(stateCode);
  const stateRecord = normalizedState ? OFFICIAL_STATE_PROGRAMME_RECORDS[normalizedState] || null : null;
  const status = buildChecklistStatus(GRIEVANCE_PREPARATION_CHECKLIST, completedIds);

  return {
    checklistType: 'grievance_preparation',
    stateRecordAvailable: Boolean(stateRecord),
    verifiedStatePortal: stateRecord
      ? {
          stateCode: stateRecord.stateCode,
          stateName: stateRecord.stateName,
          grievancePortalUrl: stateRecord.grievancePortalUrl,
          helpline: stateRecord.helpline,
        }
      : null,
    privacyNotice: PRIVACY_AND_LOCAL_REPORT_NOTICE,
    ...status,
  };
}

/**
 * Builds tiered official grievance escalation channels for a stock-unavailability report.
 */
export function buildGrievanceEscalationRoutes({ stateCode } = {}) {
  const normalizedState = normalizeCode(stateCode);
  const stateRecord = normalizedState ? OFFICIAL_STATE_PROGRAMME_RECORDS[normalizedState] || null : null;

  const routes = [
    {
      level: 1,
      authority: 'Hospital Medical Superintendent / Grievance Redressal Officer (GRO) & Pharmacy In-Charge',
      scope: 'Immediate facility-level verification of DVDMS/store stock, NA endorsement, and emergency local-purchase indent.',
      officialPortalUrl: null,
      channelNote: 'Submit at the hospital helpdesk / Medical Superintendent office with your OPD slip date and counter number.',
    },
    {
      level: 2,
      authority: 'District Chief Medical Officer (CMO / CMHO) & Health Helpline (104)',
      scope: 'District-level escalation when a formulary medicine remains unavailable or NA endorsement is refused.',
      officialPortalUrl: null,
      helpline: stateRecord?.helpline || '104 (where operational in state)',
      channelNote: 'Provide hospital name, visit date, generic drug specification, and counter response.',
    },
  ];

  if (stateRecord && validateOfficialScopeRecord(stateRecord).valid) {
    routes.push({
      level: 3,
      authority: `${stateRecord.stateName} Health Grievance Portal (${stateRecord.implementingBody})`,
      scope: `State-level redressal under ${stateRecord.programmeName}.`,
      officialPortalUrl: stateRecord.grievancePortalUrl,
      helpline: stateRecord.helpline,
      lastVerified: stateRecord.lastVerified,
    });
  } else {
    routes.push({
      level: 3,
      authority: 'State Health Department / State Medical Services Corporation Grievance Portal',
      scope: 'No verified state grievance URL is registered in this guide for the selected state; check the official State Health Department (.gov.in / .nic.in) website.',
      officialPortalUrl: null,
      unverifiedStateOmitted: Boolean(normalizedState),
    });
  }

  routes.push({
    level: 4,
    authority: 'CPGRAMS (Centralised Public Grievance Redress and Monitoring System)',
    scope: 'Formal online escalation for unresolved public hospital essential-medicine stockouts.',
    officialPortalUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-18',
  });

  return routes;
}

/**
 * Generates a structured, local-only stock-unavailability complaint report.
 * Refuses any request asking for medication substitution or treatment changes,
 * redacts PII from free-text notes, and enforces official-record-only scope.
 */
export function generateStockUnavailabilityReport(input = {}) {
  const boundaryCheck = inspectClinicalAndPrivacyBoundaries(input);
  if (!boundaryCheck.allowed) {
    return {
      status: 'refused_clinical_boundary',
      allowed: false,
      refusalReason: boundaryCheck.refusalReason,
      clinicalBoundaryNotice: boundaryCheck.notice,
      safeNextStep: boundaryCheck.safeNextStep,
      report: null,
    };
  }

  const stateCode = normalizeCode(input.stateCode);
  const facilityTier = Object.values(FACILITY_TIERS).includes(input.facilityTier)
    ? input.facilityTier
    : FACILITY_TIERS.DH;
  const referenceDate = input.referenceDate || new Date();

  const scopeLookup = lookupProgrammeScope({
    stateCode,
    facilityId: input.facilityId,
    facilityTier,
    programmeId: input.programmeId,
    customFacilityRecords: input.customFacilityRecords,
    referenceDate,
  });

  const layerAnalysis = distinguishMedicineListLayers({
    inEssentialList: input.inEssentialList || 'unknown',
    inFacilityFormulary: input.inFacilityFormulary || 'unknown',
    counterStockStatus: input.counterStockStatus || 'out_of_stock',
    facilityTier,
    hasOfficialFormularyRecord:
      Boolean(input.hasOfficialFormularyRecord) ||
      scopeLookup.facilityScopeStatus === 'official_record_available',
  });

  const counterChecklist = buildPharmacyCounterEnquiryChecklist({
    facilityTier,
    programmeId: input.programmeId,
    completedIds: input.counterChecklistCompletedIds,
  });

  const grievanceChecklist = buildGrievancePreparationChecklist({
    stateCode,
    completedIds: input.grievanceChecklistCompletedIds,
  });

  const escalationRoutes = buildGrievanceEscalationRoutes({ stateCode });

  const sanitizedCounterResponse = redactSensitiveIdentifiers(input.counterResponse || '');
  const sanitizedNotes = redactSensitiveIdentifiers(input.notes || '');
  const sanitizedFacilityName = redactSensitiveIdentifiers(input.facilityName || '') || '[FILL OFFLINE: Public Hospital Name]';

  const visitDate = isValidIsoDate(input.visitDate) ? input.visitDate.trim() : '[FILL OFFLINE: YYYY-MM-DD]';

  const report = {
    reportVersion: '1.0.0',
    issueNumber: 3336,
    localOnlyPreparation: true,
    piiRedacted: boundaryCheck.piiDetected,
    clinicalBoundaryNotice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
    privacyNotice: PRIVACY_AND_LOCAL_REPORT_NOTICE,
    facilityDetails: {
      facilityName: sanitizedFacilityName,
      facilityTier: FACILITY_TIER_PROFILES[facilityTier].label,
      district: redactSensitiveIdentifiers(input.district || '') || '[FILL OFFLINE: District]',
      stateCode: stateCode || '[FILL OFFLINE: State/UT]',
      departmentOrCounter: redactSensitiveIdentifiers(input.departmentOrCounter || '') || '[FILL OFFLINE: OPD/Pharmacy Counter]',
      visitDate,
    },
    medicineSpecification: {
      genericSaltName: redactSensitiveIdentifiers(input.medicineName || '') || '[FILL OFFLINE: Generic Salt Name]',
      strength: redactSensitiveIdentifiers(input.strength || '') || '[FILL OFFLINE: Strength e.g. 500 mg]',
      dosageForm: redactSensitiveIdentifiers(input.dosageForm || '') || '[FILL OFFLINE: Tablet / Syrup / Injection]',
      programmeId: input.programmeId || 'nhm_fdsi',
    },
    counterObservation: {
      counterResponse: sanitizedCounterResponse || 'Reported unavailable at hospital pharmacy counter.',
      naEndorsementGiven: Boolean(input.naEndorsementGiven),
      directedToBuyOutside: Boolean(input.directedToBuyOutside),
      notes: sanitizedNotes,
    },
    programmeScope: scopeLookup,
    layerAnalysis,
    checklists: {
      pharmacyCounterEnquiry: counterChecklist,
      grievancePreparation: grievanceChecklist,
    },
    escalationRoutes,
    patientOfflinePlaceholders: {
      patientName: '[FILL OFFLINE]',
      opdOrRegistrationNumber: '[FILL OFFLINE]',
      contactNumber: '[FILL OFFLINE]',
    },
  };

  return {
    status: 'ready_for_local_review',
    allowed: true,
    refusalReason: null,
    clinicalBoundaryNotice: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
    report,
  };
}

/**
 * Formats a generated stock-unavailability report as plain text for offline
 * printing or personal grievance preparation without embedding sensitive PII.
 */
export function exportStockUnavailabilityReportText(result = {}) {
  if (!result || result.allowed === false || !result.report) {
    return [
      'STOCK-UNAVAILABILITY REPORT NOT GENERATED',
      `Reason: ${result?.refusalReason || 'Missing report payload'}`,
      `Notice: ${result?.clinicalBoundaryNotice || NO_SUBSTITUTION_OR_TREATMENT_NOTICE}`,
    ].join('\n');
  }

  const r = result.report;
  const lines = [
    'GOVERNMENT HOSPITAL FREE-MEDICINE STOCK-UNAVAILABILITY REPORT (LOCAL PREPARATION)',
    '================================================================================',
    `Clinical Safety Boundary: ${r.clinicalBoundaryNotice}`,
    `Privacy Notice: ${r.privacyNotice}`,
    '',
    '1. FACILITY & VISIT DETAILS',
    `- Facility Name: ${r.facilityDetails.facilityName}`,
    `- Facility Tier: ${r.facilityDetails.facilityTier}`,
    `- District / State: ${r.facilityDetails.district} / ${r.facilityDetails.stateCode}`,
    `- Department / Counter: ${r.facilityDetails.departmentOrCounter}`,
    `- Visit Date: ${r.facilityDetails.visitDate}`,
    `- Patient / OPD Slip Ref: ${r.patientOfflinePlaceholders.opdOrRegistrationNumber}`,
    '',
    '2. PRESCRIBED MEDICINE (NON-CLINICAL SPECIFICATION ONLY)',
    `- Generic / Salt Name: ${r.medicineSpecification.genericSaltName}`,
    `- Strength / Dosage Form: ${r.medicineSpecification.strength} (${r.medicineSpecification.dosageForm})`,
    `- Programme Context: ${r.medicineSpecification.programmeId}`,
    '',
    '3. ENTITLEMENT LAYER CLASSIFICATION (EDL vs. FORMULARY vs. STOCK)',
    `- Classification: ${r.layerAnalysis.classificationLabel}`,
    `- Explanation: ${r.layerAnalysis.explanation}`,
    `- Eligible for Stockout Grievance: ${r.layerAnalysis.eligibleForStockoutGrievance ? 'Yes' : 'Verify tier/formulary boundary first'}`,
    '',
    '4. OFFICIAL PROGRAMME SCOPE STATUS',
    `- State Scope Status: ${r.programmeScope.stateScopeStatus} — ${r.programmeScope.stateScopeMessage}`,
    `- Facility Scope Status: ${r.programmeScope.facilityScopeStatus} — ${r.programmeScope.facilityScopeMessage}`,
    '',
    '5. COUNTER OBSERVATION & CHECKLIST PROGRESS',
    `- Counter Response: ${r.counterObservation.counterResponse}`,
    `- Dated NA Endorsement Given: ${r.counterObservation.naEndorsementGiven ? 'Yes' : 'No'}`,
    `- Directed to Buy Outside: ${r.counterObservation.directedToBuyOutside ? 'Yes' : 'No'}`,
    `- Counter Enquiry Checklist: ${r.checklists.pharmacyCounterEnquiry.completed}/${r.checklists.pharmacyCounterEnquiry.total} completed`,
    `- Grievance Prep Checklist: ${r.checklists.grievancePreparation.completed}/${r.checklists.grievancePreparation.total} completed`,
    '',
    '6. ESCALATION CHANNELS',
    ...r.escalationRoutes.map(
      (route) =>
        `- Level ${route.level}: ${route.authority}${route.officialPortalUrl ? ` (${route.officialPortalUrl})` : ''}${route.helpline ? ` | Helpline: ${route.helpline}` : ''}`
    ),
  ];

  if (r.counterObservation.notes) {
    lines.push('', `Notes (Redacted): ${r.counterObservation.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns a summary overview of all official sources, programmes, and verified
 * state coverage for Issue #3336.
 */
export function getFreeMedicineGuideOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3336_METADATA,
    notices: {
      clinicalBoundary: NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
      layerDistinction: EML_FORMULARY_STOCK_DISTINCTION_NOTICE,
      officialRecordOnly: OFFICIAL_RECORD_ONLY_SCOPE_NOTICE,
      privacy: PRIVACY_AND_LOCAL_REPORT_NOTICE,
    },
    officialSourceCount: OFFICIAL_SOURCES.length,
    nationalProgrammeCount: Object.keys(NATIONAL_FREE_MEDICINE_PROGRAMMES).length,
    verifiedStateRecordCodes: Object.keys(OFFICIAL_STATE_PROGRAMME_RECORDS),
    verifiedFacilityRecordCount: OFFICIAL_FACILITY_RECORDS.length,
    sources: OFFICIAL_SOURCES.map((source) => ({
      ...source,
      freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
    })),
  };
}

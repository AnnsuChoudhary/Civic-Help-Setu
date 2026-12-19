/**
 * issue3284ImmunizationRecordNavigatorService.js
 *
 * Issue #3284: Immunization Record Correction and Missed-Dose Referral Navigator.
 *
 * Helps families locate official immunization records (U-WIN / MCP Card / UIP),
 * understand how to correct clerical/administrative errors, and find an
 * authorized government health facility for missed-dose advice.
 *
 * Strict boundaries:
 * 1. Separates administrative record correction from clinical catch-up schedules.
 * 2. Never asks for or stores a child's full identity or sensitive PII.
 * 3. Never calculates catch-up schedules or vaccine timing; clearly directs all
 *    vaccine timing decisions to qualified health workers (ANM, Medical Officer,
 *    Paediatrician, or District Immunization Clinic staff).
 */

export const ISSUE_3284_METADATA = Object.freeze({
  issueNumber: 3284,
  title: 'Immunization Record Correction and Missed-Dose Referral Navigator',
  domain: 'public-health-immunization-navigation',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  collectsChildFullIdentity: false,
  collectsSensitivePII: false,
  generatesCatchUpSchedule: false,
  makesVaccineTimingDecisions: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const CLINICAL_TIMING_BOUNDARY_NOTICE =
  'Navigation and administrative guidance only. This tool does NOT generate catch-up immunization schedules, calculate minimum dose intervals, or make vaccine timing decisions. Always consult a qualified health worker (ANM, PHC Medical Officer, Paediatrician, or District Immunization Clinic doctor) with your physical MCP/immunization card for any missed-dose or vaccine timing decision.';

export const CHILD_IDENTITY_PRIVACY_NOTICE =
  'Do NOT enter a child’s full name, date of birth, Aadhaar number, birth certificate number, parent/guardian phone number, email, residential address, or U-WIN/ABHA beneficiary ID here. Use this local checklist only to gather documents offline and access official government health portals or authorized clinics directly.';

export const WORKFLOW_TRACKS = Object.freeze({
  RECORD_CORRECTION: 'record_correction',
  MISSED_DOSE_CLINICAL_REFERRAL: 'missed_dose_clinical_referral',
  BOTH_TRACKS_SEPARATED: 'both_tracks_separated',
});

export const CLERICAL_ERROR_TYPES = Object.freeze({
  NAME_SPELLING_OR_TRANSLITERATION: 'name_spelling_or_transliteration',
  DOB_OR_AGE_MISMATCH: 'dob_or_age_mismatch',
  DOSE_DATE_OR_BATCH_ERROR: 'dose_date_or_batch_error',
  MISSING_HISTORICAL_DOSE: 'missing_historical_dose',
  DUPLICATE_OR_UNLINKED_PROFILE: 'duplicate_or_unlinked_profile',
  GUARDIAN_MOBILE_OR_FACILITY_TAG: 'guardian_mobile_or_facility_tag',
});

export const FACILITY_TIERS = Object.freeze({
  SHC_AAM: 'shc_aam',
  PHC_UPHC: 'phc_uphc',
  CHC_BLOCK: 'chc_block',
  DISTRICT_HOSPITAL_DIO: 'district_hospital_dio',
});

export const OFFICIAL_IMMUNIZATION_PORTALS = Object.freeze([
  {
    id: 'uwin-mohfw-portal',
    title: 'U-WIN Portal (Universal Immunization Programme Digital Platform)',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    url: 'https://uwin.mohfw.gov.in',
    helpline: '1075 (National Health Helpline) / 104 (State Health Helpline)',
    regulationRef: 'MoHFW Universal Immunization Programme (UIP) Digital Registry',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([
      WORKFLOW_TRACKS.RECORD_CORRECTION,
      WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
    ]),
    scope:
      'Locate digital immunization certificates, verify recorded doses, book routine UIP session slots, and check beneficiary registration status using guardian mobile OTP directly on the official portal.',
  },
  {
    id: 'mohfw-uip-portal',
    title: 'Ministry of Health & Family Welfare (MoHFW) — Universal Immunization Programme',
    authority: 'Ministry of Health & Family Welfare, Govt. of India',
    url: 'https://mohfw.gov.in',
    helpline: '1075',
    regulationRef: 'National Immunization Schedule & UIP Operational Guidelines',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([
      WORKFLOW_TRACKS.RECORD_CORRECTION,
      WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
    ]),
    scope:
      'Official UIP policy reference, national immunization governance, and State/District Immunization Officer escalation framework.',
  },
  {
    id: 'nhm-child-health-mcp',
    title: 'National Health Mission (NHM) — Child Health & MCP Card Programme',
    authority: 'National Health Mission, MoHFW, Govt. of India',
    url: 'https://nhm.gov.in',
    helpline: '104 (State Health Helpline)',
    regulationRef: 'Mother and Child Protection (MCP) Card & VHSND Outreach Framework',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([
      WORKFLOW_TRACKS.RECORD_CORRECTION,
      WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
    ]),
    scope:
      'Guidance on physical MCP Card / Mamta Card retention, Village Health Sanitation & Nutrition Day (VHSND) sessions, ASHA/ANM outreach, and PHC/CHC referral care.',
  },
  {
    id: 'abdm-abha-portal',
    title: 'Ayushman Bharat Digital Mission (ABDM) / ABHA Health ID',
    authority: 'National Health Authority (NHA), Govt. of India',
    url: 'https://abdm.gov.in',
    alternateUrl: 'https://abha.abdm.gov.in',
    helpline: '1800-11-4477 / 14477',
    regulationRef: 'ABDM Health Record Linkage Framework (Strictly Optional)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([WORKFLOW_TRACKS.RECORD_CORRECTION]),
    scope:
      'Optional linkage of digital immunization records to ABHA. ABHA is voluntary and never mandatory to receive childhood immunization or missed-dose medical advice at government clinics.',
  },
  {
    id: 'cowin-historical-portal',
    title: 'Co-WIN Portal (Historical COVID-19 Certificate Corrections Only)',
    authority: 'Ministry of Health & Family Welfare, Govt. of India',
    url: 'https://www.cowin.gov.in',
    helpline: '1075',
    regulationRef: 'Co-WIN Historical COVID-19 Vaccination Certificate Correction Desk',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([WORKFLOW_TRACKS.RECORD_CORRECTION]),
    scope:
      'Use only for historical COVID-19 certificate name/year/passport clerical corrections; routine childhood UIP vaccination records are managed under U-WIN and facility MCP/RCH registers.',
  },
  {
    id: 'cpgrams-health-escalation',
    title: 'CPGRAMS — Public Grievance Escalation (Unresolved Record Corrections)',
    authority: 'Department of Administrative Reforms & Public Grievances, Govt. of India',
    url: 'https://pgportal.gov.in',
    helpline: '104 / 1075 (State/National Health Helplines first)',
    regulationRef: 'Centralized Public Grievance Redress and Monitoring System',
    lastVerified: '2026-12-16',
    isOfficial: true,
    trackSupport: Object.freeze([WORKFLOW_TRACKS.RECORD_CORRECTION]),
    scope:
      'Escalate persistent clerical record errors (with anonymized reference slip/ticket number only) when PHC/CHC/District Immunization Officer correction requests remain unresolved.',
  },
]);

export const WORKFLOW_SEPARATION_GUIDES = Object.freeze([
  {
    track: WORKFLOW_TRACKS.RECORD_CORRECTION,
    title: 'Track 1: Administrative & Clerical Record Correction (Non-Clinical)',
    purpose:
      'Fixes data-entry mistakes, missing historical entries, or duplicate beneficiary profiles without changing any medical vaccination plan.',
    handledBy:
      'Vaccinating Facility U-WIN Data Entry Operator (DEO) / ANM, PHC Medical Officer (MO), Block Nodal Desk, or District Immunization Officer (DIO)',
    examples: Object.freeze([
      'Misspelled child or guardian name on U-WIN certificate vs. birth slip / MCP card',
      'Wrong date of birth or gender recorded in digital entry',
      'Correct dose given on physical MCP card missing from U-WIN or showing wrong date/batch number',
      'Duplicate beneficiary entries across two mobile numbers or migrated districts',
    ]),
    neverIncludes:
      'Does not authorize skipping, repeating, or rescheduling clinical vaccine doses—if a dose entry is genuinely uncertain, a qualified clinician evaluates the child separately.',
  },
  {
    track: WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
    title: 'Track 2: Clinical Missed-Dose Evaluation & Catch-Up Referral (Health Worker Only)',
    purpose:
      'Assesses what vaccines are clinically safe and appropriate after a delayed or missed visit—decided exclusively by qualified health workers.',
    handledBy:
      'Qualified Health Workers: ANM (under UIP standing protocols), PHC/UPHC Medical Officer, CHC/District Hospital Paediatrician, or Immunization Clinic Doctor',
    examples: Object.freeze([
      'Delayed arrival past the due date on the MCP card due to travel, illness, or migration',
      'Unclear prior vaccination history where physical card is partially lost',
      'Catch-up planning for a child with an underlying medical condition or prior adverse event',
    ]),
    neverIncludes:
      'Never relies on automated web calculators or self-scheduled dose spacing; vaccine timing, minimum intervals, and contraindications require in-person clinical verification.',
  },
]);

export const CLERICAL_CORRECTION_GUIDES = Object.freeze([
  {
    errorType: CLERICAL_ERROR_TYPES.NAME_SPELLING_OR_TRANSLITERATION,
    title: 'Misspelled Name or Transliteration Error',
    correctionPath:
      'Check U-WIN self-service edit option (where permitted) or request a demographic correction at the vaccinating PHC/UPHC U-WIN desk with the physical MCP card and birth/hospital record.',
    verificationBasis: 'Physical MCP card + hospital birth/discharge slip or birth certificate (shown offline at facility)',
    approvingAuthority: 'PHC/UPHC Medical Officer / U-WIN Facility Verifier / DIO',
  },
  {
    errorType: CLERICAL_ERROR_TYPES.DOB_OR_AGE_MISMATCH,
    title: 'Incorrect Date of Birth (DOB) or Age Entry',
    correctionPath:
      'Do not attempt to re-register as a new child; request DOB rectification through the vaccinating facility MO / Block Immunization Nodal Desk so due-dose alerts remain accurate.',
    verificationBasis: 'Hospital birth record or municipal/panchayat birth certificate (shown offline)',
    approvingAuthority: 'PHC Medical Officer / Block Medical Officer / District Immunization Officer (DIO)',
  },
  {
    errorType: CLERICAL_ERROR_TYPES.DOSE_DATE_OR_BATCH_ERROR,
    title: 'Wrong Dose Administration Date or Vaccine Batch Number',
    correctionPath:
      'Compare the physical MCP card stamp/entry against the ANM RCH/UIP due-list register at the sub-centre or PHC; ask the ANM and Facility Nodal Operator to align the digital entry with the signed register.',
    verificationBasis: 'Signed physical MCP card + Facility Immunization Register / Session Tally Sheet',
    approvingAuthority: 'ANM & PHC Medical Officer / Cold-Chain & Immunization Nodal Officer',
  },
  {
    errorType: CLERICAL_ERROR_TYPES.MISSING_HISTORICAL_DOSE,
    title: 'Previously Administered Dose Missing from Digital Record',
    correctionPath:
      'Submit a back-entry verification request at the facility that administered the dose (or present the stamped MCP card at your current government PHC for DIO-approved historical entry reconciliation).',
    verificationBasis: 'Stamped/signed physical MCP card, private clinic immunization booklet, or hospital discharge summary',
    approvingAuthority: 'Facility Medical Officer / District Immunization Officer (DIO)',
  },
  {
    errorType: CLERICAL_ERROR_TYPES.DUPLICATE_OR_UNLINKED_PROFILE,
    title: 'Duplicate Profiles or Records Split Across States/Districts',
    correctionPath:
      'Inform the ANM or PHC U-WIN operator that a prior registration exists under an earlier mobile number or district so profiles are reconciled instead of creating another duplicate record.',
    verificationBasis: 'Both physical MCP cards / previous session facility name and date (no PII entered here)',
    approvingAuthority: 'Block Immunization Nodal Officer / District Immunization Officer (DIO)',
  },
  {
    errorType: CLERICAL_ERROR_TYPES.GUARDIAN_MOBILE_OR_FACILITY_TAG,
    title: 'Changed Guardian Mobile Number or Wrong Facility Tagging',
    correctionPath:
      'Visit the nearest Sub-Health Centre / PHC with the physical MCP card and guardian photo ID to update the linked guardian contact number in U-WIN and transfer follow-up to the current catchment area.',
    verificationBasis: 'Physical MCP card + Guardian government photo ID (shown in person at clinic)',
    approvingAuthority: 'ANM / PHC U-WIN Data Entry Operator / Medical Officer',
  },
]);

export const AUTHORIZED_FACILITY_TIERS = Object.freeze([
  {
    tier: FACILITY_TIERS.SHC_AAM,
    label: 'Sub-Health Centre (SHC) / Ayushman Arogya Mandir / VHSND Session',
    authorizedStaff: 'Auxiliary Nurse Midwife (ANM), Community Health Officer (CHO), ASHA Facilitator',
    supportsRecordCorrection: true,
    supportsMissedDoseAdvice: true,
    correctionAuthority:
      'Verifies entries against the physical MCP card and RCH/immunization session register; initiates U-WIN correction or forwards register verification to the parent PHC.',
    clinicalDecisionAuthority:
      'ANM / CHO screens the child and physical MCP card for routine missed-dose eligibility under UIP guidelines and refers complex or uncertain cases to the PHC Medical Officer.',
    visitPreparation:
      'Carry physical MCP card and visit on routine immunization / VHSND day or Sub-Centre clinic hours.',
  },
  {
    tier: FACILITY_TIERS.PHC_UPHC,
    label: 'Primary Health Centre (PHC) / Urban PHC (UPHC)',
    authorizedStaff: 'Medical Officer (MO), Immunization Nodal Nurse, U-WIN Data Entry Operator (DEO)',
    supportsRecordCorrection: true,
    supportsMissedDoseAdvice: true,
    correctionAuthority:
      'Primary facility desk for clerical U-WIN rectifications (spelling, DOB mismatch, missing historical dose reconciliation, guardian mobile update).',
    clinicalDecisionAuthority:
      'Medical Officer evaluates missed doses, verifies age/interval criteria clinically, and prescribes authorized UIP catch-up doses.',
    visitPreparation:
      'Carry physical MCP card, hospital birth/discharge slip (for clerical DOB/name edits), and guardian ID in person.',
  },
  {
    tier: FACILITY_TIERS.CHC_BLOCK,
    label: 'Community Health Centre (CHC) / Block PHC',
    authorizedStaff: 'Block Medical Officer (BMO), Paediatrician / MO, Block Immunization Nodal Desk',
    supportsRecordCorrection: true,
    supportsMissedDoseAdvice: true,
    correctionAuthority:
      'Escalation point for cross-sub-centre duplicate records, locked U-WIN entries, or delayed PHC corrections.',
    clinicalDecisionAuthority:
      'MO / Paediatrician handles multi-dose catch-up planning, inter-state migrant card review, and post-illness deferral evaluations.',
    visitPreparation:
      'Carry MCP card, any prior private/public immunization slips, and PHC reference note if escalated.',
  },
  {
    tier: FACILITY_TIERS.DISTRICT_HOSPITAL_DIO,
    label: 'District Hospital Immunization Clinic & District Immunization Officer (DIO / CMO Office)',
    authorizedStaff: 'District Immunization Officer (DIO), Paediatrician, District Cold-Chain / U-WIN Manager',
    supportsRecordCorrection: true,
    supportsMissedDoseAdvice: true,
    correctionAuthority:
      'Highest district administrative authority for locked historical U-WIN corrections, inter-district merges, and formal record-dispute resolution.',
    clinicalDecisionAuthority:
      'Paediatric Specialist / Immunization Clinic Doctor advises on complex missed-dose histories, special clinical conditions, or lost-card assessments.',
    visitPreparation:
      'Carry all available physical cards/hospital discharge summaries and ask for the Immunization Clinic / DIO desk.',
  },
]);

export const STATE_FACILITY_CONTACTS = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'All India (MoHFW / NHM Default Directory)',
    stateHealthPortal: 'https://mohfw.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (State Health Helpline) / 1075 (National MoHFW Helpline)',
    localRecordCorrectionDesk:
      'Nearest Government PHC/UPHC U-WIN Desk -> Block Immunization Nodal Officer -> District Immunization Officer (DIO) at CMO Office',
    missedDoseClinicPoint:
      'Local ANM (Ayushman Arogya Mandir / VHSND session), PHC/UPHC Medical Officer, CHC Paediatric Clinic, or District Hospital Immunization Clinic',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    stateHealthPortal: 'https://upnrhm.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (UP Health Helpline) / 1075',
    localRecordCorrectionDesk:
      'UP PHC/UPHC U-WIN Operator -> Block MOIC (Community Health Centre) -> District Immunization Officer (DIO) at CMO Office',
    missedDoseClinicPoint:
      'UP Ayushman Arogya Mandir ANM (VHSND), Block PHC/CHC Medical Officer, or District Women/Child Hospital Immunization Clinic',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    stateHealthPortal: 'https://health.delhi.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1075',
    localRecordCorrectionDesk:
      'Delhi Govt Dispensary / Mohalla Clinic / MCD Polyclinic Immunization Desk -> District Immunization Officer (CDMO Office)',
    missedDoseClinicPoint:
      'Delhi Govt Dispensary / Polyclinic Medical Officer, MCD/NDMC Maternity Centre, or Govt Hospital Paediatric Immunization Clinic',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    stateHealthPortal: 'https://arogya.maharashtra.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (Maharashtra Health Helpline) / 1075',
    localRecordCorrectionDesk:
      'PHC / Urban Health Post U-WIN Desk -> Taluka Health Officer (THO) -> District Maternal & Child Health / RCH Officer (DIO)',
    missedDoseClinicPoint:
      'Sub-Centre ANM, PHC/Municipal Ward Dispensary Medical Officer, Rural Hospital (RH), or District Civil Hospital Immunization Clinic',
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    stateHealthPortal: 'https://hfwcom.karnataka.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (Arogya Sahayavani) / 1075',
    localRecordCorrectionDesk:
      'PHC / Namma Clinic U-WIN Desk -> Taluk Health Officer (THO) -> District RCH / Immunization Officer (DHO Office)',
    missedDoseClinicPoint:
      'Sub-Centre ANM, PHC/UPHC Medical Officer, Taluk General Hospital, or District Hospital Paediatric Immunization Clinic',
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    stateHealthPortal: 'https://www.tnhealth.tn.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (TN Health Helpline) / 1075',
    localRecordCorrectionDesk:
      'PHC / Urban PHC PICME & U-WIN Desk -> Block Medical Officer -> Deputy Director of Health Services (DDHS / District Immunization Desk)',
    missedDoseClinicPoint:
      'Village Health Nurse (VHN) / Urban Health Nurse, PHC Medical Officer, Taluk Hospital, or Govt Medical College Immunization Clinic',
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    stateHealthPortal: 'https://www.wbhealth.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1075',
    localRecordCorrectionDesk:
      'Block PHC / Urban PHC U-WIN Desk -> BMOH -> District Family Welfare & Immunization Officer (CMOH Office)',
    missedDoseClinicPoint:
      'Sub-Centre ANM, BPHC/UPHC Medical Officer, Sub-Divisional Hospital, or District Hospital Immunization Clinic',
  }),
  GJ: Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    stateHealthPortal: 'https://gujhealth.gujarat.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 (Gujarat Health Helpline) / 1075',
    localRecordCorrectionDesk:
      'PHC / UHC Mamta & U-WIN Desk -> Taluka Health Officer -> District RCH / Immunization Officer (District Panchayat Health Branch)',
    missedDoseClinicPoint:
      'Female Health Worker (FHW) at Mamta Divas, PHC/UHC Medical Officer, CHC, or District Civil Hospital Paediatric Clinic',
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    stateHealthPortal: 'https://rajswasthya.nic.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1075',
    localRecordCorrectionDesk:
      'PHC / UPHC PCTS & U-WIN Desk -> Block CMHO (BCMHO) -> District RCH Officer (RCHO / CMHO Office)',
    missedDoseClinicPoint:
      'Sub-Centre ANM (MCHN Day), PHC/CHC Medical Officer, or District Hospital MCH Immunization Clinic',
  }),
  BR: Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    stateHealthPortal: 'https://statehealthsocietybihar.org',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1075',
    localRecordCorrectionDesk:
      'Block PHC / APHC U-WIN Operator -> MOIC -> District Immunization Officer (DIO, Civil Surgeon Office)',
    missedDoseClinicPoint:
      'Sub-Centre / Anganwadi ANM (VHSND), Block PHC Medical Officer, Referral Hospital, or Sadar Hospital Immunization Clinic',
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    stateHealthPortal: 'https://dhs.kerala.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1056 (DISHA) / 1075',
    localRecordCorrectionDesk:
      'Family Health Centre (FHC) / UPHC U-WIN Desk -> Block FHC Medical Officer -> District RCH Officer (DMO Office)',
    missedDoseClinicPoint:
      'JPHN at FHC/Sub-Centre, FHC/CHC Medical Officer, Taluk Hospital, or District/General Hospital Paediatric Immunization Clinic',
  }),
  MP: Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    stateHealthPortal: 'https://health.mp.gov.in',
    uwinPortal: 'https://uwin.mohfw.gov.in',
    nhmPortal: 'https://nhm.gov.in',
    healthHelpline: '104 / 1075',
    localRecordCorrectionDesk:
      'PHC / Sanjeevani Clinic U-WIN Desk -> Block Medical Officer (BMO) -> District Immunization Officer (CMHO Office)',
    missedDoseClinicPoint:
      'Sub-Centre ANM (Gram Arogya Kendra), PHC/CHC Medical Officer, Civil Hospital, or District Hospital Immunization Clinic',
  }),
});

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'longNumber', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-NUMBER]' },
  { name: 'secretKeyword', regex: /\b(?:otp|password|pin)\s*[:=]?\s*\S+/gi, replacement: '[REDACTED-CREDENTIAL]' },
]);

const DISALLOWED_IDENTITY_FIELDS = Object.freeze([
  'childName',
  'childFullName',
  'firstName',
  'lastName',
  'dateOfBirth',
  'dob',
  'aadhaar',
  'aadhaarNumber',
  'birthCertificateNumber',
  'guardianName',
  'parentName',
  'motherName',
  'fatherName',
  'phone',
  'mobile',
  'email',
  'address',
  'residentialAddress',
  'beneficiaryId',
  'uwinId',
  'abhaNumber',
  'abhaAddress',
]);

const CLINICAL_TIMING_PATTERNS = Object.freeze([
  /\bcatch[\s-]?up\s+schedule\b/i,
  /\bwhen\s+should\s+(?:i|we)\s+give\b/i,
  /\bminimum\s+interval\b/i,
  /\binterval\s+between\s+doses?\b/i,
  /\bnext\s+dose\s+date\b/i,
  /\bcan\s+(?:my|the)\s+child\s+(?:still\s+)?take\b/i,
  /\bwhich\s+vaccine\s+(?:brand|dose)\b/i,
  /\bcalculate\s+(?:missed\s+)?dose\b/i,
  /\bbooster\s+(?:gap|timing|schedule)\b/i,
  /\bcontraindication\b/i,
]);

/**
 * Checks whether a string contains sensitive PII such as Aadhaar, PAN,
 * phone numbers, email addresses, long ID/account numbers, or OTP/PIN tokens.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_PII_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Redacts sensitive PII patterns from optional local preparation notes.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Evaluates source verification freshness against a reference date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const diffMs = referenceDate.getTime() - parsed.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { state: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= 180) {
    return { state: 'aging', ageDays, needsReview: false };
  }
  return { state: 'stale', ageDays, needsReview: true };
}

/**
 * Inspects request options for any attempt to pass a child's full identity
 * or ask for clinical catch-up timing calculation.
 */
export function inspectPrivacyAndClinicalBoundaries(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};

  const blockedIdentityFields = DISALLOWED_IDENTITY_FIELDS.filter((field) => {
    const val = safeOptions[field];
    return val !== undefined && val !== null && String(val).trim() !== '';
  });

  const queryText = [safeOptions.query, safeOptions.notes]
    .filter((value) => typeof value === 'string' && value.trim())
    .join(' ');

  const clinicalReasons = [];
  if (safeOptions.asksForCatchUpSchedule || safeOptions.asksForVaccineTiming) {
    clinicalReasons.push(
      'Vaccine timing and catch-up schedule generation cannot be automated here and must be decided by a qualified health worker.',
    );
  }
  if (queryText && CLINICAL_TIMING_PATTERNS.some((pattern) => pattern.test(queryText))) {
    clinicalReasons.push(
      'Detected a vaccine timing, dose-interval, or catch-up schedule question; directed to a qualified health worker.',
    );
  }

  return {
    collectsChildFullIdentity: false,
    identityFieldsBlocked: blockedIdentityFields.length > 0,
    blockedIdentityFields,
    clinicalTimingRefused: clinicalReasons.length > 0,
    clinicalReasons,
    generatesCatchUpSchedule: false,
    makesVaccineTimingDecisions: false,
  };
}

/**
 * Explicitly separates administrative record-correction guidance from clinical
 * missed-dose referral guidance. Never generates a clinical catch-up schedule.
 */
export function classifyImmunizationNeed(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const boundary = inspectPrivacyAndClinicalBoundaries(safeInput);

  const hasClericalTrack = Boolean(
    safeInput.hasClericalError ||
      safeInput.clericalErrorType ||
      safeInput.needsRecordLookup,
  );

  const hasMissedDoseTrack = Boolean(
    safeInput.hasMissedDose ||
      safeInput.needsMissedDoseAdvice ||
      boundary.clinicalTimingRefused,
  );

  let workflowTrack = WORKFLOW_TRACKS.RECORD_CORRECTION;
  if (hasClericalTrack && hasMissedDoseTrack) {
    workflowTrack = WORKFLOW_TRACKS.BOTH_TRACKS_SEPARATED;
  } else if (hasMissedDoseTrack) {
    workflowTrack = WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL;
  }

  const clericalGuide = safeInput.clericalErrorType
    ? CLERICAL_CORRECTION_GUIDES.find((g) => g.errorType === safeInput.clericalErrorType) || null
    : null;

  return {
    issueNumber: 3284,
    workflowTrack,
    tracksSeparated: true,
    recordCorrectionTrack: {
      active: hasClericalTrack || !hasMissedDoseTrack,
      isClinicalDecision: false,
      clericalErrorType: safeInput.clericalErrorType || null,
      clericalGuide,
      officialPortals: OFFICIAL_IMMUNIZATION_PORTALS.filter((p) =>
        p.trackSupport.includes(WORKFLOW_TRACKS.RECORD_CORRECTION),
      ),
    },
    clinicalReferralTrack: {
      active: hasMissedDoseTrack,
      isClinicalDecision: true,
      generatesCatchUpSchedule: false,
      makesVaccineTimingDecisions: false,
      clinicalTimingRefused: boundary.clinicalTimingRefused,
      clinicalReasons: boundary.clinicalReasons,
      directedToQualifiedHealthWorker: true,
      qualifiedHealthWorkers: Object.freeze([
        'Auxiliary Nurse Midwife (ANM) at Sub-Health Centre / VHSND',
        'Primary Health Centre (PHC / UPHC) Medical Officer',
        'Community Health Centre (CHC) / District Hospital Paediatrician',
        'District Immunization Clinic Doctor',
      ]),
      boundaryNotice: CLINICAL_TIMING_BOUNDARY_NOTICE,
    },
    privacyBoundary: {
      collectsChildFullIdentity: false,
      identityFieldsBlocked: boundary.identityFieldsBlocked,
      blockedIdentityFields: boundary.blockedIdentityFields,
      privacyNotice: CHILD_IDENTITY_PRIVACY_NOTICE,
    },
  };
}

/**
 * Generates a strictly local-only, privacy-preserving document and record
 * checklist without requesting or storing a child's full identity.
 */
export function buildPrivacySafeRecordChecklist(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundary = inspectPrivacyAndClinicalBoundaries(safeOptions);
  const rawNotes = typeof safeOptions.notes === 'string' ? safeOptions.notes : '';
  const notesContainedPII = containsSensitivePII(rawNotes);
  const sanitizedNotes = redactSensitiveText(rawNotes);

  const needsRecordCorrection = Boolean(
    safeOptions.hasClericalError ||
      safeOptions.clericalErrorType ||
      safeOptions.needsRecordLookup ||
      !safeOptions.hasMissedDose,
  );
  const needsMissedDoseAdvice = Boolean(
    safeOptions.hasMissedDose ||
      safeOptions.needsMissedDoseAdvice ||
      boundary.clinicalTimingRefused,
  );

  const items = [
    {
      id: 'physical-mcp-card',
      category: 'official_record',
      track: 'shared',
      title: 'Physical Mother and Child Protection (MCP) / Mamta / Immunization Card',
      instruction:
        'Keep the original booklet/card ready to show at the health facility (contains prior stamped dates, batch stickers, and ANM signatures without uploading child details here).',
      disclosesIdentityHere: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'uwin-portal-self-check',
      category: 'portal_lookup',
      track: WORKFLOW_TRACKS.RECORD_CORRECTION,
      title: 'Verify Digital Status Directly on Official U-WIN Portal',
      instruction:
        'Check certificate availability directly on https://uwin.mohfw.gov.in using the registered guardian mobile OTP—never enter phone numbers or OTPs into third-party checklists.',
      disclosesIdentityHere: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'guardian-id-offline',
      category: 'offline_verification',
      track: WORKFLOW_TRACKS.RECORD_CORRECTION,
      title: 'Guardian Government Photo ID (For In-Person Facility Verification Only)',
      instruction:
        'Carry a valid guardian photo ID in person if requesting a mobile-number update or clerical correction at the PHC/UPHC U-WIN desk.',
      disclosesIdentityHere: false,
      mandatory: needsRecordCorrection,
      completed: false,
    },
  ];

  if (needsRecordCorrection) {
    items.push(
      {
        id: 'birth-or-discharge-slip-offline',
        category: 'clerical_correction',
        track: WORKFLOW_TRACKS.RECORD_CORRECTION,
        title: 'Hospital Birth / Discharge Slip or Birth Certificate (Carry Offline)',
        instruction:
          'Keep the offline birth/discharge document ready only for the PHC Medical Officer or U-WIN verifier when correcting a misspelled name or wrong date of birth.',
        disclosesIdentityHere: false,
        mandatory: true,
        completed: false,
      },
      {
        id: 'clerical-discrepancy-category-note',
        category: 'clerical_correction',
        track: WORKFLOW_TRACKS.RECORD_CORRECTION,
        title: 'Non-Identifying Note of the Specific Clerical Discrepancy',
        instruction:
          'Write down only the error category (e.g., "DOB mismatch on digital certificate", "missing dose stamp from session") and the facility name where the dose was given—omit child name and IDs.',
        disclosesIdentityHere: false,
        mandatory: true,
        completed: false,
      },
    );
  }

  if (needsMissedDoseAdvice) {
    items.push(
      {
        id: 'prior-clinic-slips-for-clinician',
        category: 'clinical_referral_prep',
        track: WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
        title: 'Any Hospital Discharge / Private Clinic Vaccine Slips (For Health Worker Review)',
        instruction:
          'Bring any supplementary immunization slips or vial/batch notes so the ANM, PHC Medical Officer, or Paediatrician can clinically review prior doses in person.',
        disclosesIdentityHere: false,
        mandatory: false,
        completed: false,
      },
      {
        id: 'qualified-health-worker-timing-consult',
        category: 'clinical_referral_prep',
        track: WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
        title: 'In-Person Clinical Assessment with Qualified Health Worker for Vaccine Timing',
        instruction:
          'Ask the ANM, Medical Officer, or Paediatrician at the authorized facility to decide safe catch-up vaccine timing. Do not follow automated schedule guesses.',
        disclosesIdentityHere: false,
        mandatory: true,
        completed: false,
      },
    );
  }

  return {
    issueNumber: 3284,
    localOnly: true,
    remoteUploadEnabled: false,
    collectsChildFullIdentity: false,
    requiresFullIdentity: false,
    childIdentityStored: false,
    identityFieldsBlocked: boundary.identityFieldsBlocked,
    blockedIdentityFields: boundary.blockedIdentityFields,
    notesContainedPII,
    sanitizedNotes,
    tracksSeparated: true,
    generatesCatchUpSchedule: false,
    makesVaccineTimingDecisions: false,
    clinicalTimingRefused: boundary.clinicalTimingRefused,
    clinicalBoundaryNotice: CLINICAL_TIMING_BOUNDARY_NOTICE,
    privacyNotice: CHILD_IDENTITY_PRIVACY_NOTICE,
    items,
  };
}

/**
 * Locates official government health portals, authorized facility tiers,
 * and state/local contact routes for record correction and missed-dose advice.
 */
export function locateAuthorizedFacilities(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const rawState =
    typeof safeOptions.stateCode === 'string' && safeOptions.stateCode.trim()
      ? safeOptions.stateCode.trim().toUpperCase()
      : 'NATIONAL';

  const hasExactState = Object.prototype.hasOwnProperty.call(STATE_FACILITY_CONTACTS, rawState);
  const stateContacts = hasExactState
    ? STATE_FACILITY_CONTACTS[rawState]
    : STATE_FACILITY_CONTACTS.NATIONAL;

  const facilityTierFilter =
    typeof safeOptions.facilityTier === 'string' && safeOptions.facilityTier.trim()
      ? safeOptions.facilityTier.trim().toLowerCase()
      : null;

  const matchedTiers = facilityTierFilter
    ? AUTHORIZED_FACILITY_TIERS.filter((tier) => tier.tier === facilityTierFilter)
    : AUTHORIZED_FACILITY_TIERS;

  const classification = classifyImmunizationNeed(safeOptions);

  return {
    issueNumber: 3284,
    requestedStateCode: rawState,
    resolvedStateCode: stateContacts.stateCode,
    usedNationalFallback: !hasExactState,
    stateContacts,
    authorizedFacilityTiers: matchedTiers,
    officialPortals: OFFICIAL_IMMUNIZATION_PORTALS,
    classification,
    generatesCatchUpSchedule: false,
    directedToQualifiedHealthWorker: true,
    clinicalBoundaryNotice: CLINICAL_TIMING_BOUNDARY_NOTICE,
    privacyNotice: CHILD_IDENTITY_PRIVACY_NOTICE,
  };
}

/**
 * Builds a complete, privacy-safe family navigation packet combining separated
 * record-correction guidance, local facility referral contacts, and checklist.
 */
export function buildImmunizationNavigationPacket(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const classification = classifyImmunizationNeed(safeOptions);
  const checklist = buildPrivacySafeRecordChecklist(safeOptions);
  const facilityReferral = locateAuthorizedFacilities(safeOptions);

  return {
    issueNumber: 3284,
    localOnly: true,
    tracksSeparated: true,
    collectsChildFullIdentity: false,
    generatesCatchUpSchedule: false,
    makesVaccineTimingDecisions: false,
    classification,
    checklist,
    facilityReferral,
    workflowSeparationGuides: WORKFLOW_SEPARATION_GUIDES,
    clinicalBoundaryNotice: CLINICAL_TIMING_BOUNDARY_NOTICE,
    privacyNotice: CHILD_IDENTITY_PRIVACY_NOTICE,
  };
}

/**
 * Returns the full overview of the Immunization Record Correction and
 * Missed-Dose Referral Navigator with source freshness evaluation.
 */
export function getImmunizationNavigatorOverview(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const referenceDate = safeOptions.referenceDate || new Date();

  const officialPortals = OFFICIAL_IMMUNIZATION_PORTALS.map((portal) => ({
    ...portal,
    freshness: evaluateSourceFreshness(portal.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3284_METADATA,
    clinicalBoundaryNotice: CLINICAL_TIMING_BOUNDARY_NOTICE,
    privacyNotice: CHILD_IDENTITY_PRIVACY_NOTICE,
    officialPortals,
    workflowSeparationGuides: WORKFLOW_SEPARATION_GUIDES,
    clericalCorrectionGuides: CLERICAL_CORRECTION_GUIDES,
    authorizedFacilityTiers: AUTHORIZED_FACILITY_TIERS,
    supportedStates: Object.keys(STATE_FACILITY_CONTACTS),
    defaultChecklist: buildPrivacySafeRecordChecklist().items,
  };
}

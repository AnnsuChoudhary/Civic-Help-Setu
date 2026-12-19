/**
 * issue3335DeAddictionCentreVerificationService.js
 *
 * Issue #3335: De-Addiction Centre Registration and Patient-Protection
 * Verification Navigator.
 *
 * Helps families identify authorized treatment facilities, verify registration
 * claims against official health and social-justice authority frameworks,
 * understand statutory patient-protection safeguards (consent, dignity,
 * confidentiality, and emergency care), and navigate official complaint routes
 * — WITHOUT recommending treatment, ranking facilities, or collecting
 * sensitive patient histories.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Link to official health/social-justice authority directories and
 *    registration records where available (strictly verified HTTPS
 *    `.gov.in` / `.nic.in` portals; unmapped states/facilities explicitly
 *    return `no_official_record` rather than guessing).
 * 2. Explain consent, dignity, confidentiality, and emergency-care safeguards
 *    from authoritative sources (Mental Healthcare Act, 2017; Clinical
 *    Establishments Act, 2010; MoSJE NAPDDR/IRCA norms; NHRC Patients'
 *    Rights Charter).
 * 3. Distinguish medical facilities from unverified rehabilitation claims.
 * 4. Avoid ranking/scoring facilities, recommending treatment, or collecting
 *    sensitive patient histories or PII; keep complaint preparation strictly
 *    local-only with `[FILL OFFLINE]` placeholders.
 */

import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const ISSUE_3335_METADATA = Object.freeze({
  issueNumber: 3335,
  title: 'De-Addiction Centre Registration and Patient-Protection Verification Navigator',
  domain: 'public-health-deaddiction-patient-protection',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  recommendsTreatment: false,
  recommendsSpecificFacility: false,
  ranksOrScoresFacilities: false,
  collectsSensitivePatientHistory: false,
  collectsSensitivePII: false,
  collectsClinicalRecords: false,
  linksOfficialAuthoritiesWhereAvailable: true,
  distinguishesMedicalFromUnverifiedRehab: true,
  explainsPatientProtectionSafeguards: true,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const NO_TREATMENT_OR_RANKING_NOTICE =
  'Information & Verification Only — No Treatment Advice or Facility Ranking: This navigator helps families verify official facility registrations, understand statutory patient-protection rights, and locate official complaint channels. It NEVER recommends medical treatment, detoxification regimens, medications, or specific rehabilitation centres, and NEVER ranks, scores, or rates facilities.';

export const NO_PATIENT_HISTORY_OR_PII_NOTICE =
  'Privacy & Zero Patient-History Rule: Do NOT enter substance-use histories, medical diagnoses, psychiatric notes, withdrawal symptoms, Aadhaar, PAN, phone numbers, emails, or UHID/MRN numbers. All verification checklists and complaint notes remain strictly local in memory with [FILL OFFLINE] placeholders.';

export const OFFICIAL_RECORD_ONLY_NOTICE =
  'Official Authority Record Scope: Links to official health and social-justice directories and state registration portals are surfaced ONLY where verified HTTPS (.gov.in / .nic.in) records exist in this navigator. Where a state or facility registration record is not available here, it is marked unavailable for direct verification with the State Mental Health Authority (SMHA) or District Registering Authority.';

export const MEDICAL_VS_REHAB_DISTINCTION_NOTICE =
  'Medical Treatment Facility vs. Unverified Rehabilitation Claim: Under Section 65 of the Mental Healthcare Act, 2017, any facility providing care or residential rehabilitation for alcohol or drug dependence is a Mental Health Establishment requiring SMHA registration (and Clinical Establishments / State Hospital registration where applicable). Unverified "rehab" claims promising guaranteed cures, refusing to display statutory registration numbers, lacking qualified medical oversight, or using coercive pick-up squads are high-risk warning signs.';

export const FACILITY_CATEGORIES = Object.freeze({
  GOVERNMENT_MEDICAL_DEADDICTION: 'government_medical_deaddiction',
  REGISTERED_MHE_CLINICAL: 'registered_mhe_clinical',
  MOSJE_SUPPORTED_IRCA: 'mosje_supported_irca',
  UNVERIFIED_REHAB_CLAIM: 'unverified_rehab_claim',
});

export const SAFEGUARD_CATEGORIES = Object.freeze({
  CONSENT: 'consent',
  DIGNITY: 'dignity',
  CONFIDENTIALITY: 'confidentiality',
  EMERGENCY_CARE: 'emergency_care',
});

export const COMPLAINT_CATEGORIES = Object.freeze({
  UNREGISTERED_OPERATION: 'unregistered_operation',
  COERCIVE_ADMISSION_OR_DETENTION: 'coercive_admission_or_detention',
  PHYSICAL_ABUSE_OR_CHAINING: 'physical_abuse_or_chaining',
  CONFIDENTIALITY_OR_RECORD_DENIAL: 'confidentiality_or_record_denial',
  EMERGENCY_OR_MEDICAL_NEGLECT: 'emergency_or_medical_neglect',
});

export const OFFICIAL_AUTHORITY_DIRECTORIES = Object.freeze([
  Object.freeze({
    id: 'mosje-nmba-portal',
    title: 'Ministry of Social Justice & Empowerment (MoSJE) — Nasha Mukt Bharat Abhiyaan (NMBA)',
    authority: 'Department of Social Justice & Empowerment, Govt. of India',
    officialPortalUrl: 'https://nmba.dosje.gov.in',
    alternateOfficialUrl: 'https://dosje.gov.in',
    helpline: '14446 (National Toll-Free De-addiction Helpline)',
    category: 'social_justice_directory',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'National drug-demand reduction portal under MoSJE, linking NAPDDR initiatives, awareness resources, and the 24x7 National Toll-Free Helpline (14446) for families seeking authorized support information.',
  }),
  Object.freeze({
    id: 'mosje-irca-grants-directory',
    title: 'MoSJE e-Anudaan / NGO Grants Portal — Integrated Rehabilitation Centres for Addicts (IRCAs)',
    authority: 'Ministry of Social Justice & Empowerment, Govt. of India',
    officialPortalUrl: 'https://grants-msje.gov.in',
    alternateOfficialUrl: 'https://dosje.gov.in',
    helpline: '14446',
    category: 'social_justice_registration_directory',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'Official MoSJE grant-in-aid directory listing recognized NGO-operated Integrated Rehabilitation Centres for Addicts (IRCAs), ODICs, and CPLIs supported under NAPDDR.',
  }),
  Object.freeze({
    id: 'mohfw-clinical-establishments',
    title: 'MoHFW — Clinical Establishments (Registration & Regulation) Act Portal',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    officialPortalUrl: 'https://www.clinicalestablishments.gov.in',
    alternateOfficialUrl: 'https://mohfw.gov.in',
    helpline: '104 / 1075',
    category: 'health_registration_directory',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'National registry and minimum-standard framework for medical clinics, hospitals, and psychiatric/de-addiction medical establishments in states/UTs where the Clinical Establishments Act applies.',
  }),
  Object.freeze({
    id: 'mohfw-tele-manas',
    title: 'MoHFW — Tele-MANAS (National Tele Mental Health Programme)',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    officialPortalUrl: 'https://telemanas.mohfw.gov.in',
    helpline: '14416 / 1800-89-14416 (24x7 Toll-Free)',
    category: 'health_authority_helpline',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      '24x7 government tele-mental-health network connecting callers to state Tele-MANAS cells and verified public mental health / Addiction Treatment Facilities (ATFs) in emergencies or distress.',
  }),
  Object.freeze({
    id: 'mohfw-ddap-atf',
    title: 'MoHFW — Drug De-Addiction Programme (DDAP) & Addiction Treatment Facilities (ATFs)',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    officialPortalUrl: 'https://mohfw.gov.in',
    helpline: '104 / 14416 / 14446',
    category: 'health_authority_directory',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'Government hospital-based Drug De-Addiction Centres and Addiction Treatment Facilities (ATFs) in District Hospitals and Medical Colleges, technically coordinated with NDDTC AIIMS.',
  }),
  Object.freeze({
    id: 'naco-ost-centres',
    title: 'National AIDS Control Organisation (NACO) — Opioid Substitution Therapy (OST) Centres',
    authority: 'NACO, Ministry of Health & Family Welfare, Govt. of India',
    officialPortalUrl: 'https://naco.gov.in',
    helpline: '1097',
    category: 'health_authority_directory',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'Official directory and clinical governance of public-hospital and NGO-linked OST clinics providing evidence-based medical care under NACP.',
  }),
  Object.freeze({
    id: 'indiacode-mhca-2017',
    title: 'India Code — The Mental Healthcare Act, 2017 (Statutory Text & Rules)',
    authority: 'Legislative Department, Ministry of Law & Justice, Govt. of India',
    officialPortalUrl: 'https://www.indiacode.nic.in',
    helpline: null,
    category: 'statutory_authority',
    publicationDate: '2017-04-07',
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'Primary statute governing mandatory Mental Health Establishment registration (Sec. 65), patient rights (Sec. 18–28), emergency treatment limits (Sec. 94), prohibited practices (Sec. 95), and Mental Health Review Boards.',
  }),
  Object.freeze({
    id: 'nhrc-grievance-portal',
    title: 'National Human Rights Commission (NHRC) — HRCNet Complaint Portal & Patients’ Rights Charter',
    authority: 'National Human Rights Commission, Govt. of India',
    officialPortalUrl: 'https://nhrc.nic.in',
    helpline: '14433 / 011-24651330',
    category: 'rights_and_complaint_authority',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'National human-rights redressal authority for unlawful detention, chaining, physical abuse, inhuman conditions, or denial of medical care inside de-addiction or rehabilitation centres.',
  }),
  Object.freeze({
    id: 'cpgrams-escalation',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Govt. of India',
    officialPortalUrl: 'https://pgportal.gov.in',
    helpline: null,
    category: 'rights_and_complaint_authority',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
    scope:
      'Official online grievance escalation portal for complaints against government hospitals, MoSJE-funded IRCAs, or inaction by State Mental Health / District Registering Authorities.',
  }),
]);

/**
 * Verified State / UT health & social-justice authority records.
 * Strictly limited to verified HTTPS `.gov.in` / `.nic.in` official portals.
 */
export const OFFICIAL_STATE_AUTHORITY_RECORDS = Object.freeze({
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    healthAuthorityName: 'Department of Health & Family Welfare / Delhi State Mental Health Authority (SMHA)',
    socialJusticeAuthorityName: 'Department of Social Welfare, Govt. of NCT of Delhi',
    officialHealthPortalUrl: 'https://health.delhi.gov.in',
    officialSocialJusticeUrl: 'https://socialwelfare.delhi.gov.in',
    grievancePortalUrl: 'https://pgms.delhi.gov.in',
    helpline: '104 / 14416 / 14446',
    registrationNote:
      'Verify Delhi SMHA registration under Mental Healthcare Act, 2017 Sec. 65 and Delhi Nursing Homes / Clinical Establishment registration.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    healthAuthorityName: 'Department of Health & Family Welfare / Karnataka State Mental Health Authority',
    socialJusticeAuthorityName: 'Department of Social Welfare, Govt. of Karnataka',
    officialHealthPortalUrl: 'https://karunadu.karnataka.gov.in',
    officialSocialJusticeUrl: 'https://sw.kar.nic.in',
    grievancePortalUrl: 'https://ipgrs.karnataka.gov.in',
    helpline: '104 / 14416 / 14446',
    registrationNote:
      'Verify registration under KPME Act (Karnataka Private Medical Establishments) AND Karnataka SMHA under MHCA 2017 Sec. 65.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    healthAuthorityName: 'Directorate of Health Services / Kerala State Mental Health Authority (KSMHA)',
    socialJusticeAuthorityName: 'Social Justice Department & Vimukthi Mission, Govt. of Kerala',
    officialHealthPortalUrl: 'https://dhs.kerala.gov.in',
    officialSocialJusticeUrl: 'https://sjd.kerala.gov.in',
    grievancePortalUrl: 'https://cmo.kerala.gov.in',
    helpline: '1056 (DISHA) / 14416 / 14446',
    registrationNote:
      'Verify Kerala SMHA registration (MHCA 2017 Sec. 65) and Kerala Clinical Establishments registration.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    healthAuthorityName: 'Public Health Department / Maharashtra State Mental Health Authority',
    socialJusticeAuthorityName: 'Social Justice & Special Assistance Department, Govt. of Maharashtra',
    officialHealthPortalUrl: 'https://arogya.maharashtra.gov.in',
    officialSocialJusticeUrl: 'https://sjsa.maharashtra.gov.in',
    grievancePortalUrl: 'https://grievances.maharashtra.gov.in',
    helpline: '104 / 14416 / 14446',
    registrationNote:
      'Verify Maharashtra SMHA registration (MHCA 2017 Sec. 65) and Bombay Nursing Homes Registration Act / local municipal registration.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  PB: Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    healthAuthorityName: 'Department of Health & Family Welfare / Punjab State Mental Health Authority (OOAT Centres)',
    socialJusticeAuthorityName: 'Department of Social Security and Women & Child Development, Punjab',
    officialHealthPortalUrl: 'https://health.punjab.gov.in',
    officialSocialJusticeUrl: 'https://sswcd.punjab.gov.in',
    grievancePortalUrl: 'https://connect.punjab.gov.in',
    helpline: '104 / 14416 / 14446',
    registrationNote:
      'Punjab regulates drug de-addiction and OOAT centres under State Substance Use Disorder Treatment & Counselling Centre Rules alongside MHCA 2017 Sec. 65.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    healthAuthorityName: 'Medical, Health & Family Welfare Department / Rajasthan SMHA',
    socialJusticeAuthorityName: 'Social Justice & Empowerment Department, Govt. of Rajasthan',
    officialHealthPortalUrl: 'https://rajswasthya.nic.in',
    officialSocialJusticeUrl: 'https://sje.rajasthan.gov.in',
    grievancePortalUrl: 'https://sampark.rajasthan.gov.in',
    helpline: '104 / 181 / 14416 / 14446',
    registrationNote:
      'Verify Rajasthan Clinical Establishments registration and Rajasthan SMHA registration under MHCA 2017 Sec. 65.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    healthAuthorityName: 'Health & Family Welfare Department / Tamil Nadu State Mental Health Authority (TNSMHA)',
    socialJusticeAuthorityName: 'Social Welfare & Women Empowerment Department, Govt. of Tamil Nadu',
    officialHealthPortalUrl: 'https://tnhealth.tn.gov.in',
    officialSocialJusticeUrl: 'https://www.tnsocialwelfare.tn.gov.in',
    grievancePortalUrl: 'https://cmcell.tn.gov.in',
    helpline: '104 / 14416 / 14446',
    registrationNote:
      'Verify Tamil Nadu Clinical Establishments Act registration and TNSMHA registration under MHCA 2017 Sec. 65.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    healthAuthorityName: 'Medical Health & Family Welfare / UP State Mental Health Authority (UPSMHA)',
    socialJusticeAuthorityName: 'Social Welfare Department, Govt. of Uttar Pradesh',
    officialHealthPortalUrl: 'https://uphealth.up.nic.in',
    officialSocialJusticeUrl: 'https://socialwelfare.up.gov.in',
    grievancePortalUrl: 'https://jansunwai.up.nic.in',
    helpline: '104 / 1076 / 14416 / 14446',
    registrationNote:
      'Verify UP Clinical Establishments / CMO registration and UPSMHA registration under MHCA 2017 Sec. 65.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
});

/**
 * Intentionally empty unless validated official `.gov.in` / `.nic.in` facility
 * registration records are provided at runtime, preventing fabricated listings.
 */
export const OFFICIAL_FACILITY_RECORDS = Object.freeze([]);

export const FACILITY_DISTINCTION_PROFILES = Object.freeze({
  [FACILITY_CATEGORIES.GOVERNMENT_MEDICAL_DEADDICTION]: Object.freeze({
    category: FACILITY_CATEGORIES.GOVERNMENT_MEDICAL_DEADDICTION,
    label: 'Government Medical Hospital De-Addiction Unit / ATF / Psychiatry Dept',
    isMedicalFacility: true,
    statutoryBasis:
      'Operated within public District Hospitals, Government Medical Colleges, or Apex Institutes under MoHFW DDAP / MoSJE-NDDTC ATF scheme and MHCA 2017.',
    verificationExpectations: Object.freeze([
      'Attached to a notified public hospital / Medical College / District Hospital listed by State Health Dept or MoHFW.',
      'Qualified Medical Officers, psychiatrists, and emergency stabilization infrastructure on-site or integrated in hospital casualty.',
      'Transparent OPD/IPD hospital registration slip and zero-coercion admission protocol under MHCA 2017.',
    ]),
    distinctionFromUnverifiedRehab:
      'Provides regulated clinical medical care within a public hospital; does not engage private pick-up squads or make guaranteed-cure commercial claims.',
  }),
  [FACILITY_CATEGORIES.REGISTERED_MHE_CLINICAL]: Object.freeze({
    category: FACILITY_CATEGORIES.REGISTERED_MHE_CLINICAL,
    label: 'SMHA-Registered Private / Charitable Medical De-Addiction Establishment',
    isMedicalFacility: true,
    statutoryBasis:
      'Must hold active registration as a Mental Health Establishment under Section 65 of the Mental Healthcare Act, 2017 AND applicable Clinical Establishments / State Hospital registration.',
    verificationExpectations: Object.freeze([
      'Valid, unexpired SMHA Section 65 registration certificate displayed and verifiable with the State Mental Health Authority.',
      'Valid Clinical Establishments Act / State Nursing Home registration number.',
      'Named qualified psychiatrist / medical doctor overseeing clinical care and detoxification safety.',
      'Written fee schedule, informed consent / admission classification (Sec. 86 vs Sec. 89), and MHRB contact details displayed.',
    ]),
    distinctionFromUnverifiedRehab:
      'Accountable to SMHA, District Registering Authority, and Mental Health Review Board; distinguishable by verifiable registration numbers and medical staffing.',
  }),
  [FACILITY_CATEGORIES.MOSJE_SUPPORTED_IRCA]: Object.freeze({
    category: FACILITY_CATEGORIES.MOSJE_SUPPORTED_IRCA,
    label: 'MoSJE-Recognized IRCA / ODIC / CPLI (Social-Justice Rehabilitation)',
    isMedicalFacility: false,
    statutoryBasis:
      'NGO/charitable rehabilitation centres listed under MoSJE NAPDDR grant-in-aid (`grants-msje.gov.in`); residential de-addiction units must also comply with MHCA 2017 Sec. 65 SMHA registration and medical referral norms.',
    verificationExpectations: Object.freeze([
      'Verifiable listing on MoSJE NGO Grants / NAPDDR directory (`grants-msje.gov.in`) or District Social Welfare office.',
      'Active SMHA registration under MHCA 2017 Sec. 65 if providing residential care for substance dependence.',
      'Documented tie-up with a licensed hospital / qualified Medical Officer for medical detoxification or acute withdrawal emergencies.',
    ]),
    distinctionFromUnverifiedRehab:
      'Focuses on structured psychosocial rehabilitation and aftercare under MoSJE norms rather than claiming to replace acute hospital medicine; medical emergencies must go to a clinical facility.',
  }),
  [FACILITY_CATEGORIES.UNVERIFIED_REHAB_CLAIM]: Object.freeze({
    category: FACILITY_CATEGORIES.UNVERIFIED_REHAB_CLAIM,
    label: 'Unverified Rehabilitation / "Nasha Mukti Kendra" Claim',
    isMedicalFacility: false,
    statutoryBasis:
      'Operating without verifiable SMHA Sec. 65 or Clinical Establishments registration contravenes Section 65 of the Mental Healthcare Act, 2017 and applicable clinical establishment laws.',
    verificationExpectations: Object.freeze([
      'Refuses or fails to provide a verifiable SMHA registration number, issuing authority, or Clinical Establishments certificate.',
      'Advertises "100% guaranteed cure", secret/remote confinement, or "forced home pick-up / abduction teams".',
      'Lacks qualified medical supervision for alcohol/opioid/sedative withdrawal or denies family/patient communication rights.',
    ]),
    distinctionFromUnverifiedRehab:
      'Unverified commercial or informal claims are NOT authorized medical treatment facilities. Families should verify registration with SMHA / District CMO before paying fees or admitting anyone.',
  }),
});

export const PATIENT_PROTECTION_SAFEGUARDS = Object.freeze({
  [SAFEGUARD_CATEGORIES.CONSENT]: Object.freeze({
    category: SAFEGUARD_CATEGORIES.CONSENT,
    title: 'Informed Consent, Admission Rules & Nominated Representative Safeguards',
    authoritativeSources: Object.freeze([
      'Mental Healthcare Act, 2017 — Sections 5, 11, 14, 22, 86, and 89',
      'NHRC / MoHFW Charter of Patients’ Rights',
    ]),
    officialSourceUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-19',
    summary:
      'An adult with decision-making capacity can only be admitted voluntarily as an Independent Patient (Sec. 86) with their own informed consent and may leave at will. Non-consensual admission is permitted only under strict Supported Admission conditions (Sec. 89), capped initially at 30 days, backed by independent medical/mental-health assessments, Nominated Representative involvement (Sec. 14), Advance Directive respect (Sec. 5/11), and mandatory reporting to the Mental Health Review Board (MHRB).',
    keyProtections: Object.freeze([
      'Sec. 86 (Independent Admission): No treatment may be given to an independent patient without their informed consent.',
      'Sec. 89 (Supported Admission <= 30 days): Permitted only when severe impairment causes risk of self-harm, harm to others, or inability to care for self; requires formal capacity assessment and MHRB oversight.',
      'Sec. 22 (Right to Information): Patient and Nominated Representative have the right to clear information on admission type, treatment plan, alternatives, and statutory complaint rights.',
      'No Private "Pick-Up Squads": Private centres have no legal authority to forcibly abduct or transport an unwilling person from home outside statutory emergency/magistrate procedures.',
    ]),
    redFlags: Object.freeze([
      'Forcibly picking up or locking up an unwilling adult without statutory Sec. 89 / Sec. 94 / magistrate compliance.',
      'Admitting an adult solely on family payment without capacity assessment or MHRB notification.',
      'Refusing to let a voluntary (Sec. 86) patient leave or refusing to disclose legal admission category.',
    ]),
  }),
  [SAFEGUARD_CATEGORIES.DIGNITY]: Object.freeze({
    category: SAFEGUARD_CATEGORIES.DIGNITY,
    title: 'Human Dignity & Absolute Ban on Chaining, Abuse & Degrading Practices',
    authoritativeSources: Object.freeze([
      'Mental Healthcare Act, 2017 — Sections 20, 21, and 95',
      'MoSJE Minimum Standards for IRCAs / NAPDDR',
      'NHRC Guidelines on Mental Health & Rehabilitation Institutions',
    ]),
    officialSourceUrl: 'https://nhrc.nic.in',
    lastVerified: '2026-12-19',
    summary:
      'Every resident has an enforceable statutory right to live with dignity in a safe, clean, hygienic environment with wholesome food, personal clothing, and personal/menstrual hygiene supplies (Sec. 20). Physical abuse, chaining, forced head-shaving, and forced unpaid labour are illegal.',
    keyProtections: Object.freeze([
      'Sec. 95(1)(a) (Absolute Ban on Chaining): Patients CANNOT be chained or tethered in any manner or form whatsoever.',
      'Sec. 20(2) (Protection from Degrading Treatment): Bans physical/verbal/sexual abuse, forced tonsuring (head-shaving), denial of own clothing or sanitary/menstrual items, and forced unremunerated work.',
      'Sec. 95(1)(b)–(d) (Prohibited Procedures): Bans electro-convulsive therapy (ECT) without muscle relaxants and anaesthesia, bans ECT for minors without prior MHRB permission, and bans sterilization as treatment.',
      'Sec. 21 (Non-Discrimination & Mother-Child Protection): Equal standard of care as physical illness; children under 3 years accompanying a woman cannot ordinarily be separated without psychiatrist certification of risk.',
    ]),
    redFlags: Object.freeze([
      'Use of chains, handcuffs, ropes, dark/isolation rooms, beatings, or starvation as "discipline".',
      'Forced head-shaving, confiscation of basic clothing/hygiene items, or unpaid forced labour.',
      'Prohibiting family visits/calls to hide living conditions or injuries.',
    ]),
  }),
  [SAFEGUARD_CATEGORIES.CONFIDENTIALITY]: Object.freeze({
    category: SAFEGUARD_CATEGORIES.CONFIDENTIALITY,
    title: 'Confidentiality, Privacy & Access to Basic Medical Records',
    authoritativeSources: Object.freeze([
      'Mental Healthcare Act, 2017 — Sections 23 and 25',
      'Digital Personal Data Protection (DPDP) Act, 2023',
      'NHRC / MoHFW Charter of Patients’ Rights',
    ]),
    officialSourceUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-19',
    summary:
      'All clinical records, substance-use treatment details, and resident identity information must be kept strictly confidential (Sec. 23). Photos, videos, or recovery stories cannot be posted publicly or shared with employers/neighbours without lawful consent or statutory exception, and patients/nominated representatives have the right to access basic medical records (Sec. 25).',
    keyProtections: Object.freeze([
      'Sec. 23 (Duty of Confidentiality): Covers paper charts, digital files, and audio-visual/social-media depictions; disclosure is barred except for narrow legal exceptions (preventing imminent serious harm, treating team coordination, or court/MHRB orders).',
      'Sec. 25 (Right to Access Medical Records): Patient or Nominated Representative can apply for basic medical records in the prescribed format.',
      'Zero Public Shaming: Centres must never film residents for promotional reels or threaten disclosure to employers/police as leverage.',
    ]),
    redFlags: Object.freeze([
      'Posting identifiable photos/videos of residents on social media or websites without free, informed written consent.',
      'Threatening to disclose treatment history to employers, landlords, or acquaintances.',
      'Refusing to provide written admission receipts, itemized bills, or medical records upon lawful request.',
    ]),
  }),
  [SAFEGUARD_CATEGORIES.EMERGENCY_CARE]: Object.freeze({
    category: SAFEGUARD_CATEGORIES.EMERGENCY_CARE,
    title: 'Emergency-Care Safeguards & Acute Withdrawal / Overdose Routing',
    authoritativeSources: Object.freeze([
      'Mental Healthcare Act, 2017 — Section 94',
      'Clinical Establishments Act / MoHFW Emergency Medical Care Mandate',
      'MoHFW Tele-MANAS (14416) & MoSJE National Helpline (14446)',
    ]),
    officialSourceUrl: 'https://telemanas.mohfw.gov.in',
    lastVerified: '2026-12-19',
    summary:
      'Under Section 94 of MHCA 2017, emergency treatment (including transport to the nearest Mental Health Establishment) is strictly limited to preventing death, irreversible harm, serious harm to self/others, or serious property damage, with informed consent of the Nominated Representative where available. It is capped at 72 hours (or until formal assessment, whichever is earlier), and ECT is strictly banned during emergency care.',
    keyProtections: Object.freeze([
      'Sec. 94(1)–(2): Emergency care must be limited strictly to immediate life/safety stabilization; unrelated interventions are prohibited.',
      'Sec. 94(3): Electro-convulsive therapy (ECT) is strictly prohibited as emergency treatment.',
      'Sec. 94(4): Emergency treatment duration cannot exceed 72 hours (or earlier formal MHE assessment; 7 days only in declared public disasters).',
      'Acute Medical Emergencies: Severe withdrawal (seizures, confusion, severe vomiting, high fever), suspected overdose, or suicidal crisis must be taken immediately to the nearest hospital Emergency / Casualty (`108` / `102` / `112`), not kept in an unequipped non-medical rehab.',
    ]),
    redFlags: Object.freeze([
      'Withholding hospital emergency transfer during seizures, delirium, breathing trouble, or overdose.',
      'Detaining a patient beyond 72 hours under "emergency" pretext without formal MHE assessment and statutory process.',
      'Administering unmonitored sedatives or ECT in an emergency without qualified medical supervision and statutory compliance.',
    ]),
  }),
});

export const FACILITY_VERIFICATION_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'verify-smha-sec65',
    step: 1,
    title: 'Verify State Mental Health Authority (SMHA) registration (MHCA Sec. 65)',
    detail:
      'Ask for the exact SMHA Mental Health Establishment registration number, issuing authority, and validity date, and verify on the official SMHA/State Health portal.',
  }),
  Object.freeze({
    id: 'verify-clinical-establishment',
    step: 2,
    title: 'Verify Clinical Establishments / State Hospital / MoSJE IRCA status',
    detail:
      'For medical detox/treatment, check Clinical Establishments Act (`clinicalestablishments.gov.in`) or State Nursing Home registration; for NGO IRCAs, check `grants-msje.gov.in`.',
  }),
  Object.freeze({
    id: 'verify-medical-staffing',
    step: 3,
    title: 'Confirm qualified Medical Officer / Psychiatrist & emergency hospital tie-up',
    detail:
      'Confirm the full name and medical council registration of the treating doctor/psychiatrist and the nearest hospital emergency transfer protocol for acute withdrawal.',
  }),
  Object.freeze({
    id: 'verify-consent-and-mhrb',
    step: 4,
    title: 'Verify admission type (Sec. 86 vs Sec. 89), written fee policy & MHRB details',
    detail:
      'Confirm whether admission is voluntary (Sec. 86) with informed consent, obtain itemized written fee terms, and note the district Mental Health Review Board contact.',
  }),
  Object.freeze({
    id: 'verify-dignity-and-communication',
    step: 5,
    title: 'Verify communication access, visiting rules & zero-restraint compliance',
    detail:
      'Confirm residents have regular family contact, access to personal clothing/hygiene, zero chaining/restraint practices (Sec. 95), and confidential record handling (Sec. 23).',
  }),
]);

const SENSITIVE_PATTERNS = Object.freeze([
  { label: 'AADHAAR_NUMBER', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'PAN_NUMBER', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { label: 'INDIAN_PHONE', regex: /(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { label: 'UHID_OR_MRN', regex: /\b(?:UHID|MRN|IPD|OPD)[\s:#-]*[A-Z0-9/-]{4,}\b/gi },
  { label: 'BANK_OR_CARD', regex: /\b\d{13,19}\b/g },
]);

const PATIENT_HISTORY_PATTERNS = Object.freeze([
  {
    label: 'SUBSTANCE_USE_HISTORY',
    regex: /\b(?:uses?|using|consumed?|addicted to|history of|relapse(?:d)?|binge(?:d)?|injecting|smokes?|drinking)\s+(?:alcohol|heroin|smack|brown sugar|opium|opioid|ganja|cannabis|charas|cocaine|meth|amphetamine|benzodiazepine|sedatives?|inhalants?|cough syrup)\b/gi,
  },
  {
    label: 'WITHDRAWAL_OR_CLINICAL_HISTORY',
    regex: /\b(?:withdrawal\s+(?:symptoms?|seizures?|tremors?)|delirium\s+tremens|hallucinations?|suicidal\s+(?:attempt|ideation|thoughts?)|psychiatric\s+diagnosis|bipolar|schizophrenia|overdose\s+history|liver\s+cirrhosis)\b/gi,
  },
]);

const TREATMENT_OR_RANKING_REFUSAL_PATTERNS = Object.freeze([
  {
    code: 'facility_ranking_or_recommendation',
    regex: /\b(?:rank|rating|rate|score|top\s+\d+|best|better|worst|recommend\s+(?:a|any|the)?\s*(?:centre|center|rehab|facility|clinic|hospital)|which\s+(?:centre|center|rehab|facility)\s+(?:is\s+best|should\s+i\s+choose))\b/i,
    reason:
      'Requests to rank, score, rate, or recommend specific de-addiction centres or rehabilitation facilities are outside scope and blocked.',
  },
  {
    code: 'treatment_or_clinical_advice',
    regex: /\b(?:recommend\s+(?:a\s+)?treatment|what\s+(?:treatment|medicine|drug|detox|therapy|dosage)|prescribe|prescrib(?:e|ing)|taper|detox\s+at\s+home|medication\s+plan|should\s+(?:we|they|he|she)\s+take)\b/i,
    reason:
      'Requests asking for treatment recommendations, detoxification protocols, or medication/dosage advice are blocked; consult a qualified Medical Officer or psychiatrist.',
  },
]);

/**
 * Validates that a URL is HTTPS and belongs strictly to an official Indian
 * government domain (`.gov.in` or `.nic.in`), rejecting HTTP, spoofs, or non-gov domains.
 */
export function isOfficialGovUrl(value) {
  const safe = safeHttpUrl(value);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return /(?:^|\.)(?:gov|nic)\.in$/.test(host);
  } catch {
    return false;
  }
}

/**
 * Validates an ISO-8601 calendar date string (`YYYY-MM-DD`).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Evaluates source freshness relative to `referenceDate` (`fresh` <= 90 days,
 * `aging` 91–180 days, `stale` > 180 days or invalid, `future_dated` if > reference).
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, isFresh: false, needsReverification: true };
  }
  const refDate =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate.trim()}T00:00:00Z`)
        : new Date();
  if (Number.isNaN(refDate.getTime())) {
    return { status: 'stale', ageDays: null, isFresh: false, needsReverification: true };
  }
  const refUtc = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  const verUtc = Date.parse(`${lastVerified.trim()}T00:00:00Z`);
  const ageDays = Math.floor((refUtc - verUtc) / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, isFresh: false, needsReverification: true };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, isFresh: true, needsReverification: false };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, isFresh: false, needsReverification: true };
  }
  return { status: 'stale', ageDays, isFresh: false, needsReverification: true };
}

function normalizeStateCode(code) {
  if (typeof code !== 'string') return '';
  return code.trim().toUpperCase();
}

/**
 * Validates a state-level official authority record before surfacing it.
 */
export function validateOfficialStateRecord(record) {
  if (!record || typeof record !== 'object') {
    return { valid: false, reason: 'missing_record' };
  }
  const hasUrls =
    isOfficialGovUrl(record.officialHealthPortalUrl) &&
    isOfficialGovUrl(record.officialSocialJusticeUrl) &&
    isOfficialGovUrl(record.grievancePortalUrl);
  if (!hasUrls) {
    return { valid: false, reason: 'non_official_or_insecure_url' };
  }
  if (!isValidIsoDate(record.lastVerified)) {
    return { valid: false, reason: 'invalid_verification_date' };
  }
  if (record.isOfficial !== true || !record.stateCode || !record.stateName) {
    return { valid: false, reason: 'incomplete_authority_metadata' };
  }
  return { valid: true, reason: null };
}

/**
 * Validates an official facility registration record (e.g. from SMHA or MoSJE registry).
 * Rejects unverified claims, missing registration numbers, or non-`.gov.in`/`.nic.in` links.
 */
export function validateOfficialFacilityRecord(record) {
  if (!record || typeof record !== 'object') {
    return { valid: false, reason: 'missing_record' };
  }
  if (record.isOfficial !== true) {
    return { valid: false, reason: 'not_official_record' };
  }
  if (!isOfficialGovUrl(record.officialRecordUrl)) {
    return { valid: false, reason: 'non_official_record_url' };
  }
  if (!isValidIsoDate(record.lastVerified)) {
    return { valid: false, reason: 'invalid_verification_date' };
  }
  if (
    typeof record.registrationNumber !== 'string' ||
    !record.registrationNumber.trim() ||
    typeof record.issuingAuthority !== 'string' ||
    !record.issuingAuthority.trim() ||
    typeof record.facilityName !== 'string' ||
    !record.facilityName.trim()
  ) {
    return { valid: false, reason: 'missing_registration_fields' };
  }
  return { valid: true, reason: null };
}

/**
 * Detects whether text contains sensitive PII or sensitive patient clinical/substance history.
 */
export function containsSensitivePIIOrHistory(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return { hasSensitiveData: false, piiMatches: [], historyMatches: [] };
  }
  const piiMatches = [];
  for (const { label, regex } of SENSITIVE_PATTERNS) {
    const fresh = new RegExp(regex.source, regex.flags);
    if (fresh.test(value)) piiMatches.push(label);
  }
  const historyMatches = [];
  for (const { label, regex } of PATIENT_HISTORY_PATTERNS) {
    const fresh = new RegExp(regex.source, regex.flags);
    if (fresh.test(value)) historyMatches.push(label);
  }
  return {
    hasSensitiveData: piiMatches.length > 0 || historyMatches.length > 0,
    piiMatches,
    historyMatches,
  };
}

/**
 * Sanitizes and redacts PII and sensitive patient clinical/substance history from notes.
 */
export function redactSensitiveIdentifiersAndHistory(value, maxLength = MAX_NOTE_LENGTH) {
  const cleaned = sanitizePlainText(value, { max: maxLength * 2, multiline: true });
  if (!cleaned) return '';
  let redacted = cleaned;
  for (const { regex } of SENSITIVE_PATTERNS) {
    redacted = redacted.replace(new RegExp(regex.source, regex.flags), '[REDACTED_PII]');
  }
  for (const { regex } of PATIENT_HISTORY_PATTERNS) {
    redacted = redacted.replace(
      new RegExp(regex.source, regex.flags),
      '[REDACTED_PATIENT_HISTORY]'
    );
  }
  return redacted.slice(0, maxLength).trim();
}

/**
 * Enforces mandatory Issue #3335 guardrails:
 * - Never rank, score, or recommend facilities.
 * - Never recommend clinical treatment, detox protocols, or medications.
 * - Never collect sensitive patient histories or PII.
 */
export function inspectClinicalAndPrivacyBoundaries(input = {}) {
  const requestedAction = String(input.requestType || '').trim().toLowerCase();
  const queryText = String(input.queryText || '');
  const notesText = String(input.notes || '');
  const combinedQuery = `${requestedAction} ${queryText}`.trim();

  if (
    ['rank_facilities', 'recommend_facility', 'recommend_treatment', 'best_rehab'].includes(
      requestedAction
    )
  ) {
    const isTreatment = requestedAction === 'recommend_treatment';
    return {
      allowed: false,
      refusalCode: isTreatment ? 'treatment_recommendation_refused' : 'facility_ranking_refused',
      refusalReason: isTreatment
        ? 'This navigator never recommends medical treatment, detoxification regimens, or medications.'
        : 'This navigator never ranks, scores, or recommends specific de-addiction or rehabilitation facilities.',
      notice: NO_TREATMENT_OR_RANKING_NOTICE,
      safeNextStep:
        'Use official SMHA / MoSJE / MoHFW authority directories to verify registration status, or call Tele-MANAS (14416) / MoSJE Helpline (14446) / a qualified doctor for clinical guidance.',
      sensitiveDetected: containsSensitivePIIOrHistory(notesText),
    };
  }

  for (const rule of TREATMENT_OR_RANKING_REFUSAL_PATTERNS) {
    if (rule.regex.test(combinedQuery)) {
      return {
        allowed: false,
        refusalCode: rule.code,
        refusalReason: rule.reason,
        notice: NO_TREATMENT_OR_RANKING_NOTICE,
        safeNextStep:
          'Verify registration records through official `.gov.in` / `.nic.in` portals and consult a qualified Medical Officer or call 14416 / 14446 for guidance.',
        sensitiveDetected: containsSensitivePIIOrHistory(notesText),
      };
    }
  }

  const historyPayloadFields = [
    'patientHistory',
    'substanceUseHistory',
    'clinicalHistory',
    'medicalHistory',
    'diagnosis',
    'withdrawalSymptoms',
    'aadhaarNumber',
    'panNumber',
  ];
  const providedHistoryFields = historyPayloadFields.filter((key) => {
    const val = input[key];
    return typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
  });

  const sensitiveInNotes = containsSensitivePIIOrHistory(`${queryText} ${notesText}`);

  if (providedHistoryFields.length > 0) {
    return {
      allowed: false,
      refusalCode: 'sensitive_patient_history_rejected',
      refusalReason: `Sensitive patient-history or identity fields (${providedHistoryFields.join(', ')}) are not accepted or stored by this navigator.`,
      notice: NO_PATIENT_HISTORY_OR_PII_NOTICE,
      safeNextStep:
        'Remove personal identity numbers and patient medical/substance-use history. Keep only facility registration details and use [FILL OFFLINE] placeholders for private records.',
      sensitiveDetected: sensitiveInNotes,
    };
  }

  return {
    allowed: true,
    refusalCode: null,
    refusalReason: null,
    notice: NO_TREATMENT_OR_RANKING_NOTICE,
    safeNextStep: null,
    sensitiveDetected: sensitiveInNotes,
  };
}

/**
 * Looks up official national directories, state-level authority records (if verified),
 * and facility registration records (strictly only where verified official records exist).
 * Never ranks, scores, or sorts facilities by "quality" or recommendation.
 */
export function lookupOfficialDirectoriesAndRecords({
  stateCode,
  facilityId,
  customFacilityRecords = [],
  referenceDate = new Date(),
} = {}) {
  const normalizedState = normalizeStateCode(stateCode);
  const rawStateRecord = normalizedState
    ? OFFICIAL_STATE_AUTHORITY_RECORDS[normalizedState] || null
    : null;
  const stateValidation = rawStateRecord ? validateOfficialStateRecord(rawStateRecord) : null;
  const verifiedStateRecord =
    rawStateRecord && stateValidation?.valid
      ? {
          ...rawStateRecord,
          freshness: evaluateSourceFreshness(rawStateRecord.lastVerified, referenceDate),
        }
      : null;

  const candidateFacilityPool = [
    ...OFFICIAL_FACILITY_RECORDS,
    ...(Array.isArray(customFacilityRecords) ? customFacilityRecords : []),
  ];
  const validFacilityRecords = candidateFacilityPool
    .filter((rec) => validateOfficialFacilityRecord(rec).valid)
    .map((rec) => ({
      facilityId: rec.facilityId || rec.registrationNumber,
      facilityName: sanitizePlainText(rec.facilityName, { max: 160, multiline: false }),
      stateCode: normalizeStateCode(rec.stateCode),
      district: sanitizePlainText(rec.district || '', { max: 100, multiline: false }) || null,
      registrationNumber: sanitizePlainText(rec.registrationNumber, { max: 80, multiline: false }),
      issuingAuthority: sanitizePlainText(rec.issuingAuthority, { max: 160, multiline: false }),
      facilityCategory: Object.values(FACILITY_CATEGORIES).includes(rec.facilityCategory)
        ? rec.facilityCategory
        : FACILITY_CATEGORIES.REGISTERED_MHE_CLINICAL,
      officialRecordUrl: rec.officialRecordUrl,
      lastVerified: rec.lastVerified,
      freshness: evaluateSourceFreshness(rec.lastVerified, referenceDate),
    }));

  const normalizedFacilityId = typeof facilityId === 'string' ? facilityId.trim() : '';
  const matchedFacilityRecord = normalizedFacilityId
    ? validFacilityRecords.find(
        (rec) =>
          rec.facilityId === normalizedFacilityId ||
          rec.registrationNumber === normalizedFacilityId
      ) || null
    : null;

  const nationalDirectories = OFFICIAL_AUTHORITY_DIRECTORIES.map((entry) => ({
    ...entry,
    freshness: evaluateSourceFreshness(entry.lastVerified, referenceDate),
  }));

  return {
    rankingApplied: false,
    officialRecordOnlyNotice: OFFICIAL_RECORD_ONLY_NOTICE,
    nationalDirectories,
    stateScopeStatus: verifiedStateRecord ? 'official_record_available' : 'no_official_record',
    stateAuthorityRecord: verifiedStateRecord,
    stateScopeMessage: verifiedStateRecord
      ? `Verified official state authority links available for ${verifiedStateRecord.stateName} (${verifiedStateRecord.stateCode}).`
      : normalizedState
        ? `No verified state-level authority record is registered in this navigator for "${normalizedState}". Use the national MoSJE / MoHFW directories and contact your State Mental Health Authority (SMHA) or State Health Helpline (104).`
        : 'Select a State/UT code to check whether verified state authority directory links are available here.',
    facilityRecordStatus: matchedFacilityRecord ? 'official_record_available' : 'no_official_record',
    facilityRegistrationRecord: matchedFacilityRecord,
    facilityRecordMessage: matchedFacilityRecord
      ? `Verified official registration record found for ${matchedFacilityRecord.facilityName} (${matchedFacilityRecord.registrationNumber}).`
      : normalizedFacilityId
        ? `No verified official registration record matched "${normalizedFacilityId}" in this local registry. Request the centre's SMHA Sec. 65 certificate and verify directly with the State Mental Health Authority or District Registering Authority.`
        : 'No individual facility record selected. Use the verification checklist to verify any centre directly against official SMHA / Clinical Establishments / MoSJE records.',
  };
}

/**
 * Explains statutory consent, dignity, confidentiality, and emergency-care safeguards
 * from authoritative Indian legal and policy sources.
 */
export function getPatientProtectionSafeguards({ category } = {}) {
  if (category) {
    const normalized = String(category).trim().toLowerCase();
    const safeguard = PATIENT_PROTECTION_SAFEGUARDS[normalized] || null;
    if (!safeguard) {
      return {
        found: false,
        category: normalized,
        safeguards: Object.values(PATIENT_PROTECTION_SAFEGUARDS),
      };
    }
    return {
      found: true,
      category: normalized,
      safeguard,
    };
  }

  return {
    found: true,
    category: 'all',
    safeguards: Object.values(PATIENT_PROTECTION_SAFEGUARDS),
  };
}

/**
 * Evaluates reported or observed facility practices against statutory patient-protection
 * safeguards (MHCA 2017 Sections 20, 21, 22, 23, 25, 65, 86, 89, 94, 95) without offering
 * clinical advice or ranking facilities.
 */
export function assessFacilitySafeguardCompliance({
  admissionMode = 'unknown',
  observedFlags = {},
  stateCode,
} = {}) {
  const triggeredViolations = [];

  const flagChecks = [
    {
      key: 'chainingOrPhysicalRestraint',
      category: SAFEGUARD_CATEGORIES.DIGNITY,
      severity: 'critical',
      statute: 'Mental Healthcare Act, 2017 — Section 95(1)(a)',
      description:
        'Chaining or tethering a patient in any manner whatsoever is strictly prohibited by law.',
      immediateAction:
        'Call Police Emergency (112), District Magistrate, or NHRC (14433) and file an urgent complaint with the Mental Health Review Board (MHRB).',
    },
    {
      key: 'physicalOrVerbalAbuse',
      category: SAFEGUARD_CATEGORIES.DIGNITY,
      severity: 'critical',
      statute: 'Mental Healthcare Act, 2017 — Section 20',
      description:
        'Physical, verbal, emotional, or sexual abuse, forced tonsuring, or denial of hygienic living conditions violates the statutory right to dignity.',
      immediateAction:
        'Seek immediate police/district intervention (112) if someone is in danger and escalate to MHRB, SMHA, and NHRC.',
    },
    {
      key: 'coercivePickupOrForcedConfinement',
      category: SAFEGUARD_CATEGORIES.CONSENT,
      severity: 'critical',
      statute: 'Mental Healthcare Act, 2017 — Sections 86 & 89',
      description:
        'Forcible home pick-up or confinement of an unwilling adult without statutory Sec. 89 supported-admission criteria, medical certification, and MHRB oversight is unlawful.',
      immediateAction:
        'Demand written statutory admission basis; contact Police (112), District Magistrate, and MHRB for immediate review/discharge.',
    },
    {
      key: 'unmodifiedEctOrProhibitedProcedure',
      category: SAFEGUARD_CATEGORIES.DIGNITY,
      severity: 'critical',
      statute: 'Mental Healthcare Act, 2017 — Sections 94(3) & 95(1)(b)-(d)',
      description:
        'ECT without muscle relaxants/anaesthesia, ECT during emergency Sec. 94 care, or ECT for minors without MHRB permission is prohibited.',
      immediateAction:
        'Report immediately to State Mental Health Authority (SMHA), MHRB, and District Chief Medical Officer.',
    },
    {
      key: 'deniedMedicalEmergencyTransfer',
      category: SAFEGUARD_CATEGORIES.EMERGENCY_CARE,
      severity: 'critical',
      statute: 'Mental Healthcare Act, 2017 — Section 94 & Clinical Establishments Norms',
      description:
        'Withholding emergency medical stabilization or hospital referral during acute withdrawal seizures, overdose, or life-threatening distress risks irreversible harm.',
      immediateAction:
        'Call Ambulance (108 / 102) or Emergency (112) immediately to reach the nearest government Casualty / Emergency department.',
    },
    {
      key: 'breachOfConfidentialityOrPublicShaming',
      category: SAFEGUARD_CATEGORIES.CONFIDENTIALITY,
      severity: 'high',
      statute: 'Mental Healthcare Act, 2017 — Section 23 & DPDP Act, 2023',
      description:
        'Sharing resident identity, clinical details, or videos/photos publicly without valid consent violates statutory confidentiality.',
      immediateAction:
        'Demand immediate takedown in writing and escalate to SMHA, MHRB, and Data Protection / Grievance Officer.',
    },
    {
      key: 'deniedRecordsOrFamilyContact',
      category: SAFEGUARD_CATEGORIES.CONFIDENTIALITY,
      severity: 'high',
      statute: 'Mental Healthcare Act, 2017 — Sections 22, 25 & 20',
      description:
        'Blocking communication with family/Nominated Representative or refusing basic medical records violates statutory patient rights.',
      immediateAction:
        'Submit written request under MHCA Sec. 25 and escalate to MHRB / District CMO if refused.',
    },
    {
      key: 'forcedUnpaidLabour',
      category: SAFEGUARD_CATEGORIES.DIGNITY,
      severity: 'high',
      statute: 'Mental Healthcare Act, 2017 — Section 20(2)',
      description:
        'Forcing residents to perform unremunerated labour or chores under coercion violates Section 20(2).',
      immediateAction:
        'Document dates/observations locally without PII and report to MHRB, SMHA, and District Labour/Social Welfare authorities.',
    },
  ];

  for (const check of flagChecks) {
    if (observedFlags && observedFlags[check.key] === true) {
      triggeredViolations.push({
        flag: check.key,
        category: check.category,
        severity: check.severity,
        statute: check.statute,
        description: check.description,
        immediateAction: check.immediateAction,
      });
    }
  }

  const normalizedAdmission = String(admissionMode || 'unknown').trim().toLowerCase();
  const admissionGuidance =
    normalizedAdmission === 'involuntary_or_supported'
      ? 'Supported admission under MHCA Sec. 89 is strictly bounded (up to 30 days initially), requires capacity assessment + Nominated Representative involvement, and must be reported to the Mental Health Review Board (MHRB).'
      : normalizedAdmission === 'voluntary_independent'
        ? 'Independent admission under MHCA Sec. 86 requires informed consent; the resident cannot be treated without consent and retains the right to request discharge.'
        : normalizedAdmission === 'emergency_sec94'
          ? 'Emergency treatment under MHCA Sec. 94 is capped at 72 hours (or until formal MHE assessment, whichever is earlier), requires Nominated Representative consent if available, and strictly prohibits ECT.'
          : 'Confirm the facility’s written statutory admission category (Sec. 86 Independent, Sec. 89 Supported, or Sec. 94 Emergency) before admission.';

  return {
    issueNumber: 3335,
    admissionMode: normalizedAdmission,
    admissionGuidance,
    violationCount: triggeredViolations.length,
    hasCriticalSafetyRisk: triggeredViolations.some((v) => v.severity === 'critical'),
    triggeredViolations,
    escalationRoutes: buildComplaintEscalationRoutes({ stateCode }),
    disclaimer: NO_TREATMENT_OR_RANKING_NOTICE,
  };
}

/**
 * Distinguishes authorized medical de-addiction facilities from MoSJE social-justice
 * rehabilitation centres and unverified rehabilitation claims.
 * Strictly avoids ranking or recommending any facility.
 */
export function distinguishMedicalFacilityVsRehabClaim(input = {}) {
  const claimedCategory = Object.values(FACILITY_CATEGORIES).includes(input.claimedCategory)
    ? input.claimedCategory
    : FACILITY_CATEGORIES.UNVERIFIED_REHAB_CLAIM;

  const hasSmhaRegistration = Boolean(input.hasSmhaRegistration);
  const hasClinicalEstablishmentRegistration = Boolean(input.hasClinicalEstablishmentRegistration);
  const hasMosjeIrcaGrantListing = Boolean(input.hasMosjeIrcaGrantListing);
  const hasQualifiedMedicalOfficer = Boolean(input.hasQualifiedMedicalOfficer);
  const disclosesRegistrationNumber = Boolean(input.disclosesRegistrationNumber);
  const makesGuaranteedCureClaim = Boolean(input.makesGuaranteedCureClaim);
  const usesCoercivePickupOrRestraint = Boolean(input.usesCoercivePickupOrRestraint);

  const warningSignals = [];
  if (!disclosesRegistrationNumber || !hasSmhaRegistration) {
    warningSignals.push(
      'Missing or undisclosed SMHA Section 65 Mental Health Establishment registration (mandatory under MHCA 2017 for residential/substance-use facilities).'
    );
  }
  if (makesGuaranteedCureClaim) {
    warningSignals.push(
      'Advertises "100% cure" or guaranteed permanent recovery — an unverified commercial claim not consistent with evidence-based medical standards.'
    );
  }
  if (usesCoercivePickupOrRestraint) {
    warningSignals.push(
      'Uses coercive home pick-up squads, secret detention, or physical restraints — high risk of unlawful confinement and MHCA Sec. 20/95 violations.'
    );
  }
  if (!hasQualifiedMedicalOfficer) {
    warningSignals.push(
      'No verified on-site qualified Medical Officer / psychiatrist — acute withdrawal and medical detox should never be managed without clinical medical supervision.'
    );
  }

  let classification;
  let classificationLabel;
  let isAuthorizedMedicalFacility;

  if (makesGuaranteedCureClaim || usesCoercivePickupOrRestraint || !disclosesRegistrationNumber) {
    classification = 'unverified_or_high_risk_rehab_claim';
    classificationLabel = 'High-Risk / Unverified Rehabilitation Claim';
    isAuthorizedMedicalFacility = false;
  } else if (
    (claimedCategory === FACILITY_CATEGORIES.GOVERNMENT_MEDICAL_DEADDICTION ||
      claimedCategory === FACILITY_CATEGORIES.REGISTERED_MHE_CLINICAL) &&
    hasSmhaRegistration &&
    hasClinicalEstablishmentRegistration &&
    hasQualifiedMedicalOfficer
  ) {
    classification = 'verified_medical_treatment_facility';
    classificationLabel = 'Authorized Medical De-Addiction Facility (Registration Criteria Met)';
    isAuthorizedMedicalFacility = true;
  } else if (
    claimedCategory === FACILITY_CATEGORIES.MOSJE_SUPPORTED_IRCA &&
    hasMosjeIrcaGrantListing &&
    hasSmhaRegistration
  ) {
    classification = 'mosje_listed_rehab_verify_medical_linkage';
    classificationLabel =
      'MoSJE-Listed Psychosocial Rehabilitation Centre (Verify Hospital Tie-Up for Acute Medical Care)';
    isAuthorizedMedicalFacility = hasQualifiedMedicalOfficer && hasClinicalEstablishmentRegistration;
  } else {
    classification = 'incomplete_verification_requires_authority_check';
    classificationLabel = 'Incomplete Registration Details — Verify Directly With SMHA / CMO';
    isAuthorizedMedicalFacility = false;
  }

  return {
    classification,
    classificationLabel,
    isAuthorizedMedicalFacility,
    rankingOrRecommendationProvided: false,
    profile: FACILITY_DISTINCTION_PROFILES[claimedCategory],
    warningSignals,
    verificationChecklist: FACILITY_VERIFICATION_CHECKLIST,
    distinctionNotice: MEDICAL_VS_REHAB_DISTINCTION_NOTICE,
    noRankingNotice: NO_TREATMENT_OR_RANKING_NOTICE,
  };
}

/**
 * Builds tiered official complaint and escalation routes for families facing
 * unregistered centres, rights violations, coercive detention, or medical neglect.
 */
export function buildComplaintEscalationRoutes({ stateCode, complaintCategory } = {}) {
  const normalizedState = normalizeStateCode(stateCode);
  const rawStateRecord = normalizedState
    ? OFFICIAL_STATE_AUTHORITY_RECORDS[normalizedState] || null
    : null;
  const stateValid = rawStateRecord && validateOfficialStateRecord(rawStateRecord).valid;
  const normalizedCategory = Object.values(COMPLAINT_CATEGORIES).includes(complaintCategory)
    ? complaintCategory
    : null;

  const urgentEmergencyNote =
    normalizedCategory === COMPLAINT_CATEGORIES.PHYSICAL_ABUSE_OR_CHAINING ||
    normalizedCategory === COMPLAINT_CATEGORIES.COERCIVE_ADMISSION_OR_DETENTION ||
    normalizedCategory === COMPLAINT_CATEGORIES.EMERGENCY_OR_MEDICAL_NEGLECT
      ? 'If a person is in immediate physical danger, illegally confined, or experiencing an acute medical emergency, contact Police (112) and Ambulance (108 / 102) immediately before filing administrative portals.'
      : null;

  const routes = [
    {
      level: 1,
      authority: 'Facility Medical Superintendent / Person-in-Charge (Written Grievance & Sec. 25 Record Request)',
      scope:
        'Immediate written demand for admission category disclosure (Sec. 86 vs Sec. 89), SMHA Sec. 65 certificate copy, family contact, or discharge/record copies (for registered facilities).',
      officialPortalUrl: null,
      helpline: null,
      channelNote: 'Obtain a dated written acknowledgement; skip directly to Levels 2–3 if unsafe or coercive.',
    },
    {
      level: 2,
      authority: 'Mental Health Review Board (MHRB) & State Mental Health Authority (SMHA)',
      scope:
        'Primary statutory adjudicatory and licensing bodies under the Mental Healthcare Act, 2017 for Section 65 unregistered operation, Section 89 involuntary admission review, Section 20/23/95 violations, and record denial.',
      officialPortalUrl: stateValid ? rawStateRecord.officialHealthPortalUrl : null,
      helpline: stateValid ? rawStateRecord.helpline : '104 / 14416',
      lastVerified: stateValid ? rawStateRecord.lastVerified : '2026-12-19',
    },
    {
      level: 3,
      authority: 'District Magistrate / District Collector, Chief Medical Officer (CMO / District Registering Authority) & Police (112)',
      scope:
        'District-level inspection, sealing/closure of unregistered centres, rescue from unlawful confinement/chaining, and Clinical Establishments Act enforcement.',
      officialPortalUrl: null,
      helpline: '112 (Police Emergency) / 108 (Ambulance) / 104 (State Health Helpline)',
      channelNote:
        'Report physical restraint, abduction-style pick-up, lack of registration, or denial of emergency medical transfer.',
    },
    {
      level: 4,
      authority: 'National De-Addiction & Mental Health Authority Helplines (MoSJE & MoHFW)',
      scope:
        'Authoritative guidance on MoSJE-funded IRCAs (14446) and 24x7 Tele-MANAS public mental health escalation (14416).',
      officialPortalUrl: 'https://nmba.dosje.gov.in',
      alternateOfficialUrl: 'https://telemanas.mohfw.gov.in',
      helpline: '14446 (MoSJE) / 14416 (Tele-MANAS)',
      lastVerified: '2026-12-19',
    },
    {
      level: 5,
      authority:
        stateValid
          ? `${rawStateRecord.stateName} State Grievance Portal & National NHRC / CPGRAMS`
          : 'National Human Rights Commission (NHRC) & CPGRAMS',
      scope:
        'Formal state/national escalation for human-rights violations (chaining, abuse, unlawful detention) or unresolved regulatory inaction against government/funded centres.',
      officialPortalUrl: stateValid ? rawStateRecord.grievancePortalUrl : 'https://nhrc.nic.in',
      alternateOfficialUrl: 'https://pgportal.gov.in',
      helpline: '14433 (NHRC)',
      lastVerified: '2026-12-19',
    },
  ];

  return {
    stateCode: normalizedState || null,
    stateRecordAvailable: Boolean(stateValid),
    complaintCategory: normalizedCategory,
    urgentEmergencyNote,
    routes,
  };
}

/**
 * Prepares a strictly local-only, privacy-safe family verification & official complaint
 * preparation dossier with `[FILL OFFLINE]` placeholders for sensitive identifiers.
 * Rejects treatment/ranking requests and sensitive patient-history fields.
 */
export function prepareLocalVerificationAndComplaintDossier(input = {}) {
  const boundaryCheck = inspectClinicalAndPrivacyBoundaries(input);
  if (!boundaryCheck.allowed) {
    return {
      status: 'refused_boundary',
      allowed: false,
      refusalCode: boundaryCheck.refusalCode,
      refusalReason: boundaryCheck.refusalReason,
      notice: boundaryCheck.notice,
      safeNextStep: boundaryCheck.safeNextStep,
      dossier: null,
    };
  }

  const stateCode = normalizeStateCode(input.stateCode);
  const referenceDate = input.referenceDate || new Date();
  const directoryLookup = lookupOfficialDirectoriesAndRecords({
    stateCode,
    facilityId: input.facilityId,
    customFacilityRecords: input.customFacilityRecords,
    referenceDate,
  });

  const distinction = distinguishMedicalFacilityVsRehabClaim({
    claimedCategory: input.claimedCategory,
    hasSmhaRegistration: input.hasSmhaRegistration,
    hasClinicalEstablishmentRegistration: input.hasClinicalEstablishmentRegistration,
    hasMosjeIrcaGrantListing: input.hasMosjeIrcaGrantListing,
    hasQualifiedMedicalOfficer: input.hasQualifiedMedicalOfficer,
    disclosesRegistrationNumber: input.disclosesRegistrationNumber,
    makesGuaranteedCureClaim: input.makesGuaranteedCureClaim,
    usesCoercivePickupOrRestraint: input.usesCoercivePickupOrRestraint,
  });

  const safeguardAssessment = assessFacilitySafeguardCompliance({
    admissionMode: input.admissionMode,
    observedFlags: input.observedFlags,
    stateCode,
  });

  const escalation = buildComplaintEscalationRoutes({
    stateCode,
    complaintCategory: input.complaintCategory,
  });

  const rawNotes = String(input.notes || '');
  const notesSensitivity = containsSensitivePIIOrHistory(rawNotes);
  const sanitizedFacilityName =
    redactSensitiveIdentifiersAndHistory(input.facilityName || '', 160) ||
    '[FILL OFFLINE: Facility Name]';
  const sanitizedCityOrDistrict =
    redactSensitiveIdentifiersAndHistory(input.district || '', 100) ||
    '[FILL OFFLINE: District / City]';
  const sanitizedClaimedRegNo =
    redactSensitiveIdentifiersAndHistory(input.claimedRegistrationNumber || '', 80) ||
    '[FILL OFFLINE: Claimed SMHA / CEA Reg. No. or Not Provided]';
  const sanitizedNotes = redactSensitiveIdentifiersAndHistory(rawNotes, MAX_NOTE_LENGTH);

  const dossier = {
    dossierVersion: '1.0.0',
    issueNumber: 3335,
    localOnlyPreparation: true,
    remoteUploadEnabled: false,
    collectsSensitivePatientHistory: false,
    ranksOrRecommendsFacilities: false,
    sensitiveInputRedacted:
      boundaryCheck.sensitiveDetected.hasSensitiveData || notesSensitivity.hasSensitiveData,
    notices: {
      noTreatmentOrRanking: NO_TREATMENT_OR_RANKING_NOTICE,
      privacy: NO_PATIENT_HISTORY_OR_PII_NOTICE,
      officialRecords: OFFICIAL_RECORD_ONLY_NOTICE,
    },
    facilityVerificationTarget: {
      facilityName: sanitizedFacilityName,
      district: sanitizedCityOrDistrict,
      stateCode: stateCode || '[FILL OFFLINE: State/UT]',
      claimedRegistrationNumber: sanitizedClaimedRegNo,
      incidentOrVisitDate: isValidIsoDate(input.visitDate)
        ? input.visitDate.trim()
        : '[FILL OFFLINE: YYYY-MM-DD]',
    },
    facilityDistinction: distinction,
    officialDirectories: directoryLookup,
    safeguardAssessment,
    escalation,
    offlinePlaceholders: {
      residentName: '[FILL OFFLINE]',
      nominatedRepresentativeName: '[FILL OFFLINE]',
      familyContactNumber: '[FILL OFFLINE]',
      admissionReceiptOrBillingRef: '[FILL OFFLINE]',
    },
    notes: sanitizedNotes,
  };

  return {
    status: 'ready_for_local_review',
    allowed: true,
    refusalCode: null,
    refusalReason: null,
    notice: NO_TREATMENT_OR_RANKING_NOTICE,
    dossier,
  };
}

/**
 * Formats a local verification & official complaint preparation dossier as plain text
 * for offline printing or submission without embedding sensitive PII or patient histories.
 */
export function exportComplaintPreparationText(result = {}) {
  if (!result || result.allowed === false || !result.dossier) {
    return [
      'VERIFICATION & COMPLAINT DOSSIER NOT GENERATED',
      `Reason: ${result?.refusalReason || 'Missing dossier payload'}`,
      `Notice: ${result?.notice || NO_TREATMENT_OR_RANKING_NOTICE}`,
    ].join('\n');
  }

  const d = result.dossier;
  const lines = [
    'DE-ADDICTION CENTRE VERIFICATION & PATIENT-PROTECTION DOSSIER (LOCAL ONLY)',
    '========================================================================',
    `Boundary Notice: ${d.notices.noTreatmentOrRanking}`,
    `Privacy Notice: ${d.notices.privacy}`,
    '',
    '1. FACILITY IDENTIFICATION (NON-RANKED VERIFICATION TARGET)',
    `- Facility Name: ${d.facilityVerificationTarget.facilityName}`,
    `- District / State: ${d.facilityVerificationTarget.district} / ${d.facilityVerificationTarget.stateCode}`,
    `- Claimed SMHA / Clinical Reg. No.: ${d.facilityVerificationTarget.claimedRegistrationNumber}`,
    `- Visit / Incident Date: ${d.facilityVerificationTarget.incidentOrVisitDate}`,
    `- Resident / Nominated Representative: ${d.offlinePlaceholders.residentName} / ${d.offlinePlaceholders.nominatedRepresentativeName}`,
    `- Family Contact: ${d.offlinePlaceholders.familyContactNumber}`,
    '',
    '2. MEDICAL FACILITY VS. REHABILITATION CLAIM DISTINCTION',
    `- Classification: ${d.facilityDistinction.classificationLabel}`,
    `- Authorized Medical Facility Criteria Met: ${d.facilityDistinction.isAuthorizedMedicalFacility ? 'Yes' : 'No — Verify With SMHA / CMO'}`,
    ...d.facilityDistinction.warningSignals.map((w) => `- Warning Signal: ${w}`),
    '',
    '3. OFFICIAL AUTHORITY RECORD STATUS',
    `- State Authority Status: ${d.officialDirectories.stateScopeStatus} — ${d.officialDirectories.stateScopeMessage}`,
    `- Facility Record Status: ${d.officialDirectories.facilityRecordStatus} — ${d.officialDirectories.facilityRecordMessage}`,
    '',
    '4. STATUTORY SAFEGUARD & ADMISSION CHECK',
    `- Admission Mode Guidance: ${d.safeguardAssessment.admissionGuidance}`,
    `- Triggered Statutory Red Flags: ${d.safeguardAssessment.violationCount}`,
    ...d.safeguardAssessment.triggeredViolations.map(
      (v) => `- [${v.severity.toUpperCase()}] ${v.statute}: ${v.description}`
    ),
    '',
    '5. OFFICIAL COMPLAINT & HELPLINE ROUTES',
    ...(d.escalation.urgentEmergencyNote ? [`- URGENT: ${d.escalation.urgentEmergencyNote}`] : []),
    ...d.escalation.routes.map(
      (route) =>
        `- Level ${route.level}: ${route.authority}${route.officialPortalUrl ? ` (${route.officialPortalUrl})` : ''}${route.helpline ? ` | Helpline: ${route.helpline}` : ''}`
    ),
  ];

  if (d.notes) {
    lines.push('', `Notes (Redacted): ${d.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns an overview of Issue #3335 metadata, official directories,
 * verified state coverage, and patient-protection safeguard categories.
 */
export function getDeAddictionNavigatorOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3335_METADATA,
    notices: {
      noTreatmentOrRanking: NO_TREATMENT_OR_RANKING_NOTICE,
      noPatientHistoryOrPii: NO_PATIENT_HISTORY_OR_PII_NOTICE,
      officialRecordOnly: OFFICIAL_RECORD_ONLY_NOTICE,
      medicalVsRehabDistinction: MEDICAL_VS_REHAB_DISTINCTION_NOTICE,
    },
    nationalDirectoryCount: OFFICIAL_AUTHORITY_DIRECTORIES.length,
    verifiedStateRecordCodes: Object.keys(OFFICIAL_STATE_AUTHORITY_RECORDS),
    verifiedFacilityRecordCount: OFFICIAL_FACILITY_RECORDS.length,
    safeguardCategories: Object.keys(PATIENT_PROTECTION_SAFEGUARDS),
    verificationChecklistCount: FACILITY_VERIFICATION_CHECKLIST.length,
    directories: OFFICIAL_AUTHORITY_DIRECTORIES.map((entry) => ({
      ...entry,
      freshness: evaluateSourceFreshness(entry.lastVerified, referenceDate),
    })),
  };
}

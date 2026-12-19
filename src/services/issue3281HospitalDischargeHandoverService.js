/**
 * issue3281HospitalDischargeHandoverService.js
 *
 * Issue #3281: Hospital Discharge-Summary Delay and Document-Handover Preparation Tool.
 *
 * Helps patients and authorized attendants prepare for hospital discharge and
 * understand how to request discharge summaries, investigation reports,
 * prescriptions, and referral notes without creating clinical advice.
 *
 * Strict Boundaries:
 * 1. Never creates clinical advice, interprets lab/imaging results, recommends
 *    medications/dosages, or advises whether a patient is medically fit for
 *    discharge or LAMA (Leave Against Medical Advice).
 * 2. Clearly distinguishes clinical discharge decisions (made solely by the
 *    treating clinician) from administrative document-handover delays.
 * 3. Protects health information (PHI) and personal identifiers (PII): blocks
 *    sensitive clinical/identity fields, redacts accidental PII/PHI in optional
 *    local notes, and operates strictly locally with offline template
 *    placeholders and zero external transmission.
 * 4. Links only to verified official patient-rights and grievance portals.
 */

export const ISSUE_3281_METADATA = Object.freeze({
  issueNumber: 3281,
  title: 'Hospital Discharge-Summary Delay and Document-Handover Preparation Tool',
  domain: 'healthcare-patient-rights-discharge-handover',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  createsClinicalAdvice: false,
  interpretsLabReports: false,
  recommendsDischargeReadiness: false,
  collectsProtectedHealthInfo: false,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const CLINICAL_ADVICE_BOUNDARY_NOTICE =
  'Administrative preparation only—NOT clinical advice. This tool never evaluates whether a patient is medically ready for discharge, never recommends leaving against medical advice (LAMA), never interprets investigation reports, and never prescribes or modifies medicines. Always follow your treating doctor and care team for all clinical discharge, medication, and red-flag instructions.';

export const PHI_AND_PRIVACY_PROTECTION_NOTICE =
  'Protect your health information: Do NOT enter patient names, dates of birth, Aadhaar, ABHA ID, UHID/MRN/IP numbers, phone numbers, emails, diagnoses, lab values, medication lists, or scanned medical files here. This tool runs strictly locally in memory and provides offline placeholders ([FILL OFFLINE]) so you can write sensitive details privately on paper or in the hospital’s official form.';

export const STATUTORY_RECORD_TIMELINE_NOTICE =
  'Under the National Medical Commission (NMC) Code of Ethics Rule 1.3.2 and the NHRC/MoHFW Charter of Patients’ Rights, clinical establishments must supply complete indoor case sheets and discharge records within 72 hours of a discharge request (or 24 hours in emergencies). Hospitals cannot detain a clinically discharged patient or withhold discharge records solely over disputed billing dues.';

export const DISCHARGE_DOCUMENT_CATEGORIES = Object.freeze({
  DISCHARGE_SUMMARY: 'discharge_summary',
  INVESTIGATION_REPORTS: 'investigation_reports',
  PRESCRIPTIONS_AND_MEDICATIONS: 'prescriptions_and_medications',
  REFERRAL_AND_FOLLOW_UP: 'referral_and_follow_up',
  BILLING_AND_INSURANCE: 'billing_and_insurance',
  STATUTORY_OR_MLC_RECORDS: 'statutory_or_mlc_records',
});

export const CARE_CONTEXTS = Object.freeze({
  ALL: 'all',
  GENERAL_INPATIENT: 'general_inpatient',
  SURGICAL_OR_IMPLANT: 'surgical_or_implant',
  INSURED_OR_PMJAY: 'insured_or_pmjay',
  EMERGENCY_OR_MLC: 'emergency_or_mlc',
});

export const DELAY_SCENARIO_TYPES = Object.freeze({
  CLINICAL_DISCHARGE_DECISION: 'clinical_discharge_decision',
  ADMINISTRATIVE_DOCUMENT_DELAY: 'administrative_document_delay',
  BILLING_OR_TPA_CLEARANCE_HOLD: 'billing_or_tpa_clearance_hold',
  UNLAWFUL_DETENTION_OR_RECORD_REFUSAL: 'unlawful_detention_or_record_refusal',
  MIXED_CLINICAL_AND_ADMIN_NEEDS: 'mixed_clinical_and_admin_needs',
});

export const ESCALATION_TIERS = Object.freeze({
  WARD_AND_TREATING_UNIT: 'ward_and_treating_unit',
  DISCHARGE_DESK_AND_MRD: 'discharge_desk_and_mrd',
  MEDICAL_SUPERINTENDENT_GRO: 'medical_superintendent_gro',
  EXTERNAL_STATUTORY_AND_REGULATORY: 'external_statutory_and_regulatory',
});

export const REQUEST_TARGETS = Object.freeze({
  WARD_NURSING_AND_TREATING_UNIT: 'ward_nursing_and_treating_unit',
  DISCHARGE_DESK_AND_MRD: 'discharge_desk_and_mrd',
  MEDICAL_SUPERINTENDENT_GRO: 'medical_superintendent_gro',
});

export const VERIFIED_PATIENT_RIGHTS_SOURCES = Object.freeze([
  {
    id: 'nhrc-patient-rights-charter',
    title: 'NHRC / MoHFW Charter of Patients’ Rights',
    authority: 'National Human Rights Commission (NHRC) & MoHFW, Govt. of India',
    url: 'https://nhrc.nic.in',
    helpline: '14433 / 011-24651330',
    regulationRef: 'Charter of Patients’ Rights (Right to Records, Information, Non-Detention & Continuity of Care)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Establishes patient rights to receive copies of case papers, discharge summaries, and test reports, receive clear follow-up instructions, and not be detained over billing disputes.',
  },
  {
    id: 'mohfw-clinical-establishments-act',
    title: 'Ministry of Health & Family Welfare — Clinical Establishments Framework',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    url: 'https://mohfw.gov.in',
    alternateUrl: 'https://www.clinicalestablishments.gov.in',
    helpline: '1075 (National Health Helpline) / 104 (State Health Helpline)',
    regulationRef: 'Clinical Establishments (Registration and Regulation) Act, 2010 (CEA 2010)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Governs minimum hospital standards, transparent itemized billing, maintenance and supply of medical records, and District Registering Authority oversight.',
  },
  {
    id: 'nmc-ethics-medical-records',
    title: 'National Medical Commission (NMC) — Right to Medical Records (72h / 24h Rule)',
    authority: 'National Medical Commission, Govt. of India',
    url: 'https://www.nmc.org.in',
    helpline: 'State Medical Council Grievance Desk / 104',
    regulationRef: 'IMC (Professional Conduct, Etiquette and Ethics) Regulations, Rule 1.3.2',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Mandates that medical practitioners and hospitals provide copies of indoor case records and discharge summaries within 72 hours of request (or 24 hours in urgent cases).',
  },
  {
    id: 'abdm-health-records-consent',
    title: 'Ayushman Bharat Digital Mission (ABDM) — Consent-Based Digital Records',
    authority: 'National Health Authority (NHA), Govt. of India',
    url: 'https://abdm.gov.in',
    alternateUrl: 'https://abha.abdm.gov.in',
    helpline: '14477 / 1800-11-4477',
    regulationRef: 'ABDM Health Data Management Policy (Voluntary, Consent-First Sharing)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Explains optional digital linkage of discharge summaries and lab reports via ABHA with explicit patient consent. ABHA is voluntary and never mandatory for receiving physical discharge papers.',
  },
  {
    id: 'nha-pmjay-discharge-rights',
    title: 'Ayushman Bharat PM-JAY — Cashless Discharge & Beneficiary Grievance Desk',
    authority: 'National Health Authority (NHA), Govt. of India',
    url: 'https://pmjay.gov.in',
    helpline: '14555 (24x7 PM-JAY Helpline)',
    regulationRef: 'AB-PMJAY Cashless Hospitalization & Discharge Handover Guidelines',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Supports PM-JAY beneficiaries facing discharge delays, post-discharge medicine denial, or improper cash demands at empanelled hospitals.',
  },
  {
    id: 'irdai-bima-bharosa',
    title: 'IRDAI Bima Bharosa — Health Insurance / TPA Cashless Discharge Escalation',
    authority: 'Insurance Regulatory and Development Authority of India (IRDAI)',
    url: 'https://bimabharosa.irdai.gov.in',
    helpline: '155255 / 1800-4254-732',
    regulationRef: 'IRDAI Master Circular on Health Insurance Claims & Discharge Turnaround',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Official regulator grievance portal when insurer/TPA authorization delays prolong hospital discharge billing clearance.',
  },
  {
    id: 'national-consumer-helpline',
    title: 'National Consumer Helpline (NCH) & e-Daakhil',
    authority: 'Department of Consumer Affairs, Govt. of India',
    url: 'https://consumerhelpline.gov.in',
    alternateUrl: 'https://edaakhil.nic.in',
    helpline: '1915 / 1800-11-4000',
    regulationRef: 'Consumer Protection Act, 2019 (Deficiency in Hospital Administrative Service)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Formal consumer grievance and commission filing routes for unresolved hospital administrative service failures, missing records, or billing disputes.',
  },
  {
    id: 'cpgrams-public-grievance',
    title: 'CPGRAMS — Centralized Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Govt. of India',
    url: 'https://pgportal.gov.in',
    helpline: '104 / 1075 (Health Helplines first)',
    regulationRef: 'Central & State Public Hospital Grievance Escalation Portal',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Escalation channel for unresolved administrative delays or record withholding at central/state government hospitals or regulatory authorities (use anonymized ticket references only).',
  },
]);

export const PATIENT_RIGHTS_GUIDANCE = Object.freeze([
  {
    id: 'right-to-discharge-summary-and-records',
    title: 'Right to Receive Discharge Summary, Case Sheets & Investigation Reports',
    plainLanguageExplanation:
      'You are entitled to receive a signed discharge summary and copies of your diagnostic test reports and inpatient records so your next doctor can continue care safely.',
    statutoryBasis: 'NMC Ethics Rule 1.3.2 (72h discharge / 24h emergency) & NHRC Charter of Patients’ Rights',
    sourceId: 'nmc-ethics-medical-records',
  },
  {
    id: 'right-against-detention-over-bills',
    title: 'Right Against Detention or Withholding Records Over Billing Disputes',
    plainLanguageExplanation:
      'Once the treating doctor confirms clinical discharge, a hospital cannot physically detain the patient or hold back essential medical summaries to pressure payment. Disputed bills must be resolved through lawful billing/consumer mechanisms.',
    statutoryBasis: 'NHRC Charter of Patients’ Rights & Article 21 / Wrongful Confinement Jurisprudence',
    sourceId: 'nhrc-patient-rights-charter',
  },
  {
    id: 'right-to-written-follow-up-and-referral-clarity',
    title: 'Right to Written Prescriptions, Follow-Up Dates & Referral Notes',
    plainLanguageExplanation:
      'You have the right to ask the care team for legible, written discharge prescriptions, follow-up visit dates, and any specialist or rehabilitation referral letters before leaving the ward.',
    statutoryBasis: 'NHRC Charter Clause on Continuity of Care & Informed Discharge Guidance',
    sourceId: 'nhrc-patient-rights-charter',
  },
  {
    id: 'right-to-consent-and-health-data-privacy',
    title: 'Right to Confidentiality and Voluntary Digital Health Sharing',
    plainLanguageExplanation:
      'Your medical records are confidential. Linking records to ABHA or sharing copies with third parties requires your informed consent, and physical signed copies cannot be denied if you do not use a digital health ID.',
    statutoryBasis: 'ABDM Health Data Management Policy & NHRC Charter Right to Confidentiality',
    sourceId: 'abdm-health-records-consent',
  },
]);

export const DISCHARGE_DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'signed-discharge-summary',
    category: DISCHARGE_DOCUMENT_CATEGORIES.DISCHARGE_SUMMARY,
    title: 'Signed Discharge Summary (Final / Provisional)',
    patientFriendlyExplanation:
      'A written overview of why the patient was admitted, key procedures or treatments given, final clinical notes, condition at discharge, warning signs to watch for (as written by the doctor), and the next follow-up date. Ask for a signed interim slip if final typing is delayed.',
    whoIssuesIt: 'Treating Doctor / Ward Resident & Unit Consultant',
    whenToRequest: 'Confirm before leaving the ward; if pending typing, collect a signed interim note and get a written turnaround time.',
    applicableContexts: Object.freeze([
      CARE_CONTEXTS.GENERAL_INPATIENT,
      CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
      CARE_CONTEXTS.INSURED_OR_PMJAY,
      CARE_CONTEXTS.EMERGENCY_OR_MLC,
    ]),
    required: true,
    screenReaderCue:
      'Document 1: Signed Discharge Summary summarizing admission care, doctor instructions, and follow-up date.',
  },
  {
    id: 'investigation-lab-and-imaging-reports',
    category: DISCHARGE_DOCUMENT_CATEGORIES.INVESTIGATION_REPORTS,
    title: 'Laboratory, Pathology & Imaging Reports (Films / CD / Signed Copies)',
    patientFriendlyExplanation:
      'Copies of blood tests, microbiology/culture results, biopsy/histopathology reports, ECG/Echo sheets, and X-ray/CT/MRI films or digital CDs. Carry these to follow-up visits so doctors do not have to repeat tests unnecessarily.',
    whoIssuesIt: 'Hospital Diagnostic Lab, Radiology Desk, or Medical Records Department (MRD)',
    whenToRequest: 'Before leaving the hospital; if a culture or biopsy report is still awaited, ask how and when the hospital will share it.',
    applicableContexts: Object.freeze([
      CARE_CONTEXTS.GENERAL_INPATIENT,
      CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
      CARE_CONTEXTS.INSURED_OR_PMJAY,
      CARE_CONTEXTS.EMERGENCY_OR_MLC,
    ]),
    required: true,
    screenReaderCue:
      'Document 2: Laboratory, pathology, and imaging reports including films or digital copies.',
  },
  {
    id: 'discharge-prescription-and-medication-list',
    category: DISCHARGE_DOCUMENT_CATEGORIES.PRESCRIPTIONS_AND_MEDICATIONS,
    title: 'Signed Discharge Prescription & Medication Continuity List',
    patientFriendlyExplanation:
      'The treating doctor’s written list of medicines to take at home (or stop taking), written clearly with timing and duration. Always ask the ward nurse or doctor to explain the paper prescription before leaving—this tool never interprets or suggests doses.',
    whoIssuesIt: 'Treating Doctor / Ward Team',
    whenToRequest: 'At bedside before ward exit, especially if final typed summary is taking extra time.',
    applicableContexts: Object.freeze([
      CARE_CONTEXTS.GENERAL_INPATIENT,
      CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
      CARE_CONTEXTS.INSURED_OR_PMJAY,
      CARE_CONTEXTS.EMERGENCY_OR_MLC,
    ]),
    required: true,
    screenReaderCue:
      'Document 3: Signed discharge prescription prepared by the treating doctor.',
  },
  {
    id: 'referral-and-follow-up-notes',
    category: DISCHARGE_DOCUMENT_CATEGORIES.REFERRAL_AND_FOLLOW_UP,
    title: 'Specialist Referral Notes, Rehab Orders & Follow-Up Appointment Slip',
    patientFriendlyExplanation:
      'Written referral letters if the patient needs another specialist, physiotherapy, wound dressing, home nursing, or outpatient clinic review, plus medical-leave/fitness certificates if needed for work or school.',
    whoIssuesIt: 'Treating Unit / Specialist Desk',
    whenToRequest: 'Request during final ward round so the doctor can sign referral notes alongside the prescription.',
    applicableContexts: Object.freeze([
      CARE_CONTEXTS.GENERAL_INPATIENT,
      CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
      CARE_CONTEXTS.INSURED_OR_PMJAY,
      CARE_CONTEXTS.EMERGENCY_OR_MLC,
    ]),
    required: true,
    screenReaderCue:
      'Document 4: Specialist referral notes, therapy instructions, and follow-up appointment slip.',
  },
  {
    id: 'operative-notes-and-implant-stickers',
    category: DISCHARGE_DOCUMENT_CATEGORIES.REFERRAL_AND_FOLLOW_UP,
    title: 'Operative / Procedure Summary & Implant Batch Stickers / Warranty Cards',
    patientFriendlyExplanation:
      'For surgeries, stents, pacemakers, or joint implants: a copy of the procedure note plus the manufacturer’s batch/serial stickers and warranty card. These are essential for future MRI safety checks, insurance claims, and follow-up care.',
    whoIssuesIt: 'Surgical / Cath-Lab Team & Billing / Implant Store Desk',
    whenToRequest: 'Before discharge clearance; verify sticker serial numbers appear on the bill and summary.',
    applicableContexts: Object.freeze([CARE_CONTEXTS.SURGICAL_OR_IMPLANT]),
    required: false,
    screenReaderCue:
      'Document 5: Operative summary and implant batch stickers or warranty cards for surgical cases.',
  },
  {
    id: 'itemized-final-bill-and-receipts',
    category: DISCHARGE_DOCUMENT_CATEGORIES.BILLING_AND_INSURANCE,
    title: 'Itemized Final Bill & Stamped Payment / Deposit Receipts',
    patientFriendlyExplanation:
      'A line-by-line breakdown of room rent, doctor visits, lab tests, medicines, and consumables alongside all advance deposit and final payment receipts. Needed for reimbursement, tax records, or resolving billing errors.',
    whoIssuesIt: 'Hospital Inpatient Billing & Accounts Counter',
    whenToRequest: 'During final billing clearance; check itemized lines before settling or signing acknowledgment.',
    applicableContexts: Object.freeze([
      CARE_CONTEXTS.GENERAL_INPATIENT,
      CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
      CARE_CONTEXTS.INSURED_OR_PMJAY,
      CARE_CONTEXTS.EMERGENCY_OR_MLC,
    ]),
    required: true,
    screenReaderCue:
      'Document 6: Itemized final hospital bill and stamped deposit or payment receipts.',
  },
  {
    id: 'insurance-tpa-or-pmjay-pack',
    category: DISCHARGE_DOCUMENT_CATEGORIES.BILLING_AND_INSURANCE,
    title: 'Insurance / TPA Approval Letters or AB-PMJAY Discharge Kit',
    patientFriendlyExplanation:
      'Copies of cashless pre-authorization letters, TPA query responses, final settlement sheet, or Ayushman Bharat PM-JAY discharge acknowledgment (including free post-discharge medicine package details where applicable).',
    whoIssuesIt: 'Hospital Insurance / TPA Desk or Ayushman Mitra Desk',
    whenToRequest: 'At discharge desk once TPA/PM-JAY final approval is processed.',
    applicableContexts: Object.freeze([CARE_CONTEXTS.INSURED_OR_PMJAY]),
    required: false,
    screenReaderCue:
      'Document 7: Insurance TPA approval papers or AB-PMJAY cashless discharge acknowledgment.',
  },
  {
    id: 'mlc-or-vital-event-copy',
    category: DISCHARGE_DOCUMENT_CATEGORIES.STATUTORY_OR_MLC_RECORDS,
    title: 'MLC / Accident Record Copy or Institutional Birth / Death Slip (If Applicable)',
    patientFriendlyExplanation:
      'For road accidents or medico-legal cases (MLC), an official copy/reference of the hospital MLC entry; for childbirth or bereavement, the institutional birth or death reporting slip needed for municipal registration.',
    whoIssuesIt: 'Hospital Casualty / Medical Records Department (MRD)',
    whenToRequest: 'Before leaving the hospital or via MRD with valid authorized-attendant ID.',
    applicableContexts: Object.freeze([CARE_CONTEXTS.EMERGENCY_OR_MLC]),
    required: false,
    screenReaderCue:
      'Document 8: Medico-legal record copy or institutional birth or death slip when applicable.',
  },
]);

export const CLINICAL_VS_ADMINISTRATIVE_COMPARISON = Object.freeze([
  {
    dimension: 'Who Makes the Decision',
    clinicalDischargeDecision:
      'The treating doctor and clinical team based on patient stability, vital signs, and medical safety.',
    administrativeDocumentDelay:
      'Hospital typing/clerical staff, diagnostic desks, Medical Records Department (MRD), billing, or TPA desks after clinical clearance.',
  },
  {
    dimension: 'What Causes a Delay',
    clinicalDischargeDecision:
      'Ongoing clinical observation, pending critical test needed to confirm safety, post-procedure monitoring, or unstable vitals.',
    administrativeDocumentDelay:
      'Discharge summary awaiting typing/signature, unprinted lab/radiology reports, MRD backlog, itemized billing verification, or insurance/TPA query turnaround.',
  },
  {
    dimension: 'What This Tool Can Help With',
    clinicalDischargeDecision:
      'Helps you prepare questions to ask the treating doctor (for example: "Is clinical discharge cleared today, or are we waiting on a medical check?"). Never gives medical advice.',
    administrativeDocumentDelay:
      'Provides a document checklist, a structured written request note, interim handover steps, and statutory escalation contacts (72h/24h NMC rule).',
  },
  {
    dimension: 'Hard Patient-Rights Boundary',
    clinicalDischargeDecision:
      'Do not leave against medical advice (LAMA) based on guesswork; always discuss clinical risks directly with the treating physician.',
    administrativeDocumentDelay:
      'Once clinically cleared for discharge, hospitals cannot detain the patient or withhold discharge records/summaries over unpaid or disputed bills.',
  },
]);

export const ESCALATION_CONTACT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'confirm-clinical-vs-admin-status',
    tier: ESCALATION_TIERS.WARD_AND_TREATING_UNIT,
    contactRole: 'Ward Sister-in-Charge & Duty Medical Officer (DMO)',
    actionTitle: 'Clarify whether discharge is clinically cleared or awaiting paperwork',
    detail:
      'Ask the ward nurse or duty doctor directly: "Has the consultant medically cleared discharge today, and can we receive the signed prescription and interim discharge note now?"',
    whenToUse: 'Immediate — before packing or leaving the ward.',
    mandatory: true,
  },
  {
    id: 'submit-written-request-at-mrd',
    tier: ESCALATION_TIERS.DISCHARGE_DESK_AND_MRD,
    contactRole: 'Hospital Discharge Counter / Medical Records Department (MRD) / PRO',
    actionTitle: 'Submit structured written request note and collect dated acknowledgment',
    detail:
      'Hand over your written request listing pending items (discharge summary, lab/imaging reports, referral notes) and ask for a stamped receipt, token number, or email confirmation showing date and time.',
    whenToUse: 'Same day if typed summary or reports are delayed at discharge.',
    mandatory: true,
  },
  {
    id: 'escalate-to-medical-superintendent',
    tier: ESCALATION_TIERS.MEDICAL_SUPERINTENDENT_GRO,
    contactRole: 'Medical Superintendent (MS) / Hospital Grievance Redressal Officer (GRO)',
    actionTitle: 'Escalate administrative delays, missing reports, or bill-linked holds',
    detail:
      'Present your dated MRD acknowledgment slip to the Medical Superintendent or Patient Relations Officer, citing NMC Ethics Rule 1.3.2 (72h discharge / 24h emergency record timeline) and NHRC non-detention rights.',
    whenToUse: 'If delayed beyond promised hospital turnaround, approaching 72 hours, or if records/patient release are conditioned on disputed bills.',
    mandatory: true,
  },
  {
    id: 'contact-tpa-or-pmjay-desk',
    tier: ESCALATION_TIERS.MEDICAL_SUPERINTENDENT_GRO,
    contactRole: 'Hospital TPA Desk / Ayushman Mitra (14555) / Insurer Bima Bharosa (155255)',
    actionTitle: 'Separate insurance/TPA pre-auth delay from clinical discharge paperwork',
    detail:
      'If cashless TPA or AB-PMJAY clearance is pending, request the query reference number from the TPA/Ayushman desk and follow up with your insurer or call 14555 (PM-JAY) / 155255 (IRDAI).',
    whenToUse: 'When billing or cashless insurance approval is holding up final discharge desk release.',
    mandatory: false,
  },
  {
    id: 'escalate-to-district-and-state-authorities',
    tier: ESCALATION_TIERS.EXTERNAL_STATUTORY_AND_REGULATORY,
    contactRole: 'District CMO / Clinical Establishments Authority, State Medical Council, NCH (1915), NHRC, CPGRAMS',
    actionTitle: 'File formal statutory grievance if records remain withheld after 72h or patient is detained',
    detail:
      'If internal hospital escalation fails—or immediately (112) if a clinically discharged patient is unlawfully confined—escalate with your dated request slip (never upload raw medical files publicly) to the District CMO / Registering Authority, State Medical Council (NMC Rule 1.3.2), State Health Helpline (104), NCH (1915), NHRC, or CPGRAMS.',
    whenToUse: 'After 72 hours (24h urgent) without records, or immediately in case of unlawful detention.',
    mandatory: false,
  },
]);

export const STATE_DISCHARGE_ESCALATION_CONTACTS = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'All India (MoHFW / NHRC / NMC Default)',
    healthHelpline: '104 (State Health Helpline) / 1075 (National Health Helpline)',
    emergencyHelpline: '112 (Unlawful confinement / emergency police-medical assistance)',
    insuranceHelplines: '14555 (AB-PMJAY) / 155255 (IRDAI Bima Bharosa)',
    consumerHelpline: '1915 (National Consumer Helpline)',
    stateHealthPortal: 'https://mohfw.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    districtAuthorityDesk:
      'Hospital Medical Superintendent -> District Chief Medical Officer (CMO) / Civil Surgeon & District Registering Authority (CEA 2010) -> State Medical Council',
    lastVerified: '2026-12-16',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    healthHelpline: '104 / 1031 (Delhi Health Helpline)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://health.delhi.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Directorate General of Health Services (DGHS Delhi — Nursing Home Cell) / Delhi Medical Council',
    lastVerified: '2026-12-16',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    healthHelpline: '104 (Maharashtra Health Helpline)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://arogya.maharashtra.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://aaplesarkar.mahaonline.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> District Civil Surgeon / Municipal Health Officer (Bombay Nursing Homes Registration Act Authority) -> Maharashtra Medical Council',
    lastVerified: '2026-12-16',
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    healthHelpline: '104 (Arogya Sahayavani)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://karunadu.karnataka.gov.in/hfw',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://ipgrs.karnataka.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> District Health & Family Welfare Officer (KPME Act District Registration & Grievance Cell) -> Karnataka Medical Council',
    lastVerified: '2026-12-16',
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    healthHelpline: '104 (TN Health Helpline)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://www.tnhealth.tn.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://cmcell.tn.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Joint Director of Medical & Rural Health Services (District Appropriate Authority, TN CEA) -> Tamil Nadu Medical Council',
    lastVerified: '2026-12-16',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    healthHelpline: '104 / 1075',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://up-health.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://jansunwai.up.nic.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Chief Medical Officer (CMO, District Registering Authority under CEA 2010) -> UP Medical Council',
    lastVerified: '2026-12-16',
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    healthHelpline: '104 / 1800-313-444222',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://www.wbhealth.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Chief Medical Officer of Health (CMOH) -> West Bengal Clinical Establishment Regulatory Commission (WBCERC) / WBMC',
    lastVerified: '2026-12-16',
  }),
  GJ: Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    healthHelpline: '104 (Gujarat Health Helpline)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://gujhealth.gujarat.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://swagat.gujarat.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Chief District Health Officer (CDHO) / Civil Surgeon -> Gujarat Medical Council',
    lastVerified: '2026-12-16',
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    healthHelpline: '104 / 108',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://rajswasthya.nic.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://sampark.rajasthan.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Chief Medical & Health Officer (CMHO, District Registering Authority CEA 2010) -> Rajasthan Medical Council',
    lastVerified: '2026-12-16',
  }),
  BR: Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    healthHelpline: '104',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://statehealthsocietybihar.org',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://lokshikayat.bihar.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Civil Surgeon-cum-CMO (District Registering Authority CEA 2010) -> Bihar Council of Medical Registration',
    lastVerified: '2026-12-16',
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    healthHelpline: '104 / 1056 (DISHA)',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://dhs.kerala.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://cmo.kerala.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> District Medical Officer (DMO — Kerala Clinical Establishments Authority) -> Travancore-Cochin Medical Council',
    lastVerified: '2026-12-16',
  }),
  MP: Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    healthHelpline: '104',
    emergencyHelpline: '112',
    insuranceHelplines: '14555 / 155255',
    consumerHelpline: '1915',
    stateHealthPortal: 'https://health.mp.gov.in',
    clinicalEstablishmentsPortal: 'https://www.clinicalestablishments.gov.in',
    grievancePortal: 'https://cmhelpline.mp.gov.in',
    districtAuthorityDesk:
      'Medical Superintendent -> Chief Medical & Health Officer (CMHO, MP Upcharyagriha Adhiniyam Authority) -> MP Medical Council',
    lastVerified: '2026-12-16',
  }),
});

const BLOCKED_PHI_AND_PII_FIELDS = Object.freeze([
  'patientName',
  'fullName',
  'name',
  'attendantName',
  'doctorName',
  'dob',
  'dateOfBirth',
  'age',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'phone',
  'mobile',
  'email',
  'address',
  'residentialAddress',
  'uhid',
  'mrn',
  'ipNumber',
  'ipdNumber',
  'abhaId',
  'abhaNumber',
  'abhaAddress',
  'policyNumber',
  'pmjayId',
  'diagnosis',
  'diagnoses',
  'symptoms',
  'labResults',
  'labValues',
  'imagingFindings',
  'medications',
  'prescriptions',
  'dosage',
  'clinicalNotes',
  'medicalHistory',
  'bloodGroup',
  'dischargeSummaryText',
  'rawReportFile',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  {
    name: 'hospitalRecordTag',
    regex: /\b(?:uhid|mrn|ipd?|ip\s*no|abha|policy\s*no|pmjay)\s*[:=#-]?\s*[A-Z0-9/-]{4,}\b/gi,
    replacement: '[REDACTED-HEALTH-ID]',
  },
  {
    name: 'clinicalDisclosureTag',
    regex: /\b(?:diagnosis|dx|prescription|rx|blood\s*group|hb|creatinine|bp|spo2)\s*[:=]\s*[^,;\n]+/gi,
    replacement: '[REDACTED-CLINICAL-INFO]',
  },
  { name: 'longNumber', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-NUMBER]' },
  {
    name: 'secretCredential',
    regex: /\b(?:otp|password|pin|token)\s*[:=]?\s*\S+/gi,
    replacement: '[REDACTED-CREDENTIAL]',
  },
]);

const CLINICAL_ADVICE_PROMPT_PATTERNS = Object.freeze([
  /\b(?:am\s+i|is\s+(?:the\s+)?patient)\s+(?:fit|safe|ready)\s+(?:for|to)\s+discharge\b/i,
  /\bshould\s+(?:i|we)\s+(?:leave|take\s+discharge|sign\s+lama)\b/i,
  /\blama\b/i,
  /\binterpret\s+(?:my|the|this)\s+(?:report|lab|scan|x-?ray|ct|mri|ecg)\b/i,
  /\bwhat\s+(?:medicine|tablet|antibiotic|dose|dosage)\s+should\b/i,
  /\bcan\s+(?:i|we)\s+(?:stop|change|skip)\s+(?:the\s+)?(?:medicine|tablet|medication)\b/i,
  /\bprescribe\b/i,
  /\bdiagnos(?:e|is)\s+(?:this|my|the)\b/i,
]);

/**
 * Evaluates source verification freshness against a reference date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(parsed.getTime()) || Number.isNaN(ref.getTime())) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const ageDays = Math.floor((ref.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { status: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { status: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= 180) {
    return { status: 'aging', ageDays, needsReview: false };
  }
  return { status: 'stale', ageDays, needsReview: true };
}

/**
 * Checks whether free text contains sensitive PII, health-record identifiers,
 * clinical disclosure tags, or credential tokens.
 */
export function containsSensitiveHealthOrPii(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_TEXT_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Redacts accidental PII, PHI tags, and secret tokens from optional local notes.
 */
export function redactSensitiveHealthAndPII(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_TEXT_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Inspects caller options to block protected health information / PII fields
 * and detect clinical-advice requests that must be refused.
 */
export function inspectClinicalAndPrivacyBoundaries(options = {}) {
  const safe = options && typeof options === 'object' ? options : {};

  const blockedSensitiveFields = BLOCKED_PHI_AND_PII_FIELDS.filter((field) => {
    const value = safe[field];
    return value !== undefined && value !== null && String(value).trim() !== '';
  });

  const combinedText = [safe.query, safe.optionalNotes, safe.notes, safe.reason]
    .filter((item) => typeof item === 'string' && item.trim())
    .join(' ');

  const clinicalReasons = [];
  if (
    safe.asksForClinicalDischargeDecision ||
    safe.asksToInterpretReports ||
    safe.asksForMedicationAdvice ||
    safe.asksAboutLama
  ) {
    clinicalReasons.push(
      'Clinical discharge fitness, report interpretation, LAMA decisions, and medication instructions cannot be generated here and belong solely to the treating doctor.',
    );
  }
  if (combinedText && CLINICAL_ADVICE_PROMPT_PATTERNS.some((re) => re.test(combinedText))) {
    clinicalReasons.push(
      'Detected a clinical-advice question (discharge readiness, LAMA, report interpretation, or medication advice); directed strictly to the treating clinician.',
    );
  }

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    collectsProtectedHealthInfo: false,
    collectsSensitivePII: false,
    createsClinicalAdvice: false,
    sensitiveFieldsBlocked: blockedSensitiveFields.length > 0,
    blockedSensitiveFields,
    clinicalAdviceRefused: clinicalReasons.length > 0,
    clinicalReasons,
    clinicalBoundaryNotice: CLINICAL_ADVICE_BOUNDARY_NOTICE,
    privacyNotice: PHI_AND_PRIVACY_PROTECTION_NOTICE,
  };
}

/**
 * Builds the discharge document checklist with patient-friendly explanations,
 * filtered by care context or categories, strictly locally.
 */
export function buildDischargeDocumentChecklist(options = {}) {
  const safe = options && typeof options === 'object' ? options : {};
  const boundary = inspectClinicalAndPrivacyBoundaries(safe);

  const rawContext =
    typeof safe.careContext === 'string' && safe.careContext.trim()
      ? safe.careContext.trim().toLowerCase()
      : CARE_CONTEXTS.ALL;
  const validContexts = new Set(Object.values(CARE_CONTEXTS));
  const resolvedContext = validContexts.has(rawContext) ? rawContext : CARE_CONTEXTS.ALL;

  const categoryFilter = Array.isArray(safe.categories)
    ? new Set(safe.categories.map((c) => String(c).trim().toLowerCase()))
    : null;

  const completedSet = new Set(
    Array.isArray(safe.completedItemIds)
      ? safe.completedItemIds.map((id) => String(id).trim())
      : [],
  );

  const items = DISCHARGE_DOCUMENT_CHECKLIST_ITEMS.filter((item) => {
    const contextMatches =
      resolvedContext === CARE_CONTEXTS.ALL ||
      item.applicableContexts.includes(resolvedContext);
    const categoryMatches = !categoryFilter || categoryFilter.has(item.category);
    return contextMatches && categoryMatches;
  }).map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  const completedCount = items.filter((item) => item.completed).length;

  return {
    issueNumber: ISSUE_3281_METADATA.issueNumber,
    localOnly: true,
    remoteUploadEnabled: false,
    createsClinicalAdvice: false,
    collectsProtectedHealthInfo: false,
    careContext: resolvedContext,
    accessibility: {
      readingLevel: 'plain-language',
      includesScreenReaderCues: true,
    },
    totalCount: items.length,
    completedCount,
    pendingCount: items.length - completedCount,
    blockedSensitiveFields: boundary.blockedSensitiveFields,
    clinicalAdviceRefused: boundary.clinicalAdviceRefused,
    clinicalBoundaryNotice: CLINICAL_ADVICE_BOUNDARY_NOTICE,
    privacyNotice: PHI_AND_PRIVACY_PROTECTION_NOTICE,
    items,
  };
}

/**
 * Distinguishes clinical discharge decisions (doctor-owned medical clearance)
 * from administrative document-handover delays (paperwork/billing/MRD).
 */
export function distinguishClinicalVsAdministrativeDelay(input = {}) {
  const safe = input && typeof input === 'object' ? input : {};
  const boundary = inspectClinicalAndPrivacyBoundaries(safe);

  const clinicalClearanceConfirmed = Boolean(safe.clinicalClearanceConfirmed);
  const pendingDoctorFitnessCheck = Boolean(safe.pendingDoctorFitnessCheck);
  const waitingOnSummaryOrReports = Boolean(
    safe.waitingOnSummaryTypingOrSignoff || safe.waitingOnLabOrImagingPrintout,
  );
  const waitingOnBillingOrTpa = Boolean(safe.waitingOnBillingOrTpa);
  const patientDetainedAfterClearance = Boolean(safe.patientDetainedAfterClinicalClearance);
  const recordsWithheldOverBill = Boolean(safe.recordsWithheldOverBill);
  const delayHours = Math.max(0, Number(safe.delayHours) || 0);

  let scenarioType = DELAY_SCENARIO_TYPES.ADMINISTRATIVE_DOCUMENT_DELAY;
  if (patientDetainedAfterClearance || recordsWithheldOverBill) {
    scenarioType = DELAY_SCENARIO_TYPES.UNLAWFUL_DETENTION_OR_RECORD_REFUSAL;
  } else if (pendingDoctorFitnessCheck && (waitingOnSummaryOrReports || waitingOnBillingOrTpa)) {
    scenarioType = DELAY_SCENARIO_TYPES.MIXED_CLINICAL_AND_ADMIN_NEEDS;
  } else if (pendingDoctorFitnessCheck && !clinicalClearanceConfirmed) {
    scenarioType = DELAY_SCENARIO_TYPES.CLINICAL_DISCHARGE_DECISION;
  } else if (waitingOnBillingOrTpa && !waitingOnSummaryOrReports) {
    scenarioType = DELAY_SCENARIO_TYPES.BILLING_OR_TPA_CLEARANCE_HOLD;
  }

  const exceeds72HourNmcLimit = clinicalClearanceConfirmed && delayHours > 72;
  const urgentRightsAlert = patientDetainedAfterClearance || recordsWithheldOverBill || exceeds72HourNmcLimit;

  return {
    issueNumber: ISSUE_3281_METADATA.issueNumber,
    scenarioType,
    createsClinicalAdvice: false,
    clinicalAdviceRefused: boundary.clinicalAdviceRefused,
    clinicalReasons: boundary.clinicalReasons,
    blockedSensitiveFields: boundary.blockedSensitiveFields,
    clinicalClearanceConfirmed,
    delayHours,
    exceeds72HourNmcLimit,
    urgentRightsAlert,
    clinicalTrack: {
      ownedBy: 'Treating Physician / Consultant Unit',
      isMedicalDecision: true,
      guidance:
        pendingDoctorFitnessCheck || !clinicalClearanceConfirmed
          ? 'Do not rush or bypass clinical clearance. Ask the treating doctor directly what medical criteria or pending safety check must be completed before discharge, and ask for written warning signs and prescriptions once cleared.'
          : 'Clinical discharge has been cleared by the treating team; remaining delays relate to administrative handover rather than clinical fitness.',
      prohibitedActions: [
        'Never self-assess medical fitness for discharge or interpret test results without your doctor.',
        'Do not sign Leaving Against Medical Advice (LAMA) out of frustration over paperwork delays without discussing medical risks with the treating doctor.',
      ],
    },
    administrativeTrack: {
      ownedBy: 'Ward Desk, Medical Records Department (MRD), Billing / TPA Desk & Medical Superintendent',
      isMedicalDecision: false,
      guidance:
        'Request an immediate signed discharge prescription and interim discharge slip at the ward so safe home care is not delayed, submit a dated written request at MRD for the full typed summary and reports, and escalate if delayed beyond 72 hours (24h urgent) or conditioned on disputed bills.',
      statutoryTimelineNotice: STATUTORY_RECORD_TIMELINE_NOTICE,
    },
    comparisonTable: CLINICAL_VS_ADMINISTRATIVE_COMPARISON,
    clinicalBoundaryNotice: CLINICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Generates a structured, privacy-preserving written request note with
 * offline placeholders for patient/hospital identifiers.
 */
export function buildDischargeDocumentRequestNote(input = {}) {
  const safe = input && typeof input === 'object' ? input : {};
  const boundary = inspectClinicalAndPrivacyBoundaries(safe);

  const rawTarget =
    typeof safe.requestTarget === 'string' && safe.requestTarget.trim()
      ? safe.requestTarget.trim().toLowerCase()
      : REQUEST_TARGETS.DISCHARGE_DESK_AND_MRD;
  const validTargets = new Set(Object.values(REQUEST_TARGETS));
  const resolvedTarget = validTargets.has(rawTarget)
    ? rawTarget
    : REQUEST_TARGETS.DISCHARGE_DESK_AND_MRD;

  const targetTitleMap = {
    [REQUEST_TARGETS.WARD_NURSING_AND_TREATING_UNIT]:
      'Ward Sister-in-Charge / Treating Medical Unit',
    [REQUEST_TARGETS.DISCHARGE_DESK_AND_MRD]:
      'Hospital Discharge Desk / Medical Records Department (MRD)',
    [REQUEST_TARGETS.MEDICAL_SUPERINTENDENT_GRO]:
      'Medical Superintendent / Hospital Grievance Redressal Officer (GRO)',
  };

  const rawHospitalLabel =
    typeof safe.hospitalLabel === 'string' && safe.hospitalLabel.trim()
      ? redactSensitiveHealthAndPII(safe.hospitalLabel)
      : '[HOSPITAL_NAME — FILL OFFLINE]';
  const rawDepartment =
    typeof safe.departmentOrWard === 'string' && safe.departmentOrWard.trim()
      ? redactSensitiveHealthAndPII(safe.departmentOrWard)
      : '[WARD / DEPARTMENT — FILL OFFLINE]';
  const rawTicketRef =
    typeof safe.optionalTicketRef === 'string' && safe.optionalTicketRef.trim()
      ? redactSensitiveHealthAndPII(safe.optionalTicketRef)
      : null;
  const rawNotes =
    typeof safe.optionalNotes === 'string' && safe.optionalNotes.trim()
      ? redactSensitiveHealthAndPII(safe.optionalNotes)
      : null;

  const piiOrPhiRedactedFromText =
    containsSensitiveHealthOrPii(safe.hospitalLabel) ||
    containsSensitiveHealthOrPii(safe.departmentOrWard) ||
    containsSensitiveHealthOrPii(safe.optionalTicketRef) ||
    containsSensitiveHealthOrPii(safe.optionalNotes);

  const requestedIds = Array.isArray(safe.requestedDocumentIds) && safe.requestedDocumentIds.length > 0
    ? new Set(safe.requestedDocumentIds.map((id) => String(id).trim()))
    : new Set([
        'signed-discharge-summary',
        'investigation-lab-and-imaging-reports',
        'discharge-prescription-and-medication-list',
        'referral-and-follow-up-notes',
      ]);

  const requestedItemsList = DISCHARGE_DOCUMENT_CHECKLIST_ITEMS.filter((item) =>
    requestedIds.has(item.id),
  ).map((item) => ({
    id: item.id,
    title: item.title,
    whoIssuesIt: item.whoIssuesIt,
  }));

  const delayHours = Math.max(0, Number(safe.delayHours) || 0);
  const preferredFormat =
    typeof safe.preferredFormat === 'string' && safe.preferredFormat.trim()
      ? safe.preferredFormat.trim()
      : 'Signed physical hard copy (plus digital PDF / optional ABHA copy if requested by patient)';
  const requesterRole =
    safe.requesterRole === 'patient'
      ? 'Patient'
      : 'Authorized Family Member / Attendant';

  const subjectLine = `Request for Timely Handover of Discharge Documents${rawTicketRef ? ` (Desk Ref: ${rawTicketRef})` : ''}`;

  const lines = [
    `To: ${targetTitleMap[resolvedTarget]}`,
    `Facility: ${rawHospitalLabel} | Unit/Ward: ${rawDepartment}`,
    `Subject: ${subjectLine}`,
    '',
    'Respected Sir / Madam,',
    '',
    'I am submitting this written request as the [PATIENT_OR_AUTHORIZED_ATTENDANT — FILL OFFLINE] for the patient admitted under [PATIENT_NAME — FILL OFFLINE] (UHID/IP No.: [FILL_OFFLINE], Admission/Discharge Date: [FILL_OFFLINE]).',
    '',
    'Please arrange handover of the following hospital discharge documents (once clinically cleared by the treating unit):',
    ...requestedItemsList.map((item, idx) => `${idx + 1}. ${item.title} (${item.whoIssuesIt})`),
    '',
    delayHours > 0
      ? `Current administrative wait noted locally: approximately ${delayHours} hour(s) since discharge initiation.`
      : 'If final typing of the discharge summary is still in progress, please provide a signed interim discharge note and signed discharge prescription immediately so home care and follow-up are not disrupted.',
    `Preferred Delivery Format: ${preferredFormat}`,
    rawNotes ? `Additional Administrative Note (Redacted Local Entry): ${rawNotes}` : '',
    '',
    `Statutory Reference: ${STATUTORY_RECORD_TIMELINE_NOTICE}`,
    '',
    'Kindly provide a stamped and dated acknowledgment of this request with expected collection time.',
    '',
    `Submitted by: ${requesterRole} — [NAME & SIGNATURE — FILL OFFLINE]`,
    'Contact / Relationship Proof: [FILL OFFLINE AT HOSPITAL DESK]',
  ].filter((line, index, arr) => line !== '' || (arr[index - 1] !== '' && index > 0));

  return {
    issueNumber: ISSUE_3281_METADATA.issueNumber,
    localOnly: true,
    remoteUploadEnabled: false,
    containsProtectedHealthInfo: false,
    createsClinicalAdvice: false,
    requestTarget: resolvedTarget,
    targetLabel: targetTitleMap[resolvedTarget],
    subjectLine,
    requestedItemsList,
    preferredFormat,
    delayHours,
    offlinePlaceholdersUsed: [
      '[PATIENT_NAME — FILL OFFLINE]',
      '[UHID/IP No.: FILL_OFFLINE]',
      '[Admission/Discharge Date: FILL_OFFLINE]',
    ],
    blockedSensitiveFields: boundary.blockedSensitiveFields,
    piiOrPhiRedactedFromText,
    clinicalAdviceRefused: boundary.clinicalAdviceRefused,
    privacyNotice: PHI_AND_PRIVACY_PROTECTION_NOTICE,
    plainTextNote: lines.join('\n'),
  };
}

/**
 * Locates the ordered escalation contact checklist and state/national
 * patient-rights portals for unresolved discharge document delays.
 */
export function locateDischargeEscalationContacts(options = {}) {
  const safe = options && typeof options === 'object' ? options : {};
  const referenceDate = safe.referenceDate || new Date();

  const rawState =
    typeof safe.stateCode === 'string' && safe.stateCode.trim()
      ? safe.stateCode.trim().toUpperCase()
      : 'NATIONAL';
  const hasExactState = Object.prototype.hasOwnProperty.call(
    STATE_DISCHARGE_ESCALATION_CONTACTS,
    rawState,
  );
  const stateContacts = hasExactState
    ? STATE_DISCHARGE_ESCALATION_CONTACTS[rawState]
    : STATE_DISCHARGE_ESCALATION_CONTACTS.NATIONAL;

  const completedEscalationIds = new Set(
    Array.isArray(safe.completedEscalationIds)
      ? safe.completedEscalationIds.map((id) => String(id).trim())
      : [],
  );

  const escalationChecklist = ESCALATION_CONTACT_CHECKLIST_ITEMS.map((step) => ({
    ...step,
    completed: completedEscalationIds.has(step.id),
  }));

  const verifiedRightsSources = VERIFIED_PATIENT_RIGHTS_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    issueNumber: ISSUE_3281_METADATA.issueNumber,
    localOnly: true,
    requestedStateCode: rawState,
    resolvedStateCode: stateContacts.stateCode,
    usedNationalFallback: !hasExactState,
    stateContacts: {
      ...stateContacts,
      freshness: evaluateSourceFreshness(stateContacts.lastVerified, referenceDate),
    },
    escalationChecklist,
    patientRightsGuidance: PATIENT_RIGHTS_GUIDANCE,
    verifiedRightsSources,
    statutoryTimelineNotice: STATUTORY_RECORD_TIMELINE_NOTICE,
  };
}

/**
 * Builds the complete local-only Hospital Discharge-Summary Delay and
 * Document-Handover Preparation packet combining all four acceptance criteria.
 */
export function prepareDischargeHandoverPacket(options = {}) {
  const safe = options && typeof options === 'object' ? options : {};
  const boundary = inspectClinicalAndPrivacyBoundaries(safe);
  const checklist = buildDischargeDocumentChecklist(safe);
  const delayClassification = distinguishClinicalVsAdministrativeDelay(safe);
  const requestNote = buildDischargeDocumentRequestNote(safe);
  const escalation = locateDischargeEscalationContacts(safe);

  return {
    issueNumber: ISSUE_3281_METADATA.issueNumber,
    localOnly: true,
    remoteUploadEnabled: false,
    createsClinicalAdvice: false,
    collectsProtectedHealthInfo: false,
    collectsSensitivePII: false,
    boundary,
    checklist,
    delayClassification,
    requestNote,
    escalation,
  };
}

/**
 * Exports a clean, local-only plain-text preparation summary free of
 * protected health information or PII.
 */
export function exportDischargeHandoverSummary(packet) {
  if (!packet || typeof packet !== 'object') {
    throw new Error('A valid discharge handover preparation packet is required.');
  }

  const checklist = packet.checklist || {};
  const delay = packet.delayClassification || {};
  const requestNote = packet.requestNote || {};
  const escalation = packet.escalation || {};
  const stateContacts = escalation.stateContacts || {};

  const lines = [
    'HOSPITAL DISCHARGE DOCUMENT-HANDOVER PREPARATION SUMMARY (LOCAL ONLY)',
    `Boundary Notice: ${CLINICAL_ADVICE_BOUNDARY_NOTICE}`,
    `Privacy Notice: ${PHI_AND_PRIVACY_PROTECTION_NOTICE}`,
    `Delay Classification: ${delay.scenarioType || 'administrative_document_delay'}`,
    `Checklist Progress: ${checklist.completedCount ?? 0}/${checklist.totalCount ?? 0} ready`,
    `Jurisdiction: ${stateContacts.stateName || 'All India'} (${stateContacts.stateCode || 'NATIONAL'})`,
    `Helplines: ${stateContacts.healthHelpline || '104 / 1075'} | Insurance: ${stateContacts.insuranceHelplines || '14555 / 155255'} | Consumer: ${stateContacts.consumerHelpline || '1915'}`,
    `Verified Rights Links: https://nhrc.nic.in | https://www.nmc.org.in | https://mohfw.gov.in`,
    '',
    '--- STRUCTURED REQUEST NOTE ---',
    requestNote.plainTextNote || '',
  ];

  return {
    localOnly: true,
    containsProtectedHealthInfo: false,
    containsSensitivePII: false,
    summaryText: lines.join('\n'),
  };
}

/**
 * Returns the static overview of verified patient-rights sources,
 * checklist definitions, clinical-vs-administrative matrix, and supported states.
 */
export function getDischargeHandoverOverview(options = {}) {
  const safe = options && typeof options === 'object' ? options : {};
  const referenceDate = safe.referenceDate || new Date();

  const verifiedRightsSources = VERIFIED_PATIENT_RIGHTS_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3281_METADATA,
    clinicalBoundaryNotice: CLINICAL_ADVICE_BOUNDARY_NOTICE,
    privacyNotice: PHI_AND_PRIVACY_PROTECTION_NOTICE,
    statutoryTimelineNotice: STATUTORY_RECORD_TIMELINE_NOTICE,
    checklistItems: DISCHARGE_DOCUMENT_CHECKLIST_ITEMS,
    clinicalVsAdministrativeComparison: CLINICAL_VS_ADMINISTRATIVE_COMPARISON,
    escalationChecklistItems: ESCALATION_CONTACT_CHECKLIST_ITEMS,
    patientRightsGuidance: PATIENT_RIGHTS_GUIDANCE,
    verifiedRightsSources,
    supportedStates: Object.keys(STATE_DISCHARGE_ESCALATION_CONTACTS),
  };
}

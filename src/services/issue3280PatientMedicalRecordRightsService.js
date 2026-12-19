/**
 * issue3280PatientMedicalRecordRightsService.js
 *
 * Issue #3280: Patient Medical-Record Access, Copy and Correction Rights Guide.
 *
 * Explains how patients or authorized representatives can prepare requests for
 * copies of medical records and seek correction of factual errors, clearly
 * separated from clinical-establishment complaint workflows.
 *
 * Core Safeguards:
 * 1. Never uploads, stores remotely, or exposes medical records publicly;
 *    provides strictly local-only notes with offline [FILL OFFLINE] placeholders.
 * 2. Explains patient vs. authorized representative request preparation and
 *    identity-verification safeguards (minimal disclosure, masked IDs, consent).
 * 3. Strictly separates Access & Copy, Retention & Archival, Factual Correction,
 *    and Disclosure/Confidentiality questions—and separates all of them from
 *    clinical-establishment complaint workflows.
 * 4. Provides a hospital-level MRD request checklist and verified official
 *    guidance (NMC, NHRC, MoHFW/CEA, MeitY DPDP Act, ABDM, RTI, CPGRAMS/NCH).
 */

export const ISSUE_3280_METADATA = Object.freeze({
  issueNumber: 3280,
  title: 'Patient Medical-Record Access, Copy and Correction Rights Guide',
  domain: 'healthcare-patient-medical-record-rights',
  lastVerified: '2026-12-16',
  localOnlyNotes: true,
  remoteUploadEnabled: false,
  publicExposureAllowed: false,
  collectsMedicalRecords: false,
  collectsProtectedHealthInfo: false,
  collectsSensitivePII: false,
  providesClinicalAdvice: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const PUBLIC_UPLOAD_AND_PRIVACY_NOTICE =
  'Never upload, paste, or expose medical records, test reports, prescriptions, Aadhaar numbers, UHID/MRN tags, or identity documents publicly. This guide operates strictly locally in memory and provides local-only notes with [FILL OFFLINE] placeholders so sensitive details stay private on paper or your personal device.';

export const NON_COMPLAINT_WORKFLOW_BOUNDARY_NOTICE =
  'Requesting copies of your medical records, asking about record retention, seeking correction of factual errors, or asking about third-party disclosure are standard administrative record-rights requests handled first by the hospital Medical Records Department (MRD) or Data Protection Grievance Desk—distinct from filing a clinical-establishment complaint (medical negligence, staff misconduct, billing overcharges, or licensing violations).';

export const FACTUAL_CORRECTION_VS_CLINICAL_OPINION_NOTICE =
  'Factual/clerical errors (such as misspelled name, wrong age/DOB, wrong admission/discharge dates, or a misattributed report) can be requested for correction or dated addendum while preserving the original audit trail. Treating clinicians’ contemporaneous clinical impressions or diagnoses are not silently overwritten; if you disagree with a clinical opinion, ask for a second medical opinion or request that a signed patient-clarification note be appended without altering original notes.';

export const STATUTORY_ACCESS_AND_RETENTION_NOTICE =
  'Under NMC IMC (Professional Conduct, Etiquette and Ethics) Regulations Rule 1.3.2 and the NHRC/MoHFW Charter of Patients’ Rights, hospitals must supply copies of indoor case records within 72 hours of a request (or 24 hours in emergencies). Under NMC Rule 1.3.1, indoor patient records must be retained for at least 3 years from commencement of treatment (and longer for medico-legal, paediatric, or statutory cases where applicable).';

export const REQUESTER_ROLES = Object.freeze({
  PATIENT_SELF: 'patient_self',
  AUTHORIZED_REPRESENTATIVE: 'authorized_representative',
  PARENT_OR_GUARDIAN: 'parent_or_guardian',
  LEGAL_HEIR_DECEASED: 'legal_heir_deceased',
});

export const RECORD_QUESTION_TYPES = Object.freeze({
  ACCESS_AND_COPY: 'access_and_copy',
  RETENTION_AND_ARCHIVAL: 'retention_and_archival',
  FACTUAL_CORRECTION: 'factual_correction',
  DISCLOSURE_AND_CONFIDENTIALITY: 'disclosure_and_confidentiality',
  CLINICAL_ESTABLISHMENT_COMPLAINT: 'clinical_establishment_complaint',
  MIXED_RECORD_QUESTIONS: 'mixed_record_questions',
});

export const CHECKLIST_CATEGORIES = Object.freeze({
  REQUEST_APPLICATION: 'request_application',
  IDENTITY_AND_AUTHORIZATION: 'identity_and_authorization',
  RECORD_IDENTIFIERS_OFFLINE: 'record_identifiers_offline',
  CORRECTION_EVIDENCE: 'correction_evidence',
  DISCLOSURE_CONTROLS: 'disclosure_controls',
  DELIVERY_AND_ACKNOWLEDGEMENT: 'delivery_and_acknowledgement',
});

export const CORRECTION_ERROR_TYPES = Object.freeze({
  DEMOGRAPHIC_OR_SPELLING: 'demographic_or_spelling',
  DATE_OR_TIMELINE_CLERICAL: 'date_or_timeline_clerical',
  MISATTRIBUTED_OR_MIXED_RECORD: 'misattributed_or_mixed_record',
  CLINICAL_OPINION_DISPUTE: 'clinical_opinion_dispute',
});

export const VERIFIED_OFFICIAL_RECORD_SOURCES = Object.freeze([
  {
    id: 'nmc-ethics-record-regulations',
    title: 'National Medical Commission (NMC) — Medical Record Maintenance & Supply Rules',
    authority: 'National Medical Commission, Govt. of India',
    url: 'https://www.nmc.org.in',
    helpline: 'State Medical Council Grievance Desk / 104',
    regulationRef:
      'IMC (Professional Conduct, Etiquette and Ethics) Regulations, 2002 — Rules 1.3.1 (3-year retention), 1.3.2 (72-hour copy supply & Appendix 3), and 7.14 (Confidentiality)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    scope:
      'Establishes minimum 3-year indoor record maintenance, mandatory 72-hour turnaround for requested patient record copies, standard requisition format (Appendix 3), and duty of medical confidentiality.',
  },
  {
    id: 'nhrc-patients-rights-charter',
    title: 'NHRC / MoHFW Charter of Patients’ Rights',
    authority: 'National Human Rights Commission (NHRC) & MoHFW, Govt. of India',
    url: 'https://nhrc.nic.in',
    helpline: '14433 / 011-24651330',
    regulationRef:
      'Charter of Patients’ Rights — Right to Records and Reports & Right to Confidentiality, Human Dignity and Privacy',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    scope:
      'Affirms patients’ and authorized caretakers’ right to inspect and obtain copies of case papers, diagnostic reports, and itemized records, and protects records against unauthorized disclosure.',
  },
  {
    id: 'mohfw-clinical-establishments',
    title: 'MoHFW — Clinical Establishments (Registration and Regulation) Act, 2010',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    url: 'https://mohfw.gov.in',
    alternateUrl: 'https://www.clinicalestablishments.gov.in',
    helpline: '1075 (National Health Helpline) / 104 (State Health Helpline)',
    regulationRef: 'Clinical Establishments Act, 2010 & Standard Treatment / Record Maintenance Norms',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT,
    ]),
    scope:
      'Covers hospital record-keeping obligations and separately defines District Registering Authority mechanisms for clinical-establishment regulatory complaints.',
  },
  {
    id: 'meity-dpdp-act-2023',
    title: 'MeitY — Digital Personal Data Protection (DPDP) Act, 2023',
    authority: 'Ministry of Electronics and Information Technology (MeitY), Govt. of India',
    url: 'https://www.meity.gov.in',
    helpline: 'Data Protection Grievance Officer at Hospital / Data Fiduciary',
    regulationRef:
      'DPDP Act, 2023 — Sections 11 (Right to Access Information), 12 (Right to Correction, Completion & Updating), and 13 (Grievance Redressal)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    scope:
      'Provides statutory rights regarding digitized personal health data held by hospital data fiduciaries: access summaries, correction of inaccurate or misleading factual data, consent withdrawal, and grievance redressal.',
  },
  {
    id: 'abdm-health-data-management',
    title: 'National Health Authority — ABDM Health Data Management Policy',
    authority: 'National Health Authority (NHA), Govt. of India',
    url: 'https://abdm.gov.in',
    alternateUrl: 'https://abha.abdm.gov.in',
    helpline: '14477 / 1800-11-4477',
    regulationRef: 'ABDM Health Data Management Policy (Voluntary, Consent-Based Sharing & Revocation)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    scope:
      'Governs optional digital health record access and consent-manager controls via ABHA; ABHA creation or linkage is strictly voluntary and never mandatory to receive physical copies.',
  },
  {
    id: 'rti-public-hospital-records',
    title: 'RTI Online — Right to Information Act, 2005 (Public Hospitals Only)',
    authority: 'Department of Personnel & Training (DoPT), Govt. of India',
    url: 'https://rtionline.gov.in',
    helpline: 'Hospital Public Information Officer (PIO)',
    regulationRef: 'Right to Information Act, 2005 — Sections 6, 7 & 8(1)(j) (Own Record Access)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
    ]),
    scope:
      'Secondary route for patients (or authorized representatives) seeking their own records or retention status from government/public hospitals if routine MRD channels fail; third-party medical records remain exempt from public disclosure under Section 8(1)(j).',
  },
  {
    id: 'cpgrams-and-nch-escalation',
    title: 'CPGRAMS & National Consumer Helpline (Secondary Administrative Escalation)',
    authority: 'DARPG & Department of Consumer Affairs, Govt. of India',
    url: 'https://pgportal.gov.in',
    alternateUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 (National Consumer Helpline) / 104',
    regulationRef: 'Public Grievance & Consumer Protection Act, 2019 (After Hospital MRD/MS Escalation)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT,
    ]),
    scope:
      'Used only if hospital MRD, Medical Superintendent, or Grievance Officer ignores or unlawfully refuses record access/correction requests—or for separate clinical-establishment service complaints (without uploading raw medical files publicly).',
  },
]);

export const REQUESTER_IDENTITY_PROFILES = Object.freeze({
  [REQUESTER_ROLES.PATIENT_SELF]: Object.freeze({
    role: REQUESTER_ROLES.PATIENT_SELF,
    title: 'Patient Requesting Own Medical Records',
    eligibilitySummary:
      'Any adult patient (18+ with decision-making capacity) has a primary right to inspect and receive copies of their own outpatient/inpatient records and request factual corrections.',
    requiredDocuments: Object.freeze([
      'Signed written MRD requisition / Appendix-3 style application specifying record types and date range',
      'Valid government photo ID shown in original at the MRD counter with a self-attested masked copy (e.g., masked Aadhaar, PAN, Voter ID, Driving Licence, or Passport)',
      'Hospital UHID / MRN / IP / OPD reference written privately on the hospital form (never shared publicly)',
    ]),
    identitySafeguards: Object.freeze([
      'Mask Aadhaar first 8 digits when submitting paper photocopies; show original only for visual counter verification.',
      'Never share portal passwords, ABHA OTPs, or banking PINs with hospital staff or third-party agents.',
      'Request a dated MRD acknowledgement slip with application diary number and expected handover date.',
    ]),
  }),
  [REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE]: Object.freeze({
    role: REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE,
    title: 'Patient-Authorized Representative / Attendant',
    eligibilitySummary:
      'A family member, caregiver, or nominee may collect copies or submit a factual correction request only with explicit written authorization from the patient.',
    requiredDocuments: Object.freeze([
      'Signed written authorization letter from the patient naming the representative, relationship, exact record period, and purpose (copy collection / factual correction)',
      'Self-attested masked government photo ID of the patient (for signature and identity matching)',
      'Original + self-attested masked government photo ID of the authorized representative at the MRD counter',
    ]),
    identitySafeguards: Object.freeze([
      'Limit authorization to a specific admission/OPD period rather than open-ended lifetime access.',
      'Confirm whether the hospital requires in-person verification or video/registered confirmation when the patient cannot visit the counter.',
      'Do not hand over blank signed papers; clearly write "Authorized only for MRD record copy / factual correction" above the signature.',
    ]),
  }),
  [REQUESTER_ROLES.PARENT_OR_GUARDIAN]: Object.freeze({
    role: REQUESTER_ROLES.PARENT_OR_GUARDIAN,
    title: 'Parent or Legal Guardian of a Minor / Incapacitated Patient',
    eligibilitySummary:
      'Parents or court/statute-recognized legal guardians may access, copy, or seek factual correction for a minor child or an adult patient medically certified as unable to consent.',
    requiredDocuments: Object.freeze([
      'Signed written MRD requisition stating parental or legal guardianship capacity',
      'Original + self-attested masked government photo ID of the parent/guardian',
      'Relationship or guardianship proof (birth certificate / school or hospital birth slip for a minor; guardianship certificate or treating-team incapacity note for an incapacitated adult)',
    ]),
    identitySafeguards: Object.freeze([
      'Provide only the minimum relationship proof required—avoid submitting extra family IDs or full household records.',
      'Verify spelling of child/patient name and date of birth against primary municipal birth records if seeking demographic correction.',
    ]),
  }),
  [REQUESTER_ROLES.LEGAL_HEIR_DECEASED]: Object.freeze({
    role: REQUESTER_ROLES.LEGAL_HEIR_DECEASED,
    title: 'Next-of-Kin / Legal Heir of a Deceased Patient',
    eligibilitySummary:
      'Following a patient’s death, a spouse, adult child, parent, or lawful legal heir can request copies of indoor records, cause-of-death/clinical summaries, or correction of factual demographic errors.',
    requiredDocuments: Object.freeze([
      'Signed written MRD request specifying the requester’s relationship and specific records needed',
      'Copy of official Death Certificate or hospital death summary slip',
      'Proof of relationship / legal heir status (masked Aadhaar/Passport/marriage certificate/ration card/legal heir certificate) and hospital-standard indemnity declaration if required',
      'Original + self-attested masked photo ID of the applicant',
    ]),
    identitySafeguards: Object.freeze([
      'Note that confidentiality duties continue after death; hospitals verify lawful next-of-kin status before releasing sensitive clinical files.',
      'For civil death-certificate spelling/date corrections, separate hospital factual-record correction from Municipal Registrar birth/death amendment procedures.',
    ]),
  }),
});

export const IDENTITY_SAFEGUARD_RULES = Object.freeze([
  'Minimum Necessary ID: Show original photo ID at the MRD counter and submit a masked photocopy (e.g., masked Aadhaar showing only last 4 digits) marked "For MRD Record Verification Only" with date.',
  'Scoped Authorization: Authorized representatives must carry a dated, purpose-bound letter naming the exact representative and visit/admission dates.',
  'No Public Exposure: Never upload medical charts, diagnostic PDFs, or ID scans to public websites, social media, or unverified third-party cloud tools.',
  'Credential Hygiene: Hospital staff never need your ABHA login password, email password, or SMS OTP to issue physical copies or process paper corrections.',
  'Audit & Receipt Trail: Always obtain a stamped MRD inward receipt showing date, time, officer/desk name, and statutory turnaround.',
]);

export const RECORD_QUESTION_SEPARATION_MATRIX = Object.freeze({
  [RECORD_QUESTION_TYPES.ACCESS_AND_COPY]: Object.freeze({
    type: RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
    title: 'Access & Copy Request (Obtaining Record Copies)',
    purpose:
      'Getting certified photocopies, imaging CDs/films, lab reports, nursing/progress notes, or discharge/OPD records for continuity of care, second opinions, or personal archives.',
    primaryHospitalDesk: 'Medical Records Department (MRD) / OPD-IPD Record Counter',
    statutoryBasis:
      'NMC IMC Ethics Rule 1.3.2 (72 hours for indoor records; 24 hours in emergencies), NHRC Charter of Patients’ Rights, DPDP Act 2023 Sec. 11, RTI Act (public hospitals).',
    isComplaintWorkflow: false,
    expectedTurnaround: 'Up to 72 hours (24 hours in urgent clinical continuity cases)',
    nextActionSummary:
      'Submit a scoped written MRD request with masked ID and obtain a dated acknowledgement slip.',
  }),
  [RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL]: Object.freeze({
    type: RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
    title: 'Record Retention & Archival Inquiry (How Long Records Are Kept)',
    purpose:
      'Checking whether older OPD/IPD charts, surgical notes, medico-legal registers, or imaging archives still exist and how archival retrieval works.',
    primaryHospitalDesk: 'Medical Records Department (MRD) Archival Desk / Medical Superintendent Office',
    statutoryBasis:
      'NMC IMC Ethics Rule 1.3.1 (minimum 3 years indoor record retention from start of treatment); longer periods apply to MLC, paediatric, obstetric, transplant, or court-preserved files.',
    isComplaintWorkflow: false,
    expectedTurnaround: 'Verify archive availability first; ask for written confirmation if archived off-site or purged after statutory period',
    nextActionSummary:
      'Provide approximate year/month and department offline, ask whether records are active or archived, and request written status if records are stated to be unavailable.',
  }),
  [RECORD_QUESTION_TYPES.FACTUAL_CORRECTION]: Object.freeze({
    type: RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
    title: 'Factual Correction / Rectification Request (Fixing Clerical Errors)',
    purpose:
      'Correcting objective factual or clerical mistakes (misspelled name, wrong age/DOB, wrong gender, wrong admission/discharge date, wrong address, or mixed-up test report/MRN).',
    primaryHospitalDesk: 'Medical Records Department (MRD) + Treating Unit / Data Protection Grievance Officer',
    statutoryBasis:
      'DPDP Act 2023 Sec. 12 (Right to Correction, Completion & Updating), NHRC Charter, standard medical-record addendum/erratum governance (preserving original audit trail).',
    isComplaintWorkflow: false,
    expectedTurnaround: 'Written addendum/rectified copy issued with date, clinician/MRD countersignature, and audit log preserved',
    nextActionSummary:
      'List the exact erroneous field vs. verified factual value with primary ID/lab proof, and request a signed erratum/addendum rather than silent erasure.',
  }),
  [RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY]: Object.freeze({
    type: RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    title: 'Disclosure, Consent & Confidentiality Question (Who Can Access Records)',
    purpose:
      'Understanding or restricting who received copies of your records, revoking third-party/ABHA consent, or challenging unauthorized sharing of health details.',
    primaryHospitalDesk: 'Hospital Data Protection Grievance Officer / Medical Superintendent & MRD Privacy Desk',
    statutoryBasis:
      'NMC IMC Ethics Rule 7.14 & 2.2 (Confidentiality), NHRC Charter Right to Confidentiality, ABDM Health Data Management Policy, DPDP Act 2023 consent & grievance duties.',
    isComplaintWorkflow: false,
    expectedTurnaround: 'Immediate consent revocation for future sharing; written disclosure log response via hospital grievance officer',
    nextActionSummary:
      'Ask who accessed or received records, withdraw optional digital consent if unwanted, and request written confirmation of confidentiality safeguards.',
  }),
  [RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT]: Object.freeze({
    type: RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT,
    title: 'Clinical-Establishment Complaint Workflow (Separate Track)',
    purpose:
      'Complaints alleging medical negligence, clinical-staff misconduct, hospital sanitation/safety violations, billing overcharges, or unregistered facility operation.',
    primaryHospitalDesk: 'Hospital Grievance Redressal Officer -> District Registering Authority (CEA 2010) / State Medical Council / Consumer Commission',
    statutoryBasis:
      'Clinical Establishments Act 2010, NMC State Medical Council disciplinary framework, Consumer Protection Act 2019 (NOT a routine MRD record-copy/correction request).',
    isComplaintWorkflow: true,
    expectedTurnaround: 'Handled under formal regulatory or consumer grievance procedures separate from routine MRD requests',
    nextActionSummary:
      'Keep clinical-establishment complaints separate from your MRD record request. First obtain your record copies cleanly through MRD before initiating any separate regulatory complaint.',
  }),
});

export const HOSPITAL_REQUEST_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'written-mrd-application',
    category: CHECKLIST_CATEGORIES.REQUEST_APPLICATION,
    title: 'Written MRD Requisition / Application (Scoped Date Range & Record List)',
    plainLanguageExplanation:
      'A concise written request addressed to the Medical Records Department (MRD) naming the specific document types needed (OPD notes, indoor case sheet, lab/radiology reports, operative notes, discharge summary) and exact treatment dates.',
    hospitalOffice: 'Hospital Medical Records Department (MRD) / Registration Desk',
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 1: Written MRD requisition with exact record scope and dates.',
  },
  {
    id: 'requester-masked-photo-id',
    category: CHECKLIST_CATEGORIES.IDENTITY_AND_AUTHORIZATION,
    title: 'Original Photo ID for Inspection + Self-Attested Masked Photocopy',
    plainLanguageExplanation:
      'Carry your original government photo ID to show at the counter and hand over a self-attested masked copy (first 8 digits of Aadhaar covered) labeled with date and "For MRD Verification Only".',
    hospitalOffice: 'MRD Verification Counter',
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 2: Original photo ID and self-attested masked copy.',
  },
  {
    id: 'authorization-or-relationship-proof',
    category: CHECKLIST_CATEGORIES.IDENTITY_AND_AUTHORIZATION,
    title: 'Signed Patient Authorization Letter / Guardianship or Legal Heir Proof',
    plainLanguageExplanation:
      'Required whenever the applicant is not the adult patient: bring the patient’s signed scoped authorization letter (plus patient’s masked ID copy), or birth/guardianship proof for minors/incapacitated patients, or death certificate + relationship proof for a deceased patient.',
    hospitalOffice: 'MRD Verification Counter / Medical Superintendent Desk',
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    applicableRoles: Object.freeze([
      REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE,
      REQUESTER_ROLES.PARENT_OR_GUARDIAN,
      REQUESTER_ROLES.LEGAL_HEIR_DECEASED,
    ]),
    required: true,
    screenReaderCue: 'Checklist item 3: Authorization letter or legal relationship proof for representative.',
  },
  {
    id: 'offline-hospital-identifiers',
    category: CHECKLIST_CATEGORIES.RECORD_IDENTIFIERS_OFFLINE,
    title: 'Private Offline Reference Identifiers (UHID / MRN / IP-OPD Number & Ward)',
    plainLanguageExplanation:
      'Write the hospital registration number (UHID/MRN), inpatient/outpatient number, treating department, and visit/admission dates on your paper application—never upload these identifiers publicly.',
    hospitalOffice: 'Filled offline on Hospital MRD Form',
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 4: Private offline UHID, MRN, and admission dates.',
  },
  {
    id: 'retention-period-and-archival-check',
    category: CHECKLIST_CATEGORIES.REQUEST_APPLICATION,
    title: 'Archive Retrieval & Written Non-Availability Confirmation (If Older Than 3 Years)',
    plainLanguageExplanation:
      'If records are older than 3 years (NMC Rule 1.3.1 baseline), ask MRD to check off-site archives or medico-legal registers; if records were lawfully weeded out after statutory retention, request a brief written archival-status note.',
    hospitalOffice: 'MRD Archival Desk / Medical Superintendent Office',
    applicableQuestions: Object.freeze([RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 5: Archival retrieval check or written retention-status note.',
  },
  {
    id: 'factual-error-evidence-sheet',
    category: CHECKLIST_CATEGORIES.CORRECTION_EVIDENCE,
    title: 'Factual Error Comparison Note & Supporting Primary Proof (For Corrections)',
    plainLanguageExplanation:
      'Clearly state the exact field containing a factual error (e.g., misspelled name, wrong DOB, wrong admission date, swapped lab report), attach a masked copy of the supporting ID or primary slip, and request a dated, countersigned addendum preserving the audit trail.',
    hospitalOffice: 'MRD Correction Desk + Treating Unit / Consultant Sign-off',
    applicableQuestions: Object.freeze([RECORD_QUESTION_TYPES.FACTUAL_CORRECTION]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 6: Factual error comparison sheet with supporting proof.',
  },
  {
    id: 'disclosure-and-consent-boundary-note',
    category: CHECKLIST_CATEGORIES.DISCLOSURE_CONTROLS,
    title: 'Disclosure Log / Consent Withdrawal Request (Confidentiality Check)',
    plainLanguageExplanation:
      'Specify whether you are asking which third parties (insurer, employer, external portal) received records, or revoking optional digital/ABHA sharing consent while keeping core hospital care unaffected.',
    hospitalOffice: 'Hospital Data Protection Grievance Officer / MRD Privacy Desk',
    applicableQuestions: Object.freeze([RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 7: Disclosure log inquiry or consent withdrawal notice.',
  },
  {
    id: 'mrd-stamped-acknowledgement-and-fee-receipt',
    category: CHECKLIST_CATEGORIES.DELIVERY_AND_ACKNOWLEDGEMENT,
    title: 'Dated MRD Acknowledgement Receipt, Delivery Format & Copy-Fee Receipt',
    plainLanguageExplanation:
      'Collect a stamped diary/acknowledgement slip showing submission date and 72-hour (or 24-hour urgent) target, specify certified physical copies or CD/optional consent-based digital delivery, and take a receipt for any standard photocopying charges.',
    hospitalOffice: 'MRD Dispatch Counter / Cash Receipt Desk',
    applicableQuestions: Object.freeze([
      RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
      RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    ]),
    applicableRoles: Object.freeze(Object.values(REQUESTER_ROLES)),
    required: true,
    screenReaderCue: 'Checklist item 8: Dated MRD acknowledgement receipt and copy-fee slip.',
  },
]);

export const STATE_RECORD_GUIDANCE_DESKS = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'National / All-India Reference',
    healthHelpline: '1075 / 104',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477 / 1800-11-4477',
    officialPortal: 'https://www.nmc.org.in',
    grievancePortal: 'https://pgportal.gov.in',
    escalationOrder:
      'Hospital MRD Counter -> Medical Superintendent / Hospital Data Grievance Officer -> District CMO (CEA Authority) / State Medical Council / RTI (Govt. Hospitals) / NHRC or CPGRAMS',
    lastVerified: '2026-12-16',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    healthHelpline: '104',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://arogya.maharashtra.gov.in',
    grievancePortal: 'https://grievances.maharashtra.gov.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> District Civil Surgeon / Municipal Health Officer (Bombay Nursing Homes Registration Act) -> Maharashtra Medical Council',
    lastVerified: '2026-12-16',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    healthHelpline: '104 / 1031',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://health.delhi.gov.in',
    grievancePortal: 'https://pgms.delhi.gov.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> Directorate General of Health Services (DGHS Delhi, Nursing Homes Cell) -> Delhi Medical Council',
    lastVerified: '2026-12-16',
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    healthHelpline: '104',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://karunadu.karnataka.gov.in/hfw',
    grievancePortal: 'https://ipgrs.karnataka.gov.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> District Health Officer (KPME Act Authority) -> Karnataka Medical Council',
    lastVerified: '2026-12-16',
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    healthHelpline: '104',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://www.tnhealth.tn.gov.in',
    grievancePortal: 'https://cmcell.tn.gov.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> Joint Director of Health Services (TNCEA) -> Tamil Nadu Medical Council',
    lastVerified: '2026-12-16',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    healthHelpline: '104 / 1800-180-5145',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://up-health.in',
    grievancePortal: 'https://jansunwai.up.nic.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> Chief Medical Officer (CMO, District Registering Authority CEA 2010) -> UP Medical Council',
    lastVerified: '2026-12-16',
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    healthHelpline: '104 / 1056 (DISHA)',
    nhrcHelpline: '14433',
    consumerHelpline: '1915',
    abdmHelpline: '14477',
    officialPortal: 'https://dhs.kerala.gov.in',
    grievancePortal: 'https://cmo.kerala.gov.in',
    escalationOrder:
      'Hospital MRD -> Medical Superintendent -> District Medical Officer (Kerala Clinical Establishments Authority) -> Travancore-Cochin Medical Council',
    lastVerified: '2026-12-16',
  }),
});

const BLOCKED_RECORD_AND_PII_FIELDS = Object.freeze([
  'patientName',
  'fullName',
  'name',
  'representativeName',
  'guardianName',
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
  'uhid',
  'mrn',
  'ipNumber',
  'ipdNumber',
  'opdNumber',
  'abhaId',
  'abhaNumber',
  'abhaAddress',
  'otp',
  'password',
  'diagnosis',
  'diagnoses',
  'labResults',
  'labValues',
  'imagingFindings',
  'medications',
  'prescriptions',
  'clinicalNotes',
  'dischargeSummaryText',
  'medicalRecordFile',
  'uploadedFile',
  'fileBytes',
  'base64File',
  'dataUrl',
  'rawReportFile',
  'attachment',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { name: 'dataUri', regex: /data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+/gi, replacement: '[BLOCKED-FILE-DATA]' },
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  {
    name: 'phone',
    regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    name: 'email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
  },
  {
    name: 'hospitalRecordTag',
    regex: /\b(?:uhid|mrn|ipd?|opd|ip\s*no|op\s*no|abha|policy\s*no)\s*[:=#-]?\s*[A-Z0-9/-]{4,}\b/gi,
    replacement: '[REDACTED-HOSPITAL-ID]',
  },
  {
    name: 'secretOrOtp',
    regex: /\b(?:otp|pin|password|passcode|token)\s*[:=#-]?\s*\S+/gi,
    replacement: '[REDACTED-CREDENTIAL]',
  },
]);

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeList(value) {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : [];
}

/**
 * Checks whether a verified source date is fresh (<= MAX_SOURCE_AGE_DAYS) or stale.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = '2026-12-16') {
  const verifiedMs = Date.parse(lastVerified);
  const refMs = Date.parse(referenceDate);
  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return { status: 'STALE', ageDays: null };
  }
  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  return {
    status: ageDays <= MAX_SOURCE_AGE_DAYS ? 'FRESH' : 'STALE',
    ageDays,
  };
}

/**
 * Redacts accidental personal identifiers, hospital record IDs, credentials, or
 * embedded file data URIs inside optional local scratch notes.
 */
export function redactSensitiveMedicalAndPii(text) {
  const raw = typeof text === 'string' ? text : '';
  let redacted = raw;
  const matchedPatterns = [];

  for (const pattern of SENSITIVE_TEXT_PATTERNS) {
    const hits = redacted.match(pattern.regex);
    if (hits && hits.length > 0) {
      matchedPatterns.push(pattern.name);
      redacted = redacted.replace(pattern.regex, pattern.replacement);
    }
  }

  return {
    redactedText: redacted.trim(),
    hadSensitiveMatches: matchedPatterns.length > 0,
    matchedPatterns,
  };
}

/**
 * Inspects inputs to guarantee zero public uploads, zero medical-file ingestion,
 * and zero storage of protected health information or personal identifiers.
 */
export function inspectRecordPrivacyBoundaries(payload = {}) {
  const safeInput = payload && typeof payload === 'object' ? payload : {};
  const blockedFieldsPresent = [];

  for (const key of Object.keys(safeInput)) {
    const val = safeInput[key];
    const hasValue = val !== undefined && val !== null && val !== '';
    if (hasValue && BLOCKED_RECORD_AND_PII_FIELDS.includes(key)) {
      blockedFieldsPresent.push(key);
    }
  }

  const publicExposureRequested = Boolean(
    safeInput.uploadPublicly ||
      safeInput.publicPost ||
      safeInput.sharePublicly ||
      safeInput.publishOnline ||
      safeInput.remoteUpload,
  );

  const fileUploadAttempted = Boolean(
    safeInput.medicalRecordFile ||
      safeInput.uploadedFile ||
      safeInput.fileBytes ||
      safeInput.base64File ||
      safeInput.dataUrl ||
      safeInput.rawReportFile ||
      safeInput.attachment,
  );

  const noteCheck = redactSensitiveMedicalAndPii(safeInput.noteText || safeInput.queryText || '');
  const hasViolation =
    blockedFieldsPresent.length > 0 ||
    publicExposureRequested ||
    fileUploadAttempted ||
    noteCheck.hadSensitiveMatches;

  return {
    allowedForStorage: !hasViolation,
    localOnly: true,
    remoteUploadEnabled: false,
    publicExposureAllowed: false,
    blockedFieldsPresent,
    publicExposureRequested,
    fileUploadAttempted,
    redactedNotePreview: noteCheck.redactedText,
    matchedTextPatterns: noteCheck.matchedPatterns,
    notice: PUBLIC_UPLOAD_AND_PRIVACY_NOTICE,
  };
}

/**
 * Explains request preparation, authorization proof, and identity safeguards
 * for either the patient or an authorized representative.
 */
export function prepareRequesterIdentityGuide(requesterRole = REQUESTER_ROLES.PATIENT_SELF) {
  const normalizedRole = Object.values(REQUESTER_ROLES).includes(requesterRole)
    ? requesterRole
    : REQUESTER_ROLES.PATIENT_SELF;

  return {
    selectedRole: normalizedRole,
    profile: REQUESTER_IDENTITY_PROFILES[normalizedRole],
    allRoles: Object.values(REQUESTER_IDENTITY_PROFILES),
    identitySafeguards: IDENTITY_SAFEGUARD_RULES,
    privacyNotice: PUBLIC_UPLOAD_AND_PRIVACY_NOTICE,
    localOnly: true,
  };
}

/**
 * Separates access/copy, retention/archival, factual correction, and disclosure
 * questions—and clearly separates all of them from clinical-establishment
 * complaint workflows.
 */
export function classifyRecordQuestion(input = {}) {
  const safeInput = typeof input === 'string' ? { queryText: input } : input || {};
  const text = normalizeText(safeInput.queryText).toLowerCase();

  const wantsAccessCopy =
    Boolean(safeInput.asksAccessOrCopy) ||
    /\b(copy|copies|get my records|case sheet|case papers|discharge summary|lab report|imaging|cd|films|inspect records|appendices|appendix 3)\b/.test(
      text,
    );
  const wantsRetention =
    Boolean(safeInput.asksRetention) ||
    /\b(retention|how long|years|archived|archive|old records|weeded out|destroyed|3 years|keep records|preserve)\b/.test(
      text,
    );
  const wantsCorrection =
    Boolean(safeInput.asksCorrection) ||
    /\b(correct|correction|rectify|rectification|typo|misspelled|wrong age|wrong dob|wrong date|factual error|erratum|addendum|amend|swapped report)\b/.test(
      text,
    );
  const wantsDisclosure =
    Boolean(safeInput.asksDisclosure) ||
    /\b(disclosure|disclose|confidentiality|shared without consent|third party|privacy|revoke consent|abha consent|employer|insurer access|who saw)\b/.test(
      text,
    );
  const wantsComplaintWorkflow =
    Boolean(safeInput.asksClinicalComplaint) ||
    /\b(negligence|malpractice|overcharg|misconduct|license|licence|registering authority|sue|consumer complaint against hospital|clinical establishment complaint|bribe|detained)\b/.test(
      text,
    );

  const detectedTracks = [];
  if (wantsAccessCopy) detectedTracks.push(RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.ACCESS_AND_COPY]);
  if (wantsRetention) detectedTracks.push(RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL]);
  if (wantsCorrection) detectedTracks.push(RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.FACTUAL_CORRECTION]);
  if (wantsDisclosure) detectedTracks.push(RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY]);
  if (wantsComplaintWorkflow) {
    detectedTracks.push(RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT]);
  }

  let primaryType = RECORD_QUESTION_TYPES.ACCESS_AND_COPY;
  if (detectedTracks.length > 1) {
    primaryType = RECORD_QUESTION_TYPES.MIXED_RECORD_QUESTIONS;
  } else if (detectedTracks.length === 1) {
    primaryType = detectedTracks[0].type;
  }

  const sanitizedPreview = redactSensitiveMedicalAndPii(safeInput.queryText || '');

  return {
    primaryType,
    isClinicalEstablishmentComplaintWorkflow: wantsComplaintWorkflow,
    separatedTracks:
      detectedTracks.length > 0
        ? detectedTracks
        : [RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.ACCESS_AND_COPY]],
    separationMatrix: RECORD_QUESTION_SEPARATION_MATRIX,
    nonComplaintBoundaryNotice: NON_COMPLAINT_WORKFLOW_BOUNDARY_NOTICE,
    statutoryAccessAndRetentionNotice: STATUTORY_ACCESS_AND_RETENTION_NOTICE,
    queryPreviewSanitized: sanitizedPreview.redactedText,
    redactedSensitiveMatches: sanitizedPreview.matchedPatterns,
    localOnly: true,
  };
}

/**
 * Distinguishes factual/clerical errors eligible for MRD rectification/addendum
 * from clinical-opinion disputes that cannot be silently rewritten.
 */
export function evaluateFactualCorrectionScope(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const errorType = Object.values(CORRECTION_ERROR_TYPES).includes(safeInput.errorType)
    ? safeInput.errorType
    : CORRECTION_ERROR_TYPES.DEMOGRAPHIC_OR_SPELLING;

  const isClinicalOpinionDispute =
    errorType === CORRECTION_ERROR_TYPES.CLINICAL_OPINION_DISPUTE ||
    Boolean(safeInput.disputesDoctorDiagnosisOrClinicalJudgment);

  if (isClinicalOpinionDispute) {
    return {
      errorType: CORRECTION_ERROR_TYPES.CLINICAL_OPINION_DISPUTE,
      eligibleForSilentOverwrite: false,
      eligibleForFactualAddendum: false,
      recommendedPathway: 'second_clinical_opinion_or_patient_clarification_note',
      explanation:
        'A doctor’s clinical diagnosis or clinical assessment cannot be silently altered or deleted from contemporaneous records. You may consult another specialist for an independent second opinion or ask the Medical Superintendent / MRD to attach a signed, dated patient clarification note while leaving original clinical entries intact.',
      boundaryNotice: FACTUAL_CORRECTION_VS_CLINICAL_OPINION_NOTICE,
      providesClinicalAdvice: false,
    };
  }

  return {
    errorType,
    eligibleForSilentOverwrite: false,
    eligibleForFactualAddendum: true,
    recommendedPathway: 'mrd_factual_rectification_with_dated_addendum',
    explanation:
      'Objective factual or clerical errors (e.g., misspelled name, wrong age/DOB, wrong visit/admission dates, or a misattributed report) should be corrected via MRD and treating-unit verification using a dated, countersigned addendum/erratum that preserves the original audit trail.',
    requiredSupportingProof:
      errorType === CORRECTION_ERROR_TYPES.MISATTRIBUTED_OR_MIXED_RECORD
        ? 'Primary discharge/OPD slip, specimen receipt, or UHID counter-verification showing the record belongs to another patient or visit'
        : 'Self-attested masked primary government ID or official admission/billing slip showing the verified factual detail',
    boundaryNotice: FACTUAL_CORRECTION_VS_CLINICAL_OPINION_NOTICE,
    providesClinicalAdvice: false,
  };
}

/**
 * Builds a filterable, local-only hospital-level MRD request checklist.
 */
export function buildHospitalRequestChecklist({
  questionType = RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
  requesterRole = REQUESTER_ROLES.PATIENT_SELF,
  completedItemIds = [],
} = {}) {
  const normalizedRole = Object.values(REQUESTER_ROLES).includes(requesterRole)
    ? requesterRole
    : REQUESTER_ROLES.PATIENT_SELF;

  const normalizedQuestionType = Object.values(RECORD_QUESTION_TYPES).includes(questionType)
    ? questionType
    : RECORD_QUESTION_TYPES.ACCESS_AND_COPY;

  const completedSet = new Set(normalizeList(completedItemIds));

  const items = HOSPITAL_REQUEST_CHECKLIST_ITEMS.filter((item) => {
    const roleMatch = item.applicableRoles.includes(normalizedRole);
    if (!roleMatch) return false;
    if (
      normalizedQuestionType === RECORD_QUESTION_TYPES.MIXED_RECORD_QUESTIONS ||
      normalizedQuestionType === RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT
    ) {
      return true;
    }
    return item.applicableQuestions.includes(normalizedQuestionType);
  }).map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  const completedCount = items.filter((item) => item.completed).length;

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    publicExposureAllowed: false,
    questionType: normalizedQuestionType,
    requesterRole: normalizedRole,
    totalCount: items.length,
    completedCount,
    pendingCount: items.length - completedCount,
    items,
    accessibility: Object.freeze({
      readingLevel: 'plain-language',
      includesScreenReaderCues: true,
    }),
    privacyNotice: PUBLIC_UPLOAD_AND_PRIVACY_NOTICE,
  };
}

/**
 * Locates applicable official statutory guidance, verified sources, and
 * hospital-to-state escalation desks (with NATIONAL fallback).
 */
export function locateOfficialGuidanceAndDesks({
  stateCode = 'NATIONAL',
  questionType = RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
  referenceDate = '2026-12-16',
} = {}) {
  const normalizedCode = normalizeText(stateCode).toUpperCase() || 'NATIONAL';
  const desk = STATE_RECORD_GUIDANCE_DESKS[normalizedCode] || STATE_RECORD_GUIDANCE_DESKS.NATIONAL;
  const usedFallback = !STATE_RECORD_GUIDANCE_DESKS[normalizedCode];

  const sources = VERIFIED_OFFICIAL_RECORD_SOURCES.filter((src) => {
    if (
      questionType === RECORD_QUESTION_TYPES.MIXED_RECORD_QUESTIONS ||
      !Object.values(RECORD_QUESTION_TYPES).includes(questionType)
    ) {
      return true;
    }
    return src.applicableQuestions.includes(questionType);
  }).map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src.lastVerified, referenceDate),
  }));

  return {
    requestedStateCode: normalizedCode,
    resolvedStateCode: desk.stateCode,
    usedFallback,
    desk,
    sources,
    nonComplaintBoundaryNotice: NON_COMPLAINT_WORKFLOW_BOUNDARY_NOTICE,
    statutoryAccessAndRetentionNotice: STATUTORY_ACCESS_AND_RETENTION_NOTICE,
  };
}

/**
 * Generates a strictly local-only request note and offline hospital template
 * with [FILL OFFLINE] placeholders. Rejects public upload attempts and
 * automatically redacts accidental PII/PHI or embedded file URIs.
 */
export function createLocalOnlyRecordNote({
  questionType = RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
  requesterRole = REQUESTER_ROLES.PATIENT_SELF,
  hospitalLabel = 'Hospital Medical Records Department (MRD)',
  noteText = '',
  blockedInputs = {},
} = {}) {
  const privacyCheck = inspectRecordPrivacyBoundaries({
    ...blockedInputs,
    noteText,
  });

  const normalizedRole = Object.values(REQUESTER_ROLES).includes(requesterRole)
    ? requesterRole
    : REQUESTER_ROLES.PATIENT_SELF;

  const normalizedQuestion =
    RECORD_QUESTION_SEPARATION_MATRIX[questionType] ||
    RECORD_QUESTION_SEPARATION_MATRIX[RECORD_QUESTION_TYPES.ACCESS_AND_COPY];

  const roleProfile = REQUESTER_IDENTITY_PROFILES[normalizedRole];
  const hospitalTarget = redactSensitiveMedicalAndPii(hospitalLabel).redactedText ||
    'Hospital Medical Records Department (MRD)';

  const offlineLetterTemplate = [
    `To: The Officer-in-Charge, ${hospitalTarget}`,
    'Date: [FILL OFFLINE: DD/MM/YYYY]',
    `Subject: ${normalizedQuestion.title} (${roleProfile.title})`,
    '',
    'Offline Identification Placeholders (Complete privately on paper—never upload publicly):',
    '- Patient Full Name: [FILL OFFLINE: PATIENT FULL NAME]',
    '- Hospital UHID / MRN / IP-OPD Number: [FILL OFFLINE: UHID / MRN / IP-OPD NO]',
    '- Treating Department & Dates of Care: [FILL OFFLINE: DEPARTMENT & DD/MM/YYYY - DD/MM/YYYY]',
    ...(normalizedRole !== REQUESTER_ROLES.PATIENT_SELF
      ? ['- Authorized Requester Name & Relationship: [FILL OFFLINE: REQUESTER NAME & RELATIONSHIP]']
      : []),
    '',
    'Request Details:',
    `- Request Track: ${normalizedQuestion.title}`,
    `- Statutory Basis: ${normalizedQuestion.statutoryBasis}`,
    '- Requested Action: [FILL OFFLINE: SPECIFY RECORD COPIES / ARCHIVE CHECK / FACTUAL CORRECTION ADDENDUM / DISCLOSURE LOG]',
    '- Verification Attachments (Counter Inspection Only): Self-attested masked photo ID' +
      (normalizedRole !== REQUESTER_ROLES.PATIENT_SELF
        ? ' + signed authorization / relationship proof'
        : ''),
    '',
    'Please issue a dated MRD inward acknowledgement slip with expected completion date.',
    'Signature & Contact (Offline Only): [FILL OFFLINE: SIGNATURE & MASKED CONTACT]',
  ].join('\n');

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    publicExposureAllowed: false,
    storageMode: 'in-memory-local-only',
    questionType: normalizedQuestion.type,
    requesterRole: normalizedRole,
    sanitizedPersonalNote: privacyCheck.redactedNotePreview,
    privacyAudit: privacyCheck,
    offlineLetterTemplate,
    privacyNotice: PUBLIC_UPLOAD_AND_PRIVACY_NOTICE,
  };
}

/**
 * Exports a complete local-only guide packet combining requester identity
 * safeguards, separated question routing, hospital checklist, official
 * guidance, and offline local notes.
 */
export function exportLocalOnlyGuidePacket({
  questionType = RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
  requesterRole = REQUESTER_ROLES.PATIENT_SELF,
  stateCode = 'NATIONAL',
  completedItemIds = [],
  noteText = '',
  referenceDate = '2026-12-16',
} = {}) {
  const identityGuide = prepareRequesterIdentityGuide(requesterRole);
  const questionRouting = classifyRecordQuestion({
    asksAccessOrCopy: questionType === RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
    asksRetention: questionType === RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
    asksCorrection: questionType === RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
    asksDisclosure: questionType === RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY,
    asksClinicalComplaint: questionType === RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT,
  });
  const checklist = buildHospitalRequestChecklist({
    questionType,
    requesterRole,
    completedItemIds,
  });
  const officialGuidance = locateOfficialGuidanceAndDesks({
    stateCode,
    questionType,
    referenceDate,
  });
  const localNote = createLocalOnlyRecordNote({
    questionType,
    requesterRole,
    noteText,
  });

  const plainTextSummary = [
    `ISSUE #${ISSUE_3280_METADATA.issueNumber}: ${ISSUE_3280_METADATA.title}`,
    `Mode: Local-Only Notes (Remote Upload Disabled | Public Exposure Disabled)`,
    `Requester Role: ${identityGuide.profile.title}`,
    `Question Track: ${questionRouting.primaryType}`,
    `Checklist Progress: ${checklist.completedCount}/${checklist.totalCount} items prepared`,
    `Jurisdiction Desk: ${officialGuidance.desk.stateName} (${officialGuidance.desk.escalationOrder})`,
    '',
    '--- Checklist Items ---',
    ...checklist.items.map(
      (item, index) => `${index + 1}. [${item.completed ? 'x' : ' '}] ${item.title} (${item.hospitalOffice})`,
    ),
    '',
    '--- Local-Only Offline Note Template ---',
    localNote.offlineLetterTemplate,
    ...(localNote.sanitizedPersonalNote
      ? ['', '--- Sanitized Personal Scratch Note (Local Only) ---', localNote.sanitizedPersonalNote]
      : []),
  ].join('\n');

  return {
    metadata: ISSUE_3280_METADATA,
    localOnly: true,
    remoteUploadEnabled: false,
    publicExposureAllowed: false,
    identityGuide,
    questionRouting,
    checklist,
    officialGuidance,
    localNote,
    plainTextSummary,
  };
}

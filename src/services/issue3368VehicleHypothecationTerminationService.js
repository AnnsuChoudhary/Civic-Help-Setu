/**
 * issue3368VehicleHypothecationTerminationService.js
 *
 * Issue #3368: Vehicle Hypothecation Termination and RC Update Preparation Guide.
 *
 * Explains how vehicle owners prepare a hypothecation termination request after
 * loan closure (Financier NOC + Form 35 under Section 51(3) of the Motor Vehicles
 * Act, 1988 and Rule 61 of the Central Motor Vehicles Rules, 1989) and update
 * the Certificate of Registration (RC) through the official Parivahan / Vahan
 * portal and jurisdictional State RTO.
 *
 * Core Guardrails:
 * 1. Explains financier NOC / Form 35 and state RTO process using verified
 *    official sources (.gov.in / .nic.in / .org.in).
 * 2. Provides a structured document checklist and local-only follow-up tracker
 *    with deterministic reminder milestones and [FILL OFFLINE] placeholders.
 * 3. Explicitly distinguishes loan closure with the financier from the actual
 *    RTO / Vahan Registration Certificate (RC) record update.
 * 4. NEVER claims hypothecation is removed until official Vahan / RTO /
 *    updated RC records explicitly confirm the financier entry is cleared.
 * 5. Never collects, transmits, or stores sensitive PII (Aadhaar, PAN, vehicle
 *    registration numbers, chassis/engine numbers, loan/bank account numbers,
 *    IFSC, phone numbers, emails, passwords, or OTPs).
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3368_METADATA = Object.freeze({
  issueNumber: 3368,
  title: 'Vehicle Hypothecation Termination and RC Update Preparation Guide',
  domain: 'transport-vehicle-hypothecation-rc-update',
  statutoryBasis:
    'Section 51(3) of the Motor Vehicles Act, 1988; Rule 61 & Rule 81 of the Central Motor Vehicles Rules (CMVR), 1989',
  lastVerified: '2026-12-17',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  requiresOfficialRecordConfirmationForRemoval: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const TYPICAL_NOC_VALIDITY_DAYS = 90;
export const RBI_DOC_RELEASE_TAT_DAYS = 30;
export const RBI_DELAY_COMPENSATION_INR_PER_DAY = 5000;
export const MAX_NOTES_LENGTH = 1500;
export const MAX_STATUS_NOTES = 50;
export const LOCAL_TRACKER_STORAGE_KEY = 'civic_vehicle_hypothecation_tracker_v1';

export const NEVER_CLAIM_REMOVED_DISCLAIMER =
  'Important verification rule: Repaying a vehicle loan, receiving a Zero-Balance/Loan Closure Letter, holding a Financier NOC, holding a signed Form 35, or submitting an application on Parivahan does NOT remove hypothecation from your vehicle record. Never claim hypothecation is removed until the official Vahan / State RTO database, DigiLocker / mParivahan digital RC, or freshly issued physical RC confirms the hypothecation/financier entry is cleared.';

export const LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE =
  'Loan closure with your bank or NBFC only extinguishes your financial debt with the lender. Updating the Registration Certificate (RC) is a separate statutory step before the jurisdictional Registering Authority (RTO) under Section 51(3) of the Motor Vehicles Act, 1988 and Rule 61 of CMVR, 1989 via Form 35 and the Parivahan / Vahan portal.';

export const PRIVACY_AND_OFFLINE_NOTICE =
  'Local-only preparation guide. Never enter Aadhaar, PAN, vehicle registration numbers, full chassis/engine numbers, loan or bank account numbers, IFSC codes, phone numbers, email addresses, passwords, or OTPs here. Keep vehicle and loan identifiers in the [FILL OFFLINE] placeholders on your personal paper copy.';

export const STATE_RTO_MODES = Object.freeze({
  FACELESS_DIGITAL_NOC: 'faceless_digital_noc',
  HYBRID_PARIVAHAN_PLUS_RTO: 'hybrid_parivahan_plus_rto',
  COUNTER_VERIFICATION_REQUIRED: 'counter_verification_required',
});

export const JURISDICTIONS = Object.freeze({
  DELHI: 'delhi',
  MAHARASHTRA: 'maharashtra',
  KARNATAKA: 'karnataka',
  UTTAR_PRADESH: 'uttar_pradesh',
  TAMIL_NADU: 'tamil_nadu',
  OTHER_STATE_UT: 'other_state_ut',
});

export const LIFECYCLE_STAGES = Object.freeze({
  ACTIVE_LOAN_OR_UNVERIFIED: 'active_loan_or_unverified',
  LOAN_CLOSED_WITH_FINANCIER_ONLY: 'loan_closed_with_financier_only',
  PARIVAHAN_OR_RTO_FILING_PENDING_APPROVAL: 'parivahan_or_rto_filing_pending_approval',
  RTO_APPROVED_AWAITING_RC_CONFIRMATION: 'rto_approved_awaiting_rc_confirmation',
  RC_RECORD_OFFICIALLY_CONFIRMED_CLEAR: 'rc_record_officially_confirmed_clear',
});

export const HYPOTHECATION_RECORD_STATUSES = Object.freeze({
  ACTIVE_OR_UNVERIFIED: 'ACTIVE_OR_UNVERIFIED',
  LOAN_CLOSED_RTO_PENDING: 'LOAN_CLOSED_RTO_PENDING',
  RTO_APPROVED_AWAITING_OFFICIAL_RC_CONFIRMATION:
    'RTO_APPROVED_AWAITING_OFFICIAL_RC_CONFIRMATION',
  CONFIRMED_REMOVED_BY_OFFICIAL_RECORD: 'CONFIRMED_REMOVED_BY_OFFICIAL_RECORD',
});

export const TRACKER_STATUSES = Object.freeze({
  LOAN_CLOSED_AWAITING_NOC_FORM35: 'LOAN_CLOSED_AWAITING_NOC_FORM35',
  NOC_AND_FORM35_COLLECTED: 'NOC_AND_FORM35_COLLECTED',
  PARIVAHAN_APPLICATION_SUBMITTED: 'PARIVAHAN_APPLICATION_SUBMITTED',
  RTO_PHYSICAL_SUBMISSION_OR_VERIFICATION: 'RTO_PHYSICAL_SUBMISSION_OR_VERIFICATION',
  RTO_APPROVED_AWAITING_RC_DISPATCH: 'RTO_APPROVED_AWAITING_RC_DISPATCH',
  OFFICIAL_RC_RECORD_CONFIRMED_CLEAR: 'OFFICIAL_RC_RECORD_CONFIRMED_CLEAR',
});

export const CHECKLIST_CATEGORIES = Object.freeze({
  FINANCIER_CLOSURE: 'financier_closure',
  VEHICLE_COMPLIANCE: 'vehicle_compliance',
  PORTAL_AND_RTO_SUBMISSION: 'portal_and_rto_submission',
  POST_APPROVAL_CONFIRMATION: 'post_approval_confirmation',
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'parivahan-sewa',
    name: 'Parivahan Sewa — Ministry of Road Transport & Highways (MoRTH)',
    authority: 'Ministry of Road Transport and Highways, Government of India',
    officialUrl: 'https://parivahan.gov.in',
    statutoryRef: 'Central Motor Vehicles Rules, 1989 — Form 35 (Downloadable Forms & Vehicle Services)',
    scope:
      'Primary national transport portal linking to Form 35 download, Vehicle Related Services, application status checks, and state transport notices.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'vahan-citizen-services',
    name: 'Vahan 4.0 Citizen Services — Hypothecation Termination (HPA)',
    authority: 'MoRTH / NIC Transport Mission Mode Project',
    officialUrl: 'https://vahan.parivahan.gov.in',
    statutoryRef: 'MV Act Section 51(3) & CMVR Rule 61(1) / Rule 81 Fee Payment',
    scope:
      'Official portal to apply online for Termination of Hypothecation, upload Form 35 & NOC, pay Rule 81 fee, track RTO approval, and verify vehicle status.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'morth-cmvr',
    name: 'Ministry of Road Transport and Highways (MoRTH) — Acts & Rules',
    authority: 'Ministry of Road Transport and Highways, Government of India',
    officialUrl: 'https://morth.nic.in',
    statutoryRef: 'Motor Vehicles Act, 1988 & Central Motor Vehicles Rules, 1989 (Rules 61 & 81)',
    scope:
      'Statutory notifications governing Form 35 termination notices, faceless Aadhaar-authenticated RTO workflows, and RC fee schedules.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-code-mv-act',
    name: 'India Code — Motor Vehicles Act, 1988 (Section 51)',
    authority: 'Ministry of Law and Justice, Government of India',
    officialUrl: 'https://www.indiacode.nic.in',
    statutoryRef: 'Section 51(3) — Cancellation of Hire-Purchase / Lease / Hypothecation Entry',
    scope:
      'Authoritative statutory text establishing that only the Registering Authority cancels the hypothecation entry in Form 24 / RC on proof of termination.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'digilocker-rc',
    name: 'DigiLocker — Official Digital Registration Certificate (RC)',
    authority: 'Ministry of Electronics & Information Technology (MeitY) / MoRTH',
    officialUrl: 'https://www.digilocker.gov.in',
    statutoryRef: 'IT Act / MV Act Electronic Record Equivalence (Vahan-synced RC)',
    scope:
      'Pulls updated Registration Certificate directly from MoRTH Vahan records after RTO approval so owners can verify whether financier details are cleared.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'rbi-responsible-lending',
    name: 'RBI Directions — Release of Movable / Immovable Property Documents on Repayment',
    authority: 'Reserve Bank of India (RBI)',
    officialUrl: 'https://www.rbi.org.in',
    statutoryRef: 'RBI/2023-24/60 DoR.MCS.REC.38/01.01.001/2023-24 (30-day release rule)',
    scope:
      'Requires RBI-regulated lenders (banks/NBFCs) to release charge/NOC/original documents within 30 days after full loan repayment/settlement.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'rbi-cms-ombudsman',
    name: 'RBI Complaint Management System (CMS) — Integrated Ombudsman Portal',
    authority: 'Reserve Bank of India (RBI)',
    officialUrl: 'https://cms.rbi.org.in',
    statutoryRef: 'RB-IOS 2021 (escalation if lender delays NOC/Form 35 past 30 days)',
    scope:
      'Official grievance escalation portal when a bank or NBFC fails to issue NOC/Form 35 after full repayment and a 30-day internal complaint.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const STATE_RTO_PROFILES = Object.freeze({
  [JURISDICTIONS.DELHI]: Object.freeze({
    jurisdiction: JURISDICTIONS.DELHI,
    label: 'Delhi (GNCTD Transport Department)',
    portalName: 'Delhi Transport Department & Vahan Faceless Services',
    portalUrl: 'https://transport.delhi.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.FACELESS_DIGITAL_NOC,
    processNote:
      'Supports Aadhaar-authenticated faceless Hypothecation Termination on Vahan when the financier is digitally integrated on Vahan and owner mobile/Aadhaar match; non-integrated lenders or legacy records require physical Form 35 + NOC submission at the zonal MLO/RTO.',
    feeAndDispatchNote:
      'Pay CMVR Rule 81 hypothecation termination and smart-card RC/Speed Post fee online; track e-RC / smart-card dispatch status on Vahan before assuming clearance.',
  }),
  [JURISDICTIONS.MAHARASHTRA]: Object.freeze({
    jurisdiction: JURISDICTIONS.MAHARASHTRA,
    label: 'Maharashtra (Motor Vehicles Department)',
    portalName: 'Maharashtra Motor Vehicles Department & Parivahan Vahan 4.0',
    portalUrl: 'https://transport.maharashtra.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.HYBRID_PARIVAHAN_PLUS_RTO,
    processNote:
      'Initiate Hypothecation Termination on Vahan 4.0. Where Aadhaar e-Sign and bank digital NOC push are active for the RTO/financier, processing may complete online; otherwise print the Vahan receipt and submit signed Form 35 (duplicate), original NOC, and original RC at the MH RTO.',
    feeAndDispatchNote:
      'Rule 81 fee and smart-card fee apply. Verify updated RC particulars on Vahan/mParivahan after RTO approval.',
  }),
  [JURISDICTIONS.KARNATAKA]: Object.freeze({
    jurisdiction: JURISDICTIONS.KARNATAKA,
    label: 'Karnataka (Transport Department)',
    portalName: 'Karnataka Transport Department & Parivahan Vahan 4.0',
    portalUrl: 'https://transport.karnataka.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.HYBRID_PARIVAHAN_PLUS_RTO,
    processNote:
      'Apply via Parivahan Vehicle Related Services (Karnataka). Contactless processing applies for Aadhaar-verified cases with digitally linked financiers; otherwise visit the jurisdictional KA RTO with physical Form 35, bank NOC, original RC, valid insurance, and PUC.',
    feeAndDispatchNote:
      'Confirm smart-card RC print/dispatch or DigiLocker refresh after RTO officer approval.',
  }),
  [JURISDICTIONS.UTTAR_PRADESH]: Object.freeze({
    jurisdiction: JURISDICTIONS.UTTAR_PRADESH,
    label: 'Uttar Pradesh (UP Transport Department)',
    portalName: 'UP Transport Department & Parivahan Vahan 4.0',
    portalUrl: 'https://uptransport.upsdc.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.HYBRID_PARIVAHAN_PLUS_RTO,
    processNote:
      'Select Uttar Pradesh RTO on Vahan 4.0 -> Termination of Hypothecation. For faceless-enabled RTOs with digital financier NOC, complete Aadhaar OTP e-KYC; otherwise book an appointment or submit Form 35 (with bank seal), NOC, and original RC at the ARTO/RTO.',
    feeAndDispatchNote:
      'Track application number on Vahan and check UP e-Sathi / Parivahan dispatch details before claiming RC update.',
  }),
  [JURISDICTIONS.TAMIL_NADU]: Object.freeze({
    jurisdiction: JURISDICTIONS.TAMIL_NADU,
    label: 'Tamil Nadu (State Transport Authority)',
    portalName: 'Tamil Nadu Transport Department & Parivahan Vahan 4.0',
    portalUrl: 'https://tnsta.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.HYBRID_PARIVAHAN_PLUS_RTO,
    processNote:
      'Submit online request on Vahan 4.0 and upload Form 35, Financier NOC, insurance, and PUC. Unless explicitly marked contactless/faceless on your Vahan receipt, submit the physical packet and original RC to the jurisdictional TN RTO.',
    feeAndDispatchNote:
      'Verify final approval in Vahan application status and download/inspect the updated RC.',
  }),
  [JURISDICTIONS.OTHER_STATE_UT]: Object.freeze({
    jurisdiction: JURISDICTIONS.OTHER_STATE_UT,
    label: 'Other Indian State / Union Territory (Parivahan Vahan 4.0)',
    portalName: 'Parivahan Sewa / Vahan 4.0 & Respective State Transport Portal',
    portalUrl: 'https://parivahan.gov.in',
    vahanUrl: 'https://vahan.parivahan.gov.in',
    supportedMode: STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED,
    processNote:
      'Follow Vahan 4.0 -> Online Services -> Vehicle Related Services for your State/RTO. Check whether the generated Vahan acknowledgement states "No RTO visit required (Faceless)" or instructs physical submission of Form 35, NOC, and original RC at the RTO.',
    feeAndDispatchNote:
      'State smart-card fees and Speed Post rules vary; always verify Vahan status shows Approved and RC shows no financier entry.',
  }),
});

export const FINANCIER_NOC_AND_FORM35_GUIDE = Object.freeze({
  formName: 'Form 35 — Notice of Termination of an Agreement of Hire-Purchase / Lease / Hypothecation',
  governingLaw: 'Section 51(3) of the Motor Vehicles Act, 1988 & Rule 61(1) of CMVR, 1989',
  downloadLocation:
    'https://parivahan.gov.in (Informational Services -> Downloadable Forms -> Form 35)',
  copiesRequired:
    'Duplicate (2 copies) signed by both registered owner and authorized financier signatory with official bank/NBFC seal; triplicate (3 copies) if the registering authority differs from the original registering authority.',
  financierNocExplanation:
    'The Financier No Objection Certificate (NOC) / Loan Clearance Letter confirms zero loan dues and states the lender has no objection to cancelling the hypothecation endorsement. Most banks/NBFCs issue NOCs valid for 90 days—if expired before RTO submission, request revalidation from the lender.',
  digitalVahanPushNote:
    'Many Vahan-integrated banks/NBFCs push Form 35 / NOC data electronically into Vahan after loan closure. Even when pushed digitally, keep stamped physical/PDF copies of Form 35 and the NOC until the updated RC is verified.',
  rbiTimelinessRule:
    `Under RBI Directions (RBI/2023-24/60), regulated lenders must release charge satisfaction/NOC/original documents within ${RBI_DOC_RELEASE_TAT_DAYS} days of full repayment; unexcused lender delay attracts Rs. ${RBI_DELAY_COMPENSATION_INR_PER_DAY}/day statutory compensation.`,
});

export const PARIVAHAN_RTO_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'obtain_financier_closure_packet',
    title: 'Collect Loan Closure Statement, Financier NOC & Signed Form 35',
    actor: 'Registered Vehicle Owner & Financier (Bank / NBFC)',
    portal: 'Financier Loan Servicing Desk / Official Bank Portal',
    actionSummary:
      'After full loan repayment/foreclosure, obtain (a) Zero-Balance Loan Closure Letter, (b) Financier NOC (check issue date and 90-day validity), and (c) Form 35 in duplicate with the bank/NBFC authorized signature and branch seal (plus digital Vahan push if supported).',
    distinctionWarning:
      'Do NOT stop at this step—your vehicle RC still carries the financier hypothecation endorsement in RTO/Vahan records.',
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'verify_compliance_prerequisites',
    title: 'Verify Active Insurance, PUC, Mobile Link & Original RC',
    actor: 'Registered Vehicle Owner',
    portal: 'https://vahan.parivahan.gov.in',
    actionSummary:
      'Confirm vehicle insurance and Pollution Under Control (PUC) certificate are active, mobile number linked to Vahan can receive OTPs, and original physical RC is ready (or police report/Form 26 duplicate RC workflow is handled first if RC is lost).',
    distinctionWarning:
      'Parivahan blocks or holds RC-modification requests when PUC/insurance is expired or mobile OTP verification fails.',
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'submit_parivahan_hpa_termination',
    title: 'File Hypothecation Termination (HPA) on Parivahan / Vahan & Pay Fee',
    actor: 'Registered Vehicle Owner',
    portal: 'https://vahan.parivahan.gov.in',
    actionSummary:
      'Open Online Services -> Vehicle Related Services -> Select State & RTO -> Enter Registration No. and last 5 characters of Chassis No. -> Authenticate OTP -> Choose Termination of Hypothecation (HPA) -> Upload Form 35, Financier NOC, Insurance, and PUC -> Pay CMVR Rule 81 fee and save the Application Number & Receipt.',
    distinctionWarning:
      'Fee payment and application submission create a pending RTO application—not a completed RC update.',
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'complete_rto_verification',
    title: 'Complete Faceless Aadhaar e-Sign OR Submit Physical Packet at State RTO',
    actor: 'Registered Vehicle Owner / Jurisdictional RTO',
    portal: 'State RTO Counter / Vahan Faceless Workflow',
    actionSummary:
      'Check the Vahan acknowledgement receipt: if approved for faceless processing (digitally integrated financier + Aadhaar e-KYC), no RTO counter visit may be required; otherwise submit the printed Vahan application, fee receipt, original RC, signed Form 35, and NOC at your jurisdictional RTO counter.',
    distinctionWarning:
      'Check your specific State RTO requirement carefully—unsubmitted physical packets in non-faceless cases remain pending indefinitely.',
  }),
  Object.freeze({
    stepNumber: 5,
    id: 'verify_official_rc_update',
    title: 'Confirm RTO Approval & Verify Cleared RC in Official Records',
    actor: 'Registering Authority (RTO) & Vehicle Owner',
    portal: 'https://vahan.parivahan.gov.in & https://www.digilocker.gov.in',
    actionSummary:
      'Track the Vahan Application Status until the Registering Authority approves the HPA cancellation and updates Form 24. Then inspect the freshly issued physical RC (or refresh your RC in DigiLocker / mParivahan / Vahan Know Your Vehicle Details) to confirm the financier name / hypothecation endorsement is removed.',
    distinctionWarning: NEVER_CLAIM_REMOVED_DISCLAIMER,
  }),
]);

export const LOAN_CLOSURE_VS_RC_UPDATE_DISTINCTIONS = Object.freeze([
  Object.freeze({
    stage: LIFECYCLE_STAGES.LOAN_CLOSED_WITH_FINANCIER_ONLY,
    label: 'Stage A: Loan Closure with Financier (Bank / NBFC)',
    authority: 'Lending Bank / NBFC',
    whatChanges:
      'Loan ledger becomes zero-balance; EMI/NACH mandate stops; lender issues Closure Letter, NOC, and signed Form 35.',
    whatDoesNotChange:
      'Government Vahan database (Form 24) and your RC still list the financier as hypothecated owner.',
    realWorldImpact:
      'Ownership transfer (Form 29/30), interstate NOC, and clean resale remain blocked until RTO records are updated. NOC typically expires after ~90 days.',
  }),
  Object.freeze({
    stage: LIFECYCLE_STAGES.PARIVAHAN_OR_RTO_FILING_PENDING_APPROVAL,
    label: 'Stage B: Parivahan Application Submitted / Under RTO Verification',
    authority: 'Jurisdictional Registering Authority (RTO) via Parivahan Vahan 4.0',
    whatChanges:
      'Rule 81 fee is paid, Form 35 + NOC are uploaded/submitted, and an official Vahan Application Number is generated.',
    whatDoesNotChange:
      'Hypothecation endorsement remains active in Vahan until the RTO Approving Authority verifies documents and commits the Form 24 update.',
    realWorldImpact:
      'Do not declare the vehicle hypothecation-free to buyers or insurers based solely on a fee receipt.',
  }),
  Object.freeze({
    stage: LIFECYCLE_STAGES.RC_RECORD_OFFICIALLY_CONFIRMED_CLEAR,
    label: 'Stage C: Official RC Record Update Confirmed',
    authority: 'Registering Authority (RTO) / MoRTH Vahan / DigiLocker',
    whatChanges:
      'RTO approves termination in Vahan; financier entry is cleared in official Form 24 records; updated physical RC and DigiLocker/mParivahan RC show no hypothecation.',
    whatDoesNotChange:
      'Keep your Loan Closure Letter and Form 35/RTO receipt archived permanently in case of historical audit queries.',
    realWorldImpact:
      'Only at this stage can you accurately state that vehicle hypothecation is removed.',
  }),
]);

export const DOCUMENT_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'loan_closure_statement',
    category: CHECKLIST_CATEGORIES.FINANCIER_CLOSURE,
    label: 'Loan Closure / Zero-Balance / No-Dues Letter from Financier',
    required: true,
    statutoryBasis: 'Lender loan settlement proof',
    note: 'Confirm zero outstanding principal, interest, and foreclosure/penal charges.',
  }),
  Object.freeze({
    id: 'financier_noc',
    category: CHECKLIST_CATEGORIES.FINANCIER_CLOSURE,
    label: 'Financier No Objection Certificate (NOC) within validity window',
    required: true,
    statutoryBasis: 'Supporting proof of termination under MV Act Section 51(3)',
    note: `Typically valid for ${TYPICAL_NOC_VALIDITY_DAYS} days from issue date; request revalidation if expired before RTO submission.`,
  }),
  Object.freeze({
    id: 'form_35_signed_stamped',
    category: CHECKLIST_CATEGORIES.FINANCIER_CLOSURE,
    label: 'Form 35 (Duplicate, or Triplicate if different original RTO) signed by owner & financier with bank seal',
    required: true,
    statutoryBasis: 'Rule 61(1) of CMVR, 1989',
    note: 'Must bear authorized bank/NBFC signatory signature and stamp (or verified digital Vahan push by integrated lender).',
  }),
  Object.freeze({
    id: 'original_rc',
    category: CHECKLIST_CATEGORIES.VEHICLE_COMPLIANCE,
    label: 'Original Certificate of Registration (RC / Smart Card)',
    required: true,
    statutoryBasis: 'Rule 61(1) of CMVR, 1989',
    note: 'Required for physical RTO surrender/reprint unless state faceless workflow explicitly waives surrender; if lost, obtain duplicate RC (Form 26 + police report) first.',
  }),
  Object.freeze({
    id: 'valid_insurance',
    category: CHECKLIST_CATEGORIES.VEHICLE_COMPLIANCE,
    label: 'Active Motor Insurance Policy',
    required: true,
    statutoryBasis: 'Motor Vehicles Act Section 146 & Vahan validation check',
    note: 'Policy must be valid on the date of Parivahan submission and RTO verification.',
  }),
  Object.freeze({
    id: 'valid_puc',
    category: CHECKLIST_CATEGORIES.VEHICLE_COMPLIANCE,
    label: 'Valid Pollution Under Control (PUC) Certificate',
    required: true,
    statutoryBasis: 'CMVR Rule 115(7) & Vahan online validation',
    note: 'Ensure PUC data is synced on Vahan before initiating online HPA termination.',
  }),
  Object.freeze({
    id: 'owner_id_address_proof',
    category: CHECKLIST_CATEGORIES.PORTAL_AND_RTO_SUBMISSION,
    label: 'Owner Identity & Address Proof (self-attested copy if RTO counter submission applies)',
    required: false,
    statutoryBasis: 'State RTO counter verification requirement',
    note: 'Required by several State RTOs during physical verification; keep sensitive ID numbers out of digital notes.',
  }),
  Object.freeze({
    id: 'parivahan_receipt_rule81',
    category: CHECKLIST_CATEGORIES.PORTAL_AND_RTO_SUBMISSION,
    label: 'Parivahan Online Application Form & CMVR Rule 81 Fee Payment Receipt',
    required: true,
    statutoryBasis: 'CMVR Rule 61(1) read with Rule 81 fee schedule',
    note: 'Save the Application Number and payment receipt to track RTO processing.',
  }),
  Object.freeze({
    id: 'official_rc_clear_proof',
    category: CHECKLIST_CATEGORIES.POST_APPROVAL_CONFIRMATION,
    label: 'Updated Physical RC and/or Refreshed DigiLocker / mParivahan / Vahan RC Record showing zero hypothecation',
    required: true,
    statutoryBasis: 'MV Act Section 51(3) official register confirmation',
    note: 'Only this confirmation establishes that hypothecation is officially removed.',
  }),
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  {
    name: 'email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
  },
  {
    name: 'vehicleReg',
    regex: /\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/gi,
    replacement: '[REDACTED-REG-NO]',
  },
  {
    name: 'chassisOrVin',
    regex: /\b[A-HJ-NPR-Z0-9]{17}\b/gi,
    replacement: '[REDACTED-CHASSIS]',
  },
  { name: 'loanOrBankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'ifsc', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, replacement: '[REDACTED-IFSC]' },
  {
    name: 'credentialOrOtp',
    regex: /\b(?:otp|pin|password|mpin|cvv)\s*[:=#-]?\s*[A-Za-z0-9@#$%*!-]{3,}\b/gi,
    replacement: '[REDACTED-SECRET]',
  },
]);

const PROHIBITED_INPUT_KEYS = Object.freeze([
  'aadhaar',
  'pan',
  'vehicleregistration',
  'registrationnumber',
  'rcnumber',
  'chassisnumber',
  'enginenumber',
  'vin',
  'loanaccount',
  'accountnumber',
  'bankaccount',
  'ifsc',
  'password',
  'mpin',
  'otp',
  'pin',
  'phone',
  'mobile',
  'email',
]);

function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (
    Number.isNaN(ms) ||
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function addDaysIso(isoDate, days) {
  const dt = parseIsoDateUtc(isoDate);
  if (!dt) return null;
  const next = new Date(dt.getTime() + days * 24 * 60 * 60 * 1000);
  return next.toISOString().slice(0, 10);
}

function diffDaysUtc(laterIso, earlierIso) {
  const later = parseIsoDateUtc(laterIso);
  const earlier = parseIsoDateUtc(earlierIso);
  if (!later || !earlier) return null;
  return Math.floor((later.getTime() - earlier.getTime()) / (24 * 60 * 60 * 1000));
}

function resolveStorage(storage = null) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
    return storage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Redacts sensitive PII, vehicle numbers, chassis/VINs, accounts, and OTPs from free text.
 */
export function redactSensitiveText(text) {
  if (typeof text !== 'string') return '';
  let result = text.trim();
  for (const rule of SENSITIVE_PII_PATTERNS) {
    result = result.replace(rule.regex, rule.replacement);
  }
  return result.slice(0, MAX_NOTES_LENGTH);
}

/**
 * Rejects payloads containing prohibited PII or vehicle-identifying keys.
 */
export function assertNoProhibitedPiiInput(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null plain object.');
  }
  for (const key of Object.keys(payload)) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (PROHIBITED_INPUT_KEYS.some((blocked) => normalized.includes(blocked))) {
      throw new Error(
        `Prohibited sensitive identifier field "${key}". Keep personal, vehicle, and bank identifiers offline in [FILL OFFLINE] placeholders.`
      );
    }
  }
}

/**
 * Validates that a source URL uses HTTPS and an authoritative Indian government/regulatory domain.
 */
export function isOfficialIndianSourceUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in') ||
      host === 'www.rbi.org.in' ||
      host === 'rbi.org.in' ||
      host === 'cms.rbi.org.in'
    );
  } catch {
    return false;
  }
}

/**
 * Checks freshness of official sources against a reference date (defaults to today).
 */
export function checkOfficialSourceFreshness(referenceDate = new Date()) {
  const refMs =
    referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate));
  const validRefMs = Number.isNaN(refMs) ? Date.now() : refMs;

  return OFFICIAL_SOURCES.map((source) => {
    const verifiedDt = parseIsoDateUtc(source.lastVerified);
    const ageDays = verifiedDt
      ? Math.max(0, Math.floor((validRefMs - verifiedDt.getTime()) / (24 * 60 * 60 * 1000)))
      : null;
    const isFresh = ageDays !== null && ageDays <= MAX_SOURCE_AGE_DAYS;
    return {
      id: source.id,
      name: source.name,
      officialUrl: source.officialUrl,
      validOfficialUrl: isOfficialIndianSourceUrl(source.officialUrl),
      lastVerified: source.lastVerified,
      ageDays,
      status: isFresh ? 'FRESH' : 'STALE',
    };
  });
}

/**
 * Returns the state-specific RTO & Parivahan guidance profile and official links.
 */
export function getStateRtoProcessGuide(jurisdiction = JURISDICTIONS.OTHER_STATE_UT) {
  const normalized = Object.values(JURISDICTIONS).includes(jurisdiction)
    ? jurisdiction
    : JURISDICTIONS.OTHER_STATE_UT;

  return {
    stateProfile: STATE_RTO_PROFILES[normalized],
    financierNocAndForm35: FINANCIER_NOC_AND_FORM35_GUIDE,
    parivahanRtoSteps: PARIVAHAN_RTO_STEPS,
    officialSources: OFFICIAL_SOURCES,
    loanClosureVsRcDistinctions: LOAN_CLOSURE_VS_RC_UPDATE_DISTINCTIONS,
    distinctionNotice: LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE,
    neverClaimRemovedDisclaimer: NEVER_CLAIM_REMOVED_DISCLAIMER,
    privacyNotice: PRIVACY_AND_OFFLINE_NOTICE,
  };
}

/**
 * Evaluates NOC expiry status against a reference ISO date.
 */
export function evaluateNocValidity({
  nocIssueDate = '',
  referenceDate = '2026-12-17',
  validityDays = TYPICAL_NOC_VALIDITY_DAYS,
} = {}) {
  const parsedIssue = parseIsoDateUtc(nocIssueDate);
  const parsedRef = parseIsoDateUtc(referenceDate);
  if (!parsedIssue || !parsedRef) {
    return {
      validInput: false,
      status: 'UNKNOWN',
      expiryDate: null,
      daysRemaining: null,
      guidance:
        'Provide valid YYYY-MM-DD dates for NOC issue date and reference date to check the 90-day NOC validity window.',
    };
  }

  const expiryDate = addDaysIso(nocIssueDate, validityDays);
  const elapsed = diffDaysUtc(referenceDate, nocIssueDate);
  const daysRemaining = validityDays - elapsed;

  if (elapsed < 0) {
    return {
      validInput: false,
      status: 'INVALID_FUTURE_DATE',
      expiryDate,
      daysRemaining: null,
      guidance: 'NOC issue date cannot be in the future relative to the reference date.',
    };
  }

  if (daysRemaining < 0) {
    return {
      validInput: true,
      status: 'EXPIRED_REVALIDATION_REQUIRED',
      expiryDate,
      daysRemaining,
      guidance:
        'Financier NOC has passed the typical 90-day validity window. Request a revalidated NOC and fresh Form 35 from the financier before submitting to the RTO.',
    };
  }

  if (daysRemaining <= 15) {
    return {
      validInput: true,
      status: 'EXPIRING_SOON',
      expiryDate,
      daysRemaining,
      guidance:
        'Financier NOC is within 15 days of typical expiry. Submit the Parivahan application and complete RTO verification immediately.',
    };
  }

  return {
    validInput: true,
    status: 'WITHIN_VALIDITY_WINDOW',
    expiryDate,
    daysRemaining,
    guidance:
      'Financier NOC is within the typical 90-day validity window. Proceed with Parivahan HPA termination and RTO verification.',
  };
}

/**
 * Evaluates whether hypothecation can be treated as removed.
 *
 * Strictly enforces Acceptance Criteria 3 & 4:
 * - Distinguishes loan closure from actual RC record update.
 * - NEVER claims hypothecation is removed unless official Vahan/RTO/DigiLocker/updated RC
 *   explicitly confirms the financier entry is cleared.
 */
export function evaluateHypothecationRemovalStatus(input = {}) {
  assertNoProhibitedPiiInput(input);

  const {
    hasLoanClosureLetter = false,
    hasFinancierNoc = false,
    hasSignedForm35 = false,
    parivahanApplicationSubmitted = false,
    rule81FeePaid = false,
    rtoCounterSubmittedOrFacelessCompleted = false,
    rtoPortalShowsApproved = false,
    officialVahanOrParivahanConfirmed = false,
    updatedRcOrOfficialRecordVerified = false,
    financierEntryClearedOnOfficialRecord = false,
    officialVerificationSource = '',
    officialVerificationDate = '',
    claimHypothecationRemoved = false,
  } = input;

  const hasClosureDocuments = Boolean(hasLoanClosureLetter || hasFinancierNoc || hasSignedForm35);
  const hasFilingActivity = Boolean(
    parivahanApplicationSubmitted || rule81FeePaid || rtoCounterSubmittedOrFacelessCompleted
  );

  const cleanSource = redactSensitiveText(officialVerificationSource);
  const validVerificationDate = Boolean(parseIsoDateUtc(officialVerificationDate));

  const officialConfirmationComplete = Boolean(
    officialVahanOrParivahanConfirmed &&
      updatedRcOrOfficialRecordVerified &&
      financierEntryClearedOnOfficialRecord &&
      cleanSource.length >= 3 &&
      validVerificationDate
  );

  let recordStatus = HYPOTHECATION_RECORD_STATUSES.ACTIVE_OR_UNVERIFIED;
  let lifecycleStage = LIFECYCLE_STAGES.ACTIVE_LOAN_OR_UNVERIFIED;
  const pendingPrerequisites = [];

  if (officialConfirmationComplete) {
    recordStatus = HYPOTHECATION_RECORD_STATUSES.CONFIRMED_REMOVED_BY_OFFICIAL_RECORD;
    lifecycleStage = LIFECYCLE_STAGES.RC_RECORD_OFFICIALLY_CONFIRMED_CLEAR;
  } else if (rtoPortalShowsApproved) {
    recordStatus = HYPOTHECATION_RECORD_STATUSES.RTO_APPROVED_AWAITING_OFFICIAL_RC_CONFIRMATION;
    lifecycleStage = LIFECYCLE_STAGES.RTO_APPROVED_AWAITING_RC_CONFIRMATION;
  } else if (hasClosureDocuments || hasFilingActivity) {
    recordStatus = HYPOTHECATION_RECORD_STATUSES.LOAN_CLOSED_RTO_PENDING;
    lifecycleStage = hasFilingActivity
      ? LIFECYCLE_STAGES.PARIVAHAN_OR_RTO_FILING_PENDING_APPROVAL
      : LIFECYCLE_STAGES.LOAN_CLOSED_WITH_FINANCIER_ONLY;
  }

  if (!hasLoanClosureLetter) pendingPrerequisites.push('Obtain Loan Closure / Zero-Balance Letter');
  if (!hasFinancierNoc) pendingPrerequisites.push('Obtain Financier NOC');
  if (!hasSignedForm35) pendingPrerequisites.push('Obtain signed & stamped Form 35 (CMVR Rule 61)');
  if (!parivahanApplicationSubmitted) {
    pendingPrerequisites.push('Submit Termination of Hypothecation (HPA) on Parivahan Vahan 4.0');
  }
  if (!rule81FeePaid) pendingPrerequisites.push('Pay CMVR Rule 81 fee on Vahan');
  if (!rtoCounterSubmittedOrFacelessCompleted) {
    pendingPrerequisites.push('Complete State RTO physical submission or faceless e-KYC');
  }
  if (!officialVahanOrParivahanConfirmed) {
    pendingPrerequisites.push('Confirm RTO approval & clearance on official Vahan/Parivahan record');
  }
  if (!updatedRcOrOfficialRecordVerified) {
    pendingPrerequisites.push('Verify freshly issued RC or refreshed DigiLocker/mParivahan RC');
  }
  if (!financierEntryClearedOnOfficialRecord) {
    pendingPrerequisites.push('Verify financier/HP endorsement is absent on the official RC record');
  }
  if (!cleanSource || cleanSource.length < 3) {
    pendingPrerequisites.push('Record the official verification source (e.g., Vahan / DigiLocker / Updated RC)');
  }
  if (!validVerificationDate) {
    pendingPrerequisites.push('Record the YYYY-MM-DD date of official RC verification');
  }

  const hypothecationRemoved =
    recordStatus === HYPOTHECATION_RECORD_STATUSES.CONFIRMED_REMOVED_BY_OFFICIAL_RECORD;
  const prematureClaimBlocked = Boolean(claimHypothecationRemoved && !hypothecationRemoved);

  return {
    recordStatus,
    lifecycleStage,
    hypothecationRemoved,
    canClaimHypothecationRemoved: hypothecationRemoved,
    prematureClaimBlocked,
    isLoanClosedOnly:
      hasClosureDocuments && !hasFilingActivity && !officialConfirmationComplete,
    pendingPrerequisites,
    distinctionNotice: LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE,
    officialConfirmationNotice: NEVER_CLAIM_REMOVED_DISCLAIMER,
    summary: hypothecationRemoved
      ? `Confirmed removed in official RC records (${cleanSource}, verified on ${officialVerificationDate}).`
      : prematureClaimBlocked
        ? 'Premature removal claim blocked: loan closure, NOC, Form 35, or Parivahan submission alone does NOT remove hypothecation until official Vahan/RTO/RC records confirm it.'
        : 'Hypothecation is NOT confirmed removed yet. Complete remaining Parivahan/RTO steps and verify the updated official RC record.',
  };
}

/**
 * Generates deterministic follow-up milestones anchored to loan closure, NOC issue,
 * and Parivahan filing dates.
 */
export function buildFollowUpMilestones({
  loanClosureDate = '',
  nocIssueDate = '',
  parivahanSubmissionDate = '',
} = {}) {
  const milestones = [];

  if (parseIsoDateUtc(loanClosureDate)) {
    milestones.push(
      {
        id: 'financier_noc_reminder_day15',
        anchor: 'loanClosureDate',
        dueDate: addDaysIso(loanClosureDate, 15),
        title: 'Day 15 Follow-Up with Financier for NOC & Signed Form 35',
        action:
          'Follow up in writing with the lending branch/servicing centre if Loan Closure Letter, NOC, or Form 35 is still pending.',
      },
      {
        id: 'rbi_30_day_release_deadline',
        anchor: 'loanClosureDate',
        dueDate: addDaysIso(loanClosureDate, RBI_DOC_RELEASE_TAT_DAYS),
        title: 'Day 30 RBI Release Deadline & Internal Grievance Escalation',
        action:
          'Under RBI/2023-24/60, regulated lenders must release NOC/security documents within 30 days of full repayment. File a formal grievance with the bank PNO (and RBI CMS after 30 days if unresolved).',
      }
    );
  }

  if (parseIsoDateUtc(nocIssueDate)) {
    milestones.push(
      {
        id: 'noc_day60_urgency_check',
        anchor: 'nocIssueDate',
        dueDate: addDaysIso(nocIssueDate, 60),
        title: 'Day 60 NOC Expiry Warning (Submit to RTO Before Day 90)',
        action:
          'Ensure Parivahan filing and any required physical RTO counter submission are completed before the typical 90-day NOC window lapses.',
      },
      {
        id: 'noc_day90_expiry_date',
        anchor: 'nocIssueDate',
        dueDate: addDaysIso(nocIssueDate, TYPICAL_NOC_VALIDITY_DAYS),
        title: 'Day 90 Typical Financier NOC Validity Cutoff',
        action:
          'If RTO submission has not happened by this date, request a revalidated NOC and fresh Form 35 from the financier.',
      }
    );
  }

  if (parseIsoDateUtc(parivahanSubmissionDate)) {
    milestones.push(
      {
        id: 'vahan_status_check_day7',
        anchor: 'parivahanSubmissionDate',
        dueDate: addDaysIso(parivahanSubmissionDate, 7),
        title: 'Day 7 Vahan Application Status & Defect Check',
        action:
          'Check Vahan application status for any pending RTO document verification, fee reconciliation, or physical submission hold.',
      },
      {
        id: 'rto_approval_and_rc_check_day21',
        anchor: 'parivahanSubmissionDate',
        dueDate: addDaysIso(parivahanSubmissionDate, 21),
        title: 'Day 21 RTO Approval & DigiLocker / mParivahan RC Verification',
        action:
          'Verify whether RTO approval is recorded in Vahan and pull/refresh DigiLocker or mParivahan RC to inspect whether the hypothecation entry is cleared.',
      },
      {
        id: 'rto_escalation_day30',
        anchor: 'parivahanSubmissionDate',
        dueDate: addDaysIso(parivahanSubmissionDate, 30),
        title: 'Day 30 State Transport / RTPS Follow-Up if Still Pending',
        action:
          'Escalate through the State Transport grievance portal or RTPS service window with your Vahan Application Number and Rule 81 receipt.',
      }
    );
  }

  return milestones;
}

/**
 * Evaluates checklist readiness by stage and identifies missing mandatory items.
 */
export function evaluateChecklistReadiness(itemStates = {}) {
  const safeStates = itemStates && typeof itemStates === 'object' ? itemStates : {};
  const items = DOCUMENT_CHECKLIST.map((item) => ({
    ...item,
    completed: Boolean(safeStates[item.id]),
  }));

  const requiredItems = items.filter((i) => i.required);
  const completedRequired = requiredItems.filter((i) => i.completed);
  const missingRequired = requiredItems.filter((i) => !i.completed);

  return {
    totalCount: items.length,
    requiredCount: requiredItems.length,
    completedRequiredCount: completedRequired.length,
    readyForOfficialConfirmation: missingRequired.length === 0,
    missingRequiredItems: missingRequired,
    items,
  };
}

/**
 * Creates a default local-only follow-up tracker object.
 */
export function createDefaultHypothecationTracker({
  jurisdiction = JURISDICTIONS.OTHER_STATE_UT,
  vehicleLabel = '[FILL OFFLINE: Vehicle Nickname]',
} = {}) {
  const normalizedJurisdiction = Object.values(JURISDICTIONS).includes(jurisdiction)
    ? jurisdiction
    : JURISDICTIONS.OTHER_STATE_UT;

  return {
    jurisdiction: normalizedJurisdiction,
    vehicleLabel: redactSensitiveText(vehicleLabel) || '[FILL OFFLINE: Vehicle Nickname]',
    status: TRACKER_STATUSES.LOAN_CLOSED_AWAITING_NOC_FORM35,
    itemStates: {},
    milestonesInput: {
      loanClosureDate: '',
      nocIssueDate: '',
      parivahanSubmissionDate: '',
    },
    officialVerification: {
      officialVahanOrParivahanConfirmed: false,
      updatedRcOrOfficialRecordVerified: false,
      financierEntryClearedOnOfficialRecord: false,
      officialVerificationSource: '',
      officialVerificationDate: '',
    },
    notes: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Loads the locally stored hypothecation follow-up tracker from browser localStorage.
 */
export function loadHypothecationTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return createDefaultHypothecationTracker();
  try {
    const raw = targetStorage.getItem(LOCAL_TRACKER_STORAGE_KEY);
    if (!raw) return createDefaultHypothecationTracker();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createDefaultHypothecationTracker();
    }
    return {
      ...createDefaultHypothecationTracker({
        jurisdiction: parsed.jurisdiction,
        vehicleLabel: parsed.vehicleLabel,
      }),
      ...parsed,
      vehicleLabel:
        redactSensitiveText(parsed.vehicleLabel || '') || '[FILL OFFLINE: Vehicle Nickname]',
      itemStates:
        parsed.itemStates && typeof parsed.itemStates === 'object' && !Array.isArray(parsed.itemStates)
          ? parsed.itemStates
          : {},
      notes: Array.isArray(parsed.notes) ? parsed.notes.slice(-MAX_STATUS_NOTES) : [],
    };
  } catch {
    return createDefaultHypothecationTracker();
  }
}

/**
 * Saves the redacted hypothecation follow-up tracker strictly to local browser storage.
 */
export function saveHypothecationTracker(tracker, storage = null) {
  assertNoProhibitedPiiInput(tracker);
  const validStatus = Object.values(TRACKER_STATUSES).includes(tracker.status)
    ? tracker.status
    : TRACKER_STATUSES.LOAN_CLOSED_AWAITING_NOC_FORM35;

  const verificationInput =
    tracker.officialVerification && typeof tracker.officialVerification === 'object'
      ? tracker.officialVerification
      : {};

  // Never allow status to be marked OFFICIAL_RC_RECORD_CONFIRMED_CLEAR unless official RC confirmation passes.
  const removalEval = evaluateHypothecationRemovalStatus({
    hasLoanClosureLetter: Boolean(tracker.itemStates?.loan_closure_statement),
    hasFinancierNoc: Boolean(tracker.itemStates?.financier_noc),
    hasSignedForm35: Boolean(tracker.itemStates?.form_35_signed_stamped),
    parivahanApplicationSubmitted: Boolean(tracker.itemStates?.parivahan_receipt_rule81),
    rule81FeePaid: Boolean(tracker.itemStates?.parivahan_receipt_rule81),
    rtoCounterSubmittedOrFacelessCompleted:
      validStatus === TRACKER_STATUSES.RTO_PHYSICAL_SUBMISSION_OR_VERIFICATION ||
      validStatus === TRACKER_STATUSES.RTO_APPROVED_AWAITING_RC_DISPATCH ||
      validStatus === TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR,
    rtoPortalShowsApproved:
      validStatus === TRACKER_STATUSES.RTO_APPROVED_AWAITING_RC_DISPATCH ||
      validStatus === TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR,
    ...verificationInput,
  });

  const enforcedStatus =
    validStatus === TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR &&
    !removalEval.hypothecationRemoved
      ? TRACKER_STATUSES.RTO_APPROVED_AWAITING_RC_DISPATCH
      : validStatus;

  const sanitizedTracker = {
    ...createDefaultHypothecationTracker({
      jurisdiction: tracker.jurisdiction,
      vehicleLabel: tracker.vehicleLabel,
    }),
    ...tracker,
    status: enforcedStatus,
    vehicleLabel:
      redactSensitiveText(tracker.vehicleLabel || '') || '[FILL OFFLINE: Vehicle Nickname]',
    notes: Array.isArray(tracker.notes)
      ? tracker.notes.slice(-MAX_STATUS_NOTES).map((n) => ({
          id: String(n.id || ''),
          status: Object.values(TRACKER_STATUSES).includes(n.status)
            ? n.status
            : enforcedStatus,
          text: redactSensitiveText(n.text || ''),
          createdAt: String(n.createdAt || new Date().toISOString()),
        }))
      : [],
    updatedAt: new Date().toISOString(),
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(sanitizedTracker));
  }
  return sanitizedTracker;
}

/**
 * Updates a single checklist item in the local follow-up tracker.
 */
export function updateChecklistItem(tracker, itemId, completed, storage = null) {
  const knownItem = DOCUMENT_CHECKLIST.some((item) => item.id === itemId);
  if (!knownItem) {
    throw new Error(`Unknown checklist item ID: "${itemId}".`);
  }
  const current = tracker && typeof tracker === 'object' ? tracker : createDefaultHypothecationTracker();
  const next = {
    ...current,
    itemStates: {
      ...(current.itemStates || {}),
      [itemId]: Boolean(completed),
    },
  };
  return saveHypothecationTracker(next, storage);
}

/**
 * Appends a redacted follow-up status note to the local tracker.
 */
export function addTrackerFollowUpNote(tracker, { status, text } = {}, storage = null) {
  const current = tracker && typeof tracker === 'object' ? tracker : createDefaultHypothecationTracker();
  const cleanText = redactSensitiveText(text);
  if (!cleanText) {
    throw new Error('Follow-up note text cannot be empty.');
  }

  const nextStatus = Object.values(TRACKER_STATUSES).includes(status) ? status : current.status;
  const existingNotes = Array.isArray(current.notes) ? current.notes : [];
  const nextNotes = [
    ...existingNotes,
    {
      id: `note_${existingNotes.length + 1}`,
      status: nextStatus,
      text: cleanText,
      createdAt: new Date().toISOString(),
    },
  ].slice(-MAX_STATUS_NOTES);

  return saveHypothecationTracker(
    {
      ...current,
      status: nextStatus,
      notes: nextNotes,
    },
    storage
  );
}

/**
 * Clears the locally stored hypothecation tracker.
 */
export function clearHypothecationTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.removeItem(LOCAL_TRACKER_STORAGE_KEY);
  }
}

/**
 * Builds an XSS-safe printable HTML preparation guide & follow-up packet with
 * [FILL OFFLINE] placeholders for vehicle and loan identifiers.
 */
export function buildPrintableHypothecationGuideHtml(tracker = {}) {
  const guide = getStateRtoProcessGuide(tracker.jurisdiction || JURISDICTIONS.OTHER_STATE_UT);
  const itemStates =
    tracker.itemStates && typeof tracker.itemStates === 'object' ? tracker.itemStates : {};
  const vehicleLabel = redactSensitiveText(
    tracker.vehicleLabel || '[FILL OFFLINE: Vehicle Nickname]'
  );

  const checklistHtml = DOCUMENT_CHECKLIST.map((item) => {
    const mark = itemStates[item.id] ? '[COLLECTED]' : '[PENDING]';
    const reqTag = item.required ? 'Required' : 'Conditional';
    return `<li><strong>${escapeHtml(mark)}</strong> (${escapeHtml(reqTag)}) ${escapeHtml(
      item.label
    )} — <em>${escapeHtml(item.note)}</em></li>`;
  }).join('');

  const stepsHtml = PARIVAHAN_RTO_STEPS.map(
    (step) =>
      `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
        step.actionSummary
      )}</li>`
  ).join('');

  const milestones = buildFollowUpMilestones(tracker.milestonesInput || {});
  const milestonesHtml = milestones.length
    ? `<ul>${milestones
        .map(
          (m) =>
            `<li><strong>${escapeHtml(m.dueDate)} — ${escapeHtml(m.title)}:</strong> ${escapeHtml(
              m.action
            )}</li>`
        )
        .join('')}</ul>`
    : '<p>Enter loan closure, NOC issue, or Parivahan filing dates (YYYY-MM-DD) to generate reminder dates.</p>';

  const notesHtml =
    Array.isArray(tracker.notes) && tracker.notes.length
      ? `<ul>${tracker.notes
          .map(
            (n) =>
              `<li><strong>${escapeHtml(n.status)}</strong> (${escapeHtml(n.createdAt)}): ${escapeHtml(
                redactSensitiveText(n.text)
              )}</li>`
          )
          .join('')}</ul>`
      : '<p>No follow-up notes recorded yet.</p>';

  const sourcesHtml = OFFICIAL_SOURCES.map(
    (src) =>
      `<li><strong>${escapeHtml(src.name)}</strong> (${escapeHtml(src.statutoryRef)}): ${escapeHtml(
        src.officialUrl
      )}</li>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3368_METADATA.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.5; max-width: 840px; margin: 24px auto; padding: 0 16px; color: #111827; }
    .notice { border: 1px solid #d97706; background: #fffbeb; padding: 12px; margin: 12px 0; border-radius: 6px; }
    .offline-box { border: 1px dashed #6b7280; padding: 12px; margin: 12px 0; }
    h1, h2 { color: #0f172a; }
  </style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3368_METADATA.title)}</h1>
  <p><strong>Jurisdiction:</strong> ${escapeHtml(
    guide.stateProfile.label
  )} | <strong>Vehicle Label:</strong> ${escapeHtml(vehicleLabel)} | <strong>Tracker Status:</strong> ${escapeHtml(
    tracker.status || TRACKER_STATUSES.LOAN_CLOSED_AWAITING_NOC_FORM35
  )}</p>

  <div class="notice">
    <strong>Official RC Verification Rule:</strong> ${escapeHtml(NEVER_CLAIM_REMOVED_DISCLAIMER)}
  </div>
  <div class="notice">
    <strong>Loan Closure vs. RC Update:</strong> ${escapeHtml(LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE)}
  </div>
  <div class="notice">
    <strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_AND_OFFLINE_NOTICE)}
  </div>

  <div class="offline-box">
    <h2>Offline Vehicle &amp; Financier Details (Fill on Paper Only)</h2>
    <p>Registered Owner Name: [FILL OFFLINE]</p>
    <p>Vehicle Registration Number: [FILL OFFLINE]</p>
    <p>Last 5 Characters of Chassis Number (for Vahan login): [FILL OFFLINE]</p>
    <p>Financier / Bank / NBFC Name &amp; Loan Account Reference: [FILL OFFLINE]</p>
    <p>Parivahan Application Number &amp; Rule 81 Receipt No.: [FILL OFFLINE]</p>
  </div>

  <h2>Financier NOC &amp; Form 35 (CMVR Rule 61)</h2>
  <p>${escapeHtml(FINANCIER_NOC_AND_FORM35_GUIDE.financierNocExplanation)}</p>
  <p><strong>Form 35 Rule:</strong> ${escapeHtml(FINANCIER_NOC_AND_FORM35_GUIDE.copiesRequired)}</p>

  <h2>Parivahan / State RTO Process</h2>
  <p><strong>State Portal:</strong> ${escapeHtml(guide.stateProfile.portalUrl)} | <strong>Vahan:</strong> ${escapeHtml(
    guide.stateProfile.vahanUrl
  )}</p>
  <p>${escapeHtml(guide.stateProfile.processNote)}</p>
  <ol>${stepsHtml}</ol>

  <h2>Document Checklist</h2>
  <ul>${checklistHtml}</ul>

  <h2>Follow-Up Milestones</h2>
  ${milestonesHtml}

  <h2>Follow-Up Notes</h2>
  ${notesHtml}

  <h2>Verified Official Sources</h2>
  <ul>${sourcesHtml}</ul>
</body>
</html>`;
}

/**
 * Returns the complete structured overview for Issue #3368.
 */
export function getVehicleHypothecationGuideOverview({
  jurisdiction = JURISDICTIONS.OTHER_STATE_UT,
  tracker = null,
} = {}) {
  const guide = getStateRtoProcessGuide(jurisdiction);
  const activeTracker = tracker || createDefaultHypothecationTracker({ jurisdiction });
  return {
    metadata: ISSUE_3368_METADATA,
    guide,
    checklistReadiness: evaluateChecklistReadiness(activeTracker.itemStates),
    removalEvaluation: evaluateHypothecationRemovalStatus({
      hasLoanClosureLetter: Boolean(activeTracker.itemStates?.loan_closure_statement),
      hasFinancierNoc: Boolean(activeTracker.itemStates?.financier_noc),
      hasSignedForm35: Boolean(activeTracker.itemStates?.form_35_signed_stamped),
      parivahanApplicationSubmitted: Boolean(activeTracker.itemStates?.parivahan_receipt_rule81),
      rule81FeePaid: Boolean(activeTracker.itemStates?.parivahan_receipt_rule81),
      ...(activeTracker.officialVerification || {}),
    }),
    sourceFreshness: checkOfficialSourceFreshness(),
    milestones: buildFollowUpMilestones(activeTracker.milestonesInput || {}),
  };
}

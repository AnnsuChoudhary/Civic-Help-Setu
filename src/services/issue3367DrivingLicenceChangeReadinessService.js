/**
 * issue3367DrivingLicenceChangeReadinessService.js
 *
 * Issue #3367: Driving Licence Address and Name Change Document Readiness Assistant.
 *
 * Provides a focused document-readiness checklist and workflow guide for
 * updating address or name details on an EXISTING Driving Licence (or obtaining
 * a Duplicate DL) via MoRTH Sarathi Parivahan and State RTOs — explicitly
 * distinct from new Learner's Licence (LL) or new Permanent Driving Licence
 * application guidance.
 *
 * Acceptance Criteria Covered:
 * 1. Links to official Sarathi Parivahan and State RTO requirements.
 * 2. Separates address update, name correction/change, and duplicate licence workflows.
 * 3. Explains supporting document categories and Sarathi/RTO appointment steps.
 * 4. Strictly prevents collecting driving licence numbers or identity documents
 *    in analytics events or local readiness telemetry.
 */

export const ISSUE_3367_METADATA = Object.freeze({
  issueNumber: 3367,
  title: 'Driving Licence Address and Name Change Document Readiness Assistant',
  domain: 'transport-existing-dl-updates',
  statutoryBasis:
    'Section 49 of the Motor Vehicles Act, 1988; Rules 26 and 32 of the Central Motor Vehicles Rules (CMVR), 1989',
  lastVerified: '2026-12-17',
  distinctFromNewLicenceGuidance: true,
  collectsLicenceNumbersInAnalytics: false,
  collectsIdentityDocumentsInAnalytics: false,
  localOnlyPreparation: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const ADDRESS_CHANGE_INTIMATION_DEADLINE_DAYS = 30;
export const LOCAL_READINESS_STORAGE_KEY = 'civic_dl_change_readiness_v1';
export const LOCAL_ANALYTICS_STORAGE_KEY = 'civic_dl_change_readiness_analytics_v1';

export const EXISTING_DL_SCOPE_NOTICE =
  'This assistant is strictly for holders of an EXISTING valid (or recently expired) Driving Licence applying under "Services on DL" (Change of Address, Change of Name, or Duplicate DL). It is NOT for new Learner’s Licence (LL) applications, 30-day LL practice windows, or Automated Driving Test Track (ADTT) driving tests.';

export const PRIVACY_AND_ANALYTICS_NOTICE =
  'Privacy-first readiness assistant: Do NOT enter Driving Licence numbers, Aadhaar/PAN/Passport numbers, dates of birth, or upload identity document files here. Analytics strictly records coarse workflow and readiness counts only and blocks any licence number or identity document data.';

export const DL_WORKFLOW_TYPES = Object.freeze({
  ADDRESS_UPDATE: 'address_update',
  NAME_CORRECTION: 'name_correction',
  DUPLICATE_LICENCE: 'duplicate_licence',
});

export const DOCUMENT_CATEGORIES = Object.freeze({
  IDENTITY_AND_EXISTING_DL: 'identity_and_existing_dl',
  ADDRESS_PROOF: 'address_proof',
  NAME_CHANGE_LEGAL_PROOF: 'name_change_legal_proof',
  LOSS_OR_DAMAGE_PROOF: 'loss_or_damage_proof',
  FEE_AND_FORM_PROOF: 'fee_and_form_proof',
});

export const STATE_RTO_MODES = Object.freeze({
  FACELESS_AADHAAR_ELIGIBLE: 'faceless_aadhaar_eligible',
  HYBRID_SCRUTINY_OR_BIOMETRIC: 'hybrid_scrutiny_or_biometric',
  COUNTER_VERIFICATION_REQUIRED: 'counter_verification_required',
});

export const STATE_CODES = Object.freeze({
  DELHI: 'delhi',
  MAHARASHTRA: 'maharashtra',
  KARNATAKA: 'karnataka',
  UTTAR_PRADESH: 'uttar_pradesh',
  TAMIL_NADU: 'tamil_nadu',
  OTHER_STATE_UT: 'other_state_ut',
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'sarathi-parivahan',
    name: 'Sarathi Parivahan — MoRTH Driving Licence Services',
    authority: 'Ministry of Road Transport and Highways (MoRTH), Government of India',
    officialUrl: 'https://sarathi.parivahan.gov.in',
    statutoryRef: 'Services on DL — Change of Address, Change of Name, Duplicate DL, Slot Booking',
    scope:
      'Primary national portal for selecting State/RTO, authenticating existing DL, uploading documents, paying CMVR Rule 32 fees, and booking RTO scrutiny slots.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'parivahan-dl-overview',
    name: 'Parivahan Sewa — Driving Licence Related Services',
    authority: 'Ministry of Road Transport and Highways (MoRTH)',
    officialUrl: 'https://parivahan.gov.in',
    statutoryRef: 'Central Motor Vehicles Rules, 1989 (Rules 26 & 32)',
    scope:
      'Official MoRTH portal publishing DL service eligibility, contactless/faceless Aadhaar guidelines, and application status links.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'morth-statutory-rules',
    name: 'MoRTH — Motor Vehicles Act & CMVR Notifications',
    authority: 'Ministry of Road Transport and Highways (MoRTH)',
    officialUrl: 'https://morth.nic.in',
    statutoryRef: 'MV Act 1988 Section 49; CMVR 1989 Rule 32 Fee Schedule & Aadhaar Contactless Notifications',
    scope:
      'Publishes statutory notifications on contactless DL services, acceptable address/identity proofs, and standard service fees.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-code-mv-act',
    name: 'India Code — Motor Vehicles Act, 1988 (Section 49)',
    authority: 'Ministry of Law and Justice, Government of India',
    officialUrl: 'https://www.indiacode.nic.in',
    statutoryRef: 'Section 49 — Intimation of Change of Address by Driving Licence Holder within 30 Days',
    scope:
      'Authoritative statutory mandate requiring DL holders to notify the licensing authority within 30 days of changing residence or place of business.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'digilocker-dl',
    name: 'DigiLocker — Digital Driving Licence Verification',
    authority: 'Ministry of Electronics & Information Technology (MeitY) / MoRTH',
    officialUrl: 'https://www.digilocker.gov.in',
    statutoryRef: 'MV Act / IT Act Electronic Record Equivalence',
    scope:
      'Allows DL holders to fetch and verify updated Driving Licence address or name details synced from Sarathi after RTO approval.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const STATE_RTO_PROFILES = Object.freeze({
  [STATE_CODES.DELHI]: Object.freeze({
    stateCode: STATE_CODES.DELHI,
    label: 'Delhi (GNCTD Transport Department)',
    portalName: 'Delhi Transport Department — Faceless Sarathi Services',
    portalUrl: 'https://transport.delhi.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    nameCorrectionMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    duplicateDlMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    rtoRequirements: Object.freeze([
      'Address update and Duplicate DL (with e-Lost report) qualify for contactless faceless approval when authenticated via Aadhaar e-KYC OTP.',
      'Name correction/change requires uploading Gazette/marriage/affidavit proof and often triggers zonal MLO scrutiny or biometric/signature verification.',
      'If DL details do not match Aadhaar or mobile number is unlinked, book a zonal MLO appointment slot on Sarathi.',
    ]),
    appointmentNote:
      'No RTO visit required for clean Aadhaar e-KYC faceless cases; otherwise book a "DL Services Scrutiny" slot for your Delhi zonal MLO.',
  }),
  [STATE_CODES.MAHARASHTRA]: Object.freeze({
    stateCode: STATE_CODES.MAHARASHTRA,
    label: 'Maharashtra (Motor Vehicles Department)',
    portalName: 'Maharashtra Motor Vehicles Department / Sarathi',
    portalUrl: 'https://transport.maharashtra.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    nameCorrectionMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    duplicateDlMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    rtoRequirements: Object.freeze([
      'Aadhaar-authenticated address change within Maharashtra can be processed online without counter visit when mobile OTP succeeds.',
      'Name correction and inter-state DL address transfers require document scrutiny and may require physical Smart Card DL submission at the jurisdictional RTO.',
      'Duplicate DL for lost cards requires Maharashtra Police online Lost Property / NCR acknowledgement alongside Sarathi fee receipt.',
    ]),
    appointmentNote:
      'Check application status on Sarathi after upload; book RTO slot only if status shows "Pending for Document Verification / Biometrics".',
  }),
  [STATE_CODES.KARNATAKA]: Object.freeze({
    stateCode: STATE_CODES.KARNATAKA,
    label: 'Karnataka (Transport Department)',
    portalName: 'Karnataka Transport Department / Sarathi',
    portalUrl: 'https://transport.karnataka.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    nameCorrectionMode: STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED,
    duplicateDlMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    rtoRequirements: Object.freeze([
      'Aadhaar e-KYC address update is enabled for Karnataka RTOs when existing DL data is digitized in Sarathi.',
      'Name change requests typically require in-person verification of original Gazette/affidavit and existing DL at the jurisdictional RTO.',
      'Older laminated/manual DLs not yet digitized require backlog entry at the issuing RTO before applying online.',
    ]),
    appointmentNote:
      'For name change or non-Aadhaar cases, book an RTO verification slot on Sarathi and carry original proofs plus self-attested copies.',
  }),
  [STATE_CODES.UTTAR_PRADESH]: Object.freeze({
    stateCode: STATE_CODES.UTTAR_PRADESH,
    label: 'Uttar Pradesh (UP Transport Department)',
    portalName: 'UP Transport Department / Sarathi',
    portalUrl: 'https://uptransport.upsdc.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    nameCorrectionMode: STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED,
    duplicateDlMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    rtoRequirements: Object.freeze([
      'Aadhaar-based contactless DL address change and duplicate DL are supported on Sarathi for digitized UP DLs.',
      'Name correction and non-Aadhaar address changes require ARTO/RTO counter verification with original documents and fee receipt.',
      'Some ARTO offices require submitting the old physical DL or a self-addressed stamped/speed-post cover when Smart Card reprint is issued.',
    ]),
    appointmentNote:
      'Print the Sarathi Form/Application Receipt and book an ARTO slot if contactless e-KYC is not opted or flagged for scrutiny.',
  }),
  [STATE_CODES.TAMIL_NADU]: Object.freeze({
    stateCode: STATE_CODES.TAMIL_NADU,
    label: 'Tamil Nadu (Transport Department — TNSTA)',
    portalName: 'Tamil Nadu State Transport Authority / Sarathi',
    portalUrl: 'https://tnsta.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE,
    nameCorrectionMode: STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED,
    duplicateDlMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    rtoRequirements: Object.freeze([
      'Address updates supported via Sarathi with Aadhaar OTP or uploaded address proofs.',
      'Name change and duplicate DL applications frequently require RTO verification of original Gazette/affidavit or Police Non-Traceable/Lost Certificate.',
      'Ensure DL validity is active; if expired over 1 year, combine with Renewal of DL rather than standalone update.',
    ]),
    appointmentNote:
      'Verify on Sarathi whether your TN RTO requires an in-person slot for photo/signature capture and physical DL surrender.',
  }),
  [STATE_CODES.OTHER_STATE_UT]: Object.freeze({
    stateCode: STATE_CODES.OTHER_STATE_UT,
    label: 'Other State / Union Territory RTO (Sarathi National Workflow)',
    portalName: 'Sarathi Parivahan State Transport Portal',
    portalUrl: 'https://parivahan.gov.in',
    sarathiUrl: 'https://sarathi.parivahan.gov.in',
    addressUpdateMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    nameCorrectionMode: STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED,
    duplicateDlMode: STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC,
    rtoRequirements: Object.freeze([
      'Select your current State and target RTO on sarathi.parivahan.gov.in under "Services on DL".',
      'Contactless Aadhaar e-KYC waives counter visits only in states/services marked faceless on Sarathi; name change almost always requires RTO verification.',
      'Inter-state address updates may require verification with the original issuing RTO if legacy records are incomplete.',
    ]),
    appointmentNote:
      'Check your Sarathi acknowledgement slip for whether the application is marked "Faceless / No RTO Visit Required" or requires slot booking.',
  }),
});

export const EXISTING_DL_VS_NEW_LICENCE_DISTINCTIONS = Object.freeze([
  Object.freeze({
    aspect: 'Sarathi Portal Entry Point',
    existingDlUpdate: 'Services on DL -> Change of Address / Change of Name / Issue of Duplicate DL',
    newLicenceApplication: 'Apply for Learner Licence (LL) -> Wait 30 days -> Apply for New Driving Licence (DL)',
  }),
  Object.freeze({
    aspect: 'Driving Skill Test / ADTT',
    existingDlUpdate: 'Not required for address update, name correction, or duplicate DL while licence is valid.',
    newLicenceApplication: 'Mandatory LL online/RTO knowledge test and physical ADTT driving test.',
  }),
  Object.freeze({
    aspect: 'Core Statutory Basis',
    existingDlUpdate: 'MV Act Section 49 (30-day address intimation), CMVR Rule 26 (Duplicate DL), CMVR Rule 32 (Fee)',
    newLicenceApplication: 'MV Act Sections 8–9 & CMVR Rules 10–15 (LL eligibility, 30-day practice window, driving test)',
  }),
  Object.freeze({
    aspect: 'Primary Document Focus',
    existingDlUpdate: 'Existing DL verification + proof of new address, legal name change chain, or loss/damage record.',
    newLicenceApplication: 'Age proof, first-time residence proof, Form 1/1A medical declaration, and LL certificate.',
  }),
]);

export const DOCUMENT_CATEGORY_GUIDES = Object.freeze([
  Object.freeze({
    category: DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
    title: '1. Existing Driving Licence & Core Identity Proof',
    appliesTo: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    purpose: 'Establishes that you hold an active digitized DL record and confirms identity/biometric match.',
    acceptedDocuments: Object.freeze([
      'Existing Smart Card / Physical Driving Licence (front and back scan; surrender original if RTO requires reprint)',
      'DigiLocker / mParivahan DL record reference (for online verification if card is damaged or lost)',
      'Aadhaar Card (for Aadhaar e-KYC OTP contactless route) or Passport / PAN / Voter ID (for non-Aadhaar route)',
    ]),
    commonPitfall:
      'Applying as a new licence instead of "Services on DL", or trying to update an un-digitized pre-2010 booklet DL without RTO backlog entry.',
  }),
  Object.freeze({
    category: DOCUMENT_CATEGORIES.ADDRESS_PROOF,
    title: '2. Supporting Address Proof (New Residence)',
    appliesTo: Object.freeze([DL_WORKFLOW_TYPES.ADDRESS_UPDATE]),
    purpose: 'Supports statutory address intimation under Section 49 of the Motor Vehicles Act, 1988.',
    acceptedDocuments: Object.freeze([
      'Updated Aadhaar Card (enables instant e-KYC in faceless states when mobile OTP matches)',
      'Valid Indian Passport or updated Voter ID (EPIC) showing the new address',
      'Registered Rent / Lease Agreement or Government Quarters Allotment Letter',
      'Recent Electricity, Water, Piped Gas, or Postpaid Telephone/Broadband Bill (typically within last 3 months) or Bank Passbook/Statement',
    ]),
    commonPitfall:
      'Uploading an unregistered plain-paper rent agreement or a utility bill in a family member’s name without relationship/owner NOC proof.',
  }),
  Object.freeze({
    category: DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF,
    title: '3. Legal Name Change or Clerical Correction Proof',
    appliesTo: Object.freeze([DL_WORKFLOW_TYPES.NAME_CORRECTION]),
    purpose: 'Provides an unbroken legal link between the old name printed on the DL and the corrected/new name.',
    acceptedDocuments: Object.freeze([
      'Official Gazette Notification (State or Central Gazette) for full/first/surname legal name change',
      'Notarized Name-Change Affidavit stating old name, new name, and existing DL reference',
      'Newspaper publication clippings (typically two local dailies, where required by state RTO)',
      'Official Marriage Certificate (for post-marriage surname/name update) + updated Aadhaar/Passport',
      'Class 10 / Birth Certificate / Passport (when correcting an obvious RTO spelling typo rather than adopting a new name)',
    ]),
    commonPitfall:
      'Submitting only an updated Aadhaar/PAN without a Gazette notification, Marriage Certificate, or notarized affidavit linking the old and new names.',
  }),
  Object.freeze({
    category: DOCUMENT_CATEGORIES.LOSS_OR_DAMAGE_PROOF,
    title: '4. Loss, Theft, or Physical Damage Proof (Duplicate DL)',
    appliesTo: Object.freeze([DL_WORKFLOW_TYPES.DUPLICATE_LICENCE]),
    purpose: 'Satisfies CMVR Rule 26 safeguard so duplicate Smart Cards are issued only for genuinely lost, stolen, or unreadable licences.',
    acceptedDocuments: Object.freeze([
      'Police FIR / e-Lost Report / Non-Cognizable (NC) Report mentioning loss of Driving Licence (for lost or stolen DL)',
      'Self-declaration / Indemnity Affidavit confirming DL is lost and not impounded/suspended by traffic police or court',
      'Original torn, faded, chipped, or mutilated physical Driving Licence (for defaced/damaged DL replacement)',
    ]),
    commonPitfall:
      'Applying for Duplicate DL while the original DL was seized/suspended under an e-Challan or court order, or omitting the Police e-Lost reference.',
  }),
  Object.freeze({
    category: DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    title: '5. Sarathi Application Form, Fee Receipt & Appointment Slip',
    appliesTo: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    purpose: 'Confirms CMVR Rule 32 fee payment and tracks RTO scrutiny or dispatch.',
    acceptedDocuments: Object.freeze([
      'Downloaded Sarathi Application Form / Acknowledgement Slip showing Application Number',
      'CMVR Rule 32 Online Fee Payment Receipt (service fee + Smart Card / Form 7 fee + postal dispatch fee where applicable)',
      'Booked Sarathi RTO Appointment / Slot Slip (required only when faceless processing does not apply)',
      'Passport-size photographs & signature scan (if requested during upload or non-Aadhaar biometric capture)',
    ]),
    commonPitfall:
      'Leaving the Sarathi portal after fee payment without checking whether document upload, e-Sign, or RTO slot booking is still pending.',
  }),
]);

export const WORKFLOW_DEFINITIONS = Object.freeze({
  [DL_WORKFLOW_TYPES.ADDRESS_UPDATE]: Object.freeze({
    workflowType: DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
    title: 'Driving Licence Address Update (Change of Address in DL)',
    sarathiServiceLabel: 'Change of Address in DL',
    statutoryBasis: `MV Act, 1988 Section 49 (must intimate within ${ADDRESS_CHANGE_INTIMATION_DEADLINE_DAYS} days of moving) & CMVR Rule 32`,
    summary:
      'Updates the residential address on an existing Driving Licence within the same RTO, another district, or another state.',
    facelessEligibilitySummary:
      'Frequently contactless/faceless if authenticated with Aadhaar e-KYC OTP and your new address already appears on Aadhaar.',
    estimatedFeeNote: 'CMVR Rule 32 service fee + Smart Card / postal fee (varies slightly by State RTO, typically ₹200–₹400+).',
    requiredCategories: Object.freeze([
      DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
      DOCUMENT_CATEGORIES.ADDRESS_PROOF,
      DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    ]),
    distinctPitfalls: Object.freeze([
      'Update Aadhaar address BEFORE applying on Sarathi if you want contactless Aadhaar e-KYC.',
      'For inter-state moves, select the NEW State and NEW jurisdictional RTO on Sarathi; verify whether the target RTO requires physical surrender of the old card.',
      'Do not use "New DL Application"; always select "Services on DL".',
    ]),
  }),
  [DL_WORKFLOW_TYPES.NAME_CORRECTION]: Object.freeze({
    workflowType: DL_WORKFLOW_TYPES.NAME_CORRECTION,
    title: 'Driving Licence Name Correction / Legal Name Change',
    sarathiServiceLabel: 'Change of Name in DL',
    statutoryBasis: 'CMVR, 1989 (DL Endorsement / Amendment) & CMVR Rule 32 Fee Schedule',
    summary:
      'Corrects an RTO spelling mismatch or updates your legal name (e.g., post-marriage or Gazette notification) on an existing DL.',
    facelessEligibilitySummary:
      'Usually requires RTO document scrutiny and/or biometric/signature verification even in faceless-enabled states.',
    estimatedFeeNote: 'CMVR Rule 32 service fee + Smart Card reprint fee + postal charges where applicable.',
    requiredCategories: Object.freeze([
      DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
      DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF,
      DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    ]),
    distinctPitfalls: Object.freeze([
      'Clerical spelling fix (e.g., mismatched vowel vs Class 10/Passport) differs from full legal name change (Gazette + Affidavit + Newspaper).',
      'Ensure your updated Aadhaar/Passport already reflects the exact target spelling before visiting the RTO.',
      'Book an RTO slot if Sarathi shows scrutiny pending—name changes are rarely auto-approved without officer verification.',
    ]),
  }),
  [DL_WORKFLOW_TYPES.DUPLICATE_LICENCE]: Object.freeze({
    workflowType: DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    title: 'Duplicate Driving Licence (Lost, Stolen, or Damaged DL)',
    sarathiServiceLabel: 'Issue of Duplicate DL',
    statutoryBasis: 'CMVR, 1989 Rule 26 (Issue of Duplicate Driving Licence) & Rule 32 Fee',
    summary:
      'Issues a replacement Smart Card DL when an existing valid licence is lost, stolen, torn, or unreadable—distinct from updating name or address.',
    facelessEligibilitySummary:
      'Eligible for faceless processing in select states with Aadhaar e-KYC + Police e-Lost report; damaged cards require surrendering the mutilated DL at the RTO.',
    estimatedFeeNote: 'CMVR Rule 32 duplicate DL fee + Smart Card / dispatch fee.',
    requiredCategories: Object.freeze([
      DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
      DOCUMENT_CATEGORIES.LOSS_OR_DAMAGE_PROOF,
      DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    ]),
    distinctPitfalls: Object.freeze([
      'If your DL is lost AND your address changed, select BOTH "Issue of Duplicate DL" and "Change of Address in DL" together in Services on DL.',
      'A duplicate DL cannot override an active suspension, disqualification, or impounded-DL traffic challan.',
      'Keep the Police FIR / e-Lost reference number ready for upload.',
    ]),
  }),
});

export const APPOINTMENT_AND_SUBMISSION_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    stage: 'portal_selection',
    title: 'Select State & Existing DL Services on Sarathi',
    action:
      'Visit sarathi.parivahan.gov.in, choose your State (for inter-state address updates, choose your NEW state), and open "Services on DL (Renewal / Duplicate / AEDL / Change of Address / Name)". Do NOT open "Apply for Learner Licence".',
    rtoVisitNeeded: false,
  }),
  Object.freeze({
    stepNumber: 2,
    stage: 'authentication_and_workflow',
    title: 'Authenticate Existing DL & Pick Exact Workflow(s)',
    action:
      'Verify your existing DL offline before starting, pick Aadhaar e-KYC (for contactless address/duplicate where supported) or non-Aadhaar DOB flow, and tick only the required service: Change of Address, Change of Name, and/or Issue of Duplicate DL.',
    rtoVisitNeeded: false,
  }),
  Object.freeze({
    stepNumber: 3,
    stage: 'document_upload',
    title: 'Upload Supporting Documents & Photo/Signature',
    action:
      'Upload clear PDF/JPEG scans of the applicable category proofs (Address Proof, Legal Name Change chain, or Police e-Lost/damaged DL) within portal size limits and complete e-Sign if prompted.',
    rtoVisitNeeded: false,
  }),
  Object.freeze({
    stepNumber: 4,
    stage: 'fee_payment',
    title: 'Pay Statutory CMVR Rule 32 Fee & Save Receipt',
    action:
      'Pay the applicable DL Service fee and Smart Card/postal charge online. Download and print the Application Form and Fee Payment Receipt with your Application Number.',
    rtoVisitNeeded: false,
  }),
  Object.freeze({
    stepNumber: 5,
    stage: 'slot_booking_and_rto_visit',
    title: 'Check Faceless Status or Book RTO Appointment Slot',
    action:
      'Check your Application Status on Sarathi. If marked Faceless / Contactless, skip RTO slot booking. Otherwise, open "Appointments -> Slot Booking for DL Services", book a date/time at the jurisdictional RTO, and carry originals + self-attested copies + fee receipt + physical DL (if not lost) 20 minutes early for document scrutiny and biometric capture.',
    rtoVisitNeeded: true,
  }),
  Object.freeze({
    stepNumber: 6,
    stage: 'post_approval_verification',
    title: 'Track RTO Approval, Smart Card Dispatch & DigiLocker Sync',
    action:
      'Track "Application Status" on Sarathi until printing/dispatch completes, then refresh your Driving Licence inside DigiLocker or mParivahan to verify the updated address or name.',
    rtoVisitNeeded: false,
  }),
]);

export const DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'existing_dl_confirmed',
    category: DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
    workflows: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    label: 'Confirmed existing digitized DL record (not applying for a new LL/DL) and active validity',
    required: true,
    note: 'If DL expired > 1 year ago, include DL Renewal alongside your update.',
  }),
  Object.freeze({
    id: 'identity_or_aadhaar_ready',
    category: DOCUMENT_CATEGORIES.IDENTITY_AND_EXISTING_DL,
    workflows: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    label: 'Aadhaar (with linked mobile for OTP) or valid Passport/PAN/Voter ID ready for verification',
    required: true,
    note: 'Keep actual ID numbers offline; never enter them into web analytics.',
  }),
  Object.freeze({
    id: 'new_address_proof_ready',
    category: DOCUMENT_CATEGORIES.ADDRESS_PROOF,
    workflows: Object.freeze([DL_WORKFLOW_TYPES.ADDRESS_UPDATE]),
    label: 'Valid new residence proof (Updated Aadhaar, Passport, Voter ID, Registered Rent Deed, or recent Utility Bill)',
    required: true,
    note: `MV Act Section 49 mandates notifying address change within ${ADDRESS_CHANGE_INTIMATION_DEADLINE_DAYS} days.`,
  }),
  Object.freeze({
    id: 'inter_state_surrender_check',
    category: DOCUMENT_CATEGORIES.ADDRESS_PROOF,
    workflows: Object.freeze([DL_WORKFLOW_TYPES.ADDRESS_UPDATE]),
    label: 'Checked target RTO rules for inter-state / inter-district transfer & physical Smart Card surrender',
    required: false,
    note: 'Recommended when moving across state borders.',
  }),
  Object.freeze({
    id: 'name_change_legal_chain_ready',
    category: DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF,
    workflows: Object.freeze([DL_WORKFLOW_TYPES.NAME_CORRECTION]),
    label: 'Legal name-change or correction proof (Gazette Notification + Affidavit + Newspaper, Marriage Certificate, or Class 10/Passport for typo)',
    required: true,
    note: 'Must link old DL name to new/corrected name unambiguously.',
  }),
  Object.freeze({
    id: 'updated_id_matches_new_name',
    category: DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF,
    workflows: Object.freeze([DL_WORKFLOW_TYPES.NAME_CORRECTION]),
    label: 'Primary photo ID (Aadhaar/Passport) already updated to exact target spelling',
    required: true,
    note: 'Prevents Sarathi e-KYC mismatch rejections during RTO scrutiny.',
  }),
  Object.freeze({
    id: 'loss_fir_or_damaged_dl_ready',
    category: DOCUMENT_CATEGORIES.LOSS_OR_DAMAGE_PROOF,
    workflows: Object.freeze([DL_WORKFLOW_TYPES.DUPLICATE_LICENCE]),
    label: 'Police FIR / e-Lost Report & Self-Declaration (if lost/stolen) OR original mutilated Smart Card DL (if damaged)',
    required: true,
    note: 'Required under CMVR Rule 26 before duplicate issuance.',
  }),
  Object.freeze({
    id: 'sarathi_upload_and_fee_receipt',
    category: DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    workflows: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    label: 'Sarathi application submitted, scanned proofs uploaded, and CMVR Rule 32 fee receipt downloaded',
    required: true,
    note: 'Save the Application Number locally/offline for tracking.',
  }),
  Object.freeze({
    id: 'rto_appointment_or_faceless_verified',
    category: DOCUMENT_CATEGORIES.FEE_AND_FORM_PROOF,
    workflows: Object.freeze([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]),
    label: 'Confirmed Faceless approval status OR booked Sarathi DL Services RTO Appointment Slot',
    required: true,
    note: 'Carry originals, self-attested copies, fee receipt, and old physical card (unless lost) to the RTO counter.',
  }),
]);

export const ALLOWLISTED_ANALYTICS_EVENTS = Object.freeze([
  'assistant_viewed',
  'workflow_selected',
  'state_rto_viewed',
  'checklist_evaluated',
  'appointment_steps_viewed',
  'checklist_exported_offline',
]);

export const PROHIBITED_ANALYTICS_FIELDS = Object.freeze([
  'dlNumber',
  'licenceNumber',
  'licenseNumber',
  'drivingLicenceNumber',
  'drivingLicenseNumber',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'passport',
  'passportNumber',
  'voterId',
  'epicNumber',
  'identityDocument',
  'documentFile',
  'documentBlob',
  'documentBase64',
  'uploadedDocument',
  'fileContent',
  'attachment',
  'dob',
  'dateOfBirth',
  'phone',
  'mobile',
  'email',
  'fullName',
  'applicantName',
  'address',
]);

const PROHIBITED_ANALYTICS_KEY_RE =
  /(?:^\s*dl\s*$|dl_?(?:no|num|number|copy|scan|card)|licen[cs]e_?(?:no|num|number|id|doc|copy|scan)|driving_?licen[cs]e|^aadhaa?r(?:_?(?:no|num|number|id|card|doc|copy|scan))?$|pan_?(?:no|num|number|card)|passport(?:_?(?:no|num|number|doc|copy|scan))?|voter_?id|epic(?:_?(?:no|num|number))?|id_?proof|identity_?doc|address_?proof_?(?:file|doc|scan)|doc(?:ument)?_?(?:file|blob|base64|scan|image|pdf|data)|uploaded_?doc|file_?content|attachment|date_?of_?birth|\bdob\b|^(?:contact_?)?(?:phone|mobile)(?:_?(?:no|num|number))?$|email|full_?name|applicant_?name|home_?address|street_?address)/i;

// Indian Driving Licence number pattern (e.g., MH12 20190012345, DL-0420110149646, RJ14/2018/0012345)
const INDIAN_DL_NUMBER_RE = /\b[A-Z]{2}[-\s/]?\d{2}[-\s/]?(?:19|20)\d{2}[-\s/]?\d{5,8}\b/i;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/i;
const PASSPORT_RE = /\b[A-PR-WYa-pr-wy][1-9]\d{6}\b/;
const DATA_URL_OR_DOC_BLOB_RE = /^data:(?:application\/pdf|image\/)/i;
const PHONE_RE = /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i;

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { regex: INDIAN_DL_NUMBER_RE, replacement: '[REDACTED-DL-NO]' },
  { regex: AADHAAR_RE, replacement: '[REDACTED-ID]' },
  { regex: PAN_RE, replacement: '[REDACTED-PAN]' },
  { regex: PHONE_RE, replacement: '[REDACTED-PHONE]' },
  { regex: EMAIL_RE, replacement: '[REDACTED-EMAIL]' },
]);

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveStorage(explicitStorage = null) {
  if (explicitStorage) return explicitStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Redacts Indian DL numbers, Aadhaar, PAN, phone numbers, and emails from free text.
 */
export function redactSensitiveDlAndIdentityText(text) {
  if (typeof text !== 'string') return '';
  let output = text;
  for (const { regex, replacement } of SENSITIVE_TEXT_PATTERNS) {
    output = output.replace(new RegExp(regex.source, `${regex.flags.replace('g', '')}g`), replacement);
  }
  return output.trim();
}

/**
 * Checks whether an object or value contains Driving Licence numbers,
 * identity document numbers, or uploaded identity document payloads.
 */
export function hasProhibitedDlOrIdentityData(input) {
  if (input === null || input === undefined) return false;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return false;
    return (
      INDIAN_DL_NUMBER_RE.test(trimmed) ||
      AADHAAR_RE.test(trimmed) ||
      PAN_RE.test(trimmed) ||
      PASSPORT_RE.test(trimmed) ||
      DATA_URL_OR_DOC_BLOB_RE.test(trimmed) ||
      PHONE_RE.test(trimmed) ||
      EMAIL_RE.test(trimmed)
    );
  }

  if (Array.isArray(input)) {
    return input.some((item) => hasProhibitedDlOrIdentityData(item));
  }

  if (typeof input === 'object') {
    if (typeof File !== 'undefined' && input instanceof File) return true;
    if (typeof Blob !== 'undefined' && input instanceof Blob) return true;

    for (const [key, value] of Object.entries(input)) {
      const hasContent =
        value !== undefined &&
        value !== null &&
        (typeof value !== 'string' || value.trim() !== '') &&
        (!Array.isArray(value) || value.length > 0);
      if (PROHIBITED_ANALYTICS_KEY_RE.test(key) && hasContent) {
        return true;
      }
      if (hasProhibitedDlOrIdentityData(value)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Verifies a URL is HTTPS and belongs to an official Indian government domain (.gov.in / .nic.in).
 */
export function isOfficialTransportUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

/**
 * Checks freshness and URL validity of official Sarathi/MoRTH/RTO sources.
 */
export function checkOfficialSourceFreshness(referenceDate = new Date()) {
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const validRef = !Number.isNaN(ref.getTime());

  return OFFICIAL_SOURCES.map((source) => {
    const verifiedAt = new Date(`${source.lastVerified}T00:00:00Z`);
    const validOfficialUrl = isOfficialTransportUrl(source.officialUrl);
    if (!validRef || Number.isNaN(verifiedAt.getTime())) {
      return {
        id: source.id,
        officialUrl: source.officialUrl,
        validOfficialUrl,
        ageDays: null,
        status: 'UNKNOWN',
      };
    }
    const ageDays = Math.floor((ref.getTime() - verifiedAt.getTime()) / (24 * 60 * 60 * 1000));
    return {
      id: source.id,
      officialUrl: source.officialUrl,
      validOfficialUrl,
      ageDays,
      status: ageDays <= MAX_SOURCE_AGE_DAYS ? 'FRESH' : 'STALE_REVIEW_DUE',
    };
  });
}

/**
 * Clarifies whether a user belongs on the existing-DL assistant vs new LL/DL flow.
 */
export function validateExistingDlScope({
  hasExistingDl = true,
  isExpiredOverOneYear = false,
  seekingNewVehicleClass = false,
} = {}) {
  if (!hasExistingDl) {
    return {
      belongsInExistingDlAssistant: false,
      recommendedFlow: 'NEW_LEARNER_AND_DRIVING_LICENCE',
      guidance:
        'You do not hold an existing Driving Licence. Use the New Learner’s Licence (LL) and Permanent DL application workflow instead of Services on DL.',
      notice: EXISTING_DL_SCOPE_NOTICE,
    };
  }

  const notes = [];
  if (isExpiredOverOneYear) {
    notes.push(
      'Because your DL expired more than 1 year ago, also select "Renewal of DL" (and Form 1A if age >= 40) when applying on Sarathi.'
    );
  }
  if (seekingNewVehicleClass) {
    notes.push(
      'Adding a new vehicle class requires an Addition of New Class (AEDL) with Learner Licence + driving test, separate from address/name/duplicate updates.'
    );
  }

  return {
    belongsInExistingDlAssistant: true,
    recommendedFlow: 'SERVICES_ON_EXISTING_DL',
    guidance:
      'Proceed on sarathi.parivahan.gov.in under "Services on DL". No new Learner’s Licence or ADTT driving test is required for address, name, or duplicate updates.',
    additionalNotes: notes,
    notice: EXISTING_DL_SCOPE_NOTICE,
  };
}

/**
 * Returns state RTO requirements and Sarathi links for the requested state/UT.
 */
export function getStateRtoRequirements(stateCode = STATE_CODES.OTHER_STATE_UT) {
  const normalized = Object.values(STATE_CODES).includes(stateCode)
    ? stateCode
    : STATE_CODES.OTHER_STATE_UT;

  return {
    stateProfile: STATE_RTO_PROFILES[normalized],
    officialSources: OFFICIAL_SOURCES,
    appointmentSteps: APPOINTMENT_AND_SUBMISSION_STEPS,
  };
}

/**
 * Returns separated workflow details for address update, name correction, or duplicate DL.
 */
export function getWorkflowGuide(workflowType = DL_WORKFLOW_TYPES.ADDRESS_UPDATE) {
  const normalized = Object.values(DL_WORKFLOW_TYPES).includes(workflowType)
    ? workflowType
    : DL_WORKFLOW_TYPES.ADDRESS_UPDATE;

  const workflow = WORKFLOW_DEFINITIONS[normalized];
  const categories = DOCUMENT_CATEGORY_GUIDES.filter((cat) =>
    cat.appliesTo.includes(normalized)
  );
  const checklist = DOCUMENT_CHECKLIST_ITEMS.filter((item) =>
    item.workflows.includes(normalized)
  );

  return {
    workflow,
    documentCategories: categories,
    checklistItems: checklist,
    appointmentSteps: APPOINTMENT_AND_SUBMISSION_STEPS,
    scopeDistinction: EXISTING_DL_VS_NEW_LICENCE_DISTINCTIONS,
  };
}

/**
 * Returns all three separated workflows side by side for comparison.
 */
export function compareDlWorkflows() {
  return Object.values(DL_WORKFLOW_TYPES).map((type) => WORKFLOW_DEFINITIONS[type]);
}

/**
 * Evaluates document readiness for a chosen existing-DL workflow and state RTO.
 */
export function evaluateDocumentReadiness({
  workflowType = DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
  stateCode = STATE_CODES.OTHER_STATE_UT,
  checkedItemIds = [],
  hasExistingDl = true,
  aadhaarLinkedToMobile = false,
} = {}) {
  const scope = validateExistingDlScope({ hasExistingDl });
  const { workflow, checklistItems, documentCategories } = getWorkflowGuide(workflowType);
  const { stateProfile } = getStateRtoRequirements(stateCode);

  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const itemsWithState = checklistItems.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const requiredItems = itemsWithState.filter((i) => i.required);
  const completedRequired = requiredItems.filter((i) => i.completed);
  const missingRequired = requiredItems.filter((i) => !i.completed);

  const readinessPercentage = requiredItems.length
    ? Math.round((completedRequired.length / requiredItems.length) * 100)
    : 0;

  let readinessBand = 'not_started';
  if (readinessPercentage === 100) readinessBand = 'ready';
  else if (readinessPercentage > 0) readinessBand = 'partial';

  const workflowModeKey =
    workflow.workflowType === DL_WORKFLOW_TYPES.ADDRESS_UPDATE
      ? 'addressUpdateMode'
      : workflow.workflowType === DL_WORKFLOW_TYPES.NAME_CORRECTION
        ? 'nameCorrectionMode'
        : 'duplicateDlMode';

  const stateMode = stateProfile[workflowModeKey];
  const facelessLikely =
    stateMode === STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE && Boolean(aadhaarLinkedToMobile);

  return {
    scope,
    workflow,
    stateProfile,
    stateMode,
    facelessLikely,
    rtoAppointmentLikelyRequired: !facelessLikely,
    readinessPercentage,
    readinessBand,
    requiredCount: requiredItems.length,
    completedRequiredCount: completedRequired.length,
    readyForPortalOrRto: scope.belongsInExistingDlAssistant && missingRequired.length === 0,
    missingRequiredItems: missingRequired,
    items: itemsWithState,
    documentCategories,
    appointmentSteps: APPOINTMENT_AND_SUBMISSION_STEPS,
  };
}

/**
 * Builds a privacy-safe analytics event.
 * Explicitly blocks Driving Licence numbers, identity document numbers, or document payloads.
 */
export function buildPrivacySafeAnalyticsEvent({
  eventType,
  workflowType = DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
  stateCode = STATE_CODES.OTHER_STATE_UT,
  readinessBand = 'not_started',
  facelessLikely = false,
  extra = null,
} = {}) {
  if (!ALLOWLISTED_ANALYTICS_EVENTS.includes(eventType)) {
    return {
      ok: false,
      blocked: true,
      code: 400,
      reason: `Unsupported analytics eventType: ${String(eventType)}`,
    };
  }

  if (
    hasProhibitedDlOrIdentityData({
      eventType,
      workflowType,
      stateCode,
      readinessBand,
      extra,
    })
  ) {
    return {
      ok: false,
      blocked: true,
      code: 400,
      reason:
        'Blocked analytics event: Driving Licence numbers, identity numbers, and identity document payloads must never be collected in analytics.',
    };
  }

  const normalizedWorkflow = Object.values(DL_WORKFLOW_TYPES).includes(workflowType)
    ? workflowType
    : DL_WORKFLOW_TYPES.ADDRESS_UPDATE;
  const normalizedState = Object.values(STATE_CODES).includes(stateCode)
    ? stateCode
    : STATE_CODES.OTHER_STATE_UT;
  const normalizedBand = ['not_started', 'partial', 'ready'].includes(readinessBand)
    ? readinessBand
    : 'not_started';

  return {
    ok: true,
    blocked: false,
    event: Object.freeze({
      eventType,
      workflowType: normalizedWorkflow,
      stateCode: normalizedState,
      readinessBand: normalizedBand,
      facelessLikely: Boolean(facelessLikely),
      dayBucket: new Date().toISOString().slice(0, 10),
    }),
  };
}

/**
 * Records a privacy-safe coarse analytics event locally if and only if no DL number
 * or identity document data is present.
 */
export function recordReadinessAnalyticsEvent(params = {}, storage = null) {
  const built = buildPrivacySafeAnalyticsEvent(params);
  if (!built.ok) {
    return { ok: false, recorded: false, blocked: true, reason: built.reason };
  }

  const targetStorage = resolveStorage(storage);
  if (!targetStorage) {
    return { ok: true, recorded: false, reason: 'no_storage_available', event: built.event };
  }

  try {
    const raw = targetStorage.getItem(LOCAL_ANALYTICS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : { counts: {} };
    const counts = parsed?.counts && typeof parsed.counts === 'object' ? parsed.counts : {};
    const { dayBucket, eventType, workflowType, stateCode, readinessBand } = built.event;
    const key = `${dayBucket}|${eventType}|${workflowType}|${stateCode}|${readinessBand}`;
    counts[key] = (counts[key] || 0) + 1;
    targetStorage.setItem(LOCAL_ANALYTICS_STORAGE_KEY, JSON.stringify({ counts }));
    return { ok: true, recorded: true, key, count: counts[key], event: built.event };
  } catch {
    return { ok: false, recorded: false, reason: 'storage_write_failed' };
  }
}

/**
 * Returns the analytics privacy policy documenting prohibited identifiers & documents.
 */
export function getAnalyticsPrivacyPolicy() {
  return {
    notice: PRIVACY_AND_ANALYTICS_NOTICE,
    collectsLicenceNumbers: false,
    collectsIdentityDocuments: false,
    allowlistedEvents: ALLOWLISTED_ANALYTICS_EVENTS,
    prohibitedFields: PROHIBITED_ANALYTICS_FIELDS,
  };
}

/**
 * Saves local-only readiness checklist progress (rejecting any prohibited PII/DL/doc fields).
 */
export function saveLocalReadinessProgress(progress, storage = null) {
  if (hasProhibitedDlOrIdentityData(progress)) {
    throw new Error(
      'Refusing to save readiness progress containing a Driving Licence number or identity document data.'
    );
  }
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return { saved: false, reason: 'no_storage_available' };

  const workflowType = Object.values(DL_WORKFLOW_TYPES).includes(progress?.workflowType)
    ? progress.workflowType
    : DL_WORKFLOW_TYPES.ADDRESS_UPDATE;
  const stateCode = Object.values(STATE_CODES).includes(progress?.stateCode)
    ? progress.stateCode
    : STATE_CODES.OTHER_STATE_UT;

  const validIds = new Set(DOCUMENT_CHECKLIST_ITEMS.map((i) => i.id));
  const checkedItemIds = Array.isArray(progress?.checkedItemIds)
    ? [...new Set(progress.checkedItemIds.filter((id) => validIds.has(id)))]
    : [];

  const sanitized = {
    workflowType,
    stateCode,
    aadhaarLinkedToMobile: Boolean(progress?.aadhaarLinkedToMobile),
    checkedItemIds,
    note: redactSensitiveDlAndIdentityText(progress?.note || ''),
    updatedAt: new Date().toISOString(),
  };

  targetStorage.setItem(LOCAL_READINESS_STORAGE_KEY, JSON.stringify(sanitized));
  return { saved: true, progress: sanitized };
}

/**
 * Loads local-only readiness checklist progress.
 */
export function loadLocalReadinessProgress(storage = null) {
  const defaultState = {
    workflowType: DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
    stateCode: STATE_CODES.OTHER_STATE_UT,
    aadhaarLinkedToMobile: false,
    checkedItemIds: [],
    note: '',
  };
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return defaultState;
  try {
    const raw = targetStorage.getItem(LOCAL_READINESS_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultState;
    return {
      workflowType: Object.values(DL_WORKFLOW_TYPES).includes(parsed.workflowType)
        ? parsed.workflowType
        : DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      stateCode: Object.values(STATE_CODES).includes(parsed.stateCode)
        ? parsed.stateCode
        : STATE_CODES.OTHER_STATE_UT,
      aadhaarLinkedToMobile: Boolean(parsed.aadhaarLinkedToMobile),
      checkedItemIds: Array.isArray(parsed.checkedItemIds) ? parsed.checkedItemIds : [],
      note: redactSensitiveDlAndIdentityText(parsed.note || ''),
    };
  } catch {
    return defaultState;
  }
}

/**
 * Generates an XSS-safe printable HTML preparation sheet with [FILL OFFLINE] placeholders.
 */
export function buildPrintableReadinessChecklistHtml({
  workflowType = DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
  stateCode = STATE_CODES.OTHER_STATE_UT,
  checkedItemIds = [],
  aadhaarLinkedToMobile = false,
  note = '',
} = {}) {
  const readiness = evaluateDocumentReadiness({
    workflowType,
    stateCode,
    checkedItemIds,
    aadhaarLinkedToMobile,
  });

  const safeNote = redactSensitiveDlAndIdentityText(note);
  const noteHtml = safeNote
    ? `<p><strong>Preparation Note:</strong> ${escapeHtml(safeNote)}</p>`
    : '';

  const checklistHtml = readiness.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong> — ${escapeHtml(
          item.note
        )}</li>`
    )
    .join('');

  const rtoReqsHtml = readiness.stateProfile.rtoRequirements
    .map((req) => `<li>${escapeHtml(req)}</li>`)
    .join('');

  const stepsHtml = readiness.appointmentSteps
    .map(
      (step) =>
        `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
          step.action
        )}</li>`
    )
    .join('');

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
  <title>${escapeHtml(readiness.workflow.title)} — Readiness Sheet</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3367_METADATA.title)}</h1>
  <p><strong>Workflow:</strong> ${escapeHtml(readiness.workflow.title)} | <strong>State RTO:</strong> ${escapeHtml(
    readiness.stateProfile.label
  )} | <strong>Readiness:</strong> ${escapeHtml(readiness.readinessPercentage)}%</p>
  <p><strong>Scope Notice:</strong> ${escapeHtml(EXISTING_DL_SCOPE_NOTICE)}</p>
  <p><strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_AND_ANALYTICS_NOTICE)}</p>

  <h2>Offline Reference Box (Fill on Paper Only)</h2>
  <ul>
    <li>Existing Driving Licence Number: [FILL OFFLINE]</li>
    <li>Date of Birth &amp; Issuing RTO Code: [FILL OFFLINE]</li>
    <li>Sarathi Application Number &amp; Fee Receipt No.: [FILL OFFLINE]</li>
    <li>Booked RTO Appointment Date / Slot Window: [FILL OFFLINE]</li>
  </ul>

  <h2>State RTO Requirements (${escapeHtml(readiness.stateProfile.portalUrl)})</h2>
  <ul>${rtoReqsHtml}</ul>
  <p><strong>Appointment Rule:</strong> ${escapeHtml(readiness.stateProfile.appointmentNote)}</p>

  <h2>Focused Document Checklist</h2>
  <ul>${checklistHtml}</ul>
  ${noteHtml}

  <h2>Sarathi &amp; RTO Appointment Steps</h2>
  <ol>${stepsHtml}</ol>

  <h2>Official Transport Sources</h2>
  <ul>${sourcesHtml}</ul>
</body>
</html>`;
}

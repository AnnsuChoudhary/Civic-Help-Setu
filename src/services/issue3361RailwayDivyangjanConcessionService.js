/**
 * issue3361RailwayDivyangjanConcessionService.js
 *
 * Issue #3361: Railway Divyangjan Concession Certificate and Booking Preparation Guide.
 *
 * Helps eligible passengers understand the official Indian Railways Divyangjan
 * disability certificate / Photo Identity Card process, applicable concession
 * categories, IRCTC & PRS counter booking steps, and published station
 * assistance / accessibility contacts—without making medical eligibility
 * decisions and without storing disability or identity documents by default.
 *
 * Acceptance Criteria Covered:
 *   1. Link to current Indian Railways eligibility categories and official application portal.
 *   2. Explain certificate and booking steps without making medical eligibility decisions.
 *   3. Include station assistance and accessibility contact information where published.
 *   4. Protect disability and identity documents; do not store them by default.
 */

export const ISSUE_3361_METADATA = Object.freeze({
  issueNumber: 3361,
  title: 'Railway Divyangjan Concession Certificate and Booking Preparation Guide',
  jurisdiction: 'India (Indian Railways / IRCTC / DEPwD)',
  lastVerified: '2026-12-17',
  makesMedicalEligibilityDecisions: false,
  certifiesDisabilityPercentage: false,
  guaranteesConcessionApproval: false,
  storesDocumentsByDefault: false,
  persistsDisabilityDocuments: false,
  persistsIdentityDocuments: false,
  publishesPiiOrMedicalRecords: false,
  usesBrowserStorage: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NO_MEDICAL_DECISION_DISCLAIMER =
  'NON-MEDICAL GUIDANCE NOTICE: This guide only explains published Indian Railways administrative categories, certificate formats, and booking preparation steps. It does NOT assess medical conditions, calculate disability percentages, determine whether an escort is medically required, or make medical eligibility decisions. Only an authorized Government Medical Practitioner / District Medical Board and the concerned Divisional Railway Manager (DRM) Commercial office can certify medical eligibility and approve a Divyangjan Railway Concession ID card.';

export const DOCUMENT_PROTECTION_POLICY =
  'ZERO-DEFAULT-STORAGE & DOCUMENT PROTECTION RULE: Disability certificates, UDID cards, Railway Divyangjan Photo ID numbers, medical records, Aadhaar/PAN, photographs, passenger/escort names, phone numbers, and PNRs are NOT stored, cached, or uploaded by default. Enter or upload sensitive documents exclusively on verified official government portals (swavlambancard.gov.in, divyangjanid.indianrail.gov.in, irctc.co.in, railmadad.indianrailways.gov.in) or present originals directly at DRM/PRS/TTE verification desks.';

export const OFFICIAL_DIVYANGJAN_RAIL_PORTALS = Object.freeze([
  Object.freeze({
    id: 'divyangjan-rail-id-portal',
    title: 'Indian Railways Divyangjan Photo Identity Card Portal',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://divyangjanid.indianrail.gov.in',
    portalRole: 'concession_id_application_and_renewal',
    scope:
      'Official Indian Railways portal to apply for, renew, and track the Divyangjan Concession Photo Identity Card routed to the selected Divisional Railway Manager (DRM) office.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indian-railways-portal',
    title: 'Ministry of Railways / Indian Railways Official Portal',
    authority: 'Ministry of Railways (Railway Board), Government of India',
    url: 'https://indianrailways.gov.in',
    portalRole: 'eligibility_rules_and_zonal_directories',
    scope:
      'Official Railway Board concession rules, Divyangjan eligibility circulars, Passenger Charter, Sugamya Bharat accessibility norms, and Zonal/Divisional contact directories.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'swavlamban-udid-portal',
    title: 'Swavlamban Portal — Unique Disability ID (UDID) & Disability Certificate',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Government of India',
    url: 'https://www.swavlambancard.gov.in',
    portalRole: 'base_udid_and_disability_certificate',
    scope:
      'Official national portal for applying for a Unique Disability ID (UDID) card and statutory Disability Certificate assessed by designated District Medical Boards under the RPwD Act, 2016.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'depwd-portal',
    title: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    authority: 'Ministry of Social Justice and Empowerment, Government of India',
    url: 'https://disabilityaffairs.gov.in',
    portalRole: 'statutory_disability_framework',
    scope:
      'Statutory RPwD Act, 2016 rules, Accessible India Campaign (Sugamya Bharat Abhiyan) accessibility standards, and national disability welfare resources.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'irctc-eticketing-portal',
    title: 'IRCTC Next Generation e-Ticketing Portal',
    authority: 'Indian Railway Catering and Tourism Corporation Ltd. (Ministry of Railways)',
    url: 'https://www.irctc.co.in',
    portalRole: 'online_concession_booking_and_wheelchair',
    scope:
      'Official online booking portal for saving Person with Disability / Escort Master List profiles, booking concessional e-tickets, and requesting Yatri Mitra / e-Wheelchair services.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'railmadad-portal',
    title: 'RailMadad — Indian Railways Passenger Assistance & Helpline 139',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://railmadad.indianrailways.gov.in',
    portalRole: 'station_assistance_and_grievance',
    scope:
      'Official 24x7 portal and Helpline 139 for requesting Divyangjan station assistance, wheelchair coordination, Divyangjan coach/berth grievances, and accessibility complaints.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    portalRole: 'administrative_escalation',
    scope:
      'Formal escalation channel when DRM Divyangjan ID card applications or station accessibility infrastructure complaints remain unresolved.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

/**
 * Current Indian Railways Divyangjan fare concession categories published by
 * the Ministry of Railways. Note: Railway fare concession categories are narrower
 * than the 21 disability categories recognized under the RPwD Act, 2016.
 */
export const INDIAN_RAILWAYS_CONCESSION_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'orthopaedic_paraplegic_with_escort',
    title: 'Orthopaedically Handicapped / Paraplegic Persons (Who Cannot Travel Without an Escort)',
    medicalCertifier: 'Authorized Government Doctor / Orthopaedic Specialist (Medical Authority)',
    escortCondition: 'Mandatory escort condition certified on the Railway Concession Certificate.',
    escortReceivesSameConcession: true,
    classConcessions: Object.freeze({
      secondSleeperFirst3AcCc: '75%',
      twoAcAndFirstAc: '50%',
      rajdhaniShatabdi3AcAndCc: '25%',
      monthlyAndQuarterlySeasonTicket: '50%',
    }),
    eligibilityLink: 'https://indianrailways.gov.in',
    applicationPortal: 'https://divyangjanid.indianrail.gov.in',
    administrativeNote:
      'Whether a person cannot travel without an escort is strictly a medical certification recorded by the Government doctor—never decided by this guide.',
  }),
  Object.freeze({
    id: 'intellectual_disability_with_escort',
    title: 'Persons with Intellectual Disability / Mental Illness (Who Cannot Travel Without an Escort)',
    medicalCertifier: 'Authorized Government Doctor / Psychiatrist / Medical Board',
    escortCondition: 'Mandatory escort condition certified on the Railway Concession Certificate.',
    escortReceivesSameConcession: true,
    classConcessions: Object.freeze({
      secondSleeperFirst3AcCc: '75%',
      twoAcAndFirstAc: '50%',
      rajdhaniShatabdi3AcAndCc: '25%',
      monthlyAndQuarterlySeasonTicket: '50%',
    }),
    eligibilityLink: 'https://indianrailways.gov.in',
    applicationPortal: 'https://divyangjanid.indianrail.gov.in',
    administrativeNote:
      'Updated Railway Board circulars replace legacy terminology with "Persons with Intellectual Disability". Clinical determination belongs exclusively to the certifying Government medical authority.',
  }),
  Object.freeze({
    id: 'visual_impairment_total_blindness',
    title: 'Persons with Visual Impairment (Total Absence of Sight)',
    medicalCertifier: 'Authorized Government Ophthalmologist / Medical Board',
    escortCondition:
      'Allowed to travel alone or with one accompanying escort; when an escort is booked together, the escort receives the same concession percentage.',
    escortReceivesSameConcession: true,
    classConcessions: Object.freeze({
      secondSleeperFirst3AcCc: '75%',
      twoAcAndFirstAc: '50%',
      rajdhaniShatabdi3AcAndCc: '25%',
      monthlyAndQuarterlySeasonTicket: '50%',
    }),
    eligibilityLink: 'https://indianrailways.gov.in',
    applicationPortal: 'https://divyangjanid.indianrail.gov.in',
    administrativeNote:
      'Published Railway concession rules specify "total absence of sight" as certified by an authorized Government medical officer.',
  }),
  Object.freeze({
    id: 'hearing_and_speech_impairment_both',
    title: 'Persons with Both Hearing and Speech Impairment (Totally Deaf & Dumb Together)',
    medicalCertifier: 'Authorized Government ENT Specialist / Medical Board',
    escortCondition:
      'Allowed to travel alone or with one accompanying escort; both total hearing and total speech impairment together in the same person must be medically certified.',
    escortReceivesSameConcession: true,
    classConcessions: Object.freeze({
      secondSleeperFirstClass: '50%',
      twoAcAndFirstAc: 'Not covered under this category (verify latest Railway Board circulars)',
      rajdhaniShatabdi3AcAndCc: 'Not covered under this category (verify latest Railway Board circulars)',
      monthlyAndQuarterlySeasonTicket: '50%',
    }),
    eligibilityLink: 'https://indianrailways.gov.in',
    applicationPortal: 'https://divyangjanid.indianrail.gov.in',
    administrativeNote:
      'Single impairment (hearing only or speech only) is not covered under this concession category; verify latest Railway Board rules on indianrailways.gov.in.',
  }),
]);

export const OTHER_DIVYANGJAN_RAIL_FACILITIES = Object.freeze({
  reservedLowerBerthQuota:
    'Indian Railways earmarks a Divyangjan reservation quota (lower berths for the passenger and adjacent middle/upper berth for the escort in Sleeper and 3AC on Mail/Express trains, subject to availability).',
  unreservedDivyangjanCoach:
    'Earmarked unreserved Second Class Luggage-cum-Brake Van (SLRD / LSLRD) coaches are reserved for Divyangjan passengers carrying valid UDID / Disability Certificate / Railway Concession ID as per Railway Board notifications.',
  tteOnboardReallocation:
    'If a Divyangjan passenger on a concessional ticket is not allotted a lower berth at booking, the onboard TTE may be requested to reallocate any vacant lower berth after chart preparation.',
  officialUrl: 'https://indianrailways.gov.in',
});

export const CARD_VALIDITY_RULES = Object.freeze([
  Object.freeze({
    id: 'temporary-disability',
    certificateNature: 'Temporary Disability Certificate',
    validitySummary: 'Valid for up to 5 years or until the expiry date stated on the medical certificate, whichever is earlier.',
    renewalNote: 'Requires medical reassessment and updated certificate before submitting a renewal on divyangjanid.indianrail.gov.in.',
  }),
  Object.freeze({
    id: 'permanent-age-26-to-35',
    certificateNature: 'Permanent Disability (Applicant Aged 26 to 35 Years)',
    validitySummary: 'Typically valid for 10 years from issuance (subject to DRM verification and current Railway Board rules).',
    renewalNote: 'Verify exact expiry printed on the issued Divyangjan Photo ID card and renew ahead of expiry on divyangjanid.indianrail.gov.in.',
  }),
  Object.freeze({
    id: 'permanent-age-35-plus',
    certificateNature: 'Permanent Disability (Applicant Aged Over 35 Years)',
    validitySummary: 'Issued with lifetime validity per standard Railway Board guidelines for permanent disability.',
    renewalNote: 'Keep the physical/digital ID card legible; apply for duplicate/update via divyangjanid.indianrail.gov.in if lost or damaged.',
  }),
  Object.freeze({
    id: 'permanent-under-25',
    certificateNature: 'Permanent Disability (Children & Applicants Up to 25 Years)',
    validitySummary: 'Issued for periodic validity windows (commonly 5 years) to reflect growth/photo updates.',
    renewalNote: 'Check local DRM instructions on divyangjanid.indianrail.gov.in for renewal intervals.',
  }),
]);

export const CERTIFICATE_AND_ID_CARD_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'obtain_base_udid_and_medical_certificate',
    title: 'Obtain Statutory Disability Certificate / UDID Card (If Not Already Held)',
    action:
      'Apply through the Swavlamban portal (swavlambancard.gov.in) for assessment by the designated District Medical Board under the RPwD Act, 2016. Only the Medical Board determines clinical impairment and percentage.',
    officialPortal: 'https://www.swavlambancard.gov.in',
    storesDocumentsInApp: false,
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'obtain_railway_concession_certificate_proforma',
    title: 'Get the Prescribed Indian Railways Concession Certificate Signed by a Government Doctor',
    action:
      'Have an authorized Government Doctor / Medical Officer complete, sign, and stamp the prescribed Indian Railways Concession Certificate proforma specifying the Railway category, permanent/temporary status, and whether an escort is required.',
    officialPortal: 'https://indianrailways.gov.in',
    storesDocumentsInApp: false,
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'apply_on_divyangjan_id_portal',
    title: 'Register & Submit Application on Indian Railways Divyangjan Photo ID Portal',
    action:
      'Visit divyangjanid.indianrail.gov.in, register your applicant account, choose your nearest railway station / DRM division jurisdiction, and upload your photograph, age/address proof, UDID/Disability Certificate, and signed Railway Concession Certificate directly on the government portal (never upload documents here).',
    officialPortal: 'https://divyangjanid.indianrail.gov.in',
    storesDocumentsInApp: false,
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'drm_verification_and_card_issuance',
    title: 'Track DRM Commercial Office Verification & Receive Divyangjan Photo ID Card',
    action:
      'Track status on divyangjanid.indianrail.gov.in. The Divisional Railway Manager (DRM) Commercial branch verifies the certificate with the issuing hospital/authority if required and issues the unique Divyangjan Photo Identity Card number needed for IRCTC e-ticketing.',
    officialPortal: 'https://divyangjanid.indianrail.gov.in',
    storesDocumentsInApp: false,
  }),
]);

export const BOOKING_PREPARATION_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'choose_booking_channel_irctc_or_prs',
    title: 'Select Booking Channel: IRCTC Online e-Ticketing or PRS Reservation Counter',
    action:
      'For online IRCTC e-tickets, an active Indian Railways Divyangjan Photo ID Card number is required. For PRS counter booking, present your valid Divyangjan Photo ID Card / prescribed Concession Certificate / UDID as permitted under Railway Board rules.',
    officialPortal: 'https://www.irctc.co.in',
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'configure_irctc_master_list',
    title: 'Save Passenger & Card Details Inside Your IRCTC Master List (Online Booking)',
    action:
      'Log in to irctc.co.in -> My Profile -> Add/Modify Master List, select Passenger Type "Person with Disability / Escort", and enter name, DOB, Divyangjan Photo ID Card number, and card validity date directly on IRCTC.',
    officialPortal: 'https://www.irctc.co.in',
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'select_concession_and_declare_escort',
    title: 'Enable "Person with Disability Concession" & Declare Escort at Booking',
    action:
      'On IRCTC Plan My Journey (or PRS requisition slip), tick "Person with Disability Concession", fetch the saved passenger from the Master List, and declare accompanying escort details in the same booking to claim matching escort concession and adjacent berth allocation.',
    officialPortal: 'https://www.irctc.co.in',
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'verify_quota_and_request_station_assistance',
    title: 'Check Divyangjan Lower-Berth Quota & Pre-Book Wheelchair Assistance if Needed',
    action:
      'Review coach/berth preference (lower berth in Divyangjan quota where available) and pre-request Yatri Mitra / e-Wheelchair assistance via irctc.co.in or Helpline 139 ahead of travel.',
    officialPortal: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 5,
    id: 'carry_original_documents_for_tte_check',
    title: 'Carry Original Divyangjan Photo ID Card & Government Photo ID Onboard',
    action:
      'Both the Divyangjan passenger and accompanying escort must carry original identity documents and the original Divyangjan Photo ID Card / Concession Certificate during the journey for TTE inspection.',
    officialPortal: 'https://indianrailways.gov.in',
  }),
]);

export const STATION_ASSISTANCE_SERVICES = Object.freeze([
  Object.freeze({
    id: 'railmadad-139-assistance',
    serviceName: 'Integrated Railway Helpline 139 & RailMadad Assistance',
    availability: '24x7 Pan-India (12-language IVRS)',
    howToAccess:
      'Dial 139 (select Divyangjan/special-needs or general inquiry/wheelchair option, or press * to speak to an executive) or submit a request on railmadad.indianrailways.gov.in.',
    costNote: 'Helpline access is toll-free/standard call; coordinates wheelchair, medical aid, and station assistance.',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'yatri-mitra-ewheelchair',
    serviceName: 'IRCTC e-Wheelchair / Yatri Mitra Sewa (Wheelchair-cum-Porter)',
    availability: 'Participating major stations (subject to local availability)',
    howToAccess:
      'Pre-book online via your IRCTC account (irctc.co.in) using PNR details or request through Helpline 139 prior to arrival.',
    costNote: 'Free where sponsored by NGOs/Trusts/CSR, or nominal user fee where operated through service partners.',
    officialUrl: 'https://www.irctc.co.in',
  }),
  Object.freeze({
    id: 'station-master-complimentary-wheelchair',
    serviceName: 'Complimentary Attendant-Operated Wheelchairs & "May I Help You" Booth',
    availability: 'Stations nationwide (positioned on platforms at A1/A category stations)',
    howToAccess:
      'Approach the "May I Help You" booth or Station Master / Deputy Station Superintendent (Commercial) office on arrival; free to use when operated by your escort/attendant, or hire licensed Sahayak porters at fixed station rates.',
    costNote: 'Free wheelchair usage with own attendant/family escort.',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'battery-operated-vehicles',
    serviceName: 'Battery-Operated Vehicles (BOV / Golf Carts)',
    availability: 'Major A1 / A category railway stations (subject to station deployment)',
    howToAccess:
      'Request at the station BOV counter, "May I Help You" booth, or Station Master desk; Divyangjan and senior citizens receive first-come, first-served priority.',
    costNote: 'Either free (CSR/sponsored) or nominal regulated user-pays fare depending on station contract.',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'sugamya-bharat-station-amenities',
    serviceName: 'Sugamya Bharat Abhiyan Barrier-Free Station Infrastructure',
    availability: 'Standardized progressively across Indian Railways stations',
    howToAccess:
      'Includes standard-gradient ramps, non-slippery walkways, tactile guiding paths, low-height water booths/booking counters, Divyangjan-friendly toilets, and inter-platform lifts/escalators where installed.',
    costNote: 'Public station passenger amenity.',
    officialUrl: 'https://disabilityaffairs.gov.in',
  }),
]);

export const PUBLISHED_ACCESSIBILITY_CONTACTS = Object.freeze([
  Object.freeze({
    id: 'national-rail-helpline-139',
    name: 'Integrated Indian Railways Helpline (RailMadad)',
    scope: 'Pan-India (24x7)',
    contactChannel: 'Phone: 139 (12-language IVRS; press * for call executive)',
    purpose: 'Wheelchair requests, Divyangjan station assistance, onboard/station accessibility complaints, and complaint CRN tracking.',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'railway-passenger-inquiry-138',
    name: 'Indian Railways Passenger / Medical Assistance Helpline Reference',
    scope: 'Pan-India (where routed with 139 integration)',
    contactChannel: 'Phone: 138 (note: 139 is the primary integrated helpline)',
    purpose: 'Passenger inquiry and medical/travel assistance reference alongside integrated 139.',
    officialUrl: 'https://indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'southern-railway-pwd-helpline',
    name: 'Southern Railway Published Differently-Abled Helpline Desk',
    scope: 'Regional — Southern Railway Zone (published reference)',
    contactChannel: 'Phone: 044-25354457',
    purpose: 'Published regional differently-abled passenger helpline for Southern Railway enquiries.',
    officialUrl: 'https://indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'drm-commercial-and-zonal-directory',
    name: 'Divisional Railway Manager (DRM) Commercial Branch & Zonal Directories',
    scope: 'Divisional / Zonal (All Indian Railways Zones)',
    contactChannel: 'Official Zone & Division Contact Pages on indianrailways.gov.in & divyangjanid.indianrail.gov.in',
    purpose: 'Divyangjan Photo ID card verification/collection queries, PRS concession counter issues, and station accessibility infrastructure upkeep.',
    officialUrl: 'https://indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'station-master-may-i-help-you',
    name: 'Station Master / Station Superintendent & "May I Help You" Booth',
    scope: 'On-site at Railway Stations',
    contactChannel: 'In-person at Station Master Office / Platform "May I Help You" Counter',
    purpose: 'Immediate platform wheelchair coordination, battery-operated vehicle priority, ramp access, and local complaint register entry.',
    officialUrl: 'https://indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'swavlamban-depwd-support',
    name: 'Swavlamban (UDID) & DEPwD Support Channels',
    scope: 'Pan-India (Disability Certificate & UDID)',
    contactChannel: 'Grievance / Contact section on swavlambancard.gov.in & District CMO / Social Welfare Office',
    purpose: 'Resolving UDID card errors or base Disability Certificate delays needed before Railway Divyangjan ID application.',
    officialUrl: 'https://www.swavlambancard.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-escalation',
    name: 'CPGRAMS Official Grievance Escalation Portal',
    scope: 'Pan-India Central Government Escalation',
    contactChannel: 'Online: https://pgportal.gov.in',
    purpose: 'Formal escalation if DRM Divyangjan ID processing or station accessibility defects remain unresolved after RailMadad/DRM follow-up.',
    officialUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const CHECKLIST_DOMAINS = Object.freeze({
  CERTIFICATE_AND_UDID: 'certificate_and_udid',
  DIVYANGJAN_RAIL_ID: 'divyangjan_rail_id',
  BOOKING_AND_ESCORT: 'booking_and_escort',
  STATION_ASSISTANCE: 'station_assistance',
  PRIVACY_AND_NO_STORAGE: 'privacy_and_no_storage',
});

export const DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'cert-udid-or-govt-certificate-ready',
    domain: CHECKLIST_DOMAINS.CERTIFICATE_AND_UDID,
    label: 'Base Statutory Disability Certificate / UDID card obtained from authorized Medical Board via Swavlamban',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Keep UDID number and medical board records offline or inside swavlambancard.gov.in only.',
  }),
  Object.freeze({
    id: 'cert-railway-proforma-signed',
    domain: CHECKLIST_DOMAINS.CERTIFICATE_AND_UDID,
    label: 'Prescribed Indian Railways Concession Certificate filled, signed, and stamped by authorized Government Doctor (including escort determination by doctor)',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Medical eligibility and escort necessity are certified strictly by the Government doctor.',
  }),
  Object.freeze({
    id: 'rail-id-portal-submitted',
    domain: CHECKLIST_DOMAINS.DIVYANGJAN_RAIL_ID,
    label: 'Application submitted and DRM division jurisdiction selected on divyangjanid.indianrail.gov.in',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Upload identity/address proofs and medical certificate only on the official Railway portal.',
  }),
  Object.freeze({
    id: 'rail-id-validity-verified',
    domain: CHECKLIST_DOMAINS.DIVYANGJAN_RAIL_ID,
    label: 'Divyangjan Photo ID Card issued and expiry/validity date checked before booking date',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Renew temporary or age-bound cards before travel so the card remains valid on the journey date.',
  }),
  Object.freeze({
    id: 'booking-irctc-master-list-or-prs',
    domain: CHECKLIST_DOMAINS.BOOKING_AND_ESCORT,
    label: 'IRCTC Master List updated with "Person with Disability / Escort" OR PRS counter requisition slip prepared',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Double-check exact spelling, DOB, and card number directly on IRCTC or PRS counter.',
  }),
  Object.freeze({
    id: 'booking-escort-and-lower-berth',
    domain: CHECKLIST_DOMAINS.BOOKING_AND_ESCORT,
    label: 'Escort details declared in same booking (if eligible & travelling with escort) and lower-berth/Divyangjan quota checked',
    mandatory: false,
    keepOfflineOrOfficialPortalOnly: false,
    guidance: 'Escort concession requires declaring the escort during ticket booking.',
  }),
  Object.freeze({
    id: 'booking-originals-packed-for-tte',
    domain: CHECKLIST_DOMAINS.BOOKING_AND_ESCORT,
    label: 'Original Divyangjan Photo ID Card / Concession Certificate and government photo IDs packed for passenger & escort',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Mandatory for onboard TTE verification.',
  }),
  Object.freeze({
    id: 'station-assistance-and-139-noted',
    domain: CHECKLIST_DOMAINS.STATION_ASSISTANCE,
    label: 'Wheelchair / Battery-Operated Vehicle request planned via IRCTC or Helpline 139, and "May I Help You" / Station Master option noted',
    mandatory: false,
    keepOfflineOrOfficialPortalOnly: false,
    guidance: 'Book Yatri Mitra / e-Wheelchair ahead at major stations or dial 139.',
  }),
  Object.freeze({
    id: 'privacy-zero-storage-verified',
    domain: CHECKLIST_DOMAINS.PRIVACY_AND_NO_STORAGE,
    label: 'Confirmed disability certificates, UDID numbers, Aadhaar, PNRs, and medical records are NOT stored in unencrypted public/app storage',
    mandatory: true,
    keepOfflineOrOfficialPortalOnly: true,
    guidance: 'Protect identity and medical privacy; store documents offline or inside official government portals only.',
  }),
]);

export const PROHIBITED_SENSITIVE_FIELDS = Object.freeze([
  'udid',
  'udidNumber',
  'udid_number',
  'disabilityCertificateNumber',
  'disability_certificate_number',
  'certificateNumber',
  'concessionCardNumber',
  'concession_card_number',
  'divyangjanIdNumber',
  'divyangjan_id_number',
  'cardNumber',
  'medicalRecord',
  'medical_record',
  'diagnosis',
  'clinicalNotes',
  'disabilityPercentage',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'passportNumber',
  'voterId',
  'passengerName',
  'passenger_name',
  'escortName',
  'escort_name',
  'fullName',
  'name',
  'dob',
  'dateOfBirth',
  'phone',
  'phoneNumber',
  'mobile',
  'mobileNumber',
  'email',
  'emailAddress',
  'address',
  'homeAddress',
  'pnr',
  'pnrNumber',
  'ticketNumber',
  'documentBase64',
  'fileBuffer',
  'uploadedFile',
  'scanData',
  'attachment',
]);

const UDID_PATTERN_RE = /\b[A-Z]{2}\d{14,18}\b/g;
const CERT_LABELED_RE =
  /\b(?:udid|disability\s*cert(?:ificate)?|concession\s*(?:id|card)|divyangjan\s*id|epics)\s*(?:no|number|id|#)?\s*[:=-]?\s*[A-Z0-9/-]{5,24}\b/gi;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
const PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PNR_LABELED_RE = /\b(?:pnr(?:\s*(?:no|number|#))?)\s*[:#-]?\s*\d{3}[-\s]?\d{7}\b/gi;
const PNR_UNLABELED_RE = /\b\d{3}-\d{7}\b/g;
const LABELED_NAME_RE =
  /\b(?:passenger(?:\s*name)?|escort(?:\s*name)?|applicant(?:\s*name)?|patient(?:\s*name)?)\s*[:=-]\s*([^\n,;]{2,60})/gi;
const BASE64_DOCUMENT_RE = /\bdata:(?:application|image)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{12,}/gi;

const CLINICAL_ELIGIBILITY_DECISION_TERMS = Object.freeze([
  'am i eligible medically',
  'decide eligibility',
  'determine disability percentage',
  'calculate disability percentage',
  'diagnose',
  'medical verdict',
  'certify my disability',
  'approve my concession',
  'is my condition 40%',
  'need an escort medically',
]);

/**
 * Escapes HTML special characters to ensure printable sheets are XSS-safe.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Evaluates whether an official source verification date is within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const verifiedMs = Date.parse(lastVerifiedDate);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);

  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const fresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    fresh,
    ageDays,
    status: fresh ? 'FRESH' : 'STALE',
  };
}

/**
 * Detects disability certificates, UDID numbers, identity numbers, medical payloads,
 * or passenger/escort PII that must not be stored or published.
 */
export function detectSensitiveDocumentOrPii(input) {
  const findings = [];

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [key, value] of Object.entries(input)) {
      const normalizedKey = key.toLowerCase();
      const matchedField = PROHIBITED_SENSITIVE_FIELDS.some(
        (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
      );
      if (matchedField && value !== undefined && value !== null && String(value).trim() !== '') {
        findings.push(`field:${key}`);
      }
      if (value && typeof value === 'object') {
        for (const nested of detectSensitiveDocumentOrPii(value)) {
          if (!findings.includes(nested)) {
            findings.push(nested);
          }
        }
      } else if (typeof value === 'string' && value.trim()) {
        for (const textFinding of detectSensitiveDocumentOrPii(value)) {
          if (!findings.includes(textFinding)) {
            findings.push(textFinding);
          }
        }
      }
    }
    return findings;
  }

  const text = String(input ?? '');
  if (!text) return findings;

  if (CERT_LABELED_RE.test(text) || UDID_PATTERN_RE.test(text)) {
    findings.push('disability_or_rail_id_number');
  }
  CERT_LABELED_RE.lastIndex = 0;
  UDID_PATTERN_RE.lastIndex = 0;

  if (AADHAAR_RE.test(text)) findings.push('aadhaar_number');
  AADHAAR_RE.lastIndex = 0;

  if (PAN_RE.test(text)) findings.push('pan_number');
  PAN_RE.lastIndex = 0;

  if (PHONE_RE.test(text)) findings.push('phone_number');
  PHONE_RE.lastIndex = 0;

  if (EMAIL_RE.test(text)) findings.push('email_address');
  EMAIL_RE.lastIndex = 0;

  if (PNR_LABELED_RE.test(text) || PNR_UNLABELED_RE.test(text)) findings.push('pnr_number');
  PNR_LABELED_RE.lastIndex = 0;
  PNR_UNLABELED_RE.lastIndex = 0;

  if (LABELED_NAME_RE.test(text)) findings.push('person_name');
  LABELED_NAME_RE.lastIndex = 0;

  if (BASE64_DOCUMENT_RE.test(text)) findings.push('embedded_document_payload');
  BASE64_DOCUMENT_RE.lastIndex = 0;

  return findings;
}

/**
 * Redacts UDID/certificate IDs, Aadhaar, PAN, phone numbers, emails, PNRs,
 * person names, and embedded document payloads from free-text input.
 */
export function redactSensitiveDocumentInfo(text) {
  return String(text ?? '')
    .replace(BASE64_DOCUMENT_RE, '[REDACTED-DOCUMENT-PAYLOAD]')
    .replace(CERT_LABELED_RE, '[REDACTED-DISABILITY-CARD-ID]')
    .replace(UDID_PATTERN_RE, '[REDACTED-UDID]')
    .replace(LABELED_NAME_RE, 'Person: [REDACTED-NAME]')
    .replace(PNR_LABELED_RE, 'PNR: [REDACTED-PNR]')
    .replace(PNR_UNLABELED_RE, '[REDACTED-PNR]')
    .replace(EMAIL_RE, '[REDACTED-EMAIL]')
    .replace(PHONE_RE, '[REDACTED-PHONE]')
    .replace(AADHAAR_RE, '[REDACTED-AADHAAR]')
    .replace(PAN_RE, '[REDACTED-PAN]');
}

/**
 * Strips prohibited disability/identity document fields and redacts inline sensitive
 * identifiers from any transient preparation payload. Never writes to storage.
 */
export function sanitizeTransientPreparationPayload(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Preparation payload must be a non-null object.');
  }

  const sanitized = {};
  const blockedDocumentFields = [];
  const redactedTextFields = [];

  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = key.toLowerCase();
    const isProhibitedKey = PROHIBITED_SENSITIVE_FIELDS.some(
      (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
    );

    if (isProhibitedKey) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        blockedDocumentFields.push(key);
      }
      continue;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      const cleaned = redactSensitiveDocumentInfo(trimmed);
      if (cleaned !== trimmed) {
        redactedTextFields.push(key);
      }
      sanitized[key] = cleaned;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((entry) =>
        typeof entry === 'string' ? redactSensitiveDocumentInfo(entry.trim()) : entry
      );
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    blockedDocumentFields,
    redactedTextFields,
    storedByDefault: false,
    persistedToDatabase: false,
    persistedToBrowserStorage: false,
    retainedAfterResponse: false,
    documentProtectionPolicy: DOCUMENT_PROTECTION_POLICY,
  };
}

/**
 * Enforces the zero-default-storage rule: disability and identity documents are
 * never stored by default in browser storage, server storage, or logs.
 */
export function preventDefaultDocumentStorage(request = {}) {
  const detectedFindings = detectSensitiveDocumentOrPii(request);
  return {
    stored: false,
    persistedByDefault: false,
    storageMechanism: 'NONE_TRANSIENT_NON_PERSISTENT',
    detectedSensitiveSignals: detectedFindings,
    recommendedOfficialDestination:
      'Enter or upload documents directly on https://divyangjanid.indianrail.gov.in, https://www.swavlambancard.gov.in, or https://www.irctc.co.in only.',
    policy: DOCUMENT_PROTECTION_POLICY,
  };
}

/**
 * Refuses to make medical eligibility or clinical percentage decisions, directing
 * the passenger to an authorized Government Medical Practitioner / Medical Board
 * and the official DRM Railway verification flow.
 */
export function evaluateMedicalDecisionBoundary(queryOrContext = '') {
  const text = String(queryOrContext ?? '').toLowerCase();
  const requestsMedicalDecision = CLINICAL_ELIGIBILITY_DECISION_TERMS.some((term) =>
    text.includes(term)
  );

  return {
    makesMedicalEligibilityDecisions: false,
    medicalDecisionRendered: false,
    detectedMedicalDecisionRequest: requestsMedicalDecision,
    authorizedDecisionMakers: Object.freeze([
      'Authorized Government Doctor / Specialist or District Medical Board (clinical impairment, percentage, and escort necessity)',
      'Divisional Railway Manager (DRM) Commercial Branch (Divyangjan Photo ID Card issuance and verification)',
    ]),
    guidance: NO_MEDICAL_DECISION_DISCLAIMER,
    officialPortals: Object.freeze([
      'https://www.swavlambancard.gov.in',
      'https://divyangjanid.indianrail.gov.in',
      'https://indianrailways.gov.in',
    ]),
  };
}

/**
 * Returns published Indian Railways concession category information without
 * making any medical determination about an individual passenger.
 */
export function getRailwayCategoryGuidance(categoryId = null) {
  if (!categoryId) {
    return {
      categories: INDIAN_RAILWAYS_CONCESSION_CATEGORIES,
      otherFacilities: OTHER_DIVYANGJAN_RAIL_FACILITIES,
      makesMedicalEligibilityDecisions: false,
      disclaimer: NO_MEDICAL_DECISION_DISCLAIMER,
    };
  }

  const matched = INDIAN_RAILWAYS_CONCESSION_CATEGORIES.find((c) => c.id === categoryId);
  if (!matched) {
    return {
      found: false,
      category: null,
      availableCategoryIds: INDIAN_RAILWAYS_CONCESSION_CATEGORIES.map((c) => c.id),
      makesMedicalEligibilityDecisions: false,
      disclaimer: NO_MEDICAL_DECISION_DISCLAIMER,
    };
  }

  return {
    found: true,
    category: matched,
    otherFacilities: OTHER_DIVYANGJAN_RAIL_FACILITIES,
    makesMedicalEligibilityDecisions: false,
    disclaimer: NO_MEDICAL_DECISION_DISCLAIMER,
  };
}

/**
 * Prepares a tailored certificate & booking preparation plan without evaluating
 * medical eligibility and without storing any sensitive documents.
 */
export function prepareDivyangjanBookingPlan(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Preparation options must be a non-null object.');
  }

  const sanitizedInput = sanitizeTransientPreparationPayload(options);
  const {
    bookingChannel = 'irctc_online',
    withEscort = false,
    hasDivyangjanRailIdCard = false,
    hasUdidOrDisabilityCertificate = false,
    categoryId = null,
    questionText = '',
  } = sanitizedInput.sanitized;

  const normalizedChannel =
    bookingChannel === 'prs_counter' ? 'prs_counter' : 'irctc_online';

  const medicalBoundary = evaluateMedicalDecisionBoundary(questionText);
  const categoryInfo = getRailwayCategoryGuidance(categoryId);

  const nextSteps = [];
  if (!hasUdidOrDisabilityCertificate) {
    nextSteps.push(
      'Step 1: Obtain your base Disability Certificate / UDID card through an authorized District Medical Board via https://www.swavlambancard.gov.in.'
    );
  }
  if (!hasDivyangjanRailIdCard) {
    nextSteps.push(
      'Step 2: Obtain a signed Indian Railways Concession Certificate proforma from an authorized Government Doctor and apply for the Railway Divyangjan Photo ID Card on https://divyangjanid.indianrail.gov.in.'
    );
  }
  if (normalizedChannel === 'irctc_online') {
    nextSteps.push(
      'Step 3 (IRCTC Online): Save your Divyangjan Photo ID Card details under My Profile -> Add/Modify Master List on https://www.irctc.co.in and tick "Person with Disability Concession" during booking.'
    );
  } else {
    nextSteps.push(
      'Step 3 (PRS Counter): Present your original Divyangjan Photo ID Card / prescribed Concession Certificate / UDID as per Railway Board rules along with the reservation requisition slip at the PRS counter.'
    );
  }
  if (withEscort) {
    nextSteps.push(
      'Escort Preparation: Declare accompanying escort details at booking time (only if escort necessity is medically certified / permitted under the category) and ensure both passenger and escort carry original photo IDs onboard.'
    );
  }
  nextSteps.push(
    'Onboard & Station Assistance: Carry the original Divyangjan Photo ID Card during travel for TTE verification, and use Helpline 139 / RailMadad or IRCTC Yatri Mitra for wheelchair assistance.'
  );

  return {
    bookingChannel: normalizedChannel,
    withEscort: Boolean(withEscort),
    hasDivyangjanRailIdCard: Boolean(hasDivyangjanRailIdCard),
    hasUdidOrDisabilityCertificate: Boolean(hasUdidOrDisabilityCertificate),
    categoryGuidance: categoryInfo,
    certificateSteps: CERTIFICATE_AND_ID_CARD_STEPS,
    bookingSteps: BOOKING_PREPARATION_STEPS,
    recommendedNextSteps: nextSteps,
    cardValidityRules: CARD_VALIDITY_RULES,
    medicalDecisionBoundary: medicalBoundary,
    makesMedicalEligibilityDecisions: false,
    storesDocumentsByDefault: false,
    blockedDocumentFields: sanitizedInput.blockedDocumentFields,
    redactedTextFields: sanitizedInput.redactedTextFields,
    documentProtectionPolicy: DOCUMENT_PROTECTION_POLICY,
  };
}

/**
 * Returns published Indian Railways station assistance services and accessibility
 * contact directories without fabricating unverified local phone numbers.
 */
export function getStationAssistanceAndContacts({
  needsWheelchair = false,
  needsBatteryCar = false,
  needsIdCardSupport = false,
  wantsGrievanceEscalation = false,
  referenceDate = new Date(),
} = {}) {
  const recommendedServices = STATION_ASSISTANCE_SERVICES.filter((service) => {
    if (needsWheelchair && (service.id === 'yatri-mitra-ewheelchair' || service.id === 'station-master-complimentary-wheelchair')) {
      return true;
    }
    if (needsBatteryCar && service.id === 'battery-operated-vehicles') {
      return true;
    }
    return service.id === 'railmadad-139-assistance' || service.id === 'sugamya-bharat-station-amenities';
  });

  const contactsWithFreshness = PUBLISHED_ACCESSIBILITY_CONTACTS.map((contact) => ({
    ...contact,
    freshness: evaluateSourceFreshness(contact.lastVerified, referenceDate),
  })).filter((contact) => {
    if (wantsGrievanceEscalation) return true;
    if (!needsIdCardSupport && contact.id === 'cpgrams-escalation') return false;
    return true;
  });

  return {
    recommendedServices,
    allStationServices: STATION_ASSISTANCE_SERVICES,
    publishedContacts: contactsWithFreshness,
    unverifiedLocalNumbersFabricated: false,
    verificationNote:
      'For station-specific phone numbers or current DRM desk timings, consult the official Zonal/Divisional contact directories on https://indianrailways.gov.in or dial Helpline 139.',
  };
}

/**
 * Evaluates a user's preparation checklist without persisting documents or PII.
 */
export function evaluateConcessionPreparationChecklist({
  checkedItemIds = [],
  publicNotes = '',
} = {}) {
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const items = DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const mandatoryItems = items.filter((item) => item.mandatory);
  const completedMandatoryCount = mandatoryItems.filter((item) => item.completed).length;
  const totalCompletedCount = items.filter((item) => item.completed).length;

  const readinessPercentage = Math.round((totalCompletedCount / items.length) * 100);
  const blockedSignals = detectSensitiveDocumentOrPii(publicNotes);
  const safeNotes = redactSensitiveDocumentInfo(publicNotes);

  return {
    totalItems: items.length,
    completedItems: totalCompletedCount,
    mandatoryItemsCount: mandatoryItems.length,
    completedMandatoryCount,
    allMandatoryCompleted: completedMandatoryCount === mandatoryItems.length,
    readinessPercentage,
    items,
    safeNotes,
    detectedSensitiveSignalsInNotes: blockedSignals,
    storesDocumentsByDefault: false,
    makesMedicalEligibilityDecisions: false,
    documentProtectionPolicy: DOCUMENT_PROTECTION_POLICY,
  };
}

/**
 * Builds an XSS-safe offline printable preparation sheet where disability certificates,
 * UDID numbers, identity numbers, passenger/escort names, and PNRs remain strictly
 * unstored offline placeholders.
 */
export function buildOfflineDivyangjanPrepSheetHtml({
  checkedItemIds = [],
  publicNotes = '',
  bookingChannel = 'irctc_online',
  withEscort = false,
} = {}) {
  const checklist = evaluateConcessionPreparationChecklist({ checkedItemIds, publicNotes });
  const plan = prepareDivyangjanBookingPlan({ bookingChannel, withEscort });

  const categoryRows = INDIAN_RAILWAYS_CONCESSION_CATEGORIES.map(
    (cat) =>
      `<li><strong>${escapeHtml(cat.title)}</strong> — Escort: ${escapeHtml(
        cat.escortCondition
      )} <em>(${escapeHtml(cat.applicationPortal)})</em></li>`
  ).join('');

  const certStepRows = CERTIFICATE_AND_ID_CARD_STEPS.map(
    (step) =>
      `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
        step.action
      )} <em>(${escapeHtml(step.officialPortal)})</em></li>`
  ).join('');

  const bookingStepRows = BOOKING_PREPARATION_STEPS.map(
    (step) =>
      `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
        step.action
      )} <em>(${escapeHtml(step.officialPortal)})</em></li>`
  ).join('');

  const contactRows = PUBLISHED_ACCESSIBILITY_CONTACTS.map(
    (c) =>
      `<li><strong>${escapeHtml(c.name)}</strong> (${escapeHtml(c.scope)}): ${escapeHtml(
        c.contactChannel
      )} — ${escapeHtml(c.officialUrl)}</li>`
  ).join('');

  const checklistRows = checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>(${escapeHtml(
          item.domain.toUpperCase()
        )})</strong> ${escapeHtml(item.label)}</li>`
    )
    .join('');

  const safeNoteBlock = checklist.safeNotes
    ? `<p><strong>Redacted Local Preparation Note:</strong> ${escapeHtml(checklist.safeNotes)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3361_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3361_METADATA.title)}</h1>
  <p><strong>Medical Boundary:</strong> ${escapeHtml(NO_MEDICAL_DECISION_DISCLAIMER)}</p>
  <p><strong>Document Protection Rule:</strong> ${escapeHtml(DOCUMENT_PROTECTION_POLICY)}</p>
  <p><strong>Planned Channel:</strong> ${escapeHtml(plan.bookingChannel)} | <strong>Escort Included:</strong> ${
    plan.withEscort ? 'Yes' : 'No'
  }</p>

  <h2>Private Offline Document Box (Fill on Paper / Official Portals Only — Do Not Store Here)</h2>
  <ul>
    <li>Passenger Legal Name: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
    <li>UDID Number &amp; Disability Certificate Number: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
    <li>Indian Railways Divyangjan Photo ID Card Number &amp; Validity: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
    <li>Aadhaar / Government Photo ID Number: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
    <li>Escort Legal Name &amp; Government Photo ID Number: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
    <li>PNR / Ticket Reference: [FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]</li>
  </ul>

  <h2>Indian Railways Concession Categories (Official Reference)</h2>
  <ul>${categoryRows}</ul>

  <h2>Certificate &amp; Divyangjan Photo ID Card Steps</h2>
  <ol>${certStepRows}</ol>

  <h2>IRCTC &amp; PRS Counter Booking Steps</h2>
  <ol>${bookingStepRows}</ol>

  <h2>Published Station Assistance &amp; Accessibility Contacts</h2>
  <ul>${contactRows}</ul>

  <h2>Preparation Checklist (${escapeHtml(checklist.readinessPercentage)}%)</h2>
  <ul>${checklistRows}</ul>
  ${safeNoteBlock}
</body>
</html>`;
}

/**
 * Returns the complete Railway Divyangjan Concession Certificate and Booking
 * Preparation Guide overview with freshness-checked portals and contacts.
 */
export function getRailwayDivyangjanGuideOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();

  const officialPortals = OFFICIAL_DIVYANGJAN_RAIL_PORTALS.map((portal) => ({
    ...portal,
    freshness: evaluateSourceFreshness(portal.lastVerified, referenceDate),
  }));

  const publishedContacts = PUBLISHED_ACCESSIBILITY_CONTACTS.map((contact) => ({
    ...contact,
    freshness: evaluateSourceFreshness(contact.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3361_METADATA,
    medicalDecisionDisclaimer: NO_MEDICAL_DECISION_DISCLAIMER,
    documentProtectionPolicy: DOCUMENT_PROTECTION_POLICY,
    officialPortals,
    concessionCategories: INDIAN_RAILWAYS_CONCESSION_CATEGORIES,
    otherFacilities: OTHER_DIVYANGJAN_RAIL_FACILITIES,
    cardValidityRules: CARD_VALIDITY_RULES,
    certificateAndIdCardSteps: CERTIFICATE_AND_ID_CARD_STEPS,
    bookingPreparationSteps: BOOKING_PREPARATION_STEPS,
    stationAssistanceServices: STATION_ASSISTANCE_SERVICES,
    publishedAccessibilityContacts: publishedContacts,
    checklistItems: DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS,
  };
}

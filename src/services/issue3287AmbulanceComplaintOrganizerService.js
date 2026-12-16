/**
 * issue3287AmbulanceComplaintOrganizerService.js
 *
 * Issue #3287: Ambulance Service Charge Disclosure and Response-Delay Complaint Organizer.
 *
 * Helps citizens organize ambulance booking details, quoted vs. billed charges,
 * optional local-only receipt references, and response timelines for service or
 * billing complaints while:
 *   1. Distinguishing public emergency response (108/102/112/NHAI 1033) from
 *      private ambulance services;
 *   2. Capturing only optional, local incident notes and receipt references
 *      with automatic PII redaction and no raw file/PII collection;
 *   3. Linking to the relevant state health authority and consumer grievance
 *      channels (NCH 1915, e-Daakhil, CPGRAMS, State Health/NHM portals);
 *   4. Displaying emergency helplines prominently and never delaying emergency care.
 */

export const ISSUE_3287_METADATA = Object.freeze({
  issueNumber: 3287,
  title: 'Ambulance Service Charge Disclosure and Response-Delay Complaint Organizer',
  domain: 'healthcare-emergency-grievance',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  optionalNotesAndReceiptsOnly: true,
  collectsSensitivePII: false,
  neverDelaysEmergencyCare: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const EMERGENCY_CARE_FIRST_NOTICE =
  'MEDICAL EMERGENCY FIRST: Never delay calling 112, 108, or 102 or seeking urgent medical care to negotiate charges, collect receipts, or fill out complaint notes. Ensure the patient is safe and receiving medical attention before organizing billing or response-delay records.';

export const PRIVACY_AND_LOCAL_NOTES_NOTICE =
  'All incident notes and receipt references are strictly optional and kept local to your device. Never upload raw hospital/clinical records or enter Aadhaar, PAN, personal phone numbers, email addresses, bank/card numbers, UPI PINs, or OTPs. Submit unredacted receipts only through official government portals.';

export const PROMINENT_EMERGENCY_HELPLINES = Object.freeze([
  {
    id: 'erss-112',
    number: '112',
    serviceName: 'National Emergency Response Support System (ERSS)',
    coverage: 'All States & Union Territories (Police, Fire & Ambulance)',
    hours: '24x7',
    tollFree: true,
    priority: 1,
    officialUrl: 'https://112.gov.in',
    lastVerified: '2026-12-16',
    whenToCall: 'Any life-threatening emergency, road trauma, or when local ambulance numbers are unreachable.',
  },
  {
    id: 'nhm-108',
    number: '108',
    serviceName: 'Emergency Medical & Ambulance Service (NHM / State EMS)',
    coverage: 'Free 24x7 emergency trauma & critical care ambulance across participating States/UTs',
    hours: '24x7',
    tollFree: true,
    priority: 2,
    officialUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-16',
    whenToCall: 'Acute medical emergencies, accidents, cardiac/respiratory distress, or critical hospital transfer.',
  },
  {
    id: 'jssk-102',
    number: '102',
    serviceName: 'National Ambulance Service — Maternal & Newborn (JSSK)',
    coverage: 'Free public transport for pregnant women, mothers, and sick newborns',
    hours: '24x7',
    tollFree: true,
    priority: 3,
    officialUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-16',
    whenToCall: 'Obstetric/maternity transport from home to public health facility, inter-facility transfer, and drop-back.',
  },
  {
    id: 'nhai-1033',
    number: '1033',
    serviceName: 'National Highway Helpline (NHAI Ambulance & Trauma)',
    coverage: 'National Highways across India',
    hours: '24x7',
    tollFree: true,
    priority: 4,
    officialUrl: 'https://nhai.gov.in',
    lastVerified: '2026-12-16',
    whenToCall: 'Medical emergencies or accidents occurring on National Highways.',
  },
]);

export const OFFICIAL_AMBULANCE_SOURCES = Object.freeze([
  {
    id: 'erss-112-portal',
    title: 'Emergency Response Support System (ERSS - 112)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://112.gov.in',
    helpline: '112',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Unified 24x7 emergency police, fire, and ambulance dispatch across India.',
  },
  {
    id: 'nhm-ambulance-services',
    title: 'National Health Mission (NHM) — Emergency Referral Transport (108 / 102)',
    authority: 'Ministry of Health and Family Welfare, Government of India',
    url: 'https://nhm.gov.in',
    helpline: '108 / 102',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Public 108 Emergency Medical Response Service and 102 JSSK free maternal/newborn ambulance norms.',
  },
  {
    id: 'mohfw-portal',
    title: 'Ministry of Health and Family Welfare (MoHFW) — Clinical Establishments & Public Health',
    authority: 'Ministry of Health and Family Welfare, Government of India',
    url: 'https://mohfw.gov.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'National healthcare standards, patient charter guidance, and state health authority coordination.',
  },
  {
    id: 'national-consumer-helpline',
    title: 'National Consumer Helpline (NCH)',
    authority: 'Department of Consumer Affairs, Government of India',
    url: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Grievances against private ambulance operators or private hospitals for overcharging, undisclosed fees, or deficiency in service.',
  },
  {
    id: 'edaakhil-consumer-commission',
    title: 'e-Daakhil — Consumer Disputes Redressal Commission Filing Portal',
    authority: 'National Consumer Disputes Redressal Commission (NCDRC)',
    url: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Formal consumer complaint filing under the Consumer Protection Act, 2019 for billing/service-deficiency compensation.',
  },
  {
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Escalation for public 108/102/government hospital ambulance delays, refusal, or improper fee demands.',
  },
  {
    id: 'nhai-highway-helpline',
    title: 'National Highways Authority of India (NHAI) — 1033 Helpline',
    authority: 'Ministry of Road Transport and Highways, Government of India',
    url: 'https://nhai.gov.in',
    helpline: '1033',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Highway ambulance dispatch and complaints regarding NHAI patrol/ambulance response.',
  },
]);

export const AMBULANCE_SERVICE_TYPES = Object.freeze({
  PUBLIC_EMERGENCY: 'public_emergency',
  PRIVATE_AMBULANCE: 'private_ambulance',
});

export const AMBULANCE_SERVICE_DISTINCTIONS = Object.freeze([
  {
    serviceType: AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
    title: 'Public Emergency Response Ambulance (108 / 102 / Gov. Hospital / NHAI 1033)',
    examples: [
      'State 108 Emergency Response Service (NHM)',
      '102 JSSK Maternal & Newborn Ambulance',
      '112 ERSS-dispatched Medical Ambulance',
      'Government Hospital / Municipal Corporation Ambulance',
      'NHAI 1033 Highway Trauma Ambulance',
    ],
    chargePolicy:
      '108 and 102 services under National Health Mission are free of cost to citizens; government/municipal hospital ambulances follow officially notified nominal user charges (with BPL/JSSK exemptions). Crew cannot demand informal cash, fuel money, or surge fees.',
    disclosureExpectation:
      'Dispatch reference/caller log time, vehicle/call-centre ID, and official government receipt (only where a notified govt user fee applies).',
    commonComplaintTriggers: [
      'Excessive dispatch or arrival delay after call confirmation',
      'Refusal to dispatch or refusal to transfer to nearest appropriate public hospital',
      'Illegal cash or fuel demand by crew on a free 108/102 service',
      'Non-functional oxygen, stretcher, or basic life-support equipment',
    ],
    primaryChannels: [
      'State Health Department / NHM State 108-102 Nodal Officer & State Health Helpline (104 where active)',
      'District Chief Medical Officer (CMO) / Civil Surgeon',
      'State Public Grievance Portal & CPGRAMS (https://pgportal.gov.in)',
    ],
  },
  {
    serviceType: AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
    title: 'Private Ambulance Service (Private Operator / Private Hospital / App Aggregator)',
    examples: [
      'Independent private BLS/ALS/ICU/hearse ambulance operators',
      'Private hospital-owned or outsourced ambulances',
      'App-based or aggregator ambulance bookings',
      'Private inter-city or air/road patient transfer providers',
    ],
    chargePolicy:
      'Commercial operator-quoted tariff (base charge, per-km rate, waiting/detention fee, oxygen/ventilator/paramedic equipment fee, night/toll charges) subject to any state-notified maximum ambulance tariff caps.',
    disclosureExpectation:
      'Clear pre-trip written/message quote (base + per-km + equipment/waiting schedule), vehicle level (BLS/ALS/Patient Transport), and an itemized final bill/receipt.',
    commonComplaintTriggers: [
      'Final bill significantly exceeds pre-dispatch quote without disclosed reason',
      'Undisclosed add-ons (oxygen, PPE, sanitisation, waiting, night surcharge) added after transit',
      'Refusal to issue an itemized receipt or GST/operator bill',
      'Billing ALS/ventilator rates when basic transport or non-functional gear was provided',
      'Delayed arrival after guaranteed/paid booking confirmation',
    ],
    primaryChannels: [
      'National Consumer Helpline (1915 / https://consumerhelpline.gov.in)',
      'Consumer Disputes Redressal Commission via e-Daakhil (https://edaakhil.nic.in)',
      'State Health / Clinical Establishments Nodal Authority (for hospital-linked or capped-tariff violations)',
      'State Transport Department / RTO (for permit or notified fare-cap violations)',
    ],
  },
]);

export const STATE_HEALTH_AND_CONSUMER_CHANNELS = Object.freeze([
  {
    stateCode: 'NATIONAL',
    stateName: 'National / All-India Fallback',
    publicHelplines: ['112', '108', '102', '1033'],
    stateHealthAuthority: 'National Health Mission (NHM) & Ministry of Health and Family Welfare',
    stateHealthUrl: 'https://nhm.gov.in',
    stateGrievancePortalName: 'CPGRAMS (Centralised Public Grievance Redress and Monitoring System)',
    stateGrievanceUrl: 'https://pgportal.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    publicHelplines: ['112', '108', '102'],
    stateHealthAuthority: 'Department of Medical, Health & Family Welfare, Govt. of Uttar Pradesh (108/102 NHM UP)',
    stateHealthUrl: 'https://uphealth.up.gov.in',
    stateGrievancePortalName: 'Jansunwai Samadhan (UP Integrated Grievance Redressal)',
    stateGrievanceUrl: 'https://jansunwai.up.nic.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'DL',
    stateName: 'Delhi',
    publicHelplines: ['112', '108', '102'],
    stateHealthAuthority: 'Directorate General of Health Services / CATS (Centralized Accident & Trauma Services), Govt. of NCT of Delhi',
    stateHealthUrl: 'https://health.delhi.gov.in',
    stateGrievancePortalName: 'Delhi Public Grievance Monitoring System (PGMS)',
    stateGrievanceUrl: 'https://pgms.delhi.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'MH',
    stateName: 'Maharashtra',
    publicHelplines: ['112', '108', '102', '104'],
    stateHealthAuthority: 'Public Health Department, Govt. of Maharashtra (MEMS 108)',
    stateHealthUrl: 'https://arogya.maharashtra.gov.in',
    stateGrievancePortalName: 'Aaple Sarkar Grievance Portal, Govt. of Maharashtra',
    stateGrievanceUrl: 'https://grievances.maharashtra.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'KA',
    stateName: 'Karnataka',
    publicHelplines: ['112', '108', '104'],
    stateHealthAuthority: 'Department of Health & Family Welfare, Govt. of Karnataka (Arogya Kavacha 108)',
    stateHealthUrl: 'https://karhfw.gov.in',
    stateGrievancePortalName: 'Karnataka Integrated Public Grievance Redressal System (IPGRS)',
    stateGrievanceUrl: 'https://ipgrs.karnataka.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    publicHelplines: ['112', '108', '102', '104'],
    stateHealthAuthority: 'Health & Family Welfare Department, Govt. of Tamil Nadu (TNHSP 108)',
    stateHealthUrl: 'https://tnhealth.tn.gov.in',
    stateGrievancePortalName: 'Tamil Nadu CM Cell / Mudhalvarin Mugavari Grievance Portal',
    stateGrievanceUrl: 'https://cmhelpline.tnega.org',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'WB',
    stateName: 'West Bengal',
    publicHelplines: ['112', '108', '102'],
    stateHealthAuthority: 'Department of Health & Family Welfare, Govt. of West Bengal (Nischay Yan 102 / 108)',
    stateHealthUrl: 'https://wbhealth.gov.in',
    stateGrievancePortalName: 'CPGRAMS & West Bengal Health Grievance Channel',
    stateGrievanceUrl: 'https://pgportal.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'GJ',
    stateName: 'Gujarat',
    publicHelplines: ['112', '108', '104'],
    stateHealthAuthority: 'Health & Family Welfare Department, Govt. of Gujarat (GVK EMRI 108)',
    stateHealthUrl: 'https://gujhealth.gujarat.gov.in',
    stateGrievancePortalName: 'SWAGAT Online Public Grievance Portal, Gujarat',
    stateGrievanceUrl: 'https://swagat.gujarat.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    publicHelplines: ['112', '108', '104'],
    stateHealthAuthority: 'Medical, Health & Family Welfare Department, Govt. of Rajasthan',
    stateHealthUrl: 'https://health.rajasthan.gov.in',
    stateGrievancePortalName: 'Rajasthan Sampark Public Grievance Portal',
    stateGrievanceUrl: 'https://sampark.rajasthan.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'BR',
    stateName: 'Bihar',
    publicHelplines: ['112', '108', '102', '104'],
    stateHealthAuthority: 'Health Department, Govt. of Bihar (102 Ambulance Services)',
    stateHealthUrl: 'https://state.bihar.gov.in/health',
    stateGrievancePortalName: 'Bihar Public Grievance Redressal Portal (Lok Shikayat)',
    stateGrievanceUrl: 'https://lokshikayat.bihar.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'KL',
    stateName: 'Kerala',
    publicHelplines: ['112', '108', '1056'],
    stateHealthAuthority: 'Directorate of Health Services, Govt. of Kerala (Kaniv 108)',
    stateHealthUrl: 'https://dhs.kerala.gov.in',
    stateGrievancePortalName: 'Kerala Chief Minister Public Grievance Redressal Cell',
    stateGrievanceUrl: 'https://cmo.kerala.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
  {
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    publicHelplines: ['112', '108', '104'],
    stateHealthAuthority: 'Public Health & Medical Education Department, Govt. of Madhya Pradesh',
    stateHealthUrl: 'https://health.mp.gov.in',
    stateGrievancePortalName: 'MP CM Helpline (181) & Grievance Portal',
    stateGrievanceUrl: 'https://cmhelpline.mp.gov.in',
    consumerGrievancePortalName: 'National Consumer Helpline (1915) & e-Daakhil',
    consumerGrievanceUrl: 'https://consumerhelpline.gov.in',
    consumerCommissionUrl: 'https://edaakhil.nic.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
  },
]);

export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankOrCard', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'secretOrOtp', regex: /\b(otp|pin|password|cvv)\s*[:=]\s*\S+/gi, replacement: '$1:[REDACTED]' },
]);

export const BLOCKED_RAW_PII_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'phone',
  'patientPhone',
  'callerPhone',
  'email',
  'patientName',
  'patientDiagnosis',
  'medicalRecord',
  'clinicalNotes',
  'bankAccount',
  'cardNumber',
  'upiPin',
  'otp',
  'password',
  'rawReceiptFile',
  'photoDataUrl',
]);

export const COMPLAINT_FOCUS_TYPES = Object.freeze({
  OVERCHARGING_OR_UNDISCLOSED_FEES: 'overcharging_or_undisclosed_fees',
  FREE_SERVICE_CASH_DEMAND: 'free_service_cash_demand',
  RESPONSE_OR_DISPATCH_DELAY: 'response_or_dispatch_delay',
  EQUIPMENT_OR_SERVICE_DEFICIENCY: 'equipment_or_service_deficiency',
  RECEIPT_REFUSAL: 'receipt_refusal',
});

function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseFiniteNonNegative(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return Number.NaN;
  return roundCurrency(num);
}

/**
 * Checks whether a string contains sensitive PII such as Aadhaar, PAN, phone,
 * email, bank/card numbers, or OTP/password secrets.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Redacts sensitive personal, financial, or credential tokens from local notes
 * or reference strings.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Evaluates source freshness against MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const ageDays = Math.floor((referenceDate.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { status: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { status: 'fresh', ageDays, needsReview: false };
  }
  return { status: 'stale', ageDays, needsReview: true };
}

/**
 * Ensures emergency care is never delayed by billing disputes or complaint
 * documentation, and returns prominent emergency helplines.
 */
export function assessEmergencyFirst(indicators = {}) {
  const safeIndicators = indicators && typeof indicators === 'object' ? indicators : {};
  const isEmergencyNow = Boolean(
    safeIndicators.activeEmergency ||
      safeIndicators.patientInDanger ||
      safeIndicators.waitingForAmbulanceNow ||
      safeIndicators.ongoingMedicalTransfer
  );

  return {
    urgentActionRequired: isEmergencyNow,
    stopOrganizingAndSeekCare: isEmergencyNow,
    neverDelaysEmergencyCare: true,
    emergencyNotice: EMERGENCY_CARE_FIRST_NOTICE,
    prominentHelplines: PROMINENT_EMERGENCY_HELPLINES,
    immediateGuidance: isEmergencyNow
      ? [
          'Call 112 (All-in-One Emergency) or 108 (Emergency Ambulance) or 102 (Maternal/Newborn) immediately.',
          'Do not pause medical care, dispatch, or hospital admission to dispute charges or record complaint details.',
          'Once the patient is under medical care, return to organize timestamps, quoted charges, and optional local receipt references.',
        ]
      : [
          'If anyone still needs urgent medical help right now, dial 112, 108, or 102 before filing or organizing any complaint.',
          'Use this organizer only after emergency care has been secured.',
        ],
  };
}

/**
 * Distinguishes public emergency ambulance response from private ambulance
 * services, returning fee policy, disclosure rules, and escalation paths.
 */
export function distinguishAmbulanceService(input = {}) {
  const safeInput =
    typeof input === 'string'
      ? { serviceType: input }
      : input && typeof input === 'object'
        ? input
        : {};

  const rawType = String(safeInput.serviceType || '').trim().toLowerCase();
  const hintText = `${rawType} ${String(safeInput.providerHint || '')}`.trim().toLowerCase();

  let detectedType = null;
  if (
    rawType === AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY ||
    /\b(108|102|112|1033|nhm|govt|government|public|municipal|cats|emri|jssk)\b/.test(hintText)
  ) {
    detectedType = AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY;
  } else if (
    rawType === AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE ||
    /\b(private|aggregator|app|hospital_ambulance|commercial|charter)\b/.test(hintText)
  ) {
    detectedType = AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE;
  }

  const profile = AMBULANCE_SERVICE_DISTINCTIONS.find((d) => d.serviceType === detectedType) || null;

  return {
    classified: Boolean(profile),
    serviceType: profile ? profile.serviceType : 'unclassified',
    isPublicEmergency: detectedType === AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
    isPrivateAmbulance: detectedType === AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
    profile,
    allDistinctions: AMBULANCE_SERVICE_DISTINCTIONS,
    clarificationPrompt: profile
      ? null
      : 'Specify whether the ambulance was a public emergency service (108/102/112/Govt/1033) or a private operator/hospital ambulance.',
  };
}

/**
 * Compares quoted charges vs. billed charges and itemized surcharges while
 * enforcing public-vs-private charge expectations.
 */
export function compareQuotedVsBilledCharges(input = {}) {
  const safe = input && typeof input === 'object' ? input : {};
  const serviceCheck = distinguishAmbulanceService(safe.serviceType || safe.providerHint);
  const quotedChargeInr = parseFiniteNonNegative(safe.quotedChargeInr);
  const billedChargeInr = parseFiniteNonNegative(safe.billedChargeInr);

  const breakdownFields = {
    baseFareInr: parseFiniteNonNegative(safe.baseFareInr),
    distanceChargeInr: parseFiniteNonNegative(safe.distanceChargeInr),
    equipmentChargeInr: parseFiniteNonNegative(safe.equipmentChargeInr),
    waitingChargeInr: parseFiniteNonNegative(safe.waitingChargeInr),
    otherSurchargesInr: parseFiniteNonNegative(safe.otherSurchargesInr),
  };

  const errors = [];
  if (Number.isNaN(quotedChargeInr)) errors.push('quotedChargeInr must be a non-negative number.');
  if (Number.isNaN(billedChargeInr)) errors.push('billedChargeInr must be a non-negative number.');
  for (const [field, val] of Object.entries(breakdownFields)) {
    if (Number.isNaN(val)) errors.push(`${field} must be a non-negative number.`);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const itemizedValues = Object.values(breakdownFields).filter((v) => v !== null);
  const itemizedSumInr = itemizedValues.length
    ? roundCurrency(itemizedValues.reduce((acc, v) => acc + v, 0))
    : null;

  let discrepancyInr = null;
  let billingStatus = 'insufficient_charge_details';

  if (serviceCheck.isPublicEmergency && billedChargeInr !== null && billedChargeInr > 0) {
    discrepancyInr = billedChargeInr;
    billingStatus = 'public_service_improper_charge_reported';
  } else if (quotedChargeInr !== null && billedChargeInr !== null) {
    discrepancyInr = roundCurrency(billedChargeInr - quotedChargeInr);
    if (discrepancyInr > 0) {
      billingStatus = 'billed_above_quote';
    } else if (discrepancyInr === 0) {
      billingStatus = 'matches_quote';
    } else {
      billingStatus = 'billed_below_quote';
    }
  } else if (billedChargeInr !== null && quotedChargeInr === null) {
    billingStatus = 'no_prior_quote_disclosed';
  }

  const undisclosedSurchargeInr =
    itemizedSumInr !== null && billedChargeInr !== null && billedChargeInr > itemizedSumInr
      ? roundCurrency(billedChargeInr - itemizedSumInr)
      : 0;

  return {
    valid: true,
    errors: [],
    serviceType: serviceCheck.serviceType,
    quotedChargeInr,
    billedChargeInr,
    discrepancyInr,
    itemizedSumInr,
    undisclosedSurchargeInr,
    billingStatus,
    breakdown: breakdownFields,
    receiptIssued: safe.receiptIssued === undefined ? null : Boolean(safe.receiptIssued),
  };
}

/**
 * Builds a deterministic chronological response timeline and computes dispatch,
 * arrival, and transit durations in minutes.
 */
export function buildResponseTimeline(timelineInput = {}) {
  const safe = timelineInput && typeof timelineInput === 'object' ? timelineInput : {};
  const stages = [
    { key: 'callPlacedAt', label: 'Emergency / Booking Call Placed' },
    { key: 'dispatchConfirmedAt', label: 'Dispatch / Booking Confirmed' },
    { key: 'ambulanceArrivedAt', label: 'Ambulance Arrived at Pickup' },
    { key: 'hospitalReachedAt', label: 'Reached Destination Hospital' },
  ];

  const errors = [];
  const parsedMs = {};
  const events = [];

  for (const stage of stages) {
    const raw = safe[stage.key];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      parsedMs[stage.key] = null;
      continue;
    }
    const ms = Date.parse(raw);
    if (Number.isNaN(ms)) {
      errors.push(`${stage.key} must be a valid ISO-8601 date/time string.`);
      continue;
    }
    parsedMs[stage.key] = ms;
    events.push({ stage: stage.key, label: stage.label, timestamp: new Date(ms).toISOString() });
  }

  let promisedEtaMinutes = null;
  if (safe.promisedEtaMinutes !== undefined && safe.promisedEtaMinutes !== null && safe.promisedEtaMinutes !== '') {
    const eta = Number(safe.promisedEtaMinutes);
    if (!Number.isFinite(eta) || eta < 0) {
      errors.push('promisedEtaMinutes must be a non-negative number.');
    } else {
      promisedEtaMinutes = Math.round(eta);
    }
  }

  const orderedKeys = stages.map((s) => s.key).filter((k) => parsedMs[k] !== null && parsedMs[k] !== undefined);
  for (let i = 1; i < orderedKeys.length; i += 1) {
    if (parsedMs[orderedKeys[i]] < parsedMs[orderedKeys[i - 1]]) {
      errors.push(`${orderedKeys[i]} cannot be earlier than ${orderedKeys[i - 1]}.`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, events: [] };
  }

  const diffMinutes = (startKey, endKey) => {
    if (parsedMs[startKey] == null || parsedMs[endKey] == null) return null;
    return Math.round((parsedMs[endKey] - parsedMs[startKey]) / 60000);
  };

  const dispatchDelayMinutes = diffMinutes('callPlacedAt', 'dispatchConfirmedAt');
  const dispatchToArrivalMinutes = diffMinutes('dispatchConfirmedAt', 'ambulanceArrivedAt');
  const totalResponseMinutes = diffMinutes('callPlacedAt', 'ambulanceArrivedAt');
  const totalTransitMinutes = diffMinutes('ambulanceArrivedAt', 'hospitalReachedAt');
  const exceededPromisedEtaByMinutes =
    promisedEtaMinutes !== null && totalResponseMinutes !== null
      ? Math.max(0, totalResponseMinutes - promisedEtaMinutes)
      : null;

  return {
    valid: true,
    errors: [],
    events,
    promisedEtaMinutes,
    metrics: {
      dispatchDelayMinutes,
      dispatchToArrivalMinutes,
      totalResponseMinutes,
      totalTransitMinutes,
      exceededPromisedEtaByMinutes,
    },
    hasDelayConcern:
      (exceededPromisedEtaByMinutes !== null && exceededPromisedEtaByMinutes > 0) ||
      (totalResponseMinutes !== null && totalResponseMinutes > 30),
  };
}

/**
 * Links citizens to the relevant state health authority and consumer grievance
 * channels based on state code/name and ambulance service type.
 */
export function locateStateComplaintChannels({ state = 'NATIONAL', serviceType = null, complaintFocus = null } = {}) {
  const query = typeof state === 'string' ? state.trim().toLowerCase() : '';
  const matched =
    STATE_HEALTH_AND_CONSUMER_CHANNELS.find(
      (entry) =>
        entry.stateCode.toLowerCase() === query ||
        entry.stateName.toLowerCase() === query
    ) || STATE_HEALTH_AND_CONSUMER_CHANNELS[0];

  const isFallback = matched.stateCode === 'NATIONAL' && query !== '' && query !== 'national';
  const serviceInfo = distinguishAmbulanceService(serviceType);

  const recommendedOrder = serviceInfo.isPrivateAmbulance
    ? [
        {
          channelType: 'consumer_helpline',
          name: matched.consumerGrievancePortalName,
          url: matched.consumerGrievanceUrl,
          helpline: '1915 / 1800-11-4000',
          reason: 'Primary channel for private ambulance overcharging, undisclosed fees, receipt refusal, or service deficiency.',
        },
        {
          channelType: 'consumer_commission',
          name: 'e-Daakhil (Consumer Disputes Redressal Commission)',
          url: matched.consumerCommissionUrl,
          reason: 'Formal consumer complaint filing with booking quote, receipt references, and timeline evidence.',
        },
        {
          channelType: 'state_health_authority',
          name: matched.stateHealthAuthority,
          url: matched.stateHealthUrl,
          reason: 'For private hospital-attached ambulances or state-notified ambulance tariff cap violations.',
        },
      ]
    : [
        {
          channelType: 'state_health_authority',
          name: matched.stateHealthAuthority,
          url: matched.stateHealthUrl,
          helpline: matched.publicHelplines.join(', '),
          reason: 'Primary authority for public 108/102/government ambulance response delays, dispatch refusals, or improper fee demands.',
        },
        {
          channelType: 'state_or_central_grievance',
          name: matched.stateGrievancePortalName,
          url: matched.stateGrievanceUrl,
          reason: 'Official state/central public grievance escalation portal with call reference and timeline.',
        },
        {
          channelType: 'consumer_helpline',
          name: matched.consumerGrievancePortalName,
          url: matched.consumerGrievanceUrl,
          helpline: '1915 / 1800-11-4000',
          reason: 'Alternative consumer redressal route if a private/outsourced operator charged unauthorized commercial fees.',
        },
      ];

  return {
    stateCode: matched.stateCode,
    stateName: matched.stateName,
    usedNationalFallback: isFallback,
    serviceType: serviceInfo.serviceType,
    complaintFocus: complaintFocus || null,
    publicHelplines: matched.publicHelplines,
    stateHealthAuthority: {
      name: matched.stateHealthAuthority,
      url: matched.stateHealthUrl,
    },
    stateGrievancePortal: {
      name: matched.stateGrievancePortalName,
      url: matched.stateGrievanceUrl,
    },
    consumerGrievanceChannel: {
      name: matched.consumerGrievancePortalName,
      url: matched.consumerGrievanceUrl,
      commissionUrl: matched.consumerCommissionUrl,
      helpline: '1915 / 1800-11-4000',
    },
    recommendedOrder,
    freshness: evaluateSourceFreshness(matched.lastVerified),
  };
}

/**
 * Organizes optional, local-only booking details, quoted vs. billed charges,
 * receipt references, response timeline, and state/consumer grievance links.
 */
export function organizeAmbulanceComplaintPacket(input = {}) {
  const safe = input && typeof input === 'object' ? input : {};
  const emergencyAssessment = assessEmergencyFirst(safe);
  const serviceClassification = distinguishAmbulanceService({
    serviceType: safe.serviceType,
    providerHint: safe.providerHint || safe.operatorType,
  });

  const blockedFields = [];
  for (const field of BLOCKED_RAW_PII_FIELDS) {
    if (safe[field] !== undefined && safe[field] !== null && String(safe[field]).trim() !== '') {
      blockedFields.push(field);
    }
  }

  const rawNotes = typeof safe.incidentNotes === 'string' ? safe.incidentNotes : '';
  const rawReceiptRef = typeof safe.receiptReference === 'string' ? safe.receiptReference : '';
  const rawBookingRef = typeof safe.bookingReference === 'string' ? safe.bookingReference : '';
  const rawOperatorLabel = typeof safe.operatorLabel === 'string' ? safe.operatorLabel : '';

  const piiDetectedInInputs =
    containsSensitivePII(rawNotes) ||
    containsSensitivePII(rawReceiptRef) ||
    containsSensitivePII(rawBookingRef) ||
    containsSensitivePII(rawOperatorLabel);

  const sanitizedLocalRecord = {
    optionalNotesProvided: rawNotes.trim().length > 0,
    optionalReceiptRefProvided: rawReceiptRef.trim().length > 0,
    bookingReference: rawBookingRef ? redactSensitiveText(rawBookingRef) : null,
    receiptReference: rawReceiptRef ? redactSensitiveText(rawReceiptRef) : null,
    operatorLabel: rawOperatorLabel ? redactSensitiveText(rawOperatorLabel) : null,
    incidentNotes: rawNotes ? redactSensitiveText(rawNotes) : null,
    paymentMode: typeof safe.paymentMode === 'string' && safe.paymentMode.trim() ? safe.paymentMode.trim() : null,
    ambulanceLevel: typeof safe.ambulanceLevel === 'string' && safe.ambulanceLevel.trim() ? safe.ambulanceLevel.trim() : null,
  };

  const chargeComparison = compareQuotedVsBilledCharges({
    serviceType: serviceClassification.serviceType,
    quotedChargeInr: safe.quotedChargeInr,
    billedChargeInr: safe.billedChargeInr,
    baseFareInr: safe.baseFareInr,
    distanceChargeInr: safe.distanceChargeInr,
    equipmentChargeInr: safe.equipmentChargeInr,
    waitingChargeInr: safe.waitingChargeInr,
    otherSurchargesInr: safe.otherSurchargesInr,
    receiptIssued: safe.receiptIssued,
  });

  const timeline = buildResponseTimeline({
    callPlacedAt: safe.callPlacedAt,
    dispatchConfirmedAt: safe.dispatchConfirmedAt,
    ambulanceArrivedAt: safe.ambulanceArrivedAt,
    hospitalReachedAt: safe.hospitalReachedAt,
    promisedEtaMinutes: safe.promisedEtaMinutes,
  });

  const grievanceChannels = locateStateComplaintChannels({
    state: safe.state || 'NATIONAL',
    serviceType: serviceClassification.serviceType,
    complaintFocus: safe.complaintFocus,
  });

  const checklist = [
    {
      id: 'emergency-care-secured',
      label: 'Confirm emergency medical care is secured first (call 112 / 108 / 102 if urgent)',
      required: true,
      completed: !emergencyAssessment.urgentActionRequired,
    },
    {
      id: 'service-type-identified',
      label: 'Distinguish public emergency service (108/102/Gov) vs. private operator',
      required: true,
      completed: serviceClassification.classified,
    },
    {
      id: 'booking-and-quote-ref',
      label: 'Record optional local booking/call reference and pre-trip quoted charge (if any)',
      required: false,
      completed: Boolean(sanitizedLocalRecord.bookingReference || chargeComparison.quotedChargeInr !== null),
    },
    {
      id: 'receipt-ref-local',
      label: 'Record optional local receipt/payment reference (keep unredacted bills private for portal submission)',
      required: false,
      completed: sanitizedLocalRecord.optionalReceiptRefProvided,
    },
    {
      id: 'timeline-logged',
      label: 'Log call, dispatch, and arrival timestamps for response-delay complaints',
      required: false,
      completed: timeline.valid && timeline.events.length >= 2,
    },
  ];

  return {
    issueNumber: ISSUE_3287_METADATA.issueNumber,
    localOnly: true,
    remoteUploadEnabled: false,
    optionalNotesAndReceiptsOnly: true,
    privacyNotice: PRIVACY_AND_LOCAL_NOTES_NOTICE,
    emergencyAssessment,
    serviceClassification,
    sanitizedLocalRecord,
    blockedPiiFields: blockedFields,
    piiRedactedFromText: piiDetectedInInputs,
    chargeComparison,
    timeline,
    grievanceChannels,
    checklist,
  };
}

/**
 * Exports a clean, local-only plain-text complaint organizer summary that omits
 * sensitive PII and keeps emergency helplines prominent.
 */
export function exportLocalComplaintSummary(packet) {
  if (!packet || typeof packet !== 'object') {
    throw new Error('A valid organized complaint packet is required.');
  }

  const helplineLine = PROMINENT_EMERGENCY_HELPLINES.map((h) => `${h.number} (${h.serviceName})`).join(' | ');
  const charge = packet.chargeComparison || {};
  const timeline = packet.timeline || {};
  const local = packet.sanitizedLocalRecord || {};
  const channels = packet.grievanceChannels || {};

  const lines = [
    'AMBULANCE SERVICE & BILLING COMPLAINT ORGANIZER (LOCAL ONLY)',
    `EMERGENCY FIRST: ${EMERGENCY_CARE_FIRST_NOTICE}`,
    `Emergency Helplines: ${helplineLine}`,
    `Service Category: ${packet.serviceClassification?.serviceType || 'unclassified'}`,
    `Jurisdiction: ${channels.stateName || 'National'} (${channels.stateCode || 'NATIONAL'})`,
    `Booking Reference (optional): ${local.bookingReference || 'Not provided'}`,
    `Receipt Reference (optional): ${local.receiptReference || 'Not provided'}`,
    `Quoted Charge (INR): ${charge.quotedChargeInr ?? 'Not provided'}`,
    `Billed Charge (INR): ${charge.billedChargeInr ?? 'Not provided'}`,
    `Billing Status: ${charge.billingStatus || 'unknown'}`,
    `Total Response Time (minutes): ${timeline.metrics?.totalResponseMinutes ?? 'Not logged'}`,
    `Local Incident Notes (optional): ${local.incidentNotes || 'None'}`,
    `State Health Authority: ${channels.stateHealthAuthority?.name || ''} (${channels.stateHealthAuthority?.url || ''})`,
    `Consumer Grievance Channel: ${channels.consumerGrievanceChannel?.name || ''} (${channels.consumerGrievanceChannel?.url || ''})`,
    `Privacy Notice: ${PRIVACY_AND_LOCAL_NOTES_NOTICE}`,
  ];

  return {
    localOnly: true,
    containsSensitivePII: false,
    summaryText: lines.join('\n'),
  };
}

/**
 * Returns the complete overview of official ambulance helplines, public vs.
 * private distinctions, verified official sources, and state channels.
 */
export function getAmbulanceComplaintOrganizerOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();
  const sourcesWithFreshness = OFFICIAL_AMBULANCE_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3287_METADATA,
    emergencyCareFirstNotice: EMERGENCY_CARE_FIRST_NOTICE,
    privacyNotice: PRIVACY_AND_LOCAL_NOTES_NOTICE,
    prominentEmergencyHelplines: PROMINENT_EMERGENCY_HELPLINES,
    serviceDistinctions: AMBULANCE_SERVICE_DISTINCTIONS,
    officialSources: sourcesWithFreshness,
    stateChannelsCount: STATE_HEALTH_AND_CONSUMER_CHANNELS.length,
    stateChannels: STATE_HEALTH_AND_CONSUMER_CHANNELS,
  };
}

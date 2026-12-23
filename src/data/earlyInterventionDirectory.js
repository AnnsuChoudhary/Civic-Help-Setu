/**
 * Structured, jurisdiction-aware directory records and scheme navigation rules for
 * Early Intervention Centres & Disability Support Referral Directory for Children (#3700).
 *
 * Rules:
 * - Strictly informational; never claims medical diagnosis or clinical screening.
 * - Clearly separates `medical_care` (clinical early-intervention centres) from
 *   `scheme_navigation` (government disability benefits, UDID, assistive devices, education).
 * - Every factual record carries `issuingAuthority`, `officialSourceUrl`,
 *   `publicationOrEffectiveDate` (or null), `jurisdiction`, `lastVerifiedDate` (or null),
 *   and explicit `status` (`active`, `expired`, `paused`, `unavailable`, `awaiting_verification`).
 * - Unpublished fields remain `null` and must be shown transparently rather than inferred.
 */

export const DIRECTORY_SCHEMA_VERSION = 1;

export const VERIFICATION_STATUSES = Object.freeze([
  'active',
  'expired',
  'paused',
  'unavailable',
  'awaiting_verification',
]);

export const SERVICE_STREAMS = Object.freeze({
  MEDICAL_CARE: 'medical_care',
  SCHEME_NAVIGATION: 'scheme_navigation',
});

export const SERVICE_CATEGORIES = Object.freeze([
  { id: 'early_support', label: 'Early intervention and family support' },
  { id: 'developmental_paediatrics', label: 'Developmental Paediatrics & Medical Review' },
  { id: 'speech_hearing_therapy', label: 'Speech, Language & Audiology Support' },
  { id: 'physiotherapy_occupational', label: 'Physiotherapy & Occupational Therapy' },
  { id: 'vision_low_vision', label: 'Vision & Low-Vision Early Support' },
  { id: 'behavioural_counselling', label: 'Child Development & Family Counselling' },
  { id: 'udid_certification', label: 'UDID Card & Disability Certification Route' },
  { id: 'assistive_devices', label: 'Assistive Devices & Mobility Aids (ADIP)' },
  { id: 'health_insurance_support', label: 'Health Insurance & Therapy Coverage (Niramaya)' },
  { id: 'inclusive_education_linkage', label: 'Inclusive School Readiness & CWSN Support' },
]);

export const REFERRAL_ROUTE_TYPES = Object.freeze([
  { id: 'rbsk_mobile_team', label: 'RBSK Mobile Health Team / Anganwadi / School Referral' },
  { id: 'hospital_paediatric_nicu', label: 'Government Hospital / SNCU / NICU Discharge Referral' },
  { id: 'self_caregiver_walkin', label: 'Caregiver Walk-in / Helpdesk Registration' },
  { id: 'official_portal_application', label: 'Official Government Portal Application' },
  { id: 'school_ie_referral', label: 'Block Resource Centre / Inclusive Education Referral' },
  { id: 'unavailable', label: 'Referral Route Unavailable / Check Official Authority' },
]);

export const APPOINTMENT_POLICIES = Object.freeze([
  { id: 'walk_in_or_referral', label: 'Walk-in or referral slip accepted' },
  { id: 'appointment_required', label: 'Prior appointment or registration token required' },
  { id: 'referral_slip_required', label: 'Referral slip from PHC / CHC / Anganwadi / Hospital required' },
  { id: 'online_registration_first', label: 'Online portal registration required before assessment' },
  { id: 'unavailable', label: 'Appointment requirement unavailable — confirm before visiting' },
]);

/**
 * Structured facility records and scheme navigation rules.
 * Add new state/UT records following docs/EARLY_INTERVENTION_DIRECTORY.md.
 */
const national = { level: 'national', states: [], districts: [], localBody: '' };
const department = 'Department of Empowerment of Persons with Disabilities';
const checked = '2026-12-23';
const confirmBooking = {
  policy: 'unavailable',
  detail: 'Ask the centre about appointments, referral documents and available services before travelling.',
};

function listing(id, name, issuingAuthority, officialSourceUrl, fields) {
  return {
    id, name, shortTitle: name, issuingAuthority, officialSourceUrl,
    publicationOrEffectiveDate: null,
    lastVerifiedDate: checked,
    expiresAt: null,
    status: 'active',
    jurisdiction: national,
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    ageRange: null,
    appointmentRequirement: confirmBooking,
    exclusionsOrCaveats: 'A listing cannot confirm intake, staffing or an available appointment.',
    ...fields,
  };
}

const framework = listing(
  'national-rbsk-deic-framework',
  'RBSK District Early Intervention Centres (DEICs)',
  'National Health Mission, Ministry of Health and Family Welfare',
  'https://nhm.gov.in/images/pdf/programmes/RBSK/RBSK%202.0_Operational_Guidelines_2026_English.pdf#page=44',
  {
    recordType: 'facility_network',
    publicationOrEffectiveDate: '2026',
    ageRange: { minMonths: 0, maxMonths: 216, label: 'Birth to 18 years under RBSK 2.0' },
    serviceCategories: ['early_support', 'developmental_paediatrics', 'speech_hearing_therapy',
      'physiotherapy_occupational', 'vision_low_vision', 'behavioural_counselling'],
    referralRoute: {
      type: 'rbsk_mobile_team',
      summary: 'The national pathway routes children identified through Anganwadi centres, schools and health facilities to a DEIC for evaluation and follow-up.',
      plainLanguageSummary: 'Ask your Anganwadi, school or health centre how to reach the district team.',
    },
    eligibilitySummary: 'The national age range describes programme scope. Ask the district team to confirm local intake.',
    plainLanguageExplanation: 'Rashtriya Bal Swasthya Karyakram (RBSK) connects families to child development services. Services vary by centre.',
  }
);

// Kerala NHM publishes locations, not individual booking rules or staffing.
const keralaSites = [
  ['Thiruvananthapuram', 'Women and Child Hospital, Thycaud'],
  ['Kollam', 'Government Victoria Hospital, Chinnakkada'],
  ['Pathanamthitta', 'Taluk Headquarters Hospital, Thiruvalla'],
  ['Alappuzha', 'General Hospital Compound'],
  ['Kottayam', 'General Hospital'],
  ['Idukki', 'District Hospital, Cheruthony'],
  ['Ernakulam', 'General Hospital, Marine Drive, Kochi'],
  ['Thrissur', 'District Hospital, Wadakkanchery'],
  ['Palakkad', 'Government Women and Child Hospital'],
  ['Malappuram', 'Taluk Headquarters Hospital, Tiroorangadi'],
  ['Kozhikode', 'Government General Hospital, Red Cross Road'],
  ['Wayanad', 'General Hospital, Kalpetta'],
  ['Kannur', 'EKNM Government Women and Child Hospital, Mangattuparamba'],
  ['Kasaragod', 'Government District Hospital, Kanhangad'],
];

const districtCentres = keralaSites.map(([district, hospital]) => listing(
  'kl-deic-' + district.toLowerCase(), district + ' DEIC — ' + hospital,
  'National Health Mission Kerala (Arogyakeralam)',
  'https://arogyakeralam.gov.in/wp-content/uploads/2020/03/DEIC.pdf',
  {
    jurisdiction: { ...national, level: 'district', states: ['Kerala'], districts: [district] },
    serviceCategories: ['early_support'],
    ageRange: { ...framework.ageRange, label: 'National programme scope only, birth to 18. Local age limits unverified.' },
    frameworkId: framework.id,
    referralRoute: { type: 'unavailable', summary: 'Ask the listed hospital which referral pathway it accepts.' },
    eligibilitySummary: 'Local admission criteria are unverified.',
    contactInfo: { officialAddressNote: hospital },
    plainLanguageExplanation: 'Kerala lists this location in an undated directory. Confirm that the centre is operating before visiting.',
  }
));

const institutes = [
  ['tn-niepmd-chennai', 'Tamil Nadu', 'NIEPMD, Chennai'],
  ['tg-niepid-secunderabad', 'Telangana', 'NIEPID, Secunderabad'],
  ['mh-ayjnihhd-mumbai', 'Maharashtra', 'AYJNISHD, Mumbai', 'Mumbai'],
  ['uk-niepvd-dehradun', 'Uttarakhand', 'NIEPVD, Dehradun'],
  ['up-lucknow-crc-early-intervention', 'Uttar Pradesh', 'Composite Regional Centre, Lucknow'],
].map(([id, state, site, district]) => listing(
  id, site + ' — Cross-Disability Early Intervention Centre', department,
  'https://depwd.gov.in/en/cross-disability-early-intervention-centres/',
  {
    jurisdiction: { ...national, level: district ? 'district' : 'state', states: [state], districts: district ? [district] : [] },
    serviceCategories: ['early_support'],
    referralRoute: { type: 'unavailable', summary: 'Ask the institute about first registration and whether a referral is needed.' },
    eligibilitySummary: 'The department discusses early childhood (0–6 years). A centre-specific age cutoff is unverified.',
    plainLanguageExplanation: 'The department lists this centre for early support for children and their families.',
  }
));

function scheme(id, name, category, url, guidance, extra = {}) {
  return listing(id, name, department, url, {
    recordType: 'scheme',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    serviceCategories: [category],
    plainLanguageExplanation: guidance,
    eligibilitySummary: 'Confirm the applicable criteria with the issuing authority.',
    referralRoute: { type: 'unavailable', summary: 'Use the linked official guidance to identify the application route.' },
    appointmentRequirement: { policy: 'unavailable', detail: 'Check whether any in-person step requires booking.' },
    exclusionsOrCaveats: 'This is a scheme enquiry, separate from clinical care.',
    ...extra,
  });
}

export const EARLY_INTERVENTION_RECORDS = Object.freeze([
  framework,
  ...districtCentres,
  ...institutes,
  scheme('national-udid-swavlamban-navigation', 'Unique Disability ID (UDID)', 'udid_certification',
    'https://depwd.gov.in/en/udid-scheme/', 'The UDID scheme covers disability identification and certification.', {
      referralRoute: { type: 'official_portal_application', summary: 'Follow the online registration instructions on the department page.' },
    }),
  scheme('national-trust-niramaya-scheme', 'Niramaya health insurance', 'health_insurance_support',
    'https://thenationaltrust.in/content/innerpage/schemes.php', 'Ask the National Trust about disability categories and enrolment for health insurance.',
    { issuingAuthority: 'The National Trust' }),
  scheme('national-adip-assistive-devices', 'ADIP assistive devices', 'assistive_devices',
    'https://depwd.gov.in/en/adip/', 'Check assistance for obtaining aids and appliances.'),
  scheme('national-samagra-shiksha-cwsn', 'Samagra Shiksha inclusive education', 'inclusive_education_linkage',
    'https://samagra.education.gov.in/docs/ss_implementation.pdf#page=144', 'Ask your school about inclusive education support.',
    { issuingAuthority: 'Ministry of Education' }),
  listing('delhi-state-deic-directory-pending', 'Delhi district DEIC roster — verification pending',
    framework.issuingAuthority, framework.officialSourceUrl, {
      recordType: 'facility_network',
      jurisdiction: { ...national, level: 'state', states: ['Delhi'] },
      status: 'awaiting_verification',
      lastVerifiedDate: null,
      serviceCategories: [],
    }),
]);

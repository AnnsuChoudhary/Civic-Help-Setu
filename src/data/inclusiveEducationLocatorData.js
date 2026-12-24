/**
 * Structured, jurisdiction-aware data for the Inclusive Education Resource Centre
 * and Special Educator Facility Locator (#3699).
 *
 * Non-invention & child-privacy rules:
 * - Every factual scheme rule and facility entry carries its issuing/operating authority,
 *   official HTTPS source URL, publication/effective date when stated, jurisdiction,
 *   last-verified date, and explicit lifecycle status.
 * - District details that have not been verified from a dated official circular remain
 *   null / 'unavailable' / 'awaiting_verification' and are listed under coverageGaps.
 * - Never invent phone numbers, street addresses, educator counts, rupee allowances,
 *   deadlines, or guaranteed outcomes.
 * - Never store or expose children's names, student IDs, clinical diagnoses, or records.
 */

export const LOCATOR_STATUSES = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

export const LOCATOR_STATUS_LIST = Object.freeze([
  LOCATOR_STATUSES.ACTIVE,
  LOCATOR_STATUSES.EXPIRED,
  LOCATOR_STATUSES.PAUSED,
  LOCATOR_STATUSES.UNAVAILABLE,
  LOCATOR_STATUSES.AWAITING_VERIFICATION,
]);

export const STALE_SOURCE_MAX_AGE_DAYS = 180;

export const SERVICE_CATEGORY_META = Object.freeze([
  {
    id: 'resource_centre',
    label: 'Inclusive-Education Resource Centre',
    plainDescription: 'Central or block-level hub supporting schools, teachers, and families of children with disabilities.',
  },
  {
    id: 'special_educator',
    label: 'Special Educator Support',
    plainDescription: 'Trained educators supporting individualised learning plans (IEP), classroom adaptations, or home-based education.',
  },
  {
    id: 'resource_room',
    label: 'School / Block Resource Room',
    plainDescription: 'Dedicated room with accessible learning materials, therapy/sensory tools, or remedial support.',
  },
  {
    id: 'assessment_support',
    label: 'Assessment & Referral Support',
    plainDescription: 'Functional educational assessment, early identification, or referral toward UDID / Medical Board evaluation.',
  },
  {
    id: 'early_intervention',
    label: 'Early Intervention (0–6 years)',
    plainDescription: 'Pre-school developmental support and school-readiness guidance for young children.',
  },
  {
    id: 'assistive_devices',
    label: 'Assistive Devices & Braille / TLM',
    plainDescription: 'Information and referral for Braille kits, hearing/mobility aids, or accessible teaching-learning materials.',
  },
]);

export const AGE_GRADE_BANDS = Object.freeze([
  { id: 'early_childhood', label: '0–6 years (Early Intervention / Balvatika)' },
  { id: 'primary', label: '6–11 years (Classes I–V)' },
  { id: 'upper_primary', label: '11–14 years (Classes VI–VIII)' },
  { id: 'secondary', label: '14–16 years (Classes IX–X)' },
  { id: 'senior_secondary', label: '16–18 years (Classes XI–XII)' },
]);

export const ACCESSIBILITY_FEATURES = Object.freeze([
  { id: 'wheelchairRamp', label: 'Wheelchair ramp' },
  { id: 'accessibleToilet', label: 'Accessible toilet' },
  { id: 'brailleTactileSignage', label: 'Braille / tactile signage' },
  { id: 'signLanguageOrAudioSupport', label: 'Sign-language / audio support' },
  { id: 'groundFloorAccess', label: 'Ground-floor service desk' },
]);

export const PLAIN_LANGUAGE_GLOSSARY = Object.freeze([
  {
    term: 'BRC / CRC',
    meaning: 'Block Resource Centre / Cluster Resource Centre — local school-education support offices that coordinate inclusive-education teachers and resource rooms.',
  },
  {
    term: 'IE-CWSN',
    meaning: 'Inclusive Education for Children with Special Needs — the component under Samagra Shiksha that funds resource support, special educators, and assistive aids.',
  },
  {
    term: 'DEIC / DDRC',
    meaning: 'District Early Intervention Centre (health) / District Disability Rehabilitation Centre (social justice) — district assessment and therapy referral units.',
  },
  {
    term: 'Home-Based Education',
    meaning: 'Structured educator visits for children with severe or multiple disabilities who cannot attend school in person, where arranged by the responsible authority.',
  },
]);

/**
 * Jurisdiction-aware statutory and scheme rules.
 * Every rule records issuingAuthority, officialSourceUrl, publicationDate / effectiveDate
 * when available, jurisdiction, lastVerifiedDate, and status.
 */
const checked = '2026-12-23';
const department = 'Department of Empowerment of Persons with Disabilities';
const framework = 'https://samagra.education.gov.in/docs/ss_implementation.pdf#page=144';
const crossDisability = 'https://depwd.gov.in/en/cross-disability-early-intervention-centres/';
const delhi = 'https://edudel.nic.in/SamagraShiksha/content/2020/inclusiveeducation.pdf#page=71';
const tamilNadu = 'https://kanniyakumari.nic.in/ssa/';
const unknown = 'Unverified. Confirm directly with the responsible office.';

function guidance(id, state, title, issuingAuthority, officialSourceUrl, coveredServices, summary, fields = {}) {
  return {
    id, title, issuingAuthority, officialSourceUrl, coveredServices,
    jurisdiction: { level: state ? 'state' : 'national', state: state || 'All India', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    publicationDate: null, effectiveDate: null, lastVerifiedDate: checked,
    ageGradeCoverage: [], ageGradeLabel: unknown,
    eligibilityCriteria: [], plainLanguageSummary: summary,
    referralRoute: 'Ask the school head which office handles the requested support and what paperwork is needed.',
    unavailableFields: ['Current staffing, appointment times and local admission criteria are unverified.'],
    ...fields,
  };
}

export const INCLUSIVE_EDUCATION_SCHEME_RULES = Object.freeze([
  guidance('samagra-shiksha-ie-cwsn', null, 'Samagra Shiksha — inclusive education',
    'Ministry of Education', framework,
    ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'assistive_devices'],
    'The framework describes support for children with disabilities. Ask the school about the local support team and available learning materials.', {
      ageGradeCoverage: AGE_GRADE_BANDS.map(band => band.id),
      ageGradeLabel: 'Foundational through secondary education. Grade filters are approximate.',
      eligibilityCriteria: [
        'Section 9.3 covers children with disabilities listed under the Rights of Persons with Disabilities Act in government, government-aided and local body schools.',
      ],
    }),
  guidance('cross-disability-centres', null, 'Cross-disability early intervention', department,
    crossDisability, ['early_intervention'], 'The department lists national institutes and regional centres supporting young children and families.', {
      ageGradeCoverage: ['early_childhood'],
      ageGradeLabel: 'Early childhood (0–6 years). Confirm centre-specific intake.',
      referralRoute: 'Ask the institute about first registration and whether a referral is needed.',
    }),
  guidance('delhi-doe-ie-branch', 'Delhi', 'Delhi inclusive education plan — historical reference',
    'Directorate of Education, Delhi', delhi, ['resource_room', 'special_educator'],
    'The published plan describes resource rooms for elementary and secondary students. Confirm present arrangements with the school.', {
      ageGradeCoverage: ['primary', 'upper_primary', 'secondary'],
      ageGradeLabel: 'Elementary and secondary in the plan',
      status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
    }),
  guidance('tn-inclusive-education-state', 'Tamil Nadu', 'Kanniyakumari district support overview',
    'Kanniyakumari District Administration', tamilNadu, ['resource_room', 'assistive_devices'],
    'District reporting describes resource rooms and learning aids. Current school locations are unconfirmed.', {
      jurisdiction: { level: 'district', state: 'Tamil Nadu', district: 'Kanniyakumari' },
      status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
    }),
]);

function facility(id, name, state, district, operatingAuthority, officialSourceUrl, serviceCategories, details = {}) {
  return {
    id, name, operatingAuthority, officialSourceUrl, serviceCategories,
    jurisdiction: { state, district, blockOrZone: null },
    publicationDate: null, effectiveDate: null, verificationDate: checked,
    status: LOCATOR_STATUSES.ACTIVE,
    accessibility: {}, timings: unknown,
    ageGradeCoverage: [], ageGradeLabel: unknown,
    referralRoute: 'Ask the centre about registration, referral letters and available appointments before visiting.',
    coverageGaps: ['Current staffing, access features and appointment availability have not been confirmed.'],
    plainLanguageNote: 'This is a published service location. Confirm your requested support before travelling.',
    ...details,
  };
}

const institutes = [
  ['uttarakhand-dehradun-niepvd', 'NIEPVD, Dehradun', 'Uttarakhand', 'Dehradun'],
  ['maharashtra-mumbai-ayjnishd', 'AYJNISHD, Mumbai', 'Maharashtra', 'Mumbai'],
  ['up-lucknow-brc-cwsn', 'Composite Regional Centre, Lucknow', 'Uttar Pradesh', 'Lucknow'],
  ['mp-bhopal-crc', 'Composite Regional Centre, Bhopal', 'Madhya Pradesh', 'Bhopal'],
  ['kerala-kozhikode-crc', 'Composite Regional Centre, Kozhikode', 'Kerala', 'Kozhikode'],
  ['bihar-patna-crc', 'Composite Regional Centre, Patna', 'Bihar', 'Patna'],
  ['tn-madurai-crc', 'Composite Regional Centre, Madurai', 'Tamil Nadu', 'Madurai'],
  ['raj-jaipur-crc', 'Composite Regional Centre, Jaipur', 'Rajasthan', 'Jaipur'],
].map(([id, name, state, district]) => facility(id, name, state, district, department,
  crossDisability, ['early_intervention'], {
    ageGradeCoverage: ['early_childhood'],
    ageGradeLabel: 'Programme focus 0–6 years. Local intake criteria unverified.',
  }));

// Annexure X is historical planning evidence only. Never infer current staffing.
const rooms = [
  ['Jwalapur', 'G.G.I.C.', 'Bahadrabad'],
  ['Iqbalpur', 'G.G.I.C.', 'Bhagwanpur'],
  ['Gordhanpur', 'G.H.S.', 'Khanpur'],
  ['Mundakherha Kala', 'G.I.C.', 'Laksar'],
  ['Landhora', 'G.G.H.S.', 'Narsan'],
  ['Beldi', 'G.H.S.S.', 'Roorkee'],
].map(([place, school, block]) => facility(
  'uk-room-' + block.toLowerCase(), school + ' ' + place + ' — resource room (2021–22 plan)',
  'Uttarakhand', 'Haridwar', 'Samagra Shiksha, Uttarakhand',
  'https://cdnbbsr.s3waas.gov.in/s39af76329c78e28c977ab1bcd1c3fe9b8/uploads/2025/05/202505011601792677.pdf',
  ['resource_room'], {
    jurisdiction: { state: 'Uttarakhand', district: 'Haridwar', blockOrZone: block },
    issuingAuthority: 'Ministry of Education, Project Approval Board',
    districtSourceUrl: 'https://haridwar.nic.in/tehsil/',
    status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
    plainLanguageNote: 'Annexure X, printed page 132. The plan does not confirm that a room opened or remains in service.',
  }
));

export const INCLUSIVE_EDUCATION_FACILITIES = Object.freeze([
  facility('telangana-hyderabad-niepid', 'NIEPID Special Education Centre, Secunderabad',
    'Telangana', 'Hyderabad', 'National Institute for the Empowerment of Persons with Intellectual Disabilities',
    'https://niepid.nic.in/en/general-service/', ['special_educator', 'assessment_support', 'early_intervention'], {
      ageGradeCoverage: AGE_GRADE_BANDS.map(band => band.id),
      ageGradeLabel: 'Early intervention 0–6 years. Special Education Centre 3–18 years by ability level.',
      referralRoute: 'Ask General Services about special education assessment, follow-up guidance or referral for educational placement.',
    }),
  ...institutes,
  facility('delhi-south-doe-ie-branch', 'Sarvodaya Bal Vidyalaya, Qutub, Mehrauli — cluster resource centre',
    'Delhi', 'South Delhi', 'Directorate of Education, Delhi',
    'https://www.edudel.nic.in/ssa/1crc_dt_07062012.htm', ['resource_centre'], {
      status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
      plainLanguageNote: 'Listed in the South zone, row 108. Current inclusive education services are unconfirmed.',
    }),
  ...rooms,
]);

export const COVERAGE_GAP_GUIDANCE = Object.freeze({
  title: 'Understanding coverage gaps',
  points: [
    'A missing district or service means we lack verified information. Ask the school or district education office for the current referral route.',
    'A source check confirms what the document says. It cannot confirm current appointments, staffing or admission.',
    'Ask about the route from the entrance, accessible toilets and communication support before travelling.',
  ],
});

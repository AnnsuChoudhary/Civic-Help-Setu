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
    meaning: 'Structured educator visits for children with severe or multiple disabilities who cannot attend school in person, as recognised under RTE / Samagra Shiksha.',
  },
]);

/**
 * Jurisdiction-aware statutory and scheme rules.
 * Every rule records issuingAuthority, officialSourceUrl, publicationDate / effectiveDate
 * when available, jurisdiction, lastVerifiedDate, and status.
 */
export const INCLUSIVE_EDUCATION_SCHEME_RULES = Object.freeze([
  {
    id: 'rpwd-2016-inclusive-education',
    title: 'Rights of Persons with Disabilities (RPwD) Act, 2016 — Inclusive Education Duties (Sections 16 & 17)',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    issuingAuthority: 'Ministry of Law and Justice / Department of Empowerment of Persons with Disabilities (DEPwD), Government of India',
    officialSourceUrl: 'https://disabilityaffairs.gov.in',
    gazetteSourceUrl: 'https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2023/10/202310161053958942.pdf',
    publicationDate: '2016-12-28',
    effectiveDate: '2017-04-19',
    lastVerifiedDate: '2026-12-10',
    ageGradeCoverage: ['primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: '6–18 years (free education in neighbourhood or special school)',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'assistive_devices'],
    eligibilityCriteria: [
      'Applies to children with disabilities under the RPwD Act, 2016; free education right applies between ages 6 and 18 for benchmark disabilities (Section 31).',
      'Recognised educational institutions have statutory duties under Section 16 to admit without discrimination, provide accessible infrastructure, reasonable accommodation, and individualised support.',
    ],
    referralRoute: 'Approach the neighbourhood government or aided school head; for denial of admission or reasonable accommodation, escalate to the District Education Officer or State Commissioner for Persons with Disabilities (Section 80).',
    plainLanguageSummary: 'Schools must include children with disabilities, make buildings and learning accessible, and offer fair support. Children with benchmark disabilities (40%+) have a legal right to free education from age 6 to 18.',
    unavailableFields: [
      'State-specific grievance office phone numbers and scholarship amounts vary by State/UT notification and are not inferred here.',
    ],
    nonGuaranteeNote: 'Informational guide only; statutory eligibility and disability certification are determined solely by the competent school/medical authority.',
  },
  {
    id: 'samagra-shiksha-ie-cwsn',
    title: 'Samagra Shiksha — Inclusive Education for Children with Special Needs (IE-CWSN)',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    issuingAuthority: 'Department of School Education & Literacy, Ministry of Education, Government of India',
    officialSourceUrl: 'https://samagra.education.gov.in',
    publicationDate: '2022-04-01',
    effectiveDate: '2022-04-01',
    lastVerifiedDate: '2026-12-10',
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Pre-Primary (Balvatika) to Class XII',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'early_intervention', 'assistive_devices'],
    eligibilityCriteria: [
      'Covers children with special needs enrolled in government and government-aided schools (and home-based education for severe/profound disabilities where approved in State plans).',
      'Support items such as assessment camps, Braille/large-print books, aids/appliances, and transport/escort allowances depend on the approved State/UT Annual Work Plan & Budget (AWP&B).',
    ],
    referralRoute: 'School Head / Class Teacher -> Cluster Resource Centre (CRC) or Block Resource Centre (BRC) Special Educator -> District Inclusive Education Coordinator (Samagra Shiksha).',
    plainLanguageSummary: 'Samagra Shiksha funds block resource rooms, special educators, assessment camps, and accessible learning materials from pre-primary to Class 12 through your State/UT education department.',
    unavailableFields: [
      'Exact state-wise escort, reader, or girl-child stipend rupee amounts depend on current-year PAB approvals and are marked unavailable until the State circular is verified.',
    ],
    nonGuaranteeNote: 'Specific allowances, educator visits, and assistive device camp schedules depend on State/UT AWP&B approvals.',
  },
  {
    id: 'rte-act-2009-cwsn',
    title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009 (with 2012 CWSN Amendment)',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    issuingAuthority: 'Department of School Education & Literacy, Ministry of Education, Government of India',
    officialSourceUrl: 'https://dsel.education.gov.in',
    publicationDate: '2009-08-27',
    effectiveDate: '2010-04-01',
    lastVerifiedDate: '2026-12-10',
    ageGradeCoverage: ['primary', 'upper_primary'],
    ageGradeLabel: '6–14 years (Classes I–VIII, including home-based option for severe/multiple disabilities)',
    coveredServices: ['special_educator', 'resource_room', 'assistive_devices'],
    eligibilityCriteria: [
      'Children aged 6–14 years have the right to free and compulsory elementary education in a neighbourhood school.',
      'Under the 2012 amendment, children with multiple or severe disabilities have the right to opt for home-based education.',
    ],
    referralRoute: 'Enrol through the neighbourhood school / School Management Committee (SMC) or request home-based education assessment via the Block Education Officer / BRC.',
    plainLanguageSummary: 'Every child aged 6 to 14 has the right to free elementary schooling nearby, and children with severe or multiple disabilities can opt for home-based support.',
    unavailableFields: [
      'District-by-district home-based educator visit frequency is set by State rules and is not listed without a verified State circular.',
    ],
    nonGuaranteeNote: 'Informational summary; local school/BEO confirms enrolment and home-based eligibility.',
  },
  {
    id: 'delhi-doe-ie-branch',
    title: 'Directorate of Education (Delhi) — Inclusive Education Branch & Zonal Resource Support',
    jurisdiction: { level: 'state', state: 'Delhi', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    issuingAuthority: 'Directorate of Education, Government of NCT of Delhi',
    officialSourceUrl: 'https://edudel.nic.in',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-08',
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Pre-Primary to Class XII (Government schools under DoE)',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support'],
    eligibilityCriteria: [
      'Applies to students enrolled in Delhi Directorate of Education schools; official circulars and special education notices are published on edudel.nic.in.',
    ],
    referralRoute: 'Contact the school Head of School (HoS) or Zonal Inclusive Education Coordinator listed on the Directorate of Education portal.',
    plainLanguageSummary: 'Delhi government schools coordinate special educators and zonal inclusive education support through the Directorate of Education Inclusive Education Branch.',
    unavailableFields: [
      'Publication date of the current-session school-wise special educator deployment list and exact allowance amounts are awaiting verification.',
    ],
    nonGuaranteeNote: 'Always verify current academic-year circulars directly on edudel.nic.in.',
  },
  {
    id: 'up-samagra-shiksha-cwsn',
    title: 'Uttar Pradesh — Samagra Shiksha (Basic Education) Inclusive Education Support',
    jurisdiction: { level: 'state', state: 'Uttar Pradesh', district: null },
    status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
    issuingAuthority: 'Department of Basic Education, Government of Uttar Pradesh',
    officialSourceUrl: 'https://basiceducation.up.gov.in',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: null,
    ageGradeCoverage: ['primary', 'upper_primary'],
    ageGradeLabel: 'Classes I–VIII (Elementary; secondary coverage subject to state circular)',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support'],
    eligibilityCriteria: [
      'District Basic Education Officers (BSA) and Block Resource Centres coordinate CWSN identification, resource rooms, and itinerant special educators.',
    ],
    referralRoute: 'Approach the local government primary/upper-primary school Headmaster or Block Resource Centre (BRC) / District BSA office.',
    plainLanguageSummary: 'In Uttar Pradesh, block resource centres and the Basic Education office handle inclusive education support, though the latest district-level circular is awaiting verification.',
    unavailableFields: [
      'Current academic-year GO publication date, itinerant educator schedule, and stipend amount are awaiting verification.',
    ],
    nonGuaranteeNote: 'Rule details are marked awaiting verification until a dated UP State GO is reviewed.',
  },
  {
    id: 'tn-inclusive-education-state',
    title: 'Tamil Nadu — Samagra Shiksha & Differently Abled Welfare Inclusive Support',
    jurisdiction: { level: 'state', state: 'Tamil Nadu', district: null },
    status: LOCATOR_STATUSES.ACTIVE,
    issuingAuthority: 'School Education Department / Commissionerate for Welfare of the Differently Abled, Government of Tamil Nadu',
    officialSourceUrl: 'https://tnschools.gov.in',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-05',
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Pre-Primary to Class XII (subject to school/BRC allocation)',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'early_intervention'],
    eligibilityCriteria: [
      'Operates through Block Resource Teacher Educators (BRTEs), special educators, and District Differently Abled Welfare Offices (DDAWO).',
    ],
    referralRoute: 'Government school Headmaster / Block Resource Centre (BRTE) or District Differently Abled Welfare Officer (https://scd.tn.gov.in).',
    plainLanguageSummary: 'Tamil Nadu coordinates inclusive education via school Block Resource Centres and the District Differently Abled Welfare Office.',
    unavailableFields: [
      'Exact state circular publication date and block-level educator roster counts are unavailable in this snapshot.',
    ],
    nonGuaranteeNote: 'Confirm current camp dates and block resource centre hours with the local school or DDAWO.',
  },
  {
    id: 'wb-samagra-shiksha-expired-example',
    title: 'West Bengal — Paschim Banga Samagra Shiksha Mission (IE-CWSN Portal Reference)',
    jurisdiction: { level: 'state', state: 'West Bengal', district: null },
    status: LOCATOR_STATUSES.EXPIRED,
    issuingAuthority: 'School Education Department, Government of West Bengal',
    officialSourceUrl: 'https://banglarshiksha.gov.in',
    publicationDate: '2025-04-15',
    effectiveDate: '2025-04-15',
    lastVerifiedDate: '2025-11-10',
    ageGradeCoverage: ['primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Classes I–XII (pending re-verification for current cycle)',
    coveredServices: ['resource_centre', 'special_educator', 'resource_room'],
    eligibilityCriteria: [
      'Previous cycle verified reference; requires maintainer re-check against current-session Banglar Shiksha / SSM notifications.',
    ],
    referralRoute: 'Check Circle / District Samagra Shiksha office via Banglar Shiksha portal.',
    plainLanguageSummary: 'This West Bengal rule summary has passed the 180-day verification window and must be re-checked on the official portal.',
    unavailableFields: [
      'Current-year circular date, educator deployment count, and allowance rules are hidden until re-verified.',
    ],
    nonGuaranteeNote: 'Expired verification (>180 days old). Verify on banglarshiksha.gov.in before acting.',
  },
]);

/**
 * District-wise officially recognised facility and framework directory entries.
 * Coordinates in `schematicCoords` are district-level schematic positions (0-100) only —
 * never precise personal addresses or student locations.
 */
export const INCLUSIVE_EDUCATION_FACILITIES = Object.freeze([
  {
    id: 'telangana-hyderabad-niepid',
    name: 'National Institute for the Empowerment of Persons with Intellectual Disabilities (NIEPID) — Headquarters & Assessment Clinic',
    jurisdiction: { state: 'Telangana', district: 'Hyderabad', blockOrZone: 'Secunderabad (Manovikas Nagar)' },
    schematicCoords: { x: 46, y: 66 },
    status: LOCATOR_STATUSES.ACTIVE,
    operatingAuthority: 'Department of Empowerment of Persons with Disabilities (MSJE), Government of India',
    officialSourceUrl: 'https://niepid.nic.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: '2026-12-10',
    serviceCategories: ['resource_centre', 'special_educator', 'assessment_support', 'early_intervention', 'assistive_devices'],
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Early intervention (0–6) and school-age assessment/special education support',
    referralRoute: 'Walk-in or appointment registration via official NIEPID portal; school teachers and parents can seek functional educational assessment and IEP guidance.',
    accessibility: {
      wheelchairRamp: 'available',
      accessibleToilet: 'available',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'available',
    },
    timings: 'Unavailable in this snapshot — check official NIEPID portal for current OPD registration hours',
    coverageGaps: [
      'Live daily OPD registration slot availability and exact clinic phone extensions are not mirrored here; check https://niepid.nic.in before travelling.',
    ],
    plainLanguageNote: 'National government institute offering intellectual disability assessment, early intervention, and special education guidance.',
  },
  {
    id: 'uttarakhand-dehradun-niepvd',
    name: 'National Institute for the Empowerment of Persons with Visual Disabilities (NIEPVD) — Model School & Resource Support',
    jurisdiction: { state: 'Uttarakhand', district: 'Dehradun', blockOrZone: 'Rajpur Road' },
    schematicCoords: { x: 40, y: 20 },
    status: LOCATOR_STATUSES.ACTIVE,
    operatingAuthority: 'Department of Empowerment of Persons with Disabilities (MSJE), Government of India',
    officialSourceUrl: 'https://nivh.gov.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: '2026-12-10',
    serviceCategories: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'assistive_devices'],
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Pre-Primary to Class XII (Visual disability & Braille resource support)',
    referralRoute: 'Referral through school or direct enquiry via official NIEPVD portal for Braille books, assistive devices, and low-vision educational assessment.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'available',
      signLanguageOrAudioSupport: 'available',
      groundFloorAccess: 'unavailable',
    },
    timings: 'Unavailable in this snapshot — confirm current working hours on https://nivh.gov.in',
    coverageGaps: [
      'Wheelchair ramp and accessible toilet audit details are not listed in the reviewed summary and remain marked unavailable.',
    ],
    plainLanguageNote: 'National government institute for visual disability education, Braille library/press resources, and low-vision support.',
  },
  {
    id: 'maharashtra-mumbai-ayjnishd',
    name: 'Ali Yavar Jung National Institute of Speech and Hearing Disabilities (AYJNISHD) — Assessment & Inclusive Education Desk',
    jurisdiction: { state: 'Maharashtra', district: 'Mumbai Suburban', blockOrZone: 'Bandra West' },
    schematicCoords: { x: 24, y: 60 },
    status: LOCATOR_STATUSES.ACTIVE,
    operatingAuthority: 'Department of Empowerment of Persons with Disabilities (MSJE), Government of India',
    officialSourceUrl: 'https://ayjnishd.nic.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: '2026-12-10',
    serviceCategories: ['resource_centre', 'special_educator', 'assessment_support', 'early_intervention', 'assistive_devices'],
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Early identification (0–6) and school-age speech/hearing support',
    referralRoute: 'Parent/school referral through official AYJNISHD portal for audiological, speech-language, and educational placement support.',
    accessibility: {
      wheelchairRamp: 'available',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'available',
      groundFloorAccess: 'available',
    },
    timings: 'Unavailable in this snapshot — check https://ayjnishd.nic.in for clinic hours',
    coverageGaps: [
      'Exact clinic desk timings and accessible toilet status for all blocks are unverified here.',
    ],
    plainLanguageNote: 'National government centre for hearing and speech assessment, early intervention, and inclusive education support.',
  },
  {
    id: 'tamil-nadu-chengalpattu-niepmd',
    name: 'National Institute for Empowerment of Persons with Multiple Disabilities (NIEPMD) — Resource & Assessment Centre',
    jurisdiction: { state: 'Tamil Nadu', district: 'Chengalpattu', blockOrZone: 'Muttukadu' },
    schematicCoords: { x: 48, y: 84 },
    status: LOCATOR_STATUSES.ACTIVE,
    operatingAuthority: 'Department of Empowerment of Persons with Disabilities (MSJE), Government of India',
    officialSourceUrl: 'https://niepmd.tn.nic.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: '2026-12-10',
    serviceCategories: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support', 'early_intervention', 'assistive_devices'],
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Early intervention (0–6) and school-age multiple-disability support',
    referralRoute: 'Register via official NIEPMD portal or obtain referral from District Differently Abled Welfare Office / school.',
    accessibility: {
      wheelchairRamp: 'available',
      accessibleToilet: 'available',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'available',
    },
    timings: 'Unavailable in this snapshot — verify clinic schedule on https://niepmd.tn.nic.in',
    coverageGaps: [
      'Live therapy/clinic appointment wait times and Braille/sign-language desk coverage are not published in this dataset.',
    ],
    plainLanguageNote: 'National government institute supporting children with multiple disabilities through assessment, therapy guidance, and special education.',
  },
  {
    id: 'delhi-south-doe-ie-branch',
    name: 'Directorate of Education — South Delhi Inclusive Education Zonal Support',
    jurisdiction: { state: 'Delhi', district: 'South Delhi', blockOrZone: 'Zonal Inclusive Education Desk' },
    schematicCoords: { x: 35, y: 31 },
    status: LOCATOR_STATUSES.ACTIVE,
    operatingAuthority: 'Directorate of Education (Inclusive Education Branch), Government of NCT of Delhi',
    officialSourceUrl: 'https://edudel.nic.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: '2026-12-08',
    serviceCategories: ['resource_centre', 'special_educator', 'resource_room'],
    ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
    ageGradeLabel: 'Pre-Primary to Class XII (DoE Government Schools)',
    referralRoute: 'Enrolled students are referred via Head of School (HoS) to the assigned school Special Educator or Zonal Inclusive Education Coordinator.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'unavailable',
    },
    timings: 'School working hours (exact zonal desk timings unavailable in this snapshot)',
    coverageGaps: [
      'School-by-school resource room list, street address, and special educator staffing count are awaiting verification against current-session DoE circulars.',
    ],
    plainLanguageNote: 'Official Delhi school-zone coordination point for special educators and school resource rooms; individual school rosters are not invented here.',
  },
  {
    id: 'up-lucknow-brc-cwsn',
    name: 'Lucknow District Samagra Shiksha — IE-CWSN & BRC Resource Support',
    jurisdiction: { state: 'Uttar Pradesh', district: 'Lucknow', blockOrZone: 'District Basic Education / Block Resource Centres' },
    schematicCoords: { x: 52, y: 35 },
    status: LOCATOR_STATUSES.AWAITING_VERIFICATION,
    operatingAuthority: 'Department of Basic Education (Samagra Shiksha UP), Government of Uttar Pradesh',
    officialSourceUrl: 'https://basiceducation.up.gov.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: null,
    serviceCategories: ['resource_room', 'special_educator', 'assessment_support'],
    ageGradeCoverage: ['primary', 'upper_primary'],
    ageGradeLabel: 'Classes I–VIII (exact block resource room age/grade scope awaiting verification)',
    referralRoute: 'Approach the local government school Headmaster or Block Resource Centre (BRC) / District Basic Education Officer (BSA) for CWSN assessment camp and itinerant special educator referral.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'unavailable',
    },
    timings: 'Unavailable — awaiting verification from district circular',
    coverageGaps: [
      'Block-wise BRC street addresses, accessibility audit status, and special educator roster are awaiting verification.',
      'No verified district circular date recorded yet.',
    ],
    plainLanguageNote: 'Placeholder for Lucknow district official block resource support; operational details will appear only after an official district circular is verified.',
  },
  {
    id: 'karnataka-bengaluru-urban-brc',
    name: 'Bengaluru Urban — Samagra Shiksha BRC Inclusive Education Support',
    jurisdiction: { state: 'Karnataka', district: 'Bengaluru Urban', blockOrZone: 'Block Resource Centres (South/North)' },
    schematicCoords: { x: 38, y: 78 },
    status: LOCATOR_STATUSES.PAUSED,
    operatingAuthority: 'Department of School Education and Literacy (Samagra Shiksha Karnataka), Government of Karnataka',
    officialSourceUrl: 'https://schooleducation.karnataka.gov.in',
    publicationDate: '2025-06-01',
    effectiveDate: '2025-06-01',
    verificationDate: '2026-09-01',
    serviceCategories: ['resource_centre', 'special_educator', 'resource_room'],
    ageGradeCoverage: ['primary', 'upper_primary', 'secondary'],
    ageGradeLabel: 'Classes I–X (academic-session reallocation status under review)',
    referralRoute: 'Contact the neighbourhood government school or Block Education Officer (BEO) / BRC for current special educator allocation.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'unavailable',
    },
    timings: 'Paused pending current-session BRC schedule confirmation',
    coverageGaps: [
      'Marked paused pending confirmation of updated academic-session block resource room schedules and itinerant educator assignments.',
    ],
    plainLanguageNote: 'Currently marked paused while updated block resource room timings and educator allocations are confirmed with official sources.',
  },
  {
    id: 'wb-north24parganas-ie-cwsn',
    name: 'North 24 Parganas — District Samagra Shiksha IE-CWSN Resource Room',
    jurisdiction: { state: 'West Bengal', district: 'North 24 Parganas', blockOrZone: 'Circle / District Resource Room' },
    schematicCoords: { x: 76, y: 52 },
    status: LOCATOR_STATUSES.EXPIRED,
    operatingAuthority: 'Paschim Banga Samagra Shiksha Mission, Government of West Bengal',
    officialSourceUrl: 'https://banglarshiksha.gov.in',
    publicationDate: '2025-04-15',
    effectiveDate: '2025-04-15',
    verificationDate: '2025-11-10',
    serviceCategories: ['resource_room', 'special_educator'],
    ageGradeCoverage: ['primary', 'upper_primary'],
    ageGradeLabel: 'Classes I–VIII (verification expired; re-check required)',
    referralRoute: 'Confirm current Circle Resource Centre and special educator contact through the District Project Office listed on Banglar Shiksha.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'unavailable',
    },
    timings: 'Unavailable — verification record is older than 180 days',
    coverageGaps: [
      'Last verification date (2025-11-10) is older than 180 days. Specific schedules and educator availability are hidden until re-verified.',
    ],
    plainLanguageNote: 'This entry has expired past the 180-day freshness check. Do not rely on old timings; check Banglar Shiksha or submit a source-backed correction.',
  },
  {
    id: 'chhattisgarh-bastar-coverage-gap',
    name: 'Bastar District — Inclusive Education Resource Centre (Coverage Gap)',
    jurisdiction: { state: 'Chhattisgarh', district: 'Bastar', blockOrZone: 'District coverage not yet verified' },
    schematicCoords: { x: 56, y: 60 },
    status: LOCATOR_STATUSES.UNAVAILABLE,
    operatingAuthority: 'Samagra Shiksha / District Education Officer (specific local unit unverified)',
    officialSourceUrl: 'https://samagra.education.gov.in',
    publicationDate: null,
    effectiveDate: null,
    verificationDate: null,
    serviceCategories: ['resource_centre', 'assessment_support'],
    ageGradeCoverage: [],
    ageGradeLabel: 'Unavailable — district circular not yet verified',
    referralRoute: 'Contact the District Education Officer (DEO), District Hospital DEIC, or State Samagra Shiksha office, or submit an official source link below to help document this district.',
    accessibility: {
      wheelchairRamp: 'unavailable',
      accessibleToilet: 'unavailable',
      brailleTactileSignage: 'unavailable',
      signLanguageOrAudioSupport: 'unavailable',
      groundFloorAccess: 'unavailable',
    },
    timings: 'Unavailable — no verified district listing recorded yet',
    coverageGaps: [
      'No district-level inclusive-education resource centre or special educator list has been verified for Bastar yet.',
      'Missing listing does NOT mean no government support exists; verify with the DEO/BRC or submit an official district circular via Report a Correction.',
    ],
    plainLanguageNote: 'Transparent coverage gap: no verified Bastar district centre is in this catalogue yet. Use official state/district offices or report a verified source.',
  },
]);

export const COVERAGE_GAP_GUIDANCE = Object.freeze({
  title: 'Understanding Coverage Gaps & Unverified Districts',
  points: [
    'Civic Help Setu never invents facility addresses, phone numbers, special educator counts, or live appointment availability.',
    'If your state or district shows "Unavailable", "Awaiting verification", "Paused", or "Expired", it means an up-to-date official circular or directory entry has not yet been reviewed by maintainers.',
    'You can still reach statutory support through your nearest government school Head / Block Resource Centre (BRC), District Education Officer (DEO), District Disability Rehabilitation Centre (DDRC), or the official State/National portals linked on this page.',
  ],
});

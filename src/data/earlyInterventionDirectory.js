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
export const EARLY_INTERVENTION_RECORDS = Object.freeze([
  {
    id: 'national-rbsk-deic-framework',
    recordType: 'facility_network',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'District Early Intervention Centres (DEICs) under Rashtriya Bal Swasthya Karyakram (RBSK)',
    shortTitle: 'RBSK District Early Intervention Centres (DEIC)',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'Ministry of Health and Family Welfare (MoHFW), Government of India — Child Health Division (NHM)',
    officialSourceUrl: 'https://rbsk.mohfw.gov.in/',
    publicationOrEffectiveDate: '2013-02-01',
    lastVerifiedDate: '2026-11-15',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 72,
      label: '0 to 6 years at DEIC (RBSK covers 0 to 18 years across mobile teams and referrals)',
    },
    serviceCategories: [
      'developmental_paediatrics',
      'speech_hearing_therapy',
      'physiotherapy_occupational',
      'vision_low_vision',
      'behavioural_counselling',
    ],
    referralRoute: {
      type: 'rbsk_mobile_team',
      summary:
        'Children are typically referred from delivery points (SNCU/NICU), Anganwadi centres, government/aided schools via RBSK Mobile Health Teams, or PHC/CHC doctors to the district hospital DEIC.',
      plainLanguageSummary:
        'Ask your ASHA worker, Anganwadi worker, or government hospital doctor for an RBSK referral slip to your district hospital DEIC.',
    },
    appointmentRequirement: {
      policy: 'referral_slip_required',
      detail:
        'Walk-in OPDs and referral slips operate at district hospital hours; specific therapy follow-up slots are scheduled locally by the DEIC manager.',
    },
    eligibilitySummary:
      'Children aged 0–6 years for DEIC multi-disciplinary early intervention (and 0–18 years under broader RBSK care) for notified developmental delays, birth defects, deficiencies, and childhood conditions.',
    plainLanguageExplanation:
      'Government-run district centres located in District Hospitals that provide multi-disciplinary developmental therapy and medical follow-up at no cost under NHM. This directory entry is informational only and does not screen or diagnose a child.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Located within designated District Hospitals; confirm local DEIC room/desk via District NHM / Civil Surgeon office.',
    },
    exclusionsOrCaveats:
      'DEIC availability, specialist staffing (speech therapist, physiotherapist, special educator), and OPD timings vary by district. Call or check with your District Chief Medical Officer before travelling.',
  },
  {
    id: 'national-udid-swavlamban-navigation',
    recordType: 'scheme_rule',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    name: 'Unique Disability ID (UDID) & Disability Certificate Navigation (Swavlamban Portal)',
    shortTitle: 'UDID Card & Medical Board Certification Route',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Ministry of Social Justice & Empowerment',
    officialSourceUrl: 'https://www.swavlambancard.gov.in/',
    publicationOrEffectiveDate: '2016-04-19',
    lastVerifiedDate: '2026-11-20',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: 'All ages including children (0 to 18 years; renewal/re-assessment rules depend on certificate validity)',
    },
    serviceCategories: ['udid_certification'],
    referralRoute: {
      type: 'official_portal_application',
      summary:
        'Apply online via the official Swavlamban UDID portal or through a District Hospital / Common Service Centre (CSC) / DDRC helpdesk. The Chief Medical Officer (CMO) / Medical Board schedules clinical assessment.',
      plainLanguageSummary:
        'Register on swavlambancard.gov.in or visit your District Hospital UDID desk to book a Medical Board assessment date.',
    },
    appointmentRequirement: {
      policy: 'online_registration_first',
      detail:
        'Online application generates an acknowledgement number; the notified District Medical Board assigns an assessment date and hospital counter.',
    },
    eligibilitySummary:
      'Persons (including children) applying for certification under the 21 specified disabilities in the Rights of Persons with Disabilities (RPwD) Act, 2016. Assessment is performed solely by an authorised government Medical Board.',
    plainLanguageExplanation:
      'UDID is a single national registration and scheme-access identity. Scheme navigation only: this directory does not assess disability percentage or determine Medical Board outcomes.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Official portal: https://www.swavlambancard.gov.in/ (submit personal documents only on the official government portal).',
    },
    exclusionsOrCaveats:
      'Never share Aadhaar numbers, child photos, or medical records on unofficial sites. Temporary vs permanent certificate re-evaluation timelines are set by the Medical Board.',
  },
  {
    id: 'national-trust-niramaya-scheme',
    recordType: 'scheme_rule',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    name: 'Niramaya Health Insurance Scheme — The National Trust (Autism, CP, MR & Multiple Disabilities)',
    shortTitle: 'Niramaya Health Insurance (National Trust)',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'The National Trust (Statutory Body under Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationOrEffectiveDate: '2008-03-26',
    lastVerifiedDate: '2026-11-12',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: 'All ages (including children) with qualifying National Trust Act disabilities',
    },
    serviceCategories: ['health_insurance_support', 'speech_hearing_therapy', 'physiotherapy_occupational'],
    referralRoute: {
      type: 'official_portal_application',
      summary:
        'Enrolment and renewal are routed through National Trust Registered Organisations (ROs) / State Nodal Agencies listed on the official National Trust portal.',
      plainLanguageSummary:
        'Contact a verified National Trust Registered Organisation in your district with your child’s disability certificate to enrol or renew.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail:
        'Enrolment is submitted through a registered organisation (RO) during enrolment windows; confirm annual renewal dates with the RO.',
    },
    eligibilitySummary:
      'Persons with valid disability certification for Autism, Cerebral Palsy, Mental Retardation (Intellectual Disability), or Multiple Disabilities under the National Trust Act, 1999.',
    plainLanguageExplanation:
      'Scheme navigation only: provides health insurance coverage (up to the official notified cover limit, including eligible OPD therapies) without pre-insurance medical tests. Confirm current annual fee and coverage schedule on the official portal.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'State Nodal Agencies & Registered Organisations directory on https://thenationaltrust.gov.in/',
    },
    exclusionsOrCaveats:
      'Annual renewal and exact claim sub-limits depend on current National Trust circulars; check the official portal before paying fees.',
  },
  {
    id: 'national-adip-assistive-devices',
    recordType: 'scheme_rule',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    name: 'ADIP Scheme — Assistance to Disabled Persons for Purchase/Fitting of Aids and Appliances',
    shortTitle: 'ADIP Assistive Devices & Aids Scheme',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Government of India',
    officialSourceUrl: 'https://disabilityaffairs.gov.in/content/page/adip.php',
    publicationOrEffectiveDate: '2022-04-01',
    lastVerifiedDate: '2026-11-18',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: 'All ages (including children; cochlear implant and ADIP-SSA components have age-specific norms)',
    },
    serviceCategories: ['assistive_devices', 'speech_hearing_therapy', 'vision_low_vision'],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Apply through ALIMCO, National Institutes, Composite Regional Centres (CRCs), District Disability Rehabilitation Centres (DDRCs), or notified assessment camps.',
      plainLanguageSummary:
        'Visit a CRC, DDRC, or ALIMCO camp with disability certificate/UDID and income proof to be assessed for assistive aids.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail:
        'Assessment camps and CRC/NI prosthetic/audiology fittings usually require registration and scheduled assessment slots.',
    },
    eligibilitySummary:
      'Indian citizens with 40% or more disability certified by a competent authority, meeting notified monthly family income thresholds (full vs 50% subsidy bands).',
    plainLanguageExplanation:
      'Scheme navigation only: helps eligible families obtain hearing aids, wheelchairs, braces, braille/low-vision kits, or learning aids through implementing agencies.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Implementing agencies include ALIMCO, DEPwD National Institutes, CRCs, and DDRCs.',
    },
    exclusionsOrCaveats:
      'Income ceilings, repeat-issue cooling periods (e.g., 3 years for general aids / 1 year for children under 12 in notified categories), and cochlear implant criteria must be checked against the latest DEPwD ADIP guidelines.',
  },
  {
    id: 'national-samagra-shiksha-cwsn',
    recordType: 'scheme_rule',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    name: 'Samagra Shiksha — Inclusive Education for Children with Special Needs (CWSN)',
    shortTitle: 'Samagra Shiksha CWSN School Support',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'Department of School Education & Literacy, Ministry of Education, Government of India',
    officialSourceUrl: 'https://samagra.education.gov.in/inclusive.html',
    publicationOrEffectiveDate: '2021-08-04',
    lastVerifiedDate: '2026-11-10',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 36,
      maxMonths: 216,
      label: '3 to 18 years (pre-primary / Balvatika through Class XII)',
    },
    serviceCategories: ['inclusive_education_linkage', 'assistive_devices'],
    referralRoute: {
      type: 'school_ie_referral',
      summary:
        'Contact the government/aided school headteacher or the Block Resource Centre (BRC) Special Educator / Inclusive Education Coordinator for CWSN enrolment and support planning.',
      plainLanguageSummary:
        'Speak with your nearest government school or Block Resource Centre (BRC) special educator to request classroom support, transport/escort allowances, or home-based education where eligible.',
    },
    appointmentRequirement: {
      policy: 'walk_in_or_referral',
      detail:
        'School and BRC coordination happens during school/block office working hours; block assessment camps are notified locally.',
    },
    eligibilitySummary:
      'Children with Special Needs (CWSN) aged 3–18 years enrolled or enrolling in government/aided schools (or eligible for home-based education for severe/multiple disabilities).',
    plainLanguageExplanation:
      'Education-navigation support only (distinct from hospital medical care): covers special educator visits, barrier-free school access, assistive kits via convergence, and state-notified stipends/allowances.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Contact District Project Office (Samagra Shiksha) or local Block Resource Centre (BRC).',
    },
    exclusionsOrCaveats:
      'Stipend rates and therapy resource-room availability vary by State/UT annual Samagra Shiksha work plan.',
  },
  {
    id: 'tn-niepmd-chennai',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'National Institute for Empowerment of Persons with Multiple Disabilities (NIEPMD), Muttukadu, Chennai',
    shortTitle: 'NIEPMD Early Intervention & Clinical Services (Chennai)',
    jurisdiction: {
      level: 'state',
      states: ['Tamil Nadu'],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'DEPwD, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://niepmd.tn.nic.in/',
    publicationOrEffectiveDate: '2005-06-01',
    lastVerifiedDate: '2026-11-16',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (early intervention unit focuses on 0–6 years; clinical services cover all ages)',
    },
    serviceCategories: [
      'developmental_paediatrics',
      'speech_hearing_therapy',
      'physiotherapy_occupational',
      'behavioural_counselling',
      'assistive_devices',
    ],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Caregivers can register at the NIEPMD outpatient / clinical registration counter or be referred by a government hospital / DEIC / special school.',
      plainLanguageSummary:
        'Visit NIEPMD Muttukadu registration desk or bring a doctor/DEIC referral for multi-disciplinary therapy and early intervention.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail:
        'Initial registration occurs during institute OPD hours; multi-disciplinary therapy sessions follow scheduled appointment dates.',
    },
    eligibilitySummary:
      'Children with multiple disabilities or developmental support needs; fee waivers/concessions apply per official DEPwD norms based on income/category.',
    plainLanguageExplanation:
      'Central government apex institute in Tamil Nadu offering clinical rehabilitation, early intervention, and assistive technology support.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'East Coast Road, Muttukadu, Kovalam Post, Chengalpattu District, Tamil Nadu — verify OPD timings on https://niepmd.tn.nic.in/.',
    },
    exclusionsOrCaveats:
      'Check current OPD registration days and required copies of identity/medical history on the official NIEPMD website before visiting.',
  },
  {
    id: 'tg-niepid-secunderabad',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'National Institute for the Empowerment of Persons with Intellectual Disabilities (NIEPID), Secunderabad',
    shortTitle: 'NIEPID Early Intervention & Child Guidance (Secunderabad)',
    jurisdiction: {
      level: 'state',
      states: ['Telangana'],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'DEPwD, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://niepid.nic.in/',
    publicationOrEffectiveDate: '1984-01-01',
    lastVerifiedDate: '2026-11-16',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (early intervention unit serves infants and young children)',
    },
    serviceCategories: [
      'developmental_paediatrics',
      'speech_hearing_therapy',
      'physiotherapy_occupational',
      'behavioural_counselling',
    ],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Caregivers can register at the NIEPID General Services / Early Intervention counter or present with a paediatric/hospital referral.',
      plainLanguageSummary:
        'Go to the NIEPID Secunderabad OPD registration desk on working days to schedule a child-development and therapy intake.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail:
        'OPD case registration and follow-up therapy appointments are scheduled by the institute intake desk.',
    },
    eligibilitySummary:
      'Children seeking developmental, intellectual disability, speech, or occupational support services; BPL/concessional fee categories follow institute rules.',
    plainLanguageExplanation:
      'Central government institute in Telangana offering early intervention, special education planning, and family guidance.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Manovikas Nagar, Secunderabad, Telangana — verify OPD hours on https://niepid.nic.in/.',
    },
    exclusionsOrCaveats:
      'Verify OPD days, holidays, and regional centre schedules on the official NIEPID portal before travelling.',
  },
  {
    id: 'mh-ayjnihhd-mumbai',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'Ali Yavar Jung National Institute of Speech and Hearing Disabilities (AYJNISHD), Mumbai',
    shortTitle: 'AYJNISHD Speech & Hearing Support (Mumbai)',
    jurisdiction: {
      level: 'district',
      states: ['Maharashtra'],
      districts: ['Mumbai'],
      localBody: '',
    },
    issuingAuthority: 'DEPwD, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://ayjnihh.nic.in/',
    publicationOrEffectiveDate: '1983-08-09',
    lastVerifiedDate: '2026-11-14',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (infant hearing & speech early-intervention unit and paediatric audiology)',
    },
    serviceCategories: ['speech_hearing_therapy', 'assistive_devices', 'behavioural_counselling'],
    referralRoute: {
      type: 'hospital_paediatric_nicu',
      summary:
        'Accepts newborn/paediatric ENT referrals, RBSK DEIC referrals, and caregiver walk-in registration at the clinical OPD.',
      plainLanguageSummary:
        'Bring a hospital/RBSK referral or register at the AYJNISHD Mumbai OPD desk for speech and hearing support.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail:
        'Clinical audiology and speech therapy evaluations require token/appointment scheduling at OPD registration.',
    },
    eligibilitySummary:
      'Children with speech, language, or hearing support needs; subsidised services and ADIP hearing-aid assessments follow official DEPwD rules.',
    plainLanguageExplanation:
      'National institute in Mumbai providing paediatric audiology, speech therapy, and parent training. Not a diagnostic substitute for a clinical appointment.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Kishanchand Marg, Bandra Reclamation, Bandra (W), Mumbai — verify OPD hours on https://ayjnihh.nic.in/.',
    },
    exclusionsOrCaveats:
      'Confirm working days and required prior audiometry/ENT papers on the official website.',
  },
  {
    id: 'uk-niepvd-dehradun',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'National Institute for the Empowerment of Persons with Visual Disabilities (NIEPVD), Dehradun',
    shortTitle: 'NIEPVD Vision & Early Intervention (Dehradun)',
    jurisdiction: {
      level: 'district',
      states: ['Uttarakhand'],
      districts: ['Dehradun'],
      localBody: '',
    },
    issuingAuthority: 'DEPwD, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://nivh.gov.in/',
    publicationOrEffectiveDate: '1979-01-01',
    lastVerifiedDate: '2026-11-14',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (early intervention and low-vision rehabilitation)',
    },
    serviceCategories: ['vision_low_vision', 'assistive_devices', 'inclusive_education_linkage'],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Caregivers may contact the NIEPVD low-vision / early intervention unit directly or arrive with an ophthalmology or RBSK referral.',
      plainLanguageSummary:
        'Visit NIEPVD Dehradun with eye clinic or RBSK records for low-vision aids, Braille readiness, and early support.',
    },
    appointmentRequirement: {
      policy: 'walk_in_or_referral',
      detail:
        'Outpatient low-vision and early-intervention guidance runs on institute working days; confirm specialist availability beforehand.',
    },
    eligibilitySummary:
      'Children with visual impairment or low vision; aids and educational support follow DEPwD / ADIP guidelines.',
    plainLanguageExplanation:
      'Central government institute in Uttarakhand supporting children with visual impairment through low-vision tools, mobility readiness, and family guidance.',
    contactInfo: {
      helpline: null,
      officialAddressNote: '116 Rajpur Road, Dehradun, Uttarakhand — check https://nivh.gov.in/ for current contact hours.',
    },
    exclusionsOrCaveats:
      'Confirm specialist availability and regional centre hours on https://nivh.gov.in/ before travelling.',
  },
  {
    id: 'up-lucknow-crc-early-intervention',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'Composite Regional Centre (CRC), Lucknow — Early Intervention & Rehabilitation Services',
    shortTitle: 'CRC Lucknow Early Intervention Unit',
    jurisdiction: {
      level: 'district',
      states: ['Uttar Pradesh'],
      districts: ['Lucknow'],
      localBody: '',
    },
    issuingAuthority: 'DEPwD / Pandit Deendayal Upadhyaya National Institute for Persons with Physical Disabilities',
    officialSourceUrl: 'https://crclucknow.nic.in/',
    publicationOrEffectiveDate: null,
    lastVerifiedDate: '2026-04-01',
    expiresAt: null,
    status: 'active',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (cross-disability early intervention & therapy)',
    },
    serviceCategories: [
      'physiotherapy_occupational',
      'speech_hearing_therapy',
      'behavioural_counselling',
      'assistive_devices',
    ],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Walk-in OPD registration or referral from District Hospital DEIC / primary health centres.',
      plainLanguageSummary:
        'Register at the CRC Lucknow reception desk with basic age/residence proof and any prior hospital notes.',
    },
    appointmentRequirement: {
      policy: 'unavailable',
      detail: null,
    },
    eligibilitySummary:
      'Children and persons with disabilities needing physiotherapy, speech therapy, special education, or ADIP assistive device assessment.',
    plainLanguageExplanation:
      'Regional rehabilitation centre in Lucknow. Note: the last source check is older than 180 days, so confirm current OPD appointment rules and timings directly.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Mohaan Road, Near Para Police Chowki, Lucknow — verify current OPD timings on official CRC portal.',
    },
    exclusionsOrCaveats:
      'Verification date is older than 180 days (stale source); appointment policy is marked unavailable until re-verified.',
  },
  {
    id: 'delhi-state-deic-directory-pending',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'Delhi District Early Intervention Centres (DEIC) — District Hospital Roster',
    shortTitle: 'Delhi DEIC District Hospital Roster (Awaiting Verification)',
    jurisdiction: {
      level: 'state',
      states: ['Delhi'],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'Directorate of Family Welfare / State Health Society (NHM), Government of NCT of Delhi',
    officialSourceUrl: 'https://health.delhi.gov.in/',
    publicationOrEffectiveDate: null,
    lastVerifiedDate: null,
    expiresAt: null,
    status: 'awaiting_verification',
    ageRange: null,
    serviceCategories: ['developmental_paediatrics', 'speech_hearing_therapy', 'physiotherapy_occupational'],
    referralRoute: {
      type: 'unavailable',
      summary: null,
      plainLanguageSummary: null,
    },
    appointmentRequirement: {
      policy: 'unavailable',
      detail: null,
    },
    eligibilitySummary: null,
    plainLanguageExplanation:
      'Delhi DEIC hospital-by-hospital OPD counters, timings, and phone numbers have not yet been verified from a current dated State Health Society circular. Details are intentionally omitted.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Check https://health.delhi.gov.in/ or your nearest Delhi government district hospital helpdesk.',
    },
    exclusionsOrCaveats:
      'Awaiting verification: do not assume walk-in availability or specific therapy disciplines without confirming with the hospital.',
  },
  {
    id: 'national-trust-disha-centre-paused',
    recordType: 'facility_network',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'Disha Early Intervention and School Readiness Centres — National Trust Scheme Roster',
    shortTitle: 'National Trust Disha Centres (Check Local Status)',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    issuingAuthority: 'The National Trust (Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/disha.php',
    publicationOrEffectiveDate: '2015-11-01',
    lastVerifiedDate: '2026-10-05',
    expiresAt: null,
    status: 'paused',
    ageRange: {
      minMonths: 0,
      maxMonths: 120,
      label: '0 to 10 years (early intervention & school readiness)',
    },
    serviceCategories: ['behavioural_counselling', 'inclusive_education_linkage', 'physiotherapy_occupational'],
    referralRoute: {
      type: 'self_caregiver_walkin',
      summary:
        'Historically operated through National Trust Registered Organisations (ROs); intake depends on current active grant sanction for each district centre.',
      plainLanguageSummary:
        'Centre funding and new intakes vary by state/NGO sanction status; verify active centre list on the National Trust portal first.',
    },
    appointmentRequirement: {
      policy: 'appointment_required',
      detail: 'Confirm with the specific National Trust Registered Organisation whether new admissions are currently open.',
    },
    eligibilitySummary:
      'Children aged 0–10 years covered under the National Trust Act (Autism, Cerebral Palsy, Mental Retardation, Multiple Disabilities) where an active Disha centre is sanctioned.',
    plainLanguageExplanation:
      'Marked paused/conditional at national roster level because individual district Disha centres depend on periodic grant renewals; check active Registered Organisations on the official portal.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Official list of active Registered Organisations: https://thenationaltrust.gov.in/',
    },
    exclusionsOrCaveats:
      'Do not travel to a previously listed Disha centre without confirming active status with the State Nodal Agency.',
  },
  {
    id: 'ka-bengaluru-campaign-expired',
    recordType: 'scheme_rule',
    stream: SERVICE_STREAMS.SCHEME_NAVIGATION,
    name: 'Karnataka Special UDID & Early Support District Camp Cycle (2025–26 Window)',
    shortTitle: 'Karnataka Special District Camp Window (Expired Reference)',
    jurisdiction: {
      level: 'district',
      states: ['Karnataka'],
      districts: ['Bengaluru Urban'],
      localBody: '',
    },
    issuingAuthority: 'Department for the Empowerment of Differently Abled and Senior Citizens, Government of Karnataka',
    officialSourceUrl: 'https://dwdsc.karnataka.gov.in/',
    publicationOrEffectiveDate: '2025-04-01',
    lastVerifiedDate: '2026-01-15',
    expiresAt: '2026-03-31',
    status: 'expired',
    ageRange: {
      minMonths: 0,
      maxMonths: 216,
      label: '0 to 18 years (2025–26 special camp cycle)',
    },
    serviceCategories: ['udid_certification', 'assistive_devices'],
    referralRoute: {
      type: 'official_portal_application',
      summary: 'Previously routed via District Disabled Welfare Officer (DDWO) camp circulars.',
      plainLanguageSummary: 'This 2025–26 special camp cycle has ended; check the Karnataka department portal for any new circular.',
    },
    appointmentRequirement: {
      policy: 'unavailable',
      detail: null,
    },
    eligibilitySummary: '2025–26 camp cycle rules are expired and hidden to prevent reliance on outdated dates.',
    plainLanguageExplanation:
      'This entry is transparently retained as expired so families do not rely on a closed camp window. Check the official Karnataka portal for current year schedules.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Official state department portal: https://dwdsc.karnataka.gov.in/',
    },
    exclusionsOrCaveats:
      'Expired reference: rules, dates, and camp venues from the 2025–26 window must not be assumed to apply now.',
  },
  {
    id: 'wb-kolkata-ddrc-unavailable',
    recordType: 'facility',
    stream: SERVICE_STREAMS.MEDICAL_CARE,
    name: 'Kolkata District Disability Rehabilitation Centre (DDRC) — Schedule & Intake',
    shortTitle: 'Kolkata DDRC (Schedule Currently Unavailable)',
    jurisdiction: {
      level: 'district',
      states: ['West Bengal'],
      districts: ['Kolkata'],
      localBody: '',
    },
    issuingAuthority: 'Department of Women & Child Development and Social Welfare, Government of West Bengal / DEPwD',
    officialSourceUrl: 'https://wbcdwdsw.gov.in/',
    publicationOrEffectiveDate: null,
    lastVerifiedDate: '2026-10-20',
    expiresAt: null,
    status: 'unavailable',
    ageRange: null,
    serviceCategories: ['physiotherapy_occupational', 'assistive_devices', 'udid_certification'],
    referralRoute: {
      type: 'unavailable',
      summary: null,
      plainLanguageSummary: null,
    },
    appointmentRequirement: {
      policy: 'unavailable',
      detail: null,
    },
    eligibilitySummary: null,
    plainLanguageExplanation:
      'Published centre address, OPD timings, and active therapy staffing for this DDRC could not be confirmed from an updated official bulletin.',
    contactInfo: {
      helpline: null,
      officialAddressNote: 'Check https://wbcdwdsw.gov.in/ or the District Social Welfare Officer (Kolkata) for current DDRC location.',
    },
    exclusionsOrCaveats:
      'Status unavailable: no hours, phone numbers, or appointment promises are shown.',
  },
]);

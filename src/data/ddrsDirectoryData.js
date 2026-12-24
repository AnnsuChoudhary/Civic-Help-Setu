/**
 * Structured, jurisdiction-aware data for Issue #3709:
 * Deendayal Disabled / Divyangjan Rehabilitation Scheme (DDRS) Service Provider Directory.
 *
 * Editorial, provenance, and non-guarantee policy:
 * - Every factual rule and directory record stores:
 *   `issuingAuthority`, `officialSourceUrl`, `publicationDate` (or null),
 *   `effectiveDate` (or null), `jurisdiction` (`{ level, states, districts, localBody }`),
 *   `lastVerifiedDate`, and explicit `status`
 *   (`'active' | 'expired' | 'paused' | 'unavailable' | 'awaiting_verification'`).
 * - Strictly distinguishes a DDRS-funded / recognised non-governmental organisation
 *   (`'ddrs_funded_ngo'`) from a government office or statutory authority
 *   (`'government_office_or_ddrc'`, `'statutory_grievance_body'`).
 * - Never implies that DDRS Grant-in-Aid guarantees service quality, current staff
 *   strength, admission, or seat vacancies (`vacancies: null`, `qualityGuaranteed: false`).
 * - Unpublished fields remain `null` and are rendered transparently rather than invented.
 */

export const DDRS_SCHEMA_VERSION = 1;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;

export const DDRS_STATUSES = Object.freeze([
  'active',
  'expired',
  'paused',
  'unavailable',
  'awaiting_verification',
]);

export const DDRS_ENTITY_TYPES = Object.freeze([
  'ddrs_funded_ngo',
  'government_office_or_ddrc',
  'statutory_grievance_body',
  'scheme_rule',
]);

export const DDRS_SERVICE_CATEGORIES = Object.freeze([
  {
    id: 'pre_school_early_intervention',
    label: 'Cross-Disability Pre-School & Early Intervention (0–6 years)',
    plainLanguageLabel: 'Early support and pre-school training for young children (0–6 years)',
    includesHomeOrCbr: true,
  },
  {
    id: 'therapy_counselling_centre',
    label: 'Cross-Disability Therapy & Counselling Centre',
    plainLanguageLabel: 'Physiotherapy, speech therapy, occupational therapy, and counselling',
    includesHomeOrCbr: true,
  },
  {
    id: 'special_school_hearing',
    label: 'Special School for Children with Hearing Impairment',
    plainLanguageLabel: 'Special school and hearing/speech education for deaf or hard-of-hearing children',
    includesHomeOrCbr: true,
  },
  {
    id: 'special_school_visual',
    label: 'Special School for Children with Visual Impairment',
    plainLanguageLabel: 'Special school, Braille, and low-vision support (including deafblindness)',
    includesHomeOrCbr: true,
  },
  {
    id: 'special_school_other_disabilities',
    label: 'Special School for Intellectual, Developmental & Multiple Disabilities',
    plainLanguageLabel: 'Special school for Intellectual Disability, Cerebral Palsy, Autism, or Multiple Disabilities',
    includesHomeOrCbr: true,
  },
  {
    id: 'special_learning_disability',
    label: 'Early Intervention / Therapy Centre for Specific Learning Disability (SLD)',
    plainLanguageLabel: 'Support and remedial therapy for children with learning disabilities',
    includesHomeOrCbr: false,
  },
  {
    id: 'halfway_home_psychosocial',
    label: 'Halfway Home for Psychosocial Rehabilitation (Treated & Controlled Mental Illness)',
    plainLanguageLabel: 'Transitional residential and social support after clinical mental health treatment',
    includesHomeOrCbr: true,
  },
  {
    id: 'cured_leprosy_rehabilitation',
    label: 'Rehabilitation Project for Cured Leprosy Persons',
    plainLanguageLabel: 'Medical follow-up, livelihood, and social rehabilitation after leprosy cure',
    includesHomeOrCbr: true,
  },
]);

export const DDRS_CORRECTION_REASONS = Object.freeze([
  'operational_status_change',
  'organisation_name_or_address',
  'service_category_mismatch',
  'district_or_jurisdiction_error',
  'grant_period_or_instalment_duplicate',
  'broken_or_superseded_source_url',
]);

export const DDRS_OFFICIAL_PORTALS = Object.freeze([
  {
    id: 'depwd-ddrs-index',
    name: 'DEPwD — Deendayal Divyangjan Rehabilitation Scheme (DDRS)',
    url: 'https://depwd.gov.in/en/ddrs/',
    scope: 'Official DDRS scheme guidelines (w.e.f. 2024-10-01) and year-wise grant release circulars',
  },
  {
    id: 'depwd-e-anudaan',
    name: 'DEPwD e-Anudaan Grants Portal',
    url: 'https://grants.depwd.gov.in/',
    scope: 'Online NGO proposal submission, State recommendation, and Grant-in-Aid tracking',
  },
  {
    id: 'swavlamban-udid',
    name: 'Swavlamban UDID Portal',
    url: 'https://www.swavlambancard.gov.in/',
    scope: 'Unique Disability ID (UDID) card / enrolment required for DDRS beneficiary claims',
  },
  {
    id: 'ngo-darpan',
    name: 'NITI Aayog NGO-Darpan Portal',
    url: 'https://ngodarpan.gov.in/',
    scope: 'Mandatory NGO Unique ID registration verification before e-Anudaan proposals',
  },
  {
    id: 'cpgrams-portal',
    name: 'CPGRAMS Public Grievance Portal',
    url: 'https://pgportal.gov.in/',
    scope: 'Central grievance filing (select Ministry of Social Justice & Empowerment → DEPwD)',
  },
  {
    id: 'ccpd-portal',
    name: 'Chief Commissioner for Persons with Disabilities (CCPD)',
    url: 'https://www.ccdisabilities.nic.in/',
    scope: 'Statutory RPwD Act rights & non-compliance complaints',
  },
]);

const NAT = Object.freeze({ level: 'national', states: [], districts: [], localBody: '' });
const stateJ = (state) => Object.freeze({ level: 'state', states: [state], districts: [], localBody: '' });
const districtJ = (state, district) =>
  Object.freeze({ level: 'district', states: [state], districts: [district], localBody: '' });

const DEPWD_AUTHORITY =
  'Department of Empowerment of Persons with Disabilities (DEPwD), Ministry of Social Justice & Empowerment, Government of India';

const GRANT_2023_24_URL =
  'https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2024/06/202406261784178579.pdf';

/**
 * Core factual DDRS scheme rules (purpose, organisation eligibility, beneficiary access,
 * referral routes, complaint routes, and govt-office vs NGO distinction).
 */
export const DDRS_SCHEME_RULES = Object.freeze([
  {
    id: 'rule-ddrs-scheme-purpose',
    topic: 'scheme_purpose',
    title: 'Scheme Purpose & Viability Gap Grant Model (Revised Guidelines w.e.f. 01.10.2024)',
    summary:
      'DDRS is a Central Sector Scheme through which DEPwD provides Grant-in-Aid (viability gap funding) to eligible non-governmental and voluntary organisations running approved rehabilitation, special education, therapy, and halfway-home projects under the RPwD Act, 2016.',
    plainLanguage:
      'The Central Government gives grant money to registered NGOs (not government offices) so they can run special schools, therapy centres, and halfway homes for persons with disabilities.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: '2024-10-01',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-2018-superseded',
    topic: 'scheme_purpose',
    title: 'Earlier Revised DDRS Guidelines (Effective 01.04.2018 — Superseded)',
    summary:
      'The April 2018 DDRS guideline norms have been superseded by revised DEPwD guidelines effective 1 October 2024. Do not rely on 2018 financial norms or application rules.',
    plainLanguage:
      'Old 2018 DDRS rules have expired and were replaced on 1 October 2024. Always check the 2024 guidelines before applying or verifying.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: '2018-04-01',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'expired',
  },
  {
    id: 'rule-ddrs-ngo-eligibility',
    topic: 'organisation_eligibility',
    title: 'Implementing Agency Eligibility, e-Anudaan & Mandatory Identifiers',
    summary:
      'Eligible entities include Registered Societies (Societies Registration Act, 1860 or state equivalent), Public Charitable Trusts, and Section 8 not-for-profit companies. Organisations must hold an NITI Aayog NGO-Darpan Unique ID, submit proposals online via e-Anudaan with State/UT Government recommendation, link beneficiary UDID / enrolment IDs, and engage RCI-CRR registered rehabilitation professionals.',
    plainLanguage:
      'Only registered non-profits (societies, trusts, or Section 8 companies) with an NGO-Darpan ID and State Government inspection/recommendation can apply online via e-Anudaan.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://grants.depwd.gov.in/',
    publicationDate: null,
    effectiveDate: '2024-10-01',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-funded-ngo-vs-govt-office',
    topic: 'govt_vs_ngo_distinction',
    title: 'Distinction: DDRS-Funded NGO vs Government Office / DDRC',
    summary:
      'A DDRS-funded organisation is an independent non-governmental Implementing Agency (PIA) receiving partial viability-gap grant assistance — NOT a government office, District Hospital, or District Disability Rehabilitation Centre (DDRC). Grant listing never implies government guarantee of service quality, continuous staffing, or vacant seats.',
    plainLanguage:
      'A DDRS-funded centre is run by a private NGO, not a government department. Receiving a government grant in one year does not guarantee good quality or free/open seats today.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: '2024-10-01',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-beneficiary-access-udid',
    topic: 'beneficiary_access',
    title: 'Beneficiary-Facing Access, UDID Requirement & Direct Verification Steps',
    summary:
      'Under DEPwD norms, a valid UDID card or UDID enrolment ID is required for beneficiaries counted under DDRS grants. Families seeking special school admission, therapy, or halfway-home support should verify current operational status, timings, fees/hostel rules, and RCI-certified specialist availability directly with the NGO and District Social Welfare / Empowerment of PwDs Office before travelling.',
    plainLanguage:
      'Keep a UDID card or UDID enrolment slip ready. Because grant lists do not show live vacancies or daily timings, always confirm directly with the centre or your District Social Welfare Office before visiting.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://www.swavlambancard.gov.in/',
    publicationDate: null,
    effectiveDate: '2024-04-01',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-referral-routes',
    topic: 'referral_routes',
    title: 'Official Referral Pathways (District Welfare Office, DDRC & RBSK DEIC)',
    summary:
      'Beneficiaries may be referred to appropriate rehabilitation providers or statutory schemes via the District Social Welfare / District Empowerment of Persons with Disabilities Office, a government District Disability Rehabilitation Centre (DDRC), or an RBSK District Early Intervention Centre (DEIC) for children aged 0–6 years.',
    plainLanguage:
      'For an official local referral, visit your District Social Welfare Office, government DDRC, or District Hospital DEIC (for children 0–6 years) rather than relying solely on an older NGO list.',
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-complaint-cpgrams',
    topic: 'complaint_routes',
    title: 'Grievance Route 1: CPGRAMS & DEPwD DDRS Desk (Scheme / Grant Misuse / Service Failure)',
    summary:
      'Complaints regarding DDRS grant administration, non-delivery of sanctioned project services, or NGO compliance failures can be filed on CPGRAMS (Ministry of Social Justice & Empowerment → DEPwD), with a 21-day standard redressal guideline per DoARPG circular referenced in PIB release dated 2 April 2025. Technical/scheme desk: ddrs-depwd@gov.in, help.grants-depwd@gov.in, 011-24360310 (9:30 AM – 5:30 PM).',
    plainLanguage:
      'If a DDRS-funded NGO misuses funds or refuses sanctioned services, file a complaint on pgportal.gov.in (CPGRAMS) under Ministry of Social Justice & Empowerment → DEPwD, or email ddrs-depwd@gov.in.',
    issuingAuthority: 'Ministry of Personnel, Public Grievances and Pensions / DEPwD (PIB PRID 2117813)',
    officialSourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2117813',
    publicationDate: '2025-04-02',
    effectiveDate: '2024-08-23',
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
  {
    id: 'rule-ddrs-complaint-ccpd-rpwd',
    topic: 'complaint_routes',
    title: 'Grievance Route 2: Chief / State Commissioner for Persons with Disabilities (RPwD Rights)',
    summary:
      'For denial of rights, accessibility failures, discrimination, or safety concerns affecting persons with disabilities, lodge a statutory complaint with the State Commissioner for Persons with Disabilities or the Chief Commissioner for Persons with Disabilities (CCPD). For immediate child or personal safety emergencies, call 112 or Childline 1098.',
    plainLanguage:
      'For discrimination, accessibility denial, or rights violations under the RPwD Act, complain to your State Commissioner or the Chief Commissioner for Persons with Disabilities (ccdisabilities.nic.in). Call 112 or 1098 in emergencies.',
    issuingAuthority: 'Office of the Chief Commissioner for Persons with Disabilities (CCPD), DEPwD',
    officialSourceUrl: 'https://www.ccdisabilities.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: NAT,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
  },
]);

function makeGrantRegisterNgo({
  id,
  registerRow,
  registerPage,
  state,
  district,
  organisationName,
  projectTitle,
  serviceCategory,
  status = 'awaiting_verification',
  lastVerifiedDate = '2026-12-23',
  statusDetail = null,
}) {
  return {
    id,
    recordKind: 'provider_project',
    entityType: 'ddrs_funded_ngo',
    isGovernmentOffice: false,
    organisationName,
    projectTitle,
    serviceCategories: [serviceCategory],
    fundingPeriod: '2023–24',
    registerReference: {
      documentTitle: 'DEPwD DDRS Grant-in-Aid Release Register (FY 2023–24)',
      row: registerRow,
      page: registerPage,
    },
    jurisdiction: districtJ(state, district),
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: `${GRANT_2023_24_URL}#page=${registerPage}`,
    publicationDate: '2024-06-26',
    effectiveDate: '2023-04-01',
    lastVerifiedDate,
    status,
    statusDetail:
      statusDetail ||
      'FY 2023–24 DDRS Grant-in-Aid release is verified in the official DEPwD register published on 26 June 2024; current-year operational continuity, staffing, and vacancies are awaiting verification against live e-Anudaan / State inspection records.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary:
        'Approach the organisation directly or request verification from the District Social Welfare / PwD Empowerment Office before visiting.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: 'Current fee/free-seat terms are unpublished in the grant register; confirm directly with the organisation and District Welfare Officer.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams', 'rule-ddrs-complaint-ccpd-rpwd'],
    qualityGuaranteed: false,
    plainLanguageSummary: `${organisationName} appears in DEPwD's FY 2023–24 grant release list (row ${registerRow}, page ${registerPage}) for ${district}, ${state}. It is a non-governmental organisation — not a government office — and live seat availability or current-year renewal must be confirmed directly.`,
    translations: {},
  };
}

/**
 * Directory entries combining:
 * 1. Official DEPwD DDRS verification & grievance infrastructure (`active`),
 * 2. Official FY 2023–24 DEPwD Grant-in-Aid NGO project entries across states/UTs
 *    (`awaiting_verification` for live current-year status, with full verified register citations),
 * 3. Transparent examples of `paused`, `expired`, `unavailable`, and stale-source (>180 days)
 *    records so users and automated tests verify non-inference across every state.
 *
 * Maintainers: follow `docs/DDRS_SERVICE_PROVIDER_DIRECTORY.md` to add another State/UT.
 */
export const DDRS_DIRECTORY_RECORDS = Object.freeze([
  {
    id: 'portal-depwd-e-anudaan-verification',
    recordKind: 'verification_portal',
    entityType: 'government_office_or_ddrc',
    isGovernmentOffice: true,
    organisationName: 'Department of Empowerment of Persons with Disabilities (DEPwD) — e-Anudaan & DDRS Section',
    projectTitle: 'Official DDRS Grant Processing, State Recommendation & NGO Verification Portal',
    serviceCategories: [
      'pre_school_early_intervention',
      'therapy_counselling_centre',
      'special_school_hearing',
      'special_school_visual',
      'special_school_other_disabilities',
      'special_learning_disability',
      'halfway_home_psychosocial',
      'cured_leprosy_rehabilitation',
    ],
    fundingPeriod: '2024–25 onwards',
    registerReference: null,
    jurisdiction: NAT,
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://grants.depwd.gov.in/',
    publicationDate: null,
    effectiveDate: '2024-10-01',
    lastVerifiedDate: '2026-12-23',
    status: 'active',
    statusDetail:
      'Official Government of India portal for DDRS NGO proposals, District Welfare inspection routing, and grant tracking.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary:
        'Government oversight office (NOT an NGO service delivery centre). Contact District Social Welfare Officer or DDRS Helpdesk to verify whether a local NGO holds an active current-year sanction.',
      contactPhone: '011-24360310 (Technical Support, 9:30 AM – 5:30 PM)',
      address: '5th Floor, Pt. Deendayal Antyodaya Bhawan, CGO Complex, Lodhi Road, New Delhi – 110003',
      timings: 'Monday–Friday, 9:30 AM – 5:30 PM (helpdesk)',
      vacancies: null,
      feesOrStipendNote: 'Public administration and grievance oversight desk; does not admit beneficiaries directly.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams', 'rule-ddrs-complaint-ccpd-rpwd'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'Central Government portal and helpdesk that manages DDRS grants to NGOs. Use it to verify scheme rules or escalate complaints, not as a walk-in clinic or school.',
    translations: {
      hi: {
        projectTitle: 'आधिकारिक DDRS अनुदान प्रक्रिया एवं NGO सत्यापन पोर्टल (e-Anudaan)',
        plainLanguageSummary:
          'यह भारत सरकार का आधिकारिक पोर्टल और हेल्पडेस्क है जो NGO को DDRS अनुदान प्रबंधन करता है। यह कोई स्कूल या क्लिनिक नहीं है; इसका उपयोग नियम जांचने और शिकायत दर्ज करने के लिए करें।',
      },
    },
  },
  {
    id: 'grievance-ccpd-statutory-office',
    recordKind: 'grievance_authority',
    entityType: 'statutory_grievance_body',
    isGovernmentOffice: true,
    organisationName: 'Office of the Chief Commissioner for Persons with Disabilities (CCPD)',
    projectTitle: 'Statutory RPwD Act Grievance & Reasonable Accommodation Authority',
    serviceCategories: [
      'pre_school_early_intervention',
      'therapy_counselling_centre',
      'special_school_hearing',
      'special_school_visual',
      'special_school_other_disabilities',
      'halfway_home_psychosocial',
    ],
    fundingPeriod: 'Standing statutory body',
    registerReference: null,
    jurisdiction: NAT,
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://www.ccdisabilities.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    status: 'active',
    statusDetail: 'Active statutory authority under the Rights of Persons with Disabilities Act, 2016.',
    beneficiaryAccess: {
      udidRequired: false,
      referralSummary:
        'Statutory grievance and rights redressal authority — NOT a DDRS-funded NGO. Accepts complaints on disability rights violations or accessibility denial.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: 'Statutory grievance authority; no service provider vacancies apply.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-ccpd-rpwd', 'rule-ddrs-complaint-cpgrams'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'Government statutory authority where persons with disabilities can file complaints about discrimination, denied accessibility, or RPwD Act violations.',
    translations: {
      hi: {
        projectTitle: 'मुख्य दिव्यांगजन आयुक्त कार्यालय (CCPD) — वैधानिक शिकायत प्राधिकरण',
        plainLanguageSummary:
          'यह एक सरकारी वैधानिक प्राधिकरण है (NGO नहीं), जहाँ दिव्यांगजन अधिकारों के उल्लंघन या सुगम्यता न मिलने पर शिकायत दर्ज कर सकते हैं।',
      },
    },
  },
  makeGrantRegisterNgo({
    id: 'ddrs-ap-prakasam-adi-andhra-id',
    registerRow: 2,
    registerPage: 1,
    state: 'Andhra Pradesh',
    district: 'Prakasam',
    organisationName: 'Adi Andhra Educational Society',
    projectTitle: 'Special School for Children with Intellectual / Developmental Disabilities',
    serviceCategory: 'special_school_other_disabilities',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-ap-eluru-adithya-hi',
    registerRow: 5,
    registerPage: 1,
    state: 'Andhra Pradesh',
    district: 'Eluru',
    organisationName: 'Adithya Educational Society',
    projectTitle: 'Special School for Children with Hearing Impairment',
    serviceCategory: 'special_school_hearing',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-ap-guntur-kala-vi',
    registerRow: 31,
    registerPage: 2,
    state: 'Andhra Pradesh',
    district: 'Guntur',
    organisationName: 'Kala Social Welfare Society',
    projectTitle: 'Special School for Children with Visual Impairment',
    serviceCategory: 'special_school_visual',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-ap-nandyala-louis-braille-vi',
    registerRow: 38,
    registerPage: 2,
    state: 'Andhra Pradesh',
    district: 'Nandyala',
    organisationName: 'Louis Braille Blind Welfare Association',
    projectTitle: 'Special School for Children with Visual Impairment',
    serviceCategory: 'special_school_visual',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-od-subarnapur-nrdc-leprosy',
    registerRow: 293,
    registerPage: 12,
    state: 'Odisha',
    district: 'Subarnapur',
    organisationName: 'National Rural Development Cooperation (NRDC)',
    projectTitle: 'Rehabilitation Project for Cured Leprosy Persons',
    serviceCategory: 'cured_leprosy_rehabilitation',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-od-subarnapur-nrdc-hi',
    registerRow: 294,
    registerPage: 12,
    state: 'Odisha',
    district: 'Subarnapur',
    organisationName: 'National Rural Development Cooperation (NRDC)',
    projectTitle: 'Special School for Children with Hearing Impairment',
    serviceCategory: 'special_school_hearing',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-od-sundargarh-rrrc-id',
    registerRow: 302,
    registerPage: 13,
    state: 'Odisha',
    district: 'Sundargarh',
    organisationName: 'Regional Rehabilitation & Research Centre',
    projectTitle: 'Special School for Children with Intellectual / Developmental Disabilities',
    serviceCategory: 'special_school_other_disabilities',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-od-nayagarh-saheed-yuba-hi',
    registerRow: 304,
    registerPage: 13,
    state: 'Odisha',
    district: 'Nayagarh',
    organisationName: 'Saheed Yuba Sangha',
    projectTitle: 'Special School for Children with Hearing Impairment',
    serviceCategory: 'special_school_hearing',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-tg-rangareddy-shanthiniketan-id',
    registerRow: 432,
    registerPage: 18,
    state: 'Telangana',
    district: 'Rangareddy',
    organisationName: 'Shanthiniketan',
    projectTitle: 'Special School for Children with Intellectual / Developmental Disabilities',
    serviceCategory: 'special_school_other_disabilities',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-tg-rangareddy-shanthiniketan-halfway',
    registerRow: 433,
    registerPage: 18,
    state: 'Telangana',
    district: 'Rangareddy',
    organisationName: 'Shanthiniketan',
    projectTitle: 'Halfway Home for Psychosocial Rehabilitation (Treated & Controlled Mental Illness)',
    serviceCategory: 'halfway_home_psychosocial',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-tg-nizamabad-sneha-vi',
    registerRow: 436,
    registerPage: 18,
    state: 'Telangana',
    district: 'Nizamabad',
    organisationName: 'Sneha Society for Rural Reconstruction',
    projectTitle: 'Special School for Children with Visual Impairment',
    serviceCategory: 'special_school_visual',
  }),
  makeGrantRegisterNgo({
    id: 'ddrs-tg-nizamabad-sneha-id',
    registerRow: 437,
    registerPage: 18,
    state: 'Telangana',
    district: 'Nizamabad',
    organisationName: 'Sneha Society for Rural Reconstruction',
    projectTitle: 'Special School for Children with Intellectual / Developmental Disabilities',
    serviceCategory: 'special_school_other_disabilities',
  }),
  {
    id: 'ddrs-mh-state-compliance-paused-notice',
    recordKind: 'state_verification_note',
    entityType: 'government_office_or_ddrc',
    isGovernmentOffice: true,
    organisationName: 'Commissionerate for Persons with Disabilities, Government of Maharashtra (e-Anudaan Verification Desk)',
    projectTitle: 'Maharashtra DDRS Proposal Scrutiny & RCI/UDID Compliance Verification',
    serviceCategories: ['pre_school_early_intervention', 'therapy_counselling_centre'],
    fundingPeriod: '2024–25 / transition cycle',
    registerReference: null,
    jurisdiction: stateJ('Maharashtra'),
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://grants.depwd.gov.in/',
    publicationDate: null,
    effectiveDate: '2024-10-01',
    lastVerifiedDate: '2026-12-23',
    status: 'paused',
    statusDetail:
      'State-wise live NGO list for Maharashtra under the October 2024 revised DDRS norms is conditional/paused for public directory listing until current State Grant-in-Aid Committee recommendations and RCI CRR checks are published.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary:
        'Check with the District Social Welfare / District Divyangjan Welfare Officer in Maharashtra or inspect the DEPwD grant-release archive before visiting an NGO.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: 'Unpublished in public directory; confirm active sanction directly.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams', 'rule-ddrs-complaint-ccpd-rpwd'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'Maharashtra NGO listings are paused for direct directory display until current-year State scrutiny lists are publicly verified. Contact your District Welfare Office for active referrals.',
    translations: {},
  },
  {
    id: 'ddrs-national-2018-grant-cycle-expired',
    recordKind: 'scheme_archive_notice',
    entityType: 'scheme_rule',
    isGovernmentOffice: true,
    organisationName: 'DEPwD Legacy 2018 DDRS Grant Norm Window',
    projectTitle: 'Legacy 2018 Financial Norms & Non-UDID Beneficiary Claims',
    serviceCategories: ['special_school_other_disabilities'],
    fundingPeriod: '2018–2024 (superseded)',
    registerReference: null,
    jurisdiction: NAT,
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: '2018-04-01',
    lastVerifiedDate: '2026-12-23',
    status: 'expired',
    statusDetail:
      'Expired/superseded on 1 October 2024 when DEPwD issued revised DDRS guidelines requiring online e-Anudaan processing, UDID linkage, and RCI CRR registration.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary: 'Do not rely on 2018 grant norms or paper application formats; refer to the October 2024 DDRS guidelines.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: 'Superseded guideline window.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'The old 2018 DDRS rules have expired and been replaced by the 1 October 2024 guidelines.',
    translations: {},
  },
  {
    id: 'ddrs-up-district-vacancy-unavailable',
    recordKind: 'state_verification_note',
    entityType: 'government_office_or_ddrc',
    isGovernmentOffice: true,
    organisationName: 'Uttar Pradesh — District-Level Live Seat & Fee Register for DDRS Projects',
    projectTitle: 'Live Vacancy, Fee & Hostel Seat Availability Feed (Uttar Pradesh)',
    serviceCategories: [
      'special_school_hearing',
      'special_school_visual',
      'special_school_other_disabilities',
    ],
    fundingPeriod: null,
    registerReference: null,
    jurisdiction: stateJ('Uttar Pradesh'),
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    status: 'unavailable',
    statusDetail:
      'No public official feed publishes live seat vacancies, waitlist lengths, or hostel capacity for DDRS-funded NGOs in Uttar Pradesh. Data is marked unavailable rather than estimated.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary:
        'Check District Divyangjan Empowerment Office or DEPwD grant-release archive directly; live vacancies are never published or guaranteed here.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: null,
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams', 'rule-ddrs-complaint-ccpd-rpwd'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'Live vacant seats and waiting lists for NGOs in Uttar Pradesh are not published in official datasets and are never guessed.',
    translations: {},
  },
  {
    id: 'ddrs-tn-stale-verification-sample',
    recordKind: 'state_verification_note',
    entityType: 'government_office_or_ddrc',
    isGovernmentOffice: true,
    organisationName: 'Tamil Nadu — Prior-Cycle DDRS Verification Reference',
    projectTitle: 'Tamil Nadu DDRS Grant Release Archive Reference (Re-verification Required)',
    serviceCategories: ['therapy_counselling_centre', 'special_learning_disability'],
    fundingPeriod: 'Archive cycle',
    registerReference: null,
    jurisdiction: stateJ('Tamil Nadu'),
    issuingAuthority: DEPWD_AUTHORITY,
    officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '2025-05-01',
    status: 'active',
    statusDetail:
      'Last verified more than 180 days ago; automatically flagged stale until a maintainer checks current DEPwD e-Anudaan records.',
    beneficiaryAccess: {
      udidRequired: true,
      referralSummary:
        'Re-verify current active projects through DEPwD or State Commissionerate for Welfare of Differently Abled before visiting.',
      contactPhone: null,
      address: null,
      timings: null,
      vacancies: null,
      feesOrStipendNote: 'Confirm current active status on DEPwD / e-Anudaan.',
    },
    complaintRouteIds: ['rule-ddrs-complaint-cpgrams', 'rule-ddrs-complaint-ccpd-rpwd'],
    qualityGuaranteed: false,
    plainLanguageSummary:
      'This Tamil Nadu verification check is more than 180 days old and must be re-checked against DEPwD before relying on it.',
    translations: {},
  },
]);

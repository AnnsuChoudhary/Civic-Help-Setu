/**
 * @file catalog.js
 * @description Official references, state/district/department variations,
 * library audit overlays, and privacy-safe illustrative sample entries
 * for the District Public Library Directory (#6495).
 *
 * Verified core records are imported from `src/data/libraryFacilities.js` so
 * existing verified URLs and dates are reused without duplication.
 * No live seat counts, waiting queues, or speculative availability numbers are allowed.
 */

export const CATALOG_REFERENCE_DATE = '2026-12-27';

export const DEPARTMENT_VARIATIONS = {
  central_ministry_board: {
    id: 'central_ministry_board',
    label: 'Central Ministry of Culture / Autonomous Board',
    jurisdictionLevel: 'National / Union Territory Board',
    governingFramework: 'Ministry of Culture autonomous library board rules & Gazette bylaws',
    typicalAuthority: 'Board of Directors / Director (Library Services)',
    membershipModel: 'Tiered reader categories (General, Student, Senior Citizen, Researcher) with board-notified refundable deposit',
    guarantorRule: 'Often requires institutional recommendation or Gazetted Officer / local representative attestation for lending cards',
    digitalAccessRule: 'OPAC & licensed e-resources plus open national repositories (NDLI / Sugamya Pustakalaya)',
    grievancePath: 'Library Board Grievance Desk → CPGRAMS (pgportal.gov.in)',
    officialPortalUrl: 'https://www.indiaculture.gov.in',
    lastVerified: '2026-10-15',
  },
  state_directorate: {
    id: 'state_directorate',
    label: 'State Directorate / Department of Public Libraries',
    jurisdictionLevel: 'State Public Library Act',
    governingFramework: 'State Public Libraries Act & Department of Public Libraries rules',
    typicalAuthority: 'Director / Commissioner of Public Libraries',
    membershipModel: 'State-wide standardized fee & refundable caution deposit schedule notified by Government Order',
    guarantorRule: 'Varies by state: permanent government employee, gazetted officer, or local corporator attestation may apply for Class A lending',
    digitalAccessRule: 'State Digital Public Library portal (where launched) alongside NDLI & SWAYAM open access',
    grievancePath: 'State Library Directorate Nodal Officer → State Citizen Grievance Portal',
    officialPortalUrl: 'https://rrrlf.nic.in',
    lastVerified: '2026-10-05',
  },
  district_authority: {
    id: 'district_authority',
    label: 'District Central Library / Zilla Granthalaya Samstha',
    jurisdictionLevel: 'District / Local Body Library Authority',
    governingFramework: 'District Library Authority bylaws issued under State Public Libraries Act',
    typicalAuthority: 'District Librarian / Secretary, District Library Authority',
    membershipModel: 'Local district resident proof required; branch transfer rules vary by district authority',
    guarantorRule: 'Varies by district notification — verify directly at the District Central Library counter',
    digitalAccessRule: 'Usually shares state OPAC feed where digitised; rural/branch catalogue availability is often not published online',
    grievancePath: 'District Librarian → State Directorate of Public Libraries / District Collectorate Grievance Cell',
    officialPortalUrl: 'https://rrrlf.nic.in',
    lastVerified: '2026-04-10',
  },
  aided_heritage_society: {
    id: 'aided_heritage_society',
    label: 'Government-Aided / Heritage Society Library',
    jurisdictionLevel: 'Metropolitan / State-Aided Institution',
    governingFramework: 'Society charter, bylaws, and grant-in-aid public reading agreements',
    typicalAuthority: 'Honorary Secretary / Managing Committee & Chief Librarian',
    membershipModel: 'Society membership tiers often require proposer/existing-member endorsement and separate reading-room passes',
    guarantorRule: 'Existing life member or institutional proposer endorsement typically required',
    digitalAccessRule: 'Digitized heritage archives (e.g., Granth Sanjeevani) may allow free public browsing without lending membership',
    grievancePath: 'Library Chief Librarian / Honorary Secretary office',
    officialPortalUrl: 'https://asiaticsociety.org.in',
    lastVerified: '2026-09-20',
  },
};

export const OFFICIAL_SYSTEM_REFERENCES = [
  {
    id: 'rrrlf',
    title: 'Raja Rammohun Roy Library Foundation (RRRLF)',
    authority: 'Ministry of Culture, Government of India',
    jurisdiction: 'National',
    category: 'Policy & Public Library Support',
    sourceUrl: 'https://rrrlf.nic.in',
    lastVerified: '2026-10-15',
    sourceStatus: 'active',
    note: 'Nodal central agency supporting state and district public libraries across India.',
  },
  {
    id: 'ndli',
    title: 'National Digital Library of India (NDLI)',
    authority: 'Ministry of Education & IIT Kharagpur',
    jurisdiction: 'National',
    category: 'Digital Catalogue & e-Resources',
    sourceUrl: 'https://ndl.iitkgp.ac.in/faq',
    lastVerified: '2026-10-15',
    sourceStatus: 'active',
    note: 'Digital learning repository; some resources are open access while others require registration.',
  },
  {
    id: 'sugamya',
    title: 'Sugamya Pustakalaya Accessible Library',
    authority: 'DAISY Forum of India & Ministry of Social Justice',
    jurisdiction: 'National',
    category: 'Accessible Reading Formats',
    sourceUrl: 'https://sugamyapustakalaya.in',
    lastVerified: '2026-10-15',
    sourceStatus: 'active',
    note: 'Accessible DAISY, Braille, and audio books for persons with print disabilities.',
  },
  {
    id: 'cpgrams',
    title: 'CPGRAMS Public Grievance Portal',
    authority: 'DARPG, Government of India',
    jurisdiction: 'National (Central Ministries & participating States)',
    category: 'Grievance Escalation',
    sourceUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-27',
    sourceStatus: 'active',
    note: 'Official portal for filing service or accessibility grievances with Central authorities.',
  },
  {
    id: 'dpl-rules',
    title: 'Delhi Public Library Membership Rules',
    authority: 'Delhi Public Library Board, Ministry of Culture',
    jurisdiction: 'Delhi (Central Delhi & branches)',
    category: 'Membership Rules & Forms',
    sourceUrl: 'https://dpl.gov.in/membership-rules',
    lastVerified: '2026-10-15',
    sourceStatus: 'active',
    note: 'Official membership eligibility, caution deposit, and renewal rules.',
  },
  {
    id: 'karnataka-dpl',
    title: 'Karnataka Department of Public Libraries Rules',
    authority: 'Department of Public Libraries, Govt. of Karnataka',
    jurisdiction: 'Karnataka',
    category: 'State Directorate Rules',
    sourceUrl: 'https://dpl.karnataka.gov.in/page/Rules+and+Regulations/en',
    lastVerified: '2026-10-05',
    sourceStatus: 'active',
    note: 'Official state public library rules and regulations.',
  },
  {
    id: 'kerala-scl',
    title: 'State Central Library Kerala Rules (Annual Review Overdue)',
    authority: 'Kerala State Public Library Authority',
    jurisdiction: 'Kerala (Thiruvananthapuram)',
    category: 'State Central Library Rules',
    sourceUrl: 'https://statelibrary.kerala.gov.in/rules',
    lastVerified: '2024-01-10',
    sourceStatus: 'active',
    note: 'Last verified more than 365 days ago — verify fees and hours directly on the official portal.',
  },
];

/**
 * Per-library audit overlays mapping verified entries in `src/data/libraryFacilities.js`
 * to department variations, published opening notices, static facility resource info,
 * and accessibility audit fields (using `'unknown'` whenever unverified).
 */
export const LIBRARY_OVERLAYS_BY_ID = {
  'delhi-public-library-central': {
    departmentType: 'central_ministry_board',
    officialFormsUrl: 'https://dpl.gov.in/membership-rules',
    statusNoticeUrl: 'https://dpl.gov.in',
    openingNotices: [
      {
        title: 'Standard Hours & Holiday Closure Notice',
        detail: 'Closed on Gazetted National Holidays (Republic Day, Independence Day, Gandhi Jayanti). Verify sudden maintenance closures on dpl.gov.in.',
        effectiveDate: '2026-10-15',
        sourceUrl: 'https://dpl.gov.in',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Lending & Reference Sections', availability: 'published', note: 'Available per notified operating hours.' },
      { resource: 'Braille & Audio Book Section', availability: 'published', note: 'Reported available in verified source; confirm slot/assistance on site.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'No official live seat-count feed published. Never estimated by this app.' },
    ],
    escalationChannel: 'Delhi Public Library Board Desk (dpl.gov.in) or CPGRAMS (pgportal.gov.in)',
  },
  'national-library-of-india-kolkata': {
    departmentType: 'central_ministry_board',
    officialFormsUrl: 'https://nationallibrary.gov.in/membership-and-readers-rules',
    statusNoticeUrl: 'https://nationallibrary.gov.in',
    openingNotices: [
      {
        title: 'Reader Registration & Holiday Schedule',
        detail: 'Check official portal notices before travelling for holiday closures or rare-book reading-room maintenance.',
        effectiveDate: '2026-09-10',
        sourceUrl: 'https://nationallibrary.gov.in',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'OPAC & Digital Archive Access', availability: 'published', note: 'Published at nationallibrary.gov.in/opac.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live API.' },
    ],
    escalationChannel: 'National Library Reader Services / CPGRAMS (pgportal.gov.in)',
  },
  'anna-centenary-library-chennai': {
    departmentType: 'state_directorate',
    officialFormsUrl: null,
    statusNoticeUrl: 'https://annacentenarylibrary.org',
    openingNotices: [
      {
        title: 'Official Closure & Floor Maintenance Advisories',
        detail: 'Check the official library portal for current floor-specific notices and holiday timings.',
        effectiveDate: '2026-09-01',
        sourceUrl: 'https://annacentenarylibrary.org',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Tamil Nadu Digital Library & SWAYAM Access', availability: 'published', note: 'Online access links verified from repository records.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live feed.' },
    ],
    escalationChannel: 'Directorate of Public Libraries, Tamil Nadu',
  },
  'state-central-library-bengaluru': {
    departmentType: 'state_directorate',
    officialFormsUrl: 'https://dpl.karnataka.gov.in/page/Rules+and+Regulations/en',
    statusNoticeUrl: 'https://dpl.karnataka.gov.in',
    openingNotices: [
      {
        title: 'State Library Rules & Operating Schedule',
        detail: 'Operating schedule and holiday closures follow Department of Public Libraries, Karnataka circulars.',
        effectiveDate: '2026-10-05',
        sourceUrl: 'https://dpl.karnataka.gov.in/page/Rules+and+Regulations/en',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'e-Sarvajanika Granthalaya Digital Library', availability: 'published', note: 'Digital portal available at karnatakadigitalpubliclibrary.org.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live feed.' },
    ],
    escalationChannel: 'Department of Public Libraries, Govt. of Karnataka',
  },
  'state-central-library-hyderabad': {
    departmentType: 'state_directorate',
    officialFormsUrl: 'https://publiclibraries.telangana.gov.in/rules',
    statusNoticeUrl: 'https://publiclibraries.telangana.gov.in',
    openingNotices: [
      {
        title: 'Department Notices & Weekly Off Schedule',
        detail: 'Verify weekly off and restoration notices on the Telangana Public Libraries portal.',
        effectiveDate: '2026-08-14',
        sourceUrl: 'https://publiclibraries.telangana.gov.in/rules',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Telangana Digital Library Portal', availability: 'published', note: 'Listed in official department records.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live feed.' },
    ],
    escalationChannel: 'Director of Public Libraries, Telangana',
  },
  'mumbai-asiatic-society-central-library': {
    departmentType: 'aided_heritage_society',
    officialFormsUrl: 'https://asiaticsociety.org.in/membership-rules',
    statusNoticeUrl: 'https://asiaticsociety.org.in',
    openingNotices: [
      {
        title: 'Society Membership & Reading Room Advisories',
        detail: 'Separate rules apply to lending membership and public reference visits; verify current circulars online.',
        effectiveDate: '2026-09-20',
        sourceUrl: 'https://asiaticsociety.org.in/membership-rules',
        status: 'published',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Granth Sanjeevani Digitized Archive', availability: 'published', note: 'Heritage digital repository hosted at granthsanjeevani.com.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live feed.' },
    ],
    escalationChannel: 'Asiatic Society of Mumbai — Chief Librarian / Honorary Secretary',
  },
  'kerala-state-central-library-trivandrum': {
    departmentType: 'state_directorate',
    officialFormsUrl: 'https://statelibrary.kerala.gov.in/rules',
    statusNoticeUrl: 'https://statelibrary.kerala.gov.in',
    openingNotices: [
      {
        title: 'Verification Overdue — Check Current Notices',
        detail: 'Directory record was last verified on 2024-01-10. Confirm current hours, holiday closures, and fees directly with the State Central Library.',
        effectiveDate: '2024-01-10',
        sourceUrl: 'https://statelibrary.kerala.gov.in/rules',
        status: 'stale',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Kerala State Central e-Library', availability: 'published', note: 'Listed in 2024 audit; verify live availability directly.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Not published via live feed.' },
    ],
    escalationChannel: 'Kerala State Public Library Authority',
  },
};

/**
 * Privacy-safe illustrative sample entries demonstrating:
 * 1) A District Authority variation with stale source verification (>180 days)
 * 2) A District branch record with unavailable/unverified source URL & missing fees
 */
export const ILLUSTRATIVE_SAMPLE_LIBRARIES = [
  {
    id: 'sample-district-central-library-stale',
    dataKind: 'illustrative_sample',
    name: 'Sample District Central Library (Stale Audit Demo)',
    libraryType: 'district_central_library',
    departmentType: 'district_authority',
    managingAuthority: 'Sample District Library Authority (Illustrative Placeholder)',
    jurisdiction: {
      level: 'district',
      states: ['Maharashtra'],
      districts: ['Pune (Sample District)'],
      localBody: 'Sample District Library Committee',
    },
    state: 'Maharashtra',
    district: 'Pune (Sample District)',
    address: 'Illustrative civic record — no street address asserted',
    officialContact: {
      phone: [],
      email: '',
      portalUrl: 'https://rrrlf.nic.in',
      opacCatalogueUrl: '',
    },
    officialFormsUrl: '',
    statusNoticeUrl: '',
    operatingHours: {
      hours: null,
      readingRoomHours: null,
      closedDays: [],
    },
    membershipCategories: [
      {
        category: 'general_adult',
        eligibility: 'Illustrative example: district resident address proof required under district bylaws.',
        annualFee: null,
        cautionDeposit: null,
        isDepositRefundable: null,
        maxBooksAllowed: null,
        loanPeriodDays: null,
      },
    ],
    statutoryCharges: {
      isFree: null,
      feeSchedule: [],
      cautionDeposit: { amount: null, refundable: null, refundTimeline: null },
      lateFinesPerDay: null,
    },
    renewalRules: {
      loanPeriodDays: null,
      maxRenewalsAllowed: null,
      onlineRenewalAvailable: false,
      renewalWindowDays: null,
      conditions: 'Illustrative record: online renewal status is not confirmed; verify at the district counter.',
    },
    digitalLearningResources: [
      {
        name: 'National Digital Library of India (NDLI)',
        provider: 'Ministry of Education & IIT Kharagpur',
        accessType: 'mixed_access',
        url: 'https://ndl.iitkgp.ac.in/faq',
        description: 'Open national repository usable regardless of district library OPAC digitization status.',
      },
    ],
    requiredDocuments: [
      {
        name: 'Local District Residence Proof (illustrative)',
        type: 'required',
        condition: 'Exact accepted list depends on current District Library Authority notification.',
      },
    ],
    accessibility: {
      wheelchairAccessible: true,
      brailleSection: false,
      screenReaderWorkstations: null,
      audioBooksAvailable: null,
      accessibleRestrooms: null,
    },
    openingNotices: [
      {
        title: 'Stale Notice Example — Confirm Before Visiting',
        detail: 'Illustrative notice demonstrating how records older than 180 days display a stale verification warning.',
        effectiveDate: '2026-04-10',
        sourceUrl: 'https://rrrlf.nic.in',
        status: 'stale',
      },
    ],
    publicResourceAvailability: [
      { resource: 'District Digital OPAC Feed', availability: 'not_published', note: 'Not published online for this illustrative district record.' },
      { resource: 'Live Reading-Hall Seat Vacancy', availability: 'not_published', note: 'Never estimated by this directory.' },
    ],
    escalationChannel: 'District Librarian → State Directorate of Public Libraries',
    auditMetadata: {
      sourceUrl: 'https://rrrlf.nic.in',
      effectiveDate: '2025-04-01',
      lastVerified: '2026-04-10',
      verifiedBy: 'Illustrative Sample Dataset (Not Official)',
      sourceStatus: 'active',
    },
  },
  {
    id: 'sample-block-branch-library-unavailable',
    dataKind: 'illustrative_sample',
    name: 'Sample Block Branch Library (Unavailable Source Demo)',
    libraryType: 'branch_library',
    departmentType: 'district_authority',
    managingAuthority: 'Block / Taluka Library Unit (Illustrative Placeholder)',
    jurisdiction: {
      level: 'district',
      states: ['Odisha'],
      districts: ['Cuttack (Sample Block)'],
      localBody: 'Sample Block Reading Room',
    },
    state: 'Odisha',
    district: 'Cuttack (Sample Block)',
    address: 'Illustrative civic record — verify local branch location directly',
    officialContact: {
      phone: [],
      email: '',
      portalUrl: '',
      opacCatalogueUrl: '',
    },
    officialFormsUrl: '',
    statusNoticeUrl: '',
    operatingHours: {
      hours: null,
      readingRoomHours: null,
      closedDays: [],
    },
    membershipCategories: [],
    statutoryCharges: {
      isFree: null,
      feeSchedule: [],
      cautionDeposit: { amount: null, refundable: null, refundTimeline: null },
      lateFinesPerDay: null,
    },
    renewalRules: {
      loanPeriodDays: null,
      maxRenewalsAllowed: null,
      onlineRenewalAvailable: null,
      renewalWindowDays: null,
      conditions: 'Not published in verified source. Confirm locally.',
    },
    digitalLearningResources: [],
    requiredDocuments: [],
    accessibility: {
      wheelchairAccessible: null,
      brailleSection: null,
      screenReaderWorkstations: null,
      audioBooksAvailable: null,
      accessibleRestrooms: null,
    },
    openingNotices: [
      {
        title: 'Official Opening Notice Unavailable',
        detail: 'No published government notice URL is currently reachable for this illustrative branch.',
        effectiveDate: '',
        sourceUrl: '',
        status: 'unavailable',
      },
    ],
    publicResourceAvailability: [
      { resource: 'Branch Digital Catalogue & Hours Feed', availability: 'unavailable', note: 'Source URL unavailable. Do not assume hours or fees.' },
    ],
    escalationChannel: 'District Library Office / State Directorate of Culture & Libraries',
    auditMetadata: {
      sourceUrl: '',
      effectiveDate: '',
      lastVerified: '',
      verifiedBy: 'Illustrative Sample Dataset (Source Unavailable)',
      sourceStatus: 'unavailable',
    },
  },
];

export const FEEDBACK_CATEGORIES = [
  { id: 'ramp_or_wheelchair_access', label: 'Ramp, entrance, or wheelchair access barrier' },
  { id: 'accessible_restroom', label: 'Accessible restroom missing or locked' },
  { id: 'braille_or_screen_reader', label: 'Braille, audio book, or screen-reader workstation issue' },
  { id: 'digital_catalogue_or_opac_down', label: 'Digital catalogue / OPAC link broken or inaccessible' },
  { id: 'membership_form_or_rules_mismatch', label: 'Membership form, fee, or document rules mismatch' },
  { id: 'opening_hours_or_notice_mismatch', label: 'Opening hours or closure notice mismatch' },
  { id: 'drinking_water_or_lighting_or_seating', label: 'Drinking water, lighting, lift, or seating fault' },
  { id: 'other_service_barrier', label: 'Other inaccessible or non-functional library service' },
];

export const LIBRARY_TYPE_LABELS = {
  national_library: 'National Library',
  state_central_library: 'State Central Library',
  district_central_library: 'District Central Library',
  city_central_library: 'City Central Library',
  branch_library: 'Branch Library',
  digital_learning_centre: 'Digital Learning Centre',
  community_library: 'Community Library',
};

export const CATEGORY_LABELS = {
  general_adult: 'General Adult',
  student: 'Student',
  senior_citizen: 'Senior Citizen',
  children: 'Children / Juvenile',
  researcher: 'Researcher / Scholar',
};

export const DISCLAIMER_TEXT =
  'Independent civic-information directory. This tool does NOT submit membership applications, verify your eligibility, reserve seats, or send feedback directly to any government library.';

export const PRIVACY_NOTICE_TEXT =
  'Privacy-first: Do not enter Aadhaar, PAN, phone numbers, email addresses, library card numbers, or your reading/borrowing history. Any detected identifiers are redacted automatically before creating a local feedback slip.';

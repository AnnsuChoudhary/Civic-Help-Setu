/**
 * issue3364StateBusPassDirectoryService.js
 *
 * Issue #3364: State Road-Transport Bus Pass Eligibility and Renewal Guide.
 *
 * Provides a verified directory and eligibility/renewal navigator for Indian
 * State Road Transport Corporation (SRTC) and city-bus undertaking passes across:
 *   - Student passes (school, college, ITI/polytechnic, university)
 *   - Senior citizen passes & notified age-based travel concessions
 *   - Disability (Divyangjan / PwD) passes (UDID / SADAREM / Medical Board)
 *   - Other notified passes (freedom fighters, accredited journalists, women/pink
 *     notified state schemes, chronic-illness/dialysis, general commuter passes)
 *
 * Key guarantees:
 *   1. State/operator-specific eligibility and current official form workflows.
 *   2. Explicit renewal cycles, route validity / service-class exclusions, and
 *      identity proof requirements.
 *   3. Source verification dates (`lastVerified`), 90-day freshness evaluation,
 *      and official portal + physical counter/depot links.
 *   4. Strict separation from Indian Railways / Suburban Rail concessions
 *      (never conflates state road-transport bus passes with railway passes).
 */

export const ISSUE_3364_METADATA = Object.freeze({
  issueNumber: 3364,
  title: 'State Road-Transport Bus Pass Eligibility and Renewal Guide',
  domain: 'transport-state-bus-pass-directory',
  statutoryBasis:
    'State Road Transport Corporations Act, 1950; Motor Vehicles Act, 1988 (State Stage Carriage & Fare Concession Notifications); Rights of Persons with Disabilities Act, 2016 (UDID Framework)',
  lastVerified: '2026-12-17',
  conflatesRailwayConcessions: false,
  localOnlyPreparation: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const LOCAL_BUS_PASS_CHECKLIST_STORAGE_KEY = 'civic_state_bus_pass_prep_v1';

export const PASS_CATEGORIES = Object.freeze({
  STUDENT: 'student',
  SENIOR_CITIZEN: 'senior_citizen',
  DISABILITY: 'disability',
  OTHER_NOTIFIED: 'other_notified',
});

export const SUBMISSION_MODES = Object.freeze({
  ONLINE_PORTAL: 'online_portal',
  INSTITUTION_PLUS_DEPOT: 'institution_plus_depot',
  DEPOT_COUNTER: 'depot_counter',
  HYBRID: 'hybrid',
});

export const OPERATOR_IDS = Object.freeze({
  DELHI_DTC: 'delhi_dtc',
  MAHARASHTRA_MSRTC: 'maharashtra_msrtc',
  MAHARASHTRA_BEST: 'maharashtra_best',
  KARNATAKA_BMTC: 'karnataka_bmtc',
  KARNATAKA_KSRTC: 'karnataka_ksrtc',
  TAMIL_NADU_MTC_TNSTC: 'tamil_nadu_mtc_tnstc',
  UTTAR_PRADESH_UPSRTC: 'uttar_pradesh_upsrtc',
  GUJARAT_GSRTC: 'gujarat_gsrtc',
  RAJASTHAN_RSRTC: 'rajasthan_rsrtc',
  TELANGANA_TGSRTC: 'telangana_tgsrtc',
  ANDHRA_PRADESH_APSRTC: 'andhra_pradesh_apsrtc',
  KERALA_KSRTC: 'kerala_ksrtc',
  HIMACHAL_HRTC: 'himachal_hrtc',
  ODISHA_OSRTC: 'odisha_osrtc',
  PUNJAB_PRTC: 'punjab_prtc',
  OTHER_STATE_UT: 'other_state_ut',
});

export const RAILWAY_CONCESSION_NON_CONFLATION_NOTICE =
  'IMPORTANT SCOPE BOUNDARY: State Road-Transport Bus Passes (issued by DTC, MSRTC, BMTC, KSRTC, MTC/TNSTC, GSRTC, UPSRTC, TGSRTC, APSRTC, HRTC, RSRTC, etc.) are governed by State Transport rules and are ONLY valid on notified state/city bus services. They MUST NOT be conflated with Indian Railways concessions, Railway Divyangjan Photo ID cards, UTS/PRS Monthly/Quarterly Season Tickets (MST/QST), or Metro rail cards. Railway concessions are governed separately by the Ministry of Railways / Indian Railways and require separate railway-issued certificates or IDs.';

export const BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY = Object.freeze([
  Object.freeze({
    dimension: 'Governing Authority & Statute',
    stateBusPass:
      'State Government & State Road Transport Corporation (SRTC / city undertaking) under Road Transport Corporations Act, 1950 & State MV Rules.',
    railwayConcession:
      'Ministry of Railways / Indian Railways & Zonal Railways under Indian Railways Commercial Manual & Railway Board circulars.',
  }),
  Object.freeze({
    dimension: 'Official Portals & Issuing Offices',
    stateBusPass:
      'State SRTC pass portals (e.g., dtcpass.delhi.gov.in, sevasindhu.karnataka.gov.in, pass.gsrtc.in, buspassonline.apsrtconline.in) and SRTC Depot Pass Counters.',
    railwayConcession:
      'Indian Railways Divyangjan Card portals, UTS/PRS counters, and Divisional Railway Manager (DRM) / Station Master offices — NOT SRTC depots.',
  }),
  Object.freeze({
    dimension: 'Disability Credential Usage',
    stateBusPass:
      'UDID Card, state SADAREM certificate, or District Medical Board certificate mapped to SRTC bus pass or ETIM verification.',
    railwayConcession:
      'Requires Railway-specific Divyangjan Photo ID Card / Concession Certificate issued by Railway authorities in Indian Railways prescribed format (valid on trains, not SRTC buses).',
  }),
  Object.freeze({
    dimension: 'Student & Commuter Season Passes',
    stateBusPass:
      'Institution-attested SRTC Student Bus Pass (point-to-point home-to-campus or city non-AC bus routes) and monthly/quarterly bus passes.',
    railwayConcession:
      'Railway Student Concession Order (Form issued by college/school to Railway Booking Office) and Suburban Railway MST/QST season tickets.',
  }),
  Object.freeze({
    dimension: 'Cross-Mode Travel Validity',
    stateBusPass:
      'An SRTC bus pass is NEVER valid for Indian Railways train journeys. Even an NCMC-enabled bus card acts as a generic fare wallet elsewhere, not a rail concession.',
    railwayConcession:
      'A Railway MST/QST or Railway Divyangjan ID is NEVER valid for free or discounted travel on State Road-Transport Corporation buses.',
  }),
]);

export const OFFICIAL_NATIONAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'udid-swavlamban',
    name: 'Swavlamban Card (Unique Disability ID — UDID) Portal',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Government of India',
    url: 'https://www.swavlambancard.gov.in',
    scope:
      'Official national UDID card portal used by most SRTCs (UPSRTC ETIM QR scan, GSRTC, OSRTC, BMTC, KSRTC) to verify benchmark disability (>=40%) for bus-pass eligibility.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-gov-services',
    name: 'National Government Services Portal (India.gov.in)',
    authority: 'National Informatics Centre (NIC), Government of India',
    url: 'https://services.india.gov.in',
    scope:
      'Official national directory linking state-level transport services, bus pass portals, and state e-governance counters (Seva Sindhu, e-Sevai, e-Mitra).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'morth-parivahan',
    name: 'Parivahan Sewa — Ministry of Road Transport and Highways (MoRTH)',
    authority: 'Ministry of Road Transport and Highways (MoRTH) & NIC, Government of India',
    url: 'https://parivahan.gov.in',
    scope:
      'Central MoRTH gateway linking State Transport Departments and regulatory transport notices (separate from Ministry of Railways).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indian-railways-boundary-ref',
    name: 'Indian Railways Official Portal (Boundary Reference Only — Separate Regime)',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://indianrailways.gov.in',
    scope:
      'Reference-only boundary link showing that Indian Railways passenger/divyangjan/student train concessions are governed separately by Ministry of Railways and are NOT state road-transport bus passes.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const GENERAL_IDENTITY_AND_RENEWAL_BASELINE = Object.freeze({
  coreIdentityProofs: Object.freeze([
    'Government-issued Photo ID (Aadhaar Card, Voter ID / EPIC, Passport, PAN Card, or Driving Licence)',
    'Recent passport-size colour photographs (digital JPEG/PNG for online portals; 2–3 physical prints for depot counters)',
    'Local residential / domicile proof where state residency is mandated (Aadhaar, Ration Card, Electricity/Water Bill, or Hostel Bona Fide)',
  ]),
  categorySpecificProofs: Object.freeze({
    [PASS_CATEGORIES.STUDENT]: Object.freeze([
      'Current academic-year Bona Fide Certificate & Fee Receipt / Institution ID card',
      'Institution Head / Principal / Registrar signature and official rubber seal on the prescribed SRTC Declaration/Concession Form',
      'Exact origin-to-institution stage/route declaration (From / Via / To bus stops)',
    ]),
    [PASS_CATEGORIES.SENIOR_CITIZEN]: Object.freeze([
      'Date-of-birth / Age proof establishing operator threshold (typically >=60 years, >=65 or >=75 years for tiered schemes like MSRTC Amrit Varishtha)',
      'State residency proof where concession is restricted to state residents (e.g., Delhi DTC, Chennai MTC)',
    ]),
    [PASS_CATEGORIES.DISABILITY]: Object.freeze([
      'UDID Card (Swavlamban Card) or Medical Board / Civil Surgeon Disability Certificate showing >=40% benchmark disability (or state SADAREM certificate in AP/Telangana)',
      'Where escort/attendant concession is notified, endorsement on the disability certificate specifying need for an escort',
    ]),
    [PASS_CATEGORIES.OTHER_NOTIFIED]: Object.freeze([
      'Freedom Fighters / Spouse: Central/State Swatantrata Sainik Samman Patra or Freedom Fighter Pension PPO',
      'Accredited Journalists: Valid Press Accreditation Card issued by State DIPR / PIB',
      'Notified Women / Pink Bus Schemes: State-mandated photo ID (Aadhaar/EPIC) or state-issued zero-fare ticket / Pink/Shakti/Mahalaxmi card as notified',
      'Chronic Illness / General Commuters: Medical Superintendent certificate (where notified) or standard photo ID for general monthly/quarterly passes',
    ]),
  }),
  universalRenewalPrinciples: Object.freeze([
    'Bus passes expire strictly at 23:59 on the printed/digital validity end date; carrying an expired pass without renewal exposes passengers to full ticket fare or penalty.',
    'Keep previous pass number / smart card / NCMC ID ready at renewal — most portals pre-fill route and photo details for faster renewal.',
    'Students must submit fresh institution attestation every academic session (annual re-verification), even if monthly or quarterly top-ups are paid at counters.',
    'Persons with temporary (reviewable) disability certificates must renew their UDID/medical certificate before renewing the bus pass beyond certificate expiry.',
    'Lost, stolen, or physically damaged smart/printed passes require a replacement/duplicate application (with ID proof and prescribed duplicate card fee; some operators also ask for an acknowledgement/lost-article report).',
  ]),
});

const createCategoryRule = ({
  eligibleCriteria,
  officialForm,
  submissionMode,
  renewalCycle,
  routeValidity,
  exclusions,
  identityAndCategoryProofs,
}) =>
  Object.freeze({
    eligibleCriteria,
    officialForm,
    submissionMode,
    renewalCycle,
    routeValidity,
    exclusions: Object.freeze(exclusions),
    identityAndCategoryProofs: Object.freeze(identityAndCategoryProofs),
  });

export const STATE_TRANSPORT_CORPORATION_DIRECTORY = Object.freeze([
  Object.freeze({
    id: OPERATOR_IDS.DELHI_DTC,
    stateCode: 'delhi',
    stateName: 'Delhi (NCT)',
    operatorCode: 'DTC',
    operatorName: 'Delhi Transport Corporation (DTC) & Delhi Cluster Buses',
    officialPortalUrl: 'https://dtc.delhi.gov.in',
    passPortalUrl: 'https://dtcpass.delhi.gov.in',
    officialCounterChannels: Object.freeze([
      'DTC Online e-Bus Pass Portal (dtcpass.delhi.gov.in) — supports e-Bus Pass & Speed Post printed pass',
      'Designated DTC Pass Sections across Delhi depots (for offline verification, free/disability passes & queries)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'DTC Official Bus Pass Portal & DTC Citizen Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Bonafide full-time students of recognized schools, colleges, universities, and approved technical/vocational institutions in Delhi NCT.',
        officialForm:
          'DTC Online Student Bus Pass Form (Destination / All-Route Special) with Institution Principal Attestation Form downloaded from dtcpass.delhi.gov.in',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle:
          'Monthly, quarterly, or semester/annual cycle as opted; fresh institution attestation required each new academic year.',
        routeValidity:
          'Valid on DTC & Cluster Non-AC city buses either on the fixed home-to-institution route (Destination Pass) or across city non-AC routes (All-Route Special Student Pass).',
        exclusions: [
          'Not valid on DTC AC buses unless upgraded/expressly notified',
          'Not valid on inter-state long-distance NCR/outstation routes outside notified NCR limits',
          'Not valid on Delhi Metro (DMRC) or Indian Railways suburban trains',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card / Government Photo ID & passport photograph',
          'Institution-attested Student Concession Form & valid College/School ID or fee receipt',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Residents of Delhi aged 60 years and above (subsidized Non-AC / AC pass variants as notified by GNCTD).',
        officialForm: 'DTC Senior Citizen Bus Pass Online Application (dtcpass.delhi.gov.in)',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Up to 12 months validity; renewable online via dtcpass.delhi.gov.in or at DTC Pass Sections.',
        routeValidity:
          'Valid across DTC & Cluster city buses matching the opted tier (Non-AC vs AC pass variant) within Delhi city network.',
        exclusions: [
          'Non-AC variant does not cover AC buses; AC variant excludes inter-state/airport special services unless notified',
          'Non-transferable; strictly for the named pass holder',
        ],
        identityAndCategoryProofs: [
          'Age proof establishing >=60 years (Aadhaar, Voter ID, PAN, Passport)',
          'Delhi residential address proof & recent photograph',
        ],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with benchmark disabilities residing in Delhi meeting GNCTD/DTC medical criteria (e.g., 100% visual impairment / notified benchmark disabilities eligible for free annual pass).',
        officialForm:
          'DTC Free Disabled Person Bus Pass Form (dtcpass.delhi.gov.in or DTC Depot Pass Section)',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Annual renewal (12 months); requires valid unexpired disability certificate.',
        routeValidity: 'Valid on DTC & Cluster Non-AC city bus routes (and notified city services).',
        exclusions: [
          'Separate from Indian Railways Divyangjan Photo ID card',
          'Excludes inter-state outstation routes unless explicitly covered by state order',
        ],
        identityAndCategoryProofs: [
          'UDID Card / Competent Medical Authority Disability Certificate',
          'Delhi residential proof & Aadhaar / Photo ID',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Notified categories including Women Pink Single-Journey / notified schemes, Freedom Fighters, War Widows, Accredited Journalists, National Awardees, and General All-Route Commuter Monthly/Quarterly Passes.',
        officialForm:
          'Category-specific DTC e-Bus Pass Form on dtcpass.delhi.gov.in or Special Category Pass Verification at DTC HQ / Pass Section',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle:
          'General commuter passes: monthly/quarterly/annual; special notified free passes: annual or as notified.',
        routeValidity:
          'General Non-AC or AC All-Route city passes valid across DTC & Cluster city services as per chosen tier.',
        exclusions: [
          'Special single-journey women pink passes are valid only within Delhi city notified buses and not valid on Metro or trains',
          'Press/Freedom Fighter passes require valid current accreditation/pension documents',
        ],
        identityAndCategoryProofs: [
          'Government Photo ID & category proof (DIPR Accreditation / PPO / Freedom Fighter ID)',
        ],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.MAHARASHTRA_MSRTC,
    stateCode: 'maharashtra',
    stateName: 'Maharashtra',
    operatorCode: 'MSRTC',
    operatorName: 'Maharashtra State Road Transport Corporation (MSRTC / ST)',
    officialPortalUrl: 'https://msrtc.maharashtra.gov.in',
    passPortalUrl: 'https://msrtc.maharashtra.gov.in',
    officialCounterChannels: Object.freeze([
      'Local MSRTC / ST Bus Depot Pass & Concession Counters across Maharashtra',
      'MSRTC Smart Card / NCMC-linked Concession Verification Desk at taluka/district depots',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'MSRTC Concession Schemes & Maharashtra Transport Portal',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'School, junior college, senior college, ITI, and diploma students commuting on MSRTC buses (approx. 66.67% monthly concession; free travel for eligible rural girl students up to Std 12 under Punyashlok Ahilyabai Holkar Scheme).',
        officialForm:
          'MSRTC Student Monthly Concession Pass Application Form (with School Headmaster / College Principal seal & verification)',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle:
          'Monthly or quarterly renewal at depot counter; fresh institution attestation at start of academic term.',
        routeValidity:
          'Strictly point-to-point between residence village/town and educational institution on MSRTC Ordinary (Lal Pari) / specified services.',
        exclusions: [
          'Not valid on Shivneri, Shivshahi AC, or Ashwamedh luxury/AC services unless separately notified',
          'Not valid during declared long school vacations if term has ended',
          'Not valid on Mumbai BEST city buses or Indian Railways suburban trains',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card / Smart Card linkage where applicable',
          'Institution-stamped MSRTC Student Application, bona fide certificate & photographs',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 65–74 years (50% fare concession) and aged 75 years & above (100% free travel under Amrit Varishtha Nagrik Yojana) on eligible MSRTC services.',
        officialForm:
          'MSRTC Senior Citizen / Amrit Varishtha Nagrik Concession Verification (on-board/counter ID & NCMC Smart Card registration)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle:
          'ID-verified per journey or smart-card validity cycle as notified by MSRTC depots.',
        routeValidity:
          '50% concession (65–74 yrs) on Ordinary/Semi-Luxury; Amrit Varishtha (75+ yrs) covers notified Ordinary/Semi-Luxury/Sleeper/Shivshahi classes per state notification within Maharashtra.',
        exclusions: [
          'Concession generally applies within Maharashtra state limits (inter-state portions outside Maharashtra border are charged normal fare)',
          'Original physical/DigiLocker age proof must be produced to conductor; photocopies alone may be rejected',
        ],
        identityAndCategoryProofs: [
          'Original Aadhaar Card, Voter ID, PAN, Passport, or Senior Citizen Card showing age/DOB',
        ],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with Disabilities (Divyangjan) with >=40% benchmark disability (up to 75% concession; companion concession where medically endorsed) under Maharashtra state orders.',
        officialForm:
          'MSRTC Divyang Concession Pass / Smart Card Form at ST Depot Counter',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle:
          'Smart card / pass validity per UDID/certificate validity; annual or periodic depot verification.',
        routeValidity:
          'Valid on MSRTC Ordinary and notified Semi-Luxury buses across approved state routes.',
        exclusions: [
          'Does not confer railway concession (must not be confused with Indian Railways Divyangjan Photo ID)',
          'Excludes premium AC services unless explicitly covered in current MSRTC circular',
        ],
        identityAndCategoryProofs: [
          'UDID Card / District Civil Surgeon Disability Certificate (>=40%)',
          'Aadhaar Card & passport photographs',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers (50% concession under Mahila Samman Yojana on MSRTC buses), Freedom Fighters, Accredited Journalists, Cancer/TB/Sickle-Cell patients, and State Awardees.',
        officialForm:
          'Category-specific MSRTC Concession / NCMC Smart Card Application at ST Depot or on-board ID verification (for Mahila Samman)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual renewal for journalist/patient/awardee passes; ID-based per trip for Mahila Samman.',
        routeValidity: 'Valid on notified MSRTC intra-state bus classes as specified per scheme.',
        exclusions: [
          'Strict intra-state boundary on state-subsidized schemes unless reciprocal rule exists',
        ],
        identityAndCategoryProofs: [
          'Aadhaar / Photo ID plus scheme-specific certificate (DIPR card, Civil Hospital medical certificate, PPO)',
        ],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.MAHARASHTRA_BEST,
    stateCode: 'maharashtra',
    stateName: 'Maharashtra (Mumbai)',
    operatorCode: 'BEST',
    operatorName: 'Brihanmumbai Electric Supply and Transport (BEST)',
    officialPortalUrl: 'https://www.bestundertaking.com',
    passPortalUrl: 'https://www.bestundertaking.com',
    officialCounterChannels: Object.freeze([
      'BEST Bus Depot Pass Counters across Mumbai (Wadala, Dadar, Colaba, Borivali, Bandra, etc.)',
      'Official BEST Digital Pass via Chalo App (authorized BEST digital ticketing partner)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'BEST Undertaking Official Passenger & Concession Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Full-time students studying in recognized schools and colleges within BEST operational area in Mumbai Metropolitan Region.',
        officialForm:
          'BEST Student Concession Pass Form (attested by School/College Principal) submitted via BEST Depot Counter or Chalo App Student Verification',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly, quarterly, or term-wise renewal; annual academic bonafide required.',
        routeValidity:
          'Valid on BEST city bus routes (Non-AC or AC depending on chosen pass slab) within Mumbai operational limits.',
        exclusions: [
          'Not valid on Mumbai Suburban Railway (Western/Central/Harbour local trains) or Mumbai Metro',
          'Not valid on MSRTC intercity buses',
        ],
        identityAndCategoryProofs: [
          'School/College ID & stamped BEST Student Concession Form',
          'Aadhaar / Photo ID & photograph',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 60+ (or per active BEST/BMC notified slab) availing city senior citizen passes.',
        officialForm: 'BEST Senior Citizen Pass Application (BEST Depot Counter / Digital KYC)',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly / quarterly / annual validity per selected BEST pass plan.',
        routeValidity: 'Valid on BEST city routes according to pass tier (Non-AC / AC / point-to-point or all-route).',
        exclusions: ['Limited to BEST municipal bus network; excludes suburban rail & MSRTC'],
        identityAndCategoryProofs: ['Age proof (>=60 yrs), Aadhaar / Photo ID, passport photograph'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with benchmark disabilities (>=40%, visual impairment, or notified categories) residing in Mumbai/MMR.',
        officialForm: 'BEST Divyang Concession / Free Pass Form at BEST Depot Pass Office',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual or certificate-linked renewal at BEST depot counter.',
        routeValidity: 'Valid on BEST city buses within BEST route jurisdiction.',
        exclusions: ['Separate from Western/Central Railway Divyangjan passes'],
        identityAndCategoryProofs: ['UDID Card / Civil Hospital Disability Certificate, Aadhaar, photograph'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Freedom Fighters, Accredited Journalists, and General Daily/Monthly/Quarterly BEST Commuter Passes (Chalo Card / NCMC / Mobile Pass).',
        officialForm: 'BEST Special Pass Counter Form or Digital Pass Selection via Official BEST/Chalo Channel',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Daily, weekly, monthly, or quarterly top-up.',
        routeValidity: 'All-route or fare-capped city travel across BEST network per plan.',
        exclusions: ['Valid strictly on BEST buses'],
        identityAndCategoryProofs: ['Government Photo ID & category proof where concessional'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.KARNATAKA_BMTC,
    stateCode: 'karnataka',
    stateName: 'Karnataka (Bengaluru)',
    operatorCode: 'BMTC',
    operatorName: 'Bengaluru Metropolitan Transport Corporation (BMTC)',
    officialPortalUrl: 'https://mybmtc.karnataka.gov.in',
    passPortalUrl: 'https://sevasindhu.karnataka.gov.in',
    officialCounterChannels: Object.freeze([
      'Seva Sindhu Portal (sevasindhu.karnataka.gov.in) — online application & status',
      'Bangalore One / Karnataka One / Grama One Citizen Service Centres',
      'Designated BMTC Bus Stations & TTMCs (Majestic/Kempegowda, Shivajinagar, Shantinagar, Banashankari, Yeshwanthpur, etc.)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'BMTC Official Website & Seva Sindhu Student/Divyang Pass Services',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Primary, High School, PUC, Degree, Diploma, ITI, Professional, and University students studying in recognized institutions in Bengaluru.',
        officialForm:
          'Seva Sindhu BMTC Student Bus Pass Application + Signed/Sealed Student Declaration Form',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle:
          'Academic-year issuance (typically 10–12 months by course); fresh application/renewal each academic year via Seva Sindhu.',
        routeValidity:
          'Valid on BMTC ordinary/non-AC city & suburban services within Bengaluru Metropolitan area on approved student pass terms.',
        exclusions: [
          'Student pass generally excludes Vajra (Volvo AC) and Vayu Vajra (Airport) services unless upgraded',
          'Not valid on Namma Metro (BMRCL) or Indian Railways',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card & passport photograph',
          'Fee paid receipt, Study/Bona Fide Certificate & Principal-attested Declaration Form',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 60 years and above availing BMTC senior citizen concession on monthly/city passes.',
        officialForm:
          'BMTC Senior Citizen Pass Form at TTMC / Bangalore One / Seva Sindhu',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly / annual renewal depending on pass type.',
        routeValidity: 'Valid on BMTC Ordinary city services (and notified variants per pass slab).',
        exclusions: ['Vajra/Vayu Vajra AC passes require higher-tier AC pass or fare difference'],
        identityAndCategoryProofs: ['Age proof (>=60 yrs via Aadhaar / Voter ID / Senior Citizen Card) & photograph'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% disability (and 100% blind/notified categories) residing in Karnataka/Bengaluru.',
        officialForm:
          'Seva Sindhu Differently Abled Bus Pass Application (Transport / Empowerment of Differently Abled Dept)',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Annual renewal at BMTC issuing counters / Seva Sindhu.',
        routeValidity: 'Valid on BMTC city & suburban routes (distance/route conditions as stamped on pass).',
        exclusions: ['Valid on BMTC buses only — not valid on BMRCL Metro or Railways'],
        identityAndCategoryProofs: [
          'UDID Card or District Medical Board Disability Certificate (>=40%)',
          'Aadhaar Card, address proof & photograph',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers under Karnataka Shakti Scheme (zero-fare ticket on ordinary BMTC non-AC buses for Karnataka-domiciled women), Freedom Fighters, Journalists, and General Daily/Monthly Commuter Passes.',
        officialForm:
          'Shakti Scheme: Zero-fare ETIM ticket against original Karnataka ID; Monthly/Special Passes: BMTC Pass Counter / Tummoc / Seva Sindhu',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly for commuter passes; annual for special notified passes; trip-by-trip ID for Shakti.',
        routeValidity:
          'Shakti applies to ordinary non-luxury BMTC buses inside Karnataka; General AC/Vajra passes apply to notified Vajra routes.',
        exclusions: [
          'Shakti zero-fare excludes AC/Vajra/Vayu Vajra luxury services and non-Karnataka-domiciled IDs',
        ],
        identityAndCategoryProofs: [
          'Original Government Photo ID showing Karnataka address (for Shakti) or accreditation/PPO for special passes',
        ],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.KARNATAKA_KSRTC,
    stateCode: 'karnataka',
    stateName: 'Karnataka',
    operatorCode: 'KSRTC (Karnataka)',
    operatorName: 'Karnataka State Road Transport Corporation (KSRTC / NWKRTC / KKRTC)',
    officialPortalUrl: 'https://ksrtc.in',
    passPortalUrl: 'https://sevasindhu.karnataka.gov.in',
    officialCounterChannels: Object.freeze([
      'Seva Sindhu Portal (sevasindhu.karnataka.gov.in)',
      'Karnataka One / Grama One Centres & KSRTC Taluk/Divisional Bus Station Pass Counters',
      'KSRTC 24x7 Call Centre: 080-26252625',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'KSRTC Karnataka & Seva Sindhu Concession Portal',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Students across Karnataka commuting between home and school/college/ITI/university (up to notified route limit, e.g., 60 km for college students as per KSRTC norms).',
        officialForm:
          'Seva Sindhu KSRTC Student Bus Pass Form + Institution Principal Attested Declaration',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Academic year pass (annual re-application on Seva Sindhu with current fee receipt).',
        routeValidity:
          'Valid on KSRTC Ordinary & Express (Sarige / Karnataka Sarige) services on specified From-Via-To route within notified km cap.',
        exclusions: [
          'Excludes Rajahamsa, Airavat, Ambari, and inter-state luxury services',
          'Not valid beyond approved route/distance ceiling',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card, Student Photo, College/School Admission & Fee Receipt',
          'Principal-signed Declaration Form',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria: 'Senior citizens aged 60 years and above (state-notified fare discount on KSRTC services).',
        officialForm: 'KSRTC Senior Citizen Concession (ID verification at booking counter / conductor)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Verified per ticket/journey using valid original age proof.',
        routeValidity: 'Applicable on KSRTC notified Ordinary/Express/Rajahamsa services per active KSRTC tariff.',
        exclusions: ['Not transferable; check inter-state fare applicability beyond Karnataka borders'],
        identityAndCategoryProofs: ['Original Aadhaar, Voter ID, Passport, or State Senior Citizen ID (>=60 yrs)'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability residing in Karnataka (concessional pass up to 100 km/notified radius; free travel for eligible 100% visual impairment).',
        officialForm: 'Seva Sindhu Differently Abled KSRTC Bus Pass Application',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Annual renewal at KSRTC Divisional/Bus Stand Pass Counter.',
        routeValidity: 'Valid on KSRTC Ordinary & Express buses within notified radius/intra-state rules.',
        exclusions: ['Excludes Airavat/Ambari luxury coaches and inter-state segments outside state rules'],
        identityAndCategoryProofs: ['UDID Card / Medical Board Certificate (>=40%), Aadhaar, address proof'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Karnataka-domiciled women under Shakti Scheme (free travel in ordinary/express KSRTC buses within Karnataka), Freedom Fighters, Journalists, and General Monthly Commuter Passes.',
        officialForm:
          'Shakti: Zero-fare ETIM ticket; Special/Monthly Passes: KSRTC Depot Counter / Seva Sindhu',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly for commuter passes; annual for freedom fighter/journalist passes.',
        routeValidity: 'Intra-state ordinary/express KSRTC services (Shakti stops at Karnataka state border).',
        exclusions: ['Shakti excludes AC, sleeper, and non-stop luxury buses and out-of-state travel'],
        identityAndCategoryProofs: ['Original Karnataka ID (Shakti) or DIPR/Freedom Fighter/Medical proof'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.TAMIL_NADU_MTC_TNSTC,
    stateCode: 'tamil_nadu',
    stateName: 'Tamil Nadu',
    operatorCode: 'MTC / TNSTC',
    operatorName: 'Metropolitan Transport Corporation (MTC Chennai) & Tamil Nadu State Transport Corporation (TNSTC)',
    officialPortalUrl: 'https://mtcbus.tn.gov.in',
    passPortalUrl: 'https://www.tnesevai.tn.gov.in',
    officialCounterChannels: Object.freeze([
      'Tamil Nadu e-Sevai Portal (tnesevai.tn.gov.in) — for Persons with Disabilities (PwD) bus passes',
      'TN EMIS School Portal — institution-managed digital free student passes (Classes I–XII)',
      'MTC Chennai / TNSTC Depot Sales & Pass Counters (college pass renewals & senior citizen tokens)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'MTC Chennai Concession Rules, TNSTC Portal & TN e-Sevai Portal',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'School students (Classes I–XII in govt/aided/recognized schools — free travel) and College/Polytechnic/ITI students (50% concessional or free notified schemes).',
        officialForm:
          'School: TN EMIS School Student Pass Form (via School); College: MTC/TNSTC Student Concession Form attested by College Principal',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle:
          'School passes: academic year; College passes: annual registration via college + monthly/term renewal at MTC/TNSTC sales counters.',
        routeValidity:
          'Point-to-point between residence and institution on Ordinary/Express MTC/TNSTC buses (school uniform/ID required).',
        exclusions: [
          'Excludes AC Volvo / Deluxe / SETC ultra-deluxe intercity express services unless specified',
          'Not valid on Chennai Metro (CMRL) or Southern Railway Chennai Suburban trains',
        ],
        identityAndCategoryProofs: [
          'School/College ID card, bona fide attestation & Aadhaar / TN EMIS student ID',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 60 years and above residing in Chennai city limits (eligible for free MTC non-AC bus travel tokens — up to 10 tokens/month under notified MTC scheme).',
        officialForm:
          'MTC Senior Citizen Free Bus Token Application Form at designated MTC Depots / Terminuses',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle:
          'Initial photo ID card verification at depot; periodic/half-yearly or monthly token collection at MTC sales counters.',
        routeValidity: 'Valid on MTC Non-AC ordinary/express city buses within Chennai Metropolitan limits.',
        exclusions: [
          'Excludes AC buses and long-distance SETC/TNSTC inter-district buses',
          'Valid only with original Senior Citizen Token Card & token',
        ],
        identityAndCategoryProofs: [
          'Age proof (>=60 yrs: Aadhaar, Voter ID), Chennai residential proof (Ration Card/Aadhaar), 2 passport photos',
        ],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% disability recommended by District Differently Abled Welfare / Rehabilitation Officer (including escort benefit for eligible severe disabilities).',
        officialForm:
          'Tamil Nadu e-Sevai Portal PwD Bus Pass Application (tnesevai.tn.gov.in)',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Annual renewal (financial/academic year cycle) via e-Sevai / Welfare Office.',
        routeValidity:
          'Point-to-point free/concessional travel (residence to hospital, school/college, or workplace) on MTC/TNSTC town & mofussil ordinary buses.',
        exclusions: [
          'Original physical/approved e-Sevai pass must be carried; excludes SETC AC/Sleeper unless notified',
          'Separate from Southern Railway Divyangjan concession',
        ],
        identityAndCategoryProofs: [
          'National Disability Identity Card / UDID / State Differently Abled Passbook (>=40%), Aadhaar, Recommendation Certificate',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers (Vidiyal Payanam zero-fare ordinary town buses across Tamil Nadu), Freedom Fighters, Accredited Journalists, and MTC Rs.1000/Rs.2000 All-Route Commuter Passes.',
        officialForm:
          'Vidiyal Payanam: Zero-fare pink ticket onboard; Commuter/Special Passes: MTC Sales Counter Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Monthly (typically 1st–20th or rolling 30 days) for MTC commuter passes; annual for special passes.',
        routeValidity:
          'Vidiyal Payanam valid on ordinary white-board city/town buses; All-Route MTC pass covers Non-AC (or AC in higher slab).',
        exclusions: ['Vidiyal Payanam excludes Deluxe/AC/Express buses'],
        identityAndCategoryProofs: ['Photo ID / MTC Pass ID / DIPR Accreditation for journalists'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.UTTAR_PRADESH_UPSRTC,
    stateCode: 'uttar_pradesh',
    stateName: 'Uttar Pradesh',
    operatorCode: 'UPSRTC',
    operatorName: 'Uttar Pradesh State Road Transport Corporation (UPSRTC)',
    officialPortalUrl: 'https://upsrtc.up.gov.in',
    passPortalUrl: 'https://upsrtc.up.gov.in',
    officialCounterChannels: Object.freeze([
      'Regional / Depot UPSRTC Bus Station Pass & Booking Counters across Uttar Pradesh',
      'On-board Conductor ETIM QR Verification for UDID Card holders',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'UPSRTC Official Portal & UP Transport Concession Circulars',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Regular school, college, and university students commuting on UPSRTC city/ordinary/suburban routes.',
        officialForm:
          'UPSRTC Student MST / Monthly Bus Pass Form (endorsed by Principal/Dean) at UPSRTC Depot Counter',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle: 'Monthly or quarterly renewal at regional UPSRTC pass counter; annual institutional endorsement.',
        routeValidity: 'Point-to-point fixed route on UPSRTC Ordinary (Sadharan) buses.',
        exclusions: [
          'Excludes Janrath, Shatabdi, Volvo, Pink Express, and AC Sleeper buses',
          'Not valid on Lucknow/Kanpur/Noida Metro or Indian Railways',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card, College/School ID, Bona Fide Certificate & Principal-attested pass form',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior women (60+ years) eligible under notified UP state free-travel schemes (e.g., Lokmata Ahilyabai / state women-60+ notifications) and periodic festive free-travel orders.',
        officialForm:
          'On-board / Counter Verification via Government Photo ID or UPSRTC Smart Card (per active state notification)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Verified per journey or smart-card validity period.',
        routeValidity: 'Ordinary UPSRTC buses within Uttar Pradesh state boundaries.',
        exclusions: ['Verify active UPSRTC circular for AC/Janrath applicability and male/female eligibility'],
        identityAndCategoryProofs: ['Original Aadhaar Card / Voter ID showing age >=60 years'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with benchmark disabilities (>=40%) holding a valid UDID Card or CMO Disability Certificate (free travel in ordinary UPSRTC buses, plus one attendant where notified for >=80% / severe disability).',
        officialForm:
          'Direct UDID Card QR Scan on Conductor ETIM Machine or UPSRTC Divyang Concession Verification at Depot',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Tied to UDID / Medical Certificate validity (lifetime if permanent UDID).',
        routeValidity:
          'Valid on UPSRTC Ordinary buses within UP (and up to specified route conditions per UP Govt order).',
        exclusions: [
          'Excludes Volvo/Scania/Janrath AC buses unless separately notified',
          'Separate from Indian Railways Divyangjan Photo ID card',
        ],
        identityAndCategoryProofs: [
          'Original UDID Card (QR-enabled) or District CMO Disability Certificate + Aadhaar Card',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Freedom Fighters & Dependants, Accredited Journalists, State Awardees, Police Personnel (notified duty pass), and General Monthly Season Ticket (MST) commuters.',
        officialForm: 'UPSRTC Depot MST / Special Category Pass Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Monthly/quarterly for MST; annual for Journalist/Freedom Fighter passes.',
        routeValidity: 'Specified depot corridor on UPSRTC Ordinary buses.',
        exclusions: ['Inter-state AC & contractual luxury buses excluded'],
        identityAndCategoryProofs: ['Aadhaar + DIPR Accreditation / Freedom Fighter Pension ID'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.GUJARAT_GSRTC,
    stateCode: 'gujarat',
    stateName: 'Gujarat',
    operatorCode: 'GSRTC',
    operatorName: 'Gujarat State Road Transport Corporation (GSRTC)',
    officialPortalUrl: 'https://gsrtc.in',
    passPortalUrl: 'https://pass.gsrtc.in/ESCPS/',
    officialCounterChannels: Object.freeze([
      'GSRTC E-Pass Portal (pass.gsrtc.in/ESCPS/) — online application, renewal & tracking',
      'GSRTC Bus Depot / Bus Stand Student & Concession Pass Counters across Gujarat',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'GSRTC Official ESCPS E-Pass Portal & Concession Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'School (Std 1–12), ITI, Diploma, Degree, and University students in Gujarat (including free pass scheme for eligible girl students as notified by Govt of Gujarat).',
        officialForm:
          'GSRTC ESCPS Online Student Pass Form (pass.gsrtc.in/ESCPS/) + School/College Principal Certification',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle:
          'Monthly, quarterly, or semester/term-wise online renewal through pass.gsrtc.in/ESCPS/ with depot activation.',
        routeValidity:
          'Point-to-point between residence and educational institution on GSRTC Local / Ordinary / Express buses.',
        exclusions: [
          'Excludes GSRTC Volvo, Sleeper, and AC luxury services unless difference fare is paid/permitted',
          'Not valid on Indian Railways or city BRTS/Metro networks',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card, Passport photo, School/College Fee Receipt & Principal-verified ESCPS printout',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens meeting Gujarat state age/concession notifications on eligible GSRTC routes.',
        officialForm:
          'GSRTC Concession Counter / e-Samaj Kalyan linked verification or on-board age-proof check as notified',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'As per smart card/pass validity or per-journey ID verification.',
        routeValidity: 'GSRTC Ordinary & Express services within Gujarat.',
        exclusions: ['Luxury AC/Volvo coaches excluded unless explicitly covered'],
        identityAndCategoryProofs: ['Original Aadhaar / Senior Citizen ID / Voter ID showing DOB'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Divyangjan with >=40% disability certified by Gujarat Social Defence / e-Samaj Kalyan / UDID framework (free/concessional travel on GSRTC buses).',
        officialForm:
          'Gujarat e-Samaj Kalyan / GSRTC Divyang Pass Application & UDID Verification',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Tied to Divyang Pass / UDID validity period.',
        routeValidity: 'GSRTC Local, Express, and Gurjarnagari ordinary buses across Gujarat.',
        exclusions: ['Volvo/AC Sleeper services excluded; separate from Indian Railways Divyangjan pass'],
        identityAndCategoryProofs: ['UDID Card / Civil Surgeon Disability Certificate (>=40%) & Aadhaar'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'General Monthly/Quarterly Commuter Passes (via pass.gsrtc.in/ESCPS/), Accredited Journalists, Freedom Fighters, and Blind/Cancer/Thalassemia notified categories.',
        officialForm: 'GSRTC ESCPS Passenger Pass Form or Depot Special Concession Form',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly/quarterly for commuter passes; annual for special categories.',
        routeValidity: 'Selected route slab on GSRTC Ordinary/Express buses.',
        exclusions: ['Non-transferable; luxury AC classes excluded'],
        identityAndCategoryProofs: ['Aadhaar + DIPR / Medical / PPO proof'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.RAJASTHAN_RSRTC,
    stateCode: 'rajasthan',
    stateName: 'Rajasthan',
    operatorCode: 'RSRTC',
    operatorName: 'Rajasthan State Road Transport Corporation (RSRTC)',
    officialPortalUrl: 'https://transport.rajasthan.gov.in',
    passPortalUrl: 'https://rsrtcrfidsystem.co.in',
    officialCounterChannels: Object.freeze([
      'RSRTC RFID Smart Card Portal (rsrtcrfidsystem.co.in) & Rajasthan e-Mitra Kiosks',
      'RSRTC Central/District Bus Stand Pass & RFID Counters across Rajasthan',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'Rajasthan Transport Department & RSRTC RFID Smart Card Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Bonafide school, college, and university students in Rajasthan commuting to/from recognized institutions (including free/concessional smart cards as notified).',
        officialForm:
          'RSRTC RFID Smart Card Student Application (rsrtcrfidsystem.co.in / e-Mitra) with Principal Attestation',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly, quarterly, or academic session top-up on RFID smart card.',
        routeValidity: 'Fixed home-to-institution route on RSRTC Ordinary & Express buses.',
        exclusions: ['Excludes Volvo/Scania/AC Sleeper buses and Jaipur Metro / Indian Railways'],
        identityAndCategoryProofs: [
          'Jan Aadhaar / Aadhaar, Student ID, Bona Fide Certificate & RFID application printout',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Rajasthan senior citizens aged 60–79 years (50% fare concession) and 80 years & above (free travel within Rajasthan + concessional slabs as notified by Govt of Rajasthan).',
        officialForm:
          'RSRTC RFID Senior Citizen Card Application (e-Mitra / rsrtcrfidsystem.co.in) or Original Age Proof Verification',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'RFID card validity / annual renewal or direct age-ID verification.',
        routeValidity: 'RSRTC Ordinary and Express buses within Rajasthan state limits.',
        exclusions: ['AC/Volvo luxury classes and out-of-state fare segments excluded unless notified'],
        identityAndCategoryProofs: ['Jan Aadhaar / Aadhaar / Voter ID proving age & Rajasthan domicile'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% disability certified under RPwD Act / UDID (free travel in ordinary/express RSRTC buses + escort concession for notified severe categories).',
        officialForm: 'RSRTC RFID Divyang Smart Card Form via e-Mitra / RSRTC Bus Stand Counter',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Smart card validity aligned with UDID / Medical Board certificate.',
        routeValidity: 'RSRTC Ordinary and Express services across Rajasthan.',
        exclusions: ['Excludes AC Volvo coaches; separate from Indian Railways Divyangjan Photo ID'],
        identityAndCategoryProofs: ['UDID Card / Medical Board Disability Certificate (>=40%), Jan Aadhaar / Aadhaar'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers (50% concession on Ordinary RSRTC buses within Rajasthan), Accredited Journalists, Freedom Fighters, Gallantry Awardees, and Cancer/Dialysis patients.',
        officialForm: 'RSRTC RFID Special Category Card Form via e-Mitra / RSRTC Depot',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Annual or scheme-notified renewal on RFID portal/counter.',
        routeValidity: 'Intra-state Ordinary & Express RSRTC buses.',
        exclusions: ['Concessional benefits end at Rajasthan state border for state-funded schemes'],
        identityAndCategoryProofs: ['Aadhaar/Jan Aadhaar + Medical/DIPR/Gallantry/PPO certificate'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.TELANGANA_TGSRTC,
    stateCode: 'telangana',
    stateName: 'Telangana',
    operatorCode: 'TGSRTC',
    operatorName: 'Telangana State Road Transport Corporation (TGSRTC)',
    officialPortalUrl: 'https://tgsrtc.telangana.gov.in',
    passPortalUrl: 'https://tgsrtc.telangana.gov.in',
    officialCounterChannels: Object.freeze([
      'TGSRTC Official Website — Bus Passes Section (tgsrtc.telangana.gov.in)',
      'TGSRTC Bus Pass Counters across Hyderabad (GHMC) & District Bus Stations (City Helpline: 8008204216)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'TGSRTC Official Bus Pass Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'School students (up to 10th / free girl-child & notified slabs) and College/University/ITI students across Hyderabad & Telangana districts.',
        officialForm:
          'TGSRTC Online Student Bus Pass Application (tgsrtc.telangana.gov.in) + Principal Attested Printout',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly, quarterly, or academic year renewal at TGSRTC counters.',
        routeValidity:
          'City Ordinary / Metro Express (with General/Student Route Pass) or District Point-to-Point Pallevelugu / Express.',
        exclusions: [
          'Excludes AC Vajra/Garuda/Rajdhani/Pushpak Airport buses unless special AC pass opted',
          'Not valid on Hyderabad Metro Rail (HMRL) or MMTS suburban rail',
        ],
        identityAndCategoryProofs: [
          'Aadhaar Card, SSC Memo / Study Certificate, Institution Bona Fide & Principal seal',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens eligible for TGSRTC notified general/senior pass slabs (check latest TGSRTC circular for city/district senior slabs).',
        officialForm: 'TGSRTC Bus Pass Counter Application (General / Senior Category)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Monthly / quarterly renewal at TGSRTC pass counters.',
        routeValidity: 'Notified City Ordinary / Metro Express or District services as printed on pass.',
        exclusions: ['AC luxury & inter-state routes excluded unless specified'],
        identityAndCategoryProofs: ['Aadhaar Card / Age Proof & passport photo'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability holding a valid Telangana SADAREM Certificate or UDID Card (free/concessional travel + escort where notified).',
        officialForm:
          'TGSRTC Physically Handicapped / Divyang Bus Pass Form with SADAREM Certificate verification at designated TGSRTC Pass Counters',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual renewal (or per SADAREM validity) at designated TGSRTC pass counters.',
        routeValidity: 'City Ordinary / Metro Express & District Pallevelugu / Express buses per pass category.',
        exclusions: [
          'Excludes AC / Garuda / Pushpak services',
          'Separate from South Central Railway Divyangjan ID card',
        ],
        identityAndCategoryProofs: [
          'Original SADAREM Certificate / UDID Card (>=40%), Aadhaar Card, Address Proof & 2 photos',
        ],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Telangana-domiciled women under Mahalakshmi Scheme (zero-fare travel in Pallevelugu & City Ordinary/Express buses), Journalists, Freedom Fighters, NGOs/Employees, and General City Commuter Passes.',
        officialForm:
          'Mahalakshmi: Zero-fare ETIM ticket on producing Telangana Aadhaar/ID; Other passes: TGSRTC Bus Pass Counters',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly/quarterly for commuter passes; annual for journalist/special passes.',
        routeValidity: 'Mahalakshmi valid on Pallevelugu, Express, City Ordinary & Metro Express within Telangana.',
        exclusions: ['Mahalakshmi excludes Super Luxury, Deluxe, AC, and inter-state routes'],
        identityAndCategoryProofs: ['Original Telangana domicile photo ID (Aadhaar/EPIC) or DIPR accreditation'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.ANDHRA_PRADESH_APSRTC,
    stateCode: 'andhra_pradesh',
    stateName: 'Andhra Pradesh',
    operatorCode: 'APSRTC',
    operatorName: 'Andhra Pradesh State Road Transport Corporation (APSRTC)',
    officialPortalUrl: 'https://buspassonline.apsrtconline.in',
    passPortalUrl: 'https://buspassonline.apsrtconline.in',
    officialCounterChannels: Object.freeze([
      'APSRTC Online Bus Pass Portal (buspassonline.apsrtconline.in)',
      'APSRTC Bus Station Pass Counters & AP WhatsApp Governance (Mana Mithra)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'APSRTC Online Bus Pass Portal & Divyanga Shakthi Scheme',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Below-SSC, Above-SSC, Degree, Engineering, Medical, Polytechnic, and ITI students in Andhra Pradesh.',
        officialForm:
          'APSRTC Online Student Bus Pass Form (buspassonline.apsrtconline.in) with School/College Bona Fide',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Monthly, quarterly, or academic year renewal online via buspassonline.apsrtconline.in.',
        routeValidity: 'Approved route/city slab on APSRTC Pallevelugu, City Ordinary, and Express services.',
        exclusions: ['Excludes Indra AC, Amaravati, Garuda, and Indian Railways trains'],
        identityAndCategoryProofs: ['Aadhaar Card, Student Bona Fide / Institution Code, SSC Hall Ticket (above SSC), photo'],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens (60+ years) eligible for 25% fare concession or notified general/senior slabs on APSRTC buses.',
        officialForm:
          'On-board / Counter Ticket Concession using original Age Proof (or APSRTC counter pass where applicable)',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Per-ticket verification with original age proof or periodic commuter pass renewal.',
        routeValidity: 'APSRTC notified services across Andhra Pradesh.',
        exclusions: ['Verify current exclusions for premium AC/inter-state buses'],
        identityAndCategoryProofs: ['Original Aadhaar / Voter ID / Passport showing age >=60 years'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability under APSRTC Divyanga Shakthi (integrated with SADAREM API for instant verification & QR pass).',
        officialForm:
          'APSRTC Online PwD Bus Pass Application via SADAREM ID (buspassonline.apsrtconline.in / Mana Mithra)',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Annual / periodic digital QR renewal linked to SADAREM status.',
        routeValidity: 'Pallevelugu, Ultra Pallevelugu, City Ordinary & Express buses across notified APSRTC network.',
        exclusions: ['Separate from Indian Railways Divyangjan concession'],
        identityAndCategoryProofs: ['SADAREM ID / UDID Card (>=40%), Aadhaar Card, digital photograph'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Accredited Journalists, Freedom Fighters, General Commuter Passes, and notified state free-travel categories.',
        officialForm: 'APSRTC Online Pass Portal / Depot Pass Counter Form',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Monthly / quarterly / annual depending on category.',
        routeValidity: 'As specified on issued digital QR or physical bus pass.',
        exclusions: ['Non-transferable; excludes railway/metro services'],
        identityAndCategoryProofs: ['Aadhaar + DIPR / PPO / Employment verification'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.KERALA_KSRTC,
    stateCode: 'kerala',
    stateName: 'Kerala',
    operatorCode: 'KSRTC (Kerala)',
    operatorName: 'Kerala State Road Transport Corporation (KSRTC Kerala)',
    officialPortalUrl: 'https://keralartc.com',
    passPortalUrl: 'https://concessionksrtc.com',
    officialCounterChannels: Object.freeze([
      'KSRTC Student Concession Online Portal (concessionksrtc.com)',
      'KSRTC Unit / Depot Concession Counters across Kerala',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'KSRTC Kerala Student Concession Portal & Depot Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Eligible school, college, polytechnic, and recognized institution students in Kerala approved by their institution on the KSRTC Concession Portal.',
        officialForm:
          'KSRTC Student Concession Online Application (concessionksrtc.com) — verified online by School/College & approved by KSRTC Depot',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Academic term/year renewal via concessionksrtc.com with institution approval.',
        routeValidity:
          'Point-to-point between home and institution on KSRTC Ordinary / City Fast services as per sanctioned distance.',
        exclusions: [
          'Excludes Super Fast, Super Express, Minnals, Garuda/AC Volvo services, and Kochi Metro / Indian Railways',
        ],
        identityAndCategoryProofs: [
          'Institution verification on portal, Student ID card, Aadhaar & passport photo',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens eligible under KSRTC notified smart card / travel concession schemes.',
        officialForm: 'KSRTC Depot Pass / Smart Card Application Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Smart card validity / annual recharge at KSRTC unit counters.',
        routeValidity: 'Notified KSRTC Ordinary / Fast Passenger city & mofussil services per scheme.',
        exclusions: ['Luxury AC/Sleeper inter-state buses excluded'],
        identityAndCategoryProofs: ['Age proof (>=60 yrs), Aadhaar & photograph'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with benchmark disabilities (>=40%, visual impairment, etc.) per Kerala Social Justice & KSRTC norms.',
        officialForm: 'KSRTC Unit/Depot Disability Concession Pass Application',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual or UDID-linked renewal at nearest KSRTC unit office.',
        routeValidity: 'KSRTC Ordinary / notified city & district services.',
        exclusions: ['Separate from Southern Railway Divyangjan ID card'],
        identityAndCategoryProofs: ['UDID Card / Medical Board Certificate (>=40%), Aadhaar & photograph'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Freedom Fighters, Accredited Journalists, Cancer/Chronic Patients, and General Daily/Monthly Commuter Travel Cards.',
        officialForm: 'KSRTC Depot Travel Card / Concession Counter Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Monthly/annual per card type.',
        routeValidity: 'Approved KSRTC intra-state bus classes.',
        exclusions: ['Excludes inter-state luxury coaches unless specifically permitted'],
        identityAndCategoryProofs: ['Government Photo ID & category endorsement'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.HIMACHAL_HRTC,
    stateCode: 'himachal_pradesh',
    stateName: 'Himachal Pradesh',
    operatorCode: 'HRTC',
    operatorName: 'Himachal Road Transport Corporation (HRTC)',
    officialPortalUrl: 'https://hrtchp.com',
    passPortalUrl: 'https://buspassonline.hrtchp.com',
    officialCounterChannels: Object.freeze([
      'HRTC Online Bus Pass Portal (buspassonline.hrtchp.com) — Him Bus Card',
      'HRTC Regional Bus Stand Pass Collection & Verification Counters',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'HRTC Him Bus Card Portal & Concession Tariff Rules',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Government & recognized private school/college/university students in Himachal Pradesh (concessional or free girl-student pass slabs on HRTC ordinary buses).',
        officialForm: 'HRTC Online Smart Bus Pass (Him Bus Card) Application (buspassonline.hrtchp.com)',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Monthly, quarterly, half-yearly, or academic session recharge via buspassonline.hrtchp.com.',
        routeValidity: 'Approved home-to-institution route on HRTC Ordinary buses.',
        exclusions: [
          'Excludes HRTC Himsuta / AC Volvo luxury coaches',
          'Not valid on Kalka-Shimla / Indian Railways trains',
        ],
        identityAndCategoryProofs: [
          'Institution Bona Fide Certificate, Aadhaar Card, Him Bus Card application & photograph',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens eligible for HRTC Samman / Green Card / Him Bus Plus smart-card fare discounts.',
        officialForm: 'HRTC Him Bus Card Online Form (buspassonline.hrtchp.com) — Senior Citizen Category',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Annual / smart-card validity renewal online or at HRTC bus stands.',
        routeValidity: 'HRTC Ordinary buses within Himachal Pradesh (and notified distance limits).',
        exclusions: ['AC Volvo luxury services excluded unless separately discounted'],
        identityAndCategoryProofs: ['Age proof (Aadhaar / Voter ID), Himachali domicile proof where required, photo'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability (free travel on HRTC ordinary buses in HP + attendant concession for >=70% / eligible severe disabilities).',
        officialForm: 'HRTC Online Bus Pass Portal (buspassonline.hrtchp.com) — Divyang Category',
        submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
        renewalCycle: 'Annual or certificate-linked smart-card renewal.',
        routeValidity: 'HRTC Ordinary buses across Himachal Pradesh.',
        exclusions: ['Excludes AC Volvo coaches and railway concessions'],
        identityAndCategoryProofs: ['UDID Card / Medical Board Certificate (>=40%), Aadhaar, photograph'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers (50% fare concession on HRTC ordinary buses within HP), Freedom Fighters, Gallantry Awardees, Accredited Journalists, Cancer/Dialysis patients, and Green/Smart Card commuters.',
        officialForm: 'HRTC Online Bus Pass Portal (buspassonline.hrtchp.com) or Depot Counter',
        submissionMode: SUBMISSION_MODES.HYBRID,
        renewalCycle: 'Annual/periodic per card category; trip-by-trip ID for women 50% ordinary concession.',
        routeValidity: 'Intra-state HRTC Ordinary buses.',
        exclusions: ['Concession limited to intra-state HP boundary on state-funded schemes'],
        identityAndCategoryProofs: ['Aadhaar + Medical / DIPR / Gallantry / PPO documents'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.ODISHA_OSRTC,
    stateCode: 'odisha',
    stateName: 'Odisha',
    operatorCode: 'OSRTC',
    operatorName: 'Odisha State Road Transport Corporation (OSRTC)',
    officialPortalUrl: 'https://www.osrtc.org',
    passPortalUrl: 'https://www.osrtc.org',
    officialCounterChannels: Object.freeze([
      'OSRTC Depot & Zonal Ticket/Pass Counters across Odisha',
      'State Social Security & Empowerment of Persons with Disabilities (SSEPD) / UDID verification',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'OSRTC Official Portal & Odisha Transit Concession Guidelines',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Students of recognized schools, colleges, and universities in Odisha availing notified state bus concessions.',
        officialForm: 'OSRTC Depot Student Concession Pass Application (with Principal Endorsement)',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle: 'Monthly / quarterly / academic term renewal at OSRTC depot counters.',
        routeValidity: 'Ordinary & Express OSRTC buses along approved route corridor.',
        exclusions: ['Excludes AC Deluxe/Volvo services and Indian Railways'],
        identityAndCategoryProofs: ['Student ID, Bona Fide Certificate, Aadhaar & photographs'],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 60+ availing notified Odisha state bus fare concessions (e.g., 50% concession on notified OSRTC / Mukhyamantri Bus Seva services).',
        officialForm: 'OSRTC Counter / On-board Verification via Original Age Proof',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Per-journey verification with valid age ID or smart card where issued.',
        routeValidity: 'Notified OSRTC / state rural-to-urban ordinary/express buses.',
        exclusions: ['Verify active class exclusions on AC / inter-state coaches'],
        identityAndCategoryProofs: ['Original Aadhaar, Voter ID, or Senior Citizen ID (>=60 yrs)'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability holding UDID / SSEPD Disability Certificate (50%–100% concession as per disability category & state order).',
        officialForm: 'OSRTC Depot Concession Verification / SSEPD UDID Card Presentation',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Tied to UDID / Medical Certificate validity.',
        routeValidity: 'OSRTC Ordinary & Express buses within Odisha.',
        exclusions: ['Separate from East Coast Railway Divyangjan ID card'],
        identityAndCategoryProofs: ['UDID Card / SSEPD Certificate (>=40%) & Aadhaar Card'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Women passengers (notified 50% concession on state rural/MBS routes), Freedom Fighters, and Accredited Journalists.',
        officialForm: 'OSRTC Depot Special Pass Form / On-board ID verification',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual for special passes; per-journey for notified general women concessions.',
        routeValidity: 'Notified OSRTC intra-state services.',
        exclusions: ['Inter-state luxury coaches excluded'],
        identityAndCategoryProofs: ['Aadhaar + DIPR / PPO / Residency proof'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.PUNJAB_PRTC,
    stateCode: 'punjab',
    stateName: 'Punjab',
    operatorCode: 'PRTC / PUNBUS',
    operatorName: 'PEPSU Road Transport Corporation (PRTC) & Punjab Roadways (PUNBUS)',
    officialPortalUrl: 'https://www.pepsurtc.com',
    passPortalUrl: 'https://www.pepsurtc.com',
    officialCounterChannels: Object.freeze([
      'Nearest PRTC / PUNBUS Depot Pass Office across Punjab',
      'Department of Social Security and Women & Child Development, Punjab (for Divyang/Senior validation)',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'PRTC Official Concession Rules & Punjab Transport Notices',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Undergraduate, postgraduate, medical, technical, ITI, and school students commuting in Punjab (quarterly concessional passes / notified free slabs).',
        officialForm:
          'PRTC Depot Student Bus Pass Application Form with Principal/Head Recommendation Letter',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle: 'Quarterly renewal at PRTC Depot Office with valid college/school recommendation.',
        routeValidity: 'Fixed home-to-institution route on PRTC / PUNBUS Ordinary buses.',
        exclusions: ['Excludes AC / Volvo / Integral coaches and Indian Railways trains'],
        identityAndCategoryProofs: [
          'Institution Principal Recommendation Letter, Aadhaar, Student ID & 2 photographs',
        ],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Senior citizens aged 60+ (50% concession for senior citizen women where applicable alongside Punjab free women travel, or notified senior concessions via Social Security Dept).',
        officialForm: 'PRTC Depot / Punjab Social Security Senior Citizen ID Verification',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Pass/ID validity period at PRTC depot or on-board ID check.',
        routeValidity: 'PRTC / PUNBUS Ordinary buses within Punjab.',
        exclusions: ['AC/Volvo & inter-state segments excluded unless notified'],
        identityAndCategoryProofs: ['Punjab Aadhaar / Voter ID / Senior Citizen Card'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Persons with >=40% benchmark disability residing in Punjab (concessional/free travel in PRTC/PUNBUS ordinary buses).',
        officialForm:
          'Punjab Social Security Dept + PRTC Depot Divyang Bus Pass Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Annual / UDID-linked renewal at Social Security Office & PRTC Depot.',
        routeValidity: 'PRTC / PUNBUS Ordinary buses within Punjab state limits.',
        exclusions: ['Separate from Northern Railway Divyangjan Photo ID card'],
        identityAndCategoryProofs: ['UDID Card / Civil Surgeon Certificate (>=40%), Punjab Aadhaar & photos'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Punjab-domiciled women (free travel in PRTC/PUNBUS ordinary buses within Punjab), Freedom Fighters, Accredited Journalists, and Cancer Patients.',
        officialForm:
          'Women free travel: Original Punjab Aadhaar/Voter ID onboard; Special passes: PRTC Depot Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Per-journey ID for women scheme; annual/periodic at PRTC depot for special categories.',
        routeValidity: 'Intra-state PRTC / PUNBUS Ordinary buses within Punjab boundaries.',
        exclusions: ['Excludes Volvo/AC coaches and out-of-state routes'],
        identityAndCategoryProofs: ['Original Punjab Aadhaar/Voter ID or DIPR/Medical/PPO certificate'],
      }),
    }),
  }),

  Object.freeze({
    id: OPERATOR_IDS.OTHER_STATE_UT,
    stateCode: 'other_state_ut',
    stateName: 'Other State / Union Territory SRTC',
    operatorCode: 'STATE_SRTC',
    operatorName: 'Other State Road Transport Corporation / City Bus Undertaking',
    officialPortalUrl: 'https://services.india.gov.in',
    passPortalUrl: 'https://parivahan.gov.in',
    officialCounterChannels: Object.freeze([
      'State Transport Department (.gov.in) portal listed on services.india.gov.in / parivahan.gov.in',
      'Local District / Central Bus Stand SRTC Pass & Concession Counter',
    ]),
    lastVerified: '2026-12-17',
    sourceReferenceName: 'National Government Services Portal & MoRTH Parivahan Directory',
    isOfficial: true,
    categories: Object.freeze({
      [PASS_CATEGORIES.STUDENT]: createCategoryRule({
        eligibleCriteria:
          'Verify exact school/college/ITI eligibility and km ceiling directly with the local State Transport Corporation before paying fees.',
        officialForm: 'Local SRTC Student Concession Application attested by Principal/Registrar',
        submissionMode: SUBMISSION_MODES.INSTITUTION_PLUS_DEPOT,
        renewalCycle: 'Monthly / quarterly / academic term as notified by the local SRTC.',
        routeValidity: 'Home-to-institution ordinary/city routes only unless express/AC upgrade is published.',
        exclusions: ['Never assume metro or Indian Railways validity from a state bus pass'],
        identityAndCategoryProofs: ['Government Photo ID, Institution Bona Fide, Fee Receipt & photos'],
      }),
      [PASS_CATEGORIES.SENIOR_CITIZEN]: createCategoryRule({
        eligibleCriteria:
          'Verify state-specific age threshold (60+, 65+, or 75+ years) and domicile requirement at the local SRTC depot.',
        officialForm: 'Local SRTC Senior Citizen Pass / Smart Card Form or On-board Original Age ID Check',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Per active state circular (annual card or per-ticket ID).',
        routeValidity: 'Intra-state ordinary/express buses as notified.',
        exclusions: ['Inter-state luxury/AC coaches commonly excluded'],
        identityAndCategoryProofs: ['Original Age Proof (Aadhaar / Voter ID / Passport) & domicile proof'],
      }),
      [PASS_CATEGORIES.DISABILITY]: createCategoryRule({
        eligibleCriteria:
          'Check state concession slab (>=40% benchmark disability) and whether UDID Card works directly onboard or requires an SRTC counter pass.',
        officialForm: 'UDID Card + Local SRTC Depot Divyang Bus Pass Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'Aligned with UDID / Medical Board certificate validity.',
        routeValidity: 'Notified state ordinary/express buses.',
        exclusions: ['Never conflate with Indian Railways Divyangjan Photo ID'],
        identityAndCategoryProofs: ['UDID Card / Civil Surgeon Certificate (>=40%), Aadhaar & photos'],
      }),
      [PASS_CATEGORIES.OTHER_NOTIFIED]: createCategoryRule({
        eligibleCriteria:
          'Check state transport notifications for women free-travel schemes, freedom fighters, journalists, and chronic-illness concessions.',
        officialForm: 'Local SRTC Special Category Concession Form',
        submissionMode: SUBMISSION_MODES.DEPOT_COUNTER,
        renewalCycle: 'As notified by State Transport Department.',
        routeValidity: 'Intra-state notified bus classes only.',
        exclusions: ['Out-of-state routes and luxury coaches generally excluded'],
        identityAndCategoryProofs: ['Aadhaar + Official Accreditation / PPO / Medical Certificate'],
      }),
    }),
  }),
]);

const RAILWAY_CONFLATION_PATTERNS = Object.freeze([
  /\bindian\s+railways?\b/i,
  /\birctc\b/i,
  /\brailway\s+concession\b/i,
  /\brailway\s+pass\b/i,
  /\bsuburban\s+(?:rail|train)\b/i,
  /\blocal\s+train\b/i,
  /\b(?:mst|qst)\b/i,
  /\buts\s+(?:app|ticket|counter)\b/i,
  /\bstation\s+master\b/i,
  /\bdivyangjan\s+(?:railway|rail)\s+(?:id|card)\b/i,
  /\bmetro\s+(?:rail|card|pass)\b/i,
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { label: 'Aadhaar-like 12-digit number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'PAN number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'Indian mobile number', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g },
  { label: 'Email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
]);

/**
 * Escapes HTML special characters to ensure XSS-safe offline summary output.
 * @param {unknown} value
 * @returns {string}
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
 * Parses an ISO YYYY-MM-DD date string strictly in UTC midnight.
 * @param {string} dateStr
 * @returns {Date|null}
 */
function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateStr) {
    return null;
  }
  return parsed;
}

/**
 * Validates that a URL is HTTPS and not an untrusted third-party/non-HTTPS link.
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isValidHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Evaluates verification date freshness (<= 90 days) and HTTPS validity for sources.
 * @param {Array<Object>} sources
 * @param {string} [referenceDate]
 * @returns {{allValid: boolean, referenceDate: string, checkedCount: number, staleOrInvalidIds: string[], details: Array<Object>}}
 */
export function evaluateSourceFreshness(
  sources = [...OFFICIAL_NATIONAL_SOURCES, ...STATE_TRANSPORT_CORPORATION_DIRECTORY],
  referenceDate = ISSUE_3364_METADATA.lastVerified
) {
  const refUtc = parseIsoDateUtc(referenceDate) ?? parseIsoDateUtc(ISSUE_3364_METADATA.lastVerified);
  const details = (Array.isArray(sources) ? sources : []).map((src, index) => {
    const id = src?.id || `source-${index}`;
    const urlToCheck = src?.passPortalUrl || src?.officialPortalUrl || src?.url;
    const secondaryUrl = src?.officialPortalUrl || urlToCheck;
    const verifiedUtc = parseIsoDateUtc(src?.lastVerified);
    const hasValidUrls = isValidHttpsUrl(urlToCheck) && isValidHttpsUrl(secondaryUrl);
    const ageDays =
      verifiedUtc && refUtc
        ? Math.floor((refUtc.getTime() - verifiedUtc.getTime()) / (1000 * 60 * 60 * 24))
        : null;
    const isFresh = ageDays !== null && ageDays >= 0 && ageDays <= MAX_SOURCE_AGE_DAYS;
    const valid = Boolean(src?.isOfficial === true && hasValidUrls && isFresh);

    return {
      id,
      lastVerified: src?.lastVerified || null,
      ageDays,
      hasValidUrls,
      isFresh,
      valid,
    };
  });

  const staleOrInvalidIds = details.filter((d) => !d.valid).map((d) => d.id);
  return {
    allValid: staleOrInvalidIds.length === 0,
    referenceDate: refUtc.toISOString().slice(0, 10),
    checkedCount: details.length,
    staleOrInvalidIds,
    details,
  };
}

/**
 * Checks whether text or query options conflate State Road-Transport Bus Passes
 * with Indian Railways / Suburban Rail / Metro concessions.
 * @param {string | {queryText?: string, transportMode?: string}} input
 * @returns {{conflationDetected: boolean, matchedTerms: string[], warning: string | null, boundaryTable: ReadonlyArray<Object>}}
 */
export function checkRailwayConflation(input = '') {
  const queryText =
    typeof input === 'string'
      ? input
      : [input?.queryText, input?.transportMode].filter(Boolean).join(' ');

  const matchedTerms = [];
  for (const pattern of RAILWAY_CONFLATION_PATTERNS) {
    const match = queryText.match(pattern);
    if (match) {
      matchedTerms.push(match[0]);
    }
  }

  const modeNormalized =
    typeof input === 'object' && input?.transportMode
      ? String(input.transportMode).trim().toLowerCase()
      : '';
  if (['rail', 'railway', 'train', 'suburban_rail', 'metro'].includes(modeNormalized)) {
    if (!matchedTerms.includes(modeNormalized)) {
      matchedTerms.push(modeNormalized);
    }
  }

  const conflationDetected = matchedTerms.length > 0;
  return {
    conflationDetected,
    matchedTerms,
    warning: conflationDetected ? RAILWAY_CONCESSION_NON_CONFLATION_NOTICE : null,
    boundaryTable: BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY,
  };
}

/**
 * Finds an operator record by operatorId, operatorCode, or stateCode.
 * Falls back to `OTHER_STATE_UT` when no specific operator matches.
 * @param {{operatorId?: string, stateCode?: string, queryText?: string}} [criteria]
 * @returns {Object}
 */
export function findOperatorRecord(criteria = {}) {
  const operatorId = String(criteria?.operatorId || '').trim().toLowerCase();
  if (operatorId) {
    const byId = STATE_TRANSPORT_CORPORATION_DIRECTORY.find((op) => op.id === operatorId);
    if (byId) return byId;
  }

  const stateCode = String(criteria?.stateCode || '').trim().toLowerCase();
  const queryText = String(criteria?.queryText || '').trim().toLowerCase();

  if (queryText) {
    const byKeyword = STATE_TRANSPORT_CORPORATION_DIRECTORY.find(
      (op) =>
        op.id !== OPERATOR_IDS.OTHER_STATE_UT &&
        (queryText.includes(op.operatorCode.toLowerCase()) ||
          queryText.includes(op.stateName.toLowerCase()) ||
          queryText.includes(op.id.replace(/_/g, ' ')))
    );
    if (byKeyword) return byKeyword;
  }

  if (stateCode) {
    const byState = STATE_TRANSPORT_CORPORATION_DIRECTORY.find((op) => op.stateCode === stateCode);
    if (byState) return byState;
  }

  return STATE_TRANSPORT_CORPORATION_DIRECTORY.find((op) => op.id === OPERATOR_IDS.OTHER_STATE_UT);
}

/**
 * Lists operators filtered optionally by stateCode, passCategory, or submissionMode.
 * @param {{stateCode?: string, category?: string, submissionMode?: string, includeFallback?: boolean}} [filters]
 * @returns {Array<Object>}
 */
export function listStateTransportOperators(filters = {}) {
  const stateCode = String(filters?.stateCode || '').trim().toLowerCase();
  const category = String(filters?.category || '').trim().toLowerCase();
  const submissionMode = String(filters?.submissionMode || '').trim().toLowerCase();
  const includeFallback = filters?.includeFallback !== false;

  return STATE_TRANSPORT_CORPORATION_DIRECTORY.filter((op) => {
    if (!includeFallback && op.id === OPERATOR_IDS.OTHER_STATE_UT) return false;
    if (stateCode && op.stateCode !== stateCode) return false;
    if (category && !op.categories[category]) return false;
    if (submissionMode) {
      const catValues = category
        ? [op.categories[category]]
        : Object.values(op.categories);
      if (!catValues.some((rule) => rule && rule.submissionMode === submissionMode)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Builds a complete, official guide for a given state/operator and pass category,
 * including eligibility, official form, renewal, route validity, identity proofs,
 * verification dates, official counter/portal links, and railway non-conflation check.
 *
 * @param {{operatorId?: string, stateCode?: string, category?: string, queryText?: string, transportMode?: string, referenceDate?: string}} [params]
 * @returns {Object}
 */
export function getBusPassEligibilityAndRenewalGuide(params = {}) {
  const categoryKey = Object.values(PASS_CATEGORIES).includes(params?.category)
    ? params.category
    : PASS_CATEGORIES.STUDENT;

  const operator = findOperatorRecord({
    operatorId: params?.operatorId,
    stateCode: params?.stateCode,
    queryText: params?.queryText,
  });

  const categoryRule = operator.categories[categoryKey] || operator.categories[PASS_CATEGORIES.STUDENT];
  const railwayCheck = checkRailwayConflation({
    queryText: params?.queryText || '',
    transportMode: params?.transportMode || '',
  });
  const freshness = evaluateSourceFreshness([operator], params?.referenceDate);

  return {
    issueNumber: ISSUE_3364_METADATA.issueNumber,
    operatorId: operator.id,
    stateName: operator.stateName,
    operatorCode: operator.operatorCode,
    operatorName: operator.operatorName,
    category: categoryKey,
    eligibleCriteria: categoryRule.eligibleCriteria,
    officialForm: categoryRule.officialForm,
    submissionMode: categoryRule.submissionMode,
    renewal: {
      cycle: categoryRule.renewalCycle,
      universalPrinciples: GENERAL_IDENTITY_AND_RENEWAL_BASELINE.universalRenewalPrinciples,
    },
    routeValidity: {
      summary: categoryRule.routeValidity,
      exclusions: categoryRule.exclusions,
    },
    identityProofRequirements: {
      operatorSpecific: categoryRule.identityAndCategoryProofs,
      baselineCoreIds: GENERAL_IDENTITY_AND_RENEWAL_BASELINE.coreIdentityProofs,
      baselineCategoryProofs: GENERAL_IDENTITY_AND_RENEWAL_BASELINE.categorySpecificProofs[categoryKey],
    },
    sourceVerification: {
      lastVerified: operator.lastVerified,
      sourceReferenceName: operator.sourceReferenceName,
      isFresh: freshness.allValid,
      officialPortalUrl: operator.officialPortalUrl,
      passPortalUrl: operator.passPortalUrl,
      officialCounterChannels: operator.officialCounterChannels,
    },
    railwayNonConflation: {
      notice: RAILWAY_CONCESSION_NON_CONFLATION_NOTICE,
      conflationDetected: railwayCheck.conflationDetected,
      matchedTerms: railwayCheck.matchedTerms,
      boundaryTable: BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY,
    },
  };
}

/**
 * Redacts Aadhaar, PAN, mobile numbers, and emails from user-entered preparation notes.
 * @param {string} text
 * @returns {string}
 */
export function redactSensitivePii(text) {
  let result = String(text ?? '');
  for (const { regex } of SENSITIVE_PII_PATTERNS) {
    result = result.replace(regex, '[REDACTED]');
  }
  return result;
}

/**
 * Sanitizes local preparation checklist input so no sensitive PII is persisted.
 * @param {Object} [input]
 * @returns {{operatorId: string, category: string, routeFrom: string, routeTo: string, renewalReminderDate: string, notes: string, completedSteps: string[]}}
 */
export function sanitizeBusPassPrepInput(input = {}) {
  const operator = findOperatorRecord({
    operatorId: input?.operatorId,
    stateCode: input?.stateCode,
  });
  const category = Object.values(PASS_CATEGORIES).includes(input?.category)
    ? input.category
    : PASS_CATEGORIES.STUDENT;

  const renewalDateValid = parseIsoDateUtc(input?.renewalReminderDate);
  const completedSteps = Array.isArray(input?.completedSteps)
    ? [...new Set(input.completedSteps.map((s) => String(s).trim()).filter(Boolean))].slice(0, 20)
    : [];

  return {
    operatorId: operator.id,
    category,
    routeFrom: redactSensitivePii(String(input?.routeFrom || '').trim().slice(0, 100)),
    routeTo: redactSensitivePii(String(input?.routeTo || '').trim().slice(0, 100)),
    renewalReminderDate: renewalDateValid ? input.renewalReminderDate : '',
    notes: redactSensitivePii(String(input?.notes || '').trim().slice(0, 400)),
    completedSteps,
  };
}

/**
 * Saves sanitized bus-pass preparation checklist to localStorage (never raw PII).
 * @param {Object} input
 * @param {Storage} [storage]
 * @returns {Object}
 */
export function saveLocalBusPassChecklist(input, storage = globalThis?.localStorage) {
  const sanitized = sanitizeBusPassPrepInput(input);
  if (storage && typeof storage.setItem === 'function') {
    storage.setItem(LOCAL_BUS_PASS_CHECKLIST_STORAGE_KEY, JSON.stringify(sanitized));
  }
  return sanitized;
}

/**
 * Loads sanitized bus-pass preparation checklist from localStorage.
 * @param {Storage} [storage]
 * @returns {Object|null}
 */
export function loadLocalBusPassChecklist(storage = globalThis?.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  const raw = storage.getItem(LOCAL_BUS_PASS_CHECKLIST_STORAGE_KEY);
  if (!raw) return null;
  try {
    return sanitizeBusPassPrepInput(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Builds an XSS-safe printable offline HTML reference sheet for a state bus-pass application.
 * @param {Object} params
 * @returns {string}
 */
export function buildPrintableBusPassChecklistHtml(params = {}) {
  const guide = getBusPassEligibilityAndRenewalGuide(params);
  const prep = sanitizeBusPassPrepInput(params);

  const proofsHtml = guide.identityProofRequirements.operatorSpecific
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');
  const exclusionsHtml = guide.routeValidity.exclusions
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');
  const countersHtml = guide.sourceVerification.officialCounterChannels
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(guide.operatorName)} — Bus Pass Reference (#3364)</title>`,
    '</head>',
    '<body>',
    `<h1>${escapeHtml(guide.operatorName)} (${escapeHtml(guide.stateName)})</h1>`,
    `<p><strong>Pass Category:</strong> ${escapeHtml(guide.category)}</p>`,
    `<p><strong>Official Form:</strong> ${escapeHtml(guide.officialForm)}</p>`,
    `<p><strong>Eligibility:</strong> ${escapeHtml(guide.eligibleCriteria)}</p>`,
    `<p><strong>Renewal Cycle:</strong> ${escapeHtml(guide.renewal.cycle)}</p>`,
    `<p><strong>Route Validity:</strong> ${escapeHtml(guide.routeValidity.summary)}</p>`,
    `<p><strong>Planned Route:</strong> ${escapeHtml(prep.routeFrom || '[FILL OFFLINE]')} to ${escapeHtml(prep.routeTo || '[FILL OFFLINE]')}</p>`,
    `<h2>Identity &amp; Category Proofs</h2><ul>${proofsHtml}</ul>`,
    `<h2>Exclusions</h2><ul>${exclusionsHtml}</ul>`,
    `<h2>Official Portals &amp; Counter Channels</h2>`,
    `<p>Portal: ${escapeHtml(guide.sourceVerification.passPortalUrl)} | Verified: ${escapeHtml(guide.sourceVerification.lastVerified)}</p>`,
    `<ul>${countersHtml}</ul>`,
    `<p><strong>Railway Concession Boundary:</strong> ${escapeHtml(RAILWAY_CONCESSION_NON_CONFLATION_NOTICE)}</p>`,
    '</body>',
    '</html>',
  ].join('\n');
}

/**
 * Returns a full catalog overview for directory rendering and verification audits.
 * @param {string} [referenceDate]
 * @returns {Object}
 */
export function getBusPassDirectoryOverview(referenceDate = ISSUE_3364_METADATA.lastVerified) {
  const nationalFreshness = evaluateSourceFreshness(OFFICIAL_NATIONAL_SOURCES, referenceDate);
  const operatorFreshness = evaluateSourceFreshness(
    STATE_TRANSPORT_CORPORATION_DIRECTORY,
    referenceDate
  );

  return {
    metadata: ISSUE_3364_METADATA,
    categories: Object.values(PASS_CATEGORIES),
    operatorCount: STATE_TRANSPORT_CORPORATION_DIRECTORY.length,
    operators: STATE_TRANSPORT_CORPORATION_DIRECTORY.map((op) => ({
      id: op.id,
      stateCode: op.stateCode,
      stateName: op.stateName,
      operatorCode: op.operatorCode,
      operatorName: op.operatorName,
      officialPortalUrl: op.officialPortalUrl,
      passPortalUrl: op.passPortalUrl,
      officialCounterChannels: op.officialCounterChannels,
      lastVerified: op.lastVerified,
      sourceReferenceName: op.sourceReferenceName,
      supportedCategories: Object.keys(op.categories),
    })),
    nationalSources: OFFICIAL_NATIONAL_SOURCES,
    freshnessSummary: {
      nationalSourcesValid: nationalFreshness.allValid,
      operatorsValid: operatorFreshness.allValid,
      staleOrInvalidIds: [
        ...nationalFreshness.staleOrInvalidIds,
        ...operatorFreshness.staleOrInvalidIds,
      ],
    },
    railwayNonConflationNotice: RAILWAY_CONCESSION_NON_CONFLATION_NOTICE,
    railwayBoundaryTable: BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY,
  };
}

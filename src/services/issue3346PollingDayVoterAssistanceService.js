/**
 * issue3346PollingDayVoterAssistanceService.js
 *
 * Issue #3346: Polling Day Voter Assistance and Queue Information Rights Guide.
 *
 * Practical, non-partisan guide to polling-day assistance, queue arrangements,
 * identification alternatives, verified polling-station information, live queue
 * feed transparency, and official ECI help channels.
 *
 * Mandatory guardrails:
 * 1. Link strictly to current official ECI voter guidance (.gov.in / .nic.in)
 *    and official helplines (1950, Saksham-ECI, Voter Helpline App, cVIGIL, 112).
 * 2. Explain assistance rules for eligible voters and accessibility needs
 *    (priority queues, Rule 49N companion rules, Assured Minimum Facilities,
 *    Braille overlays, Form 12D context, Tendered/Challenged/Test vote rules).
 * 3. Show ONLY verified polling-station records and explicitly label live queue
 *    data unavailable unless a verified official live feed exists.
 * 4. Strictly non-partisan and ballot-secret: NEVER request, accept, infer, or
 *    store vote choice, candidate/party preference, or ballot/EVM/VVPAT data.
 * 5. Privacy-by-default: reject/redact prohibited PII and escape printable HTML.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3346_METADATA = Object.freeze({
  issueNumber: 3346,
  title: 'Polling Day Voter Assistance and Queue Information Rights Guide',
  domain: 'elections-polling-day-voter-assistance',
  statutoryBasis:
    'Representation of the People Act, 1951 (Sections 61, 62, 128 — Secrecy of Voting); Conduct of Elections Rules, 1961 (Rules 37, 40, 49H, 49J, 49L, 49MA, 49N, 49O, 49P); Rights of Persons with Disabilities Act, 2016; ECI Assured Minimum Facilities (AMF) & Accessible Elections Instructions',
  lastVerified: '2026-12-17',
  nonPartisan: true,
  requestsVoteChoice: false,
  storesBallotInformation: false,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_LIVE_FEED_AGE_MINUTES = 30;

export const LIVE_QUEUE_UNAVAILABLE_LABEL =
  'Live queue data unavailable (no official ECI/CEO live queue feed exists for this polling station).';

export const NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE =
  'NON-PARTISAN & BALLOT SECRECY GUARANTEE: This guide provides neutral procedural information only. Under Section 128 of the Representation of the People Act, 1951, secrecy of voting is inviolable. This tool never requests, collects, processes, or stores vote choice, candidate or party preference, EVM selection, or VVPAT slip details.';

export const PRIVACY_MINIMIZATION_NOTICE =
  'Privacy-by-Default: Do not enter Aadhaar, PAN, EPIC full serial credentials for external submission, phone numbers, email addresses, bank/IFSC details, passwords, or OTPs. Official verification must be performed directly on ECI portals.';

export const OFFICIAL_QUEUE_STATUS = Object.freeze({
  LIVE: 'LIVE',
  UNAVAILABLE: 'UNAVAILABLE',
});

export const STATION_VERIFICATION_STATUSES = Object.freeze({
  VERIFIED: 'VERIFIED',
  UNVERIFIED: 'UNVERIFIED',
  CROWD_SOURCED: 'CROWD_SOURCED',
  DRAFT: 'DRAFT',
  EXPIRED: 'EXPIRED',
});

export const ACCESSIBILITY_NEED_TYPES = Object.freeze({
  WHEELCHAIR_RAMP: 'wheelchair_ramp',
  VISUAL_IMPAIRMENT_BRAILLE: 'visual_impairment_braille',
  COMPANION_RULE_49N: 'companion_rule_49n',
  SENIOR_CITIZEN_PRIORITY: 'senior_citizen_priority',
  PREGNANT_OR_INFANT_PRIORITY: 'pregnant_or_infant_priority',
  HEARING_OR_SPEECH_ASSISTANCE: 'hearing_or_speech_assistance',
  MEDICAL_INFIRMITY_PRIORITY: 'medical_infirmity_priority',
});

export const PROHIBITED_VOTE_AND_BALLOT_FIELDS = Object.freeze([
  'voteChoice',
  'votedFor',
  'candidateChoice',
  'selectedCandidate',
  'preferredCandidate',
  'partyPreference',
  'preferredParty',
  'ballotChoice',
  'ballotSelection',
  'ballotNumber',
  'ballotSerial',
  'evmSelection',
  'evmButton',
  'vvpatSlip',
  'vvpatChoice',
  'notaChoice',
  'politicalPreference',
  'voterAffinity',
  'votingHistory',
  'endorsement',
]);

export const PROHIBITED_PII_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'password',
  'biometric',
  'bankAccount',
  'medicalDiagnosis',
  'otp',
  'ifsc',
  'phone',
  'email',
]);

const VOTE_CHOICE_TEXT_PATTERNS = Object.freeze([
  /\bi\s+voted\s+for\b/i,
  /\bvoting\s+for\s+[a-z0-9]/i,
  /\bballot\s+(serial|number|selection)\s*[:=]/i,
  /\bevm\s+(button|unit|selection)\s*[:=]/i,
  /\bvvpat\s+(slip|printed|choice)\s*[:=]/i,
]);

/**
 * Current official ECI & State CEO guidance links.
 * Strictly HTTPS `.gov.in` or `.nic.in`.
 */
export const OFFICIAL_ECI_GUIDANCE_LINKS = Object.freeze([
  Object.freeze({
    id: 'eci-voters-service-portal',
    title: "ECI Voters' Service Portal",
    authority: 'Election Commission of India (ECI)',
    category: 'electoral_roll_and_station',
    url: 'https://voters.eci.gov.in',
    covers:
      'Official portal to search electoral roll details, locate your assigned polling station, download e-EPIC, and check voter services.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-electoral-search',
    title: 'ECI Electoral Roll & Polling Station Search',
    authority: 'Election Commission of India (ECI)',
    category: 'polling_station_lookup',
    url: 'https://electoralsearch.eci.gov.in',
    covers:
      'Official lookup by EPIC number or personal/constituency details to verify Part Number, Serial Number, Polling Station address, BLO, ERO, and DEO contacts.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-main-portal',
    title: 'Election Commission of India — Voter Guidance & PwD Instructions',
    authority: 'Election Commission of India (ECI)',
    category: 'voter_rights_and_accessibility',
    url: 'https://www.eci.gov.in',
    covers:
      'Official ECI instructions on polling-day procedures, 12 approved alternative photo ID documents, Assured Minimum Facilities (AMF), Rule 49N companion rules, and State CEO directory.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-pwd-saksham-info',
    title: 'ECI Accessible Elections & Persons with Disabilities (PwD) Portal',
    authority: 'Election Commission of India (ECI)',
    category: 'accessibility',
    url: 'https://www.eci.gov.in/persons-with-disabilities',
    covers:
      'Official guidance on Saksham-ECI services, wheelchair and volunteer support at booths, Braille facilities, and Form 12D absentee/home-voting eligibility where notified.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-ceo-delhi-reference',
    title: 'Chief Electoral Officer (CEO) State/UT Portal Example — NCT of Delhi',
    authority: 'CEO, NCT of Delhi',
    category: 'state_ceo_portal',
    url: 'https://ceodelhi.gov.in',
    covers:
      'Example State/UT Chief Electoral Officer portal hosting local polling-station lists, Model/Pink/PwD-managed polling stations, and state helpline details (check your State CEO portal via eci.gov.in).',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'emergency-112-portal',
    title: 'Emergency Response Support System (112 India)',
    authority: 'Ministry of Home Affairs, Government of India',
    category: 'emergency_help',
    url: 'https://112.gov.in',
    covers:
      'Official national emergency helpline portal for urgent polling-day intimidation, booth obstruction, violence, or medical emergencies.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
]);

/**
 * Official polling-day and voter assistance helplines & official apps.
 */
export const OFFICIAL_ELECTION_HELPLINES = Object.freeze([
  Object.freeze({
    id: 'national-voter-helpline-1950',
    name: 'National Voter Helpline',
    contactNumber: '1950',
    channelType: 'toll_free_helpline',
    availability: 'Toll-free (prefix local STD code if required from mobile/outside district); SMS "ECI <EPIC_NO>" to 1950 for polling station details.',
    purpose:
      'Verify polling station, serial number, BLO/ERO contact, report missing booth facilities, or request polling-day assistance.',
    officialReferenceUrl: 'https://voters.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'saksham-eci-app',
    name: 'Saksham-ECI Official App (for PwDs & Senior Citizens)',
    contactNumber: '1950',
    channelType: 'official_mobile_app',
    availability: 'Official ECI mobile app & Voters Portal linkage prior to and on polling day.',
    purpose:
      'Flag yourself as a PwD voter, request wheelchair/pick-and-drop transport where notified, or request volunteer assistance at the polling station.',
    officialReferenceUrl: 'https://www.eci.gov.in/persons-with-disabilities',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'voter-helpline-app',
    name: 'Voter Helpline App (VHA)',
    contactNumber: '1950',
    channelType: 'official_mobile_app',
    availability: 'Official ECI app.',
    purpose:
      'Digital polling station locator, electoral roll verification, and official booth officer contact lookup.',
    officialReferenceUrl: 'https://voters.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cvigil-app',
    name: 'cVIGIL Citizen App',
    contactNumber: '1950',
    channelType: 'official_grievance_app',
    availability: 'Active during notified election periods across ECI elections.',
    purpose:
      'Report Model Code of Conduct violations, canvassing within restricted 100m perimeter, voter intimidation, or booth irregularities directly to Returning Officer / Flying Squads.',
    officialReferenceUrl: 'https://www.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'police-emergency-112',
    name: 'National Emergency Helpline (Law & Order / Medical)',
    contactNumber: '112',
    channelType: 'emergency_helpline',
    availability: '24x7 toll-free emergency response.',
    purpose:
      'Immediate assistance in case of voter intimidation, violence, threat, or medical emergency at or near a polling booth.',
    officialReferenceUrl: 'https://112.gov.in',
    lastVerified: '2026-12-17',
  }),
]);

/**
 * Polling-day queue arrangement and booth-conduct rules under ECI instructions
 * and Conduct of Elections Rules, 1961.
 */
export const QUEUE_ARRANGEMENT_RULES = Object.freeze([
  Object.freeze({
    id: 'separate-gender-queues',
    title: 'Separate Queues & Fair Entry Sequencing',
    summary:
      'Polling stations maintain separate queues for men and women voters (plus priority entry). Two women voters are generally admitted for every one man voter (or as adjusted by the Presiding Officer to prevent undue delay in either queue).',
    appliesTo: 'All general electors at the polling station',
    authorityBasis: 'ECI Polling Station Queue Management Instructions',
  }),
  Object.freeze({
    id: 'priority-entry-no-wait',
    title: 'Priority / Out-of-Turn Entry for Eligible Voters',
    summary:
      'Persons with Disabilities (PwDs), senior citizens, pregnant women, mothers carrying infants, and voters with visible/certified medical infirmity are entitled to priority entry without waiting in the general queue.',
    appliesTo: 'PwDs, senior citizens, pregnant/lactating mothers, infirm voters',
    authorityBasis: 'ECI Accessible Elections & Queue Priority Directives',
  }),
  Object.freeze({
    id: 'closing-hour-queue-protection',
    title: 'Right to Vote if in Queue at Closing Time',
    summary:
      'Every elector present in the polling station queue at the official closing hour MUST be allowed to vote. The Presiding Officer issues numbered slips starting from the last person in the queue backward; no one arriving after the closing hour may join the queue.',
    appliesTo: 'All electors present in the queue at closing time',
    authorityBasis: 'Conduct of Elections Rules, 1961 — Rule 49O / ECI Close of Poll Procedure',
  }),
  Object.freeze({
    id: 'booth-perimeter-and-devices',
    title: 'Restricted 100m/200m Perimeter & Electronic Device Rules',
    summary:
      'Canvassing or displaying party symbols within 100 meters of the polling station is prohibited (candidate booths outside 200m may issue plain white non-partisan slips only). Mobile phones, cameras, smartwatches, and recording devices are not permitted inside the voting compartment.',
    appliesTo: 'All voters, companions, and agents',
    authorityBasis: 'Representation of the People Act, 1951 (Sec. 130) & ECI Secrecy Directives',
  }),
  Object.freeze({
    id: 'live-queue-transparency',
    title: 'Live Queue Data Transparency',
    summary:
      'Unless the Election Commission of India or the concerned State Chief Electoral Officer operates an official, verified live queue feed for a specific booth, live wait times and crowd counts must be treated and labeled as unavailable.',
    appliesTo: 'All polling stations',
    authorityBasis: 'Official Verified Information Standard',
  }),
]);

/**
 * Detailed assistance rules for eligible voters and accessibility needs.
 */
export const ACCESSIBILITY_AND_ASSISTANCE_RULES = Object.freeze([
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.COMPANION_RULE_49N,
    title: 'Companion for Blind or Infirm Voters (Rule 49N)',
    eligibleVoters:
      'Electors who, owing to blindness or physical/visual infirmity, cannot recognize symbols on the Ballot Unit or press the button without assistance.',
    rules: Object.freeze([
      'The Presiding Officer permits the elector to take ONE companion aged 18 years or above inside the voting compartment.',
      'A person may act as companion to ONLY ONE elector on the same polling day across any polling station.',
      'The companion must sign a statutory declaration committing to keep the vote strictly secret and confirming they have not acted as companion for any other elector that day.',
      'If no companion is available, the Presiding Officer assists in recording the vote strictly per the voter’s instruction while preserving secrecy.',
    ]),
    legalReference: 'Conduct of Elections Rules, 1961 — Rule 49N',
  }),
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.WHEELCHAIR_RAMP,
    title: 'Wheelchairs, Ramps & Volunteer Assistance (AMF)',
    eligibleVoters: 'Locomotor PwDs, wheelchair users, frail senior citizens, and injured voters.',
    rules: Object.freeze([
      'All polling stations are mandated to provide Assured Minimum Facilities (AMF): accessible ramps with gentle gradient, wheelchairs, and trained volunteers (NSS/NCC/Scouts) to assist from entrance to exit.',
      'Voters can pre-request a wheelchair or transport assistance via Saksham-ECI or Helpline 1950 where notified by the DEO.',
      'Polling stations should preferably be located on the ground floor.',
    ]),
    legalReference: 'Rights of Persons with Disabilities Act, 2016 & ECI AMF Guidelines',
  }),
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.VISUAL_IMPAIRMENT_BRAILLE,
    title: 'Braille Signage, Dummy Ballot & Tactile EVM Facilities',
    eligibleVoters: 'Blind and low-vision electors.',
    rules: Object.freeze([
      'EVM Ballot Units carry Braille numbering beside candidate serial numbers, and polling stations maintain a Braille dummy ballot sheet for independent verification prior to entering the compartment.',
      'Braille voter slips and large-font signage are facilitated where provisioned.',
      'Electors may still opt for a Rule 49N companion (18+) if preferred.',
    ]),
    legalReference: 'ECI Accessible Elections Instructions & Rule 49N',
  }),
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.SENIOR_CITIZEN_PRIORITY,
    title: 'Senior Citizen Priority Queue, Seating & Pre-Poll Form 12D Context',
    eligibleVoters: 'Senior citizens (elderly electors), including 85+ electors.',
    rules: Object.freeze([
      'Senior citizens receive immediate priority entry without standing in general queues, plus shaded waiting chairs and drinking water under AMF.',
      'Where notified ahead of polling day, electors aged 85+ and benchmark PwDs (40%+) may opt for Home Voting / Postal Ballot via Form 12D before the notified deadline; once opted and approved for postal ballot, they vote via the postal team rather than in-person at the booth.',
      'If not opted for Form 12D, senior citizens retain full in-person polling-day priority and assistance rights.',
    ]),
    legalReference: 'Conduct of Elections Rules, 1961 (Part IIIA / Form 12D) & ECI AMF',
  }),
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.PREGNANT_OR_INFANT_PRIORITY,
    title: 'Pregnant Women & Mothers with Infants',
    eligibleVoters: 'Pregnant electors and electors accompanied by infants/toddlers.',
    rules: Object.freeze([
      'Entitled to priority out-of-turn entry at the polling station without waiting in the regular queue.',
      'Shaded seating and drinking water must be available at the polling station under AMF.',
    ]),
    legalReference: 'ECI Queue Priority & Assured Minimum Facilities Guidelines',
  }),
  Object.freeze({
    id: ACCESSIBILITY_NEED_TYPES.HEARING_OR_SPEECH_ASSISTANCE,
    title: 'Deaf, Hard-of-Hearing & Speech-Impaired Voter Support',
    eligibleVoters: 'Electors with hearing or speech disabilities.',
    rules: Object.freeze([
      'Signage at the Voter Assistance Booth (VAB) and step-by-step visual instructions guide electors through ID check, indelible ink marking, Register of Voters (Form 17A) signature/thumb impression, and EVM button press.',
      'Sign-language videos/volunteers are arranged at designated accessible/model booths where notified by the CEO/DEO.',
    ]),
    legalReference: 'ECI Accessible Elections & RPwD Act, 2016',
  }),
  Object.freeze({
    id: 'special-polling-day-remedies',
    title: 'Voter Assistance Booth & Special Statutory Remedies (Rules 49J, 49MA, 49P)',
    eligibleVoters: 'Any eligible elector facing roll, identity, impersonation, or EVM/VVPAT issues.',
    rules: Object.freeze([
      'Voter Assistance Booth (VAB): Staffed outside the polling station by officials/BLO to help locate your serial number and part number on the roll.',
      'Tendered Vote (Rule 49P): If someone has already voted in your name, inform the Presiding Officer, establish your identity, and vote using a Tendered Ballot Paper.',
      'Challenged Vote (Rule 49J): If a polling agent challenges your identity, the Presiding Officer conducts an immediate summary inquiry based on your ID and local verification.',
      'VVPAT Discrepancy / Test Vote (Rule 49MA): If the VVPAT slip allegedly shows a mismatch, you may file a written declaration with the Presiding Officer (with statutory warning regarding false declarations under Rule 49MA).',
    ]),
    legalReference: 'Conduct of Elections Rules, 1961 — Rules 49J, 49MA, 49P',
  }),
]);

/**
 * Primary and 12 ECI-approved alternative photo ID documents.
 * Note: Name must appear on the Electoral Roll of the polling station.
 */
export const IDENTIFICATION_ALTERNATIVES = Object.freeze([
  Object.freeze({
    id: 'epic',
    label: "EPIC (Elector's Photo Identity Card / Voter ID)",
    isPrimary: true,
    acceptedByEci: true,
    notes:
      'Primary identification document. Minor clerical/spelling/photo differences are overlooked by the Presiding Officer if identity is established; an EPIC issued in another constituency is also valid provided your name is on the current booth’s electoral roll.',
  }),
  Object.freeze({
    id: 'aadhaar',
    label: 'Aadhaar Card',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Approved ECI alternative photo ID when EPIC cannot be produced and name is on the electoral roll.',
  }),
  Object.freeze({
    id: 'mgnrega_job_card',
    label: 'MGNREGA Job Card',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Approved ECI alternative photo ID issued under MGNREGA.',
  }),
  Object.freeze({
    id: 'bank_post_office_passbook',
    label: 'Passbook with Photograph issued by Bank or Post Office',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Must bear the elector’s photograph and be issued by a recognized Bank or India Post.',
  }),
  Object.freeze({
    id: 'labour_ministry_health_smart_card',
    label: 'Health Insurance Smart Card issued under Ministry of Labour scheme (RSBY)',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Must contain a clear photograph of the elector.',
  }),
  Object.freeze({
    id: 'driving_licence',
    label: 'Driving Licence',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Valid photo Driving Licence issued by Transport Authority.',
  }),
  Object.freeze({
    id: 'pan_card',
    label: 'PAN Card',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Permanent Account Number card with photograph issued by Income Tax Department.',
  }),
  Object.freeze({
    id: 'npr_smart_card',
    label: 'Smart Card issued by RGI under NPR',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Registrar General of India National Population Register smart card with photo.',
  }),
  Object.freeze({
    id: 'indian_passport',
    label: 'Indian Passport',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Valid Indian Passport.',
  }),
  Object.freeze({
    id: 'pension_document_with_photo',
    label: 'Pension Document with Photograph',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Official government/statutory pension document bearing the elector’s photograph.',
  }),
  Object.freeze({
    id: 'govt_psu_service_id',
    label: 'Service Identity Card with Photograph (Central/State Govt, PSUs, Public Ltd Companies)',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Official employer photo ID issued to employees by Central/State Govt, PSUs, or Public Limited Companies.',
  }),
  Object.freeze({
    id: 'mp_mla_mlc_official_id',
    label: 'Official Identity Card issued to MPs / MLAs / MLCs',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Official parliamentary/legislature photo identity card.',
  }),
  Object.freeze({
    id: 'udid_card',
    label: 'Unique Disability ID (UDID) Card',
    isPrimary: false,
    acceptedByEci: true,
    notes: 'Issued by Ministry of Social Justice & Empowerment, Government of India.',
  }),
]);

/**
 * Sample verified polling-station directory entries illustrating official
 * verification metadata and explicit live-queue unavailability by default.
 */
export const SAMPLE_VERIFIED_POLLING_STATIONS = Object.freeze([
  Object.freeze({
    stationId: 'DL-AC40-PART014',
    stateCode: 'DL',
    constituencyName: 'New Delhi (Sample Reference)',
    partNumber: '14',
    stationName: 'NDMC Primary School, Sansad Marg (Verified Sample)',
    address: 'Sansad Marg, New Delhi — verify exact booth on electoralsearch.eci.gov.in',
    verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
    officialSourceUrl: 'https://electoralsearch.eci.gov.in',
    lastVerifiedAt: '2026-12-17',
    accessibilityFacilities: Object.freeze(['Ramp', 'Wheelchair', 'Drinking Water', 'Shaded Queue', 'Separate Toilets']),
    liveQueueFeed: null,
  }),
  Object.freeze({
    stationId: 'MH-AC185-PART042',
    stateCode: 'MH',
    constituencyName: 'Colaba (Sample Reference)',
    partNumber: '42',
    stationName: 'Municipal Upper Primary School, Colaba (Verified Sample)',
    address: 'Colaba, Mumbai — verify exact booth on electoralsearch.eci.gov.in',
    verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
    officialSourceUrl: 'https://electoralsearch.eci.gov.in',
    lastVerifiedAt: '2026-12-17',
    accessibilityFacilities: Object.freeze(['Ground Floor Room', 'Ramp', 'Wheelchair', 'Volunteer Support']),
    liveQueueFeed: Object.freeze({
      hasOfficialLiveFeed: false,
      feedStatus: OFFICIAL_QUEUE_STATUS.UNAVAILABLE,
      officialQueueFeedUrl: null,
    }),
  }),
]);

/**
 * Validates that an official source URL is HTTPS and hosted on `.gov.in` or `.nic.in`.
 */
export function validateOfficialSourceUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return false;
  }
  const trimmed = url.trim();
  if (!/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in(\/|$|\?)/i.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && /\.(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates an ISO-8601 calendar date (`YYYY-MM-DD`) and ensures it is a real date.
 */
export function isValidIsoDate(isoDate) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) {
    return false;
  }
  const [year, month, day] = isoDate.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Evaluates freshness of a verification date against a reference date (90-day window).
 */
export function evaluateSourceFreshness(lastVerifiedAt, referenceDate = ISSUE_3346_METADATA.lastVerified) {
  const refMs =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : Date.parse(String(referenceDate));
  const verifiedMs = Date.parse(String(lastVerifiedAt ?? ''));

  if (Number.isNaN(refMs) || Number.isNaN(verifiedMs)) {
    return {
      status: 'INVALID',
      isFresh: false,
      ageDays: null,
    };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    status: isFresh ? 'FRESH' : 'STALE',
    isFresh,
    ageDays,
  };
}

function isProhibitedVoteOrBallotKey(key) {
  const normalized = String(key).toLowerCase();
  return PROHIBITED_VOTE_AND_BALLOT_FIELDS.some((field) =>
    normalized.includes(field.toLowerCase()),
  );
}

function isProhibitedPiiKey(key) {
  const normalized = String(key).toLowerCase();
  return PROHIBITED_PII_FIELDS.some((field) =>
    normalized.includes(field.toLowerCase()),
  );
}

function containsVoteChoiceText(value) {
  if (typeof value !== 'string') return false;
  return VOTE_CHOICE_TEXT_PATTERNS.some((pattern) => pattern.test(value));
}

/**
 * Enforces ballot secrecy (Sec. 128 RP Act 1951) and PII minimization.
 * Rejects or strips any vote choice / ballot fields and prohibited PII fields.
 */
export function enforceBallotSecrecyAndPrivacy(
  payload = {},
  { rejectOnVoteChoice = false } = {},
) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null plain object.');
  }

  const sanitized = {};
  const blockedVoteFields = [];
  const redactedPiiFields = [];

  for (const [key, rawValue] of Object.entries(payload)) {
    if (isProhibitedVoteOrBallotKey(key)) {
      blockedVoteFields.push(key);
      continue;
    }
    if (isProhibitedPiiKey(key)) {
      redactedPiiFields.push(key);
      continue;
    }
    if (typeof rawValue === 'string') {
      if (containsVoteChoiceText(rawValue)) {
        blockedVoteFields.push(key);
        continue;
      }
      sanitized[key] = rawValue.trim();
    } else if (Array.isArray(rawValue)) {
      const cleanedArray = [];
      for (const item of rawValue) {
        if (typeof item === 'string' && containsVoteChoiceText(item)) {
          blockedVoteFields.push(key);
        } else {
          cleanedArray.push(typeof item === 'string' ? item.trim() : item);
        }
      }
      sanitized[key] = cleanedArray;
    } else {
      sanitized[key] = rawValue;
    }
  }

  const hasVoteChoiceViolation = blockedVoteFields.length > 0;
  if (rejectOnVoteChoice && hasVoteChoiceViolation) {
    throw new Error(
      `Ballot secrecy violation: vote choice or ballot information must never be requested or stored (${blockedVoteFields.join(', ')}).`,
    );
  }

  return {
    sanitized,
    blockedVoteFields,
    redactedPiiFields,
    hasVoteChoiceViolation,
    secrecyCompliant: !hasVoteChoiceViolation,
    requestsVoteChoice: false,
    storesBallotInformation: false,
  };
}

/**
 * Returns official ECI voter guidance links and helplines with freshness validation.
 */
export function getOfficialVoterGuidanceAndHelplines({
  category = null,
  referenceDate = ISSUE_3346_METADATA.lastVerified,
} = {}) {
  const normalizedCategory = category ? String(category).trim().toLowerCase() : null;

  const links = OFFICIAL_ECI_GUIDANCE_LINKS.filter((link) => {
    if (!validateOfficialSourceUrl(link.url)) return false;
    if (normalizedCategory && link.category !== normalizedCategory) return false;
    return true;
  }).map((link) => {
    const freshness = evaluateSourceFreshness(link.lastVerified, referenceDate);
    return {
      ...link,
      freshnessStatus: freshness.status,
      isFresh: freshness.isFresh,
    };
  });

  const helplines = OFFICIAL_ELECTION_HELPLINES.map((helpline) => {
    const freshness = evaluateSourceFreshness(helpline.lastVerified, referenceDate);
    return {
      ...helpline,
      isOfficialUrlValid: validateOfficialSourceUrl(helpline.officialReferenceUrl),
      freshnessStatus: freshness.status,
      isFresh: freshness.isFresh,
    };
  });

  return {
    links,
    helplines,
    totalLinks: links.length,
    totalHelplines: helplines.length,
    disclaimer: NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE,
  };
}

/**
 * Returns assistance rules for eligible voters, queue arrangements, and accessibility needs.
 */
export function getVoterAssistanceAndQueueRules({ needTypes = [] } = {}) {
  const requested = Array.isArray(needTypes)
    ? needTypes.map((n) => String(n).trim().toLowerCase()).filter(Boolean)
    : [];

  const matchedAssistanceRules =
    requested.length === 0
      ? [...ACCESSIBILITY_AND_ASSISTANCE_RULES]
      : ACCESSIBILITY_AND_ASSISTANCE_RULES.filter(
          (rule) =>
            requested.includes(rule.id) || rule.id === 'special-polling-day-remedies',
        );

  return {
    queueRules: [...QUEUE_ARRANGEMENT_RULES],
    assistanceRules: matchedAssistanceRules,
    requestedNeedTypes: requested,
    rule49NSummary: {
      companionMinimumAge: 18,
      maxVotersPerCompanionPerDay: 1,
      requiresSignedSecrecyDeclaration: true,
      legalBasis: 'Conduct of Elections Rules, 1961 — Rule 49N',
    },
  };
}

/**
 * Evaluates voter photo ID readiness against EPIC and the 12 ECI-approved alternatives.
 */
export function getIdentificationAlternatives({
  hasEpic = null,
  availableDocumentId = null,
} = {}) {
  const normalizedDocId = availableDocumentId
    ? String(availableDocumentId).trim().toLowerCase()
    : null;
  const matchedDoc = normalizedDocId
    ? IDENTIFICATION_ALTERNATIVES.find((doc) => doc.id === normalizedDocId) || null
    : null;

  let readinessStatus = 'NEEDS_PHOTO_ID_SELECTION';
  let guidanceNote =
    'Carry your EPIC (Voter ID) or any one of the 12 ECI-approved alternative photo identity documents. Your name must appear on the Electoral Roll of the polling station.';

  if (hasEpic === true) {
    readinessStatus = 'READY_WITH_EPIC';
    guidanceNote =
      'EPIC accepted as primary ID. Voter Information Slip (VIS) alone is not valid without a photo ID; verify your name on electoralsearch.eci.gov.in before visiting the booth.';
  } else if (matchedDoc && matchedDoc.acceptedByEci) {
    readinessStatus = 'READY_WITH_APPROVED_ALTERNATIVE';
    guidanceNote = `${matchedDoc.label} is an ECI-approved photo ID alternative when EPIC is unavailable, provided your name is listed on the polling station’s Electoral Roll.`;
  } else if (normalizedDocId && !matchedDoc) {
    readinessStatus = 'UNRECOGNIZED_DOCUMENT';
    guidanceNote =
      'The specified document is not on the ECI list of 12 approved alternative photo IDs. Carry EPIC or select one of the approved alternatives listed below.';
  }

  return {
    readinessStatus,
    guidanceNote,
    voterSlipAloneSufficient: false,
    electoralRollListingMandatory: true,
    matchedDocument: matchedDoc,
    primaryDocument: IDENTIFICATION_ALTERNATIVES[0],
    alternativeDocuments: IDENTIFICATION_ALTERNATIVES.slice(1),
    totalApprovedDocuments: IDENTIFICATION_ALTERNATIVES.length,
  };
}

/**
 * Evaluates whether a live queue feed is official, verified, and live, or unavailable.
 * Always defaults to UNAVAILABLE with explicit label unless a verified official feed exists.
 */
export function evaluateLiveQueueStatus(
  liveQueueFeed = null,
  referenceTimestamp = new Date(),
) {
  if (!liveQueueFeed || typeof liveQueueFeed !== 'object') {
    return {
      queueStatus: OFFICIAL_QUEUE_STATUS.UNAVAILABLE,
      isLiveQueueAvailable: false,
      label: LIVE_QUEUE_UNAVAILABLE_LABEL,
      reason: 'no_official_feed_configured',
      officialQueueFeedUrl: null,
      estimatedWaitMinutes: null,
      votersInQueue: null,
    };
  }

  const hasOfficialUrl = validateOfficialSourceUrl(liveQueueFeed.officialQueueFeedUrl);
  const isDeclaredLive =
    liveQueueFeed.hasOfficialLiveFeed === true &&
    String(liveQueueFeed.feedStatus || '').toUpperCase() === OFFICIAL_QUEUE_STATUS.LIVE;

  if (!hasOfficialUrl || !isDeclaredLive) {
    return {
      queueStatus: OFFICIAL_QUEUE_STATUS.UNAVAILABLE,
      isLiveQueueAvailable: false,
      label: LIVE_QUEUE_UNAVAILABLE_LABEL,
      reason: !hasOfficialUrl ? 'missing_or_unofficial_feed_url' : 'official_feed_not_live',
      officialQueueFeedUrl: null,
      estimatedWaitMinutes: null,
      votersInQueue: null,
    };
  }

  const refMs =
    referenceTimestamp instanceof Date
      ? referenceTimestamp.getTime()
      : Date.parse(String(referenceTimestamp));
  const updatedMs = Date.parse(String(liveQueueFeed.feedLastUpdatedAt ?? ''));

  if (Number.isNaN(refMs) || Number.isNaN(updatedMs)) {
    return {
      queueStatus: OFFICIAL_QUEUE_STATUS.UNAVAILABLE,
      isLiveQueueAvailable: false,
      label: LIVE_QUEUE_UNAVAILABLE_LABEL,
      reason: 'invalid_feed_timestamp',
      officialQueueFeedUrl: null,
      estimatedWaitMinutes: null,
      votersInQueue: null,
    };
  }

  const ageMinutes = Math.max(0, Math.floor((refMs - updatedMs) / (1000 * 60)));
  if (ageMinutes > MAX_LIVE_FEED_AGE_MINUTES) {
    return {
      queueStatus: OFFICIAL_QUEUE_STATUS.UNAVAILABLE,
      isLiveQueueAvailable: false,
      label: LIVE_QUEUE_UNAVAILABLE_LABEL,
      reason: 'official_feed_stale',
      officialQueueFeedUrl: null,
      estimatedWaitMinutes: null,
      votersInQueue: null,
    };
  }

  return {
    queueStatus: OFFICIAL_QUEUE_STATUS.LIVE,
    isLiveQueueAvailable: true,
    label: 'Official ECI/CEO live queue feed active.',
    reason: 'official_live_feed_verified',
    officialQueueFeedUrl: liveQueueFeed.officialQueueFeedUrl.trim(),
    feedLastUpdatedAt: liveQueueFeed.feedLastUpdatedAt,
    feedAgeMinutes: ageMinutes,
    votersInQueue:
      typeof liveQueueFeed.votersInQueue === 'number' && liveQueueFeed.votersInQueue >= 0
        ? liveQueueFeed.votersInQueue
        : null,
    estimatedWaitMinutes:
      typeof liveQueueFeed.estimatedWaitMinutes === 'number' &&
      liveQueueFeed.estimatedWaitMinutes >= 0
        ? liveQueueFeed.estimatedWaitMinutes
        : null,
  };
}

/**
 * Validates that a polling-station record is verified from an official `.gov.in`/`.nic.in` source.
 */
export function validatePollingStationRecord(
  station = {},
  referenceDate = ISSUE_3346_METADATA.lastVerified,
) {
  const errors = [];
  if (!station || typeof station !== 'object' || Array.isArray(station)) {
    return {
      isVerified: false,
      errors: ['Polling station record must be an object.'],
      freshness: { status: 'INVALID', isFresh: false, ageDays: null },
    };
  }

  const secrecyCheck = enforceBallotSecrecyAndPrivacy(station, {
    rejectOnVoteChoice: false,
  });
  if (secrecyCheck.hasVoteChoiceViolation) {
    errors.push('Polling station record must not contain vote choice or ballot information.');
  }

  if (!station.stationId || String(station.stationId).trim().length < 2) {
    errors.push('stationId is required.');
  }
  if (!station.stationName || String(station.stationName).trim().length < 2) {
    errors.push('stationName is required.');
  }
  if (!station.address || String(station.address).trim().length < 4) {
    errors.push('address is required.');
  }
  if (station.verificationStatus !== STATION_VERIFICATION_STATUSES.VERIFIED) {
    errors.push('verificationStatus must be VERIFIED (unofficial or crowd-sourced records are excluded).');
  }
  if (!validateOfficialSourceUrl(station.officialSourceUrl)) {
    errors.push('officialSourceUrl must be a valid https://*.gov.in or https://*.nic.in URL.');
  }

  const freshness = evaluateSourceFreshness(station.lastVerifiedAt, referenceDate);
  if (!freshness.isFresh) {
    errors.push('lastVerifiedAt must be a valid date within the 90-day verification window.');
  }

  return {
    isVerified: errors.length === 0,
    errors,
    freshness,
  };
}

/**
 * Filters polling-station records to show ONLY verified official stations and
 * attaches explicit live-queue availability labels.
 */
export function getVerifiedPollingStations({
  stations = SAMPLE_VERIFIED_POLLING_STATIONS,
  stateCode = null,
  referenceDate = ISSUE_3346_METADATA.lastVerified,
  feedReferenceTimestamp = new Date(),
} = {}) {
  const inputList = Array.isArray(stations) ? stations : [];
  const normalizedState = stateCode ? String(stateCode).trim().toUpperCase() : null;

  const verifiedStations = [];
  let excludedUnverifiedCount = 0;

  for (const station of inputList) {
    const validation = validatePollingStationRecord(station, referenceDate);
    if (!validation.isVerified) {
      excludedUnverifiedCount += 1;
      continue;
    }

    const stationState = station.stateCode
      ? String(station.stateCode).trim().toUpperCase()
      : null;
    if (normalizedState && stationState !== normalizedState) {
      continue;
    }

    const queueStatus = evaluateLiveQueueStatus(
      station.liveQueueFeed,
      feedReferenceTimestamp,
    );

    verifiedStations.push({
      stationId: String(station.stationId).trim(),
      stateCode: stationState,
      constituencyName: station.constituencyName ? String(station.constituencyName).trim() : null,
      partNumber: station.partNumber ? String(station.partNumber).trim() : null,
      stationName: String(station.stationName).trim(),
      address: String(station.address).trim(),
      verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
      officialSourceUrl: station.officialSourceUrl.trim(),
      lastVerifiedAt: station.lastVerifiedAt,
      freshnessStatus: validation.freshness.status,
      accessibilityFacilities: Array.isArray(station.accessibilityFacilities)
        ? [...station.accessibilityFacilities]
        : [],
      liveQueue: queueStatus,
    });
  }

  return {
    verifiedStations,
    verifiedCount: verifiedStations.length,
    excludedUnverifiedCount,
    showsVerifiedStationsOnly: true,
  };
}

/**
 * Builds a tailored, non-partisan polling-day readiness plan without requesting
 * or storing any vote choice, ballot data, or sensitive PII.
 */
export function buildPollingDayReadinessPlan(input = {}) {
  const secrecyGuard = enforceBallotSecrecyAndPrivacy(input, {
    rejectOnVoteChoice: true,
  });
  const cleanInput = secrecyGuard.sanitized;

  const hasEpic = typeof cleanInput.hasEpic === 'boolean' ? cleanInput.hasEpic : null;
  const availableDocumentId = cleanInput.availableDocumentId || null;
  const needTypes = Array.isArray(cleanInput.accessibilityNeeds)
    ? cleanInput.accessibilityNeeds
    : [];
  const stateCode = cleanInput.stateCode || null;
  const stations = Array.isArray(cleanInput.stations)
    ? cleanInput.stations
    : SAMPLE_VERIFIED_POLLING_STATIONS;

  const identification = getIdentificationAlternatives({
    hasEpic,
    availableDocumentId,
  });
  const assistanceAndQueue = getVoterAssistanceAndQueueRules({ needTypes });
  const stationResult = getVerifiedPollingStations({
    stations,
    stateCode,
  });
  const officialChannels = getOfficialVoterGuidanceAndHelplines();

  return {
    issueNumber: ISSUE_3346_METADATA.issueNumber,
    generatedAt: new Date().toISOString(),
    redactedPiiFields: secrecyGuard.redactedPiiFields,
    ballotSecrecyGuarantee: {
      requestsVoteChoice: false,
      storesBallotInformation: false,
      nonPartisan: true,
      notice: NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE,
    },
    identification,
    queueRules: assistanceAndQueue.queueRules,
    assistanceRules: assistanceAndQueue.assistanceRules,
    rule49NSummary: assistanceAndQueue.rule49NSummary,
    verifiedStations: stationResult.verifiedStations,
    excludedUnverifiedStationCount: stationResult.excludedUnverifiedCount,
    officialLinks: officialChannels.links,
    officialHelplines: officialChannels.helplines,
    checklist: [
      'Confirm your name, Part Number, Serial Number, and Polling Station on https://electoralsearch.eci.gov.in or Helpline 1950.',
      'Pack your EPIC or one of the 12 ECI-approved photo ID documents (Voter Slip alone is not sufficient).',
      'Review priority queue & Rule 49N companion rules if travelling with a senior citizen, PwD, pregnant voter, or infant.',
      'Leave cameras/recording devices out of the voting compartment and respect the 100m no-canvassing zone.',
      'Be in the queue before closing hour to receive a Presiding Officer queue slip if polling hours end while waiting.',
    ],
  };
}

/**
 * Exports a privacy-safe, ballot-secret JSON snapshot of the polling-day guide.
 */
export function exportPollingDayGuideJson(planOrOptions = {}) {
  const plan =
    planOrOptions && planOrOptions.ballotSecrecyGuarantee
      ? planOrOptions
      : buildPollingDayReadinessPlan(planOrOptions);

  const safePayload = {
    metadata: ISSUE_3346_METADATA,
    disclaimer: NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE,
    privacyNotice: PRIVACY_MINIMIZATION_NOTICE,
    identification: plan.identification,
    queueRules: plan.queueRules,
    assistanceRules: plan.assistanceRules,
    verifiedStations: plan.verifiedStations,
    excludedUnverifiedStationCount: plan.excludedUnverifiedStationCount,
    officialLinks: plan.officialLinks,
    officialHelplines: plan.officialHelplines,
    checklist: plan.checklist,
  };

  return JSON.stringify(safePayload, null, 2);
}

/**
 * Builds an XSS-safe printable HTML reference sheet for offline polling-day use.
 */
export function buildPrintablePollingDayGuideHtml(planOrOptions = {}) {
  const plan =
    planOrOptions && planOrOptions.ballotSecrecyGuarantee
      ? planOrOptions
      : buildPollingDayReadinessPlan(planOrOptions);

  const helplineRows = plan.officialHelplines
    .map(
      (h) =>
        `<tr><td>${escapeHtml(h.name)}</td><td>${escapeHtml(h.contactNumber)}</td><td>${escapeHtml(h.purpose)}</td></tr>`,
    )
    .join('');

  const linkItems = plan.officialLinks
    .map(
      (l) =>
        `<li><strong>${escapeHtml(l.title)}</strong>: ${escapeHtml(l.url)} — ${escapeHtml(l.covers)}</li>`,
    )
    .join('');

  const stationItems =
    plan.verifiedStations.length > 0
      ? plan.verifiedStations
          .map(
            (s) =>
              `<li><strong>${escapeHtml(s.stationName)}</strong> (${escapeHtml(s.stationId)}) — ${escapeHtml(s.address)}<br/><em>Queue Status:</em> ${escapeHtml(s.liveQueue.label)}</li>`,
          )
          .join('')
      : `<li>No verified polling stations matched. Verify directly at ${escapeHtml('https://electoralsearch.eci.gov.in')}.</li>`;

  const idItems = [plan.identification.primaryDocument, ...plan.identification.alternativeDocuments]
    .map((d) => `<li>${escapeHtml(d.label)}</li>`)
    .join('');

  const checklistItems = plan.checklist
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3346_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  h1, h2 { color: #0f172a; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 16px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3346_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE)}</div>
  <h2>Polling-Day Checklist</h2>
  <ol>${checklistItems}</ol>
  <h2>Verified Polling-Station Information &amp; Queue Status</h2>
  <ul>${stationItems}</ul>
  <h2>Accepted Photo ID Documents (EPIC + 12 Alternatives)</h2>
  <ul>${idItems}</ul>
  <h2>Official ECI Helplines</h2>
  <table>
    <thead><tr><th>Channel</th><th>Number</th><th>Purpose</th></tr></thead>
    <tbody>${helplineRows}</tbody>
  </table>
  <h2>Official ECI Portals</h2>
  <ul>${linkItems}</ul>
</body>
</html>`;
}

/**
 * Unified entry point returning the complete Polling Day Voter Assistance Guide overview.
 */
export function getPollingDayVoterAssistanceOverview(options = {}) {
  const plan = buildPollingDayReadinessPlan(options);
  return {
    metadata: ISSUE_3346_METADATA,
    disclaimer: NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE,
    privacyNotice: PRIVACY_MINIMIZATION_NOTICE,
    liveQueueDefaultLabel: LIVE_QUEUE_UNAVAILABLE_LABEL,
    ...plan,
  };
}

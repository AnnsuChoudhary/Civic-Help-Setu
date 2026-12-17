/**
 * issue3345ElectionMccCitizenGuideService.js
 *
 * Issue #3345: Election Model Code of Conduct Citizen Reference and Reporting Guide.
 *
 * Practical, strictly non-partisan citizen reference explaining:
 * 1. What the Model Code of Conduct (MCC) is, its applicability period, and
 *    current ECI instructions & election-specific notices.
 * 2. Common prohibited conduct across ECI MCC chapters (general conduct,
 *    meetings/processions/defacement, polling day, party in power, 48-hour
 *    silence period, and manifestos).
 * 3. The legal distinction between MCC guidelines and statutory offences
 *    (Representation of the People Act, 1951; Bharatiya Nyaya Sanhita, 2023
 *    Chapter IX Secs. 169-177 & Sec. 223; Defacement/Noise statutes).
 * 4. Official cVIGIL / ECI / SEC / 1950 / 112 reporting channels and safe
 *    evidence-capture guidance.
 *
 * Mandatory guardrails:
 * - Never host unmoderated accusations, public allegation boards, or
 *   unverified candidate/party accusation lists.
 * - Never collect, store, or expose complainant identities or sensitive PII.
 * - Never submit or forward complaints on behalf of citizens; direct them to
 *   verified HTTPS `.gov.in` / `.nic.in` official channels.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3345_METADATA = Object.freeze({
  issueNumber: 3345,
  title: 'Election Model Code of Conduct Citizen Reference and Reporting Guide',
  domain: 'elections-mcc-citizen-reference',
  statutoryBasis:
    'Constitution of India (Articles 324, 243K, 243ZA); ECI Manual on Model Code of Conduct (Chapters I-VIII); Representation of the People Act, 1951 (Secs. 123, 125, 126, 127, 127A, 128, 130, 133, 135A); Bharatiya Nyaya Sanhita, 2023 (Secs. 169-177, 223); Prevention of Damage to Public Property Act, 1984',
  lastVerified: '2026-12-17',
  nonPartisan: true,
  hostsUnmoderatedAccusations: false,
  exposesComplainantIdentities: false,
  submitsOfficialComplaints: false,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NON_ACCUSATION_AND_PRIVACY_NOTICE =
  'NON-ACCUSATION & COMPLAINANT PRIVACY GUARANTEE: This reference guide provides neutral civic information only. It never hosts unmoderated accusations, never publishes allegations against named candidates or parties, and never collects, stores, or exposes complainant identities or personal contact details. Submit complaints directly through official ECI cVIGIL, NGSP, State CEO/SEC, or 112 channels.';

export const PRIVACY_MINIMIZATION_NOTICE =
  'Privacy-by-Default: Do not enter complainant names, witness names, Aadhaar, PAN, phone numbers, emails, home addresses, EPIC numbers, OTPs, or unverified accusations here. Use cVIGIL anonymous reporting when appropriate and keep personal notes strictly offline.';

export const ELECTION_TYPES = Object.freeze({
  LOK_SABHA_GENERAL: 'lok_sabha_general',
  STATE_ASSEMBLY_GENERAL: 'state_assembly_general',
  BYE_ELECTION: 'bye_election',
  LOCAL_BODY_PANCHAYAT_MUNICIPAL: 'local_body_panchayat_municipal',
});

export const MCC_STATUSES = Object.freeze({
  ACTIVE_MCC: 'ACTIVE_MCC',
  SILENCE_PERIOD_48H: 'SILENCE_PERIOD_48H',
  CONCLUDED: 'CONCLUDED',
  SCHEDULE_NOT_ANNOUNCED: 'SCHEDULE_NOT_ANNOUNCED',
});

export const ENFORCEMENT_CATEGORIES = Object.freeze({
  MCC_ADMINISTRATIVE_ONLY: 'MCC_ADMINISTRATIVE_ONLY',
  BOTH_MCC_AND_STATUTORY: 'BOTH_MCC_AND_STATUTORY',
  STATUTORY_CRIMINAL_PRIORITY: 'STATUTORY_CRIMINAL_PRIORITY',
});

export const PROHIBITED_IDENTITY_FIELDS = Object.freeze([
  'complainantName',
  'reporterName',
  'whistleblowerName',
  'witnessName',
  'informantName',
  'aadhaar',
  'pan',
  'phone',
  'mobile',
  'email',
  'homeAddress',
  'residenceAddress',
  'epicNumber',
  'voterId',
  'ipAddress',
  'deviceId',
  'password',
  'otp',
  'bankAccount',
  'ifsc',
  'biometric',
  'exposeComplainant',
]);

export const PROHIBITED_UNMODERATED_ACCUSATION_FIELDS = Object.freeze([
  'accusedPerson',
  'accusedCandidate',
  'accusedParty',
  'targetCandidate',
  'publicAccusation',
  'unmoderatedAccusation',
  'unverifiedAllegation',
  'defamationText',
  'publicFeedPost',
  'communityWallEntry',
  'nameAndShame',
  'publishAccusation',
  'allegationWall',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Aadhaar-like 12-digit number
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN-like identifier
  /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // email address
]);

const ACCUSATION_TEXT_PATTERNS = Object.freeze([
  /\b(?:expose|shame|boycott)\s+(?:candidate|party|leader|mla|mp)\b/i,
  /\bpost\s+publicly\s+against\b/i,
  /\bpublish\s+unverified\s+allegation\b/i,
]);

/**
 * Current ECI & SEC MCC instructions and official reporting links.
 * Strictly HTTPS `.gov.in` or `.nic.in`.
 */
export const OFFICIAL_MCC_REPORTING_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'eci-cvigil-portal',
    name: 'cVIGIL (Vigilant Citizen) App & Portal',
    authority: 'Election Commission of India (ECI)',
    channelType: 'live_mcc_reporting_app',
    url: 'https://cvigil.eci.gov.in',
    contactNumber: '1950',
    responseWindow: '100-minute District Control Room / Flying Squad (FST) action framework during active MCC',
    supportsAnonymousReporting: true,
    activeScope: 'Active during notified ECI election periods from announcement of schedule until completion of election process.',
    purpose:
      'Report real-time MCC and expenditure violations using live, geo-tagged, time-stamped in-app photo, audio, or short video (up to 2 minutes).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-voters-ngsp-portal',
    name: "ECI Voters' Service Portal & National Grievance Service Portal (NGSP)",
    authority: 'Election Commission of India (ECI)',
    channelType: 'written_grievance_portal',
    url: 'https://voters.eci.gov.in',
    contactNumber: '1950',
    responseWindow: 'Tracked via unique NGSP reference number',
    supportsAnonymousReporting: false,
    activeScope: 'Year-round electoral services and election-period written complaints.',
    purpose:
      'Submit structured election or booth-level complaints, attach supporting records where permitted, and track grievance status online.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-mcc-manual-portal',
    name: 'Election Commission of India — Model Code of Conduct & Instructions',
    authority: 'Election Commission of India (ECI)',
    channelType: 'official_instructions_portal',
    url: 'https://www.eci.gov.in',
    contactNumber: '1950',
    responseWindow: 'Official circulars, election schedules, and MCC manuals',
    supportsAnonymousReporting: true,
    activeScope: 'Authoritative source for current ECI MCC instructions, press notes, and State CEO links.',
    purpose:
      'Verify current election-specific press notes, silence-period notifications, MCMC rules, and State/District CEO contacts.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state-ceo-delhi-reference',
    name: 'State / UT Chief Electoral Officer (CEO) Portal (Example: CEO Delhi)',
    authority: 'Chief Electoral Officer (CEO), State/UT',
    channelType: 'state_ceo_portal',
    url: 'https://ceodelhi.gov.in',
    contactNumber: '1950',
    responseWindow: 'State/District DEO & Returning Officer coordination',
    supportsAnonymousReporting: false,
    activeScope: 'Lok Sabha, Vidhan Sabha, and ECI-conducted bye-elections in the State/UT (find your State CEO via eci.gov.in).',
    purpose:
      'Access state-specific ECI notices, District Election Officer (DEO) / Returning Officer (RO) contacts, and local MCMC orders.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state-sec-local-body-reference',
    name: 'State Election Commission (SEC) Portal — Local Body MCC (Example: SEC Maharashtra)',
    authority: 'State Election Commission (SEC)',
    channelType: 'local_body_sec_portal',
    url: 'https://mahasec.maharashtra.gov.in',
    contactNumber: 'State SEC Helpline / District Collector',
    responseWindow: 'Governed by State Panchayat / Municipal election rules',
    supportsAnonymousReporting: false,
    activeScope: 'Municipal Corporation, Municipal Council, Nagar Panchayat, Zilla Parishad, and Gram Panchayat elections (Articles 243K & 243ZA).',
    purpose:
      'Report or verify Model Code of Conduct notices for local-body elections, which are administered by the State Election Commission rather than ECI.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'emergency-112-erss',
    name: 'Emergency Response Support System (112 India)',
    authority: 'Ministry of Home Affairs / State Police',
    channelType: 'emergency_law_and_order',
    url: 'https://112.gov.in',
    contactNumber: '112',
    responseWindow: 'Immediate police/emergency dispatch',
    supportsAnonymousReporting: false,
    activeScope: '24x7 nationwide emergency response for booth capturing, violence, intimidation, bribery in progress, or weapons.',
    purpose:
      'Immediate law-and-order intervention when personal safety is at risk or a cognizable criminal offence is occurring.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'national-cybercrime-1930',
    name: 'National Cyber Crime Reporting Portal (1930)',
    authority: 'Indian Cyber Crime Coordination Centre (I4C), MHA',
    channelType: 'cyber_offence_portal',
    url: 'https://cybercrime.gov.in',
    contactNumber: '1930',
    responseWindow: 'Cyber-police complaint registration alongside ECI/MCMC notice',
    supportsAnonymousReporting: true,
    activeScope: 'Deepfakes, impersonation accounts, malicious election cyber-fraud, or illegal digital threats.',
    purpose:
      'Report criminal cyber impersonation, synthetic media fraud, or online intimidation alongside alerting ECI/DEO authorities.',
    lastVerified: '2026-12-17',
  }),
]);

/**
 * Sample election-specific notices showing current ECI instruction patterns.
 * All URLs strictly `.gov.in` / `.nic.in`.
 */
export const SAMPLE_ELECTION_SPECIFIC_NOTICES = Object.freeze([
  Object.freeze({
    noticeId: 'ECI-MCC-INST-2026-GENERAL',
    title: 'ECI Manual on Model Code of Conduct & Digital/Social Media Guidelines',
    authority: 'Election Commission of India (ECI)',
    electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
    jurisdictionCode: 'NATIONAL',
    status: MCC_STATUSES.ACTIVE_MCC,
    effectiveFrom: '2026-12-01',
    effectiveUntil: '2026-12-30',
    keyDirectives: Object.freeze([
      'MCC applies immediately upon press announcement of election schedule until completion of the election process.',
      'Political advertisements on electronic and social media require MCMC pre-certification; synthetic/AI-generated misleading media impersonating candidates or officials is prohibited.',
      'Public funds, official vehicles, guest houses, and government portals must not carry partisan promotional content during MCC.',
    ]),
    officialSourceUrl: 'https://www.eci.gov.in',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    noticeId: 'ECI-SILENCE-48H-SEC126',
    title: '48-Hour Silence Period Enforcement Notice (Section 126 RP Act, 1951)',
    authority: 'Election Commission of India / District Election Officer',
    electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
    jurisdictionCode: 'STATE_BOUND',
    status: MCC_STATUSES.SILENCE_PERIOD_48H,
    effectiveFrom: '2026-12-15',
    effectiveUntil: '2026-12-17',
    keyDirectives: Object.freeze([
      'During the 48 hours ending with the hour fixed for conclusion of poll, public meetings, processions, and electronic/cinematograph campaign displays are prohibited.',
      'Exit polls are prohibited from the start of polling in the first phase until 30 minutes after close of the final phase (Section 126A RP Act, 1951).',
      'Non-local political functionaries who are not electors of the constituency must leave the constituency once the silence period begins.',
    ]),
    officialSourceUrl: 'https://www.eci.gov.in',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    noticeId: 'ECI-BYE-ELECTION-SCOPE-NOTICE',
    title: 'Bye-Election MCC Geographical Applicability Instruction',
    authority: 'Election Commission of India (ECI)',
    electionType: ELECTION_TYPES.BYE_ELECTION,
    jurisdictionCode: 'CONSTITUENCY_OR_DISTRICT',
    status: MCC_STATUSES.ACTIVE_MCC,
    effectiveFrom: '2026-12-05',
    effectiveUntil: '2026-12-22',
    keyDirectives: Object.freeze([
      'If a bye-election constituency lies in a State capital, metropolitan city, or municipal corporation area, MCC applies to that constituency only.',
      'In all other bye-elections, MCC applies across the entire district(s) in which the constituency falls.',
    ]),
    officialSourceUrl: 'https://www.eci.gov.in',
    lastVerifiedAt: '2026-12-17',
  }),
]);

/**
 * MCC Applicability rules across ECI & SEC elections.
 */
export const MCC_APPLICABILITY_RULES = Object.freeze({
  [ELECTION_TYPES.LOK_SABHA_GENERAL]: Object.freeze({
    electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
    authority: 'Election Commission of India (ECI)',
    constitutionalBasis: 'Article 324 of the Constitution of India',
    startsAt: 'Immediate upon ECI press announcement of the General Election schedule.',
    endsAt: 'Upon completion of the election process (declaration of results).',
    geographicalScope: 'Entire territory of India.',
    cvigilActive: true,
  }),
  [ELECTION_TYPES.STATE_ASSEMBLY_GENERAL]: Object.freeze({
    electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
    authority: 'Election Commission of India (ECI)',
    constitutionalBasis: 'Article 324 of the Constitution of India',
    startsAt: 'Immediate upon ECI press announcement of the State Assembly election schedule.',
    endsAt: 'Upon completion of the election process in the State/UT.',
    geographicalScope: 'Entire State or Union Territory going to polls (plus Central Government restrictions specific to that State).',
    cvigilActive: true,
  }),
  [ELECTION_TYPES.BYE_ELECTION]: Object.freeze({
    electionType: ELECTION_TYPES.BYE_ELECTION,
    authority: 'Election Commission of India (ECI)',
    constitutionalBasis: 'Article 324 of the Constitution of India & ECI Bye-Election MCC Instructions',
    startsAt: 'Immediate upon ECI press announcement of the bye-election schedule.',
    endsAt: 'Upon completion of the bye-election process.',
    geographicalScope:
      'Constituency only if within a State capital, metropolitan city, or municipal corporation; otherwise the entire district(s) covering the constituency.',
    cvigilActive: true,
  }),
  [ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL]: Object.freeze({
    electionType: ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL,
    authority: 'Concerned State Election Commission (SEC)',
    constitutionalBasis: 'Articles 243K (Panchayats) & 243ZA (Municipalities)',
    startsAt: 'As notified by the concerned State Election Commission upon announcement of local-body polls.',
    endsAt: 'Upon completion/declaration of local-body election results per SEC notification.',
    geographicalScope: 'Local-body / ward / district area notified by the State Election Commission (not ECI).',
    cvigilActive: false,
  }),
});

/**
 * Common prohibited conduct under the ECI Model Code of Conduct (Chapters I-VIII).
 */
export const MCC_PROHIBITED_CONDUCT_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'general-conduct-communal-and-personal-attacks',
    mccChapter: 'Chapter I — General Conduct',
    title: 'Communal/Caste Appeals, Unverified Allegations & Places of Worship',
    prohibitedActs: Object.freeze([
      'Appealing to caste, communal, or religious feelings to secure votes.',
      'Using temples, mosques, churches, gurdwaras, or other places of worship as forums for election propaganda.',
      'Criticism of other parties/candidates based on unverified allegations, distortion, or aspects of private life unrelated to public activities.',
      'Bribing voters, intimidating electors, impersonating voters, or canvassing within 100 meters of a polling station.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
    statutoryOverlay:
      'Representation of the People Act, 1951 (Secs. 123(1), 123(2), 123(3), 125, 130); Bharatiya Nyaya Sanhita, 2023 (Secs. 170, 171, 172, 175).',
    recommendedChannelId: 'eci-cvigil-portal',
  }),
  Object.freeze({
    id: 'meetings-processions-loudspeakers-defacement',
    mccChapter: 'Chapters II & III — Meetings, Processions & Defacement',
    title: 'Unpermitted Rallies, Loudspeaker Hours & Property Defacement',
    prohibitedActs: Object.freeze([
      'Holding public meetings or processions without prior written permission from local police/competent authority or obstructing another party’s meeting.',
      'Using loudspeakers beyond permitted hours (generally prohibited between 10:00 PM and 6:00 AM under Noise Pollution Rules and Supreme Court directives).',
      'Pasting posters, flags, banners, or writing slogans on private property without written owner consent, or defacing public buildings/poles in violation of state defacement laws.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
    statutoryOverlay:
      'BNS Sec. 223 (disobedience to public servant order); Sec. 127 RP Act, 1951; Prevention of Damage to Public Property Act, 1984 / State Defacement Acts; Noise Pollution (Regulation and Control) Rules, 2000.',
    recommendedChannelId: 'eci-cvigil-portal',
  }),
  Object.freeze({
    id: 'polling-day-and-booth-perimeter',
    mccChapter: 'Chapters IV & V — Polling Day & Polling Booths',
    title: '100m Canvassing, Illegal Voter Conveyance & Booth Disruption',
    prohibitedActs: Object.freeze([
      'Canvassing, displaying party symbols/posters, or using megaphones within 100 meters of a polling station.',
      'Establishing candidate booths within 200 meters or issuing voter slips carrying party symbols, candidate names, or slogans (only plain white slips are permitted outside 200m).',
      'Hiring or providing free vehicles/conveyance to transport voters to or from polling stations.',
      'Entering polling booths without valid ECI pass, photographing inside the voting compartment, or distributing liquor/food/money on polling day.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
    statutoryOverlay:
      'RP Act, 1951 (Secs. 123(5), 128, 130, 133, 135A, 135C dry-day liquor ban); BNS Secs. 170, 171, 172.',
    recommendedChannelId: 'eci-cvigil-portal',
  }),
  Object.freeze({
    id: 'party-in-power-official-machinery',
    mccChapter: 'Chapter VII — Party in Power',
    title: 'Misuse of Official Machinery, Public Funds & New Announcements',
    prohibitedActs: Object.freeze([
      'Combining official visits with electioneering or using government vehicles, aircraft, rest houses, or official staff for campaign work.',
      'Issuing advertisements at the cost of the public exchequer highlighting government achievements during MCC.',
      'Announcing new financial grants, laying foundation stones, promising new projects/roads/drinking-water schemes, or making ad-hoc appointments that influence voters.',
      'Retaining political leaders’ photographs or partisan messaging on government websites, hoardings, or welfare portals during MCC.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.MCC_ADMINISTRATIVE_ONLY,
    statutoryOverlay:
      'Primarily enforced by ECI under Article 324 (removal/compliance directions, show-cause notices, officer transfers); if public funds are criminally misappropriated or official orders breached, statutory/disciplinary laws also trigger.',
    recommendedChannelId: 'eci-voters-ngsp-portal',
  }),
  Object.freeze({
    id: 'silence-period-paid-news-and-digital-media',
    mccChapter: 'Chapter I / ECI Media & 48-Hour Silence Instructions',
    title: '48-Hour Silence Violations, Uncertified Ads & Paid News / Deepfakes',
    prohibitedActs: Object.freeze([
      'Holding public meetings, rallies, or broadcasting/displaying election matter on TV, cable, radio, or digital media during the 48-hour silence period ending at close of poll.',
      'Publishing paid political advertisements on electronic/social media without MCMC (Media Certification and Monitoring Committee) pre-certification, or publishing print ads in the last 48 hours without MCMC pre-certification.',
      'Publishing "paid news" disguised as editorial coverage, or circulating unlabelled AI/deepfake synthetic audio/video impersonating candidates or election officials.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
    statutoryOverlay:
      'RP Act, 1951 (Secs. 126, 126A exit-poll ban, 127A pamphlet printer/publisher disclosure); IT Rules & BNS impersonation/forgery provisions.',
    recommendedChannelId: 'eci-cvigil-portal',
  }),
  Object.freeze({
    id: 'election-manifestos',
    mccChapter: 'Chapter VIII — Guidelines on Election Manifestos',
    title: 'Manifesto Standards & Constitutional/Free-Poll Safeguards',
    prohibitedActs: Object.freeze([
      'Including manifesto promises repugnant to the ideals and principles enshrined in the Constitution of India.',
      'Making promises that exert undue influence or vitiate the purity of the election process without transparently stating rationale and broad ways/means of meeting financial requirements.',
      'Releasing manifestos during the prohibited 48-hour silence period under Section 126 RP Act, 1951.',
    ]),
    enforcementCategory: ENFORCEMENT_CATEGORIES.MCC_ADMINISTRATIVE_ONLY,
    statutoryOverlay:
      'Regulated under ECI Manifesto Guidelines (Part VIII MCC) pursuant to Supreme Court directions; releasing during the 48-hour window triggers Section 126 RP Act, 1951.',
    recommendedChannelId: 'eci-voters-ngsp-portal',
  }),
]);

/**
 * Explicit explanation of the difference between MCC guidelines and statutory offences.
 */
export const MCC_VS_STATUTORY_COMPARISON = Object.freeze({
  summary:
    'The Model Code of Conduct (MCC) is a consensus-based ethical and administrative code enforced by the Election Commission of India under Article 324, whereas statutory offences are legally enacted crimes or corrupt practices under the Representation of the People Act, 1951, Bharatiya Nyaya Sanhita (BNS), 2023, and allied laws carrying criminal prosecution or election disqualification.',
  dimensions: Object.freeze([
    Object.freeze({
      dimension: 'Legal Source',
      mcc: 'ECI instructions evolved by consensus of political parties and enforced under Article 324 of the Constitution (or Articles 243K/243ZA by SECs for local bodies).',
      statutoryOffence:
        'Acts of Parliament / State Legislatures: Representation of the People Act, 1951; Bharatiya Nyaya Sanhita, 2023 (Chapter IX Secs. 169-177 & Sec. 223); Prevention of Damage to Public Property Act, 1984.',
    }),
    Object.freeze({
      dimension: 'When It Applies',
      mcc: 'Only during the active MCC window (from announcement of election schedule until completion of the election process).',
      statutoryOffence:
        'Applicable whenever statutory preconditions are met (many BNS/defacement/bribery/Sec. 126 rules have fixed statutory triggers and continue through prosecution even after elections end).',
    }),
    Object.freeze({
      dimension: 'Enforcement Authority',
      mcc: 'ECI, Chief Electoral Officer (CEO), District Election Officer (DEO), Returning Officer (RO), Flying Squads (FST), Static Surveillance Teams (SST), and Observers.',
      statutoryOffence:
        'Police (FIR/investigation), Executive/Judicial Magistrates, Criminal Courts, and High Courts (Election Petitions under Sec. 80/100/123 RP Act).',
    }),
    Object.freeze({
      dimension: 'Consequences & Penalties',
      mcc: 'Show-cause notices, reprimand/censure, removal of hoardings/content, temporary ban on campaigning, transfer/disciplinary recommendation for officials, or direction to register an FIR.',
      statutoryOffence:
        'Arrest (where cognizable), criminal trial, imprisonment (e.g., up to 1-2 years depending on section), statutory fines, election annulment, and disqualification for up to 6 years.',
    }),
  ]),
  conductOverlapExamples: Object.freeze([
    Object.freeze({
      id: 'new-govt-scheme-announcement',
      conduct: 'Announcing a new government grant or laying a foundation stone after MCC starts',
      classification: ENFORCEMENT_CATEGORIES.MCC_ADMINISTRATIVE_ONLY,
      mccRule: 'Chapter VII (Party in Power)',
      statutoryProvisions: Object.freeze([]),
      outcome: 'ECI administrative halt/withdrawal order and show-cause notice (no automatic criminal FIR unless public funds are unlawfully diverted).',
    }),
    Object.freeze({
      id: 'cash-liquor-gift-distribution',
      conduct: 'Distributing cash, liquor, or free gifts to induce voters',
      classification: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
      mccRule: 'Chapter I (General Conduct — Bribery)',
      statutoryProvisions: Object.freeze([
        'Section 123(1), Representation of the People Act, 1951 (Corrupt Practice)',
        'Sections 170 & 173, Bharatiya Nyaya Sanhita, 2023 (Bribery — up to 1 year imprisonment and/or fine)',
        'Section 135C RP Act, 1951 (Liquor sale/distribution ban)',
      ]),
      outcome: 'Flying Squad (FST) seizure + ECI MCC action + Police FIR and criminal prosecution.',
    }),
    Object.freeze({
      id: 'hate-communal-speech',
      conduct: 'Appealing to religion/caste or promoting enmity between communities in campaign speech',
      classification: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
      mccRule: 'Chapter I (General Conduct — Communal Harmony)',
      statutoryProvisions: Object.freeze([
        'Sections 123(3), 123(3A) & 125, Representation of the People Act, 1951',
        'Section 196 & Chapter IX, Bharatiya Nyaya Sanhita, 2023',
      ]),
      outcome: 'ECI campaign censure/ban + Police FIR and potential election disqualification.',
    }),
    Object.freeze({
      id: 'silence-period-campaigning',
      conduct: 'Holding public rallies or electronic campaign ads within 48 hours of close of poll',
      classification: ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
      mccRule: 'ECI 48-Hour Silence Period Instructions',
      statutoryProvisions: Object.freeze([
        'Section 126, Representation of the People Act, 1951 (up to 2 years imprisonment, fine, or both)',
        'Section 223, Bharatiya Nyaya Sanhita, 2023 (if prohibitory order under Sec. 163 BNSS is breached)',
      ]),
      outcome: 'Immediate halt by RO/Police + FIR under Section 126 RP Act / Section 223 BNS.',
    }),
    Object.freeze({
      id: 'voter-intimidation-booth-capturing',
      conduct: 'Threatening voters, obstructing access to booth, or booth capturing',
      classification: ENFORCEMENT_CATEGORIES.STATUTORY_CRIMINAL_PRIORITY,
      mccRule: 'Chapters I & IV (General & Polling Day Conduct)',
      statutoryProvisions: Object.freeze([
        'Section 135A, Representation of the People Act, 1951 (Booth capturing)',
        'Sections 171 & 174, Bharatiya Nyaya Sanhita, 2023 (Undue influence)',
      ]),
      outcome: 'Call 112 immediately for police intervention alongside cVIGIL/Presiding Officer escalation.',
    }),
  ]),
});

/**
 * Safe evidence capture and identity-protection guidance for citizens.
 */
export const SAFE_EVIDENCE_GUIDANCE = Object.freeze({
  corePrinciples: Object.freeze([
    Object.freeze({
      id: 'personal-safety-first',
      title: 'Personal Safety Before Recording',
      guidance:
        'Never confront crowds, armed individuals, or intoxicated groups to capture footage. If there is intimidation, violence, or imminent danger, move to safety and dial 112 immediately.',
    }),
    Object.freeze({
      id: 'cvigil-live-capture',
      title: 'Use cVIGIL Live In-App Capture (Not Gallery Uploads)',
      guidance:
        'cVIGIL accepts live photo, audio, or short video (up to 2 minutes) captured directly inside the app with GPS location and timestamp enabled. Pre-recorded gallery files are disabled by ECI to prevent manipulation.',
    }),
    Object.freeze({
      id: 'objective-factual-notes',
      title: 'Record Objective, Verifiable Facts Only',
      guidance:
        'Note date, exact time, nearest landmark/ward/booth number (from outside the 100m perimeter), vehicle number or loudspeaker location. Avoid guesswork, unverified rumours, or defamatory labels.',
    }),
    Object.freeze({
      id: 'booth-secrecy-and-device-rules',
      title: 'Respect the 100m Perimeter & Voting Compartment Secrecy',
      guidance:
        'Mobile phones and cameras are prohibited inside the polling station / voting compartment (Section 128 RP Act, 1951). Report booth-interior issues verbally to the Presiding Officer, Sector Magistrate, or Helpline 1950.',
    }),
    Object.freeze({
      id: 'identity-and-no-public-doxxing',
      title: 'Protect Your Identity & Never Publish Unmoderated Accusations',
      guidance:
        'Use cVIGIL’s anonymous reporting option if safety is a concern. Do not post raw videos, unverified allegations, or bystander/minor faces on public social media or unmoderated community boards.',
    }),
  ]),
  doChecklist: Object.freeze([
    'Verify that MCC is currently active in your constituency/state via https://www.eci.gov.in (or State SEC for local bodies).',
    'Enable device GPS/location only while submitting live evidence inside the official cVIGIL app.',
    'Capture clear context (e.g., unpermitted loudspeaker, hoarding without printer/publisher line under Sec. 127A RP Act, or public vehicle misuse) from a safe public distance.',
    'Note the cVIGIL / NGSP acknowledgement ID offline for personal follow-up without sharing personal contact data publicly.',
  ]),
  dontChecklist: Object.freeze([
    'Do NOT take photos or videos inside a polling booth or voting compartment.',
    'Do NOT alter, splice, or upload staged/old clips.',
    'Do NOT publish unverified accusations or expose complainant/witness identities on public websites or forums.',
    'Do NOT chase vehicles or confront suspected offenders personally.',
  ]),
});

/**
 * Validates that an official source URL uses HTTPS and belongs to `.gov.in` or `.nic.in`.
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
 * Validates an ISO-8601 calendar date (`YYYY-MM-DD`) and confirms it is a real calendar date.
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
 * Evaluates freshness of an official notice/source within a 90-day verification window.
 */
export function evaluateSourceFreshness(
  lastVerifiedAt,
  referenceDate = ISSUE_3345_METADATA.lastVerified,
) {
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

function isProhibitedIdentityKey(key) {
  const normalized = String(key).toLowerCase();
  return PROHIBITED_IDENTITY_FIELDS.some((field) =>
    normalized.includes(field.toLowerCase()),
  );
}

function isProhibitedAccusationKey(key) {
  const normalized = String(key).toLowerCase();
  return PROHIBITED_UNMODERATED_ACCUSATION_FIELDS.some((field) =>
    normalized.includes(field.toLowerCase()),
  );
}

function containsSensitivePiiPattern(text) {
  if (typeof text !== 'string') return false;
  return SENSITIVE_TEXT_PATTERNS.some((pattern) => pattern.test(text));
}

function containsUnmoderatedAccusationPattern(text) {
  if (typeof text !== 'string') return false;
  return ACCUSATION_TEXT_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Enforces the mandatory guardrail: never host unmoderated accusations and never
 * collect or expose complainant identities or sensitive PII.
 */
export function enforceAntiAccusationAndComplainantPrivacy(
  payload = {},
  { rejectOnViolation = false } = {},
) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null plain object.');
  }

  const sanitized = {};
  const blockedIdentityFields = [];
  const blockedAccusationFields = [];

  for (const [key, rawValue] of Object.entries(payload)) {
    if (isProhibitedIdentityKey(key)) {
      blockedIdentityFields.push(key);
      continue;
    }
    if (isProhibitedAccusationKey(key)) {
      blockedAccusationFields.push(key);
      continue;
    }

    if (typeof rawValue === 'string') {
      if (containsUnmoderatedAccusationPattern(rawValue)) {
        blockedAccusationFields.push(key);
        continue;
      }
      if (containsSensitivePiiPattern(rawValue)) {
        blockedIdentityFields.push(key);
        continue;
      }
      sanitized[key] = rawValue.trim();
    } else if (Array.isArray(rawValue)) {
      const safeItems = [];
      for (const item of rawValue) {
        if (typeof item === 'string' && containsUnmoderatedAccusationPattern(item)) {
          blockedAccusationFields.push(key);
        } else if (typeof item === 'string' && containsSensitivePiiPattern(item)) {
          blockedIdentityFields.push(key);
        } else {
          safeItems.push(typeof item === 'string' ? item.trim() : item);
        }
      }
      sanitized[key] = safeItems;
    } else {
      sanitized[key] = rawValue;
    }
  }

  const hasViolation =
    blockedIdentityFields.length > 0 || blockedAccusationFields.length > 0;

  if (rejectOnViolation && blockedAccusationFields.length > 0) {
    throw new Error(
      `Moderation guardrail violation: unmoderated accusations or named candidate/party allegation feeds are prohibited (${blockedAccusationFields.join(', ')}).`,
    );
  }

  if (rejectOnViolation && blockedIdentityFields.length > 0) {
    throw new Error(
      `Privacy guardrail violation: complainant identities and sensitive PII must not be stored or exposed (${blockedIdentityFields.join(', ')}).`,
    );
  }

  return {
    sanitized,
    blockedIdentityFields: [...new Set(blockedIdentityFields)],
    blockedAccusationFields: [...new Set(blockedAccusationFields)],
    hasViolation,
    compliant: !hasViolation,
    hostsUnmoderatedAccusations: false,
    exposesComplainantIdentities: false,
  };
}

/**
 * Validates an election-specific official notice (HTTPS `.gov.in`/`.nic.in`,
 * valid ISO dates, fresh verification timestamp, non-accusation compliance).
 */
export function validateElectionSpecificNotice(
  notice = {},
  referenceDate = ISSUE_3345_METADATA.lastVerified,
) {
  const errors = [];
  if (!notice || typeof notice !== 'object' || Array.isArray(notice)) {
    return {
      isValid: false,
      errors: ['Notice record must be a plain object.'],
      freshness: { status: 'INVALID', isFresh: false, ageDays: null },
    };
  }

  const privacyCheck = enforceAntiAccusationAndComplainantPrivacy(notice, {
    rejectOnViolation: false,
  });
  if (privacyCheck.hasViolation) {
    errors.push(
      'Notice must not contain complainant identities or unmoderated accusations.',
    );
  }

  if (!notice.noticeId || String(notice.noticeId).trim().length < 3) {
    errors.push('noticeId is required.');
  }
  if (!notice.title || String(notice.title).trim().length < 4) {
    errors.push('title is required.');
  }
  if (!validateOfficialSourceUrl(notice.officialSourceUrl)) {
    errors.push('officialSourceUrl must be a valid https://*.gov.in or https://*.nic.in URL.');
  }
  if (!isValidIsoDate(notice.effectiveFrom)) {
    errors.push('effectiveFrom must be a valid YYYY-MM-DD calendar date.');
  }
  if (notice.effectiveUntil && !isValidIsoDate(notice.effectiveUntil)) {
    errors.push('effectiveUntil must be a valid YYYY-MM-DD calendar date when provided.');
  }
  if (
    isValidIsoDate(notice.effectiveFrom) &&
    isValidIsoDate(notice.effectiveUntil) &&
    notice.effectiveUntil < notice.effectiveFrom
  ) {
    errors.push('effectiveUntil cannot precede effectiveFrom.');
  }

  const freshness = evaluateSourceFreshness(notice.lastVerifiedAt, referenceDate);
  if (!freshness.isFresh) {
    errors.push('lastVerifiedAt must be within the 90-day freshness window.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    freshness,
  };
}

/**
 * Returns verified, fresh election-specific notices optionally filtered by electionType.
 */
export function getActiveElectionNotices({
  notices = SAMPLE_ELECTION_SPECIFIC_NOTICES,
  electionType = null,
  referenceDate = ISSUE_3345_METADATA.lastVerified,
} = {}) {
  const inputList = Array.isArray(notices) ? notices : [];
  const normalizedType = electionType ? String(electionType).trim().toLowerCase() : null;

  const validNotices = [];
  let excludedInvalidCount = 0;

  for (const notice of inputList) {
    const validation = validateElectionSpecificNotice(notice, referenceDate);
    if (!validation.isValid) {
      excludedInvalidCount += 1;
      continue;
    }
    if (normalizedType && notice.electionType !== normalizedType) {
      continue;
    }
    validNotices.push({
      ...notice,
      freshnessStatus: validation.freshness.status,
      isFresh: validation.freshness.isFresh,
    });
  }

  return {
    notices: validNotices,
    totalValidNotices: validNotices.length,
    excludedInvalidCount,
  };
}

/**
 * Evaluates MCC applicability period, geographical scope, and cVIGIL readiness
 * based on election type and schedule status.
 */
export function evaluateMccApplicability({
  electionType = ELECTION_TYPES.LOK_SABHA_GENERAL,
  electionScheduleAnnounced = true,
  electionProcessCompleted = false,
  isMetropolitanOrCapitalOrMunicipalCorp = false,
  hoursToPollClose = null,
} = {}) {
  const normalizedType = String(electionType || '').trim().toLowerCase();
  const baseRule = MCC_APPLICABILITY_RULES[normalizedType];

  if (!baseRule) {
    throw new Error(`Unsupported electionType: ${electionType}`);
  }

  let mccStatus = MCC_STATUSES.SCHEDULE_NOT_ANNOUNCED;
  let isMccActive = false;

  if (electionScheduleAnnounced && !electionProcessCompleted) {
    isMccActive = true;
    mccStatus =
      typeof hoursToPollClose === 'number' &&
      hoursToPollClose >= 0 &&
      hoursToPollClose <= 48
        ? MCC_STATUSES.SILENCE_PERIOD_48H
        : MCC_STATUSES.ACTIVE_MCC;
  } else if (electionProcessCompleted) {
    mccStatus = MCC_STATUSES.CONCLUDED;
  }

  let resolvedScope = baseRule.geographicalScope;
  if (normalizedType === ELECTION_TYPES.BYE_ELECTION) {
    resolvedScope = isMetropolitanOrCapitalOrMunicipalCorp
      ? 'Specific bye-election constituency only (State capital / metropolitan city / municipal corporation area).'
      : 'Entire district(s) in which the bye-election constituency is situated.';
  }

  const isLocalBodySec = normalizedType === ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL;

  return {
    electionType: normalizedType,
    authority: baseRule.authority,
    constitutionalBasis: baseRule.constitutionalBasis,
    mccStatus,
    isMccActive,
    inSilencePeriod48h: mccStatus === MCC_STATUSES.SILENCE_PERIOD_48H,
    startsAt: baseRule.startsAt,
    endsAt: baseRule.endsAt,
    geographicalScope: resolvedScope,
    cvigilAvailable: isMccActive && baseRule.cvigilActive && !isLocalBodySec,
    jurisdictionNote: isLocalBodySec
      ? 'Local-body (Panchayat/Municipal) elections are conducted by the State Election Commission (SEC), not ECI; use your State SEC reporting channel rather than ECI cVIGIL.'
      : 'Conducted by the Election Commission of India (ECI); cVIGIL and NGSP/1950 are active throughout the MCC period.',
  };
}

/**
 * Returns common prohibited MCC conduct categories with optional filtering.
 */
export function getProhibitedConductGuide({
  categoryId = null,
  enforcementCategory = null,
} = {}) {
  const normCat = categoryId ? String(categoryId).trim().toLowerCase() : null;
  const normEnf = enforcementCategory ? String(enforcementCategory).trim().toUpperCase() : null;

  const categories = MCC_PROHIBITED_CONDUCT_CATEGORIES.filter((item) => {
    if (normCat && item.id !== normCat) return false;
    if (normEnf && item.enforcementCategory !== normEnf) return false;
    return true;
  });

  return {
    categories,
    totalCategories: categories.length,
    disclaimer: NON_ACCUSATION_AND_PRIVACY_NOTICE,
  };
}

/**
 * Explains the difference between MCC guidelines and statutory offences, and
 * classifies specific conduct scenarios.
 */
export function getMccVsStatutoryComparison({ scenarioId = null } = {}) {
  const normId = scenarioId ? String(scenarioId).trim().toLowerCase() : null;
  const examples = normId
    ? MCC_VS_STATUTORY_COMPARISON.conductOverlapExamples.filter(
        (ex) => ex.id === normId,
      )
    : [...MCC_VS_STATUTORY_COMPARISON.conductOverlapExamples];

  return {
    summary: MCC_VS_STATUTORY_COMPARISON.summary,
    dimensions: [...MCC_VS_STATUTORY_COMPARISON.dimensions],
    conductOverlapExamples: examples,
    totalExamples: examples.length,
  };
}

/**
 * Returns verified official cVIGIL and ECI/SEC/112 reporting channels.
 */
export function getOfficialReportingChannels({
  channelType = null,
  referenceDate = ISSUE_3345_METADATA.lastVerified,
} = {}) {
  const normType = channelType ? String(channelType).trim().toLowerCase() : null;

  const channels = OFFICIAL_MCC_REPORTING_CHANNELS.filter((channel) => {
    if (!validateOfficialSourceUrl(channel.url)) return false;
    if (normType && channel.channelType !== normType) return false;
    return true;
  }).map((channel) => {
    const freshness = evaluateSourceFreshness(channel.lastVerified, referenceDate);
    return {
      ...channel,
      isOfficialUrl: true,
      freshnessStatus: freshness.status,
      isFresh: freshness.isFresh,
    };
  });

  return {
    channels,
    totalChannels: channels.length,
    disclaimer: NON_ACCUSATION_AND_PRIVACY_NOTICE,
  };
}

/**
 * Returns safe evidence-capture guidance and routes a citizen's general
 * scenario to the appropriate official channel WITHOUT recording accusations
 * or complainant identity details.
 */
export function getSafeEvidenceAndReportingPlan(input = {}) {
  const guard = enforceAntiAccusationAndComplainantPrivacy(input, {
    rejectOnViolation: true,
  });
  const clean = guard.sanitized;

  const electionType = clean.electionType || ELECTION_TYPES.LOK_SABHA_GENERAL;
  const applicability = evaluateMccApplicability({
    electionType,
    electionScheduleAnnounced:
      typeof clean.electionScheduleAnnounced === 'boolean'
        ? clean.electionScheduleAnnounced
        : true,
    electionProcessCompleted:
      typeof clean.electionProcessCompleted === 'boolean'
        ? clean.electionProcessCompleted
        : false,
    isMetropolitanOrCapitalOrMunicipalCorp: Boolean(
      clean.isMetropolitanOrCapitalOrMunicipalCorp,
    ),
    hoursToPollClose:
      typeof clean.hoursToPollClose === 'number' ? clean.hoursToPollClose : null,
  });

  const isEmergency = Boolean(clean.involvesViolenceOrIntimidation);
  const isCyber = Boolean(clean.involvesDeepfakeOrCyberImpersonation);

  let primaryChannelId = 'eci-cvigil-portal';
  if (isEmergency) {
    primaryChannelId = 'emergency-112-erss';
  } else if (electionType === ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL) {
    primaryChannelId = 'state-sec-local-body-reference';
  } else if (isCyber) {
    primaryChannelId = 'national-cybercrime-1930';
  } else if (!applicability.cvigilAvailable) {
    primaryChannelId = 'eci-voters-ngsp-portal';
  }

  const allChannels = getOfficialReportingChannels().channels;
  const primaryChannel =
    allChannels.find((ch) => ch.id === primaryChannelId) || allChannels[0];

  const offlinePrepChecklist = [
    'Confirm active MCC status and jurisdiction (ECI vs State SEC) on official notices before filing.',
    'If using cVIGIL, capture live photo/audio/2-min video inside the app from a safe distance (not inside a polling compartment).',
    'Write factual observations offline: [FILL OFFLINE: Date & Time], [FILL OFFLINE: Landmark / Ward / Outer Booth Area], [FILL OFFLINE: Observed Conduct].',
    'Submit directly via the official channel and retain only your official reference ID privately offline.',
  ];

  return {
    issueNumber: ISSUE_3345_METADATA.issueNumber,
    generatedAt: new Date().toISOString(),
    privacyGuarantee: {
      hostsUnmoderatedAccusations: false,
      exposesComplainantIdentities: false,
      submitsOfficialComplaints: false,
      notice: NON_ACCUSATION_AND_PRIVACY_NOTICE,
    },
    applicability,
    primaryChannel,
    allOfficialChannels: allChannels,
    safeEvidenceGuidance: SAFE_EVIDENCE_GUIDANCE,
    offlinePrepChecklist,
  };
}

/**
 * Unified citizen MCC reference guide overview combining applicability rules,
 * current ECI notices, prohibited conduct, MCC vs statutory offence distinction,
 * official reporting channels, and safe evidence guidance.
 */
export function buildCitizenMccReferenceGuide(options = {}) {
  const reportingPlan = getSafeEvidenceAndReportingPlan(options);
  const prohibitedConduct = getProhibitedConductGuide({
    categoryId: options.categoryId || null,
    enforcementCategory: options.enforcementCategory || null,
  });
  const mccVsStatutory = getMccVsStatutoryComparison({
    scenarioId: options.scenarioId || null,
  });
  const notices = getActiveElectionNotices({
    electionType: options.electionType || null,
  });

  return {
    metadata: ISSUE_3345_METADATA,
    disclaimer: NON_ACCUSATION_AND_PRIVACY_NOTICE,
    privacyNotice: PRIVACY_MINIMIZATION_NOTICE,
    applicability: reportingPlan.applicability,
    electionNotices: notices.notices,
    excludedInvalidNoticeCount: notices.excludedInvalidCount,
    prohibitedConductCategories: prohibitedConduct.categories,
    mccVsStatutoryComparison: mccVsStatutory,
    primaryChannel: reportingPlan.primaryChannel,
    officialReportingChannels: reportingPlan.allOfficialChannels,
    safeEvidenceGuidance: reportingPlan.safeEvidenceGuidance,
    offlinePrepChecklist: reportingPlan.offlinePrepChecklist,
  };
}

/**
 * Exports a non-partisan, identity-free JSON snapshot of the Citizen MCC Reference Guide.
 */
export function exportMccReferenceGuideJson(options = {}) {
  const guide =
    options && options.metadata && options.metadata.issueNumber === 3345
      ? options
      : buildCitizenMccReferenceGuide(options);

  return JSON.stringify(guide, null, 2);
}

/**
 * Builds an XSS-safe printable HTML Citizen MCC Reference & Reporting Guide
 * containing zero complainant PII and zero unmoderated accusations.
 */
export function buildPrintableMccReferenceHtml(options = {}) {
  const guide =
    options && options.metadata && options.metadata.issueNumber === 3345
      ? options
      : buildCitizenMccReferenceGuide(options);

  const noticeItems = guide.electionNotices
    .map(
      (n) =>
        `<li><strong>${escapeHtml(n.title)}</strong> (${escapeHtml(n.status)}, ${escapeHtml(n.effectiveFrom)} to ${escapeHtml(n.effectiveUntil || 'Completion')}) — ${escapeHtml(n.officialSourceUrl)}</li>`,
    )
    .join('');

  const conductItems = guide.prohibitedConductCategories
    .map(
      (cat) =>
        `<li><strong>${escapeHtml(cat.title)}</strong> (${escapeHtml(cat.mccChapter)}) — <em>${escapeHtml(cat.enforcementCategory)}</em>: ${escapeHtml(cat.prohibitedActs.join(' '))}</li>`,
    )
    .join('');

  const comparisonRows = guide.mccVsStatutoryComparison.dimensions
    .map(
      (d) =>
        `<tr><td>${escapeHtml(d.dimension)}</td><td>${escapeHtml(d.mcc)}</td><td>${escapeHtml(d.statutoryOffence)}</td></tr>`,
    )
    .join('');

  const channelRows = guide.officialReportingChannels
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.contactNumber)}</td><td>${escapeHtml(c.url)}</td><td>${escapeHtml(c.purpose)}</td></tr>`,
    )
    .join('');

  const checklistItems = guide.offlinePrepChecklist
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3345_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  h1, h2 { color: #0f172a; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 16px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3345_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(NON_ACCUSATION_AND_PRIVACY_NOTICE)}</div>
  <h2>MCC Applicability Summary</h2>
  <p><strong>Authority:</strong> ${escapeHtml(guide.applicability.authority)} | <strong>Status:</strong> ${escapeHtml(guide.applicability.mccStatus)} | <strong>Scope:</strong> ${escapeHtml(guide.applicability.geographicalScope)}</p>
  <h2>Current ECI Notices &amp; Instructions</h2>
  <ul>${noticeItems}</ul>
  <h2>Common Prohibited Conduct Under MCC</h2>
  <ul>${conductItems}</ul>
  <h2>MCC Guidelines vs. Statutory Offences</h2>
  <table>
    <thead><tr><th>Dimension</th><th>Model Code of Conduct (MCC)</th><th>Statutory Offences (RP Act / BNS)</th></tr></thead>
    <tbody>${comparisonRows}</tbody>
  </table>
  <h2>Official Reporting Channels (cVIGIL, NGSP, 1950, 112, SEC)</h2>
  <table>
    <thead><tr><th>Channel</th><th>Helpline</th><th>Official Portal</th><th>Purpose</th></tr></thead>
    <tbody>${channelRows}</tbody>
  </table>
  <h2>Safe Evidence &amp; Offline Preparation Checklist</h2>
  <ol>${checklistItems}</ol>
</body>
</html>`;
}

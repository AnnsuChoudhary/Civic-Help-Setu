/**
 * issue3349ElectionComplaintTrackerService.js
 *
 * Issue #3349: Election Complaint Reference Number and Authority Follow-Up Tracker.
 *
 * Provides a private, local-by-default tracker for citizens to record
 * election-related complaint references, dates, authorities, and next follow-up
 * dates, understand which authority handles the next escalation stage, and
 * access verified official complaint-status channels where available.
 *
 * Mandatory guardrails:
 * 1. Saving a complaint reference here NEVER submits, files, or escalates a
 *    complaint to any election authority. All records remain strictly local to
 *    the citizen's device (`localOnlyByDefault: true`, `remoteUploadEnabled: false`).
 * 2. Official complaint-status links point strictly to verified `.gov.in` / `.nic.in`
 *    portals where available, and clearly state when status must be checked via
 *    helpline, app, or District/State office instead of a unified web tracker.
 * 3. Distinguishes Election Commission of India (ECI) Parliamentary/Assembly/
 *    Electoral-Roll complaints from State Election Commission (SEC) Panchayat /
 *    Municipal local-body election complaints.
 * 4. Enforces PII minimization: blocks/redacts Aadhaar, PAN, phone numbers,
 *    email addresses, bank/IFSC details, passwords, and OTPs.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3349_METADATA = Object.freeze({
  issueNumber: 3349,
  title: 'Election Complaint Reference Number and Authority Follow-Up Tracker',
  domain: 'elections-citizen-complaint-tracking',
  statutoryBasis:
    'Representation of the People Act, 1950 (Sec. 24 Appeals); Representation of the People Act, 1951; Registration of Electors Rules, 1960; Model Code of Conduct (ECI); Constitution of India Articles 243K, 243ZA & 324',
  lastVerified: '2026-12-17',
  localOnlyByDefault: true,
  remoteUploadEnabled: false,
  savingSubmitsOrEscalatesComplaint: false,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_RECORDS = 100;
export const MAX_REFERENCE_LENGTH = 64;
export const MAX_AUTHORITY_LENGTH = 140;
export const MAX_NOTES_LENGTH = 800;
export const LOCAL_TRACKER_STORAGE_KEY = 'civic_election_complaint_tracker_v1';

export const NON_SUBMISSION_DISCLAIMER =
  'PRIVATE LOCAL TRACKER ONLY: Saving a complaint reference, authority, or follow-up date here does NOT submit, register, forward, or escalate your complaint to the Election Commission of India (ECI), any Chief Electoral Officer (CEO), District Election Officer (DEO), Returning Officer (RO), or State Election Commission (SEC). You must submit complaints and check official status directly on the official government portal or office.';

export const PRIVACY_MINIMIZATION_NOTICE =
  'Privacy notice: Records stay on your device by default and are never uploaded. Do not enter Aadhaar, PAN, personal phone numbers, email addresses, bank/IFSC details, passwords, or OTPs. Keep personal identity/contact fields offline in [FILL OFFLINE] paper boxes only.';

export const TRACKING_STATUSES = Object.freeze({
  RECORDED_LOCALLY: 'RECORDED_LOCALLY',
  AWAITING_OFFICIAL_UPDATE: 'AWAITING_OFFICIAL_UPDATE',
  FOLLOW_UP_DUE: 'FOLLOW_UP_DUE',
  CITIZEN_FOLLOWED_UP_EXTERNALLY: 'CITIZEN_FOLLOWED_UP_EXTERNALLY',
  CITIZEN_ESCALATED_EXTERNALLY: 'CITIZEN_ESCALATED_EXTERNALLY',
  CLOSED_LOCALLY: 'CLOSED_LOCALLY',
});

export const COMPLAINT_CATEGORIES = Object.freeze({
  MCC_VIOLATION: 'mcc_violation',
  ELECTORAL_ROLL_AND_EPIC: 'electoral_roll_and_epic',
  POLLING_STATION_AND_EVM: 'polling_station_and_evm',
  PAID_NEWS_AND_MEDIA: 'paid_news_and_media',
  LOCAL_BODY_PANCHAYAT_MUNICIPAL: 'local_body_panchayat_municipal',
  CRIMINAL_INTIMIDATION_OR_VIOLENCE: 'criminal_intimidation_or_violence',
  GENERAL_ELECTION_GRIEVANCE: 'general_election_grievance',
});

export const AUTHORITY_IDS = Object.freeze({
  BLO_ERO: 'blo_ero',
  CVIGIL_FST_SST: 'cvigil_fst_sst',
  PRESIDING_OR_SECTOR_OFFICER: 'presiding_or_sector_officer',
  MCMC_DISTRICT: 'mcmc_district',
  RO_DEO: 'ro_deo',
  CEO_STATE: 'ceo_state',
  ECI_NGSP: 'eci_ngsp',
  LOCAL_BODY_RO_ERO: 'local_body_ro_ero',
  DISTRICT_COLLECTOR_LOCAL_BODIES: 'district_collector_local_bodies',
  STATE_ELECTION_COMMISSION: 'state_election_commission',
  POLICE_ERSS_112: 'police_erss_112',
  CUSTOM: 'custom',
});

export const JURISDICTION_CODES = Object.freeze({
  NATIONAL_ECI: 'national_eci',
  DELHI: 'delhi',
  MAHARASHTRA: 'maharashtra',
  KARNATAKA: 'karnataka',
  UTTAR_PRADESH: 'uttar_pradesh',
  TAMIL_NADU: 'tamil_nadu',
  WEST_BENGAL: 'west_bengal',
  GUJARAT: 'gujarat',
  RAJASTHAN: 'rajasthan',
  KERALA: 'kerala',
  TELANGANA: 'telangana',
  OTHER_STATE_UT: 'other_state_ut',
});

export const ELECTION_AUTHORITIES = Object.freeze({
  [AUTHORITY_IDS.BLO_ERO]: Object.freeze({
    id: AUTHORITY_IDS.BLO_ERO,
    name: 'Booth Level Officer (BLO) / Electoral Registration Officer (ERO)',
    tier: 1,
    scope: 'Assembly / Parliamentary Electoral Roll inclusion, deletion, correction, and EPIC issues (Forms 6, 6A, 7, 8).',
  }),
  [AUTHORITY_IDS.CVIGIL_FST_SST]: Object.freeze({
    id: AUTHORITY_IDS.CVIGIL_FST_SST,
    name: 'cVIGIL District Control Room / Flying Squad Team (FST) / SST',
    tier: 1,
    scope: 'Live Model Code of Conduct (MCC) violations reported via cVIGIL during active election periods.',
  }),
  [AUTHORITY_IDS.PRESIDING_OR_SECTOR_OFFICER]: Object.freeze({
    id: AUTHORITY_IDS.PRESIDING_OR_SECTOR_OFFICER,
    name: 'Presiding Officer / Sector Magistrate / Booth Nodal Officer',
    tier: 1,
    scope: 'Poll-day polling station access, AMF/ramp facilities, queue management, or booth-level procedural issues.',
  }),
  [AUTHORITY_IDS.MCMC_DISTRICT]: Object.freeze({
    id: AUTHORITY_IDS.MCMC_DISTRICT,
    name: 'District Media Certification and Monitoring Committee (MCMC)',
    tier: 1,
    scope: 'Suspected paid news, uncertified political advertisements, and pre-certification violations.',
  }),
  [AUTHORITY_IDS.RO_DEO]: Object.freeze({
    id: AUTHORITY_IDS.RO_DEO,
    name: 'Returning Officer (RO) / District Election Officer (DEO)',
    tier: 2,
    scope: 'Constituency & district supervision, MCC enforcement, RO decisions, and First Appeals against ERO roll orders under Sec. 24(a) RP Act 1950.',
  }),
  [AUTHORITY_IDS.CEO_STATE]: Object.freeze({
    id: AUTHORITY_IDS.CEO_STATE,
    name: 'Chief Electoral Officer (CEO) of the State / UT',
    tier: 3,
    scope: 'State-level election supervision, NGSP escalations, and Second Appeals against DEO roll orders under Sec. 24(b) RP Act 1950.',
  }),
  [AUTHORITY_IDS.ECI_NGSP]: Object.freeze({
    id: AUTHORITY_IDS.ECI_NGSP,
    name: 'Election Commission of India (ECI) — National Grievance Service Portal (NGSP)',
    tier: 4,
    scope: 'Apex national election authority for Parliamentary & State Assembly elections under Article 324.',
  }),
  [AUTHORITY_IDS.LOCAL_BODY_RO_ERO]: Object.freeze({
    id: AUTHORITY_IDS.LOCAL_BODY_RO_ERO,
    name: 'Municipal / Panchayat Returning Officer or Local-Body ERO',
    tier: 1,
    scope: 'Panchayat, Zilla Parishad, Nagar Nigam / Municipal ward rolls, nominations, and local-body polling complaints.',
  }),
  [AUTHORITY_IDS.DISTRICT_COLLECTOR_LOCAL_BODIES]: Object.freeze({
    id: AUTHORITY_IDS.DISTRICT_COLLECTOR_LOCAL_BODIES,
    name: 'District Collector / District Election Officer (Local Bodies)',
    tier: 2,
    scope: 'District-level oversight and administrative review for Panchayat / Municipal election complaints.',
  }),
  [AUTHORITY_IDS.STATE_ELECTION_COMMISSION]: Object.freeze({
    id: AUTHORITY_IDS.STATE_ELECTION_COMMISSION,
    name: 'State Election Commission (SEC)',
    tier: 3,
    scope: 'Constitutional authority for Panchayat & Municipal elections under Articles 243K and 243ZA (distinct from ECI).',
  }),
  [AUTHORITY_IDS.POLICE_ERSS_112]: Object.freeze({
    id: AUTHORITY_IDS.POLICE_ERSS_112,
    name: 'Local Police / ERSS 112 / Cyber Crime Helpline 1930',
    tier: 1,
    scope: 'Immediate physical intimidation, booth violence, coercion, or election-related cyber fraud/impersonation.',
  }),
  [AUTHORITY_IDS.CUSTOM]: Object.freeze({
    id: AUTHORITY_IDS.CUSTOM,
    name: 'User-Entered Authority',
    tier: 0,
    scope: 'Custom election or grievance authority entered manually by the citizen for personal reference.',
  }),
});

export const OFFICIAL_COMPLAINT_STATUS_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'eci-voters-ngsp',
    name: 'ECI Voters’ Service Portal & National Grievance Service Portal (NGSP)',
    authority: 'Election Commission of India (ECI)',
    url: 'https://voters.eci.gov.in',
    helpline: '1950 (Toll-Free)',
    jurisdictions: [JURISDICTION_CODES.NATIONAL_ECI],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
      COMPLAINT_CATEGORIES.POLLING_STATION_AND_EVM,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
    ],
    hasOnlineStatusPortal: true,
    statusTrackingMethod:
      'Sign in at voters.eci.gov.in -> Track Application / Complaint Status using your Reference Number, or call Helpline 1950.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'eci-main-portal',
    name: 'Election Commission of India (ECI) Official Portal & cVIGIL Guidance',
    authority: 'Election Commission of India (ECI)',
    url: 'https://www.eci.gov.in',
    helpline: '1950 (Toll-Free)',
    jurisdictions: [JURISDICTION_CODES.NATIONAL_ECI],
    categories: [
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.PAID_NEWS_AND_MEDIA,
      COMPLAINT_CATEGORIES.POLLING_STATION_AND_EVM,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Central statutory & MCC portal; live cVIGIL MCC complaint status is checked inside the official cVIGIL mobile app or via the constituency RO/DEO.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'eci-electoral-search',
    name: 'ECI Electoral Roll & Polling Station Lookup',
    authority: 'Election Commission of India (ECI)',
    url: 'https://electoralsearch.eci.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.NATIONAL_ECI],
    categories: [COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC],
    hasOnlineStatusPortal: true,
    statusTrackingMethod:
      'Verify whether an electoral-roll inclusion, deletion, or correction has been reflected in the published roll.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erss-112',
    name: 'Emergency Response Support System (ERSS — 112)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://112.gov.in',
    helpline: '112 (24x7)',
    jurisdictions: [JURISDICTION_CODES.NATIONAL_ECI],
    categories: [COMPLAINT_CATEGORIES.CRIMINAL_INTIMIDATION_OR_VIOLENCE],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'For threats, booth violence, or coercion, call 112 immediately and preserve any police FIR / GD diary number locally.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cybercrime-1930',
    name: 'National Cyber Crime Reporting Portal',
    authority: 'Ministry of Home Affairs (I4C), Government of India',
    url: 'https://cybercrime.gov.in',
    helpline: '1930',
    jurisdictions: [JURISDICTION_CODES.NATIONAL_ECI],
    categories: [
      COMPLAINT_CATEGORIES.CRIMINAL_INTIMIDATION_OR_VIOLENCE,
      COMPLAINT_CATEGORIES.PAID_NEWS_AND_MEDIA,
    ],
    hasOnlineStatusPortal: true,
    statusTrackingMethod:
      'Use "Track Your Complaint" on cybercrime.gov.in with your acknowledgement number for cyber impersonation or digital intimidation complaints.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-delhi',
    name: 'Chief Electoral Officer (CEO) Delhi',
    authority: 'CEO Delhi (ECI State Office)',
    url: 'https://ceodelhi.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.DELHI],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Publish DEO/ERO contact directories for Delhi constituencies; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-maharashtra',
    name: 'Chief Electoral Officer (CEO) Maharashtra',
    authority: 'CEO Maharashtra (ECI State Office)',
    url: 'https://ceo.maharashtra.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.MAHARASHTRA],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Maharashtra DEO/ERO contacts and appeals guidance; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-karnataka',
    name: 'Chief Electoral Officer (CEO) Karnataka',
    authority: 'CEO Karnataka (ECI State Office)',
    url: 'https://ceo.karnataka.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.KARNATAKA],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Karnataka DEO/ERO directory and appellate contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-uttar-pradesh',
    name: 'Chief Electoral Officer (CEO) Uttar Pradesh',
    authority: 'CEO Uttar Pradesh (ECI State Office)',
    url: 'https://ceouttarpradesh.nic.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.UTTAR_PRADESH],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Uttar Pradesh DEO/ERO directory; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-tamil-nadu',
    name: 'Chief Electoral Officer (CEO) Tamil Nadu',
    authority: 'CEO Tamil Nadu (ECI State Office)',
    url: 'https://elections.tn.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.TAMIL_NADU],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Tamil Nadu CEO/DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-west-bengal',
    name: 'Chief Electoral Officer (CEO) West Bengal',
    authority: 'CEO West Bengal (ECI State Office)',
    url: 'https://ceowestbengal.nic.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.WEST_BENGAL],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult West Bengal DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-gujarat',
    name: 'Chief Electoral Officer (CEO) Gujarat',
    authority: 'CEO Gujarat (ECI State Office)',
    url: 'https://ceo.gujarat.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.GUJARAT],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Gujarat DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-rajasthan',
    name: 'Chief Electoral Officer (CEO) Rajasthan',
    authority: 'CEO Rajasthan (ECI State Office)',
    url: 'https://ceorajasthan.nic.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.RAJASTHAN],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Rajasthan DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-kerala',
    name: 'Chief Electoral Officer (CEO) Kerala',
    authority: 'CEO Kerala (ECI State Office)',
    url: 'https://www.ceo.kerala.gov.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.KERALA],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Kerala DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ceo-telangana',
    name: 'Chief Electoral Officer (CEO) Telangana',
    authority: 'CEO Telangana (ECI State Office)',
    url: 'https://ceotelangana.nic.in',
    helpline: '1950',
    jurisdictions: [JURISDICTION_CODES.TELANGANA],
    categories: [
      COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      COMPLAINT_CATEGORIES.MCC_VIOLATION,
      COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
    ],
    hasOnlineStatusPortal: false,
    statusTrackingMethod:
      'Consult Telangana DEO/ERO contacts; track NGSP references on voters.eci.gov.in.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const ELECTION_ESCALATION_CHAINS = Object.freeze({
  [COMPLAINT_CATEGORIES.MCC_VIOLATION]: Object.freeze({
    categoryLabel: 'Model Code of Conduct (MCC), Inducement, or Campaign Violation',
    appliesTo: 'Lok Sabha / Vidhan Sabha / By-Elections supervised by ECI',
    stages: Object.freeze([
      AUTHORITY_IDS.CVIGIL_FST_SST,
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'During active MCC, cVIGIL reports are routed to Flying Squads (FST) with rapid field-verification targets; unresolved or non-cVIGIL complaints are reviewed by the Returning Officer (RO) / DEO, then the State CEO, and finally ECI.',
    nextStepTip:
      'Keep your cVIGIL or NGSP reference ID, date/time, and constituency name ready when contacting the RO/DEO Control Room or escalating on voters.eci.gov.in.',
  }),
  [COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC]: Object.freeze({
    categoryLabel: 'Electoral Roll Inclusion/Deletion, Form 6/6A/7/8, or EPIC Issue',
    appliesTo: 'Electoral Roll prepared under Representation of the People Act, 1950',
    stages: Object.freeze([
      AUTHORITY_IDS.BLO_ERO,
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'Under Section 24 of the Representation of the People Act, 1950, an appeal against an ERO order lies to the District Election Officer (DEO) within 15 days (Sec. 24(a)), and a second appeal against the DEO order lies to the Chief Electoral Officer (CEO) within 30 days (Sec. 24(b)).',
    nextStepTip:
      'Track Form/NGSP reference numbers at https://voters.eci.gov.in and note the ERO/DEO order date if preparing a statutory appeal.',
  }),
  [COMPLAINT_CATEGORIES.POLLING_STATION_AND_EVM]: Object.freeze({
    categoryLabel: 'Polling Station Facilities, Accessibility, Queue, or Poll-Day Conduct',
    appliesTo: 'Parliamentary / Assembly Polling Stations',
    stages: Object.freeze([
      AUTHORITY_IDS.PRESIDING_OR_SECTOR_OFFICER,
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'On poll day, Sector Officers and the Returning Officer (RO) / DEO handle immediate booth logistics and accessibility remedies; post-poll administrative complaints go to the CEO and ECI NGSP (note: setting aside a concluded election requires an Election Petition before the High Court under Sec. 80/81 RP Act, 1951).',
    nextStepTip:
      'Record polling station number/name, filing date, and the Sector/RO acknowledgement or NGSP reference ID.',
  }),
  [COMPLAINT_CATEGORIES.PAID_NEWS_AND_MEDIA]: Object.freeze({
    categoryLabel: 'Paid News, Uncertified Political Ads, or Digital Misinformation',
    appliesTo: 'Media Certification and Monitoring Committee (MCMC) jurisdiction',
    stages: Object.freeze([
      AUTHORITY_IDS.MCMC_DISTRICT,
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'District MCMC examines suspected paid news and political ad certification; appeals/escalations move to the State-level MCMC / CEO and then to ECI.',
    nextStepTip:
      'Preserve the date of publication/broadcast, URL or media outlet name (without storing bystander PII), and District MCMC reference number.',
  }),
  [COMPLAINT_CATEGORIES.LOCAL_BODY_PANCHAYAT_MUNICIPAL]: Object.freeze({
    categoryLabel: 'Panchayat, Zilla Parishad, or Municipal Election Complaint',
    appliesTo: 'Local Body Elections governed by the State Election Commission (Arts. 243K & 243ZA)',
    stages: Object.freeze([
      AUTHORITY_IDS.LOCAL_BODY_RO_ERO,
      AUTHORITY_IDS.DISTRICT_COLLECTOR_LOCAL_BODIES,
      AUTHORITY_IDS.STATE_ELECTION_COMMISSION,
    ]),
    timelineGuidance:
      'Local-body elections are administered by the State Election Commission (SEC), NOT the Election Commission of India (ECI). Follow up with the Municipal/Panchayat RO, then the District Collector (Local Bodies), and then the State Election Commission.',
    nextStepTip:
      'Check your specific State Election Commission official .gov.in/.nic.in portal or District Election Office (Local Bodies) — ECI NGSP does not track Panchayat/Municipal complaints.',
  }),
  [COMPLAINT_CATEGORIES.CRIMINAL_INTIMIDATION_OR_VIOLENCE]: Object.freeze({
    categoryLabel: 'Voter Intimidation, Threat, Booth Violence, or Election Cyber Fraud',
    appliesTo: 'Immediate Law & Order / Criminal Enforcement + Election Oversight',
    stages: Object.freeze([
      AUTHORITY_IDS.POLICE_ERSS_112,
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'Immediate threats, coercion, or violence require calling 112 / local Police (or 1930 / cybercrime.gov.in for cyber fraud) immediately, alongside notifying the Returning Officer / DEO and CEO.',
    nextStepTip:
      'Never rely solely on a complaint tracker in an active safety threat. Call 112 first and keep your FIR/DD/cybercrime acknowledgement reference alongside your RO/DEO reference.',
  }),
  [COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE]: Object.freeze({
    categoryLabel: 'General Election Service or Administrative Grievance',
    appliesTo: 'General ECI / CEO / DEO Administrative Channels',
    stages: Object.freeze([
      AUTHORITY_IDS.RO_DEO,
      AUTHORITY_IDS.CEO_STATE,
      AUTHORITY_IDS.ECI_NGSP,
    ]),
    timelineGuidance:
      'General complaints filed with the DEO/RO progress to the State CEO and then ECI NGSP (voters.eci.gov.in / helpline 1950) if unresolved.',
    nextStepTip:
      'Check online status at https://voters.eci.gov.in if your reference was generated via NGSP, or contact Helpline 1950 with your reference number and date.',
  }),
});

const PROHIBITED_KEY_RE =
  /(aadhaar|pan|password|biometric|bankaccount|ifsc|otp|phone|mobile|email|secret|token)/i;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi;
const PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const IFSC_RE = /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi;
const OTP_OR_PASSWORD_RE = /\b(?:otp|pin|password|passcode)\s*[:=#-]?\s*[A-Z0-9]{4,}\b/gi;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks whether a string contains prohibited sensitive PII patterns.
 */
export function hasSensitivePii(value) {
  const text = String(value ?? '');
  if (!text) return false;
  return (
    new RegExp(AADHAAR_RE.source).test(text) ||
    new RegExp(PAN_RE.source, 'i').test(text) ||
    new RegExp(PHONE_RE.source).test(text) ||
    new RegExp(EMAIL_RE.source, 'i').test(text) ||
    new RegExp(IFSC_RE.source, 'i').test(text) ||
    new RegExp(OTP_OR_PASSWORD_RE.source, 'i').test(text)
  );
}

/**
 * Redacts sensitive PII patterns from free-text notes while capping length.
 */
export function redactSensitiveText(value, maxLength = MAX_NOTES_LENGTH) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const redacted = raw
    .replace(AADHAAR_RE, '[REDACTED_AADHAAR]')
    .replace(PAN_RE, '[REDACTED_PAN]')
    .replace(PHONE_RE, '[REDACTED_PHONE]')
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(IFSC_RE, '[REDACTED_IFSC]')
    .replace(OTP_OR_PASSWORD_RE, '[REDACTED_CREDENTIAL]');
  return redacted.slice(0, maxLength);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parseIsoDateUtcMs(dateStr) {
  if (!isValidIsoDate(dateStr)) return NaN;
  const [year, month, day] = dateStr.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * Evaluates source URL validity (.gov.in / .nic.in HTTPS) and 90-day freshness.
 */
export function evaluateSourceFreshness(
  sources = OFFICIAL_COMPLAINT_STATUS_CHANNELS,
  referenceDate = ISSUE_3349_METADATA.lastVerified
) {
  const refMs = Date.parse(referenceDate);
  const validRefMs = Number.isNaN(refMs) ? Date.now() : refMs;
  const staleOrInvalidIds = [];

  const details = (Array.isArray(sources) ? sources : []).map((src) => {
    const isHttpsGov =
      typeof src?.url === 'string' &&
      /^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in(\/|$)/i.test(src.url);
    const verifiedMs = Date.parse(src?.lastVerified);
    const ageDays = Number.isNaN(verifiedMs)
      ? Infinity
      : Math.max(0, Math.floor((validRefMs - verifiedMs) / (1000 * 60 * 60 * 24)));
    const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
    const isValid = isHttpsGov && isFresh;
    if (!isValid && src?.id) {
      staleOrInvalidIds.push(src.id);
    }
    return {
      id: src?.id || 'unknown',
      url: src?.url || '',
      isHttpsGov,
      isFresh,
      ageDays: Number.isFinite(ageDays) ? ageDays : null,
      isValid,
    };
  });

  return {
    allValid: staleOrInvalidIds.length === 0,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
    staleOrInvalidIds,
    details,
  };
}

/**
 * Resolves a known authority definition or custom user-entered authority label.
 */
export function resolveAuthorityInput(authorityInput) {
  if (authorityInput && typeof authorityInput === 'object') {
    const candidateId = String(authorityInput.authorityId || authorityInput.id || '').trim();
    const candidateName = String(authorityInput.authorityName || authorityInput.name || '').trim();
    if (candidateId && ELECTION_AUTHORITIES[candidateId] && candidateId !== AUTHORITY_IDS.CUSTOM) {
      return {
        authorityId: candidateId,
        authorityName: candidateName || ELECTION_AUTHORITIES[candidateId].name,
        isKnownAuthority: true,
      };
    }
    if (candidateName) {
      return {
        authorityId: AUTHORITY_IDS.CUSTOM,
        authorityName: candidateName.slice(0, MAX_AUTHORITY_LENGTH),
        isKnownAuthority: false,
      };
    }
  }

  const raw = String(authorityInput ?? '').trim();
  if (!raw) {
    return { authorityId: '', authorityName: '', isKnownAuthority: false };
  }
  if (ELECTION_AUTHORITIES[raw] && raw !== AUTHORITY_IDS.CUSTOM) {
    return {
      authorityId: raw,
      authorityName: ELECTION_AUTHORITIES[raw].name,
      isKnownAuthority: true,
    };
  }
  const matchedByName = Object.values(ELECTION_AUTHORITIES).find(
    (auth) =>
      auth.id !== AUTHORITY_IDS.CUSTOM &&
      auth.name.toLowerCase() === raw.toLowerCase()
  );
  if (matchedByName) {
    return {
      authorityId: matchedByName.id,
      authorityName: matchedByName.name,
      isKnownAuthority: true,
    };
  }

  return {
    authorityId: AUTHORITY_IDS.CUSTOM,
    authorityName: raw.slice(0, MAX_AUTHORITY_LENGTH),
    isKnownAuthority: false,
  };
}

/**
 * Strips any prohibited PII keys from an input object and validates user-entered fields.
 */
export function validateComplaintRecordInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      isValid: false,
      errors: ['Complaint record input must be a non-null object.'],
      strippedPiiKeys: [],
      sanitized: null,
    };
  }

  const strippedPiiKeys = [];
  for (const key of Object.keys(input)) {
    if (PROHIBITED_KEY_RE.test(key)) {
      strippedPiiKeys.push(key);
    }
  }

  const errors = [];
  const referenceNumber = String(input.referenceNumber ?? '').trim();
  const filedDate = String(input.filedDate ?? '').trim();
  const nextFollowUpDate = String(input.nextFollowUpDate ?? '').trim();
  const authorityInfo = resolveAuthorityInput(
    input.authorityId || input.authorityName
      ? { authorityId: input.authorityId, authorityName: input.authorityName || input.authority }
      : input.authority
  );

  if (!referenceNumber || referenceNumber.length < 3) {
    errors.push('referenceNumber is required and must be at least 3 characters.');
  } else if (referenceNumber.length > MAX_REFERENCE_LENGTH) {
    errors.push(`referenceNumber must be at most ${MAX_REFERENCE_LENGTH} characters.`);
  } else if (hasSensitivePii(referenceNumber)) {
    errors.push('referenceNumber cannot contain Aadhaar, PAN, phone, email, IFSC, or OTP/passwords.');
  }

  if (!isValidIsoDate(filedDate)) {
    errors.push('filedDate is required and must be a valid YYYY-MM-DD calendar date.');
  }

  if (!authorityInfo.authorityName) {
    errors.push('authority is required (choose an election authority or enter an authority name).');
  } else if (hasSensitivePii(authorityInfo.authorityName)) {
    errors.push('authority cannot contain Aadhaar, PAN, phone, email, IFSC, or OTP/passwords.');
  }

  if (nextFollowUpDate) {
    if (!isValidIsoDate(nextFollowUpDate)) {
      errors.push('nextFollowUpDate must be a valid YYYY-MM-DD calendar date when provided.');
    } else if (isValidIsoDate(filedDate) && parseIsoDateUtcMs(nextFollowUpDate) < parseIsoDateUtcMs(filedDate)) {
      errors.push('nextFollowUpDate cannot be earlier than filedDate.');
    }
  }

  const complaintCategory = Object.values(COMPLAINT_CATEGORIES).includes(input.complaintCategory)
    ? input.complaintCategory
    : COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE;

  const jurisdictionCode = Object.values(JURISDICTION_CODES).includes(input.jurisdictionCode)
    ? input.jurisdictionCode
    : JURISDICTION_CODES.NATIONAL_ECI;

  const trackingStatus = Object.values(TRACKING_STATUSES).includes(input.trackingStatus)
    ? input.trackingStatus
    : TRACKING_STATUSES.RECORDED_LOCALLY;

  const channelUsed = redactSensitiveText(input.channelUsed || '', 120);
  const notes = redactSensitiveText(input.notes || '', MAX_NOTES_LENGTH);

  return {
    isValid: errors.length === 0,
    errors,
    strippedPiiKeys,
    sanitized: {
      referenceNumber,
      filedDate,
      authorityId: authorityInfo.authorityId,
      authorityName: authorityInfo.authorityName,
      isKnownAuthority: authorityInfo.isKnownAuthority,
      nextFollowUpDate: nextFollowUpDate || null,
      complaintCategory,
      jurisdictionCode,
      channelUsed,
      trackingStatus,
      notes,
    },
  };
}

/**
 * Computes follow-up urgency status relative to asOfDate (YYYY-MM-DD).
 */
export function computeFollowUpStatus(record = {}, asOfDate = ISSUE_3349_METADATA.lastVerified) {
  if (record.trackingStatus === TRACKING_STATUSES.CLOSED_LOCALLY) {
    return { status: 'CLOSED', daysUntilFollowUp: null, isActionDue: false };
  }
  if (!record.nextFollowUpDate || !isValidIsoDate(record.nextFollowUpDate)) {
    return { status: 'UNSCHEDULED', daysUntilFollowUp: null, isActionDue: false };
  }
  const refDateStr = isValidIsoDate(asOfDate)
    ? asOfDate
    : new Date().toISOString().slice(0, 10);
  const diffDays = Math.round(
    (parseIsoDateUtcMs(record.nextFollowUpDate) - parseIsoDateUtcMs(refDateStr)) /
      (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return { status: 'OVERDUE', daysUntilFollowUp: diffDays, isActionDue: true };
  }
  if (diffDays === 0) {
    return { status: 'DUE_TODAY', daysUntilFollowUp: 0, isActionDue: true };
  }
  return { status: 'UPCOMING', daysUntilFollowUp: diffDays, isActionDue: false };
}

/**
 * Determines which authority handles the next stage for a complaint record.
 * Never claims that recording or inspecting next-stage guidance submits or escalates anything.
 */
export function getNextStageAuthorityGuidance({
  complaintCategory = COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
  authorityId = AUTHORITY_IDS.CUSTOM,
  authorityName = '',
} = {}) {
  const chain =
    ELECTION_ESCALATION_CHAINS[complaintCategory] ||
    ELECTION_ESCALATION_CHAINS[COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE];

  const stages = chain.stages.map((id, index) => ({
    stageNumber: index + 1,
    authorityId: id,
    ...ELECTION_AUTHORITIES[id],
  }));

  const currentIdx = chain.stages.indexOf(authorityId);
  let currentAuthority;
  let nextStageAuthority;
  let isAtHighestAdministrativeStage = false;
  let escalationNote;

  if (currentIdx === -1) {
    currentAuthority =
      ELECTION_AUTHORITIES[authorityId] && authorityId !== AUTHORITY_IDS.CUSTOM
        ? { ...ELECTION_AUTHORITIES[authorityId] }
        : {
            id: AUTHORITY_IDS.CUSTOM,
            name: authorityName || ELECTION_AUTHORITIES[AUTHORITY_IDS.CUSTOM].name,
            tier: 0,
            scope: ELECTION_AUTHORITIES[AUTHORITY_IDS.CUSTOM].scope,
          };
    const firstStageId = chain.stages[0];
    const secondStageId = chain.stages[1] || chain.stages[0];
    nextStageAuthority = {
      ...ELECTION_AUTHORITIES[secondStageId],
      fallbackInitialAuthority: ELECTION_AUTHORITIES[firstStageId],
    };
    escalationNote =
      `If your complaint was submitted to "${currentAuthority.name}", verify whether it was first handled at Stage 1 (${ELECTION_AUTHORITIES[firstStageId].name}) and prepare to escalate externally to ${ELECTION_AUTHORITIES[secondStageId].name} with your reference number and filing date.`;
  } else if (currentIdx < chain.stages.length - 1) {
    const nextId = chain.stages[currentIdx + 1];
    currentAuthority = { ...ELECTION_AUTHORITIES[chain.stages[currentIdx]] };
    nextStageAuthority = { ...ELECTION_AUTHORITIES[nextId] };
    escalationNote =
      `Current stage (${currentIdx + 1} of ${chain.stages.length}): ${currentAuthority.name}. Next stage if unresolved or overdue: ${nextStageAuthority.name}.`;
  } else {
    isAtHighestAdministrativeStage = true;
    currentAuthority = { ...ELECTION_AUTHORITIES[chain.stages[currentIdx]] };
    nextStageAuthority = null;
    escalationNote =
      complaintCategory === COMPLAINT_CATEGORIES.LOCAL_BODY_PANCHAYAT_MUNICIPAL
        ? 'You are already at the State Election Commission (apex administrative authority for local bodies). Formal post-election challenges require a statutory election petition before the designated court/tribunal under state municipal or panchayat law.'
        : 'You are already at the Election Commission of India (apex administrative election authority). Challenging a concluded election result requires an Election Petition in the jurisdictional High Court under Sections 80–81 of the Representation of the People Act, 1951 (seek qualified legal counsel).';
  }

  return {
    complaintCategory,
    categoryLabel: chain.categoryLabel,
    appliesTo: chain.appliesTo,
    currentAuthority,
    nextStageAuthority,
    isAtHighestAdministrativeStage,
    escalationNote,
    timelineGuidance: chain.timelineGuidance,
    nextStepTip: chain.nextStepTip,
    fullChain: stages,
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
    nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
  };
}

/**
 * Returns relevant verified official complaint-status channels (.gov.in / .nic.in).
 */
export function getOfficialStatusChannels({
  jurisdictionCode = JURISDICTION_CODES.NATIONAL_ECI,
  complaintCategory = COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
} = {}) {
  const isLocalBody =
    complaintCategory === COMPLAINT_CATEGORIES.LOCAL_BODY_PANCHAYAT_MUNICIPAL;

  if (isLocalBody) {
    return {
      hasUnifiedOnlineStatusTracker: false,
      availabilitySummary:
        'Panchayat and Municipal elections are handled by each State/UT’s State Election Commission (SEC), not ECI NGSP. Online complaint-status lookup varies by state; verify your State SEC official .gov.in/.nic.in website or follow up with your District Election Office (Local Bodies) using your reference number.',
      channels: [
        OFFICIAL_COMPLAINT_STATUS_CHANNELS.find((c) => c.id === 'erss-112'),
      ].filter(Boolean),
      localBodyNote:
        'Do not submit local-body (Panchayat/Municipal) complaints on ECI voters.eci.gov.in unless the issue specifically concerns the Assembly/Parliamentary electoral roll adopted by your state.',
    };
  }

  const matched = OFFICIAL_COMPLAINT_STATUS_CHANNELS.filter((ch) => {
    const matchesJurisdiction =
      ch.jurisdictions.includes(jurisdictionCode) ||
      ch.jurisdictions.includes(JURISDICTION_CODES.NATIONAL_ECI);
    const matchesCategory =
      ch.categories.includes(complaintCategory) ||
      ch.id === 'eci-voters-ngsp';
    return matchesJurisdiction && matchesCategory;
  });

  const hasUnifiedOnlineStatusTracker = matched.some((ch) => ch.hasOnlineStatusPortal);

  return {
    hasUnifiedOnlineStatusTracker,
    availabilitySummary: hasUnifiedOnlineStatusTracker
      ? 'Official online status tracking is available on verified ECI portal(s) below for NGSP/electoral-roll references, or via Toll-Free Helpline 1950.'
      : 'No single unified web status page covers this stage; use the official authority portal/helpline below or contact the RO/DEO office directly.',
    channels: matched,
    localBodyNote: null,
  };
}

function resolveStorage(storage) {
  if (
    storage &&
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function'
  ) {
    return storage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function createEmptyTrackerState() {
  return {
    version: 1,
    issueNumber: ISSUE_3349_METADATA.issueNumber,
    localOnlyByDefault: true,
    remoteUploadEnabled: false,
    savingSubmitsOrEscalatesComplaint: false,
    nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
    records: [],
    updatedAt: null,
  };
}

function normalizeStoredRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const validation = validateComplaintRecordInput(raw);
  if (!validation.isValid) return null;

  return {
    id: String(raw.id || `elc_${Date.now()}`),
    ...validation.sanitized,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
  };
}

/**
 * Loads the citizen's private election complaint tracker from local storage.
 */
export function loadElectionComplaintTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  const emptyState = createEmptyTrackerState();
  if (!targetStorage) return emptyState;

  try {
    const raw = targetStorage.getItem(LOCAL_TRACKER_STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw);
    const normalizedRecords = Array.isArray(parsed?.records)
      ? parsed.records.map(normalizeStoredRecord).filter(Boolean).slice(0, MAX_RECORDS)
      : [];

    return {
      ...emptyState,
      records: normalizedRecords,
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return emptyState;
  }
}

function persistTrackerState(records, storage) {
  const nextState = {
    ...createEmptyTrackerState(),
    records: records.slice(0, MAX_RECORDS),
    updatedAt: new Date().toISOString(),
  };
  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(nextState));
  }
  return nextState;
}

/**
 * Records a user-entered election complaint reference locally.
 * Explicitly confirms that saving locally does NOT submit or escalate any complaint.
 */
export function addElectionComplaintRecord(
  input = {},
  storage = null,
  { asOfDate = ISSUE_3349_METADATA.lastVerified } = {}
) {
  const validation = validateComplaintRecordInput(input);
  if (!validation.isValid) {
    return {
      saved: false,
      errors: validation.errors,
      strippedPiiKeys: validation.strippedPiiKeys,
      record: null,
      savedLocallyOnly: true,
      submittedOfficially: false,
      escalatedOfficially: false,
      nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
    };
  }

  const current = loadElectionComplaintTracker(storage);
  const nowIso = new Date().toISOString();
  const newRecord = {
    id:
      typeof input.id === 'string' && input.id.trim()
        ? input.id.trim().slice(0, 64)
        : `elc_${Date.now()}_${current.records.length + 1}`,
    ...validation.sanitized,
    createdAt: nowIso,
    updatedAt: nowIso,
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
  };

  const nextRecords = [newRecord, ...current.records].slice(0, MAX_RECORDS);
  const persistedState = persistTrackerState(nextRecords, storage);

  return {
    saved: true,
    errors: [],
    strippedPiiKeys: validation.strippedPiiKeys,
    record: newRecord,
    followUpStatus: computeFollowUpStatus(newRecord, asOfDate),
    nextStageGuidance: getNextStageAuthorityGuidance(newRecord),
    officialStatusChannels: getOfficialStatusChannels(newRecord),
    trackerState: persistedState,
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
    nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
  };
}

/**
 * Updates an existing locally stored election complaint record by ID.
 */
export function updateElectionComplaintRecord(
  recordId,
  updates = {},
  storage = null,
  { asOfDate = ISSUE_3349_METADATA.lastVerified } = {}
) {
  const current = loadElectionComplaintTracker(storage);
  const idx = current.records.findIndex((r) => r.id === recordId);
  if (idx === -1) {
    return {
      updated: false,
      errors: ['Complaint record not found in local storage.'],
      record: null,
      savedLocallyOnly: true,
      submittedOfficially: false,
      escalatedOfficially: false,
    };
  }

  const existing = current.records[idx];
  const mergedInput = {
    referenceNumber: updates.referenceNumber ?? existing.referenceNumber,
    filedDate: updates.filedDate ?? existing.filedDate,
    authorityId:
      updates.authority !== undefined || updates.authorityName !== undefined
        ? updates.authorityId
        : updates.authorityId ?? existing.authorityId,
    authorityName:
      updates.authorityName ??
      updates.authority ??
      (updates.authorityId ? undefined : existing.authorityName),
    nextFollowUpDate:
      updates.nextFollowUpDate === undefined
        ? existing.nextFollowUpDate
        : updates.nextFollowUpDate,
    complaintCategory: updates.complaintCategory ?? existing.complaintCategory,
    jurisdictionCode: updates.jurisdictionCode ?? existing.jurisdictionCode,
    channelUsed: updates.channelUsed ?? existing.channelUsed,
    trackingStatus: updates.trackingStatus ?? existing.trackingStatus,
    notes: updates.notes ?? existing.notes,
  };

  const validation = validateComplaintRecordInput(mergedInput);
  if (!validation.isValid) {
    return {
      updated: false,
      errors: validation.errors,
      strippedPiiKeys: validation.strippedPiiKeys,
      record: null,
      savedLocallyOnly: true,
      submittedOfficially: false,
      escalatedOfficially: false,
    };
  }

  const updatedRecord = {
    ...existing,
    ...validation.sanitized,
    updatedAt: new Date().toISOString(),
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
  };

  const nextRecords = current.records.map((r, i) => (i === idx ? updatedRecord : r));
  const persistedState = persistTrackerState(nextRecords, storage);

  return {
    updated: true,
    errors: [],
    strippedPiiKeys: validation.strippedPiiKeys,
    record: updatedRecord,
    followUpStatus: computeFollowUpStatus(updatedRecord, asOfDate),
    nextStageGuidance: getNextStageAuthorityGuidance(updatedRecord),
    officialStatusChannels: getOfficialStatusChannels(updatedRecord),
    trackerState: persistedState,
    savedLocallyOnly: true,
    submittedOfficially: false,
    escalatedOfficially: false,
    nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
  };
}

/**
 * Deletes a single complaint reference record from local storage by ID.
 */
export function deleteElectionComplaintRecord(recordId, storage = null) {
  const current = loadElectionComplaintTracker(storage);
  const exists = current.records.some((r) => r.id === recordId);
  if (!exists) {
    return {
      deleted: false,
      remainingCount: current.records.length,
      trackerState: current,
    };
  }
  const remaining = current.records.filter((r) => r.id !== recordId);
  const persistedState = persistTrackerState(remaining, storage);
  return {
    deleted: true,
    deletedId: recordId,
    remainingCount: persistedState.records.length,
    trackerState: persistedState,
  };
}

/**
 * Clears all locally stored election complaint reference records.
 */
export function clearAllElectionComplaintRecords(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (targetStorage && typeof targetStorage.removeItem === 'function') {
    targetStorage.removeItem(LOCAL_TRACKER_STORAGE_KEY);
  } else if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(createEmptyTrackerState()));
  }
  return {
    cleared: true,
    trackerState: createEmptyTrackerState(),
  };
}

/**
 * Summarizes follow-up dates across a list of tracked complaint records.
 */
export function getFollowUpScheduleSummary(
  recordsOrStorage = null,
  asOfDate = ISSUE_3349_METADATA.lastVerified
) {
  const records = Array.isArray(recordsOrStorage)
    ? recordsOrStorage
    : loadElectionComplaintTracker(recordsOrStorage).records;

  const enriched = records.map((rec) => ({
    ...rec,
    followUpStatus: computeFollowUpStatus(rec, asOfDate),
    nextStageGuidance: getNextStageAuthorityGuidance(rec),
  }));

  return {
    asOfDate,
    totalCount: enriched.length,
    overdueCount: enriched.filter((r) => r.followUpStatus.status === 'OVERDUE').length,
    dueTodayCount: enriched.filter((r) => r.followUpStatus.status === 'DUE_TODAY').length,
    upcomingCount: enriched.filter((r) => r.followUpStatus.status === 'UPCOMING').length,
    unscheduledCount: enriched.filter((r) => r.followUpStatus.status === 'UNSCHEDULED').length,
    closedCount: enriched.filter((r) => r.followUpStatus.status === 'CLOSED').length,
    items: enriched,
    nonSubmissionNotice: NON_SUBMISSION_DISCLAIMER,
  };
}

function resolveRecordsInput(recordsOrStorage) {
  if (Array.isArray(recordsOrStorage)) {
    return recordsOrStorage.map(normalizeStoredRecord).filter(Boolean);
  }
  return loadElectionComplaintTracker(recordsOrStorage).records;
}

/**
 * Exports local complaint tracker records as a privacy-safe JSON string.
 */
export function exportElectionComplaintRecordsJson(
  recordsOrStorage = null,
  { asOfDate = ISSUE_3349_METADATA.lastVerified } = {}
) {
  const records = resolveRecordsInput(recordsOrStorage);
  const payload = {
    schemaVersion: 1,
    issueNumber: ISSUE_3349_METADATA.issueNumber,
    exportedAt: new Date().toISOString(),
    asOfDate,
    localOnlyByDefault: true,
    submittedOfficially: false,
    escalatedOfficially: false,
    disclaimer: NON_SUBMISSION_DISCLAIMER,
    privacyNotice: PRIVACY_MINIMIZATION_NOTICE,
    recordCount: records.length,
    records: records.map((rec) => {
      const guidance = getNextStageAuthorityGuidance(rec);
      const followUp = computeFollowUpStatus(rec, asOfDate);
      return {
        id: rec.id,
        referenceNumber: rec.referenceNumber,
        filedDate: rec.filedDate,
        authorityName: rec.authorityName,
        nextFollowUpDate: rec.nextFollowUpDate,
        followUpStatus: followUp.status,
        complaintCategory: rec.complaintCategory,
        jurisdictionCode: rec.jurisdictionCode,
        trackingStatus: rec.trackingStatus,
        nextStageAuthority: guidance.nextStageAuthority
          ? guidance.nextStageAuthority.name
          : 'Apex administrative authority (see legal note)',
        notes: redactSensitiveText(rec.notes || ''),
        savedLocallyOnly: true,
        submittedOfficially: false,
        escalatedOfficially: false,
      };
    }),
  };
  return JSON.stringify(payload, null, 2);
}

function csvSafeCell(value) {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

/**
 * Exports local complaint tracker records as formula-injection-safe CSV.
 */
export function exportElectionComplaintRecordsCsv(
  recordsOrStorage = null,
  { asOfDate = ISSUE_3349_METADATA.lastVerified } = {}
) {
  const records = resolveRecordsInput(recordsOrStorage);
  const headers = [
    'ID',
    'Reference Number',
    'Filed Date',
    'Current Authority',
    'Next Follow-Up Date',
    'Follow-Up Status',
    'Next Stage Authority',
    'Tracking Status',
    'Saved Locally Only',
    'Official Submission/Escalation Status',
    'Notes',
  ];

  const rows = records.map((rec) => {
    const guidance = getNextStageAuthorityGuidance(rec);
    const followUp = computeFollowUpStatus(rec, asOfDate);
    return [
      rec.id,
      rec.referenceNumber,
      rec.filedDate,
      rec.authorityName,
      rec.nextFollowUpDate || '',
      followUp.status,
      guidance.nextStageAuthority
        ? guidance.nextStageAuthority.name
        : 'Apex administrative stage',
      rec.trackingStatus,
      'true',
      'NOT_SUBMITTED_OR_ESCALATED_BY_TRACKER',
      redactSensitiveText(rec.notes || ''),
    ]
      .map(csvSafeCell)
      .join(',');
  });

  return [headers.map(csvSafeCell).join(','), ...rows].join('\n');
}

/**
 * Generates an XSS-safe printable HTML follow-up packet with [FILL OFFLINE] placeholders.
 */
export function buildPrintableElectionComplaintTrackerHtml(
  recordsOrStorage = null,
  { asOfDate = ISSUE_3349_METADATA.lastVerified } = {}
) {
  const summary = getFollowUpScheduleSummary(resolveRecordsInput(recordsOrStorage), asOfDate);

  const rowsHtml = summary.items.length
    ? summary.items
        .map((item) => {
          const nextAuth = item.nextStageGuidance.nextStageAuthority
            ? item.nextStageGuidance.nextStageAuthority.name
            : 'Apex administrative authority';
          return `<tr>
  <td>${escapeHtml(item.referenceNumber)}</td>
  <td>${escapeHtml(item.filedDate)}</td>
  <td>${escapeHtml(item.authorityName)}</td>
  <td>${escapeHtml(item.nextFollowUpDate || 'Unscheduled')} (${escapeHtml(item.followUpStatus.status)})</td>
  <td>${escapeHtml(nextAuth)}</td>
  <td>${escapeHtml(redactSensitiveText(item.notes || '—'))}</td>
</tr>`;
        })
        .join('')
    : '<tr><td colspan="6">No local complaint references recorded yet.</td></tr>';

  const channelsHtml = OFFICIAL_COMPLAINT_STATUS_CHANNELS.slice(0, 5)
    .map(
      (ch) =>
        `<li><strong>${escapeHtml(ch.name)}</strong> (${escapeHtml(ch.helpline)}): ${escapeHtml(
          ch.url
        )} — ${escapeHtml(ch.statusTrackingMethod)}</li>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3349_METADATA.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.5; max-width: 900px; margin: 24px auto; padding: 0 16px; color: #0f172a; }
    .notice { border: 1px solid #d97706; background: #fffbeb; padding: 12px; margin: 12px 0; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 14px; }
    th { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3349_METADATA.title)}</h1>
  <p><strong>As-of Date:</strong> ${escapeHtml(asOfDate)} | <strong>Total Local Records:</strong> ${escapeHtml(
    summary.totalCount
  )} | <strong>Overdue:</strong> ${escapeHtml(summary.overdueCount)} | <strong>Due Today:</strong> ${escapeHtml(
    summary.dueTodayCount
  )}</p>

  <div class="notice">
    <strong>Important Non-Submission &amp; Non-Escalation Notice:</strong> ${escapeHtml(
      NON_SUBMISSION_DISCLAIMER
    )}
  </div>
  <div class="notice">
    <strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_MINIMIZATION_NOTICE)}
  </div>

  <h2>Offline Citizen Filing Box (Fill on Paper Only)</h2>
  <ul>
    <li>Elector Name / EPIC Number: [FILL OFFLINE]</li>
    <li>Assembly / Parliamentary / Municipal Ward &amp; Constituency: [FILL OFFLINE]</li>
    <li>Contact Phone / Email for Official Portal Login: [FILL OFFLINE]</li>
  </ul>

  <h2>Recorded References &amp; Next-Stage Authorities</h2>
  <table>
    <thead>
      <tr>
        <th>Reference No.</th>
        <th>Filed Date</th>
        <th>Current Authority</th>
        <th>Next Follow-Up</th>
        <th>Next-Stage Authority</th>
        <th>Local Notes</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <h2>Official Complaint-Status Channels</h2>
  <ul>${channelsHtml}</ul>
</body>
</html>`;
}

/**
 * Returns the static overview & guidance summary for Issue #3349.
 */
export function getElectionComplaintTrackerOverview({
  jurisdictionCode = JURISDICTION_CODES.NATIONAL_ECI,
  complaintCategory = COMPLAINT_CATEGORIES.GENERAL_ELECTION_GRIEVANCE,
} = {}) {
  return {
    metadata: ISSUE_3349_METADATA,
    nonSubmissionDisclaimer: NON_SUBMISSION_DISCLAIMER,
    privacyMinimizationNotice: PRIVACY_MINIMIZATION_NOTICE,
    authorities: Object.values(ELECTION_AUTHORITIES),
    escalationChains: ELECTION_ESCALATION_CHAINS,
    nextStagePreview: getNextStageAuthorityGuidance({ complaintCategory }),
    officialChannels: getOfficialStatusChannels({ jurisdictionCode, complaintCategory }),
    sourceFreshness: evaluateSourceFreshness(),
  };
}

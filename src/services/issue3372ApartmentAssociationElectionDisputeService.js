/**
 * issue3372ApartmentAssociationElectionDisputeService.js
 *
 * Issue #3372: Apartment Association Election and Managing-Committee Dispute Procedure Guide.
 *
 * Explains the governance and dispute-resolution route for apartment association,
 * condominium, RWA, and cooperative housing society managing-committee elections
 * under applicable state law and registered bye-laws.
 *
 * Mandatory guardrails:
 * 1. Identify BOTH jurisdiction and legal structure BEFORE showing procedure
 *    (AOA under State Apartment Ownership Act vs. RWA under Societies Registration
 *    Act vs. Cooperative Housing Society under State Cooperative Societies Act vs.
 *    RERA Allottee Association).
 * 2. Explain notice, voter list, quorum, and objection stages grounded in
 *    authoritative statutory sources and registered bye-laws.
 * 3. Provide a neutral, non-partisan record checklist and verified `.gov.in` /
 *    `.nic.in` competent authority links.
 * 4. NEVER declare an election invalid without an official written decision from
 *    a competent statutory authority, Registrar, Prescribed Authority, RERA,
 *    Cooperative Court, or Civil Court.
 * 5. Never collect, store, or transmit sensitive PII (Aadhaar, PAN, IFSC, bank
 *    account numbers, phone numbers, emails, passwords, or OTPs); local tracker
 *    notes remain strictly in local browser storage with [FILL OFFLINE]
 *    placeholders in printable summaries.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3372_METADATA = Object.freeze({
  issueNumber: 3372,
  title: 'Apartment Association Election and Managing-Committee Dispute Procedure Guide',
  domain: 'apartment-association-election-disputes',
  regulators:
    'Competent Authority under State Apartment Ownership Acts / Registrar of Societies / State Co-operative Election Authority & RCS / State RERA / Civil & Cooperative Courts',
  lastVerified: '2026-12-17',
  requiresJurisdictionAndLegalStructureFirst: true,
  canDeclareElectionInvalidWithoutOfficialOrder: false,
  collectsSensitivePII: false,
  localOnlyStorage: true,
  remoteUploadEnabled: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_NOTES_LENGTH = 1500;
export const MAX_STATUS_NOTES = 50;
export const LOCAL_TRACKER_STORAGE_KEY = 'civic_apartment_election_dispute_tracker_v1';

export const NON_INVALIDATION_DISCLAIMER =
  'Important legal notice: Neither this guide, nor an individual apartment owner/member, nor a competing faction can declare a managing-committee or board election invalid on its own. Even where procedural objections (notice, voter roll, quorum, or scrutiny) are raised, an announced election outcome generally stands unless stayed or set aside by an official written order of the competent statutory authority, Registrar, Prescribed Authority, Cooperative Court, RERA, or Civil Court.';

export const JURISDICTION_STRUCTURE_GATE_NOTICE =
  'Identify both the State/UT jurisdiction and the association’s exact legal structure (registered Apartment Ownership Association, Society under Societies Registration Act, Cooperative Housing Society, or RERA Allottee Association) before following any election or dispute route, because each regime has different notice/quorum rules and a completely different competent forum.';

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter Aadhaar, PAN, bank account numbers, IFSC codes, phone numbers, email addresses, passwords, or OTPs. Keep flat numbers, member names, and candidate names offline in [FILL OFFLINE] paper fields only.';

export const NEUTRALITY_NOTICE =
  'Neutrality standard: Election records and statutory procedures apply equally to objecting members, candidates, Returning Officers, and outgoing/incoming Managing Committees. Preserve contemporaneous written evidence objectively without assuming misconduct before official review.';

export const JURISDICTIONS = Object.freeze({
  MAHARASHTRA: 'maharashtra',
  DELHI: 'delhi',
  KARNATAKA: 'karnataka',
  UTTAR_PRADESH: 'uttar_pradesh',
  HARYANA: 'haryana',
  TAMIL_NADU: 'tamil_nadu',
  WEST_BENGAL: 'west_bengal',
  OTHER_STATE: 'other_state',
});

export const LEGAL_STRUCTURES = Object.freeze({
  APARTMENT_OWNERSHIP_AOA: 'apartment_ownership_aoa',
  SOCIETIES_REGISTRATION_RWA: 'societies_registration_rwa',
  COOPERATIVE_HOUSING_SOCIETY: 'cooperative_housing_society',
  RERA_ALLOTTEE_ASSOCIATION: 'rera_allottee_association',
  UNREGISTERED_OR_UNKNOWN: 'unregistered_or_unknown',
});

export const ELECTION_STAGE_KEYS = Object.freeze({
  NOTICE: 'notice',
  VOTER_LIST: 'voter_list',
  QUORUM_AND_POLLING: 'quorum_and_polling',
  OBJECTION_AND_DISPUTE: 'objection_and_dispute',
});

export const ELECTION_VALIDITY_STATUSES = Object.freeze({
  UNCONTESTED_OR_NO_DISPUTE_REPORTED: 'UNCONTESTED_OR_NO_DISPUTE_REPORTED',
  CONTESTED_PENDING_OFFICIAL_REVIEW: 'CONTESTED_PENDING_OFFICIAL_REVIEW',
  UNDER_OFFICIAL_STAY_OR_INQUIRY: 'UNDER_OFFICIAL_STAY_OR_INQUIRY',
  SET_ASIDE_BY_COMPETENT_AUTHORITY: 'SET_ASIDE_BY_COMPETENT_AUTHORITY',
});

export const COMPETENT_DECISION_AUTHORITIES = Object.freeze({
  COMPETENT_AUTHORITY_APARTMENT_ACT: 'competent_authority_apartment_act',
  PRESCRIBED_AUTHORITY_OR_ROS: 'prescribed_authority_or_ros',
  REGISTRAR_OR_SCEA: 'registrar_or_scea',
  COOPERATIVE_COURT_OR_ARBITRATOR: 'cooperative_court_or_arbitrator',
  STATE_RERA: 'state_rera',
  CIVIL_COURT: 'civil_court',
});

export const TRACKER_STATUSES = Object.freeze({
  VERIFYING_JURISDICTION_AND_BYELAWS: 'VERIFYING_JURISDICTION_AND_BYELAWS',
  GATHERING_ELECTION_RECORDS: 'GATHERING_ELECTION_RECORDS',
  WRITTEN_OBJECTION_SUBMITTED_TO_RO: 'WRITTEN_OBJECTION_SUBMITTED_TO_RO',
  FILED_BEFORE_COMPETENT_AUTHORITY: 'FILED_BEFORE_COMPETENT_AUTHORITY',
  AWAITING_OFFICIAL_ORDER: 'AWAITING_OFFICIAL_ORDER',
  CLOSED_AFTER_OFFICIAL_DECISION: 'CLOSED_AFTER_OFFICIAL_DECISION',
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'india-code',
    name: 'India Code — Central & State Statutes Repository',
    authority: 'Ministry of Law and Justice, Government of India',
    officialUrl: 'https://www.indiacode.nic.in',
    jurisdictions: [
      JURISDICTIONS.MAHARASHTRA,
      JURISDICTIONS.DELHI,
      JURISDICTIONS.KARNATAKA,
      JURISDICTIONS.UTTAR_PRADESH,
      JURISDICTIONS.HARYANA,
      JURISDICTIONS.TAMIL_NADU,
      JURISDICTIONS.WEST_BENGAL,
      JURISDICTIONS.OTHER_STATE,
    ],
    legalStructures: [
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION,
    ],
    purpose:
      'Authoritative statutory text for the Societies Registration Act, 1860, RERA 2016, and State Apartment Ownership / Cooperative Societies Acts.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'services-india',
    name: 'National Portal of India — State Registrar & Housing Directory',
    authority: 'Government of India',
    officialUrl: 'https://services.india.gov.in',
    jurisdictions: [
      JURISDICTIONS.MAHARASHTRA,
      JURISDICTIONS.DELHI,
      JURISDICTIONS.KARNATAKA,
      JURISDICTIONS.UTTAR_PRADESH,
      JURISDICTIONS.HARYANA,
      JURISDICTIONS.TAMIL_NADU,
      JURISDICTIONS.WEST_BENGAL,
      JURISDICTIONS.OTHER_STATE,
    ],
    legalStructures: [
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
    ],
    purpose:
      'Official state-wise directory for Registrar of Societies, Housing Departments, and District Administration portals.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-sahakarayukta',
    name: 'Commissioner for Cooperation & Registrar of Cooperative Societies, Maharashtra',
    authority: 'Government of Maharashtra',
    officialUrl: 'https://sahakarayukta.maharashtra.gov.in',
    jurisdictions: [JURISDICTIONS.MAHARASHTRA],
    legalStructures: [
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    ],
    purpose:
      'Maharashtra Co-operative Societies Act, 1960 election rules, SCEA notifications, and Deputy Registrar / Competent Authority circulars.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-mahasahakar',
    name: 'MahaSahakar — Maharashtra Housing Society Model Bye-Laws & Election Guidance',
    authority: 'Cooperation, Marketing & Textiles Department, Maharashtra',
    officialUrl: 'https://mahasahakar.maharashtra.gov.in',
    jurisdictions: [JURISDICTIONS.MAHARASHTRA],
    legalStructures: [LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY],
    purpose:
      'Model Bye-Laws for Cooperative Housing Societies (notice, voter list, quorum, and Managing Committee election procedure).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-maharera',
    name: 'Maharashtra Real Estate Regulatory Authority (MahaRERA)',
    authority: 'Government of Maharashtra',
    officialUrl: 'https://maharera.mahaonline.gov.in',
    jurisdictions: [JURISDICTIONS.MAHARASHTRA],
    legalStructures: [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION],
    purpose:
      'RERA Sec. 11(4)(e) promoter obligation to enable formation of Association of Allottees and project handover complaints.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'delhi-rcs',
    name: 'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi',
    authority: 'Government of NCT of Delhi',
    officialUrl: 'https://rcs.delhi.gov.in',
    jurisdictions: [JURISDICTIONS.DELHI],
    legalStructures: [LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY],
    purpose:
      'Delhi Co-operative Societies Act, 2003 (Sec. 35, Sec. 70), DCS Rules, 2007 Schedule II election rules, and RCS arbitration.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'delhi-rera',
    name: 'Real Estate Regulatory Authority (RERA), NCT of Delhi',
    authority: 'Government of NCT of Delhi',
    officialUrl: 'https://rera.delhi.gov.in',
    jurisdictions: [JURISDICTIONS.DELHI],
    legalStructures: [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION],
    purpose: 'Allottee association formation and promoter handover complaints in Delhi.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ka-sahakara',
    name: 'Department of Cooperation & RCS, Karnataka',
    authority: 'Government of Karnataka',
    officialUrl: 'https://sahakara.karnataka.gov.in',
    jurisdictions: [JURISDICTIONS.KARNATAKA],
    legalStructures: [LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY],
    purpose:
      'Karnataka Co-operative Societies Act, 1959 & Co-operative Election Authority rules for housing society elections and Sec. 70 disputes.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ka-rera',
    name: 'Karnataka Real Estate Regulatory Authority (K-RERA)',
    authority: 'Government of Karnataka',
    officialUrl: 'https://rera.karnataka.gov.in',
    jurisdictions: [JURISDICTIONS.KARNATAKA],
    legalStructures: [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION],
    purpose: 'RERA association formation and builder handover directions in Karnataka.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'up-jansunwai',
    name: 'JanSunwai / Integrated Grievance Redressal System, Uttar Pradesh',
    authority: 'Government of Uttar Pradesh',
    officialUrl: 'https://jansunwai.up.gov.in',
    jurisdictions: [JURISDICTIONS.UTTAR_PRADESH],
    legalStructures: [
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
    ],
    purpose:
      'Official UP grievance portal routing to Competent Authorities under UP Apartment Act, 2010 and Registrar/Deputy Registrar of Societies.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'hr-saral',
    name: 'Antyodaya-SARAL Haryana Portal (District Registrar of Firms & Societies)',
    authority: 'Government of Haryana',
    officialUrl: 'https://saralharyana.gov.in',
    jurisdictions: [JURISDICTIONS.HARYANA],
    legalStructures: [
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    ],
    purpose:
      'Haryana Registration and Regulation of Societies Act, 2012 filings, governing-body updates, and District Registrar services.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'hr-rera',
    name: 'Haryana Real Estate Regulatory Authority (HRERA)',
    authority: 'Government of Haryana',
    officialUrl: 'https://haryanarera.gov.in',
    jurisdictions: [JURISDICTIONS.HARYANA],
    legalStructures: [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION],
    purpose: 'Promoter transition and allottee association directions in Haryana.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'tn-rera',
    name: 'Tamil Nadu Real Estate Regulatory Authority (TNRERA)',
    authority: 'Government of Tamil Nadu',
    officialUrl: 'https://www.rera.tn.gov.in',
    jurisdictions: [JURISDICTIONS.TAMIL_NADU],
    legalStructures: [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION],
    purpose: 'Allottee association formation and handover grievance redressal in Tamil Nadu.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'wb-cooperation',
    name: 'Department of Cooperation, Government of West Bengal',
    authority: 'Government of West Bengal',
    officialUrl: 'https://cooperation.wb.gov.in',
    jurisdictions: [JURISDICTIONS.WEST_BENGAL],
    legalStructures: [LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY],
    purpose:
      'West Bengal Co-operative Societies Act, 2006 & West Bengal Co-operative Election Commission procedures.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ecourts-portal',
    name: 'eCourts Services — District & Civil Courts Portal',
    authority: 'eCommittee, Supreme Court of India',
    officialUrl: 'https://ecourts.gov.in',
    jurisdictions: [
      JURISDICTIONS.MAHARASHTRA,
      JURISDICTIONS.DELHI,
      JURISDICTIONS.KARNATAKA,
      JURISDICTIONS.UTTAR_PRADESH,
      JURISDICTIONS.HARYANA,
      JURISDICTIONS.TAMIL_NADU,
      JURISDICTIONS.WEST_BENGAL,
      JURISDICTIONS.OTHER_STATE,
    ],
    legalStructures: [
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION,
    ],
    purpose:
      'Official case status and court order lookup where apartment association or society election disputes proceed in Civil Courts.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'nalsa-portal',
    name: 'National Legal Services Authority (NALSA)',
    authority: 'Government of India',
    officialUrl: 'https://nalsa.gov.in',
    jurisdictions: [
      JURISDICTIONS.MAHARASHTRA,
      JURISDICTIONS.DELHI,
      JURISDICTIONS.KARNATAKA,
      JURISDICTIONS.UTTAR_PRADESH,
      JURISDICTIONS.HARYANA,
      JURISDICTIONS.TAMIL_NADU,
      JURISDICTIONS.WEST_BENGAL,
      JURISDICTIONS.OTHER_STATE,
    ],
    legalStructures: [
      LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION,
    ],
    purpose: 'Pre-litigation mediation, Lok Adalat, and legal aid clinics for eligible citizens.',
    lastVerified: '2026-12-17',
  }),
]);

export const LEGAL_STRUCTURE_DESCRIPTIONS = Object.freeze({
  [LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA]: Object.freeze({
    key: LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    label: 'Apartment Owners Association / Condominium (State Apartment Ownership Act)',
    verificationDocuments: [
      'Registered Deed of Apartment / Declaration under the applicable State Apartment Ownership Act',
      'Registered Association Bye-Laws (and amendments) filed with the Competent Authority / Sub-Registrar',
    ],
    governingPrinciple:
      'Governed by the applicable State Apartment Ownership Act, Rules, registered Declaration, and Bye-Laws. Cooperative Registrar / SCEA rules do NOT automatically apply unless the complex is registered as a Cooperative Housing Society.',
  }),
  [LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA]: Object.freeze({
    key: LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
    label: 'Resident Welfare Association / Apartment Society (Societies Registration Act)',
    verificationDocuments: [
      'Certificate of Registration under the Societies Registration Act, 1860 or State Societies Act',
      'Certified Memorandum of Association (MoA) and Registered Rules/Bye-Laws',
      'Annual List of Governing Body members filed with the Registrar of Societies',
    ],
    governingPrinciple:
      'Governed by the Societies Registration Act (Central/State) and its registered Rules/Bye-Laws. Election filings go to the Registrar / District Registrar of Societies; statutory election challenges go to the Prescribed Authority (where provided by state amendment) or Civil Court.',
  }),
  [LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY]: Object.freeze({
    key: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
    label: 'Co-operative Housing Society (CHS / CGHS under State Cooperative Societies Act)',
    verificationDocuments: [
      'Cooperative Society Registration Certificate issued by the Registrar of Cooperative Societies (RCS)',
      'Approved Bye-Laws (or adopted State Model Bye-Laws)',
      'Share Certificate / Member Register showing society membership',
    ],
    governingPrinciple:
      'Governed by the State Cooperative Societies Act, State Cooperative Election Rules / State Cooperative Election Authority (SCEA), and approved Bye-Laws. Election disputes follow statutory Cooperative Court / Registrar / Arbitrator routes rather than ordinary RWA rules.',
  }),
  [LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION]: Object.freeze({
    key: LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION,
    label: 'Association of Allottees in Transition / Handover (RERA, 2016 Sec. 11(4)(e))',
    verificationDocuments: [
      'RERA Project Registration details and Builder-Buyer Agreement / Allotment Letter',
      'Occupancy Certificate (OC) / Completion status and promoter notice on forming the Association of Allottees',
      'Draft or registered AOA/Society formation documents',
    ],
    governingPrinciple:
      'While RERA Sec. 11(4)(e) obligates the promoter to enable formation of an association of allottees within the statutory timeline, internal elections once registered follow the chosen state legal vehicle (AOA, Society, or CHS) and its registered bye-laws.',
  }),
  [LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN]: Object.freeze({
    key: LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN,
    label: 'Unregistered Group or Legal Structure Not Yet Verified',
    verificationDocuments: [
      'Search society/AOA registration number on notice board, maintenance receipt, or state portal',
      'Obtain copy of Deed of Declaration, Registration Certificate, or RERA project filing before invoking any statutory election forum',
    ],
    governingPrinciple:
      'An informal or unregistered committee cannot be routed accurately until you confirm whether a registered AOA, Society, or Cooperative Housing Society exists.',
  }),
});

const JURISDICTION_LABELS = Object.freeze({
  [JURISDICTIONS.MAHARASHTRA]: 'Maharashtra',
  [JURISDICTIONS.DELHI]: 'NCT of Delhi',
  [JURISDICTIONS.KARNATAKA]: 'Karnataka',
  [JURISDICTIONS.UTTAR_PRADESH]: 'Uttar Pradesh',
  [JURISDICTIONS.HARYANA]: 'Haryana',
  [JURISDICTIONS.TAMIL_NADU]: 'Tamil Nadu',
  [JURISDICTIONS.WEST_BENGAL]: 'West Bengal',
  [JURISDICTIONS.OTHER_STATE]: 'Other Indian State / UT',
});

/**
 * Jurisdiction-and-structure-specific statutory profiles.
 */
const GOVERNANCE_PROFILES = Object.freeze({
  [`${JURISDICTIONS.MAHARASHTRA}:${LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA}`]: Object.freeze({
    statute: 'Maharashtra Apartment Ownership Act, 1970 & Rules, 1972 (with registered Declaration & Bye-Laws)',
    competentForum:
      'Competent Authority / Deputy Registrar notified under the Maharashtra Apartment Ownership Act (for specified regulatory/bye-law compliance) and Competent Civil Court for declaration/election validity adjudication.',
    noticeRuleSummary:
      'Notice of the annual or special meeting of the Association of Apartment Owners must follow the registered Bye-Laws (typically written notice with clear agenda, date, time, venue, and election schedule served on recorded apartment owners and displayed prominently).',
    voterListRuleSummary:
      'Voting rights attach to apartment ownership recorded under the Deed of Apartment / Index II and Association Register; under MAOA Sec. 3(f)/bye-laws, voting percentage or one-vote-per-apartment depends on the registered Declaration and Bye-Laws. Co-owners typically exercise a single joint/authorized vote.',
    quorumRuleSummary:
      'Quorum is governed strictly by the registered Bye-Laws (often percentage of total apartment owners or percentage of undivided interest). Check whether registered Bye-Laws specify an adjourned meeting rule before assuming adjourned quorum applies to elections.',
    disputeRouteSummary:
      'Submit a written objection with proof to the Election/Presiding Officer at the meeting, then pursue statutory representation before the designated Competent Authority (where applicable) or an election/declaration suit in the Civil Court.',
  }),
  [`${JURISDICTIONS.MAHARASHTRA}:${LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY}`]: Object.freeze({
    statute:
      'Maharashtra Co-operative Societies Act, 1960 (Sec. 73CB, Sec. 154B-19/20, Sec. 91), MCS (Election to Committee) Rules, 2014 & Model Bye-Laws',
    competentForum:
      'State Co-operative Election Authority (SCEA) / Returning Officer (during election process up to declaration) and Co-operative Court under Sec. 91 of the MCS Act, 1960 (post-declaration election disputes).',
    noticeRuleSummary:
      'Elections to the Managing Committee are conducted under SCEA supervision/rules (with simplified procedures for smaller housing societies below statutory member thresholds as notified under MCS Rules, 2014), with statutory notice periods for provisional voter list, nominations, and general body/polling dates.',
    voterListRuleSummary:
      'Provisional voter list is prepared by the society/Returning Officer as of the statutory cut-off date, published for claims and objections, and finalized by the Returning Officer after hearing objections. Active/non-defaulter eligibility and associate-member voting restrictions depend on Sec. 27 & Sec. 154B-10/11 of the MCS Act.',
    quorumRuleSummary:
      'For General Body meetings, Model Bye-Laws prescribe quorum (typically 2/3rds or 20 members whichever is less, with 30-minute adjournment provisions where applicable); for SCEA-conducted committee polls, statutory polling & counting rules apply regardless of AGM attendance.',
    disputeRouteSummary:
      'Objections to the provisional voter list or nomination scrutiny must be raised before the Returning Officer within the notified window; post-result challenges to an election must be filed as an election dispute before the Co-operative Court under Sec. 91 within the statutory limitation period.',
  }),
  [`${JURISDICTIONS.UTTAR_PRADESH}:${LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA}`]: Object.freeze({
    statute:
      'Uttar Pradesh Apartment (Promotion of Construction, Ownership and Maintenance) Act, 2010, UP Apartment Rules, 2011 & UP Model Bye-Laws',
    competentForum:
      'Competent Authority designated under the UP Apartment Act, 2010 (e.g., Vice Chairman of Development Authority / CEO of Industrial Development Authority / District Magistrate as notified) and Registrar of Societies (where the AOA is also registered under the Societies Registration Act, 1860 — UP Amendment Sec. 25 Prescribed Authority/SDM) or Civil Court.',
    noticeRuleSummary:
      'Under the UP Model Bye-Laws, Board of Management elections occur at the AGM (or notified election schedule) with advance written notice (typically 14–21 days per bye-laws/Rules) specifying agenda, retiring office-bearers, nomination schedule, and neutral Election Officer details.',
    voterListRuleSummary:
      'Only bona fide apartment owners (registered conveyance deed / recorded owners per Act & Model Bye-Laws) are eligible; one vote per apartment (or undivided share percentage where bye-laws specify), and co-owners must designate one voter. Check Model Bye-Law provisions on clearance of undisputed common-area dues.',
    quorumRuleSummary:
      'Check the registered UP AOA Bye-Laws (commonly 1/3rd or specified percentage of total apartment owners for initial AGM quorum, and rules governing adjournment and reconvened meeting validity).',
    disputeRouteSummary:
      'Lodge written objections with the Election Officer/Returning Officer before declaration; post-election statutory disputes regarding office-bearer elections in UP societies/AOAs go to the Prescribed Authority (SDM) under Sec. 25 of the Societies Registration Act (as amended in UP), the Competent Authority under UP Apartment Act, or Civil Court.',
  }),
  [`${JURISDICTIONS.DELHI}:${LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY}`]: Object.freeze({
    statute:
      'Delhi Co-operative Societies Act, 2003 (Sec. 35, Sec. 70), DCS Rules, 2007 (Schedule II Election Procedure)',
    competentForum:
      'Returning Officer appointed under DCS Act Sec. 35 / DCS Rules Schedule II, Registrar of Cooperative Societies (RCS Delhi), and Arbitrator under Sec. 70 of the DCS Act, 2003 (with appeal to Delhi Co-operative Tribunal).',
    noticeRuleSummary:
      'Under DCS Rules, 2007 Schedule II, the Returning Officer issues a formal election programme notice (calling special general body / polling schedule) with statutory clear days for provisional voter list inspection, objections, nominations, scrutiny, withdrawal, and polling.',
    voterListRuleSummary:
      'Provisional list of eligible members (identifying defaulters only after statutory notice and cut-off compliance) is displayed for member objections; the Returning Officer decides objections and publishes the final electoral roll.',
    quorumRuleSummary:
      'Schedule II election polling follows statutory polling hours and Returning Officer supervision rather than informal hand-votes; general body meetings follow statutory quorum rules under the DCS Rules and registered society bye-laws.',
    disputeRouteSummary:
      'Raise voter-list or nomination objections in writing before the Returning Officer within Schedule II timelines; after declaration, file a statutory dispute under Sec. 70 of the DCS Act, 2003 before the RCS Delhi for reference to arbitration.',
  }),
  [`${JURISDICTIONS.HARYANA}:${LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA}`]: Object.freeze({
    statute:
      'Haryana Registration and Regulation of Societies Act, 2012 (HRRS Act, Sec. 39–40) & HRRS Rules, 2012',
    competentForum:
      'District Registrar of Firms & Societies (under HRRS Act Sec. 40 for inquiry/reference of election disputes) with statutory appeal to the State Registrar of Societies / Registrar General.',
    noticeRuleSummary:
      'Governing Body / Collegium elections must follow the registered Bye-Laws and HRRS Act timelines, including advance written notice to all valid members/collegium members and appointment of an independent Returning Officer.',
    voterListRuleSummary:
      'Society maintains a member/collegium register; provisional list is circulated for objections before finalization. Any exclusion for unpaid dues must strictly satisfy the notice/grace-period clauses in the registered Bye-Laws.',
    quorumRuleSummary:
      'Quorum follows the registered Bye-Laws and HRRS Act provisions for General Body / Collegium meetings and Governing Body elections.',
    disputeRouteSummary:
      'File written objections with the Returning Officer; if unresolved after declaration, a statutory reference/petition may be moved under Sec. 40 of the HRRS Act, 2012 before the District Registrar of Societies within the prescribed time.',
  }),
  [`${JURISDICTIONS.KARNATAKA}:${LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA}`]: Object.freeze({
    statute:
      'Karnataka Apartment Ownership Act, 1972 (KAOA) & Rules, 1975 (registered Deed of Apartment & Bye-Laws)',
    competentForum:
      'Civil Court having territorial jurisdiction (note: KAOA does not vest the Cooperative Registrar or Karnataka Societies Registrar with general supervisory jurisdiction over pure KAOA condominiums).',
    noticeRuleSummary:
      'Notice of the Annual General Meeting and Board of Managers election must adhere strictly to the registered Bye-Laws annexed to the Deed of Declaration.',
    voterListRuleSummary:
      'Voting weightage in a KAOA association is linked to the percentage of undivided interest in common areas and facilities specified in the registered Declaration, unless otherwise validly provided in registered Bye-Laws.',
    quorumRuleSummary:
      'Quorum is calculated strictly as defined in the registered KAOA Bye-Laws (frequently based on percentage of total undivided interest or majority of apartment owners).',
    disputeRouteSummary:
      'Record contemporaneous written objections with the Presiding/Election Officer; because KAOA has no dedicated Cooperative Registrar tribunal, unresolved election validity disputes are adjudicated by the competent Civil Court.',
  }),
  [`${JURISDICTIONS.KARNATAKA}:${LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA}`]: Object.freeze({
    statute:
      'Karnataka Societies Registration Act, 1960 (KSRA) & Rules, 1961 (note: verify whether residential apartment association eligibility under KSRA vs. KAOA is settled in the association’s registration)',
    competentForum:
      'District Registrar of Societies (for Sec. 25 inquiry into constitution/working/financials and annual list filings under Sec. 13) and Competent Civil Court for election validity suits.',
    noticeRuleSummary:
      'AGM/election notice must comply with the registered Memorandum & Rules/Bye-Laws (typically 14–21 days clear notice with agenda and election schedule).',
    voterListRuleSummary:
      'Membership register must match admitted members under the registered Rules; provisional roll verification prevents disenfranchisement disputes.',
    quorumRuleSummary:
      'Initial and adjourned quorum thresholds are governed by the registered Rules/Bye-Laws of the Society.',
    disputeRouteSummary:
      'Submit written objection to the Election Officer/Committee; escalate administrative/record violations to the District Registrar under KSRA Sec. 25 or file a declaratory/injunction suit in Civil Court.',
  }),
  [`${JURISDICTIONS.TAMIL_NADU}:${LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA}`]: Object.freeze({
    statute: 'Tamil Nadu Apartment Ownership Act, 2022 & Rules / Registered Association Bye-Laws',
    competentForum:
      'Competent Authority notified under the Tamil Nadu Apartment Ownership Act, 2022 (for statutory compliance/orders under the Act) and Competent Civil Court for civil/declaratory disputes.',
    noticeRuleSummary:
      'Written AGM/election notice, agenda, and Returning Officer/schedule disclosure must comply with the registered Bye-Laws and Tamil Nadu statutory rules.',
    voterListRuleSummary:
      'Apartment owners recorded with the Association form the electoral roll (one vote per apartment or share weightage per registered Bye-Laws; co-owners vote through one authorized representative).',
    quorumRuleSummary:
      'Quorum and adjourned-meeting thresholds follow the registered Association Bye-Laws and applicable state rules.',
    disputeRouteSummary:
      'Preserve written objections with acknowledgement at the election; escalate statutory bye-law/compliance disputes to the Competent Authority under the TN Apartment Ownership Act, 2022 or Civil Court.',
  }),
});

function buildFallbackProfile(jurisdiction, legalStructure) {
  const stateLabel = JURISDICTION_LABELS[jurisdiction] || JURISDICTION_LABELS[JURISDICTIONS.OTHER_STATE];
  const structureDesc = LEGAL_STRUCTURE_DESCRIPTIONS[legalStructure];

  if (legalStructure === LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY) {
    return {
      statute: `${stateLabel} Co-operative Societies Act, Cooperative Election Rules & Approved Society Bye-Laws`,
      competentForum:
        'Returning Officer / State Cooperative Election Authority (during poll), Registrar of Cooperative Societies (RCS), and Cooperative Court / Arbitrator under the State Cooperative Act.',
      noticeRuleSummary:
        'Election schedule and General Body notice must follow the statutory clear days and mode of service prescribed in the State Cooperative Rules and approved Society Bye-Laws.',
      voterListRuleSummary:
        'Provisional list of eligible members is published for objections, defaulter exclusions require strict statutory notice compliance, and the Returning Officer certifies the final electoral roll.',
      quorumRuleSummary:
        'Quorum for AGM/polling and adjourned-meeting rules are governed by the State Cooperative Societies Act, Election Rules, and registered Bye-Laws.',
      disputeRouteSummary:
        'Lodge contemporaneous written objections with the Returning Officer; file an election dispute before the statutory Cooperative Court / Registrar / Arbitrator within the state statutory limitation period.',
    };
  }

  if (legalStructure === LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA) {
    return {
      statute: `Societies Registration Act, 1860 (as applicable in ${stateLabel}) / State Societies Registration Act & Registered Bye-Laws`,
      competentForum:
        'Registrar / District Registrar of Societies (for annual governing-body list filings & statutory inquiry where provided) and Competent Civil Court (or Prescribed Authority where state amendment provides).',
      noticeRuleSummary:
        'Follow the exact clear-days notice, service mode (registered post/email/notice board as permitted), and agenda requirements in the Society’s registered Rules/Bye-Laws.',
      voterListRuleSummary:
        'Verify eligibility strictly against the Membership Register and registered Bye-Laws; publish a provisional voter list and resolve objections before nominations close.',
      quorumRuleSummary:
        'Initial quorum, waiting period, and adjourned-meeting quorum must strictly match the Society’s registered Rules/Bye-Laws.',
      disputeRouteSummary:
        'Submit dated written objections to the Election Officer; escalate statutory filing irregularities to the Registrar of Societies or challenge the election before the Prescribed Authority / Civil Court.',
    };
  }

  if (legalStructure === LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION) {
    return {
      statute: `Real Estate (Regulation and Development) Act, 2016 (RERA Sec. 11(4)(e), Sec. 17) & ${stateLabel} RERA Rules`,
      competentForum:
        `${stateLabel} RERA Authority (for promoter delay/refusal to form association or hand over records/corpus) and the statutory forum of the registered association (AOA/Society/CHS) once formed.`,
      noticeRuleSummary:
        'Promoter or ad-hoc allottees convening the inaugural formation/election meeting must give transparent written notice to all recorded allottees with proposed draft bye-laws and election schedule.',
      voterListRuleSummary:
        'Electoral roll comprises bona fide allottees/owners per RERA allotment/sale records (one vote per unit unless registered bye-laws state otherwise).',
      quorumRuleSummary:
        'Inaugural association formation requires compliance with RERA state rules / registered association bye-laws; record attendance sheets with unit numbers and signatures.',
      disputeRouteSummary:
        'If the promoter obstructs formation or withholds records/handover, file a RERA complaint; if internal election disputes arise after registration, route them under the registered AOA/Society/CHS law.',
    };
  }

  return {
    statute: `${stateLabel} Apartment Ownership Act, Rules & Registered Declaration / Bye-Laws`,
    competentForum:
      'Competent Authority designated under the applicable State Apartment Ownership Act (if notified in the state) and Competent Civil Court.',
    noticeRuleSummary:
      'Written AGM/election notice must follow the registered Declaration and Bye-Laws (clear days, agenda, nomination schedule, and neutral Election Officer appointment).',
    voterListRuleSummary:
      'Voting rights derive from apartment ownership/undivided interest under the registered Deed of Apartment and Association Register, with a transparent provisional-to-final roll process.',
    quorumRuleSummary:
      'Quorum and any adjourned-meeting quorum depend strictly on the registered Apartment Association Bye-Laws and State Act/Rules.',
    disputeRouteSummary:
      `Preserve written objections with the Election Officer; ${structureDesc ? 'verify registered Bye-Laws and ' : ''}approach the notified Competent Authority or Civil Court for binding adjudication.`,
  };
}

export const NEUTRAL_RECORD_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'rec_registration_certificate',
    category: 'governance_charter',
    label: 'Certificate of Registration / Registered Deed of Declaration confirming legal structure',
    usefulForBothSides:
      'Establishes whether the association is an AOA, Societies Act RWA, Cooperative Housing Society, or RERA association.',
  }),
  Object.freeze({
    id: 'rec_certified_byelaws',
    category: 'governance_charter',
    label: 'Certified copy of registered Bye-Laws / MoA & Rules (including approved amendments)',
    usefulForBothSides:
      'Determines binding notice days, voter eligibility, proxy rules, quorum thresholds, and committee term length.',
  }),
  Object.freeze({
    id: 'rec_ro_appointment_resolution',
    category: 'notice_and_schedule',
    label: 'Managing Committee / Board resolution appointing Returning Officer & approving election calendar',
    usefulForBothSides:
      'Shows authority to call the election and neutrality/mandate of the Returning Officer.',
  }),
  Object.freeze({
    id: 'rec_notice_and_dispatch_proof',
    category: 'notice_and_schedule',
    label: 'Signed Election / AGM Notice with proof of service (notice board photo, email/dispatch logs, dates)',
    usefulForBothSides:
      'Verifies whether required clear days’ notice and prescribed modes of service were met.',
  }),
  Object.freeze({
    id: 'rec_provisional_voter_list',
    category: 'voter_roll',
    label: 'Provisional Voter List with date of publication and cut-off date basis',
    usefulForBothSides:
      'Allows objective verification of who was included/excluded and whether objection time was given.',
  }),
  Object.freeze({
    id: 'rec_voter_objections_and_final_roll',
    category: 'voter_roll',
    label: 'Written claims/objections to voter list, Returning Officer disposal notes, and Final Voter List',
    usefulForBothSides:
      'Demonstrates whether exclusions (e.g., co-owner authorization or arrears notice) followed bye-laws.',
  }),
  Object.freeze({
    id: 'rec_nominations_and_scrutiny',
    category: 'nominations_and_quorum',
    label: 'Nomination register, scrutiny rulings (with reasons for any rejection), withdrawals & final candidate list',
    usefulForBothSides:
      'Provides transparent audit trail of candidate eligibility and Returning Officer decisions.',
  }),
  Object.freeze({
    id: 'rec_quorum_attendance_sheet',
    category: 'nominations_and_quorum',
    label: 'Signed Attendance / Quorum Register (initial meeting and adjourned session, if adjourned)',
    usefulForBothSides:
      'Proves whether valid quorum existed at the start and during election resolutions.',
  }),
  Object.freeze({
    id: 'rec_result_sheet_and_minutes',
    category: 'polling_and_minutes',
    label: 'Signed Returning Officer Result Sheet / Tally Sheet and certified AGM/Election Minutes',
    usefulForBothSides:
      'Documents total votes polled, invalid/rejected ballots, candidate tallies, and official declaration.',
  }),
  Object.freeze({
    id: 'rec_written_objections_receipts',
    category: 'objections_and_filings',
    label: 'Contemporaneous written objections submitted to Returning Officer/Committee with dated receipts',
    usefulForBothSides:
      'Establishes whether grievances were raised promptly and how the Returning Officer responded.',
  }),
  Object.freeze({
    id: 'rec_statutory_filings_orders',
    category: 'objections_and_filings',
    label: 'Statutory governing-body filing receipts (RoS/RCS/Competent Authority) and any official stay/order copy',
    usefulForBothSides:
      'Confirms whether any competent authority has received filings or issued an official order.',
  }),
]);

const PROHIBITED_KEY_FRAGMENTS = Object.freeze([
  'aadhaar',
  'aadhar',
  'pan',
  'ifsc',
  'bankaccount',
  'accountnumber',
  'password',
  'otp',
  'biometric',
  'phone',
  'mobile',
  'email',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-AADHAAR]' },
  { regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g, replacement: '[REDACTED-PAN]' },
  { regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g, replacement: '[REDACTED-IFSC]' },
  { regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, replacement: '[REDACTED-EMAIL]' },
]);

/**
 * Checks whether arbitrary text contains sensitive PII patterns.
 */
export function containsSensitivePII(text = '') {
  if (typeof text !== 'string' || !text.trim()) return false;
  return SENSITIVE_TEXT_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

/**
 * Redacts Aadhaar, PAN, IFSC, phone numbers, and email addresses from text.
 */
export function redactSensitiveText(text = '') {
  if (typeof text !== 'string') return '';
  let result = text;
  for (const { regex, replacement } of SENSITIVE_TEXT_PATTERNS) {
    regex.lastIndex = 0;
    result = result.replace(regex, replacement);
  }
  return result.trim();
}

/**
 * Recursively rejects payloads containing prohibited PII keys.
 */
export function assertNoProhibitedPiiKeys(value) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) assertNoProhibitedPiiKeys(item);
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    const normalized = key.toLowerCase();
    if (PROHIBITED_KEY_FRAGMENTS.some((frag) => normalized.includes(frag))) {
      throw new Error(`Prohibited PII field "${key}" is not allowed in local tracker payloads.`);
    }
    assertNoProhibitedPiiKeys(nested);
  }
}

/**
 * Evaluates whether an official source verification date is fresh or stale.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const parsed = Date.parse(String(lastVerifiedDate || ''));
  if (Number.isNaN(parsed)) {
    return {
      valid: false,
      stale: true,
      ageDays: null,
      maxAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }
  const ageDays = Math.max(0, Math.floor((referenceDate.getTime() - parsed) / (1000 * 60 * 60 * 24)));
  return {
    valid: true,
    stale: ageDays > MAX_SOURCE_AGE_DAYS,
    ageDays,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
  };
}

/**
 * Resolves a jurisdiction string into one of the supported jurisdiction keys, or null if missing.
 */
export function resolveJurisdiction(jurisdictionInput = '') {
  const raw = typeof jurisdictionInput === 'string' ? jurisdictionInput.trim().toLowerCase() : '';
  if (!raw) return null;
  if (raw === 'mh' || raw.includes('maharashtra') || raw.includes('mumbai') || raw.includes('pune')) {
    return JURISDICTIONS.MAHARASHTRA;
  }
  if (raw === 'dl' || raw.includes('delhi') || raw.includes('nct')) return JURISDICTIONS.DELHI;
  if (raw === 'ka' || raw.includes('karnataka') || raw.includes('bengaluru') || raw.includes('bangalore')) {
    return JURISDICTIONS.KARNATAKA;
  }
  if (
    raw === 'up' ||
    raw.includes('uttar pradesh') ||
    raw.includes('uttar_pradesh') ||
    raw.includes('noida') ||
    raw.includes('ghaziabad') ||
    raw.includes('lucknow')
  ) {
    return JURISDICTIONS.UTTAR_PRADESH;
  }
  if (raw === 'hr' || raw.includes('haryana') || raw.includes('gurugram') || raw.includes('gurgaon') || raw.includes('faridabad')) {
    return JURISDICTIONS.HARYANA;
  }
  if (raw === 'tn' || raw.includes('tamil nadu') || raw.includes('tamil_nadu') || raw.includes('chennai')) {
    return JURISDICTIONS.TAMIL_NADU;
  }
  if (raw === 'wb' || raw.includes('west bengal') || raw.includes('west_bengal') || raw.includes('kolkata')) {
    return JURISDICTIONS.WEST_BENGAL;
  }
  if (raw === 'other' || raw === 'other_state' || raw.includes('other')) {
    return JURISDICTIONS.OTHER_STATE;
  }
  return JURISDICTIONS.OTHER_STATE;
}

/**
 * Resolves an association legal-structure input into a canonical LEGAL_STRUCTURES value, or null if missing.
 */
export function resolveLegalStructure(structureInput = '') {
  const raw = typeof structureInput === 'string' ? structureInput.trim().toLowerCase() : '';
  if (!raw) return null;
  if (
    raw === LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA ||
    raw.includes('aoa') ||
    raw.includes('apartment') ||
    raw.includes('condominium')
  ) {
    return LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA;
  }
  if (
    raw === LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY ||
    raw.includes('coop') ||
    raw.includes('co-op') ||
    raw.includes('chs') ||
    raw.includes('cghs')
  ) {
    return LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY;
  }
  if (
    raw === LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA ||
    raw.includes('rwa') ||
    raw.includes('societies_registration') ||
    raw.includes('1860') ||
    raw.includes('society')
  ) {
    return LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA;
  }
  if (
    raw === LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION ||
    raw.includes('rera') ||
    raw.includes('allottee') ||
    raw.includes('builder handover')
  ) {
    return LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION;
  }
  if (raw === LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN || raw.includes('unregistered') || raw.includes('unknown')) {
    return LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN;
  }
  return null;
}

/**
 * Identifies jurisdiction and legal structure FIRST before unlocking election procedures.
 */
export function identifyGovernanceFramework({ jurisdiction = '', legalStructure = '' } = {}) {
  const resolvedJurisdiction = resolveJurisdiction(jurisdiction);
  const resolvedStructure = resolveLegalStructure(legalStructure);

  const missingFields = [];
  if (!resolvedJurisdiction) missingFields.push('jurisdiction');
  if (!resolvedStructure || resolvedStructure === LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN) {
    missingFields.push('legalStructure');
  }

  const ready = missingFields.length === 0;
  const profileKey = ready ? `${resolvedJurisdiction}:${resolvedStructure}` : null;
  const profile = ready
    ? GOVERNANCE_PROFILES[profileKey] || buildFallbackProfile(resolvedJurisdiction, resolvedStructure)
    : null;

  return {
    ready,
    requiresJurisdictionAndLegalStructureFirst: true,
    missingFields,
    jurisdiction: resolvedJurisdiction,
    jurisdictionLabel: resolvedJurisdiction ? JURISDICTION_LABELS[resolvedJurisdiction] : null,
    legalStructure: resolvedStructure,
    legalStructureInfo: resolvedStructure ? LEGAL_STRUCTURE_DESCRIPTIONS[resolvedStructure] : null,
    profile,
    gateNotice: JURISDICTION_STRUCTURE_GATE_NOTICE,
    identificationPrompts: [
      {
        field: 'jurisdiction',
        prompt: 'Which State or Union Territory is the apartment complex located in?',
        options: Object.entries(JURISDICTION_LABELS).map(([key, label]) => ({ key, label })),
      },
      {
        field: 'legalStructure',
        prompt:
          'Under which Act is the association registered (check Registration Certificate / Deed of Declaration / Bye-Laws)?',
        options: Object.values(LEGAL_STRUCTURES).map((key) => ({
          key,
          label: LEGAL_STRUCTURE_DESCRIPTIONS[key].label,
          verificationDocuments: LEGAL_STRUCTURE_DESCRIPTIONS[key].verificationDocuments,
        })),
      },
    ],
  };
}

/**
 * Returns authoritative stage-by-stage guidance for notice, voter list, quorum, and objection stages.
 */
export function buildElectionStages(identification) {
  if (!identification?.ready || !identification.profile) {
    return [];
  }
  const { profile, legalStructureInfo } = identification;

  return [
    {
      stageKey: ELECTION_STAGE_KEYS.NOTICE,
      order: 1,
      title: 'Stage 1: Election Notice, Schedule & Returning Officer Appointment',
      authoritativeRule: profile.noticeRuleSummary,
      governingSource: profile.statute,
      keyChecks: [
        'Verify clear days’ notice required under the applicable Act, Rules, and registered Bye-Laws.',
        'Confirm notice includes agenda, election schedule (voter roll, nominations, scrutiny, withdrawal, polling), and venue.',
        'Confirm service via prescribed modes (notice board display plus email/post/hand delivery per Bye-Laws) and Returning Officer neutrality.',
      ],
    },
    {
      stageKey: ELECTION_STAGE_KEYS.VOTER_LIST,
      order: 2,
      title: 'Stage 2: Provisional & Final Voter List (Electoral Roll)',
      authoritativeRule: profile.voterListRuleSummary,
      governingSource: profile.statute,
      keyChecks: [
        'Check unit ownership/membership eligibility as of the statutory or bye-law cut-off date.',
        'Verify co-owner authorization (one vote per apartment/unit or percentage undivided interest per registered Declaration/Bye-Laws) and proxy permissions/restrictions.',
        'Confirm provisional roll publication, window for claims/objections, and any statutory notice required before disqualifying a member for arrears.',
      ],
    },
    {
      stageKey: ELECTION_STAGE_KEYS.QUORUM_AND_POLLING,
      order: 3,
      title: 'Stage 3: Nominations, Quorum, Polling & Counting',
      authoritativeRule: profile.quorumRuleSummary,
      governingSource: profile.statute,
      keyChecks: [
        'Verify nomination scrutiny decisions are recorded in writing with reasons under the Bye-Laws/Rules.',
        'Confirm initial quorum attendance and whether registered Bye-Laws allow an adjourned meeting for committee elections.',
        'Ensure secret ballot / prescribed voting method, candidate observer access during counting, and signed Returning Officer Result Sheet.',
      ],
    },
    {
      stageKey: ELECTION_STAGE_KEYS.OBJECTION_AND_DISPUTE,
      order: 4,
      title: 'Stage 4: Contemporaneous Objections & Statutory Dispute Resolution',
      authoritativeRule: profile.disputeRouteSummary,
      governingSource: `${profile.statute} — Forum: ${profile.competentForum}`,
      keyChecks: [
        'File a calm, factual written objection with the Returning Officer / Presiding Officer and retain a dated acknowledgement receipt.',
        `Follow the statutory forum strictly (${profile.competentForum}) within limitation periods.`,
        `Remember: ${legalStructureInfo.governingPrinciple}`,
        NON_INVALIDATION_DISCLAIMER,
      ],
    },
  ];
}

/**
 * Returns verified `.gov.in` / `.nic.in` competent authority links filtered by jurisdiction and legal structure.
 */
export function getCompetentAuthorityLinks(jurisdictionInput = '', structureInput = '') {
  const jurisdiction = resolveJurisdiction(jurisdictionInput);
  const structure = resolveLegalStructure(structureInput);

  return OFFICIAL_SOURCES.filter((source) => {
    const matchesJurisdiction = !jurisdiction || source.jurisdictions.includes(jurisdiction);
    const matchesStructure =
      !structure ||
      structure === LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN ||
      source.legalStructures.includes(structure);
    return matchesJurisdiction && matchesStructure;
  });
}

/**
 * Returns the complete procedure guide ONLY AFTER jurisdiction and legal structure are identified.
 */
export function getElectionProcedureGuide({ jurisdiction = '', legalStructure = '' } = {}) {
  const identification = identifyGovernanceFramework({ jurisdiction, legalStructure });

  if (!identification.ready) {
    return {
      issueNumber: ISSUE_3372_METADATA.issueNumber,
      procedureUnlocked: false,
      requiresIdentificationFirst: true,
      identification,
      nonInvalidationDisclaimer: NON_INVALIDATION_DISCLAIMER,
      privacyNotice: PRIVACY_NOTICE,
      neutralityNotice: NEUTRALITY_NOTICE,
      electionStages: [],
      neutralRecordChecklist: [],
      competentAuthorityLinks: getCompetentAuthorityLinks(
        identification.jurisdiction || '',
        identification.legalStructure || ''
      ),
    };
  }

  return {
    issueNumber: ISSUE_3372_METADATA.issueNumber,
    procedureUnlocked: true,
    requiresIdentificationFirst: false,
    identification,
    electionStages: buildElectionStages(identification),
    disputeRoute: {
      competentForum: identification.profile.competentForum,
      statute: identification.profile.statute,
      summary: identification.profile.disputeRouteSummary,
    },
    neutralRecordChecklist: NEUTRAL_RECORD_CHECKLIST,
    competentAuthorityLinks: getCompetentAuthorityLinks(
      identification.jurisdiction,
      identification.legalStructure
    ),
    nonInvalidationDisclaimer: NON_INVALIDATION_DISCLAIMER,
    privacyNotice: PRIVACY_NOTICE,
    neutralityNotice: NEUTRALITY_NOTICE,
    canDeclareElectionInvalidWithoutOfficialOrder: false,
  };
}

/**
 * Evaluates an election dispute scenario without EVER declaring an election invalid
 * unless an official written order from a competent authority/court is documented.
 */
export function evaluateElectionDisputeScenario(input = {}) {
  assertNoProhibitedPiiKeys(input);

  const identification = identifyGovernanceFramework({
    jurisdiction: input.jurisdiction || '',
    legalStructure: input.legalStructure || '',
  });

  if (!identification.ready) {
    return {
      issueNumber: ISSUE_3372_METADATA.issueNumber,
      procedureUnlocked: false,
      validityStatus: ELECTION_VALIDITY_STATUSES.CONTESTED_PENDING_OFFICIAL_REVIEW,
      declaredInvalid: false,
      requiresIdentificationFirst: true,
      identification,
      nextActions: [
        'Identify the State/UT jurisdiction and verify the association’s registration document (Deed of Declaration / Society Registration Certificate / Cooperative Registration Certificate) before choosing a dispute forum.',
      ],
      nonInvalidationDisclaimer: NON_INVALIDATION_DISCLAIMER,
    };
  }

  const flaggedStages = Array.isArray(input.flaggedStages)
    ? input.flaggedStages.filter((s) => Object.values(ELECTION_STAGE_KEYS).includes(s))
    : [];
  const hasWrittenObjection = Boolean(input.hasWrittenObjection);
  const hasOfficialDecision = Boolean(input.hasOfficialDecision);
  const hasOfficialStay = Boolean(input.hasOfficialStay);
  const decisionAuthorityType = Object.values(COMPETENT_DECISION_AUTHORITIES).includes(
    input.decisionAuthorityType
  )
    ? input.decisionAuthorityType
    : null;
  const officialOrderReference = redactSensitiveText(String(input.officialOrderReference || '').trim());

  let validityStatus = ELECTION_VALIDITY_STATUSES.UNCONTESTED_OR_NO_DISPUTE_REPORTED;
  let declaredInvalid = false;

  if (hasOfficialDecision && decisionAuthorityType && officialOrderReference.length >= 3) {
    validityStatus = ELECTION_VALIDITY_STATUSES.SET_ASIDE_BY_COMPETENT_AUTHORITY;
    declaredInvalid = true;
  } else if (hasOfficialStay && decisionAuthorityType && officialOrderReference.length >= 3) {
    validityStatus = ELECTION_VALIDITY_STATUSES.UNDER_OFFICIAL_STAY_OR_INQUIRY;
    declaredInvalid = false;
  } else if (flaggedStages.length > 0 || hasWrittenObjection || hasOfficialDecision || hasOfficialStay) {
    validityStatus = ELECTION_VALIDITY_STATUSES.CONTESTED_PENDING_OFFICIAL_REVIEW;
    declaredInvalid = false;
  }

  const nextActions = [];
  if (declaredInvalid) {
    nextActions.push(
      `Follow the official directions in order reference "${officialOrderReference}" issued by ${decisionAuthorityType} (e.g., fresh election schedule, caretaker/administrator directions, or statutory appeal timelines).`
    );
  } else {
    if (!hasWrittenObjection && flaggedStages.length > 0) {
      nextActions.push(
        'Submit a dated written objection citing specific Bye-Law / statutory clauses to the Returning Officer or Managing Committee and preserve an acknowledgement receipt.'
      );
    }
    nextActions.push(
      'Compile the neutral record checklist (notice proof, provisional/final voter roll, quorum register, scrutiny notes, result sheet, and minutes) objectively.'
    );
    nextActions.push(
      `Do NOT treat the election as automatically invalid. File an appropriate statutory petition/dispute before: ${identification.profile.competentForum}.`
    );
  }

  return {
    issueNumber: ISSUE_3372_METADATA.issueNumber,
    procedureUnlocked: true,
    jurisdiction: identification.jurisdiction,
    legalStructure: identification.legalStructure,
    statute: identification.profile.statute,
    competentForum: identification.profile.competentForum,
    flaggedStages,
    hasWrittenObjection,
    hasOfficialDecision,
    decisionAuthorityType,
    officialOrderReference: officialOrderReference || null,
    validityStatus,
    declaredInvalid,
    nextActions,
    competentAuthorityLinks: getCompetentAuthorityLinks(
      identification.jurisdiction,
      identification.legalStructure
    ),
    nonInvalidationDisclaimer: NON_INVALIDATION_DISCLAIMER,
  };
}

function resolveStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Creates and stores a privacy-safe local-only election record & dispute tracker.
 */
export function createLocalElectionDisputeTracker(
  {
    jurisdiction = JURISDICTIONS.MAHARASHTRA,
    legalStructure = LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    associationLabel = '[FILL OFFLINE: Association / Condominium Name]',
    status = TRACKER_STATUSES.VERIFYING_JURISDICTION_AND_BYELAWS,
  } = {},
  storage = null
) {
  assertNoProhibitedPiiKeys({ jurisdiction, legalStructure, associationLabel, status });

  const resolvedJurisdiction = resolveJurisdiction(jurisdiction) || JURISDICTIONS.MAHARASHTRA;
  const resolvedStructure = resolveLegalStructure(legalStructure) || LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA;
  const validStatus = Object.values(TRACKER_STATUSES).includes(status)
    ? status
    : TRACKER_STATUSES.VERIFYING_JURISDICTION_AND_BYELAWS;

  const cleanLabel = redactSensitiveText(associationLabel) || '[FILL OFFLINE: Association / Condominium Name]';
  const now = new Date().toISOString();

  const tracker = {
    version: 1,
    issueNumber: ISSUE_3372_METADATA.issueNumber,
    jurisdiction: resolvedJurisdiction,
    legalStructure: resolvedStructure,
    associationLabel: cleanLabel.slice(0, 140),
    status: validStatus,
    itemStates: {},
    notes: [],
    createdAt: now,
    updatedAt: now,
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(tracker));
  }
  return tracker;
}

/**
 * Reads the locally saved election dispute tracker.
 */
export function readSavedElectionDisputeTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return null;
  const raw = targetStorage.getItem(LOCAL_TRACKER_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    assertNoProhibitedPiiKeys(parsed);
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Toggles completion state for a neutral record checklist item in local storage.
 */
export function toggleElectionChecklistItem(tracker, itemId, completed, storage = null) {
  if (!tracker || typeof tracker !== 'object') {
    throw new Error('Valid election tracker object is required.');
  }
  const knownItem = NEUTRAL_RECORD_CHECKLIST.some((item) => item.id === itemId);
  if (!knownItem) {
    throw new Error(`Unknown neutral record checklist item: ${itemId}`);
  }

  const updated = {
    ...tracker,
    itemStates: {
      ...(tracker.itemStates || {}),
      [itemId]: Boolean(completed),
    },
    updatedAt: new Date().toISOString(),
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Adds a redacted, bounded status note to the local tracker.
 */
export function addElectionDisputeNote(tracker, noteText, nextStatus = null, storage = null) {
  if (!tracker || typeof tracker !== 'object') {
    throw new Error('Valid election tracker object is required.');
  }
  const cleanText = redactSensitiveText(String(noteText || '').trim()).slice(0, MAX_NOTES_LENGTH);
  if (!cleanText) {
    throw new Error('Note text cannot be empty.');
  }

  const validStatus =
    nextStatus && Object.values(TRACKER_STATUSES).includes(nextStatus) ? nextStatus : tracker.status;

  const existingNotes = Array.isArray(tracker.notes) ? tracker.notes : [];
  const nextNotes = [
    ...existingNotes,
    {
      id: `note_${existingNotes.length + 1}`,
      status: validStatus,
      text: cleanText,
      createdAt: new Date().toISOString(),
    },
  ].slice(-MAX_STATUS_NOTES);

  const updated = {
    ...tracker,
    status: validStatus,
    notes: nextNotes,
    updatedAt: new Date().toISOString(),
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Clears the locally stored election dispute tracker.
 */
export function clearSavedElectionDisputeTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.removeItem(LOCAL_TRACKER_STORAGE_KEY);
  }
}

/**
 * Generates an XSS-safe printable HTML neutral election record packet with [FILL OFFLINE] placeholders.
 */
export function buildPrintableElectionDisputeSummaryHtml(tracker = {}) {
  const guide = getElectionProcedureGuide({
    jurisdiction: tracker.jurisdiction || JURISDICTIONS.MAHARASHTRA,
    legalStructure: tracker.legalStructure || LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
  });
  const identification = guide.identification;
  const itemStates = tracker.itemStates && typeof tracker.itemStates === 'object' ? tracker.itemStates : {};
  const associationLabel = redactSensitiveText(
    tracker.associationLabel || '[FILL OFFLINE: Association / Condominium Name]'
  );

  const checklistHtml = NEUTRAL_RECORD_CHECKLIST.map((item) => {
    const mark = itemStates[item.id] ? '[COLLECTED]' : '[PENDING]';
    return `<li><strong>${escapeHtml(mark)}</strong> ${escapeHtml(item.label)} — <em>${escapeHtml(
      item.usefulForBothSides
    )}</em></li>`;
  }).join('');

  const stagesHtml = guide.electionStages
    .map(
      (stage) =>
        `<li><strong>${escapeHtml(stage.title)}:</strong> ${escapeHtml(stage.authoritativeRule)}</li>`
    )
    .join('');

  const linksHtml = guide.competentAuthorityLinks
    .map(
      (src) =>
        `<li><strong>${escapeHtml(src.name)}</strong> (${escapeHtml(src.authority)}): ${escapeHtml(
          src.officialUrl
        )}</li>`
    )
    .join('');

  const notesHtml =
    Array.isArray(tracker.notes) && tracker.notes.length
      ? `<ul>${tracker.notes
          .map(
            (n) =>
              `<li><strong>${escapeHtml(n.status)}</strong> (${escapeHtml(n.createdAt)}): ${escapeHtml(
                redactSensitiveText(n.text)
              )}</li>`
          )
          .join('')}</ul>`
      : '<p>No status notes recorded yet.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3372_METADATA.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.5; max-width: 840px; margin: 24px auto; padding: 0 16px; color: #111827; }
    .notice { border: 1px solid #d97706; background: #fffbeb; padding: 12px; margin: 12px 0; border-radius: 6px; }
    .offline-box { border: 1px dashed #6b7280; padding: 12px; margin: 12px 0; }
    h1, h2 { color: #0f172a; }
  </style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3372_METADATA.title)}</h1>
  <p><strong>Jurisdiction:</strong> ${escapeHtml(
    identification.jurisdictionLabel || 'Unverified'
  )} | <strong>Legal Structure:</strong> ${escapeHtml(
    identification.legalStructureInfo?.label || 'Unverified'
  )}</p>
  <p><strong>Association Label:</strong> ${escapeHtml(associationLabel)} | <strong>Status:</strong> ${escapeHtml(
    tracker.status || TRACKER_STATUSES.VERIFYING_JURISDICTION_AND_BYELAWS
  )}</p>

  <div class="notice">
    <strong>Official Decision Requirement:</strong> ${escapeHtml(NON_INVALIDATION_DISCLAIMER)}
  </div>
  <div class="notice">
    <strong>Privacy &amp; Neutrality Notice:</strong> ${escapeHtml(PRIVACY_NOTICE)} ${escapeHtml(NEUTRALITY_NOTICE)}
  </div>

  <div class="offline-box">
    <h2>Offline Association &amp; Election Filing Details (Complete on Paper Only)</h2>
    <p>Association Registration / Declaration No.: [FILL OFFLINE]</p>
    <p>Flat / Apartment / Membership No.: [FILL OFFLINE]</p>
    <p>Election / AGM Date &amp; Returning Officer Name: [FILL OFFLINE]</p>
    <p>Competent Forum Petition / Diary / Case Reference (if filed): [FILL OFFLINE]</p>
  </div>

  <h2>Governing Statute &amp; Competent Forum</h2>
  <p><strong>Statute:</strong> ${escapeHtml(identification.profile?.statute || 'Verify legal structure first')}</p>
  <p><strong>Competent Forum:</strong> ${escapeHtml(
    identification.profile?.competentForum || 'Verify legal structure first'
  )}</p>

  <h2>Election Stages (Notice, Voter List, Quorum, Objections)</h2>
  <ul>${stagesHtml || '<li>Identify jurisdiction and legal structure first to unlock stage details.</li>'}</ul>

  <h2>Neutral Election Record Checklist</h2>
  <ul>${checklistHtml}</ul>

  <h2>Competent Authority Links</h2>
  <ul>${linksHtml}</ul>

  <h2>Local Status Notes</h2>
  ${notesHtml}
</body>
</html>`;
}

/**
 * Returns the complete overview object for Issue #3372.
 */
export function getApartmentElectionGuideOverview({
  jurisdiction = JURISDICTIONS.MAHARASHTRA,
  legalStructure = LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
} = {}) {
  const guide = getElectionProcedureGuide({ jurisdiction, legalStructure });
  return {
    metadata: ISSUE_3372_METADATA,
    nonInvalidationDisclaimer: NON_INVALIDATION_DISCLAIMER,
    jurisdictionStructureGateNotice: JURISDICTION_STRUCTURE_GATE_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    neutralityNotice: NEUTRALITY_NOTICE,
    guide,
    officialSources: OFFICIAL_SOURCES,
    legalStructureDescriptions: LEGAL_STRUCTURE_DESCRIPTIONS,
    neutralRecordChecklist: NEUTRAL_RECORD_CHECKLIST,
  };
}

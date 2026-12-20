/**
 * issue3343ServiceVoterPostalBallotService.js
 *
 * Issue #3343: Service Voter and Postal Ballot Eligibility Procedure Explainer.
 *
 * Practical, non-partisan civic explainer covering current Election Commission
 * of India (ECI) rules for Service Voter registration and Postal Ballot
 * procedures across eligible categories:
 * 1. Strictly separates Service Voters (Sec. 20(8) RP Act 1950; Forms 2, 2A, 3;
 *    ETPBMS & Classified Service Voter Proxy Form 13F/13G), Eligible Absentee
 *    Voters (Sec. 60(c) RP Act 1951; Form 12D for AVSC 85+, AVPD, notified AVES,
 *    notified AVCO), and Other Special Categories (Special Voters Form 1 + Form 12,
 *    Election Duty Voters Form 12 / 12A / 12B, Preventive Detention Electors,
 *    and Notified Class Electors Form 12C) — plus Overseas/NRI boundary note.
 * 2. Shows category-specific forms, statutory/ECI deadlines, return packet
 *    procedures (Forms 13A, 13B, 13C, 13D), and verified HTTPS `.gov.in` /
 *    `.nic.in` official authority links.
 * 3. Generates an offline readiness checklist without collecting, storing, or
 *    transmitting any service, unit, posting, deployment, or personal PII details.
 * 4. Clearly states that final eligibility, notified categories, and exact
 *    submission deadlines depend on the applicable election notification.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3343_METADATA = Object.freeze({
  issueNumber: 3343,
  title: 'Service Voter and Postal Ballot Eligibility Procedure Explainer',
  domain: 'elections-service-voter-postal-ballot',
  statutoryBasis:
    'Representation of the People Act, 1950 (Secs. 20(3), 20(4), 20(6), 20(8), 20A); Representation of the People Act, 1951 (Sec. 60); Registration of Electors Rules, 1960 (Rule 7; Forms 1, 2, 2A, 3, 6A); Conduct of Elections Rules, 1961 (Parts III, IIIA, IIIB; Rules 18-27N; Conduct of Elections (Amendment) Rules, 2024)',
  lastVerified: '2026-12-17',
  nonPartisan: true,
  collectsServiceOrDeploymentDetails: false,
  collectsSensitivePII: false,
  storesVoteChoice: false,
  submitsOfficialForms: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const ELECTION_NOTIFICATION_DEPENDENCY_NOTICE =
  'ELECTION NOTIFICATION DEPENDENCY NOTICE: Eligibility, notified essential-service categories, active absentee or migrant provisions, exact Form 12 / 12C / 12D cut-off dates, facilitation-centre schedules, and postal-ballot procedures strictly depend on the applicable election notification issued under the Representation of the People Act, 1951 (or the relevant State Election Commission notification for local-body elections) and the Returning Officer schedule for that constituency.';

export const NO_DEPLOYMENT_COLLECTION_NOTICE =
  'ZERO SERVICE OR DEPLOYMENT DATA COLLECTION: This explainer never asks for, collects, stores, or transmits service numbers, ranks, regiment/unit names, battalions, ships, airbases, embassy postings, deployment locations, record-office addresses, ETPBMS PINs, EPIC numbers, Aadhaar, PAN, phone numbers, or vote choices. Select only a general eligibility category to review forms, deadlines, and your offline checklist.';

export const VOTER_CATEGORY_GROUPS = Object.freeze({
  SERVICE_VOTERS: 'service_voters',
  ABSENTEE_VOTERS: 'absentee_voters',
  OTHER_SPECIAL_CATEGORIES: 'other_special_categories',
});

export const PROHIBITED_SERVICE_AND_DEPLOYMENT_FIELDS = Object.freeze([
  'serviceNumber',
  'serviceId',
  'regimentNumber',
  'armyNumber',
  'forceNumber',
  'forceId',
  'badgeNumber',
  'rank',
  'designation',
  'unitName',
  'unitCode',
  'unitAddress',
  'battalion',
  'regiment',
  'brigade',
  'division',
  'corps',
  'commandName',
  'deploymentLocation',
  'deploymentArea',
  'postingLocation',
  'postingPlace',
  'stationAddress',
  'baseLocation',
  'shipName',
  'airbase',
  'embassyPost',
  'missionLocation',
  'foreignPosting',
  'recordOffice',
  'recordOfficeAddress',
  'commandingOfficer',
  'unitOfficer',
  'nodalOfficerContact',
  'etpbmsPin',
  'epbPin',
  'ballotPin',
  'dutyStation',
  'pollingDutyLocation',
  'detentionFacility',
  'prisonName',
  'jailAddress',
]);

export const PROHIBITED_PII_AND_BALLOT_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'epicNumber',
  'voterId',
  'phone',
  'mobile',
  'email',
  'homeAddress',
  'ordinaryResidenceAddress',
  'dob',
  'dateOfBirth',
  'password',
  'otp',
  'biometric',
  'bankAccount',
  'ifsc',
  'voteChoice',
  'candidatePreference',
  'partyPreference',
  'ballotMarking',
  'markedBallot',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Aadhaar-like 12-digit number
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN-like identifier
  /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // email address
]);

const DEPLOYMENT_TEXT_PATTERNS = Object.freeze([
  /\b(?:service\s*(?:no|number|id)|army\s*(?:no|number)|regiment\s*(?:no|number))\s*[:#-]\s*[A-Z0-9-]{3,}/i,
  /\b(?:unit|battalion|brigade|regiment|deployed\s+at|posted\s+at|record\s+office)\s*[:#-]\s*\S+/i,
]);

/**
 * Official ECI & statutory authority links (strictly HTTPS `.gov.in` or `.nic.in`).
 */
export const OFFICIAL_AUTHORITY_LINKS = Object.freeze([
  Object.freeze({
    id: 'eci-service-voter-portal',
    name: 'ECI Service Voter Registration Portal',
    authority: 'Election Commission of India (ECI)',
    url: 'https://servicevoter.eci.gov.in',
    relevantGroups: [VOTER_CATEGORY_GROUPS.SERVICE_VOTERS],
    purpose:
      'Official portal for online submission and Record Officer forwarding of Form 2, Form 2A, and Form 3 service-voter registration statements.',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-etpbms-portal',
    name: 'ECI Electronically Transmitted Postal Ballot Management System (ETPBMS)',
    authority: 'Election Commission of India (ECI)',
    url: 'https://etpbms.eci.gov.in',
    relevantGroups: [VOTER_CATEGORY_GROUPS.SERVICE_VOTERS],
    purpose:
      'Encrypted electronic transmission of blank postal ballots (e-PB) and PINs via Record/Unit Officers to eligible service voters.',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-voters-service-portal',
    name: "ECI Voters' Service Portal",
    authority: 'Election Commission of India (ECI)',
    url: 'https://voters.eci.gov.in',
    relevantGroups: [
      VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
      VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ],
    purpose:
      'Download statutory forms (Form 1, 2, 2A, 3, 6A, 12, 12A, 12C, 12D, 13F), check roll status, and access State CEO / ERO portals.',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-electoral-search',
    name: 'ECI Electoral Roll & Returning Officer / BLO Lookup',
    authority: 'Election Commission of India (ECI)',
    url: 'https://electoralsearch.eci.gov.in',
    relevantGroups: [
      VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ],
    purpose:
      'Verify electoral roll listing, Part/Serial number, PwD/senior citizen flags, and BLO/ERO/DEO contact details before applying for postal ballot.',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-main-instructions',
    name: 'Election Commission of India — Instructions & Election Notifications',
    authority: 'Election Commission of India (ECI)',
    url: 'https://www.eci.gov.in',
    relevantGroups: [
      VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
      VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ],
    purpose:
      'Check active election notifications, notified essential-service categories (AVES), handbook for Returning Officers, and current postal-ballot circulars.',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-election-rules',
    name: 'India Code — RP Act 1950, RP Act 1951 & Election Rules',
    authority: 'Legislative Department, Ministry of Law and Justice',
    url: 'https://www.indiacode.nic.in',
    relevantGroups: [
      VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
      VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ],
    purpose:
      'Inspect authoritative statutory text of the Registration of Electors Rules, 1960 and Conduct of Elections Rules, 1961 (including 2024 amendments).',
    helpline: null,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state-ceo-portal-reference',
    name: 'State / UT Chief Electoral Officer (CEO) Official Portal Reference',
    authority: 'Chief Electoral Officer (State/UT) / Returning Officer',
    url: 'https://ceodelhi.gov.in',
    relevantGroups: [
      VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ],
    purpose:
      'State-specific election notifications, RO/ARO/Nodal Officer directories, facilitation-centre schedules, and notified AVES lists (use your own State/UT CEO `.gov.in`/`.nic.in` portal).',
    helpline: '1950',
    lastVerified: '2026-12-17',
  }),
]);

/**
 * Statutory forms catalog mapped across registration, postal ballot, proxy, and return packets.
 */
export const STATUTORY_FORMS_CATALOG = Object.freeze({
  FORM_2: Object.freeze({
    formCode: 'Form 2',
    title: 'Statement as to Place of Ordinary Residence by a Member of the Armed Forces',
    ruleReference: 'Rule 7, Registration of Electors Rules, 1960; Sec. 20(8)(a) RP Act, 1950',
    applicableGroup: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    submittedTo: 'Electoral Registration Officer (ERO) through Commanding / Record Officer via servicevoter.eci.gov.in',
    purpose: 'Enrolls Armed Forces personnel (and accompanying spouse) as Service Voters in their native constituency.',
  }),
  FORM_2A: Object.freeze({
    formCode: 'Form 2A',
    title: 'Statement as to Place of Ordinary Residence by a Member of an Armed Police Force of a State Serving Outside That State',
    ruleReference: 'Rule 7, Registration of Electors Rules, 1960; Sec. 20(8)(b) RP Act, 1950',
    applicableGroup: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    submittedTo: 'Electoral Registration Officer (ERO) through Unit / Record Officer via servicevoter.eci.gov.in',
    purpose: 'Enrolls State Armed Police Force members posted outside their home State as Service Voters.',
  }),
  FORM_3: Object.freeze({
    formCode: 'Form 3',
    title: 'Statement as to Place of Ordinary Residence by a Person Employed Under the Government of India in a Post Outside India',
    ruleReference: 'Rule 7, Registration of Electors Rules, 1960; Sec. 20(8)(c) RP Act, 1950',
    applicableGroup: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    submittedTo: 'Electoral Registration Officer (ERO) through Head of Mission / Ministry Nodal Officer via servicevoter.eci.gov.in',
    purpose: 'Enrolls Government of India officials posted in diplomatic missions / posts abroad (and accompanying spouse) as Service Voters.',
  }),
  FORM_13F: Object.freeze({
    formCode: 'Form 13F',
    title: 'Appointment of Proxy by Classified Service Voter (CSV)',
    ruleReference: 'Sec. 60(b) RP Act, 1951; Rule 27N, Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    submittedTo: 'Returning Officer (RO) of the constituency (by post or through proxy in person)',
    purpose: 'Allows an eligible Classified Service Voter (Armed Forces / Army Act personnel) to appoint a registered resident voter of the same constituency as proxy instead of voting via postal ballot.',
  }),
  FORM_13G: Object.freeze({
    formCode: 'Form 13G',
    title: 'Revocation of Appointment of Proxy / Substitution by Classified Service Voter',
    ruleReference: 'Rule 27N, Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    submittedTo: 'Returning Officer (RO) before the last date for filing nominations (or as notified)',
    purpose: 'Revokes or replaces an existing Form 13F proxy appointment so the CSV can appoint a new proxy or revert to ETPBMS postal ballot.',
  }),
  FORM_12D: Object.freeze({
    formCode: 'Form 12D',
    title: 'Application for Postal Ballot by Absentee Voter (AVSC 85+, AVPD, AVES, AVCO)',
    ruleReference: 'Sec. 60(c) RP Act, 1951; Part IIIB / Rule 27C, Conduct of Elections Rules, 1961 (2024 Amendment)',
    applicableGroup: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
    submittedTo: 'Returning Officer (RO) through BLO / ARO (or Nodal Officer for AVES)',
    purpose: 'Opts for postal ballot (home voting via mobile polling team for 85+/PwD, or postal ballot centre for notified essential-service workers).',
  }),
  FORM_1: Object.freeze({
    formCode: 'Form 1',
    title: 'Statement as to Place of Ordinary Residence by a Person Holding a Declared Office',
    ruleReference: 'Sec. 20(4) RP Act, 1950; Rule 7, Registration of Electors Rules, 1960',
    applicableGroup: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    submittedTo: 'Electoral Registration Officer (ERO)',
    purpose: 'Registers holders of declared constitutional/executive offices (President, Vice-President, Governors, Ministers, etc.) as Special Voters.',
  }),
  FORM_12: Object.freeze({
    formCode: 'Form 12',
    title: 'Letter of Intimation to Returning Officer by Voter on Election Duty or Special Voter',
    ruleReference: 'Rules 19 & 20, Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    submittedTo: 'Returning Officer (RO) through District Election Officer / Nodal Officer / in person',
    purpose: 'Requests a postal ballot for voters deployed on election duty or Special Voters holding declared offices.',
  }),
  FORM_12A_12B: Object.freeze({
    formCode: 'Form 12A / Form 12B',
    title: 'Application for (12A) and Grant of (12B) Election Duty Certificate (EDC)',
    ruleReference: 'Rule 20(2), Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    submittedTo: 'Returning Officer (RO)',
    purpose: 'Alternative to postal ballot for election-duty personnel posted within their own registered constituency, enabling in-person voting at their duty polling station.',
  }),
  FORM_12C: Object.freeze({
    formCode: 'Form 12C',
    title: 'Letter of Intimation by Notified Class of Electors (e.g., Notified Migrants)',
    ruleReference: 'Part IIIA / Rule 27C, Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    submittedTo: 'Designated Assistant Returning Officer (ARO) / Returning Officer (RO)',
    purpose: 'Requests postal ballot for categories explicitly notified under Sec. 60(c) Part IIIA (such as Kashmiri Migrants when active in the election notification).',
  }),
  FORM_13_RETURN_PACKET: Object.freeze({
    formCode: 'Forms 13A, 13B, 13C, 13D',
    title: 'Postal Ballot Declaration & Sealed Return Envelopes (Cover A, Cover B, Instructions)',
    ruleReference: 'Rules 23-27, Conduct of Elections Rules, 1961',
    applicableGroup: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    submittedTo: 'Returning Officer (RO) by speed post / designated drop-box / facilitation centre before counting starts',
    purpose: 'Form 13A is the signed & attested elector declaration; marked ballot goes inside Cover A (Form 13B); Form 13A + Cover A go inside outer Cover B (Form 13C) following Form 13D instructions.',
  }),
  FORM_6A_CLARIFICATION: Object.freeze({
    formCode: 'Form 6A',
    title: 'Application for Inclusion of Name in Electoral Roll by an Overseas (NRI) Elector',
    ruleReference: 'Sec. 20A RP Act, 1950; Rule 8B, Registration of Electors Rules, 1960',
    applicableGroup: 'non_postal_clarification',
    submittedTo: 'Electoral Registration Officer (ERO) via voters.eci.gov.in',
    purpose: 'Roll registration only for Indian citizens living abroad who retain an Indian passport; overseas electors ordinarily vote in person at their polling station and are NOT service voters.',
  }),
});

/**
 * Separated catalog of eligible categories across the three required groups.
 */
export const ELIGIBLE_VOTER_CATEGORIES = Object.freeze([
  // GROUP 1: SERVICE VOTERS
  Object.freeze({
    id: 'armed_forces',
    group: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    groupLabel: 'Service Voters',
    title: 'Members of the Armed Forces of the Union (and Accompanying Spouse)',
    statutoryBasis: 'Sec. 20(8)(a) & 20(6) RP Act, 1950; Sec. 60(b) RP Act, 1951; Rule 7 RER 1960; Rule 27N CER 1961',
    registrationForm: 'Form 2',
    postalOrVotingMechanism:
      'ETPBMS (Electronically Transmitted Postal Ballot) OR Proxy Voting as Classified Service Voter (CSV) via Form 13F (revoke/change via Form 13G).',
    ballotApplicationForm: 'Automatic via Service Roll + ETPBMS (or Form 13F for Proxy)',
    deadlines: Object.freeze({
      registrationDeadline:
        'Updated continuously through Record Officer; applications must reach the ERO before the last date for filing nominations for an election.',
      postalOrProxyDeadline:
        'Form 13F proxy appointment must reach the Returning Officer before the last date for filing nominations; ETPBMS postal ballot must be returned to the RO before commencement of counting.',
    }),
    submissionAuthority: 'Electoral Registration Officer (ERO) via Commanding / Record Officer (portal: servicevoter.eci.gov.in); RO for Form 13F & return ballot.',
    dependsOnNotification: true,
    notificationNotes:
      'Exact nomination close date and counting date depend on the election notification schedule; proxy option (CSV) applies specifically to Armed Forces / Army Act personnel.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state_armed_police_outside_state',
    group: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    groupLabel: 'Service Voters',
    title: 'Members of a State Armed Police Force Serving Outside That State',
    statutoryBasis: 'Sec. 20(8)(b) & 20(6) RP Act, 1950; Rule 7 RER 1960',
    registrationForm: 'Form 2A',
    postalOrVotingMechanism:
      'ETPBMS (Electronically Transmitted Postal Ballot) delivered through Unit/Record Officer; printed, marked, attested (Form 13A), and returned by post.',
    ballotApplicationForm: 'Automatic via Service Roll + ETPBMS',
    deadlines: Object.freeze({
      registrationDeadline:
        'Must be forwarded through the Unit/Record Officer before the last date for making nominations in the home constituency.',
      postalOrProxyDeadline:
        'Marked postal ballot (Cover B with Form 13A + Cover A) must reach the Returning Officer before counting commences.',
    }),
    submissionAuthority: 'ERO of home constituency via State Armed Police Unit / Record Officer (portal: servicevoter.eci.gov.in).',
    dependsOnNotification: true,
    notificationNotes:
      'Applies only while serving outside the home State; personnel serving within their home State enroll as general electors unless notified on election duty.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'govt_employees_posted_abroad',
    group: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
    groupLabel: 'Service Voters',
    title: 'Government of India Employees Posted Outside India (and Accompanying Spouse)',
    statutoryBasis: 'Sec. 20(8)(c) & 20(6) RP Act, 1950; Rule 7 RER 1960',
    registrationForm: 'Form 3',
    postalOrVotingMechanism:
      'ETPBMS electronic postal ballot transmission through the Ministry/Mission nodal channel, attested and returned by post/diplomatic bag as instructed.',
    ballotApplicationForm: 'Automatic via Service Roll + ETPBMS',
    deadlines: Object.freeze({
      registrationDeadline:
        'Submitted through Head of Mission / Ministry Nodal Officer before the last date for filing nominations.',
      postalOrProxyDeadline:
        'Marked postal ballot with attested Form 13A declaration must reach the Returning Officer before the hour fixed for counting.',
    }),
    submissionAuthority: 'ERO via Indian Mission / Ministry of External Affairs Nodal Officer (portal: servicevoter.eci.gov.in).',
    dependsOnNotification: true,
    notificationNotes:
      'Distinct from private/general NRI citizens (who use Form 6A for roll enrollment and vote in person rather than as Service Voters).',
    lastVerified: '2026-12-17',
  }),

  // GROUP 2: ELIGIBLE ABSENTEE VOTERS (Form 12D)
  Object.freeze({
    id: 'absentee_senior_citizen_85_plus',
    group: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
    groupLabel: 'Eligible Absentee Voters',
    title: 'Senior Citizens Aged 85 Years and Above (AVSC)',
    statutoryBasis: 'Sec. 60(c) RP Act, 1951; Conduct of Elections (Amendment) Rules, 2024 (threshold revised from 80+ to 85+)',
    registrationForm: 'General Electoral Roll (EPIC / Form 6 already enrolled)',
    postalOrVotingMechanism:
      'Optional Home Voting via Postal Ballot delivered and collected by an ECI-authorized mobile polling team (two visits attempted with prior intimation; secrecy maintained).',
    ballotApplicationForm: 'Form 12D',
    deadlines: Object.freeze({
      registrationDeadline:
        'Elector must already be on the Electoral Roll with age 85+ as on the qualifying date.',
      postalOrProxyDeadline:
        'Form 12D must be submitted to the Returning Officer (usually collected/assisted by BLO) within 5 days following the date of election notification.',
    }),
    submissionAuthority: 'Returning Officer (RO) / Assistant Returning Officer (ARO) via Booth Level Officer (BLO).',
    dependsOnNotification: true,
    notificationNotes:
      'Once Form 12D is approved for home voting, the elector cannot vote in person at the polling station; availability in local-body elections depends on State Election Commission rules.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'absentee_pwd',
    group: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
    groupLabel: 'Eligible Absentee Voters',
    title: 'Persons with Disabilities (AVPD — 40%+ Benchmark Disability)',
    statutoryBasis: 'Sec. 60(c) RP Act, 1951; Part IIIB Conduct of Elections Rules, 1961',
    registrationForm: 'General Electoral Roll flagged as PwD (with UDID/benchmark disability certificate)',
    postalOrVotingMechanism:
      'Optional Home Voting via Postal Ballot conducted by a mobile polling team, OR elector may instead choose to vote in person using AMF/priority queue at the polling station if Form 12D is not opted.',
    ballotApplicationForm: 'Form 12D',
    deadlines: Object.freeze({
      registrationDeadline:
        'Elector must be enrolled and flagged as PwD (40%+ benchmark disability under RPwD Act, 2016) prior to notification.',
      postalOrProxyDeadline:
        'Form 12D with copy of benchmark disability certificate must reach the RO (via BLO/ARO) within 5 days from the date of election notification.',
    }),
    submissionAuthority: 'Returning Officer (RO) / ARO via Booth Level Officer (BLO).',
    dependsOnNotification: true,
    notificationNotes:
      'Opting for Form 12D is voluntary; check the active ECI/SEC election notification for exact Form 12D window and PwD verification norms.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'absentee_essential_services',
    group: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
    groupLabel: 'Eligible Absentee Voters',
    title: 'Absentee Voters on Notified Essential Services (AVES)',
    statutoryBasis: 'Sec. 60(c) RP Act, 1951; Part IIIB Conduct of Elections Rules, 1961',
    registrationForm: 'General Electoral Roll in the constituency',
    postalOrVotingMechanism:
      'Postal Ballot cast at a designated Postal Voting Centre (PVC) arranged by the Returning Officer during notified pre-poll days.',
    ballotApplicationForm: 'Form 12D (verified & countersigned by designated Nodal Officer of the department/agency)',
    deadlines: Object.freeze({
      registrationDeadline:
        'Elector must already be registered in the electoral roll of the constituency.',
      postalOrProxyDeadline:
        'Form 12D verified by Nodal Officer must reach the RO within 5 days of election notification; voting happens on RO-notified PVC dates before poll day.',
    }),
    submissionAuthority: 'Departmental Nodal Officer (verification) -> Returning Officer (RO).',
    dependsOnNotification: true,
    notificationNotes:
      'CRITICAL: Only the specific essential-service departments (e.g., railways, power, health, fire, state transport, ECI-authorized poll-day media) explicitly notified by ECI for that particular election are eligible.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'absentee_covid_notified',
    group: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
    groupLabel: 'Eligible Absentee Voters',
    title: 'Health-Notified Absentee Voters (AVCO — When Activated by ECI Notification)',
    statutoryBasis: 'Sec. 60(c) RP Act, 1951; Part IIIB Conduct of Elections Rules, 1961',
    registrationForm: 'General Electoral Roll',
    postalOrVotingMechanism:
      'Postal Ballot facility enabled only if health/quarantine absentee category is expressly activated in the applicable election notification.',
    ballotApplicationForm: 'Form 12D (with medical/authority certification if active)',
    deadlines: Object.freeze({
      registrationDeadline: 'Must be on the Electoral Roll.',
      postalOrProxyDeadline:
        'Within 5 days of election notification (or extended window if specified in ECI circular for that election).',
    }),
    submissionAuthority: 'Returning Officer (RO) / BLO.',
    dependsOnNotification: true,
    notificationNotes:
      'Subject strictly to whether the ECI/SEC notification for the specific election activates this category.',
    lastVerified: '2026-12-17',
  }),

  // GROUP 3: OTHER SPECIAL CATEGORIES
  Object.freeze({
    id: 'voters_on_election_duty',
    group: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    groupLabel: 'Other Special Categories',
    title: 'Voters on Election Duty (Polling Staff, Police on Poll Duty, Drivers, Micro-Observers)',
    statutoryBasis: 'Sec. 60(a) RP Act, 1951; Rules 18, 19, 20 & 20(2), Conduct of Elections Rules, 1961',
    registrationForm: 'General Electoral Roll',
    postalOrVotingMechanism:
      'Postal Ballot cast at Training / Voter Facilitation Centre (using Form 12) OR Election Duty Certificate (Form 12B via Form 12A) for in-person EVM voting if deployed within own constituency.',
    ballotApplicationForm: 'Form 12 (Postal Ballot) or Form 12A (Election Duty Certificate -> Form 12B)',
    deadlines: Object.freeze({
      registrationDeadline: 'Must be on the Electoral Roll.',
      postalOrProxyDeadline:
        'Form 12 at least 7 days (or RO-notified training cutoff) before poll; Form 12A for EDC at least 4 days before poll (or shorter period permitted by RO).',
    }),
    submissionAuthority: 'Returning Officer (RO) / DEO Training & Facilitation Cell.',
    dependsOnNotification: true,
    notificationNotes:
      'Under current ECI instructions, election-duty postal ballots are cast at designated Voter Facilitation Centres during training rather than taken home; check RO training order.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'special_voters_declared_office',
    group: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    groupLabel: 'Other Special Categories',
    title: 'Special Voters Holding Declared High Offices (and Accompanying Spouse)',
    statutoryBasis: 'Sec. 20(4) RP Act, 1950; Sec. 60(a) RP Act, 1951; Rule 7 RER 1960; Rule 19 CER 1961',
    registrationForm: 'Form 1',
    postalOrVotingMechanism:
      'Postal Ballot (Form 12 intimation to RO; distinct from Service Voters under Sec. 20(8)).',
    ballotApplicationForm: 'Form 12',
    deadlines: Object.freeze({
      registrationDeadline: 'Form 1 submitted to ERO prior to roll finalization / before close of nominations.',
      postalOrProxyDeadline:
        'Form 12 intimation must reach the Returning Officer at least 10 days before the date of poll (or as specified in CER Rule 19 / RO order).',
    }),
    submissionAuthority: 'ERO (Form 1) and Returning Officer (Form 12 & Form 13 return packet).',
    dependsOnNotification: true,
    notificationNotes:
      'Covers only offices declared by the President in consultation with ECI under Sec. 20(4) RP Act, 1950.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'preventive_detention_electors',
    group: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    groupLabel: 'Other Special Categories',
    title: 'Electors Subjected to Preventive Detention',
    statutoryBasis: 'Sec. 62(5) proviso RP Act, 1951; Rules 18, 21 & 23, Conduct of Elections Rules, 1961',
    registrationForm: 'General Electoral Roll',
    postalOrVotingMechanism:
      'Postal Ballot issued directly by the RO on official State Government intimation; note that convicted prisoners / under-trials in judicial custody (not preventive detention) are barred under Sec. 62(5).',
    ballotApplicationForm: 'No separate Form 12 required (State Government intimates RO; elector may also send Form 12 intimation)',
    deadlines: Object.freeze({
      registrationDeadline: 'Must already be on the Electoral Roll.',
      postalOrProxyDeadline:
        'Appropriate Government must intimate the RO within 15 days after calling of the election; marked postal ballot must reach RO before counting begins.',
    }),
    submissionAuthority: 'Appropriate State/Central Government -> Returning Officer (RO); Superintendent attests Form 13A declaration.',
    dependsOnNotification: true,
    notificationNotes:
      'Applies strictly to preventive detention under law (not ordinary judicial custody/imprisonment).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'notified_electors_migrants',
    group: VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    groupLabel: 'Other Special Categories',
    title: 'Notified Class of Electors (e.g., Kashmiri Migrants — Part IIIA)',
    statutoryBasis: 'Sec. 60(c) RP Act, 1951; Part IIIA (Rules 27A-27L), Conduct of Elections Rules, 1961',
    registrationForm: 'General / Special Migrant Roll under ECI Scheme',
    postalOrVotingMechanism:
      'Postal Ballot via Form 12C (or in-person voting at special migrant polling stations using Form M where notified).',
    ballotApplicationForm: 'Form 12C (Postal Ballot) or Form M (Special Polling Station)',
    deadlines: Object.freeze({
      registrationDeadline: 'Must be listed in the notified electoral roll / migrant register.',
      postalOrProxyDeadline:
        'Form 12C must reach the designated ARO/RO within the period notified by ECI (typically within 10 days of election notification).',
    }),
    submissionAuthority: 'Designated Assistant Returning Officer (ARO) for Migrants / Returning Officer.',
    dependsOnNotification: true,
    notificationNotes:
      'Available ONLY in elections and constituencies covered by an active Part IIIA ECI notification.',
    lastVerified: '2026-12-17',
  }),
]);

export const NON_ELIGIBLE_CLARIFICATIONS = Object.freeze([
  Object.freeze({
    id: 'overseas_nri_electors',
    title: 'Overseas (NRI) Electors — Form 6A (NOT Service Voters)',
    explanation:
      'Indian citizens residing abroad for employment/education/other reasons (other than Government of India service abroad) register via Form 6A under Sec. 20A RP Act, 1950. They vote IN PERSON at their designated polling station in India with their original passport and are NOT eligible for ETPBMS or postal ballot under current rules.',
  }),
  Object.freeze({
    id: 'general_migrant_workers_students',
    title: 'General Domestic Migrant Workers, Students, or Out-of-Station Travellers',
    explanation:
      'Ordinary citizens living or travelling away from home (who are not Service Voters, Election Duty staff, 85+ senior citizens, PwDs, or notified AVES/Part IIIA categories) do NOT qualify for postal ballots. To vote where you ordinarily reside, transfer your roll entry using Form 6 / Form 8 on voters.eci.gov.in before roll revision closes.',
  }),
]);

export const POSTAL_BALLOT_RETURN_RULES = Object.freeze({
  summary:
    'A postal ballot is valid only when marked secretly, accompanied by a properly signed and attested Form 13A declaration, sealed in Cover A (Form 13B) and Cover B (Form 13C), and received by the Returning Officer before counting commences.',
  steps: Object.freeze([
    'Verify candidate list and mark your choice in complete secrecy using a pen/tick/cross strictly as instructed on Form 13D.',
    'Do NOT write your name, signature, or identifying mark on the ballot paper itself (doing so invalidates the ballot).',
    'Place the marked ballot paper alone inside the smaller inner envelope — Cover A (Form 13B) — and seal it.',
    'Sign the Elector Declaration (Form 13A) and have it attested by an authorized Gazetted Officer / Unit Officer / Presiding Officer / designated officer as applicable to your category.',
    'Verify that the postal ballot serial number entered on Form 13A matches the serial number printed on Cover A (Form 13B).',
    'Place BOTH the sealed Cover A (Form 13B) AND the signed/attested Form 13A inside the larger outer envelope — Cover B (Form 13C) — and seal it.',
    'Dispatch Cover B to reach the Returning Officer before the hour fixed for commencement of counting (typically 8:00 AM on counting day); late ballots cannot be counted.',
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
 * Evaluates freshness of an official source or notification within a 90-day window.
 */
export function evaluateSourceFreshness(
  lastVerifiedAt,
  referenceDate = ISSUE_3343_METADATA.lastVerified,
) {
  const refMs =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : Date.parse(String(referenceDate));
  const verifiedMs = Date.parse(String(lastVerifiedAt ?? ''));

  if (Number.isNaN(refMs) || Number.isNaN(verifiedMs)) {
    return { status: 'INVALID', isFresh: false, ageDays: null };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    status: isFresh ? 'FRESH' : 'STALE',
    isFresh,
    ageDays,
  };
}

function matchesFieldList(key, fieldList) {
  const normalized = String(key).toLowerCase();
  return fieldList.some((field) => normalized.includes(field.toLowerCase()));
}

function matchesAnyPattern(text, patterns) {
  if (typeof text !== 'string') return false;
  return patterns.some((pattern) => pattern.test(text));
}

/**
 * Enforces the mandatory privacy & operational-security guardrail:
 * never collect, store, or transmit service/deployment details, sensitive PII,
 * or vote choices.
 */
export function enforceNoServiceOrDeploymentDetails(
  payload = {},
  { rejectOnViolation = false } = {},
) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null plain object.');
  }

  const sanitized = {};
  const blockedServiceDeploymentFields = [];
  const blockedPiiFields = [];

  for (const [key, rawValue] of Object.entries(payload)) {
    if (matchesFieldList(key, PROHIBITED_SERVICE_AND_DEPLOYMENT_FIELDS)) {
      blockedServiceDeploymentFields.push(key);
      continue;
    }
    if (matchesFieldList(key, PROHIBITED_PII_AND_BALLOT_FIELDS)) {
      blockedPiiFields.push(key);
      continue;
    }

    if (typeof rawValue === 'string') {
      if (matchesAnyPattern(rawValue, DEPLOYMENT_TEXT_PATTERNS)) {
        blockedServiceDeploymentFields.push(key);
        continue;
      }
      if (matchesAnyPattern(rawValue, SENSITIVE_TEXT_PATTERNS)) {
        blockedPiiFields.push(key);
        continue;
      }
      sanitized[key] = rawValue.trim();
    } else if (Array.isArray(rawValue)) {
      const cleanItems = [];
      for (const item of rawValue) {
        if (typeof item === 'string' && matchesAnyPattern(item, DEPLOYMENT_TEXT_PATTERNS)) {
          blockedServiceDeploymentFields.push(key);
        } else if (typeof item === 'string' && matchesAnyPattern(item, SENSITIVE_TEXT_PATTERNS)) {
          blockedPiiFields.push(key);
        } else {
          cleanItems.push(typeof item === 'string' ? item.trim() : item);
        }
      }
      sanitized[key] = cleanItems;
    } else {
      sanitized[key] = rawValue;
    }
  }

  const uniqueDeployment = [...new Set(blockedServiceDeploymentFields)];
  const uniquePii = [...new Set(blockedPiiFields)];
  const hasViolation = uniqueDeployment.length > 0 || uniquePii.length > 0;

  if (rejectOnViolation && uniqueDeployment.length > 0) {
    throw new Error(
      `Operational-security guardrail violation: service or deployment details must not be collected (${uniqueDeployment.join(', ')}).`,
    );
  }
  if (rejectOnViolation && uniquePii.length > 0) {
    throw new Error(
      `Privacy guardrail violation: sensitive PII or vote choices must not be collected (${uniquePii.join(', ')}).`,
    );
  }

  return {
    sanitized,
    blockedServiceDeploymentFields: uniqueDeployment,
    blockedPiiFields: uniquePii,
    hasViolation,
    compliant: !hasViolation,
    collectsServiceOrDeploymentDetails: false,
  };
}

/**
 * Returns eligible categories explicitly separated into Service Voters,
 * Eligible Absentee Voters, and Other Special Categories, plus non-eligible clarifications.
 */
export function getSeparatedVoterCategories({ group = null, categoryId = null } = {}) {
  let categories = [...ELIGIBLE_VOTER_CATEGORIES];

  if (group) {
    categories = categories.filter((c) => c.group === group);
  }
  if (categoryId) {
    categories = categories.filter((c) => c.id === categoryId);
  }

  return {
    electionNotificationDependencyNotice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
    serviceVoters: categories.filter((c) => c.group === VOTER_CATEGORY_GROUPS.SERVICE_VOTERS),
    absenteeVoters: categories.filter((c) => c.group === VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS),
    otherSpecialCategories: categories.filter(
      (c) => c.group === VOTER_CATEGORY_GROUPS.OTHER_SPECIAL_CATEGORIES,
    ),
    nonEligibleClarifications: NON_ELIGIBLE_CLARIFICATIONS,
    totalMatched: categories.length,
  };
}

/**
 * Returns category-specific forms, statutory deadlines, and postal ballot return rules.
 */
export function getCategoryFormsAndDeadlines({ group = null, categoryId = null } = {}) {
  let matchedCategories = [...ELIGIBLE_VOTER_CATEGORIES];
  if (group) {
    matchedCategories = matchedCategories.filter((c) => c.group === group);
  }
  if (categoryId) {
    matchedCategories = matchedCategories.filter((c) => c.id === categoryId);
  }

  const rows = matchedCategories.map((c) => ({
    categoryId: c.id,
    group: c.group,
    groupLabel: c.groupLabel,
    title: c.title,
    registrationForm: c.registrationForm,
    ballotApplicationForm: c.ballotApplicationForm,
    registrationDeadline: c.deadlines.registrationDeadline,
    postalOrProxyDeadline: c.deadlines.postalOrProxyDeadline,
    submissionAuthority: c.submissionAuthority,
    dependsOnNotification: c.dependsOnNotification,
    notificationNotes: c.notificationNotes,
  }));

  return {
    electionNotificationDependencyNotice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
    categories: rows,
    formsCatalog: STATUTORY_FORMS_CATALOG,
    postalBallotReturnRules: POSTAL_BALLOT_RETURN_RULES,
  };
}

/**
 * Returns verified HTTPS `.gov.in` / `.nic.in` authority links filtered by group or category.
 */
export function getOfficialAuthorityLinks(
  { group = null, categoryId = null } = {},
  referenceDate = ISSUE_3343_METADATA.lastVerified,
) {
  let effectiveGroup = group;
  if (!effectiveGroup && categoryId) {
    const matched = ELIGIBLE_VOTER_CATEGORIES.find((c) => c.id === categoryId);
    if (matched) {
      effectiveGroup = matched.group;
    }
  }

  const verifiedLinks = [];
  let excludedInvalidCount = 0;

  for (const link of OFFICIAL_AUTHORITY_LINKS) {
    const urlValid = validateOfficialSourceUrl(link.url);
    const freshness = evaluateSourceFreshness(link.lastVerified, referenceDate);
    if (!urlValid || !freshness.isFresh) {
      excludedInvalidCount += 1;
      continue;
    }
    if (effectiveGroup && !link.relevantGroups.includes(effectiveGroup)) {
      continue;
    }
    verifiedLinks.push({
      ...link,
      freshness,
    });
  }

  return {
    links: verifiedLinks,
    excludedInvalidCount,
    nationalVoterHelpline: '1950',
  };
}

/**
 * Evaluates an election notification context object to verify official source
 * governance and emphasize that eligibility/deadlines depend on that notification.
 */
export function evaluateElectionNotificationContext(
  notificationInput = null,
  referenceDate = ISSUE_3343_METADATA.lastVerified,
) {
  if (!notificationInput || typeof notificationInput !== 'object' || Array.isArray(notificationInput)) {
    return {
      hasVerifiedNotification: false,
      status: 'UNSPECIFIED_CHECK_OFFICIAL_NOTIFICATION',
      errors: [],
      freshness: { status: 'INVALID', isFresh: false, ageDays: null },
      computedForm12DDeadline: null,
      notice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
    };
  }

  const guard = enforceNoServiceOrDeploymentDetails(notificationInput, {
    rejectOnViolation: false,
  });
  const clean = guard.sanitized;
  const errors = [];

  if (guard.hasViolation) {
    errors.push(
      'Election notification metadata must not include service/deployment details or personal PII.',
    );
  }
  if (!clean.electionName || String(clean.electionName).trim().length < 4) {
    errors.push('electionName is required (e.g., General Election to Lok Sabha / State Assembly).');
  }
  if (!validateOfficialSourceUrl(clean.officialNotificationUrl)) {
    errors.push('officialNotificationUrl must be an official HTTPS https://*.gov.in or https://*.nic.in URL.');
  }
  if (!isValidIsoDate(clean.notificationDate)) {
    errors.push('notificationDate must be a valid YYYY-MM-DD calendar date.');
  }
  const freshness = evaluateSourceFreshness(clean.lastVerifiedAt, referenceDate);
  if (!freshness.isFresh) {
    errors.push('lastVerifiedAt must be within 90 days of the reference date.');
  }

  let computedForm12DDeadline = null;
  if (isValidIsoDate(clean.notificationDate)) {
    const dt = new Date(`${clean.notificationDate}T00:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + 5);
    computedForm12DDeadline = dt.toISOString().slice(0, 10);
  }

  return {
    hasVerifiedNotification: errors.length === 0,
    status: errors.length === 0 ? 'VERIFIED_ELECTION_NOTIFICATION' : 'INVALID_OR_UNVERIFIED_NOTIFICATION',
    electionName: clean.electionName || null,
    electionType: clean.electionType || 'eci_notified_election',
    notificationDate: isValidIsoDate(clean.notificationDate) ? clean.notificationDate : null,
    computedForm12DDeadline,
    officialNotificationUrl: validateOfficialSourceUrl(clean.officialNotificationUrl)
      ? clean.officialNotificationUrl
      : null,
    freshness,
    errors,
    notice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
  };
}

/**
 * Generates an actionable, category-specific preparation checklist WITHOUT
 * collecting any service, unit, posting, deployment, or personal PII details.
 */
export function generateProcedureChecklist(input = {}) {
  const guard = enforceNoServiceOrDeploymentDetails(input, {
    rejectOnViolation: Boolean(input && input.strictPrivacy),
  });
  const clean = guard.sanitized;

  const categoryId = clean.categoryId || 'armed_forces';
  const category = ELIGIBLE_VOTER_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) {
    throw new Error(`Unsupported voter categoryId: ${categoryId}`);
  }

  const notificationContext = evaluateElectionNotificationContext(
    clean.electionNotification || null,
  );
  const authorityLinks = getOfficialAuthorityLinks({ categoryId: category.id });

  const steps = [
    `Confirm whether your category (${category.title}) is covered under the applicable ECI / State Election Commission election notification.`,
    `Verify your electoral roll status (${category.registrationForm}) without entering service/deployment data here — check via https://electoralsearch.eci.gov.in or your Record/BLO channel.`,
    `Prepare the category-specific ballot/proxy form (${category.ballotApplicationForm}) and submit to ${category.submissionAuthority}.`,
    `Track the statutory cut-off: ${category.deadlines.postalOrProxyDeadline}`,
  ];

  if (category.group === VOTER_CATEGORY_GROUPS.SERVICE_VOTERS) {
    steps.push(
      'For ETPBMS postal ballots, retrieve the e-PB and PIN exclusively through your official Record/Unit Officer channel — never share PINs or deployment details online.',
    );
  }
  if (category.id === 'armed_forces') {
    steps.push(
      'If opting for Proxy Voting instead of ETPBMS, ensure your Form 13F proxy is an ordinary resident registered voter in the same constituency and is submitted before nominations close.',
    );
  }
  if (category.group === VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS) {
    steps.push(
      'Once Form 12D is approved (and home-voting or PVC schedule is allotted), note that in-person polling booth voting is disabled for that election.',
    );
  }
  if (category.id !== 'voters_on_election_duty') {
    steps.push(
      'When returning a postal ballot by post, sign & attest Form 13A, seal marked ballot in Cover A (Form 13B), and enclose both inside Cover B (Form 13C) to reach the RO before counting begins.',
    );
  } else {
    steps.push(
      'If issued a Form 12B Election Duty Certificate (EDC), carry it with your EPIC/photo ID to vote in person at your assigned duty polling station; otherwise cast your postal ballot at the Voter Facilitation Centre.',
    );
  }

  return {
    issueNumber: ISSUE_3343_METADATA.issueNumber,
    categoryId: category.id,
    group: category.group,
    groupLabel: category.groupLabel,
    categoryTitle: category.title,
    registrationForm: category.registrationForm,
    ballotApplicationForm: category.ballotApplicationForm,
    deadlines: category.deadlines,
    submissionAuthority: category.submissionAuthority,
    checklistSteps: steps,
    officialAuthorityLinks: authorityLinks.links,
    notificationContext,
    electionNotificationDependencyNotice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
    noDeploymentCollectionNotice: NO_DEPLOYMENT_COLLECTION_NOTICE,
    collectsServiceOrDeploymentDetails: false,
    blockedServiceDeploymentFields: guard.blockedServiceDeploymentFields,
    blockedPiiFields: guard.blockedPiiFields,
  };
}

/**
 * Unified explainer entry point combining separated voter categories, forms,
 * deadlines, official authority links, notification dependency, and zero-PII checklist.
 */
export function buildServiceAndPostalBallotExplainer(input = {}) {
  const guard = enforceNoServiceOrDeploymentDetails(input, {
    rejectOnViolation: Boolean(input && input.strictPrivacy),
  });
  const clean = guard.sanitized;

  const separatedCategories = getSeparatedVoterCategories({
    group: clean.group || null,
  });
  const formsAndDeadlines = getCategoryFormsAndDeadlines({
    group: clean.group || null,
  });
  const authorityLinks = getOfficialAuthorityLinks({
    group: clean.group || null,
  });
  const checklist = generateProcedureChecklist({
    categoryId: clean.categoryId || 'armed_forces',
    electionNotification: clean.electionNotification || null,
  });

  return {
    metadata: ISSUE_3343_METADATA,
    electionNotificationDependencyNotice: ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
    noDeploymentCollectionNotice: NO_DEPLOYMENT_COLLECTION_NOTICE,
    separatedCategories,
    formsAndDeadlines,
    officialAuthorityLinks: authorityLinks.links,
    excludedInvalidLinkCount: authorityLinks.excludedInvalidCount,
    nationalVoterHelpline: authorityLinks.nationalVoterHelpline,
    checklist,
    blockedServiceDeploymentFields: guard.blockedServiceDeploymentFields,
    blockedPiiFields: guard.blockedPiiFields,
  };
}

/**
 * Exports a privacy-safe JSON snapshot containing zero service/deployment data.
 */
export function exportServicePostalBallotGuideJson(inputOrExplainer = {}) {
  const explainer =
    inputOrExplainer &&
    inputOrExplainer.metadata &&
    inputOrExplainer.metadata.issueNumber === 3343
      ? inputOrExplainer
      : buildServiceAndPostalBallotExplainer(inputOrExplainer);

  return JSON.stringify(explainer, null, 2);
}

/**
 * Builds an XSS-safe printable HTML reference guide for offline citizen use.
 */
export function buildPrintableServicePostalBallotHtml(inputOrExplainer = {}) {
  const explainer =
    inputOrExplainer &&
    inputOrExplainer.metadata &&
    inputOrExplainer.metadata.issueNumber === 3343
      ? inputOrExplainer
      : buildServiceAndPostalBallotExplainer(inputOrExplainer);

  const renderCategoryRows = (items) =>
    items
      .map(
        (c) =>
          `<tr><td>${escapeHtml(c.title)}</td><td>${escapeHtml(c.registrationForm)}</td><td>${escapeHtml(c.ballotApplicationForm)}</td><td>${escapeHtml(c.deadlines.postalOrProxyDeadline)}</td><td>${escapeHtml(c.submissionAuthority)}</td></tr>`,
      )
      .join('');

  const linkItems = explainer.officialAuthorityLinks
    .map(
      (l) =>
        `<li><strong>${escapeHtml(l.name)}</strong> (${escapeHtml(l.authority)}): ${escapeHtml(l.url)} — ${escapeHtml(l.purpose)}</li>`,
    )
    .join('');

  const checklistItems = explainer.checklist.checklistSteps
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  const returnSteps = POSTAL_BALLOT_RETURN_RULES.steps
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3343_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  h1, h2 { color: #0f172a; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 14px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3343_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(ELECTION_NOTIFICATION_DEPENDENCY_NOTICE)}</div>
  <div class="notice">${escapeHtml(NO_DEPLOYMENT_COLLECTION_NOTICE)}</div>

  <h2>1. Service Voters (Forms 2, 2A, 3, ETPBMS, Form 13F Proxy)</h2>
  <table>
    <thead><tr><th>Category</th><th>Roll Form</th><th>Ballot / Proxy Form</th><th>Key Deadline</th><th>Authority</th></tr></thead>
    <tbody>${renderCategoryRows(explainer.separatedCategories.serviceVoters)}</tbody>
  </table>

  <h2>2. Eligible Absentee Voters (Form 12D)</h2>
  <table>
    <thead><tr><th>Category</th><th>Roll Form</th><th>Ballot Form</th><th>Key Deadline</th><th>Authority</th></tr></thead>
    <tbody>${renderCategoryRows(explainer.separatedCategories.absenteeVoters)}</tbody>
  </table>

  <h2>3. Other Special Categories (Forms 1, 12, 12A/12B, 12C)</h2>
  <table>
    <thead><tr><th>Category</th><th>Roll Form</th><th>Ballot Form</th><th>Key Deadline</th><th>Authority</th></tr></thead>
    <tbody>${renderCategoryRows(explainer.separatedCategories.otherSpecialCategories)}</tbody>
  </table>

  <h2>Checklist (${escapeHtml(explainer.checklist.categoryTitle)})</h2>
  <ol>${checklistItems}</ol>

  <h2>Postal Ballot Return &amp; Sealing Rules (Forms 13A, 13B, 13C, 13D)</h2>
  <ol>${returnSteps}</ol>

  <h2>Official Authority Links (Helpline: ${escapeHtml(explainer.nationalVoterHelpline)})</h2>
  <ul>${linkItems}</ul>
</body>
</html>`;
}

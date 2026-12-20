/**
 * issue3363RailAccidentCompensationService.js
 *
 * Issue #3363: Rail Accident Passenger Compensation Claim Route Explainer.
 *
 * Explains the official claim route and broad statutory eligibility framework
 * for compensation arising from qualifying railway accidents (Section 124) or
 * untoward incidents (Sections 123(c) and 124A) under the Railways Act, 1989
 * and the Railway Claims Tribunal Act, 1987.
 *
 * Acceptance Criteria Covered:
 *   1. Links to the Railway Claims Tribunal (e-RCT) and official Indian Railways
 *      and statutory guidance (.gov.in / .nic.in sources).
 *   2. Clearly distinguishes statutory compensation (RCT) from contractual
 *      passenger travel insurance and discretionary ex-gratia assistance.
 *   3. Provides a structured family document checklist and authoritative
 *      limitation-period source (Section 17, Railway Claims Tribunal Act, 1987).
 *   4. Explicitly avoids guaranteeing claim eligibility, delay condonation, or
 *      compensation amounts.
 */

export const ISSUE_3363_METADATA = Object.freeze({
  issueNumber: 3363,
  title: 'Rail Accident Passenger Compensation Claim Route Explainer',
  domain: 'rail-passenger-compensation-and-tribunal-claims',
  statutoryBasis:
    'Sections 123, 124, 124A, and 125 of the Railways Act, 1989; Sections 13, 16, 17, and 23 of the Railway Claims Tribunal Act, 1987; Railway Accidents and Untoward Incidents (Compensation) Rules, 1990 (as amended by G.S.R. 1165(E))',
  limitationPeriodDays: 365,
  limitationPeriodDescription:
    '1 year from the date of occurrence of the railway accident or untoward incident (subject to discretionary condonation under Section 17(2) of the RCT Act, 1987)',
  lastVerified: '2026-12-17',
  guaranteesEligibility: false,
  guaranteesCompensationAmount: false,
  neverReplacesEmergencyCare: true,
  localOnlyPreparation: true,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NO_GUARANTEE_DISCLAIMER =
  'IMPORTANT NON-GUARANTEE NOTICE: This explainer summarizes the public statutory framework and official claim routes for informational guidance only. It is NOT legal advice and does NOT guarantee claim eligibility, passenger status verification, delay condonation, or any compensation amount. All statutory claims are decided independently by the competent Bench of the Railway Claims Tribunal (RCT) based on verified evidence, statutory rules, and legal exceptions; insurance claims depend on insurer policy terms; and ex-gratia payments depend on official administrative orders.';

export const EMERGENCY_AND_RAIL_HELPLINE_NOTICE =
  'SAFETY & MEDICAL CARE FIRST: In an active rail emergency, seek immediate trauma care and call 112 (ERSS), 108 (Ambulance), or 139 (Indian Railways RailMadad / Passenger Helpline) and notify the nearest Station Master or GRP/RPF desk. Never delay medical treatment to gather claim paperwork.';

export const PRIVACY_AND_LOCAL_PREPARATION_NOTICE =
  'Privacy-first offline checklist: Do NOT enter Aadhaar, PAN, phone numbers, email addresses, bank/UPI account details, OTPs, PNR/ticket numbers linked to identity, or raw medical/post-mortem records here. Any optional preparation notes remain local in memory with automatic PII redaction.';

export const OFFICIAL_RAIL_AND_RCT_SOURCES = Object.freeze([
  Object.freeze({
    id: 'rct-erct-portal',
    title: 'Railway Claims Tribunal (e-RCT Official Portal)',
    authority: 'Ministry of Railways / Railway Claims Tribunal, Government of India',
    url: 'https://erct.gov.in',
    category: 'tribunal',
    scope:
      'Official portal for Railway Claims Tribunal e-filing, Bench jurisdiction directories, cause lists, daily orders, case status tracking, and final judgments.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indian-railways-portal',
    title: 'Ministry of Railways / Indian Railways Official Portal',
    authority: 'Ministry of Railways (Railway Board), Government of India',
    url: 'https://indianrailways.gov.in',
    category: 'railway_guidance',
    scope:
      'Official Railway Board circulars, passenger charters, zonal railway contacts, compensation rule notifications, and passenger safety guidance.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-code-statutes',
    title: 'India Code — Railways Act, 1989 & Railway Claims Tribunal Act, 1987',
    authority: 'Legislative Department, Ministry of Law and Justice, Government of India',
    url: 'https://indiacode.nic.in',
    category: 'statutory_text',
    scope:
      'Authoritative statutory text for Sections 123–129 of the Railways Act, 1989 and Sections 13, 16, 17 (1-year limitation period & condonation of delay), and 23 of the Railway Claims Tribunal Act, 1987.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'egazette-compensation-rules',
    title: 'eGazette — Railway Accidents & Untoward Incidents (Compensation) Rules',
    authority: 'Department of Publication, Government of India',
    url: 'https://egazette.gov.in',
    category: 'gazette_rules',
    scope:
      'Official Gazette notifications of the Railway Accidents and Untoward Incidents (Compensation) Rules, 1990 and Amendment Rules (G.S.R. 1165(E)) governing schedules and procedure.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'railmadad-139',
    title: 'RailMadad (Indian Railways Passenger Assistance & Helpline 139)',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://railmadad.indianrailways.gov.in',
    category: 'railway_guidance',
    scope:
      '24x7 passenger assistance, emergency railway coordination, and formal administrative complaint/record reference tracking.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nalsa-legal-aid',
    title: 'National Legal Services Authority (NALSA — Helpline 15100)',
    authority: 'National Legal Services Authority, Government of India',
    url: 'https://nalsa.gov.in',
    category: 'legal_aid',
    scope:
      'Free legal representation and guidance for eligible claimants and bereaved families preparing Railway Claims Tribunal petitions.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    category: 'grievance',
    scope:
      'Administrative escalation against Railway Administration delays in issuing incident records or processing announced ex-gratia relief (not a substitute for RCT filing).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const VERIFIED_HELPLINES = Object.freeze([
  Object.freeze({
    id: 'rail-139',
    number: '139',
    name: 'Indian Railways RailMadad & Integrated Helpline',
    authority: 'Ministry of Railways, Government of India',
    role: '24x7 railway emergency reporting, medical assistance coordination on trains/stations, and passenger grievance logging.',
    hours: '24x7',
    tollFree: false,
    officialUrl: 'https://railmadad.indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erss-112',
    number: '112',
    name: 'Emergency Response Support System (ERSS)',
    authority: 'Ministry of Home Affairs, Government of India',
    role: '24x7 unified emergency dispatch for police, GRP/RPF coordination, fire, and ambulance support.',
    hours: '24x7',
    tollFree: true,
    officialUrl: 'https://112.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nhm-108',
    number: '108',
    name: 'Emergency Medical & Trauma Ambulance Service (NHM / State EMS)',
    authority: 'National Health Mission & State Health Departments',
    role: 'Free 24x7 trauma ambulance transport to the nearest emergency hospital.',
    hours: '24x7',
    tollFree: true,
    officialUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nalsa-15100',
    number: '15100',
    name: 'NALSA Free Legal Aid Helpline',
    authority: 'National Legal Services Authority, Government of India',
    role: 'Free legal aid guidance for families and injured passengers seeking representation before the Railway Claims Tribunal.',
    hours: '24x7 IVR / Legal Aid Hours',
    tollFree: true,
    officialUrl: 'https://nalsa.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const COMPENSATION_MECHANISM_TYPES = Object.freeze({
  STATUTORY_RCT: 'statutory_rct',
  TRAVEL_INSURANCE: 'travel_insurance',
  EX_GRATIA: 'ex_gratia',
});

export const COMPENSATION_MECHANISM_DISTINCTIONS = Object.freeze([
  Object.freeze({
    type: COMPENSATION_MECHANISM_TYPES.STATUTORY_RCT,
    title: 'Statutory Compensation (Railways Act, 1989 & RCT)',
    legalBasis:
      'Statutory right under Sections 124 and 124A of the Railways Act, 1989 read with the Railway Accidents and Untoward Incidents (Compensation) Rules, 1990 (as amended).',
    adjudicatingForum: 'Railway Claims Tribunal (RCT) — quasi-judicial statutory tribunal',
    payer: 'Railway Administration / Ministry of Railways (Government of India)',
    liabilityPrinciple:
      'No-fault / strict statutory liability framework for qualifying train accidents (Sec 124) and untoward incidents (Sec 124A), subject to statutory exceptions and proof of bona fide passenger status/incident nexus.',
    claimProcess:
      'Formal claim application (Form AA / e-RCT at https://erct.gov.in) filed before the competent RCT Bench within the 1-year limitation period under Section 17(1)(b) of the RCT Act, 1987.',
    relationshipToOtherRoutes:
      'Independent statutory remedy. Receiving immediate ex-gratia assistance or holding contractual travel insurance does NOT extinguish the legal right to petition the RCT (though any specific adjustment rules, if applicable, are governed by law and Tribunal orders).',
    guaranteesOutcome: false,
    officialPortalUrl: 'https://erct.gov.in',
  }),
  Object.freeze({
    type: COMPENSATION_MECHANISM_TYPES.TRAVEL_INSURANCE,
    title: 'Passenger Travel / Personal Accident Insurance (Contractual)',
    legalBasis:
      'Private contractual insurance policy (for example, optional travel insurance opted during IRCTC e-ticket booking or an independent personal accident/travel policy).',
    adjudicatingForum: 'Designated General Insurance Company (and Insurance Ombudsman / Consumer Forum for insurer disputes — NOT the Railway Claims Tribunal)',
    payer: 'Designated General Insurance Company underwriting the policy',
    liabilityPrinciple:
      'Contractual liability strictly governed by policy terms, coverage opt-in, policy period, exclusions, and nominee/claimant documentation.',
    claimProcess:
      'Notify the underwriting insurer directly using the policy/certificate number, ticket/PNR reference, railway/police incident record, and hospital or death documentation.',
    relationshipToOtherRoutes:
      'Separate private contract. Indian Railways / IRCTC only facilitates policy issuance where opted; filing with an insurer is separate from and does not replace a statutory RCT petition.',
    guaranteesOutcome: false,
    officialPortalUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    type: COMPENSATION_MECHANISM_TYPES.EX_GRATIA,
    title: 'Ex-Gratia Assistance (Administrative Relief)',
    legalBasis:
      'Discretionary administrative / humanitarian relief announced by the Ministry of Railways, Zonal Railways, State Governments, or relief funds (such as PMNRF) following qualifying incidents.',
    adjudicatingForum: 'Railway Administration / District or State Administration (administrative disbursement — NOT a judicial Tribunal award)',
    payer: 'Ministry of Railways / Zonal Railway / Central or State Relief Fund as notified',
    liabilityPrinciple:
      'Humanitarian assistance extended without admission of legal fault, strictly subject to official announcement criteria, identity verification, and administrative sanction.',
    claimProcess:
      'Disbursed on-site or via railway/district nodal officers after verification of victim/next-of-kin identity and bank details; delays may be escalated administratively via RailMadad (139) or CPGRAMS.',
    relationshipToOtherRoutes:
      'Immediate relief only. Accepting ex-gratia assistance does NOT waive or bar an injured passenger or dependent family from pursuing full statutory compensation before the Railway Claims Tribunal.',
    guaranteesOutcome: false,
    officialPortalUrl: 'https://indianrailways.gov.in',
  }),
]);

export const QUALIFYING_INCIDENT_CATEGORIES = Object.freeze({
  TRAIN_ACCIDENT_SEC_124: 'train_accident_sec_124',
  UNTOWARD_INCIDENT_SEC_123C: 'untoward_incident_sec_123c',
  UNCLEAR_OR_OTHER: 'unclear_or_other',
});

export const BROAD_ELIGIBILITY_FRAMEWORK = Object.freeze({
  qualifyingEvents: Object.freeze([
    Object.freeze({
      id: QUALIFYING_INCIDENT_CATEGORIES.TRAIN_ACCIDENT_SEC_124,
      provision: 'Section 124 of the Railways Act, 1989',
      title: 'Qualifying Railway Accident',
      description:
        'An accident occurring in the course of working a railway — such as collision between trains (at least one carrying passengers), derailment, or other accident to a train carrying passengers — irrespective of whether there has been any wrongful act, neglect, or default on the part of the railway administration.',
    }),
    Object.freeze({
      id: QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C,
      provision: 'Section 123(c) read with Section 124A of the Railways Act, 1989',
      title: 'Untoward Incident',
      description:
        'Includes (1) commission of a terrorist act, violent attack, robbery, or dacoity; (2) indulging in rioting, shoot-out, or arson by any person in or on any train carrying passengers or within railway precincts (waiting hall, cloak room, booking/reservation office, platform, or other precinct place); or (3) the accidental falling of any passenger from a train carrying passengers.',
    }),
  ]),
  passengerRequirementNote:
    'For Section 124A untoward incident claims, the injured or deceased person generally needs to be a "passenger" within the statutory meaning (including a person with a valid ticket/pass, or a railway servant on duty, as interpreted under Sections 2(29) and 124A). Ticket loss during an accident does not automatically defeat a claim if credible corroborating circumstances are proved before the RCT, though the Tribunal evaluates evidence strictly case by case.',
  statutoryExceptionsSec124A: Object.freeze([
    Object.freeze({
      id: 'suicide_or_attempt',
      label: 'Suicide or attempted suicide by the passenger',
      provision: 'Section 124A proviso (a)',
    }),
    Object.freeze({
      id: 'self_inflicted_injury',
      label: 'Self-inflicted injury',
      provision: 'Section 124A proviso (b)',
    }),
    Object.freeze({
      id: 'own_criminal_act',
      label: 'Passenger’s own criminal act',
      provision: 'Section 124A proviso (c)',
    }),
    Object.freeze({
      id: 'intoxication_or_insanity',
      label: 'Any act committed by the passenger in a state of intoxication or insanity',
      provision: 'Section 124A proviso (d)',
    }),
    Object.freeze({
      id: 'natural_cause_or_disease',
      label: 'Any natural cause or disease or medical/surgical treatment unless necessitated by injury caused by the untoward incident',
      provision: 'Section 124A proviso (e)',
    }),
  ]),
  eligibleClaimantsSec125: Object.freeze([
    Object.freeze({
      id: 'injured_passenger',
      title: 'The Injured Person',
      provision: 'Section 125(1)(a) of the Railways Act, 1989',
      detail: 'A passenger who sustained injury or loss in the qualifying accident or untoward incident.',
    }),
    Object.freeze({
      id: 'duly_authorized_agent',
      title: 'Duly Authorized Agent',
      provision: 'Section 125(1)(b) of the Railways Act, 1989',
      detail: 'Any agent duly authorized in writing by the injured person.',
    }),
    Object.freeze({
      id: 'minor_guardian',
      title: 'Guardian of a Minor',
      provision: 'Section 125(1)(c) of the Railways Act, 1989',
      detail: 'Where the injured person is a minor, any guardian acting on the minor’s behalf.',
    }),
    Object.freeze({
      id: 'deceased_dependants',
      title: 'Dependants of a Deceased Passenger',
      provision: 'Section 125(1)(d) read with Section 123(b) of the Railways Act, 1989',
      detail:
        'In fatal cases, statutory dependants as defined under Section 123(b) (such as spouse, minor/unmarried/widowed/dependent children, dependent parents, or minor/dependent siblings as specified in the statute).',
    }),
  ]),
  nonGuaranteeNote: NO_GUARANTEE_DISCLAIMER,
});

export const LIMITATION_PERIOD_GUIDANCE = Object.freeze({
  statute: 'Railway Claims Tribunal Act, 1987',
  primaryProvision: 'Section 17(1)(b) (read with Section 13(1)(a)(ii) and Section 13(1-A))',
  limitationPeriodDays: 365,
  limitationPeriodText: '1 year from the date of occurrence of the railway accident or untoward incident',
  condonationProvision: 'Section 17(2) of the Railway Claims Tribunal Act, 1987',
  condonationRule:
    'An application filed after the 1-year limitation period may be entertained by the Railway Claims Tribunal ONLY if the applicant satisfies the Tribunal that there was "sufficient cause" for not making the application within that period. Condonation of delay is entirely within the Tribunal’s judicial discretion and is never guaranteed.',
  appealProvision: 'Section 23 of the Railway Claims Tribunal Act, 1987 (appeal to the High Court within 90 days from the date of order/award)',
  separateTrackTimelines:
    'Contractual travel insurance claims follow the insurer’s policy intimation deadlines, while administrative ex-gratia relief follows Ministry of Railways / State Government orders — neither extends the 1-year statutory limitation period for filing before the RCT.',
  officialSources: Object.freeze([
    Object.freeze({
      title: 'India Code — Railway Claims Tribunal Act, 1987 (Section 17)',
      url: 'https://indiacode.nic.in',
      isOfficial: true,
    }),
    Object.freeze({
      title: 'Railway Claims Tribunal (e-RCT Portal)',
      url: 'https://erct.gov.in',
      isOfficial: true,
    }),
    Object.freeze({
      title: 'Ministry of Railways / Indian Railways Official Portal',
      url: 'https://indianrailways.gov.in',
      isOfficial: true,
    }),
  ]),
});

export const OFFICIAL_CLAIM_ROUTE_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'emergency_care_and_reporting',
    title: 'Prioritize Medical Care and Official Incident Reporting',
    actor: 'Passenger / Family / Good Samaritan / Railway Staff',
    description:
      'Ensure emergency medical care first (112 / 108 / 139). Report the occurrence to the nearest Station Master, Railway Protection Force (RPF), or Government Railway Police (GRP) so a Station Master memo and official incident entry are created.',
    officialLink: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'preserve_evidence_and_records',
    title: 'Collect Incident, Travel, Medical & Dependency Records',
    actor: 'Injured Passenger / Family / Dependants',
    description:
      'Preserve the journey ticket/pass/PNR (or secondary travel proof), GRP/police report or inquest/panchnama, hospital admission/injury/discharge/post-mortem/death records, and statutory dependency proof under Section 123(b).',
    officialLink: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'separate_parallel_tracks',
    title: 'Separate Ex-Gratia, Insurance, and Statutory RCT Tracks',
    actor: 'Claimant / Family',
    description:
      'Track immediate ex-gratia disbursements separately from any optional travel insurance claim (filed directly with the underwriting insurer) and the statutory compensation petition (filed before the Railway Claims Tribunal). Accepting ex-gratia does not waive statutory RCT rights.',
    officialLink: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'identify_competent_rct_bench',
    title: 'Identify Competent Railway Claims Tribunal (RCT) Bench',
    actor: 'Claimant / Legal Aid Counsel (NALSA 15100)',
    description:
      'Under RCT territorial jurisdiction rules, check the competent RCT Bench having jurisdiction over (a) where the accident or untoward incident occurred, (b) where the claimant normally resides, or (c) where the concerned Zonal Railway headquarters is situated.',
    officialLink: 'https://erct.gov.in',
  }),
  Object.freeze({
    stepNumber: 5,
    id: 'file_within_limitation',
    title: 'File Claim Application (Form AA / e-RCT) Within 1-Year Limitation',
    actor: 'Claimant / Authorized Agent / Guardian / Dependant',
    description:
      'Submit the claim application in the prescribed Form (Form AA for accident/untoward incident compensation) via the e-RCT portal or competent RCT Bench within 1 year of the occurrence under Section 17(1)(b) of the RCT Act, 1987 (or attach a reasoned Section 17(2) condonation application if delayed).',
    officialLink: 'https://erct.gov.in',
  }),
  Object.freeze({
    stepNumber: 6,
    id: 'tribunal_adjudication_and_appeal',
    title: 'Tribunal Inquiry, Evidence Verification & Order / Appeal',
    actor: 'Railway Claims Tribunal Bench & Parties',
    description:
      'The RCT Bench examines railway/police reports, passenger status, medical/dependency evidence, and statutory exceptions before passing an independent judicial order. Any statutory appeal lies to the High Court under Section 23 of the RCT Act, 1987.',
    officialLink: 'https://indiacode.nic.in',
  }),
]);

export const FAMILY_DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'doc-travel-authority',
    category: 'travel_authority',
    label:
      'Journey ticket, e-ticket/PNR printout, season pass, platform/rail pass, or secondary travel corroboration if the ticket was lost during the incident',
    mandatory: true,
    keepOfflineOnly: true,
    note: 'Used to examine passenger status under the Railways Act, 1989.',
  }),
  Object.freeze({
    id: 'doc-station-master-grp-memo',
    category: 'incident_reporting',
    label:
      'Station Master memo, GRP/RPF Daily Diary / GD entry, FIR, spot panchnama, and police final report',
    mandatory: true,
    keepOfflineOnly: true,
    note: 'Establishes date, place, and official record of the accident or untoward incident.',
  }),
  Object.freeze({
    id: 'doc-medical-injury-records',
    category: 'medical_or_fatal_records',
    label:
      'Hospital admission/MLC summary, treatment/discharge summary, diagnostic records, and medical/disability assessment (for injury claims)',
    mandatory: true,
    keepOfflineOnly: true,
    note: 'Required by the Tribunal (and any insurer) to evaluate the nature and extent of injury.',
  }),
  Object.freeze({
    id: 'doc-fatal-postmortem-death',
    category: 'medical_or_fatal_records',
    label:
      'Inquest report (panchnama), post-mortem report, and official municipal/civil death certificate (for fatal cases)',
    mandatory: false,
    keepOfflineOnly: true,
    note: 'Mandatory in fatal claims to establish cause of death and date of occurrence.',
  }),
  Object.freeze({
    id: 'doc-claimant-dependency-proof',
    category: 'claimant_relationship_identity',
    label:
      'Government photo ID of claimant(s) and relationship / Section 123(b) dependency proof (family/ration card, birth/marriage certificate, or succession/legal-heir record where applicable)',
    mandatory: true,
    keepOfflineOnly: true,
    note: 'Keep original/photocopy IDs offline for RCT/insurer filing; never enter Aadhaar/PAN numbers into this tool.',
  }),
  Object.freeze({
    id: 'doc-insurance-and-exgratia-trail',
    category: 'parallel_claims',
    label:
      'Optional travel insurance policy certificate/nominee details (if opted) and acknowledgement/receipt of any railway ex-gratia assistance',
    mandatory: false,
    keepOfflineOnly: true,
    note: 'Keeps insurer claims separate from RCT statutory filings and avoids confusion across routes.',
  }),
  Object.freeze({
    id: 'doc-rct-form-aa-and-bank',
    category: 'rct_filing_and_banking',
    label:
      'Prescribed RCT claim application (Form AA), affidavit/condonation application under Section 17(2) if beyond 1 year, and claimant bank passbook/cancelled cheque copy for offline submission',
    mandatory: true,
    keepOfflineOnly: true,
    note: 'Verify current Form AA and e-RCT filing instructions directly on https://erct.gov.in.',
  }),
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'otp', regex: /\b(?:otp|pin|cvv)\s*[:=-]?\s*\d{4,8}\b/gi, replacement: '[REDACTED-SECRET]' },
]);

const PROHIBITED_PII_KEYS = Object.freeze([
  'aadhaar',
  'pan',
  'phone',
  'mobile',
  'email',
  'bankAccount',
  'ifsc',
  'upi',
  'otp',
  'password',
  'pnr',
  'ticketNumber',
  'deathCertificateFile',
  'postMortemFile',
  'medicalRecord',
]);

/**
 * Escapes untrusted text before inserting into printable HTML output.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Redacts Aadhaar, PAN, phone, email, bank account, and OTP values from free text.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') {
    return '';
  }
  let output = input;
  for (const pattern of SENSITIVE_TEXT_PATTERNS) {
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Detects whether a text string matches sensitive PII patterns.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) {
    return false;
  }
  return SENSITIVE_TEXT_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Sanitizes local preparation inputs by rejecting prohibited PII/document keys
 * and redacting sensitive patterns from string notes.
 */
export function sanitizeLocalClaimPrepInput(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Preparation payload must be a plain object.');
  }

  const blockedPiiFields = [];
  const sanitized = {};

  for (const [key, value] of Object.entries(payload)) {
    const lowerKey = key.toLowerCase();
    const isProhibited = PROHIBITED_PII_KEYS.some((blocked) =>
      lowerKey.includes(blocked.toLowerCase())
    );
    if (isProhibited) {
      blockedPiiFields.push(key);
      continue;
    }

    if (typeof value === 'string') {
      sanitized[key] = redactSensitiveText(value);
    } else {
      sanitized[key] = value;
    }
  }

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    blockedPiiFields,
    piiDetectedInNotes: typeof payload.note === 'string' && containsSensitivePII(payload.note),
    sanitized,
  };
}

/**
 * Evaluates whether a verified official source timestamp is within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  const verifiedMs = Date.parse(String(lastVerified || ''));
  const refMs =
    referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate));

  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return {
      isFresh: false,
      ageDays: null,
      maxAgeDays: MAX_SOURCE_AGE_DAYS,
      needsReview: true,
    };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;

  return {
    isFresh,
    ageDays,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
    needsReview: !isFresh,
  };
}

/**
 * Returns the structured comparison distinguishing statutory compensation (RCT),
 * contractual travel insurance, and administrative ex-gratia assistance.
 */
export function compareCompensationMechanisms(filterType = null) {
  const mechanisms = filterType
    ? COMPENSATION_MECHANISM_DISTINCTIONS.filter((item) => item.type === filterType)
    : [...COMPENSATION_MECHANISM_DISTINCTIONS];

  return {
    mechanisms,
    keyDistinctions: Object.freeze([
      'Statutory compensation under Sections 124/124A of the Railways Act, 1989 is adjudicated by the Railway Claims Tribunal (RCT).',
      'Optional passenger travel insurance (e.g., opted on ticket booking) is a private contractual claim with the underwriting insurer — not decided by the RCT.',
      'Ex-gratia assistance is discretionary humanitarian relief from railway/government authorities and does NOT waive or replace statutory RCT compensation.',
    ]),
    guaranteesEligibility: false,
    guaranteesCompensationAmount: false,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Evaluates the limitation timeline against the 1-year statutory window under
 * Section 17(1)(b) and Section 17(2) of the Railway Claims Tribunal Act, 1987.
 */
export function evaluateLimitationTimeline(incidentDate, referenceDate = new Date()) {
  if (!incidentDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(incidentDate))) {
    return {
      status: 'date_not_provided',
      withinOneYearLimit: null,
      daysElapsed: null,
      limitationDeadlineDate: null,
      requiresCondonationApplication: null,
      statutorySource: LIMITATION_PERIOD_GUIDANCE.primaryProvision,
      condonationSource: LIMITATION_PERIOD_GUIDANCE.condonationProvision,
      guidance:
        'Check the exact date of the accident or untoward incident. Under Section 17(1)(b) of the RCT Act, 1987, the statutory limitation period is 1 year from occurrence; beyond 1 year, condonation under Section 17(2) requires showing sufficient cause and is never guaranteed.',
    };
  }

  const incidentMs = Date.parse(`${incidentDate}T00:00:00Z`);
  const refDateObj =
    referenceDate instanceof Date ? referenceDate : new Date(String(referenceDate));
  const refMs = Date.UTC(
    refDateObj.getUTCFullYear(),
    refDateObj.getUTCMonth(),
    refDateObj.getUTCDate()
  );

  if (Number.isNaN(incidentMs) || Number.isNaN(refMs)) {
    return {
      status: 'invalid_date',
      withinOneYearLimit: null,
      daysElapsed: null,
      limitationDeadlineDate: null,
      requiresCondonationApplication: null,
      statutorySource: LIMITATION_PERIOD_GUIDANCE.primaryProvision,
      condonationSource: LIMITATION_PERIOD_GUIDANCE.condonationProvision,
      guidance: 'Provide a valid YYYY-MM-DD incident date to compare against the 1-year limitation period.',
    };
  }

  if (incidentMs > refMs) {
    return {
      status: 'future_date_invalid',
      withinOneYearLimit: null,
      daysElapsed: null,
      limitationDeadlineDate: null,
      requiresCondonationApplication: null,
      statutorySource: LIMITATION_PERIOD_GUIDANCE.primaryProvision,
      condonationSource: LIMITATION_PERIOD_GUIDANCE.condonationProvision,
      guidance: 'Incident date cannot be in the future relative to the reference date.',
    };
  }

  const deadlineDate = new Date(incidentMs);
  deadlineDate.setUTCFullYear(deadlineDate.getUTCFullYear() + 1);
  const limitationDeadlineDate = deadlineDate.toISOString().slice(0, 10);
  const daysElapsed = Math.floor((refMs - incidentMs) / (1000 * 60 * 60 * 24));
  const withinOneYearLimit = refMs <= deadlineDate.getTime();

  return {
    status: withinOneYearLimit ? 'within_statutory_one_year' : 'beyond_one_year_condonation_needed',
    withinOneYearLimit,
    daysElapsed,
    limitationDeadlineDate,
    requiresCondonationApplication: !withinOneYearLimit,
    statutorySource: LIMITATION_PERIOD_GUIDANCE.primaryProvision,
    condonationSource: LIMITATION_PERIOD_GUIDANCE.condonationProvision,
    guidance: withinOneYearLimit
      ? `Incident is within the 1-year statutory period ending ${limitationDeadlineDate} under Section 17(1)(b) of the RCT Act, 1987. Timely filing is recommended.`
      : `More than 1 year has elapsed since ${incidentDate} (1-year deadline was ${limitationDeadlineDate}). Filing now requires an application for condonation of delay under Section 17(2) showing "sufficient cause"; condonation is discretionary and not guaranteed.`,
  };
}

/**
 * Explains the applicable official claim route and broad statutory screening
 * considerations without ever guaranteeing eligibility or payout amounts.
 */
export function assessClaimRouteAndBroadEligibility(scenario = {}) {
  const activeEmergency = Boolean(scenario.activeEmergency);

  if (activeEmergency) {
    return {
      frameworkFit: 'emergency_first_halt',
      guaranteesEligibility: false,
      guaranteesCompensationAmount: false,
      guaranteedAmountInr: null,
      neverReplacesEmergencyCare: true,
      emergencyNotice: EMERGENCY_AND_RAIL_HELPLINE_NOTICE,
      immediateHelplines: VERIFIED_HELPLINES,
      disclaimer: NO_GUARANTEE_DISCLAIMER,
      officialSources: OFFICIAL_RAIL_AND_RCT_SOURCES,
    };
  }

  const incidentCategory = Object.values(QUALIFYING_INCIDENT_CATEGORIES).includes(
    scenario.incidentCategory
  )
    ? scenario.incidentCategory
    : QUALIFYING_INCIDENT_CATEGORIES.UNCLEAR_OR_OTHER;

  const hasValidTicketOrPass =
    typeof scenario.hasValidTicketOrPass === 'boolean' ? scenario.hasValidTicketOrPass : null;
  const hasTravelInsurance = Boolean(scenario.hasTravelInsurance);
  const exGratiaAnnouncedOrReceived = Boolean(scenario.exGratiaAnnouncedOrReceived);
  const exclusionFlags = Array.isArray(scenario.statutoryExclusionFlags)
    ? scenario.statutoryExclusionFlags.filter((flag) =>
        BROAD_ELIGIBILITY_FRAMEWORK.statutoryExceptionsSec124A.some((exc) => exc.id === flag)
      )
    : [];

  const limitationEvaluation = evaluateLimitationTimeline(
    scenario.incidentDate,
    scenario.referenceDate || new Date()
  );

  const applicableTracks = [COMPENSATION_MECHANISM_TYPES.STATUTORY_RCT];
  if (hasTravelInsurance) {
    applicableTracks.push(COMPENSATION_MECHANISM_TYPES.TRAVEL_INSURANCE);
  }
  if (exGratiaAnnouncedOrReceived) {
    applicableTracks.push(COMPENSATION_MECHANISM_TYPES.EX_GRATIA);
  }

  const considerations = [];

  if (incidentCategory === QUALIFYING_INCIDENT_CATEGORIES.TRAIN_ACCIDENT_SEC_124) {
    considerations.push(
      'Section 124 (Railways Act, 1989) framework covers qualifying train collisions, derailments, or accidents to passenger-carrying trains, subject to Tribunal verification.'
    );
  } else if (incidentCategory === QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C) {
    considerations.push(
      'Sections 123(c) & 124A (Railways Act, 1989) framework covers qualifying untoward incidents (such as accidental falling from a train or violent acts/terrorist acts/rioting in railway precincts), subject to Tribunal proof.'
    );
  } else {
    considerations.push(
      'Incident category is not yet classified as a Section 124 train accident or Section 123(c) untoward incident; verify facts with official Station Master / GRP records and legal counsel.'
    );
  }

  if (hasValidTicketOrPass === false) {
    considerations.push(
      'Absence of a preserved ticket or pass requires careful evidentiary corroboration of bona fide passenger status (or statutory exceptions), as assessed strictly by the RCT Bench.'
    );
  } else if (hasValidTicketOrPass === true) {
    considerations.push(
      'Preserved ticket/PNR/pass supports initial documentation of passenger travel status, subject to official verification.'
    );
  }

  if (exclusionFlags.length > 0) {
    considerations.push(
      `Potential Section 124A statutory exception flags noted (${exclusionFlags.join(', ')}); if established, statutory compensation under Section 124A may be barred.`
    );
  }

  if (limitationEvaluation.requiresCondonationApplication) {
    considerations.push(
      'Because 1 year has elapsed since the incident date, a Section 17(2) condonation-of-delay application showing sufficient cause is required and subject to RCT discretion.'
    );
  }

  if (hasTravelInsurance) {
    considerations.push(
      'Optional travel insurance is a separate contractual claim with the underwriting insurer and does not replace or preclude a statutory RCT petition.'
    );
  }

  if (exGratiaAnnouncedOrReceived) {
    considerations.push(
      'Administrative ex-gratia assistance is separate humanitarian relief and does not waive the right to file a statutory RCT claim.'
    );
  }

  let frameworkFit = 'insufficient_details_for_screening';
  if (exclusionFlags.length > 0) {
    frameworkFit = 'statutory_exclusion_flag_present';
  } else if (limitationEvaluation.requiresCondonationApplication) {
    frameworkFit = 'requires_limitation_condonation_review';
  } else if (
    incidentCategory === QUALIFYING_INCIDENT_CATEGORIES.TRAIN_ACCIDENT_SEC_124 ||
    incidentCategory === QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C
  ) {
    frameworkFit = 'appears_within_broad_framework';
  }

  return {
    frameworkFit,
    guaranteesEligibility: false,
    guaranteesCompensationAmount: false,
    guaranteedAmountInr: null,
    incidentCategory,
    applicableTracks,
    mechanismComparisons: compareCompensationMechanisms().mechanisms.filter((m) =>
      applicableTracks.includes(m.type)
    ),
    limitationEvaluation,
    exclusionFlags,
    considerations,
    claimRouteSteps: OFFICIAL_CLAIM_ROUTE_STEPS,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    officialSources: OFFICIAL_RAIL_AND_RCT_SOURCES,
  };
}

/**
 * Evaluates the family document checklist locally while blocking/redacting PII.
 */
export function evaluateFamilyDocumentChecklist({
  checkedItemIds = [],
  note = '',
  blockedInputs = {},
} = {}) {
  const sanitizedInput = sanitizeLocalClaimPrepInput({ note, ...blockedInputs });
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);

  const items = FAMILY_DOCUMENT_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const mandatoryItems = items.filter((item) => item.mandatory);
  const completedCount = items.filter((item) => item.completed).length;
  const completedMandatoryCount = mandatoryItems.filter((item) => item.completed).length;

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    guaranteesEligibility: false,
    guaranteesCompensationAmount: false,
    privacyNotice: PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    items,
    totalCount: items.length,
    completedCount,
    mandatoryCount: mandatoryItems.length,
    completedMandatoryCount,
    readinessPercentage: Math.round((completedCount / items.length) * 100),
    allMandatoryCompleted: completedMandatoryCount === mandatoryItems.length,
    safeLocalNote: sanitizedInput.sanitized.note || '',
    blockedPiiFields: sanitizedInput.blockedPiiFields,
    piiDetectedInNotes: sanitizedInput.piiDetectedInNotes,
    limitationSource: LIMITATION_PERIOD_GUIDANCE,
  };
}

/**
 * Builds an XSS-safe offline printable family claim reference sheet with
 * [FILL OFFLINE] placeholders so sensitive identity/ticket/medical data stays on paper.
 */
export function buildPrintableFamilyClaimSummaryHtml({
  checkedItemIds = [],
  note = '',
  scenario = {},
} = {}) {
  const checklist = evaluateFamilyDocumentChecklist({ checkedItemIds, note });
  const assessment = assessClaimRouteAndBroadEligibility(scenario);

  const sourceRows = OFFICIAL_RAIL_AND_RCT_SOURCES.map(
    (s) => `<li><strong>${escapeHtml(s.title)}</strong>: ${escapeHtml(s.url)} — ${escapeHtml(s.scope)}</li>`
  ).join('');

  const distinctionRows = COMPENSATION_MECHANISM_DISTINCTIONS.map(
    (d) =>
      `<li><strong>${escapeHtml(d.title)}:</strong> Forum: ${escapeHtml(
        d.adjudicatingForum
      )}. Legal basis: ${escapeHtml(d.legalBasis)}</li>`
  ).join('');

  const checklistRows = checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong> (${escapeHtml(
          item.category
        )})</li>`
    )
    .join('');

  const routeRows = OFFICIAL_CLAIM_ROUTE_STEPS.map(
    (step) =>
      `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
        step.description
      )}</li>`
  ).join('');

  const noteBlock = checklist.safeLocalNote
    ? `<p><strong>Local Family Note:</strong> ${escapeHtml(checklist.safeLocalNote)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3363_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3363_METADATA.title)}</h1>
  <p><strong>Disclaimer:</strong> ${escapeHtml(NO_GUARANTEE_DISCLAIMER)}</p>
  <p><strong>Safety First:</strong> ${escapeHtml(EMERGENCY_AND_RAIL_HELPLINE_NOTICE)}</p>
  <p><strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_AND_LOCAL_PREPARATION_NOTICE)}</p>
  <p><strong>Framework Screening Status:</strong> ${escapeHtml(
    assessment.frameworkFit
  )} | <strong>Limitation Period:</strong> ${escapeHtml(
    LIMITATION_PERIOD_GUIDANCE.limitationPeriodText
  )} (${escapeHtml(LIMITATION_PERIOD_GUIDANCE.primaryProvision)})</p>

  <h2>Offline Case Reference Box (Fill on Paper Only)</h2>
  <ul>
    <li>Train Name / Number &amp; Station / Incident Location: [FILL OFFLINE]</li>
    <li>Date &amp; Time of Incident / Station Master &amp; GRP Reference: [FILL OFFLINE]</li>
    <li>Ticket / PNR / Pass Number (Keep Offline): [FILL OFFLINE]</li>
    <li>Competent RCT Bench &amp; e-RCT Diary / Case Number: [FILL OFFLINE]</li>
  </ul>

  <h2>Statutory vs. Insurance vs. Ex-Gratia Distinctions</h2>
  <ul>${distinctionRows}</ul>

  <h2>Official Claim Route Steps</h2>
  <ol>${routeRows}</ol>

  <h2>Family Document Checklist (${escapeHtml(checklist.readinessPercentage)}%)</h2>
  <ul>${checklistRows}</ul>
  ${noteBlock}

  <h2>Limitation Period &amp; Statutory Sources</h2>
  <p>${escapeHtml(LIMITATION_PERIOD_GUIDANCE.condonationRule)}</p>
  <ul>${sourceRows}</ul>
</body>
</html>`;
}

/**
 * Returns the complete Rail Accident Passenger Compensation Claim Route Explainer overview
 * with freshness-checked official RCT and Indian Railways links.
 */
export function getRailAccidentCompensationOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();

  const officialSourcesWithFreshness = OFFICIAL_RAIL_AND_RCT_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  const helplinesWithFreshness = VERIFIED_HELPLINES.map((helpline) => ({
    ...helpline,
    freshness: evaluateSourceFreshness(helpline.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3363_METADATA,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    emergencyNotice: EMERGENCY_AND_RAIL_HELPLINE_NOTICE,
    privacyNotice: PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
    broadEligibilityFramework: BROAD_ELIGIBILITY_FRAMEWORK,
    mechanismDistinctions: COMPENSATION_MECHANISM_DISTINCTIONS,
    claimRouteSteps: OFFICIAL_CLAIM_ROUTE_STEPS,
    limitationPeriodGuidance: LIMITATION_PERIOD_GUIDANCE,
    familyDocumentChecklist: FAMILY_DOCUMENT_CHECKLIST_ITEMS,
    officialSources: officialSourcesWithFreshness,
    verifiedHelplines: helplinesWithFreshness,
  };
}

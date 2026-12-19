/**
 * issue3366RoadAccidentCashlessTreatmentService.js
 *
 * Issue #3366: Road Accident Victim Cashless Treatment Scheme Eligibility Explainer.
 *
 * Explains the official Government of India cashless treatment framework for
 * road accident victims notified by the Ministry of Road Transport and Highways
 * (MoRTH) under Section 162 of the Motor Vehicles Act, 1988 — notified via
 * S.O. 2015(E) (May 5, 2025), operationalized via S.O. 2489(E) (June 4, 2025),
 * and amended/renamed as the PM-RAHAT Scheme via S.O. 952(E) (February 19, 2026).
 *
 * Acceptance Criteria Covered:
 *   1. Uses current Ministry of Road Transport and Highways (MoRTH) scheme notifications.
 *   2. Explains designated hospital, police (eDAR), SHA/MVAF, and family claim-process
 *      roles without ever replacing or delaying emergency medical care.
 *   3. Provides a structured family information checklist and verified official
 *      helpline links (112, 108, 1033, 14555, 15100, MoRTH, NHA, eGazette, CPGRAMS).
 *   4. Clearly states pan-India jurisdiction, effective date, and scheme limitations.
 */

export const ISSUE_3366_METADATA = Object.freeze({
  issueNumber: 3366,
  title: 'Road Accident Victim Cashless Treatment Scheme Eligibility Explainer',
  schemeName:
    'Cashless Treatment of Road Accident Victims Scheme, 2025 (PM-RAHAT: Prime Minister – Road Accident Victims’ Hospitalisation and Assured Treatment Scheme)',
  domain: 'road-safety-emergency-healthcare',
  statutoryBasis:
    'Section 162 read with Section 215(4) and Section 164B of the Motor Vehicles Act, 1988; Section 134A (Good Samaritan Protection)',
  effectiveDate: '2025-05-05',
  lastVerified: '2026-12-17',
  maxCoverageInr: 150000,
  maxCoverageDays: 7,
  firstHospitalizationWindowHours: 24,
  stabilizationNonLifeThreateningHours: 24,
  stabilizationLifeThreateningHours: 48,
  policeAuthenticationTargetHours: 6,
  neverReplacesEmergencyCare: true,
  localOnlyPreparation: true,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const EMERGENCY_CARE_FIRST_NOTICE =
  'EMERGENCY CARE FIRST — DO NOT DELAY TREATMENT: Call 112 (ERSS), 108 (Emergency Ambulance), or 1033 (National Highway Helpline) and rush the injured person to the nearest hospital immediately. Under Section 134A of the Motor Vehicles Act, 1988 and Supreme Court precedent (Pt. Parmanand Katara), life-saving emergency care must never be delayed for scheme verification, police FIRs, or advance payment.';

export const PRIVACY_AND_LOCAL_PREPARATION_NOTICE =
  'Privacy-first local preparation: Do NOT enter Aadhaar, PAN, Driving Licence numbers, phone numbers, email addresses, bank/UPI account details, OTPs, or raw clinical/MLC files here. Any optional preparation notes are kept local with automatic PII redaction.';

export const MORTH_SCHEME_NOTIFICATIONS = Object.freeze([
  Object.freeze({
    id: 'so-2015-e',
    notificationNumber: 'S.O. 2015(E)',
    issuedDate: '2025-05-05',
    effectiveDate: '2025-05-05',
    issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Government of India',
    statutoryProvision: 'Section 162 read with Section 215(4) of the Motor Vehicles Act, 1988',
    title: 'Cashless Treatment of Road Accident Victims Scheme, 2025',
    summary:
      'Notifies the pan-India statutory scheme entitling victims of motor-vehicle road accidents on any category of road to cashless trauma treatment up to ₹1,50,000 per victim for up to 7 days from the accident date.',
    officialUrl: 'https://egazette.gov.in',
    portalRefUrl: 'https://morth.nic.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'so-2489-e',
    notificationNumber: 'S.O. 2489(E)',
    issuedDate: '2025-06-04',
    effectiveDate: '2025-06-04',
    issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Government of India',
    statutoryProvision: 'Operational Guidelines & SOPs under Cashless Treatment Scheme, 2025',
    title: 'Operational Guidelines and Standard Operating Procedures (SOPs)',
    summary:
      'Defines stakeholder roles across designated hospitals (AB PM-JAY / NHA TMS 2.0), police authentication via eDAR, 24h/48h stabilization windows, State Health Agencies (SHAs), State Road Safety Councils, and Motor Vehicle Accident Fund (MVAF) claim settlement.',
    officialUrl: 'https://egazette.gov.in',
    portalRefUrl: 'https://morth.nic.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'so-952-e',
    notificationNumber: 'S.O. 952(E)',
    issuedDate: '2026-02-19',
    effectiveDate: '2026-02-19',
    issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Government of India',
    statutoryProvision: 'Amendment Notification under Section 162 of the Motor Vehicles Act, 1988',
    title: 'Prime Minister – Road Accident Victims’ Hospitalisation and Assured Treatment (PM-RAHAT) Scheme Amendment',
    summary:
      'Formally designates and operationalizes the cashless treatment scheme nationwide as the PM-RAHAT Scheme following the national rollout on February 13, 2026, reinforcing ERSS 112 integration, eDAR–TMS 2.0 linkage, and timely MVAF reimbursement.',
    officialUrl: 'https://egazette.gov.in',
    portalRefUrl: 'https://pib.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'mva-sec-134a',
    notificationNumber: 'Section 134A MV Act (Good Samaritan Rules)',
    issuedDate: '2020-09-29',
    effectiveDate: '2020-10-01',
    issuingAuthority: 'Ministry of Road Transport and Highways (MoRTH), Government of India',
    statutoryProvision: 'Section 134A of the Motor Vehicles Act, 1988 & Central Motor Vehicles Rules',
    title: 'Protection of Good Samaritans (Rah-Veers)',
    summary:
      'Protects bystanders/Good Samaritans who render emergency medical or non-medical assistance to road accident victims from civil or criminal liability, police detention, or hospital billing demands.',
    officialUrl: 'https://indiacode.nic.in',
    portalRefUrl: 'https://morth.nic.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const VERIFIED_HELPLINES = Object.freeze([
  Object.freeze({
    id: 'erss-112',
    number: '112',
    name: 'Emergency Response Support System (ERSS)',
    authority: 'Ministry of Home Affairs, Government of India',
    roleInScheme:
      'Primary 24x7 emergency dispatch integrated with PM-RAHAT to coordinate police response, ambulance dispatch, and nearest designated hospital location during the Golden Hour.',
    coverage: 'All States & Union Territories',
    hours: '24x7',
    tollFree: true,
    priority: 1,
    officialUrl: 'https://112.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nhm-108',
    number: '108',
    name: 'State Emergency Medical & Trauma Ambulance Service (NHM / EMS)',
    authority: 'National Health Mission (MoHFW) & State Health Departments',
    roleInScheme:
      'Free 24x7 emergency trauma ambulance transport from accident scene to nearest hospital / designated trauma facility.',
    coverage: 'Participating States & Union Territories across India',
    hours: '24x7',
    tollFree: true,
    priority: 2,
    officialUrl: 'https://nhm.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nhai-1033',
    number: '1033',
    name: 'National Highway Accident & Trauma Helpline (NHAI)',
    authority: 'National Highways Authority of India (MoRTH)',
    roleInScheme:
      '24x7 trauma ambulance dispatch and highway patrol assistance for road accidents occurring on National Highways.',
    coverage: 'National Highways across India',
    hours: '24x7',
    tollFree: true,
    priority: 3,
    officialUrl: 'https://nhai.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nha-14555',
    number: '14555',
    name: 'National Health Authority (NHA) Scheme & Grievance Helpline',
    authority: 'National Health Authority (NHA), Government of India',
    roleInScheme:
      'Official public helpline for designated hospital verification, TMS 2.0 cashless admission questions, and grievances if a designated hospital denies covered cashless treatment or demands advance payment.',
    coverage: 'Pan-India',
    hours: '24x7',
    tollFree: true,
    priority: 4,
    officialUrl: 'https://nha.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nalsa-15100',
    number: '15100',
    name: 'National Legal Services Authority (NALSA) Legal Aid Helpline',
    authority: 'National Legal Services Authority, Government of India',
    roleInScheme:
      'Free legal assistance for Motor Accident Claims Tribunal (MACT) petitions, hit-and-run solatium claims, or post-hospitalization statutory compensation.',
    coverage: 'Pan-India',
    hours: 'Toll-free legal aid hours / 24x7 IVR',
    tollFree: true,
    priority: 5,
    officialUrl: 'https://nalsa.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const OFFICIAL_SCHEME_SOURCES = Object.freeze([
  Object.freeze({
    id: 'morth-portal',
    title: 'Ministry of Road Transport and Highways (MoRTH)',
    authority: 'Ministry of Road Transport and Highways, Government of India',
    url: 'https://morth.nic.in',
    scope: 'Policy notifications, Section 162 statutory framework, State Road Safety Council oversight, and Good Samaritan guidelines.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nha-portal',
    title: 'National Health Authority (NHA) — TMS 2.0 & Empanelled Hospitals',
    authority: 'National Health Authority, Government of India',
    url: 'https://nha.gov.in',
    scope: 'Implementing agency for Transaction Management System (TMS 2.0), designated AB PM-JAY hospital onboarding, and 14555 grievance helpline.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'parivahan-edar',
    title: 'Parivahan / eDAR (Electronic Detailed Accident Report)',
    authority: 'MoRTH & National Informatics Centre (NIC)',
    url: 'https://parivahan.gov.in',
    scope: 'Police road-accident recording, digital victim authentication, and MVAF / insurance integration.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'egazette-portal',
    title: 'The Gazette of India (eGazette)',
    authority: 'Department of Publication, Government of India',
    url: 'https://egazette.gov.in',
    scope: 'Official Gazette texts of S.O. 2015(E), S.O. 2489(E), and S.O. 952(E).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'pib-portal',
    title: 'Press Information Bureau (PIB) — Official MoRTH Releases',
    authority: 'Ministry of Information and Broadcasting, Government of India',
    url: 'https://pib.gov.in',
    scope: 'Official government releases detailing the May 5, 2025 rollout, SOPs, and February 2026 PM-RAHAT operationalization.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    scope: 'Formal administrative grievance escalation against hospital empanelment/SHA delays or police eDAR verification bottlenecks.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const SCHEME_JURISDICTION_AND_VALIDITY = Object.freeze({
  jurisdiction: 'Pan-India (All States and Union Territories of India)',
  roadCoverage:
    'Applies to accidents on ANY category of road (National Highways, State Highways, urban streets, district roads, and rural roads).',
  beneficiaryScope:
    'Any person injured in a road accident caused by the use of a motor vehicle in India, irrespective of nationality, income, or state of domicile.',
  effectiveDate: '2025-05-05',
  effectiveDateTimeline: Object.freeze([
    Object.freeze({
      date: '2024-03-14',
      milestone: 'Pilot Rollout Initiated (Chandigarh & select states including Assam, Punjab, Haryana, Uttarakhand, Puducherry)',
    }),
    Object.freeze({
      date: '2025-05-05',
      milestone: 'Pan-India Statutory Effective Date under S.O. 2015(E) (Cashless Treatment of Road Accident Victims Scheme, 2025)',
    }),
    Object.freeze({
      date: '2025-06-04',
      milestone: 'Detailed Operational Guidelines & SOPs notified under S.O. 2489(E)',
    }),
    Object.freeze({
      date: '2026-02-19',
      milestone: 'Amended and formally named PM-RAHAT Scheme under S.O. 952(E) (launched February 13, 2026)',
    }),
  ]),
  governanceHierarchy: Object.freeze({
    centralPolicy: 'Ministry of Road Transport and Highways (MoRTH)',
    centralImplementingIT: 'National Health Authority (NHA) via TMS 2.0 integrated with MoRTH eDAR',
    stateOversight: 'State Road Safety Council & State Health Agency (SHA)',
    districtOversight: 'District Road Safety Committee & Jurisdictional Police',
    fundingMechanism:
      'Motor Vehicle Accident Fund (MVAF) under Section 164B MV Act — funded by general insurers (via General Insurance Council) for insured vehicles and Central Government budget for uninsured / hit-and-run cases.',
  }),
});

export const SCHEME_LIMITATIONS = Object.freeze([
  Object.freeze({
    id: 'financial-cap-150k',
    title: '₹1,50,000 Per-Victim Financial Ceiling',
    detail:
      'Cashless treatment under the scheme is capped at ₹1,50,000 per victim per accident. Medical expenses beyond ₹1.5 lakh are not covered by this statutory scheme and must be handled via private insurance, eligible central/state schemes post-cap, or personal/MACT claims.',
  }),
  Object.freeze({
    id: 'duration-cap-7-days',
    title: 'Maximum 7-Day Treatment Window',
    detail:
      'Cashless cover applies for a maximum of 7 days from the date of the accident (whichever limit—₹1.5 lakh or 7 days—is reached earlier).',
  }),
  Object.freeze({
    id: 'first-hospitalization-24h',
    title: '24-Hour First-Hospitalization Window',
    detail:
      'To qualify under the scheme, the victim’s first hospitalization must take place within 24 hours of the accident.',
  }),
  Object.freeze({
    id: 'motor-vehicle-and-edar-auth',
    title: 'Motor-Vehicle Nexus & Police eDAR Authentication',
    detail:
      'Covers injuries caused by the use of a motor vehicle on a road. While initial stabilization (up to 24h non-life-threatening / 48h life-threatening) must begin without waiting for paperwork, continued cashless package coverage requires police authentication on eDAR.',
  }),
  Object.freeze({
    id: 'designated-vs-nondesignated-scope',
    title: 'Full Package Limited to Designated Hospitals',
    detail:
      'Full cashless trauma treatment up to ₹1.5 lakh / 7 days is delivered at designated hospitals (AB PM-JAY / NHA TMS 2.0 empanelled). Non-designated hospitals must still provide immediate life-saving stabilization and assist with safe transfer to a designated hospital rather than full 7-day cashless package care.',
  }),
  Object.freeze({
    id: 'precedence-over-other-schemes',
    title: 'Scheme Precedence & No Double Billing',
    detail:
      'Takes precedence over other Central or State health insurance schemes for initial accident trauma care so hospitals cannot bill two public schemes simultaneously for the same covered package.',
  }),
  Object.freeze({
    id: 'does-not-replace-emergency-or-mact',
    title: 'Does Not Replace Emergency Response or Long-Term Compensation',
    detail:
      'This scheme covers acute hospitalization only. It never replaces calling 112/108/1033 in an emergency, and does not bar or replace long-term compensation claims before the Motor Accident Claims Tribunal (MACT) or hit-and-run solatium claims.',
  }),
]);

export const HOSPITAL_CATEGORIES = Object.freeze({
  DESIGNATED: 'designated',
  NON_DESIGNATED: 'non_designated',
  UNKNOWN: 'unknown',
});

export const HOSPITAL_CATEGORY_DISTINCTIONS = Object.freeze([
  Object.freeze({
    hospitalType: HOSPITAL_CATEGORIES.DESIGNATED,
    label: 'Designated Hospital (AB PM-JAY / NHA TMS 2.0 Empanelled)',
    dutyOnArrival:
      'Immediately admit and stabilize the road accident victim without demanding advance payment, and register the case on NHA TMS 2.0 to trigger police eDAR intimation.',
    stabilizationWindow:
      'Up to 24 hours (non-life-threatening) or up to 48 hours (life-threatening) assured stabilization pending police authentication.',
    fullSchemeBenefit:
      'Full cashless trauma care up to ₹1,50,000 for up to 7 days from the accident date upon eDAR confirmation.',
    claimSubmission:
      'Hospital submits discharge & treatment claim directly on NHA TMS 2.0 to the State Health Agency (SHA) for MVAF reimbursement.',
  }),
  Object.freeze({
    hospitalType: HOSPITAL_CATEGORIES.NON_DESIGNATED,
    label: 'Non-Designated Hospital (Nearest Emergency Facility)',
    dutyOnArrival:
      'Must NOT refuse immediate life-saving emergency stabilization care (binding under Section 134A context and Supreme Court trauma-care mandates).',
    stabilizationWindow:
      'Provides immediate emergency stabilization to save life/limb and prepares safe clinical stabilization summary for transfer.',
    fullSchemeBenefit:
      'Full 7-day / ₹1.5 lakh cashless package is anchored at designated hospitals; once stabilized, coordinate prompt transfer via 108/112 to the nearest designated hospital.',
    claimSubmission:
      'Stabilization protocols/expenses are governed by SOP rules; family should not be detained or forced to forego emergency stabilization.',
  }),
]);

export const STAKEHOLDER_ROLES = Object.freeze([
  Object.freeze({
    roleId: 'hospital',
    roleName: 'Designated & Treating Hospitals',
    digitalPlatform: 'NHA Transaction Management System (TMS 2.0)',
    keyResponsibilities: Object.freeze([
      'Prioritize Golden Hour emergency stabilization immediately on arrival without demanding cash deposits.',
      'Register the victim on NHA TMS 2.0 and generate the TMS Case/Victim ID, which automatically alerts jurisdictional police via eDAR.',
      'Provide assured stabilization up to 24 hours (non-life-threatening) or 48 hours (life-threatening) without waiting for paper FIRs.',
      'Continue cashless treatment up to ₹1,50,000 and 7 days from accident date once police authenticate on eDAR.',
      'Upon discharge, upload treatment records and claim on TMS 2.0 to the State Health Agency (SHA) for MVAF settlement.',
    ]),
    whatTheyMustNotDo:
      'Must not refuse emergency stabilization, demand upfront cash deposits for covered scheme care at designated hospitals, or detain a Good Samaritan.',
  }),
  Object.freeze({
    roleId: 'police',
    roleName: 'Jurisdictional Police',
    digitalPlatform: 'MoRTH Electronic Detailed Accident Report (eDAR)',
    keyResponsibilities: Object.freeze([
      'Receive automated accident-victim intimation from hospital TMS 2.0 on the eDAR portal.',
      'Verify motor-vehicle road-accident occurrence and authenticate the victim ID on eDAR (target within 6 hours, and within the 24h/48h stabilization window).',
      'Record vehicle and insurance status (insured vs. uninsured / hit-and-run) so MVAF routes reimbursement accurately.',
      'Coordinate with ERSS 112 / bystanders without harassing Good Samaritans protected under Section 134A MV Act.',
    ]),
    whatTheyMustNotDo:
      'Must not delay hospital trauma care for physical FIR paperwork or compel Good Samaritans to stay at the police station or hospital.',
  }),
  Object.freeze({
    roleId: 'family',
    roleName: 'Victim, Family & Good Samaritans (Rah-Veers)',
    digitalPlatform: '112 / 14555 Helplines & Local Hospital Helpdesk (Ayushman Mitra / Nodal Desk)',
    keyResponsibilities: Object.freeze([
      'Prioritize calling 112 / 108 / 1033 and getting the victim to the nearest hospital within 24 hours.',
      'Share known victim identity / next-of-kin contact and basic accident location/time directly with the hospital emergency desk when safe.',
      'Ask the hospital helpdesk (Ayushman Mitra / PM-RAHAT desk) to confirm TMS 2.0 registration and note the TMS/eDAR reference offline.',
      'Plan post-Day-7 or above-₹1.5 lakh care options early if severe polytrauma may exceed scheme caps.',
      'Report unlawful advance payment demands or denial at a designated hospital to NHA Helpline 14555, SHA, or CPGRAMS.',
    ]),
    whatTheyMustNotDo:
      'Families do NOT submit TMS 2.0 reimbursement claims themselves and should never delay urgent medical care to collect paperwork.',
  }),
  Object.freeze({
    roleId: 'sha_mvaf',
    roleName: 'State Health Agency (SHA), State Road Safety Council & MVAF',
    digitalPlatform: 'NHA TMS 2.0 & Motor Vehicle Accident Fund (MVAF) Settlement Pipeline',
    keyResponsibilities: Object.freeze([
      'SHA verifies discharge claims submitted by designated hospitals on TMS 2.0.',
      'Approves eligible claims for disbursement through the Motor Vehicle Accident Fund (target 10-day payout post-approval).',
      'General Insurance Council / insurers fund insured-vehicle claims; Central Government budget supports uninsured and hit-and-run cases.',
      'State Road Safety Councils and District Road Safety Committees monitor hospital compliance and grievance resolution.',
    ]),
    whatTheyMustNotDo:
      'Must not route family members to chase insurers directly for covered cashless treatment bills within the ₹1.5 lakh / 7-day statutory package.',
  }),
]);

export const CLAIM_PROCESS_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    actor: 'Victim / Bystander / Ambulance (112 / 108 / 1033)',
    title: 'Immediate Golden Hour Rescue & Hospital Arrival (Within 24 Hours)',
    description:
      'Dial 112, 108, or 1033 (National Highways) and shift the victim to the nearest designated hospital (or nearest facility for immediate stabilization if critical). First hospitalization must occur within 24 hours of the accident.',
  }),
  Object.freeze({
    stepNumber: 2,
    actor: 'Hospital Emergency & Ayushman Mitra / Nodal Desk',
    title: 'Immediate Stabilization & TMS 2.0 Case Registration',
    description:
      'Hospital starts emergency stabilization immediately (assured up to 24h non-life-threatening / 48h life-threatening) and logs victim details on NHA TMS 2.0 to generate a Case/Victim ID.',
  }),
  Object.freeze({
    stepNumber: 3,
    actor: 'Jurisdictional Police (eDAR)',
    title: 'Digital Accident Verification & Authentication on eDAR',
    description:
      'Police receive the TMS 2.0 alert on eDAR, verify motor-vehicle accident involvement and vehicle/insurance category (insured vs. uninsured/hit-and-run), and authenticate the victim ID digitally (target within 6 hours).',
  }),
  Object.freeze({
    stepNumber: 4,
    actor: 'Designated Hospital',
    title: 'Cashless Trauma Treatment Up to ₹1,50,000 / 7 Days',
    description:
      'Once authenticated, the designated hospital provides cashless trauma/polytrauma care up to ₹1,50,000 for up to 7 days from the accident date without charging the family for covered packages.',
  }),
  Object.freeze({
    stepNumber: 5,
    actor: 'Designated Hospital -> State Health Agency (SHA) -> MVAF',
    title: 'Hospital Claim Submission & MVAF Reimbursement',
    description:
      'After treatment/discharge, the hospital submits the claim package on TMS 2.0 to the SHA. Upon SHA verification, payment is disbursed from the Motor Vehicle Accident Fund (target 10 days post-SHA approval).',
  }),
  Object.freeze({
    stepNumber: 6,
    actor: 'Family / Victim (Post-Discharge Follow-Up)',
    title: 'Discharge Summary & Separate MACT / Hit-and-Run Compensation',
    description:
      'Collect the hospital discharge summary, medico-legal/eDAR reference, and any excess-expense bills (if beyond ₹1.5 lakh or Day 7) for private insurance follow-up or MACT / NALSA (15100) compensation claims.',
  }),
]);

export const FAMILY_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'fam-emergency-care-first',
    category: 'emergency_first',
    label: 'Confirm urgent medical care is underway (call 112 / 108 / 1033 first; never wait for paperwork)',
    mandatory: true,
    actorNote: 'Family / Good Samaritan',
  }),
  Object.freeze({
    id: 'fam-hospital-designation-check',
    category: 'hospital_verification',
    label: 'Ask hospital helpdesk whether the facility is designated (AB PM-JAY / NHA TMS 2.0) or non-designated stabilization-only',
    mandatory: true,
    actorNote: 'Hospital Ayushman Mitra / Casualty Desk',
  }),
  Object.freeze({
    id: 'fam-tms-registration',
    category: 'hospital_verification',
    label: 'Confirm the hospital has registered the victim on NHA TMS 2.0 and note the TMS Case ID offline on paper',
    mandatory: true,
    actorNote: 'Hospital Nodal Desk',
  }),
  Object.freeze({
    id: 'fam-victim-context-shared',
    category: 'accident_context',
    label: 'Share victim identity/next-of-kin details and known accident date, time, and road location for eDAR matching',
    mandatory: true,
    actorNote: 'Family / Police',
  }),
  Object.freeze({
    id: 'fam-police-edar-confirm',
    category: 'police_coordination',
    label: 'Verify police intimation and eDAR authentication status within the 24h/48h stabilization window (note police station & eDAR ref offline)',
    mandatory: true,
    actorNote: 'Jurisdictional Police / Hospital Desk',
  }),
  Object.freeze({
    id: 'fam-cap-and-day-tracking',
    category: 'financial_protection',
    label: 'Track scheme ceiling (₹1,50,000 max and 7 days from accident date) and refuse advance cash demands for covered cashless care',
    mandatory: true,
    actorNote: 'Family / NHA Helpline 14555',
  }),
  Object.freeze({
    id: 'fam-discharge-and-mact-records',
    category: 'post_scheme_planning',
    label: 'Collect discharge summary, itemized bill for any non-covered/post-cap charges, and eDAR/FIR reference for insurance or MACT claims',
    mandatory: false,
    actorNote: 'Family / NALSA 15100',
  }),
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'drivingLicence', regex: /\b[A-Z]{2}[-\s]?\d{2}[-\s]?(?:19|20)\d{2}\d{7}\b/gi, replacement: '[REDACTED-DL]' },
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
  'upi',
  'otp',
  'password',
  'clinicalRecord',
  'mlcFile',
  'medicalDiagnosis',
  'uploadedDocument',
]);

/**
 * Escapes untrusted text before placing it inside printable HTML output.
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
 * Redacts Aadhaar, PAN, DL, phone, email, bank account, and OTP strings.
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
 * Checks whether a free-text string contains sensitive PII patterns.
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
 * Sanitizes local preparation payloads by blocking prohibited PII/document fields
 * and redacting sensitive strings from optional notes.
 */
export function sanitizeLocalPreparationInput(payload = {}) {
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
 * Evaluates whether a verified official source or notification is fresh within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  const verifiedMs = Date.parse(String(lastVerified || ''));
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate));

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
 * Emergency-care-first safeguard: ensures checking scheme eligibility never
 * delays ambulance dispatch or immediate emergency medical stabilization.
 */
export function assessEmergencyFirst(context = {}) {
  const activeEmergency = Boolean(context.activeEmergency);
  const lifeThreatening = Boolean(context.lifeThreatening);
  const waitingForAmbulanceNow = Boolean(context.waitingForAmbulanceNow);
  const urgentActionRequired = activeEmergency || waitingForAmbulanceNow;

  const assuredStabilizationHours = lifeThreatening
    ? ISSUE_3366_METADATA.stabilizationLifeThreateningHours
    : ISSUE_3366_METADATA.stabilizationNonLifeThreateningHours;

  return {
    urgentActionRequired,
    stopReadingAndSeekCare: urgentActionRequired,
    neverReplacesEmergencyCare: true,
    emergencyNotice: EMERGENCY_CARE_FIRST_NOTICE,
    assuredStabilizationHours,
    stabilizationRule: lifeThreatening
      ? 'Life-threatening case: assured emergency stabilization up to 48 hours at designated hospital.'
      : 'Non-life-threatening case: assured emergency stabilization up to 24 hours at designated hospital.',
    immediateHelplines: VERIFIED_HELPLINES.slice(0, 3),
    goodSamaritanProtection:
      'Section 134A MV Act protects bystanders/Good Samaritans from liability, detention, or payment demands.',
  };
}

/**
 * Explains eligibility, coverage caps, stabilization guarantees, and limitations
 * for a given road-accident scenario using current MoRTH notifications.
 */
export function explainSchemeEligibility(scenario = {}) {
  const emergencyAssessment = assessEmergencyFirst(scenario);

  if (emergencyAssessment.stopReadingAndSeekCare) {
    return {
      eligibilityStatus: 'emergency_halt',
      eligibleForScheme: null,
      neverReplacesEmergencyCare: true,
      emergencyAssessment,
      summary:
        'ACTIVE EMERGENCY DETECTED: Stop eligibility checks now. Call 112 / 108 / 1033 and get the injured person to the nearest hospital immediately.',
      applicableNotifications: MORTH_SCHEME_NOTIFICATIONS.map((n) => n.notificationNumber),
      jurisdiction: SCHEME_JURISDICTION_AND_VALIDITY.jurisdiction,
      effectiveDate: SCHEME_JURISDICTION_AND_VALIDITY.effectiveDate,
      limitations: SCHEME_LIMITATIONS,
      verifiedHelplines: VERIFIED_HELPLINES,
    };
  }

  const accidentInIndia = scenario.accidentInIndia !== false;
  const motorVehicleInvolved = scenario.motorVehicleInvolved !== false;
  const accidentDate = scenario.accidentDate ? String(scenario.accidentDate) : null;
  const preEffectiveDate = Boolean(
    accidentDate &&
      /^\d{4}-\d{2}-\d{2}$/.test(accidentDate) &&
      accidentDate < SCHEME_JURISDICTION_AND_VALIDITY.effectiveDate
  );

  const hoursToFirstHospitalization =
    typeof scenario.hoursToFirstHospitalization === 'number'
      ? scenario.hoursToFirstHospitalization
      : null;
  const daysSinceAccident =
    typeof scenario.daysSinceAccident === 'number' ? scenario.daysSinceAccident : 0;
  const estimatedBillInr =
    typeof scenario.estimatedBillInr === 'number' ? scenario.estimatedBillInr : null;
  const hospitalType = Object.values(HOSPITAL_CATEGORIES).includes(scenario.hospitalType)
    ? scenario.hospitalType
    : HOSPITAL_CATEGORIES.DESIGNATED;
  const policeAuthenticated = Boolean(scenario.policeAuthenticated);

  const triggeredLimitations = [];

  if (!accidentInIndia) {
    triggeredLimitations.push('Incident outside India is outside pan-India Motor Vehicles Act jurisdiction.');
  }
  if (!motorVehicleInvolved) {
    triggeredLimitations.push('Scheme applies only to road accidents caused by the use of a motor vehicle.');
  }
  if (preEffectiveDate) {
    triggeredLimitations.push(
      `Accident date (${accidentDate}) precedes the pan-India effective date (${SCHEME_JURISDICTION_AND_VALIDITY.effectiveDate}) of S.O. 2015(E).`
    );
  }
  if (
    hoursToFirstHospitalization !== null &&
    hoursToFirstHospitalization > ISSUE_3366_METADATA.firstHospitalizationWindowHours
  ) {
    triggeredLimitations.push(
      `First hospitalization occurred after ${hoursToFirstHospitalization}h, exceeding the 24-hour admission window.`
    );
  }
  if (daysSinceAccident > ISSUE_3366_METADATA.maxCoverageDays) {
    triggeredLimitations.push(
      `Treatment day ${daysSinceAccident} exceeds the maximum 7-day cashless cover period from the accident date.`
    );
  }
  if (estimatedBillInr !== null && estimatedBillInr > ISSUE_3366_METADATA.maxCoverageInr) {
    triggeredLimitations.push(
      `Estimated bill ₹${estimatedBillInr.toLocaleString('en-IN')} exceeds the ₹1,50,000 per-victim cashless ceiling; excess requires alternate funding or MACT claim.`
    );
  }
  if (hospitalType === HOSPITAL_CATEGORIES.NON_DESIGNATED) {
    triggeredLimitations.push(
      'Non-designated facility: immediate stabilization applies, but full up-to-7-day / ₹1.5 lakh cashless package requires transfer to a designated hospital.'
    );
  }
  if (!policeAuthenticated) {
    triggeredLimitations.push(
      'Police eDAR authentication is pending: assured stabilization applies (24h non-life-threatening / 48h life-threatening), and eDAR confirmation is required for full 7-day package settlement.'
    );
  }

  let eligibilityStatus = 'likely_eligible';
  let eligibleForScheme = true;

  if (!accidentInIndia || !motorVehicleInvolved || preEffectiveDate) {
    eligibilityStatus = 'not_eligible';
    eligibleForScheme = false;
  } else if (
    hoursToFirstHospitalization !== null &&
    hoursToFirstHospitalization > ISSUE_3366_METADATA.firstHospitalizationWindowHours
  ) {
    eligibilityStatus = 'outside_scheme_window';
    eligibleForScheme = false;
  } else if (hospitalType === HOSPITAL_CATEGORIES.NON_DESIGNATED) {
    eligibilityStatus = 'stabilization_and_transfer';
  } else if (
    daysSinceAccident > ISSUE_3366_METADATA.maxCoverageDays ||
    (estimatedBillInr !== null && estimatedBillInr > ISSUE_3366_METADATA.maxCoverageInr)
  ) {
    eligibilityStatus = 'partially_capped';
  }

  const coveredAmountInr = eligibleForScheme
    ? estimatedBillInr === null
      ? ISSUE_3366_METADATA.maxCoverageInr
      : Math.min(Math.max(0, estimatedBillInr), ISSUE_3366_METADATA.maxCoverageInr)
    : 0;

  const uncoveredExcessInr =
    eligibleForScheme && estimatedBillInr !== null && estimatedBillInr > ISSUE_3366_METADATA.maxCoverageInr
      ? estimatedBillInr - ISSUE_3366_METADATA.maxCoverageInr
      : 0;

  const remainingDays = eligibleForScheme
    ? Math.max(0, ISSUE_3366_METADATA.maxCoverageDays - Math.max(0, daysSinceAccident))
    : 0;

  const hospitalProfile =
    HOSPITAL_CATEGORY_DISTINCTIONS.find((h) => h.hospitalType === hospitalType) ||
    HOSPITAL_CATEGORY_DISTINCTIONS[0];

  return {
    eligibilityStatus,
    eligibleForScheme,
    neverReplacesEmergencyCare: true,
    emergencyAssessment,
    hospitalType,
    hospitalProfile,
    policeAuthenticated,
    coverageSummary: {
      maxCoverageInr: ISSUE_3366_METADATA.maxCoverageInr,
      maxCoverageDays: ISSUE_3366_METADATA.maxCoverageDays,
      coveredAmountInr,
      uncoveredExcessInr,
      remainingDays,
      assuredStabilizationHours: emergencyAssessment.assuredStabilizationHours,
    },
    triggeredLimitations,
    jurisdiction: SCHEME_JURISDICTION_AND_VALIDITY.jurisdiction,
    effectiveDate: SCHEME_JURISDICTION_AND_VALIDITY.effectiveDate,
    notifications: MORTH_SCHEME_NOTIFICATIONS,
    verifiedHelplines: VERIFIED_HELPLINES,
  };
}

/**
 * Returns structured claim-process and role guidance for hospitals, police,
 * families, Good Samaritans, and SHA/MVAF.
 */
export function getStakeholderProcessGuide({ roleId = null, hospitalType = null } = {}) {
  const roles = roleId
    ? STAKEHOLDER_ROLES.filter((role) => role.roleId === roleId)
    : STAKEHOLDER_ROLES;

  const hospitalDistinctions = hospitalType
    ? HOSPITAL_CATEGORY_DISTINCTIONS.filter((item) => item.hospitalType === hospitalType)
    : HOSPITAL_CATEGORY_DISTINCTIONS;

  return {
    neverReplacesEmergencyCare: true,
    emergencyNotice: EMERGENCY_CARE_FIRST_NOTICE,
    roles,
    hospitalDistinctions,
    claimProcessSteps: CLAIM_PROCESS_STEPS,
    notifications: MORTH_SCHEME_NOTIFICATIONS.map((n) => ({
      notificationNumber: n.notificationNumber,
      issuedDate: n.issuedDate,
      title: n.title,
      officialUrl: n.officialUrl,
    })),
  };
}

/**
 * Evaluates completion of the family information checklist with optional
 * privacy-safe local notes.
 */
export function evaluateFamilyChecklist({
  checkedItemIds = [],
  note = '',
  blockedInputs = {},
} = {}) {
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const sanitizedInput = sanitizeLocalPreparationInput({ ...blockedInputs, note });

  const items = FAMILY_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const completedCount = items.filter((item) => item.completed).length;
  const mandatoryItems = items.filter((item) => item.mandatory);
  const completedMandatoryCount = mandatoryItems.filter((item) => item.completed).length;

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    privacyNotice: PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
    emergencyNotice: EMERGENCY_CARE_FIRST_NOTICE,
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
    verifiedHelplines: VERIFIED_HELPLINES,
  };
}

/**
 * Builds an XSS-safe printable offline family reference sheet with
 * [FILL OFFLINE] placeholders so sensitive accident/patient details stay on paper.
 */
export function buildPrintableFamilySummaryHtml({
  checkedItemIds = [],
  note = '',
  scenario = {},
} = {}) {
  const checklist = evaluateFamilyChecklist({ checkedItemIds, note });
  const eligibility = explainSchemeEligibility(scenario);

  const notificationItems = MORTH_SCHEME_NOTIFICATIONS.map(
    (n) =>
      `<li><strong>${escapeHtml(n.notificationNumber)}</strong> (${escapeHtml(n.issuedDate)}): ${escapeHtml(
        n.title
      )} — ${escapeHtml(n.officialUrl)}</li>`
  ).join('');

  const helplineItems = VERIFIED_HELPLINES.map(
    (h) =>
      `<li><strong>${escapeHtml(h.number)} — ${escapeHtml(h.name)}</strong> (${escapeHtml(
        h.hours
      )}): ${escapeHtml(h.officialUrl)}</li>`
  ).join('');

  const limitationItems = SCHEME_LIMITATIONS.map(
    (l) => `<li><strong>${escapeHtml(l.title)}:</strong> ${escapeHtml(l.detail)}</li>`
  ).join('');

  const checklistItems = checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong> (${escapeHtml(
          item.actorNote
        )})</li>`
    )
    .join('');

  const noteBlock = checklist.safeLocalNote
    ? `<p><strong>Local Family Note:</strong> ${escapeHtml(checklist.safeLocalNote)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3366_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3366_METADATA.schemeName)}</h1>
  <p><strong>Emergency First:</strong> ${escapeHtml(EMERGENCY_CARE_FIRST_NOTICE)}</p>
  <p><strong>Jurisdiction:</strong> ${escapeHtml(SCHEME_JURISDICTION_AND_VALIDITY.jurisdiction)} | <strong>Effective Date:</strong> ${escapeHtml(
    SCHEME_JURISDICTION_AND_VALIDITY.effectiveDate
  )} | <strong>Eligibility Status:</strong> ${escapeHtml(eligibility.eligibilityStatus)}</p>
  <p><strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_AND_LOCAL_PREPARATION_NOTICE)}</p>

  <h2>Offline Case Reference Box (Fill on Paper Only)</h2>
  <ul>
    <li>Hospital Name &amp; Designated Status: [FILL OFFLINE]</li>
    <li>NHA TMS 2.0 Case / Victim ID: [FILL OFFLINE]</li>
    <li>Jurisdictional Police Station &amp; eDAR Reference: [FILL OFFLINE]</li>
    <li>Date &amp; Time of Accident / First Admission: [FILL OFFLINE]</li>
  </ul>

  <h2>MoRTH Scheme Notifications</h2>
  <ul>${notificationItems}</ul>

  <h2>Family Information Checklist (${escapeHtml(checklist.readinessPercentage)}%)</h2>
  <ul>${checklistItems}</ul>
  ${noteBlock}

  <h2>Verified Emergency &amp; Grievance Helplines</h2>
  <ul>${helplineItems}</ul>

  <h2>Scheme Limitations</h2>
  <ul>${limitationItems}</ul>
</body>
</html>`;
}

/**
 * Returns the complete explainer overview with freshness-checked notifications,
 * verified helplines, stakeholder roles, claim steps, jurisdiction, and limitations.
 */
export function getRoadAccidentCashlessSchemeOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();

  const notificationsWithFreshness = MORTH_SCHEME_NOTIFICATIONS.map((item) => ({
    ...item,
    freshness: evaluateSourceFreshness(item.lastVerified, referenceDate),
  }));

  const helplinesWithFreshness = VERIFIED_HELPLINES.map((item) => ({
    ...item,
    freshness: evaluateSourceFreshness(item.lastVerified, referenceDate),
  }));

  const sourcesWithFreshness = OFFICIAL_SCHEME_SOURCES.map((item) => ({
    ...item,
    freshness: evaluateSourceFreshness(item.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3366_METADATA,
    emergencyCareFirstNotice: EMERGENCY_CARE_FIRST_NOTICE,
    privacyNotice: PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
    notifications: notificationsWithFreshness,
    jurisdictionAndValidity: SCHEME_JURISDICTION_AND_VALIDITY,
    limitations: SCHEME_LIMITATIONS,
    hospitalDistinctions: HOSPITAL_CATEGORY_DISTINCTIONS,
    stakeholderRoles: STAKEHOLDER_ROLES,
    claimProcessSteps: CLAIM_PROCESS_STEPS,
    familyChecklist: FAMILY_CHECKLIST_ITEMS,
    verifiedHelplines: helplinesWithFreshness,
    officialSources: sourcesWithFreshness,
  };
}

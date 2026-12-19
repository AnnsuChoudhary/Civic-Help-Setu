/**
 * issue3334SeniorCitizenResidentialHomeGuideService.js
 *
 * Issue #3334: Senior-Citizen Residential Home Registration and Standards
 * Verification Guide.
 *
 * Helps families locate official information about registered old-age homes,
 * applicable minimum standards, and inspection/complaint authorities across India.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Explain the relevant state registration/oversight framework and source dates
 *    (Maintenance and Welfare of Parents and Senior Citizens Act, 2007 Sec. 19
 *    & Sec. 32 State Rules; MoSJE AVYAY / IPSrC guidelines; RPwD Act 2016
 *    accessibility norms; MoHUA Retirement Home Model Guidelines; verified
 *    HTTPS `.gov.in` / `.nic.in` portals with explicit `publicationDate` and
 *    `lastVerified` source dates).
 * 2. Separate government-run, grant-supported, and private facilities clearly
 *    (plus flag unverified registration claims).
 * 3. Provide a structured family visit checklist covering accessibility, safety,
 *    care, and grievance contacts, with official inspection and complaint routing.
 * 4. Do NOT publish resident information (names, photos, room rosters, medical
 *    or financial records, PII) and do NOT create unverified facility ratings,
 *    star scores, or rankings.
 */

import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const ISSUE_3334_METADATA = Object.freeze({
  issueNumber: 3334,
  title: 'Senior-Citizen Residential Home Registration and Standards Verification Guide',
  domain: 'senior-citizen-residential-home-verification',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  publishesResidentInformation: false,
  createsUnverifiedFacilityRatings: false,
  ranksOrScoresFacilities: false,
  displaysSourceDates: true,
  separatesFacilityCategories: true,
  providesVisitChecklist: true,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const NO_RESIDENT_INFO_OR_RATINGS_NOTICE =
  'Resident Privacy & Non-Rating Guarantee: This guide NEVER publishes resident names, photographs, room occupancy rosters, medical histories, or personal identifiers, and NEVER creates, computes, or displays unverified facility star ratings, numeric scores, or rankings.';

export const OFFICIAL_FRAMEWORK_SCOPE_NOTICE =
  'Official Oversight Scope: State registration and authority portal links are shown ONLY where verified HTTPS (.gov.in / .nic.in) records with explicit source dates exist in this guide. Where a state or individual home record is not registered here, families should verify registration directly with the District Social Welfare Officer (DSWO), District Magistrate, or Elderline (14567).';

export const FACILITY_SEPARATION_NOTICE =
  'Facility Category Separation: Government-run old-age homes (MWPSC Act Sec. 19), grant-supported NGO/ULB/PRI homes (MoSJE AVYAY / IPSrC or State Grants), and private paid/charitable homes operate under different fee, admission, registration, and consumer-redressal rules and must not be conflated.';

export const FACILITY_CATEGORIES = Object.freeze({
  GOVERNMENT_RUN: 'government_run',
  GRANT_SUPPORTED: 'grant_supported',
  PRIVATE_FACILITY: 'private_facility',
  UNVERIFIED_CLAIM: 'unverified_claim',
});

export const CHECKLIST_DOMAINS = Object.freeze({
  ACCESSIBILITY: 'accessibility',
  SAFETY: 'safety',
  CARE: 'care',
  GRIEVANCE_CONTACTS: 'grievance_contacts',
});

export const CHECKLIST_DOMAIN_LABELS = Object.freeze({
  [CHECKLIST_DOMAINS.ACCESSIBILITY]: 'Accessibility & Barrier-Free Environment',
  [CHECKLIST_DOMAINS.SAFETY]: 'Building, Fire & Resident Safety',
  [CHECKLIST_DOMAINS.CARE]: 'Daily Living, Nutrition & Medical Care',
  [CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS]: 'Registration Transparency & Grievance Contacts',
});

export const OBSERVATION_STATES = Object.freeze({
  VERIFIED: 'verified',
  CONCERN: 'concern',
  NOT_CHECKED: 'not_checked',
  NOT_APPLICABLE: 'not_applicable',
});

export const COMPLAINT_ISSUE_TYPES = Object.freeze({
  UNREGISTERED_OPERATION: 'unregistered_operation',
  ABUSE_NEGLECT_OR_ABANDONMENT: 'abuse_neglect_or_abandonment',
  SAFETY_OR_ACCESSIBILITY_HAZARD: 'safety_or_accessibility_hazard',
  CARE_HYGIENE_OR_MEDICAL_LAPSE: 'care_hygiene_or_medical_lapse',
  FEE_DEPOSIT_OR_CONTRACT_DISPUTE: 'fee_deposit_or_contract_dispute',
});

/**
 * Authoritative national statutory, scheme, accessibility, and redressal sources
 * with explicit `publicationDate` (where enacted/notified) and `lastVerified` ISO dates.
 */
export const OFFICIAL_NATIONAL_FRAMEWORKS = Object.freeze([
  Object.freeze({
    id: 'mwpsc-act-2007',
    title: 'The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Act No. 56 of 2007)',
    authority: 'Ministry of Social Justice & Empowerment / Legislative Department, Govt. of India',
    officialPortalUrl: 'https://www.indiacode.nic.in',
    alternateOfficialUrl: 'https://socialjustice.gov.in',
    helpline: '14567 (Elderline National Helpline)',
    category: 'primary_statute',
    relevantProvisions:
      'Section 19 (establishment & scheme of management/standards for old-age homes), Section 20 (medical support), Section 24 (abandonment), Section 32 (State Rules for registration, standards, and inspection).',
    publicationDate: '2007-12-29',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'mosje-avyay-ipsrc',
    title: 'Atal Vayo Abhyuday Yojana (AVYAY) — Integrated Programme for Senior Citizens (IPSrC)',
    authority: 'Ministry of Social Justice & Empowerment (MoSJE), Govt. of India',
    officialPortalUrl: 'https://socialjustice.gov.in',
    alternateOfficialUrl: 'https://dosje.gov.in',
    helpline: '14567',
    category: 'grant_scheme_standards',
    relevantProvisions:
      'Prescribes minimum infrastructure, nutrition, healthcare, staffing, and district/state inspection norms for grant-in-aid Senior Citizens Homes (25/50-bedded) and Continuous Care Homes.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'mosje-eanudaan-grants',
    title: 'MoSJE e-Anudaan / NGO Grants Portal (Registered & Grant-Supported Old-Age Homes)',
    authority: 'Department of Social Justice & Empowerment, Govt. of India',
    officialPortalUrl: 'https://grants-msje.gov.in',
    alternateOfficialUrl: 'https://socialjustice.gov.in',
    helpline: '14567',
    category: 'grant_directory',
    relevantProvisions:
      'Official grant-in-aid portal tracking recognized implementing agencies receiving Central grant support for Senior Citizens Homes under IPSrC / AVYAY.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'elderline-nisd-14567',
    title: 'Elderline — National Helpline for Senior Citizens (14567)',
    authority: 'MoSJE & National Institute of Social Defence (NISD), Govt. of India',
    officialPortalUrl: 'https://nisd.gov.in',
    alternateOfficialUrl: 'https://socialjustice.gov.in',
    helpline: '14567 (Toll-Free, 8:00 AM – 8:00 PM)',
    category: 'helpline_and_rescue',
    relevantProvisions:
      'Provides free guidance on registered old-age homes, Maintenance Tribunal support, elder abuse/neglect intervention, and state-level field team coordination.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'rpwd-accessibility-2016',
    title: 'Rights of Persons with Disabilities Act, 2016 & Harmonised Accessibility Guidelines',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD) / MoHUA, Govt. of India',
    officialPortalUrl: 'https://www.indiacode.nic.in',
    alternateOfficialUrl: 'https://depwd.gov.in',
    helpline: '14567',
    category: 'accessibility_statute',
    relevantProvisions:
      'Sections 40 & 44–46 mandate barrier-free physical environments (ramps, handrails, tactile paths, accessible washrooms, lifts) in public buildings and residential care facilities.',
    publicationDate: '2016-12-27',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'mohua-retirement-homes-guidelines',
    title: 'MoHUA Model Guidelines for Development and Regulation of Retirement Homes',
    authority: 'Ministry of Housing & Urban Affairs (MoHUA), Govt. of India',
    officialPortalUrl: 'https://mohua.gov.in',
    helpline: '1915 (National Consumer Helpline)',
    category: 'private_retirement_home_norms',
    relevantProvisions:
      'Establishes consumer/RERA contractual transparency, building safety, universal design, and common-service standards for private paid retirement and senior-living homes.',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nch-cpgrams-nhrc',
    title: 'National Consumer Helpline (NCH), CPGRAMS & National Human Rights Commission (NHRC)',
    authority: 'DoCA / DARPG / NHRC, Govt. of India',
    officialPortalUrl: 'https://pgportal.gov.in',
    alternateOfficialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 (NCH) / 14433 (NHRC) / 112 (Emergency)',
    category: 'grievance_redressal',
    relevantProvisions:
      'Escalation routes for unresolved state welfare complaints (CPGRAMS), fee/service contract violations in private paid homes (NCH / Consumer Commission), and elder abuse/unlawful confinement (NHRC / Police).',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

/**
 * Verified State / UT registration and oversight framework records.
 * Strictly uses HTTPS `.gov.in` / `.nic.in` portals and explicit ISO source dates.
 */
export const OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS = Object.freeze({
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    registeringAuthority: 'Department of Social Welfare, Govt. of NCT of Delhi (District Social Welfare Officers)',
    inspectionAuthority: 'District Social Welfare Officer (DSWO) / District Magistrate / SDM Maintenance Tribunal',
    stateRulesFramework:
      'Delhi Maintenance and Welfare of Parents and Senior Citizens Rules (under MWPSC Act, 2007 Sec. 32); registration and monitoring of government-run and aided/private old-age homes by Social Welfare Dept.',
    officialSocialWelfarePortalUrl: 'https://socialwelfare.delhi.gov.in',
    grievancePortalUrl: 'https://pgms.delhi.gov.in',
    helpline: '14567 / 1076 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    registeringAuthority:
      'Department for Empowerment of Differently Abled and Senior Citizens / Social Welfare Dept, Govt. of Karnataka',
    inspectionAuthority: 'District Disabled & Senior Citizens Welfare Officer / Deputy Commissioner',
    stateRulesFramework:
      'Karnataka Maintenance and Welfare of Parents and Senior Citizens Rules, 2009 (under MWPSC Act, 2007); mandatory registration of old-age homes and periodic inspection.',
    officialSocialWelfarePortalUrl: 'https://dwdsc.karnataka.gov.in',
    grievancePortalUrl: 'https://ipgrs.karnataka.gov.in',
    helpline: '14567 / 1090 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    registeringAuthority: 'Social Justice Department, Govt. of Kerala / District Social Justice Officer (DSJO)',
    inspectionAuthority: 'District Social Justice Officer (DSJO) / Maintenance Tribunal (RDO)',
    stateRulesFramework:
      'Kerala Maintenance and Welfare of Parents and Senior Citizens Rules, 2009 & Kerala Old Age Home Guidelines (mandatory registration and District-level inspection committees).',
    officialSocialWelfarePortalUrl: 'https://sjd.kerala.gov.in',
    grievancePortalUrl: 'https://cmo.kerala.gov.in',
    helpline: '14567 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    registeringAuthority:
      'Social Justice & Special Assistance Department, Govt. of Maharashtra (District Social Welfare Officer)',
    inspectionAuthority: 'District Social Welfare Officer / District Collector / SDM Maintenance Tribunal',
    stateRulesFramework:
      'Maharashtra Maintenance and Welfare of Parents and Senior Citizens Rules, 2010 & Matoshree Old Age Home norms; registration required for residential senior-citizen institutions.',
    officialSocialWelfarePortalUrl: 'https://sjsa.maharashtra.gov.in',
    grievancePortalUrl: 'https://grievances.maharashtra.gov.in',
    helpline: '14567 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  RJ: Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    registeringAuthority: 'Social Justice & Empowerment Department (SJED), Govt. of Rajasthan',
    inspectionAuthority: 'District Social Justice & Empowerment Officer / District Collector',
    stateRulesFramework:
      'Rajasthan Maintenance and Welfare of Parents and Senior Citizens Rules, 2010 (under MWPSC Act, 2007); state registration and grant monitoring for old-age homes.',
    officialSocialWelfarePortalUrl: 'https://sje.rajasthan.gov.in',
    grievancePortalUrl: 'https://sampark.rajasthan.gov.in',
    helpline: '14567 / 181 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    registeringAuthority:
      'Department of Social Welfare and Women Empowerment, Govt. of Tamil Nadu (District Social Welfare Officer)',
    inspectionAuthority: 'District Social Welfare Officer (DSWO) / District Collector / RDO Tribunal',
    stateRulesFramework:
      'Tamil Nadu Maintenance and Welfare of Parents and Senior Citizens Rules, 2009; mandatory registration of all old-age homes (govt-aided and private) with minimum space, diet, and medical norms.',
    officialSocialWelfarePortalUrl: 'https://www.tnsocialwelfare.tn.gov.in',
    grievancePortalUrl: 'https://cmcell.tn.gov.in',
    helpline: '14567 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    registeringAuthority: 'Social Welfare Department (Samaj Kalyan Vibhag), Govt. of Uttar Pradesh',
    inspectionAuthority: 'District Social Welfare Officer (DSWO) / District Magistrate / SDM',
    stateRulesFramework:
      'Uttar Pradesh Maintenance and Welfare of Parents and Senior Citizens Rules, 2014 (under MWPSC Act, 2007); district-level old-age home oversight and AVYAY/state-aided monitoring.',
    officialSocialWelfarePortalUrl: 'https://socialwelfare.up.gov.in',
    grievancePortalUrl: 'https://jansunwai.up.nic.in',
    helpline: '14567 / 1076 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    registeringAuthority:
      'Department of Women & Child Development and Social Welfare, Govt. of West Bengal',
    inspectionAuthority: 'District Social Welfare Officer / District Magistrate / SDO',
    stateRulesFramework:
      'West Bengal Maintenance and Welfare of Parents and Senior Citizens Rules, 2008; registration and compliance inspection under State Social Welfare Directorate.',
    officialSocialWelfarePortalUrl: 'https://wbcdwdsw.gov.in',
    grievancePortalUrl: 'https://wb.gov.in',
    helpline: '14567 / 112',
    publicationDate: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
});

/**
 * Intentionally empty unless validated official `.gov.in` / `.nic.in` home
 * registration records are provided at runtime, preventing fabricated directories
 * or unverified ratings.
 */
export const OFFICIAL_HOME_DIRECTORY_RECORDS = Object.freeze([]);

/**
 * Clear separation of Government-Run, Grant-Supported, Private, and Unverified facilities.
 */
export const FACILITY_CATEGORY_PROFILES = Object.freeze({
  [FACILITY_CATEGORIES.GOVERNMENT_RUN]: Object.freeze({
    category: FACILITY_CATEGORIES.GOVERNMENT_RUN,
    label: 'Government-Run Old-Age Home',
    ownershipAndFunding:
      'Established, funded, and operated directly by the State/UT Social Welfare Department, District Administration, or Municipal/Local Body (including homes notified under MWPSC Act, 2007 Section 19).',
    registrationAndOversight:
      'Notified by State/UT Social Welfare Department; directly supervised by District Social Welfare Officer (DSWO) and District Magistrate.',
    applicableMinimumStandards:
      'State MWPSC Rules / Social Welfare Department norms covering free shelter, bedding, balanced diet, basic medical care, recreation, and barrier-free access.',
    feeAndAdmissionModel:
      'Typically free of cost for indigent or destitute senior citizens (60+ years), subject to district verification and seat availability.',
    verificationDocumentsToDemand: Object.freeze([
      'State Government / District notification or sanction order establishing the home',
      'Displayed Superintendent / DSWO official contact and Elderline (14567) helpline',
      'Current Fire Safety NOC and District Inspection Register summary',
    ]),
    complaintEscalationPath:
      'Home Superintendent -> District Social Welfare Officer (DSWO) -> District Magistrate / State Social Welfare Directorate -> State Grievance Portal / CPGRAMS.',
  }),
  [FACILITY_CATEGORIES.GRANT_SUPPORTED]: Object.freeze({
    category: FACILITY_CATEGORIES.GRANT_SUPPORTED,
    label: 'Grant-Supported Old-Age Home (MoSJE AVYAY / IPSrC or State-Aided NGO/ULB)',
    ownershipAndFunding:
      'Managed by a registered NGO, Voluntary Organization, Panchayati Raj Institution, or Urban Local Body receiving recurring grant-in-aid from MoSJE (AVYAY / IPSrC via e-Anudaan) or the State Government.',
    registrationAndOversight:
      'Must hold active State MWPSC Rules registration AND NGO Darpan / e-Anudaan grant sanction, subject to periodic inspection by DSWO / State Inspection Team.',
    applicableMinimumStandards:
      'MoSJE AVYAY / IPSrC minimum norms (25/50-bedded specifications, prescribed menu/nutrition, regular physician visits, caregiver ratios, hygiene, and grievance display) plus State MWPSC Rules.',
    feeAndAdmissionModel:
      'Grant-supported seats are free for eligible indigent/low-income seniors; if any paid seats coexist, fee schedules must be explicitly approved and separated from grant-aided beds.',
    verificationDocumentsToDemand: Object.freeze([
      'Active State MWPSC Rules Registration Certificate with expiry/renewal date',
      'MoSJE e-Anudaan / State Grant-in-Aid sanction reference (confirm non-blacklisted status)',
      'Displayed Fire Safety NOC, building fitness certificate, and DSWO inspection contact',
    ]),
    complaintEscalationPath:
      'Implementing Organization Management -> District Social Welfare Officer (DSWO) -> State Social Welfare Dept & MoSJE (e-Anudaan / Elderline 14567) -> CPGRAMS.',
  }),
  [FACILITY_CATEGORIES.PRIVATE_FACILITY]: Object.freeze({
    category: FACILITY_CATEGORIES.PRIVATE_FACILITY,
    label: 'Private Paid / Non-Aided Charitable Senior-Citizen Home or Retirement Home',
    ownershipAndFunding:
      'Operated by a private trust, society, Section 8 company, or commercial senior-living developer without government grant-in-aid.',
    registrationAndOversight:
      'Must still register as an old-age home under State MWPSC Rules where mandatory in the state, comply with Municipal/Fire/FSSAI/Clinical laws, and follow RERA / Consumer Protection Act 2019 if marketed as paid retirement housing.',
    applicableMinimumStandards:
      'State MWPSC minimum standards (where applicable to private homes), MoHUA Model Retirement Home Guidelines (for paid housing), RPwD Act 2016 accessibility norms, and transparent written service agreements.',
    feeAndAdmissionModel:
      'Paid monthly charges, refundable security deposits, or lease/purchase contracts (or charitable trust fee waivers). Must provide itemized written contracts, refund terms, and exit notice periods.',
    verificationDocumentsToDemand: Object.freeze([
      'State MWPSC Rules / Social Welfare Old-Age Home Registration Certificate (where state rules require private home registration)',
      'Local Municipal Trade/Occupancy Certificate, Fire NOC, and FSSAI Kitchen Registration',
      'RERA registration (if real-estate retirement home project) and written itemized fee/refund/medical-escalation contract',
    ]),
    complaintEscalationPath:
      'Facility Grievance Officer -> DSWO / District Magistrate (for registration/abuse/standards) AND National Consumer Helpline (1915) / Consumer Commission / State RERA (for fee, deposit, or contract breaches).',
  }),
  [FACILITY_CATEGORIES.UNVERIFIED_CLAIM]: Object.freeze({
    category: FACILITY_CATEGORIES.UNVERIFIED_CLAIM,
    label: 'Unverified Registration Claim (Requires Official Verification)',
    ownershipAndFunding:
      'Facility claims registration or "government approval" without producing verifiable State Social Welfare / MWPSC registration, e-Anudaan grant record, or statutory building/fire clearances.',
    registrationAndOversight:
      'Unverified status — do not rely on verbal assurances, social media badges, or private directory star ratings.',
    applicableMinimumStandards:
      'Cannot be assumed compliant until registration, fire safety, caregiver staffing, and written grievance contacts are independently verified.',
    feeAndAdmissionModel:
      'High risk of opaque fees, non-refundable deposits, or unregulated care conditions.',
    verificationDocumentsToDemand: Object.freeze([
      'Original State MWPSC / DSWO Registration Certificate with issuing office & validity date',
      'Valid Fire Safety NOC and Municipal Occupancy Permit',
      'Written fee, deposit refund, and medical emergency transfer policy before paying any advance',
    ]),
    complaintEscalationPath:
      'Confirm registration status with District Social Welfare Officer (DSWO) or Elderline (14567) before admission; report unregistered operations to DSWO / District Magistrate.',
  }),
});

/**
 * Structured family visit checklist covering Accessibility, Safety, Care, and Grievance Contacts.
 */
export const VISIT_CHECKLIST_ITEMS = Object.freeze([
  // 1. Accessibility
  Object.freeze({
    id: 'acc-ramps-handrails',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Step-Free Entrance Ramps with Handrails',
    whatToInspect:
      'Verify gentle-gradient ramps (non-slip surface) with sturdy double handrails at main entry, dining hall, and common outdoor areas.',
    standardReference: 'RPwD Act, 2016 & Harmonised Accessibility Guidelines',
    criticalRedFlag: false,
  }),
  Object.freeze({
    id: 'acc-washrooms-grab-bars',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Accessible Washrooms, Grab Bars & Emergency Call Pulls',
    whatToInspect:
      'Check anti-skid bathroom tiles, outward-opening or sliding doors, commode grab bars, shower seating, and reachable emergency bell/pull-cord.',
    standardReference: 'RPwD Act, 2016 / MoSJE AVYAY Facility Norms',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'acc-vertical-movement',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Ground-Floor Living or Functional Lift with Power Backup',
    whatToInspect:
      'If rooms are above ground floor, inspect stretcher/wheelchair-sized lift availability, valid lift safety inspection, and generator/inverter backup.',
    standardReference: 'MoHUA Retirement Home Guidelines / State MWPSC Norms',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'acc-corridors-lighting',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Wide Unobstructed Corridors & Night-Time Lighting',
    whatToInspect:
      'Confirm corridors are wide enough for wheelchairs/walkers without clutter or raised thresholds, and have working night lights.',
    standardReference: 'Harmonised Accessibility Guidelines',
    criticalRedFlag: false,
  }),

  // 2. Safety
  Object.freeze({
    id: 'saf-fire-noc-exits',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Current Fire Safety NOC, Extinguishers & Unblocked Exits',
    whatToInspect:
      'Inspect valid Fire Department NOC date, serviced fire extinguishers on each floor, smoke alarms, and unlocked/unobstructed emergency exits.',
    standardReference: 'National Building Code (Part IV — Institutional/Care) & State Fire Rules',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'saf-staff-verification',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Staff Background Verification & Visitor Entry Log',
    whatToInspect:
      'Ask management whether police verification is maintained for caregivers, guards, and kitchen staff, and check controlled entry/exit gate security.',
    standardReference: 'State MWPSC Rules / Elder Protection Norms',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'saf-medication-storage',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Safe Medication Storage & Electrical/Fall-Hazard Prevention',
    whatToInspect:
      'Check locked, temperature-safe storage for medicines, covered electrical wiring, intact stair railings, and absence of wet/broken floor hazards.',
    standardReference: 'MoSJE IPSrC Standards / State Inspection Norms',
    criticalRedFlag: false,
  }),
  Object.freeze({
    id: 'saf-no-restraint-or-lockin',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Freedom of Movement & Zero Physical Restraint / Unlawful Lock-In',
    whatToInspect:
      'Confirm residents are never locked inside rooms/wards against their will, restrained, or denied contact with visiting family members.',
    standardReference: 'MWPSC Act, 2007 & Article 21 Constitutional Safeguards',
    criticalRedFlag: true,
  }),

  // 3. Care
  Object.freeze({
    id: 'care-staffing-24x7',
    domain: CHECKLIST_DOMAINS.CARE,
    title: 'Adequate Caregiver Staffing & 24x7 Night Attendant Coverage',
    whatToInspect:
      'Ask for caregiver-to-bed ratio (day and night shifts) and verify presence of trained female caregivers for women residents.',
    standardReference: 'MoSJE AVYAY / IPSrC Staffing Norms',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'care-nutrition-water',
    domain: CHECKLIST_DOMAINS.CARE,
    title: 'Clean Kitchen, Prescribed Diet & Safe Drinking Water',
    whatToInspect:
      'Inspect kitchen hygiene, FSSAI registration (where applicable), posted weekly meal chart, special-diet provision (diabetic/soft diet), and RO/safe drinking water.',
    standardReference: 'MoSJE IPSrC Diet Norms / FSSAI Standards',
    criticalRedFlag: false,
  }),
  Object.freeze({
    id: 'care-medical-tieup',
    domain: CHECKLIST_DOMAINS.CARE,
    title: 'Regular Doctor Visits & 24x7 Emergency Hospital Transfer Protocol',
    whatToInspect:
      'Check frequency of doctor/nurse visits, nearest empanelled hospital distance, and written emergency ambulance (108/102) & family notification protocol.',
    standardReference: 'MWPSC Act, 2007 Sec. 19–20 & IPSrC Health Norms',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'care-dignity-recreation',
    domain: CHECKLIST_DOMAINS.CARE,
    title: 'Personal Dignity, Clean Linen & Unrestricted Family Communication',
    whatToInspect:
      'Verify clean bedding/washrooms, private storage space, common recreation room, and unrestricted phone/in-person access to family.',
    standardReference: 'MoSJE AVYAY & State MWPSC Rules',
    criticalRedFlag: false,
  }),

  // 4. Grievance Contacts
  Object.freeze({
    id: 'grv-registration-display',
    domain: CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS,
    title: 'Prominent Display of Registration Certificate & Source Validity',
    whatToInspect:
      'Verify original State Social Welfare / MWPSC registration certificate (number, category, issuing officer, validity date) is displayed at reception.',
    standardReference: 'State MWPSC Rules (Registration Display Mandate)',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'grv-elderline-dswo-board',
    domain: CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS,
    title: 'Displayed Elderline (14567), DSWO, Police (112) & Tribunal Contacts',
    whatToInspect:
      'Check notice board displays Elderline 14567, District Social Welfare Officer (DSWO) office contact, local Police Station / 112, and SDM Maintenance Tribunal.',
    standardReference: 'MoSJE / Elderline & State Oversight Directives',
    criticalRedFlag: true,
  }),
  Object.freeze({
    id: 'grv-written-terms-fees',
    domain: CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS,
    title: 'Transparent Written Admission, Fee, Deposit & Exit Policy',
    whatToInspect:
      'Ensure itemized monthly fee/deposit terms, refund timelines, and free-seat criteria (for govt/grant homes) are provided in writing before admission.',
    standardReference: 'Consumer Protection Act, 2019 / MoHUA Guidelines / IPSrC',
    criticalRedFlag: false,
  }),
  Object.freeze({
    id: 'grv-complaint-register',
    domain: CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS,
    title: 'Accessible Complaint Register & Non-Retaliation Assurance',
    whatToInspect:
      'Confirm existence of a resident/family suggestion and complaint register inspected by visiting DSWO/committee officers.',
    standardReference: 'State MWPSC Rules / Social Welfare Inspection Guidelines',
    criticalRedFlag: false,
  }),
]);

export const DISALLOWED_RESIDENT_OR_RATING_KEYS = Object.freeze([
  'residentName',
  'residentNames',
  'residents',
  'residentList',
  'residentRoster',
  'residentDirectory',
  'residentPhoto',
  'residentPhotos',
  'residentImages',
  'residentMedicalRecord',
  'medicalHistory',
  'diagnosis',
  'medicationList',
  'pensionAccount',
  'bankAccount',
  'aadhaar',
  'pan',
  'uhid',
  'mrn',
  'facilityRating',
  'starRating',
  'stars',
  'rating',
  'score',
  'facilityScore',
  'ranking',
  'rank',
  'userReviews',
]);

const RESIDENT_PII_PATTERNS = Object.freeze([
  { id: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { id: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { id: 'indian_mobile', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { id: 'email_address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  {
    id: 'resident_roster_phrase',
    regex: /\b(?:resident\s+(?:list|roster|names?|directory|photos?)|inmate\s+(?:list|names?)|room\s+\d+\s+occupied\s+by)\b/gi,
  },
]);

const RATING_REQUEST_PATTERNS = Object.freeze([
  /\b(?:rate|rating|stars?|star\s+rating|rank|ranking|score|leaderboard|top\s+\d+|best\s+old[\s-]?age\s+home)\b/i,
  /\b(?:create\s+(?:a\s+)?rating|unverified\s+rating|review\s+score|grade\s+(?:the\s+)?home)\b/i,
]);

const RESIDENT_PUBLISH_PATTERNS = Object.freeze([
  /\b(?:publish|display|list|export|share)\s+(?:all\s+)?(?:resident|inmate|occupant)(?:s)?\s*(?:names?|details?|photos?|profiles?|records?|roster)?\b/i,
]);

/**
 * Validates that a URL uses HTTPS and belongs strictly to an official Indian
 * government domain (`.gov.in` or `.nic.in`).
 */
export function isOfficialGovUrl(value) {
  const safe = safeHttpUrl(value);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return /(?:^|\.)(?:gov|nic)\.in$/.test(host);
  } catch {
    return false;
  }
}

/**
 * Validates an ISO-8601 calendar date (`YYYY-MM-DD`).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Evaluates source date freshness relative to `referenceDate`.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, isFresh: false, needsReverification: true };
  }
  const refDate =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate.trim()}T00:00:00Z`)
        : new Date();
  if (Number.isNaN(refDate.getTime())) {
    return { status: 'stale', ageDays: null, isFresh: false, needsReverification: true };
  }
  const refUtc = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  const verUtc = Date.parse(`${lastVerified.trim()}T00:00:00Z`);
  const ageDays = Math.floor((refUtc - verUtc) / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, isFresh: false, needsReverification: true };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, isFresh: true, needsReverification: false };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, isFresh: false, needsReverification: true };
  }
  return { status: 'stale', ageDays, isFresh: false, needsReverification: true };
}

function normalizeStateCode(code) {
  if (typeof code !== 'string') return '';
  return code.trim().toUpperCase();
}

/**
 * Validates a State/UT oversight framework record.
 */
export function validateOfficialStateOversightRecord(record) {
  if (!record || typeof record !== 'object') {
    return { valid: false, reason: 'missing_record' };
  }
  if (
    !isOfficialGovUrl(record.officialSocialWelfarePortalUrl) ||
    !isOfficialGovUrl(record.grievancePortalUrl)
  ) {
    return { valid: false, reason: 'non_official_or_insecure_url' };
  }
  if (!isValidIsoDate(record.lastVerified)) {
    return { valid: false, reason: 'invalid_verification_date' };
  }
  if (
    record.publicationDate !== null &&
    record.publicationDate !== undefined &&
    !isValidIsoDate(record.publicationDate)
  ) {
    return { valid: false, reason: 'invalid_publication_date' };
  }
  if (
    record.isOfficial !== true ||
    !record.stateCode ||
    !record.stateName ||
    !record.registeringAuthority
  ) {
    return { valid: false, reason: 'incomplete_oversight_metadata' };
  }
  return { valid: true, reason: null };
}

/**
 * Validates an official residential home registration record before surfacing.
 * Rejects unverified claims, non-gov URLs, invalid dates, resident data, or ratings.
 */
export function validateOfficialHomeRecord(record) {
  if (!record || typeof record !== 'object') {
    return { valid: false, reason: 'missing_record' };
  }
  if (record.isOfficial !== true) {
    return { valid: false, reason: 'not_official_record' };
  }
  if (!isOfficialGovUrl(record.officialRecordUrl)) {
    return { valid: false, reason: 'non_official_record_url' };
  }
  if (!isValidIsoDate(record.lastVerified)) {
    return { valid: false, reason: 'invalid_verification_date' };
  }
  if (
    typeof record.registrationNumber !== 'string' ||
    !record.registrationNumber.trim() ||
    typeof record.issuingAuthority !== 'string' ||
    !record.issuingAuthority.trim() ||
    typeof record.homeName !== 'string' ||
    !record.homeName.trim()
  ) {
    return { valid: false, reason: 'missing_registration_fields' };
  }
  if (!Object.values(FACILITY_CATEGORIES).includes(record.facilityCategory)) {
    return { valid: false, reason: 'invalid_facility_category' };
  }
  if (record.facilityCategory === FACILITY_CATEGORIES.UNVERIFIED_CLAIM) {
    return { valid: false, reason: 'unverified_facility_category' };
  }
  return { valid: true, reason: null };
}

/**
 * Detects whether free text contains PII or resident-identifying phrases.
 */
export function containsResidentInfoOrPII(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return { hasSensitiveData: false, matches: [] };
  }
  const matches = [];
  for (const pattern of RESIDENT_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(value)) {
      matches.push(pattern.id);
    }
  }
  return {
    hasSensitiveData: matches.length > 0,
    matches,
  };
}

/**
 * Redacts PII / resident-identifying snippets and strips unsafe markup from local text.
 */
export function redactSensitiveResidentText(value, maxLength = MAX_NOTE_LENGTH) {
  const plain = sanitizePlainText(value, { max: maxLength * 2, multiline: false });
  if (!plain) return '';
  let redacted = plain;
  for (const pattern of RESIDENT_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    redacted = redacted.replace(pattern.regex, '[REDACTED]');
  }
  return redacted.slice(0, maxLength).trim();
}

/**
 * Strips any disallowed resident fields and unverified rating/score fields
 * from a home record so neither resident info nor ratings can ever leak.
 */
export function sanitizePublicFacilitySummary(record = {}, referenceDate = new Date()) {
  const validation = validateOfficialHomeRecord(record);
  if (!validation.valid) {
    return null;
  }

  return {
    homeId: sanitizePlainText(record.homeId || record.registrationNumber, {
      max: 80,
      multiline: false,
    }),
    homeName: sanitizePlainText(record.homeName, { max: 160, multiline: false }),
    facilityCategory: record.facilityCategory,
    facilityCategoryLabel: FACILITY_CATEGORY_PROFILES[record.facilityCategory].label,
    stateCode: normalizeStateCode(record.stateCode),
    district: sanitizePlainText(record.district || '', { max: 100, multiline: false }) || null,
    registrationNumber: sanitizePlainText(record.registrationNumber, {
      max: 80,
      multiline: false,
    }),
    issuingAuthority: sanitizePlainText(record.issuingAuthority, { max: 160, multiline: false }),
    officialRecordUrl: record.officialRecordUrl,
    publicationDate: isValidIsoDate(record.publicationDate) ? record.publicationDate.trim() : null,
    lastVerified: record.lastVerified,
    freshness: evaluateSourceFreshness(record.lastVerified, referenceDate),
    residentInformationPublished: false,
    unverifiedRatingPublished: false,
  };
}

/**
 * Enforces Issue #3334 guardrails against publishing resident information
 * or creating unverified facility ratings/rankings.
 */
export function inspectPrivacyAndRatingBoundaries(payload = {}) {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const queryText = sanitizePlainText(safePayload.queryText || '', {
    max: 600,
    multiline: false,
  });

  if (RATING_REQUEST_PATTERNS.some((re) => re.test(queryText))) {
    return {
      allowed: false,
      refusalCode: 'UNVERIFIED_RATING_PROHIBITED',
      refusalReason:
        'Unverified facility ratings, star scores, and rankings are strictly prohibited by Issue #3334. Verify official registration status and inspect standards directly using the visit checklist.',
      notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
    };
  }

  if (RESIDENT_PUBLISH_PATTERNS.some((re) => re.test(queryText))) {
    return {
      allowed: false,
      refusalCode: 'RESIDENT_PRIVACY_VIOLATION',
      refusalReason:
        'Publishing or exporting resident names, photographs, room rosters, or personal details is strictly prohibited.',
      notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
    };
  }

  for (const key of DISALLOWED_RESIDENT_OR_RATING_KEYS) {
    const val = safePayload[key];
    if (val !== undefined && val !== null && val !== '' && (!Array.isArray(val) || val.length > 0)) {
      const isRatingKey = /rating|star|score|rank|review/i.test(key);
      return {
        allowed: false,
        refusalCode: isRatingKey ? 'UNVERIFIED_RATING_PROHIBITED' : 'RESIDENT_PRIVACY_VIOLATION',
        refusalReason: isRatingKey
          ? `Disallowed rating/ranking field "${key}" rejected. Unverified facility ratings or scores cannot be created or stored.`
          : `Disallowed resident/PII field "${key}" rejected. Resident information must never be collected or published.`,
        notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
      };
    }
  }

  const noteCheck = containsResidentInfoOrPII(safePayload.notes || '');
  return {
    allowed: true,
    refusalCode: null,
    refusalReason: null,
    notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
    sensitiveDetectedInNotes: noteCheck,
  };
}

/**
 * Looks up national registration frameworks (with source dates), verified State/UT
 * oversight rules/portals, and verified official home registration records if provided.
 */
export function lookupRegistrationFrameworkAndAuthorities({
  stateCode,
  homeRegistrationId,
  customHomeRecords = [],
  referenceDate = new Date(),
} = {}) {
  const normalizedState = normalizeStateCode(stateCode);
  const rawState = normalizedState
    ? OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS[normalizedState] || null
    : null;
  const stateValid = rawState ? validateOfficialStateOversightRecord(rawState).valid : false;

  const stateOversightFramework =
    rawState && stateValid
      ? {
          ...rawState,
          freshness: evaluateSourceFreshness(rawState.lastVerified, referenceDate),
        }
      : null;

  const candidateHomes = [
    ...OFFICIAL_HOME_DIRECTORY_RECORDS,
    ...(Array.isArray(customHomeRecords) ? customHomeRecords : []),
  ];
  const verifiedHomes = candidateHomes
    .map((rec) => sanitizePublicFacilitySummary(rec, referenceDate))
    .filter(Boolean);

  const normalizedHomeId =
    typeof homeRegistrationId === 'string' ? homeRegistrationId.trim() : '';
  const matchedHome = normalizedHomeId
    ? verifiedHomes.find(
        (home) =>
          home.homeId === normalizedHomeId || home.registrationNumber === normalizedHomeId
      ) || null
    : null;

  const nationalFrameworks = OFFICIAL_NATIONAL_FRAMEWORKS.map((fw) => ({
    ...fw,
    freshness: evaluateSourceFreshness(fw.lastVerified, referenceDate),
  }));

  return {
    rankingApplied: false,
    unverifiedRatingsCreated: false,
    residentInformationPublished: false,
    scopeNotice: OFFICIAL_FRAMEWORK_SCOPE_NOTICE,
    nationalFrameworks,
    stateScopeStatus: stateOversightFramework ? 'official_record_available' : 'no_official_record',
    stateOversightFramework,
    stateScopeMessage: stateOversightFramework
      ? `Verified state registration & oversight framework loaded for ${stateOversightFramework.stateName} (${stateOversightFramework.stateCode}), last verified ${stateOversightFramework.lastVerified}.`
      : normalizedState
        ? `No verified state-level portal record is pre-registered here for "${normalizedState}". Check your State Social Welfare Department / District Social Welfare Officer (DSWO) under MWPSC Act, 2007 Rules or call Elderline (14567).`
        : 'Select a State/UT code to view state-level registration rules, inspection authorities, and verified source dates.',
    homeRecordStatus: matchedHome ? 'official_record_available' : 'no_official_record',
    verifiedHomeRecord: matchedHome,
    homeRecordMessage: matchedHome
      ? `Verified official registration record found for ${matchedHome.homeName} (${matchedHome.registrationNumber}).`
      : normalizedHomeId
        ? `No verified official registration record matched "${normalizedHomeId}" in the local verified pool. Verify the original certificate directly with the DSWO or MoSJE e-Anudaan portal.`
        : 'No individual home record queried. Use the category guide and visit checklist to verify any facility directly with official authorities.',
  };
}

/**
 * Separates and explains Government-Run, Grant-Supported, Private, and Unverified
 * old-age home categories without creating ratings or rankings.
 */
export function classifyAndSeparateFacilityType({
  claimedCategory = '',
  hasStateMwpscRegistration = null,
  hasGrantSanctionRecord = null,
  hasWrittenFeeContract = null,
  chargesMonthlyFees = null,
} = {}) {
  const normalized = String(claimedCategory || '').trim().toLowerCase();
  const warnings = [];

  let resolvedCategory = FACILITY_CATEGORIES.UNVERIFIED_CLAIM;
  if (normalized === FACILITY_CATEGORIES.GOVERNMENT_RUN) {
    resolvedCategory =
      hasStateMwpscRegistration === false
        ? FACILITY_CATEGORIES.UNVERIFIED_CLAIM
        : FACILITY_CATEGORIES.GOVERNMENT_RUN;
    if (chargesMonthlyFees === true) {
      warnings.push(
        'Government-run MWPSC Sec. 19 old-age homes generally serve indigent seniors free of cost; verify any fee demand in writing with the District Social Welfare Officer (DSWO).'
      );
    }
  } else if (normalized === FACILITY_CATEGORIES.GRANT_SUPPORTED) {
    resolvedCategory =
      hasStateMwpscRegistration === false || hasGrantSanctionRecord === false
        ? FACILITY_CATEGORIES.UNVERIFIED_CLAIM
        : FACILITY_CATEGORIES.GRANT_SUPPORTED;
    if (hasGrantSanctionRecord !== true) {
      warnings.push(
        'Confirm active MoSJE e-Anudaan (AVYAY/IPSrC) or State Grant-in-Aid sanction order before relying on grant-supported status.'
      );
    }
  } else if (normalized === FACILITY_CATEGORIES.PRIVATE_FACILITY) {
    resolvedCategory =
      hasStateMwpscRegistration === false
        ? FACILITY_CATEGORIES.UNVERIFIED_CLAIM
        : FACILITY_CATEGORIES.PRIVATE_FACILITY;
    if (hasWrittenFeeContract !== true) {
      warnings.push(
        'Private paid facilities must provide an itemized written fee, deposit refund, medical escalation, and exit-notice contract.'
      );
    }
  } else {
    warnings.push(
      'Facility category is unrecognized or unverified. Confirm whether it is government-run, grant-supported (AVYAY/IPSrC), or private, and verify MWPSC registration.'
    );
  }

  if (hasStateMwpscRegistration === false) {
    warnings.push(
      'Missing State MWPSC Rules / Social Welfare registration certificate: treat facility claims as unverified and check with the District Social Welfare Officer (DSWO).'
    );
  }

  const profile = FACILITY_CATEGORY_PROFILES[resolvedCategory];
  return {
    resolvedCategory,
    profile,
    isVerifiedCategory: resolvedCategory !== FACILITY_CATEGORIES.UNVERIFIED_CLAIM,
    warnings,
    separationNotice: FACILITY_SEPARATION_NOTICE,
    ratingApplied: false,
  };
}

/**
 * Returns side-by-side structured comparison of the three lawful facility types
 * (Government-Run, Grant-Supported, Private) without ranking them.
 */
export function compareFacilityCategories() {
  return {
    separationNotice: FACILITY_SEPARATION_NOTICE,
    rankingApplied: false,
    categories: [
      FACILITY_CATEGORY_PROFILES[FACILITY_CATEGORIES.GOVERNMENT_RUN],
      FACILITY_CATEGORY_PROFILES[FACILITY_CATEGORIES.GRANT_SUPPORTED],
      FACILITY_CATEGORY_PROFILES[FACILITY_CATEGORIES.PRIVATE_FACILITY],
    ],
  };
}

/**
 * Evaluates a family visit checklist across Accessibility, Safety, Care, and
 * Grievance Contacts. Never computes or returns an unverified facility rating.
 */
export function evaluateFamilyVisitChecklist({
  observations = {},
  stateCode,
  facilityCategory = FACILITY_CATEGORIES.PRIVATE_FACILITY,
} = {}) {
  const safeObs = observations && typeof observations === 'object' ? observations : {};
  const domainSummaries = {
    [CHECKLIST_DOMAINS.ACCESSIBILITY]: { verified: 0, concern: 0, notChecked: 0, notApplicable: 0 },
    [CHECKLIST_DOMAINS.SAFETY]: { verified: 0, concern: 0, notChecked: 0, notApplicable: 0 },
    [CHECKLIST_DOMAINS.CARE]: { verified: 0, concern: 0, notChecked: 0, notApplicable: 0 },
    [CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS]: { verified: 0, concern: 0, notChecked: 0, notApplicable: 0 },
  };

  const concernsFlagged = [];
  const items = VISIT_CHECKLIST_ITEMS.map((item) => {
    const rawState = String(safeObs[item.id] || OBSERVATION_STATES.NOT_CHECKED)
      .trim()
      .toLowerCase();
    const state = Object.values(OBSERVATION_STATES).includes(rawState)
      ? rawState
      : OBSERVATION_STATES.NOT_CHECKED;

    const bucket = domainSummaries[item.domain];
    if (state === OBSERVATION_STATES.VERIFIED) bucket.verified += 1;
    else if (state === OBSERVATION_STATES.CONCERN) bucket.concern += 1;
    else if (state === OBSERVATION_STATES.NOT_APPLICABLE) bucket.notApplicable += 1;
    else bucket.notChecked += 1;

    if (state === OBSERVATION_STATES.CONCERN) {
      concernsFlagged.push({
        id: item.id,
        domain: item.domain,
        domainLabel: CHECKLIST_DOMAIN_LABELS[item.domain],
        title: item.title,
        criticalRedFlag: item.criticalRedFlag,
        standardReference: item.standardReference,
      });
    }

    return {
      ...item,
      domainLabel: CHECKLIST_DOMAIN_LABELS[item.domain],
      observationState: state,
    };
  });

  const criticalConcerns = concernsFlagged.filter((c) => c.criticalRedFlag);
  const escalation = buildInspectionAndComplaintRoutes({
    stateCode,
    facilityCategory,
    issueType:
      criticalConcerns.length > 0
        ? COMPLAINT_ISSUE_TYPES.SAFETY_OR_ACCESSIBILITY_HAZARD
        : COMPLAINT_ISSUE_TYPES.CARE_HYGIENE_OR_MEDICAL_LAPSE,
  });

  return {
    totalItems: items.length,
    domainLabels: CHECKLIST_DOMAIN_LABELS,
    domainSummaries,
    items,
    concernsFlagged,
    criticalConcernCount: criticalConcerns.length,
    ratingGenerated: false,
    facilityScore: null,
    verdictLabel: 'observation_summary_only',
    notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
    escalationRoutes: escalation.routes,
  };
}

/**
 * Builds tiered official inspection and complaint escalation routes tailored to
 * state oversight records, facility category, and issue type.
 */
export function buildInspectionAndComplaintRoutes({
  stateCode,
  facilityCategory = FACILITY_CATEGORIES.PRIVATE_FACILITY,
  issueType = COMPLAINT_ISSUE_TYPES.UNREGISTERED_OPERATION,
} = {}) {
  const normalizedState = normalizeStateCode(stateCode);
  const stateRecord = normalizedState
    ? OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS[normalizedState] || null
    : null;

  const routes = [
    {
      level: 1,
      authority:
        stateRecord?.registeringAuthority ||
        'District Social Welfare Officer (DSWO) / District Social Justice Office',
      role: 'Primary Registration & Standards Inspection Authority (MWPSC Act, 2007 Rules)',
      officialPortalUrl: stateRecord?.officialSocialWelfarePortalUrl || 'https://socialjustice.gov.in',
      helpline: stateRecord?.helpline || '14567 (Elderline)',
    },
    {
      level: 2,
      authority:
        stateRecord?.inspectionAuthority ||
        'District Magistrate / Sub-Divisional Magistrate (Maintenance Tribunal)',
      role: 'District Statutory Oversight, Inspection Orders & Senior Citizen Protection',
      officialPortalUrl: stateRecord?.grievancePortalUrl || 'https://pgportal.gov.in',
      helpline: '14567 / 112',
    },
  ];

  if (facilityCategory === FACILITY_CATEGORIES.GRANT_SUPPORTED) {
    routes.push({
      level: 3,
      authority: 'Ministry of Social Justice & Empowerment (MoSJE) — AVYAY / IPSrC Grants Division',
      role: 'Grant-in-Aid Compliance & Monitoring for Aided NGO Old-Age Homes',
      officialPortalUrl: 'https://grants-msje.gov.in',
      helpline: '14567',
    });
  } else if (
    facilityCategory === FACILITY_CATEGORIES.PRIVATE_FACILITY ||
    issueType === COMPLAINT_ISSUE_TYPES.FEE_DEPOSIT_OR_CONTRACT_DISPUTE
  ) {
    routes.push({
      level: 3,
      authority: 'National Consumer Helpline (NCH) / State Consumer Commission / State RERA',
      role: 'Private Paid Old-Age / Retirement Home Fee, Deposit Refund & Service Contract Disputes',
      officialPortalUrl: 'https://consumerhelpline.gov.in',
      helpline: '1915 / 1800-11-4000',
    });
  }

  routes.push({
    level: 4,
    authority: 'CPGRAMS (Centralized Public Grievance Redressal) & NHRC (for Neglect/Abuse)',
    role: 'National Administrative & Human Rights Escalation',
    officialPortalUrl: 'https://pgportal.gov.in',
    alternateOfficialUrl: 'https://nhrc.nic.in',
    helpline: '14433 (NHRC) / 14567 (Elderline)',
  });

  const urgentEmergencyNote =
    issueType === COMPLAINT_ISSUE_TYPES.ABUSE_NEGLECT_OR_ABANDONMENT ||
    issueType === COMPLAINT_ISSUE_TYPES.SAFETY_OR_ACCESSIBILITY_HAZARD
      ? 'If a senior citizen faces immediate physical danger, abuse, unlawful lock-in, or fire/medical emergency, call Police Emergency (112), Ambulance (108/102), or Fire Services (101) immediately, alongside Elderline (14567).'
      : null;

  return {
    stateCode: normalizedState || null,
    facilityCategory,
    issueType,
    urgentEmergencyNote,
    routes,
  };
}

/**
 * Prepares a strictly local-only family verification & complaint-preparation dossier
 * with zero resident information published and zero unverified facility ratings.
 */
export function prepareLocalVisitVerificationDossier(input = {}) {
  const boundary = inspectPrivacyAndRatingBoundaries(input);
  if (!boundary.allowed) {
    return {
      status: 'refused',
      allowed: false,
      refusalCode: boundary.refusalCode,
      refusalReason: boundary.refusalReason,
      notice: boundary.notice,
      dossier: null,
    };
  }

  const stateCode = normalizeStateCode(input.stateCode);
  const facilityName = redactSensitiveResidentText(input.facilityName || '[FILL OFFLINE: Home Name]', 160);
  const district = redactSensitiveResidentText(input.district || '[FILL OFFLINE: District]', 100);
  const claimedRegistrationNumber = redactSensitiveResidentText(
    input.claimedRegistrationNumber || '[VERIFY ON SITE]',
    80
  );
  const notes = redactSensitiveResidentText(input.notes || '', MAX_NOTE_LENGTH);

  const frameworkLookup = lookupRegistrationFrameworkAndAuthorities({
    stateCode,
    homeRegistrationId: input.homeRegistrationId,
    customHomeRecords: input.customHomeRecords,
    referenceDate: input.referenceDate,
  });

  const categoryClassification = classifyAndSeparateFacilityType({
    claimedCategory: input.claimedCategory,
    hasStateMwpscRegistration: input.hasStateMwpscRegistration,
    hasGrantSanctionRecord: input.hasGrantSanctionRecord,
    hasWrittenFeeContract: input.hasWrittenFeeContract,
    chargesMonthlyFees: input.chargesMonthlyFees,
  });

  const checklistEvaluation = evaluateFamilyVisitChecklist({
    observations: input.observations,
    stateCode,
    facilityCategory: categoryClassification.resolvedCategory,
  });

  const escalation = buildInspectionAndComplaintRoutes({
    stateCode,
    facilityCategory: categoryClassification.resolvedCategory,
    issueType: input.issueType,
  });

  const dossier = {
    issueNumber: ISSUE_3334_METADATA.issueNumber,
    localOnlyPreparation: true,
    remoteUploadEnabled: false,
    residentInformationPublished: false,
    unverifiedFacilityRatingCreated: false,
    sensitiveInputRedacted: Boolean(boundary.sensitiveDetectedInNotes?.hasSensitiveData),
    notices: {
      privacyAndNonRating: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
      officialFrameworkScope: OFFICIAL_FRAMEWORK_SCOPE_NOTICE,
      facilitySeparation: FACILITY_SEPARATION_NOTICE,
    },
    verificationTarget: {
      facilityName: facilityName || '[FILL OFFLINE: Home Name]',
      district: district || '[FILL OFFLINE: District]',
      stateCode: stateCode || '[FILL OFFLINE: State/UT]',
      claimedRegistrationNumber: claimedRegistrationNumber || '[VERIFY ON SITE]',
      visitDate: isValidIsoDate(input.visitDate)
        ? input.visitDate.trim()
        : '[FILL OFFLINE: YYYY-MM-DD]',
    },
    offlinePlaceholders: {
      prospectiveResidentName: '[FILL OFFLINE]',
      familyContactNumber: '[FILL OFFLINE]',
      agreementOrReceiptRef: '[FILL OFFLINE]',
    },
    frameworkLookup,
    categoryClassification,
    checklistEvaluation,
    escalation,
    notes,
  };

  return {
    status: 'ready_for_local_review',
    allowed: true,
    refusalCode: null,
    refusalReason: null,
    notice: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
    dossier,
  };
}

/**
 * Exports a local verification & visit checklist summary as plain text
 * without resident PII or unverified facility ratings.
 */
export function exportVisitVerificationText(result = {}) {
  if (!result || result.allowed === false || !result.dossier) {
    return [
      'SENIOR-CITIZEN HOME VERIFICATION DOSSIER NOT GENERATED',
      `Reason: ${result?.refusalReason || 'Missing or rejected verification payload'}`,
      `Notice: ${result?.notice || NO_RESIDENT_INFO_OR_RATINGS_NOTICE}`,
    ].join('\n');
  }

  const d = result.dossier;
  const lines = [
    'SENIOR-CITIZEN RESIDENTIAL HOME VERIFICATION & VISIT SUMMARY (LOCAL ONLY)',
    '=========================================================================',
    `Guardrail Notice: ${d.notices.privacyAndNonRating}`,
    '',
    '1. FACILITY VERIFICATION TARGET (NO RATINGS / NO RESIDENT DATA)',
    `- Home Name: ${d.verificationTarget.facilityName}`,
    `- District / State: ${d.verificationTarget.district} / ${d.verificationTarget.stateCode}`,
    `- Claimed Registration No.: ${d.verificationTarget.claimedRegistrationNumber}`,
    `- Visit Date: ${d.verificationTarget.visitDate}`,
    `- Prospective Resident / Family Contact: ${d.offlinePlaceholders.prospectiveResidentName} / ${d.offlinePlaceholders.familyContactNumber}`,
    '',
    '2. FACILITY CATEGORY SEPARATION',
    `- Resolved Category: ${d.categoryClassification.profile.label}`,
    `- Verified Registration Category: ${d.categoryClassification.isVerifiedCategory ? 'Yes' : 'No — Unverified Claim'}`,
    ...d.categoryClassification.warnings.map((w) => `- Warning: ${w}`),
    '',
    '3. STATE OVERSIGHT FRAMEWORK & SOURCE STATUS',
    `- Status: ${d.frameworkLookup.stateScopeStatus}`,
    `- Details: ${d.frameworkLookup.stateScopeMessage}`,
    '',
    '4. VISIT CHECKLIST OBSERVATIONS (ACCESSIBILITY, SAFETY, CARE, GRIEVANCE)',
    `- Total Items: ${d.checklistEvaluation.totalItems} | Flagged Concerns: ${d.checklistEvaluation.concernsFlagged.length} | Critical Red Flags: ${d.checklistEvaluation.criticalConcernCount}`,
    `- Facility Rating / Score Generated: None (Prohibited)`,
    ...d.checklistEvaluation.concernsFlagged.map(
      (c) => `- [CONCERN${c.criticalRedFlag ? ' - CRITICAL' : ''}] (${c.domainLabel}) ${c.title}`
    ),
    '',
    '5. INSPECTION & COMPLAINT AUTHORITIES',
    ...(d.escalation.urgentEmergencyNote ? [`- URGENT: ${d.escalation.urgentEmergencyNote}`] : []),
    ...d.escalation.routes.map(
      (r) =>
        `- Level ${r.level}: ${r.authority} (${r.officialPortalUrl}) | Helpline: ${r.helpline}`
    ),
  ];

  if (d.notes) {
    lines.push('', `Notes (Redacted): ${d.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns an overview of Issue #3334 metadata, national frameworks with source dates,
 * verified state coverage, facility categories, and checklist domains.
 */
export function getSeniorHomeGuideOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3334_METADATA,
    notices: {
      privacyAndNonRating: NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
      officialFrameworkScope: OFFICIAL_FRAMEWORK_SCOPE_NOTICE,
      facilitySeparation: FACILITY_SEPARATION_NOTICE,
    },
    nationalFrameworks: OFFICIAL_NATIONAL_FRAMEWORKS.map((fw) => ({
      ...fw,
      freshness: evaluateSourceFreshness(fw.lastVerified, referenceDate),
    })),
    verifiedStateCodes: Object.keys(OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS),
    facilityCategories: Object.values(FACILITY_CATEGORY_PROFILES).map((profile) => ({
      category: profile.category,
      label: profile.label,
    })),
    checklistDomains: Object.entries(CHECKLIST_DOMAIN_LABELS).map(([domain, label]) => ({
      domain,
      label,
      itemCount: VISIT_CHECKLIST_ITEMS.filter((item) => item.domain === domain).length,
    })),
  };
}

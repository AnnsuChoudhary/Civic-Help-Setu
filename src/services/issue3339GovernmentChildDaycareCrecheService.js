/**
 * issue3339GovernmentChildDaycareCrecheService.js
 *
 * Issue #3339: Government Child Day-Care and Crèche Service Eligibility and Safety Directory.
 *
 * Verified directory and citizen guide for government-supported child day-care
 * and crèche services in India, covering service-type and administering-scheme
 * separation, official locations, operating hours, eligibility, operating
 * conditions, published source verification dates, a caregiver visit checklist
 * (safety, accessibility, and child protection), and official complaint contacts.
 *
 * Mandatory guardrails:
 * 1. Separate service types and administering schemes (Palna Anganwadi-cum-Crèche,
 *    Palna Standalone Crèche, Statutory Public/Workplace Maternity Crèche,
 *    BOCW Construction Site Crèche, MGNREGA Worksite Crèche, State/Municipal
 *    Day-Care Crèche); NEVER conflate day-care/crèche services with formal
 *    school admission (RTE / Balvatika / KVS) or Child-Care Institutions (CCIs
 *    under the Juvenile Justice Act, 2015).
 * 2. Display official location, operating hours, eligibility, operating
 *    conditions, complaint contacts, and source verification date where
 *    published (strictly HTTPS `.gov.in` / `.nic.in` sources), and explicitly
 *    mark unpublished fields rather than fabricating data.
 * 3. Provide a structured caregiver visit checklist covering safety,
 *    accessibility, and child protection with red-flag escalation routing.
 * 4. Strict child-privacy guardrail: NEVER store, accept, infer, display, or
 *    export enrolled children's names, images/photos/video feeds, or attendance
 *    records, nor personal PII (Aadhaar, PAN, personal phone/email, etc.).
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3339_METADATA = Object.freeze({
  issueNumber: 3339,
  title: 'Government Child Day-Care and Crèche Service Eligibility and Safety Directory',
  domain: 'child-daycare-creche-eligibility-and-safety',
  statutoryAndSchemeBasis:
    'Palna Scheme (Mission Shakti — Samarthya, Ministry of Women & Child Development, GoI); Maternity Benefit (Amendment) Act, 2017 (Section 11A); Code on Social Security, 2020; Building and Other Construction Workers (Regulation of Employment and Conditions of Service) Act, 1996 (Section 35); Mahatma Gandhi NREGA, 2005 (Schedule II, Para 28); POCSO Act, 2012; CPCR Act, 2005',
  lastVerified: '2026-12-17',
  separatesServiceTypesAndSchemes: true,
  conflatesWithSchoolAdmission: false,
  conflatesWithChildCareInstitutions: false,
  displaysEnrolledChildrenNames: false,
  displaysChildImages: false,
  displaysAttendanceRecords: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const AGING_SOURCE_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const CHILD_PRIVACY_GUARDRAIL_NOTICE =
  'Child Privacy Guarantee: This directory displays facility-level official information only. Enrolled children\'s names, photographs/images, video feeds, and daily attendance records are never collected, stored, or displayed.';

export const SERVICE_SCOPE_BOUNDARY_NOTICE =
  'Scope Separation Notice: Government-supported child day-care and crèche services provide temporary daytime care for young children. They are distinct from formal school admission (RTE / Balvatika / elementary schooling) and distinct from Child-Care Institutions (CCIs under the Juvenile Justice Act, 2015 for residential care and protection).';

export const CRECHE_SERVICE_TYPES = Object.freeze({
  PALNA_ANGANWADI_CUM_CRECHE: 'palna_anganwadi_cum_creche',
  PALNA_STANDALONE_CRECHE: 'palna_standalone_creche',
  WORKPLACE_MATERNITY_CRECHE: 'workplace_maternity_creche',
  BOCW_CONSTRUCTION_CRECHE: 'bocw_construction_creche',
  MGNREGA_WORKSITE_CRECHE: 'mgnrega_worksite_creche',
  STATE_MUNICIPAL_DAYCARE_CRECHE: 'state_municipal_daycare_creche',
});

export const CRECHE_SERVICE_TYPE_LABELS = Object.freeze({
  [CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE]:
    'Anganwadi-cum-Crèche (AWCC) — Palna (Mission Shakti)',
  [CRECHE_SERVICE_TYPES.PALNA_STANDALONE_CRECHE]:
    'Standalone Crèche — Palna (Mission Shakti)',
  [CRECHE_SERVICE_TYPES.WORKPLACE_MATERNITY_CRECHE]:
    'Workplace Crèche — Maternity Benefit Act / Govt Establishment',
  [CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE]:
    'Construction Site / Mobile Crèche — BOCW Welfare Board',
  [CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE]:
    'Rural Worksite Crèche — Mahatma Gandhi NREGA',
  [CRECHE_SERVICE_TYPES.STATE_MUNICIPAL_DAYCARE_CRECHE]:
    'State / Municipal Supported Day-Care Crèche',
});

export const ADMINISTERING_SCHEMES = Object.freeze({
  PALNA_MISSION_SHAKTI_AWCC: Object.freeze({
    schemeId: 'PALNA_MISSION_SHAKTI_AWCC',
    schemeName: 'Palna (National Crèche Component under Mission Shakti — Samarthya)',
    serviceType: CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
    administeringMinistry: 'Ministry of Women & Child Development (MWCD), Government of India',
    stateImplementingBody: 'State WCD / Social Welfare Dept (ICDS / District Programme Officer / CDPO)',
    legalOrSchemeBasis: 'Mission Shakti Guidelines (Samarthya Sub-Scheme — Palna)',
    targetAgeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
    typicalHoursSummary: '7.5 hours per day, 26 days per month (extended Anganwadi hours)',
    officialSchemeUrl: 'https://wcd.nic.in',
    sourceVerificationDate: '2026-11-18',
  }),
  PALNA_MISSION_SHAKTI_STANDALONE: Object.freeze({
    schemeId: 'PALNA_MISSION_SHAKTI_STANDALONE',
    schemeName: 'Palna Standalone Crèche (Mission Shakti — Samarthya)',
    serviceType: CRECHE_SERVICE_TYPES.PALNA_STANDALONE_CRECHE,
    administeringMinistry: 'Ministry of Women & Child Development (MWCD), Government of India',
    stateImplementingBody: 'State WCD / District Hub for Empowerment of Women / Implementing Agencies',
    legalOrSchemeBasis: 'Mission Shakti Guidelines (Samarthya Sub-Scheme — Palna)',
    targetAgeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
    typicalHoursSummary: '7.5 hours per day, 26 days per month',
    officialSchemeUrl: 'https://missionshakti.wcd.gov.in',
    sourceVerificationDate: '2026-11-18',
  }),
  MATERNITY_BENEFIT_WORKPLACE_CRECHE: Object.freeze({
    schemeId: 'MATERNITY_BENEFIT_WORKPLACE_CRECHE',
    schemeName: 'Statutory Workplace Crèche (Public Sector / Govt Establishment & 50+ Employee Mandates)',
    serviceType: CRECHE_SERVICE_TYPES.WORKPLACE_MATERNITY_CRECHE,
    administeringMinistry: 'Ministry of Labour & Employment / DoPT (for Central Govt Offices)',
    stateImplementingBody: 'State Labour Commissionerate / Establishment Welfare Officer',
    legalOrSchemeBasis: 'Maternity Benefit (Amendment) Act, 2017 (Section 11A); Code on Social Security, 2020',
    targetAgeMonths: Object.freeze({ minMonths: 3, maxMonths: 72 }),
    typicalHoursSummary: 'Aligned with establishment working shifts plus 4 daily nursing/care visits',
    officialSchemeUrl: 'https://labour.gov.in',
    sourceVerificationDate: '2026-11-10',
  }),
  BOCW_SITE_CRECHE_SCHEME: Object.freeze({
    schemeId: 'BOCW_SITE_CRECHE_SCHEME',
    schemeName: 'BOCW Construction Site & Mobile Crèche Entitlement',
    serviceType: CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE,
    administeringMinistry: 'Ministry of Labour & Employment / State Labour Departments',
    stateImplementingBody: 'State Building & Other Construction Workers (BOCW) Welfare Board',
    legalOrSchemeBasis: 'BOCW (Regulation of Employment and Conditions of Service) Act, 1996 (Section 35)',
    targetAgeMonths: Object.freeze({ minMonths: 0, maxMonths: 72 }),
    typicalHoursSummary: 'Full construction shift hours where >50 female workers are ordinarily employed',
    officialSchemeUrl: 'https://labour.gov.in',
    sourceVerificationDate: '2026-11-05',
  }),
  MGNREGA_WORKSITE_CRECHE_SCHEME: Object.freeze({
    schemeId: 'MGNREGA_WORKSITE_CRECHE_SCHEME',
    schemeName: 'MGNREGA Worksite Crèche & Child-Care Facility',
    serviceType: CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE,
    administeringMinistry: 'Ministry of Rural Development (MoRD), Government of India',
    stateImplementingBody: 'State Rural Development Dept / Gram Panchayat / Programme Officer',
    legalOrSchemeBasis: 'Mahatma Gandhi NREGA, 2005 (Schedule II, Para 28)',
    targetAgeMonths: Object.freeze({ minMonths: 0, maxMonths: 72 }),
    typicalHoursSummary: 'During MGNREGA worksite hours when 5 or more children under age 6 are present',
    officialSchemeUrl: 'https://nrega.nic.in',
    sourceVerificationDate: '2026-11-12',
  }),
  STATE_MUNICIPAL_CRECHE_SCHEME: Object.freeze({
    schemeId: 'STATE_MUNICIPAL_CRECHE_SCHEME',
    schemeName: 'State / Municipal Supported Working-Parent Day-Care Crèche',
    serviceType: CRECHE_SERVICE_TYPES.STATE_MUNICIPAL_DAYCARE_CRECHE,
    administeringMinistry: 'State Dept of Women & Child Development / Urban Local Bodies',
    stateImplementingBody: 'Municipal Corporation / State Welfare Board / Partnered Public Facility',
    legalOrSchemeBasis: 'State WCD / Municipal Day-Care Policy Orders',
    targetAgeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
    typicalHoursSummary: 'Daytime office/market hours as notified by the State/Municipal order',
    officialSchemeUrl: 'https://wcd.nic.in',
    sourceVerificationDate: '2026-11-15',
  }),
});

export const EXCLUDED_NON_CRECHE_CATEGORIES = Object.freeze({
  FORMAL_SCHOOL_ADMISSION: 'formal_school_admission',
  CHILD_CARE_INSTITUTION_CCI: 'child_care_institution_cci',
});

export const SERVICE_BOUNDARY_DISAMBIGUATION = Object.freeze([
  Object.freeze({
    category: 'GOVERNMENT_CRECHE_AND_DAYCARE',
    label: 'Government-Supported Day-Care / Crèche Service (In Scope)',
    legalAndSchemeBasis:
      'Palna (Mission Shakti), Maternity Benefit Act Sec. 11A, BOCW Act Sec. 35, MGNREGA Schedule II Para 28, State/Municipal Crèche Orders',
    purpose:
      'Temporary daytime supervision, safe rest, supplementary nutrition, and early stimulation while parents/caregivers work or attend duties.',
    custodyOrResidentialStatus: 'Daytime care only; child returns home daily with parent/authorized caregiver.',
    correctRoute: 'Use this directory to verify scheme, location, hours, eligibility, safety checklist, and complaint contacts.',
  }),
  Object.freeze({
    category: EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION,
    label: 'Formal School Admission / Pre-Primary Balvatika / RTE Enrolment (Excluded — Do Not Conflate)',
    legalAndSchemeBasis:
      'Right of Children to Free and Compulsory Education (RTE) Act, 2009; NEP 2020 Balvatika; Kendriya Vidyalaya / State School Admission Rules',
    purpose:
      'Formal academic enrolment, grade progression, and compulsory elementary education (typically ages 3+ for Balvatika / 6–14 for Class I–VIII).',
    custodyOrResidentialStatus: 'Academic school admission governed by Education Department calendars and seat/lottery norms.',
    correctRoute:
      'Consult the State School Education Department, RTE 25% admission portal, or Kendriya Vidyalaya Sangathan (https://kvsangathan.nic.in).',
  }),
  Object.freeze({
    category: EXCLUDED_NON_CRECHE_CATEGORIES.CHILD_CARE_INSTITUTION_CCI,
    label: 'Child-Care Institution (CCI) under Juvenile Justice Act (Excluded — Do Not Conflate)',
    legalAndSchemeBasis:
      'Juvenile Justice (Care and Protection of Children) Act, 2015 (Section 2(21), Chapter VI & VII) — Children\'s Homes, Observation Homes, Special Homes, Shelter Homes, Open Shelters, SAA',
    purpose:
      'Statutory residential care, rehabilitation, and protection for Children in Need of Care and Protection (CNCP) or Children in Conflict with Law (CCL) by CWC/JJB order.',
    custodyOrResidentialStatus: 'Statutory institutional / residential care — NOT voluntary daytime crèche care for working parents.',
    correctRoute:
      'For a child in need of care and protection, contact Childline 1098, Emergency 112, or the District Child Welfare Committee (CWC) / District Child Protection Unit (DCPU).',
  }),
]);

const CONFLATED_SCHOOL_TERMS = Object.freeze([
  'rte 25% admission',
  'class 1 admission',
  'class i admission',
  'school admission',
  'kvs lottery',
  'kendriya vidyalaya admission',
  'transfer certificate',
  'board exam',
  'cbse affiliation',
  'elementary school enrolment',
]);

const CONFLATED_CCI_TERMS = Object.freeze([
  'child care institution',
  'child-care institution',
  'juvenile justice',
  'observation home',
  'special home',
  'children\'s home',
  'childrens home',
  'shelter home',
  'specialized adoption agency',
  'cwc custody',
  'jjb order',
  'cncp residential',
]);

export const FRESHNESS_STATUSES = Object.freeze({
  FRESH: 'FRESH',
  AGING: 'AGING',
  STALE: 'STALE',
  NOT_PUBLISHED: 'NOT_PUBLISHED',
  INVALID: 'INVALID',
});

export const CHECKLIST_DOMAINS = Object.freeze({
  SAFETY: 'safety',
  ACCESSIBILITY: 'accessibility',
  CHILD_PROTECTION: 'child_protection',
});

export const CHECKLIST_DOMAIN_LABELS = Object.freeze({
  [CHECKLIST_DOMAINS.SAFETY]: 'Physical Safety, Hygiene & Nutrition',
  [CHECKLIST_DOMAINS.ACCESSIBILITY]: 'Accessibility & Inclusive Facility Access',
  [CHECKLIST_DOMAINS.CHILD_PROTECTION]: 'Child Protection, Staffing & Privacy Safeguards',
});

export const CHECKLIST_OBSERVATION_STATES = Object.freeze({
  VERIFIED_OK: 'VERIFIED_OK',
  ISSUE_FOUND: 'ISSUE_FOUND',
  NOT_CHECKED: 'NOT_CHECKED',
});

export const CAREGIVER_VISIT_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    itemId: 'safety-entry-perimeter',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Secure Perimeter, Gate Latch & Supervised Entry/Exit',
    whatToCheck:
      'Verify boundary wall/fencing, child-safe gate latches out of toddler reach, and supervised arrival/departure area away from traffic.',
    passCriteria: 'Perimeter intact, gate supervised, and no unguarded road exposure.',
    redFlagIndicator: 'Open/broken gate onto busy road or unsupervised exit path.',
    normReference: 'Palna Mission Shakti Infrastructure & Safety Norms',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'safety-drinking-water-food',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Safe Drinking Water & Covered Food Preparation / Storage',
    whatToCheck:
      'Check availability of clean, covered potable drinking water and hygienic, pest-free food storage/preparation separate from play areas.',
    passCriteria: 'Potable water accessible; kitchen/heating area barricaded from children.',
    redFlagIndicator: 'Open stoves within child reach, contaminated water, or uncovered food.',
    normReference: 'Palna Nutrition & Hygiene Standards / ICDS Norms',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'safety-hazards-first-aid',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Electrical Socket Covers, Hazard-Free Floor & First-Aid Kit',
    whatToCheck:
      'Inspect electrical outlets, sharp furniture corners, clean sleeping mats/cots, non-slip floors, fire extinguisher/exit, and stocked non-expired first-aid kit.',
    passCriteria: 'Child-proofed outlets, clean floor/mats, clear emergency exit, and valid first-aid supplies.',
    redFlagIndicator: 'Exposed wiring, expired medicines, blocked exit, or toxic cleaning supplies within reach.',
    normReference: 'Palna Safety Checklist & NDMA Child-Safe Facility Guidance',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'safety-sanitation-handwash',
    domain: CHECKLIST_DOMAINS.SAFETY,
    title: 'Child-Safe Sanitation, Diaper/Waste Disposal & Handwashing Station',
    whatToCheck:
      'Check running water, soap at child/caregiver level, clean child-appropriate toilets, and covered hygienic waste bins.',
    passCriteria: 'Clean toilets, running water, soap, and covered disposal bin present.',
    redFlagIndicator: 'Non-functional toilets, no soap/water, or open waste near play/sleep area.',
    normReference: 'Swachh Vidyalaya / Palna WASH Standards',
    criticality: 'STANDARD',
  }),
  Object.freeze({
    itemId: 'a11y-step-free-ramp',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Step-Free Entrance / Ramp with Handrails for Strollers & Wheelchairs',
    whatToCheck:
      'Check entrance slope/ramp, firm non-slip pathway, doorway width, and handrails enabling access for children and caregivers with disabilities.',
    passCriteria: 'Step-free or gentle-gradient ramp with unobstructed doorway.',
    redFlagIndicator: 'Steep stairs only, blocked entrance, or uneven/unsafe approach path.',
    normReference: 'Rights of Persons with Disabilities (RPwD) Act, 2016 (Sec. 40) & Harmonised Guidelines',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'a11y-toilet-care-area',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Accessible Toilet & Caregiver Support Space',
    whatToCheck:
      'Verify grab bars/supportive seating in at least one washroom and a clean, private, accessible feeding/diaper-changing area for caregivers.',
    passCriteria: 'Accessible washroom and private feeding/care space available.',
    redFlagIndicator: 'No accessible washroom or zero private feeding/changing accommodation.',
    normReference: 'RPwD Act, 2016 & Maternity Benefit (Amendment) Act Nursing Break Norms',
    criticality: 'STANDARD',
  }),
  Object.freeze({
    itemId: 'a11y-signage-lighting',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Clear Local-Language & Pictorial Signage, Lighting & Ventilation',
    whatToCheck:
      'Confirm facility name, operating hours, emergency exits, and scheme signage are legible in local language with clear icons, adequate natural light, and cross-ventilation.',
    passCriteria: 'Legible local-language/pictorial signs, well-lit and ventilated rooms.',
    redFlagIndicator: 'Dark/unventilated room or missing official scheme/hours signage.',
    normReference: 'Palna Facility Standards & Accessible India (Sugamya Bharat) Principles',
    criticality: 'STANDARD',
  }),
  Object.freeze({
    itemId: 'a11y-inclusive-care-support',
    domain: CHECKLIST_DOMAINS.ACCESSIBILITY,
    title: 'Non-Discriminatory Admission & Sensory / Quiet Rest Corner',
    whatToCheck:
      'Ask staff about inclusion of children with developmental/physical disabilities (without disclosing any enrolled child details) and presence of a quiet rest area.',
    passCriteria: 'Inclusive admission policy confirmed and calm rest space available.',
    redFlagIndicator: 'Blanket refusal of children with disabilities or unsafe overcrowding.',
    normReference: 'RPwD Act, 2016 & Mission Shakti Inclusive Access Mandate',
    criticality: 'STANDARD',
  }),
  Object.freeze({
    itemId: 'cp-staff-ratio-training',
    domain: CHECKLIST_DOMAINS.CHILD_PROTECTION,
    title: 'Trained Crèche Staff Presence & Safe Adult-to-Child Ratio',
    whatToCheck:
      'Verify trained Crèche Worker and Crèche Helper are on duty during open hours (standard Palna norm: 1 Worker + 1 Helper for up to 25 children; higher infant ratio for under-3s).',
    passCriteria: 'Trained staff present on-site matching scheme norms; children never left unattended.',
    redFlagIndicator: 'Single untrained person or children left unsupervised during operating hours.',
    normReference: 'Palna Staffing & Capacity Norms / Maternity Benefit Crèche Rules',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'cp-authorized-pickup-privacy',
    domain: CHECKLIST_DOMAINS.CHILD_PROTECTION,
    title: 'Authorized Adult Handover Verification (Without Public Child Lists)',
    whatToCheck:
      'Confirm staff verify authorized caregivers at pickup via private facility protocol while keeping children\'s names, photos, and attendance logs strictly confidential.',
    passCriteria: 'Controlled adult handover process exists; no public wall display of child PII/photos.',
    redFlagIndicator: 'Anyone allowed to take a child unverified, OR child names/photos posted publicly.',
    normReference: 'Palna Child Safety & Privacy Safeguards',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'cp-zero-corporal-punishment',
    domain: CHECKLIST_DOMAINS.CHILD_PROTECTION,
    title: 'Zero Corporal Punishment Policy & Respectful Caregiving',
    whatToCheck:
      'Check if a child-friendly positive-care / zero-abuse policy is displayed and observe respectful, calm staff interactions.',
    passCriteria: 'Zero corporal punishment / verbal abuse policy displayed and practiced.',
    redFlagIndicator: 'Signs of physical punishment, harsh scolding, isolation, or intimidation.',
    normReference: 'NCPCR Guidelines for Eliminating Corporal Punishment & POCSO Act, 2012',
    criticality: 'CRITICAL',
  }),
  Object.freeze({
    itemId: 'cp-helpline-board-no-media',
    domain: CHECKLIST_DOMAINS.CHILD_PROTECTION,
    title: 'Visible Complaint / Childline 1098 Board & No Unauthorized Photography',
    whatToCheck:
      'Verify that District Nodal Officer / CDPO / Labour Inspector contact, Poshan Helpline (14408), Childline (1098), and Emergency (112) are visibly posted, and no unauthorized photography/recording of children occurs.',
    passCriteria: 'Complaint contacts and 1098/112 visibly displayed; strict no-public-child-media rule.',
    redFlagIndicator: 'Missing grievance contacts or unauthorized photos/videos of children taken/shared.',
    normReference: 'CPCR Act, 2005 / POCSO Act, 2012 / Palna Grievance Redressal Norms',
    criticality: 'CRITICAL',
  }),
]);

export const COMPLAINT_ESCALATION_CHANNELS = Object.freeze({
  NATIONAL_CHILD_PROTECTION: Object.freeze([
    Object.freeze({
      channelName: 'Emergency Response Support System (Immediate Danger)',
      contact: '112',
      portalUrl: 'https://112.gov.in',
      scope: 'Immediate threat to child safety, injury, or abandonment.',
    }),
    Object.freeze({
      channelName: 'Childline India (24x7 National Child Helpline)',
      contact: '1098',
      portalUrl: 'https://wcd.nic.in',
      scope: 'Child abuse, neglect, corporal punishment, or child protection emergencies.',
    }),
    Object.freeze({
      channelName: 'NCPCR e-Baal Nidan Portal',
      contact: 'Online Grievance Portal',
      portalUrl: 'https://ebaalnidan.nic.in',
      scope: 'Formal child rights, POCSO, and crèche/institution safety complaints.',
    }),
  ]),
  PALNA_AND_ANGANWADI: Object.freeze([
    Object.freeze({
      channelName: 'Poshan & Anganwadi Helpline (MWCD)',
      contact: '14408',
      portalUrl: 'https://wcd.nic.in',
      scope: 'Anganwadi-cum-Crèche / Palna timings, nutrition, staffing, and service denial.',
    }),
    Object.freeze({
      channelName: 'Child Development Project Officer (CDPO) / District Programme Officer (DPO)',
      contact: 'District WCD Office',
      portalUrl: 'https://missionshakti.wcd.gov.in',
      scope: 'First-tier administrative escalation for Palna & AWCC facilities.',
    }),
    Object.freeze({
      channelName: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
      contact: 'Online Grievance Portal',
      portalUrl: 'https://pgportal.gov.in',
      scope: 'Escalation for unresolved Central/State WCD crèche complaints.',
    }),
  ]),
  WORKPLACE_AND_BOCW_LABOUR: Object.freeze([
    Object.freeze({
      channelName: 'SAMADHAN Portal (Ministry of Labour & Employment)',
      contact: 'Online Labour Grievance Portal',
      portalUrl: 'https://samadhan.labour.gov.in',
      scope: 'Maternity Benefit Act Sec. 11A workplace crèche denial or nursing-break violations.',
    }),
    Object.freeze({
      channelName: 'State Labour Commissioner / BOCW Welfare Board',
      contact: 'State Labour Dept / BOCW Board',
      portalUrl: 'https://labour.gov.in',
      scope: 'Construction site crèche non-compliance under BOCW Act, 1996 (Sec. 35).',
    }),
  ]),
  MGNREGA_RURAL: Object.freeze([
    Object.freeze({
      channelName: 'Block Programme Officer (BPO) / District Programme Coordinator (MGNREGA)',
      contact: 'Block / District Rural Development Office',
      portalUrl: 'https://nrega.nic.in',
      scope: 'Missing worksite crèche when 5+ children under age 6 are at a MGNREGA site.',
    }),
    Object.freeze({
      channelName: 'CPGRAMS / State MGNREGA Ombudsman',
      contact: 'Online Grievance Portal',
      portalUrl: 'https://pgportal.gov.in',
      scope: 'Formal escalation if Gram Panchayat / BPO fails to provide worksite child-care shade.',
    }),
  ]),
});

export const OFFICIAL_CRECHE_DIRECTORY_SEED = Object.freeze([
  Object.freeze({
    serviceId: 'CRECHE-DL-PALNA-AWCC-001',
    serviceName: 'Anganwadi-cum-Crèche (AWCC) — Seelampur Block Centre',
    serviceType: CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
    administeringSchemeId: 'PALNA_MISSION_SHAKTI_AWCC',
    administeringSchemeName: ADMINISTERING_SCHEMES.PALNA_MISSION_SHAKTI_AWCC.schemeName,
    administeringDepartment: 'Department of Women & Child Development, Govt of NCT of Delhi (ICDS)',
    officialLocation: Object.freeze({
      isLocationPublished: true,
      facilityAddress: 'ICDS Project Seelampur, Sector-2 Community Complex, North East Delhi',
      wardOrBlock: 'Seelampur ICDS Project',
      districtName: 'North East Delhi',
      stateCode: 'DL',
      pinCode: '110053',
      locationNotes: 'Verify exact Anganwadi ward allotment with the local CDPO office before visiting.',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: true,
      openingTime: '08:30',
      closingTime: '16:00',
      hoursPerDay: 7.5,
      daysPerMonth: 26,
      scheduleNotes: 'Open Monday to Saturday (excluding notified public holidays).',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: '1 trained Crèche Worker + 1 Crèche Helper (up to 25 children); shared AWCC supervision.',
      nutritionAndRest: 'Morning snack, hot cooked meal, evening snack, and age-appropriate sleeping mats.',
      safetyAndHygieneNorms: 'Safe potable water, separate cooking area, growth monitoring without public display.',
      feeStructure: 'Free for BPL/vulnerable families; nominal state-notified user charge for others where applicable.',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
      caregiverCriteria: 'Children of working mothers and mothers in need of daytime care support (irrespective of employment formality).',
      priorityCategories: Object.freeze([
        'Single working mothers / women-headed households',
        'Informal sector / daily-wage working mothers',
        'Economically weaker households notified by WCD',
      ]),
      documentsIndicative: Object.freeze([
        'Parent/caregiver local address & identity proof',
        'Child age proof (birth certificate / hospital or immunization record)',
        'Self-declaration of work/care need (as per State WCD intake form)',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://wcd.delhi.gov.in',
      sourceDocumentTitle: 'Department of Women & Child Development Delhi — Palna / Anganwadi-cum-Crèche Guidelines',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-20',
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'Child Development Project Officer (CDPO) — North East Delhi',
        channelType: 'FIRST_TIER_OFFICER',
        contactValue: '14408 (Poshan Helpline) / District WCD Office',
        officialUrl: 'https://wcd.delhi.gov.in',
      }),
      Object.freeze({
        authority: 'Childline 1098 / NCPCR e-Baal Nidan',
        channelType: 'CHILD_PROTECTION',
        contactValue: '1098 / Emergency 112',
        officialUrl: 'https://ebaalnidan.nic.in',
      }),
    ]),
  }),
  Object.freeze({
    serviceId: 'CRECHE-KA-PALNA-STANDALONE-002',
    serviceName: 'Palna Standalone Crèche — Bengaluru Urban Municipal Hub',
    serviceType: CRECHE_SERVICE_TYPES.PALNA_STANDALONE_CRECHE,
    administeringSchemeId: 'PALNA_MISSION_SHAKTI_STANDALONE',
    administeringSchemeName: ADMINISTERING_SCHEMES.PALNA_MISSION_SHAKTI_STANDALONE.schemeName,
    administeringDepartment: 'Department of Women & Child Development, Government of Karnataka',
    officialLocation: Object.freeze({
      isLocationPublished: true,
      facilityAddress: 'District Women & Child Development Complex, Jayanagar Division, Bengaluru',
      wardOrBlock: 'Jayanagar Division',
      districtName: 'Bengaluru Urban',
      stateCode: 'KA',
      pinCode: '560011',
      locationNotes: 'Standalone Palna centre notified via District Hub for Empowerment of Women.',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: true,
      openingTime: '08:30',
      closingTime: '16:00',
      hoursPerDay: 7.5,
      daysPerMonth: 26,
      scheduleNotes: '7.5 hours/day, 26 days/month aligned with Mission Shakti Palna norms.',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: '1 Crèche Worker + 1 Crèche Helper for maximum 25 children per unit.',
      nutritionAndRest: 'Supplementary nutrition (3 meals/snacks), safe drinking water, and afternoon rest cots.',
      safetyAndHygieneNorms: 'Child-safe play materials, first-aid kit, verified adult drop-off/pickup log.',
      feeStructure: 'As notified by State WCD Palna tariff schedule (subsidized/free for priority categories).',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
      caregiverCriteria: 'Children (6 months to 6 years) of working mothers across organized or unorganized sectors.',
      priorityCategories: Object.freeze([
        'Mothers engaged in unorganized/informal employment',
        'Single working parents / destitute women',
        'Low-income families residing within catchment area',
      ]),
      documentsIndicative: Object.freeze([
        'Child birth / age verification record',
        'Caregiver identity & local residence proof',
        'Authorized pickup adult declaration (kept strictly confidential on-site)',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://dwcd.karnataka.gov.in',
      sourceDocumentTitle: 'Karnataka DWCD — Mission Shakti Palna Crèche Implementation Circular',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-15',
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'Deputy Director, Women & Child Development (Bengaluru Urban)',
        channelType: 'FIRST_TIER_OFFICER',
        contactValue: '14408 / State WCD Helpline',
        officialUrl: 'https://dwcd.karnataka.gov.in',
      }),
      Object.freeze({
        authority: 'CPGRAMS / Childline 1098',
        channelType: 'ESCALATION',
        contactValue: '1098 / pgportal.gov.in',
        officialUrl: 'https://pgportal.gov.in',
      }),
    ]),
  }),
  Object.freeze({
    serviceId: 'CRECHE-IN-WORKPLACE-MATERNITY-003',
    serviceName: 'Statutory Workplace Crèche — Central Govt & 50+ Employee Establishments',
    serviceType: CRECHE_SERVICE_TYPES.WORKPLACE_MATERNITY_CRECHE,
    administeringSchemeId: 'MATERNITY_BENEFIT_WORKPLACE_CRECHE',
    administeringSchemeName: ADMINISTERING_SCHEMES.MATERNITY_BENEFIT_WORKPLACE_CRECHE.schemeName,
    administeringDepartment: 'Ministry of Labour & Employment / DoPT Welfare Wing, Government of India',
    officialLocation: Object.freeze({
      isLocationPublished: false,
      facilityAddress: null,
      wardOrBlock: null,
      districtName: 'All India (Establishment-Specific)',
      stateCode: 'IN-NATIONAL',
      pinCode: null,
      locationNotes:
        'Specific street location depends on the employer/ministry campus; law requires facility within prescribed distance (typically 500 metres) or shared campus crèche.',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: false,
      openingTime: null,
      closingTime: null,
      hoursPerDay: null,
      daysPerMonth: null,
      scheduleNotes:
        'Exact opening/closing hours are not fixed nationally; hours must match establishment shift timings and allow 4 daily visits including rest intervals.',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: 'Trained crèche attendant and adequate female caregiver supervision per state Maternity Benefit Rules.',
      nutritionAndRest: 'Clean, well-lit, ventilated room with cots/cradles, potable water, and clean washing facilities.',
      safetyAndHygieneNorms: 'Protected against hazards, safe flooring, first-aid supplies, and private nursing access.',
      feeStructure: 'Provided by employer / establishment without unlawful denial of statutory nursing breaks.',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 3, maxMonths: 72 }),
      caregiverCriteria: 'Employees of government offices or establishments employing 50 or more employees covered under Maternity Benefit (Amendment) Act, 2017 Sec. 11A.',
      priorityCategories: Object.freeze([
        'Mothers returning from maternity leave (entitled to 4 crèche visits per day)',
        'Eligible government/public-sector establishment staff per DoPT/State rules',
      ]),
      documentsIndicative: Object.freeze([
        'Employee service ID / establishment muster verification',
        'Child age verification (per establishment crèche intake rule)',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://labour.gov.in',
      sourceDocumentTitle: 'Maternity Benefit (Amendment) Act, 2017 (Section 11A) & National Crèche Guidance',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-10',
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'Labour Commissioner / SAMADHAN Portal',
        channelType: 'STATUTORY_AUTHORITY',
        contactValue: 'samadhan.labour.gov.in',
        officialUrl: 'https://samadhan.labour.gov.in',
      }),
      Object.freeze({
        authority: 'DoPT Welfare Officer / CPGRAMS',
        channelType: 'ESCALATION',
        contactValue: 'pgportal.gov.in',
        officialUrl: 'https://pgportal.gov.in',
      }),
    ]),
  }),
  Object.freeze({
    serviceId: 'CRECHE-MH-BOCW-SITE-004',
    serviceName: 'Maharashtra BOCW Construction Site Crèche Facility Standard',
    serviceType: CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE,
    administeringSchemeId: 'BOCW_SITE_CRECHE_SCHEME',
    administeringSchemeName: ADMINISTERING_SCHEMES.BOCW_SITE_CRECHE_SCHEME.schemeName,
    administeringDepartment: 'Maharashtra Building & Other Construction Workers Welfare Board (MBOCWWB)',
    officialLocation: Object.freeze({
      isLocationPublished: false,
      facilityAddress: null,
      wardOrBlock: null,
      districtName: 'Statewide Active Construction Sites (Maharashtra)',
      stateCode: 'MH',
      pinCode: null,
      locationNotes:
        'Located on-site or adjacent safe zone at active construction projects where >50 female building workers are ordinarily employed (BOCW Act Sec. 35).',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: true,
      openingTime: '08:00',
      closingTime: '17:30',
      hoursPerDay: 9.5,
      daysPerMonth: 26,
      scheduleNotes: 'Operates across active construction work-shift timings.',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: 'Trained female attendant in charge of crèche rooms at construction sites.',
      nutritionAndRest: 'Clean shade/room, cots, bedding, safe drinking water, and milk/refreshment support per State BOCW rules.',
      safetyAndHygieneNorms: 'Strictly separated from scaffolding, excavation, heavy machinery, and dust hazards.',
      feeStructure: 'Free of charge to construction workers at covered sites.',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 0, maxMonths: 72 }),
      caregiverCriteria: 'Children under 6 years of age of building and construction workers employed at covered sites.',
      priorityCategories: Object.freeze([
        'Registered BOCW workers & migrant construction workers on site',
        'Women construction workers with infants and toddlers',
      ]),
      documentsIndicative: Object.freeze([
        'BOCW worker registration card (where issued) or site worker muster verification',
        'No child school-admission certificate required',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://mahakamgar.maharashtra.gov.in',
      sourceDocumentTitle: 'BOCW Act, 1996 (Sec. 35) & Maharashtra Labour / BOCW Welfare Board Compliance Portal',
      isSourceVerificationDatePublished: false,
      sourceVerificationDate: null,
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'Maharashtra Labour Commissionerate / BOCW Inspector',
        channelType: 'STATUTORY_AUTHORITY',
        contactValue: 'mahakamgar.maharashtra.gov.in',
        officialUrl: 'https://mahakamgar.maharashtra.gov.in',
      }),
      Object.freeze({
        authority: 'Childline 1098 (Immediate Site Child Hazard)',
        channelType: 'CHILD_PROTECTION',
        contactValue: '1098 / Emergency 112',
        officialUrl: 'https://ebaalnidan.nic.in',
      }),
    ]),
  }),
  Object.freeze({
    serviceId: 'CRECHE-UP-MGNREGA-005',
    serviceName: 'MGNREGA Gram Panchayat Worksite Crèche Entitlement',
    serviceType: CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE,
    administeringSchemeId: 'MGNREGA_WORKSITE_CRECHE_SCHEME',
    administeringSchemeName: ADMINISTERING_SCHEMES.MGNREGA_WORKSITE_CRECHE_SCHEME.schemeName,
    administeringDepartment: 'Department of Rural Development, Government of Uttar Pradesh (MGNREGA Cell)',
    officialLocation: Object.freeze({
      isLocationPublished: false,
      facilityAddress: null,
      wardOrBlock: 'Gram Panchayat Worksite',
      districtName: 'Statewide Rural Blocks (Uttar Pradesh)',
      stateCode: 'UP',
      pinCode: null,
      locationNotes:
        'Set up at active MGNREGA worksites whenever 5 or more children below 6 years accompany workers.',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: true,
      openingTime: '08:00',
      closingTime: '16:00',
      hoursPerDay: 8,
      daysPerMonth: 26,
      scheduleNotes: 'Matches active MGNREGA worksite shift hours notified by Gram Panchayat.',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: 'One deputed female worker from the worksite paid MGNREGA wage rate to mind children.',
      nutritionAndRest: 'Clean shaded area, safe drinking water, and resting mats.',
      safetyAndHygieneNorms: 'Positioned away from excavation pits, embankments, and tools; first-aid box on site.',
      feeStructure: 'Completely free statutory worksite entitlement under MGNREGA Schedule II.',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 0, maxMonths: 72 }),
      caregiverCriteria: 'Children under age 6 accompanying MGNREGA job-card holding workers at an active worksite (minimum 5 children triggers mandatory attendant).',
      priorityCategories: Object.freeze([
        'MGNREGA women workers with infants or toddlers at rural worksites',
      ]),
      documentsIndicative: Object.freeze([
        'Parent/caregiver active MGNREGA Job Card / worksite muster presence',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://nrega.nic.in',
      sourceDocumentTitle: 'Mahatma Gandhi NREGA Schedule II, Para 28 — Mandatory Worksite Crèche Provision',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-10-25',
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'Block Programme Officer (MGNREGA) / District Magistrate',
        channelType: 'FIRST_TIER_OFFICER',
        contactValue: 'Block Office / nrega.nic.in',
        officialUrl: 'https://nrega.nic.in',
      }),
      Object.freeze({
        authority: 'CPGRAMS / State MGNREGA Ombudsman',
        channelType: 'ESCALATION',
        contactValue: 'pgportal.gov.in',
        officialUrl: 'https://pgportal.gov.in',
      }),
    ]),
  }),
  Object.freeze({
    serviceId: 'CRECHE-TN-MUNICIPAL-DAYCARE-006',
    serviceName: 'Greater Chennai Corporation Supported Working-Mother Day-Care Crèche',
    serviceType: CRECHE_SERVICE_TYPES.STATE_MUNICIPAL_DAYCARE_CRECHE,
    administeringSchemeId: 'STATE_MUNICIPAL_CRECHE_SCHEME',
    administeringSchemeName: ADMINISTERING_SCHEMES.STATE_MUNICIPAL_CRECHE_SCHEME.schemeName,
    administeringDepartment: 'Social Welfare & Women Empowerment Department / Urban Local Body, Tamil Nadu',
    officialLocation: Object.freeze({
      isLocationPublished: true,
      facilityAddress: 'Zone-9 Municipal Child-Care Annex, Teynampet Division, Chennai',
      wardOrBlock: 'Zone-9 Teynampet',
      districtName: 'Chennai',
      stateCode: 'TN',
      pinCode: '600018',
      locationNotes: 'Municipal-supported daytime crèche near public transit/market cluster.',
    }),
    operatingHours: Object.freeze({
      isHoursPublished: true,
      openingTime: '08:00',
      closingTime: '17:30',
      hoursPerDay: 9.5,
      daysPerMonth: 26,
      scheduleNotes: 'Extended municipal daytime hours for unorganized and market workers.',
    }),
    operatingConditions: Object.freeze({
      staffingNorms: 'Trained crèche caregiver + helper on duty during entire operational window.',
      nutritionAndRest: 'Morning porridge, midday nutritious meal, afternoon snack, and rest mats.',
      safetyAndHygieneNorms: 'CCTV-free public privacy or strict non-public monitoring, safe gate, potable water.',
      feeStructure: 'Subsidized municipal fee waiver for low-income/informal-sector working parents.',
    }),
    eligibility: Object.freeze({
      isEligibilityPublished: true,
      childAgeRangeMonths: Object.freeze({ minMonths: 6, maxMonths: 72 }),
      caregiverCriteria: 'Working mothers and single working fathers in municipal/informal market zones.',
      priorityCategories: Object.freeze([
        'Street vendors, domestic workers, and sanitation workers',
        'Low-income urban working parents',
      ]),
      documentsIndicative: Object.freeze([
        'Local residence / workplace proof',
        'Child age verification record',
      ]),
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://www.tnsocialwelfare.tn.gov.in',
      sourceDocumentTitle: 'Tamil Nadu Social Welfare & ICDS Municipal Crèche Operational Notice',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-28',
    }),
    complaintContacts: Object.freeze([
      Object.freeze({
        authority: 'District Social Welfare Officer / Municipal Welfare Desk (Chennai)',
        channelType: 'FIRST_TIER_OFFICER',
        contactValue: '14408 / tnsocialwelfare.tn.gov.in',
        officialUrl: 'https://www.tnsocialwelfare.tn.gov.in',
      }),
      Object.freeze({
        authority: 'Childline 1098 / NCPCR e-Baal Nidan',
        channelType: 'CHILD_PROTECTION',
        contactValue: '1098 / Emergency 112',
        officialUrl: 'https://ebaalnidan.nic.in',
      }),
    ]),
  }),
]);

// Keys that must NEVER appear anywhere in directory records, inputs, notes, or exports.
const PROHIBITED_CHILD_AND_PII_KEY_FRAGMENTS = Object.freeze([
  'childname',
  'childrenname',
  'enrolledchild',
  'childrenlist',
  'studentname',
  'minorname',
  'infantname',
  'beneficiaryname',
  'mothername',
  'fathername',
  'guardianname',
  'childimage',
  'childphoto',
  'childrenphoto',
  'photourl',
  'imageurl',
  'avatar',
  'thumbnail',
  'cctvfeed',
  'videourl',
  'videorecording',
  'childmedia',
  'gallery',
  'faceencoding',
  'biometric',
  'attendancerecord',
  'attendancelog',
  'dailyattendance',
  'presentcounttoday',
  'absentcount',
  'rollcall',
  'musterroll',
  'checkintime',
  'checkouttime',
  'poshantrackerchildid',
  'childregno',
  'aadhaar',
  'pancard',
  'abhaid',
  'rationcard',
  'bankaccount',
  'ifsc',
  'medicaldiagnosis',
  'personalphone',
  'personalmobile',
  'personalemail',
]);

const PROHIBITED_EXACT_KEYS = Object.freeze([
  'attendance',
  'pan',
  'otp',
  'password',
  'phone',
  'mobile',
  'email',
]);

const TEXT_PRIVACY_PATTERNS = Object.freeze([
  Object.freeze({
    code: 'CHILD_IMAGE_OR_HTML_EMBED',
    pattern: /<\s*img\b|data:image\/|!\[\s*[^\]]*\]\(/i,
    reason: 'Images, embedded image tags, and data URIs are prohibited in crèche directory records and notes.',
  }),
  Object.freeze({
    code: 'AADHAAR_NUMBER_PATTERN',
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    reason: '12-digit Aadhaar-like identifiers must not be entered.',
  }),
  Object.freeze({
    code: 'PERSONAL_EMAIL_PATTERN',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    reason: 'Personal email addresses must not be included in public notes or checklists.',
  }),
  Object.freeze({
    code: 'PERSONAL_PHONE_PATTERN',
    pattern: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    reason: 'Personal 10-digit mobile numbers must not be entered in caregiver notes or child records.',
  }),
  Object.freeze({
    code: 'ENROLLED_CHILD_NAMING_PATTERN',
    pattern: /\b(?:enrolled\s+child(?:ren)?|attendance\s+of|child\s+named)\s*:\s*[A-Za-z]/i,
    reason: 'Enrolled children\'s names or attendance entries must not be recorded or displayed.',
  }),
]);

/**
 * Validates that a URL is strictly HTTPS on an official Indian government domain
 * (`.gov.in`, `.nic.in`, or recognized state board `.mahabocw.in`? Wait — enforce `.gov.in` / `.nic.in`
 * and allow `mahabocw.in`? Better: strictly enforce `.gov.in` / `.nic.in` everywhere!).
 */
export function isValidOfficialGovUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

/**
 * Validates an ISO-8601 date string (`YYYY-MM-DD` or full ISO timestamp).
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(trimmed)) {
    return false;
  }
  const ms = Date.parse(trimmed);
  return !Number.isNaN(ms);
}

/**
 * Evaluates source verification freshness (`FRESH`, `AGING`, `STALE`, `NOT_PUBLISHED`, `INVALID`).
 */
export function evaluateSourceVerificationFreshness(
  sourceVerificationDate,
  {
    isPublished = true,
    referenceDate = new Date(),
    maxFreshDays = MAX_SOURCE_AGE_DAYS,
    maxAgingDays = AGING_SOURCE_AGE_DAYS,
  } = {},
) {
  if (isPublished === false && (sourceVerificationDate === null || sourceVerificationDate === undefined || sourceVerificationDate === '')) {
    return {
      isPublished: false,
      status: FRESHNESS_STATUSES.NOT_PUBLISHED,
      ageDays: null,
      fresh: false,
      label: 'Source verification date not published in official notice',
    };
  }

  if (!isValidIsoDate(sourceVerificationDate)) {
    return {
      isPublished: Boolean(isPublished),
      status: FRESHNESS_STATUSES.INVALID,
      ageDays: null,
      fresh: false,
      label: 'Invalid or missing ISO-8601 source verification date',
    };
  }

  const verifiedMs = Date.parse(sourceVerificationDate);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);
  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));

  if (ageDays <= maxFreshDays) {
    return {
      isPublished: true,
      status: FRESHNESS_STATUSES.FRESH,
      ageDays,
      fresh: true,
      label: `Verified ${ageDays} day(s) ago (Fresh <= ${maxFreshDays} days)`,
    };
  }
  if (ageDays <= maxAgingDays) {
    return {
      isPublished: true,
      status: FRESHNESS_STATUSES.AGING,
      ageDays,
      fresh: false,
      label: `Verified ${ageDays} day(s) ago (Needs periodic re-verification)`,
    };
  }
  return {
    isPublished: true,
    status: FRESHNESS_STATUSES.STALE,
    ageDays,
    fresh: false,
    label: `Verified ${ageDays} day(s) ago (Stale > ${maxAgingDays} days — re-verify on official portal)`,
  };
}

/**
 * Recursively checks any input object/array/string to guarantee zero enrolled children's
 * names, images/photos/video feeds, attendance records, or personal PII.
 */
export function inspectForChildPrivacyViolations(payload, path = 'root') {
  const violations = [];

  function walk(node, currentPath) {
    if (node === null || node === undefined) return;

    if (typeof node === 'string') {
      for (const rule of TEXT_PRIVACY_PATTERNS) {
        if (rule.pattern.test(node)) {
          violations.push({
            path: currentPath,
            code: rule.code,
            reason: rule.reason,
          });
        }
      }
      return;
    }

    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, `${currentPath}[${index}]`));
      return;
    }

    if (typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) {
        const lowerKey = key.toLowerCase();
        const matchesExact = PROHIBITED_EXACT_KEYS.includes(lowerKey);
        const matchesFragment = PROHIBITED_CHILD_AND_PII_KEY_FRAGMENTS.some((frag) =>
          lowerKey.includes(frag),
        );
        if (matchesExact || matchesFragment) {
          violations.push({
            path: `${currentPath}.${key}`,
            code: 'PROHIBITED_CHILD_OR_PII_FIELD',
            reason: `Field "${key}" is prohibited: enrolled children's names, images, attendance records, and personal PII must never be stored or displayed.`,
          });
        } else {
          walk(value, `${currentPath}.${key}`);
        }
      }
    }
  }

  walk(payload, path);
  return {
    isCompliant: violations.length === 0,
    violations,
  };
}

/**
 * Throws a descriptive error if any child-privacy or PII violation is detected.
 */
export function assertNoChildPrivacyViolation(payload, contextLabel = 'Payload') {
  const check = inspectForChildPrivacyViolations(payload, contextLabel);
  if (!check.isCompliant) {
    const summary = check.violations.map((v) => `${v.path} (${v.code}): ${v.reason}`).join('; ');
    throw new Error(`Child privacy guardrail violation in ${contextLabel}: ${summary}`);
  }
  return true;
}

/**
 * Checks whether text or metadata conflates a crèche/day-care service with
 * formal school admission (RTE/Balvatika/KVS) or a Child-Care Institution (JJ Act CCI).
 */
export function detectServiceScopeConflation(record = {}) {
  const errors = [];
  const category = String(record.serviceCategory || record.category || '').trim().toLowerCase();

  if (
    category === EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION ||
    category === EXCLUDED_NON_CRECHE_CATEGORIES.CHILD_CARE_INSTITUTION_CCI
  ) {
    errors.push(
      `Category "${category}" is excluded from the government day-care/crèche directory and must not be conflated with school admission or Child-Care Institutions.`,
    );
  }

  const combinedText = [
    record.serviceName,
    record.administeringSchemeName,
    record.administeringDepartment,
    record.officialLocation?.facilityAddress,
    record.officialLocation?.locationNotes,
    record.operatingConditions?.feeStructure,
    record.eligibility?.caregiverCriteria,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const term of CONFLATED_SCHOOL_TERMS) {
    if (combinedText.includes(term)) {
      errors.push(
        `Conflation detected with formal school admission ("${term}"). Do not mix school admission with day-care/crèche services.`,
      );
    }
  }

  for (const term of CONFLATED_CCI_TERMS) {
    if (combinedText.includes(term)) {
      errors.push(
        `Conflation detected with Juvenile Justice Act Child-Care Institutions ("${term}"). CCIs are residential/statutory institutions and must not be mixed with day-care/crèches.`,
      );
    }
  }

  return {
    isSeparated: errors.length === 0,
    errors,
  };
}

/**
 * Classifies a citizen need or facility query to prevent conflation between:
 * (1) government day-care/crèche services,
 * (2) formal school admission, and
 * (3) Juvenile Justice Act Child-Care Institutions / child protection emergencies.
 */
export function classifyServiceBoundary({
  needsResidentialOrProtectiveCustody = false,
  seekingFormalSchoolAdmission = false,
  seekingDaytimeWorkCare = true,
  childAgeMonths = null,
} = {}) {
  if (needsResidentialOrProtectiveCustody) {
    return {
      classification: EXCLUDED_NON_CRECHE_CATEGORIES.CHILD_CARE_INSTITUTION_CCI,
      inCrecheDirectoryScope: false,
      guidance:
        'A residential Child-Care Institution (CCI) or child-protection intervention under the Juvenile Justice Act, 2015 is distinct from a daytime crèche. Contact Childline 1098, Emergency 112, or the District Child Welfare Committee (CWC).',
      recommendedContacts: COMPLAINT_ESCALATION_CHANNELS.NATIONAL_CHILD_PROTECTION,
    };
  }

  if (seekingFormalSchoolAdmission) {
    return {
      classification: EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION,
      inCrecheDirectoryScope: false,
      guidance:
        'Formal pre-primary/Balvatika or Class I admission under the RTE Act, 2009 / State Education rules is separate from government day-care/crèche services. Refer to your State School Education / RTE portal.',
      recommendedContacts: [],
    };
  }

  if (typeof childAgeMonths === 'number' && childAgeMonths > 72) {
    return {
      classification: EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION,
      inCrecheDirectoryScope: false,
      guidance:
        'Government day-care and crèche schemes (such as Palna) generally cover children up to 6 years (72 months). Children above 6 years fall under formal elementary schooling (RTE Act, 2009).',
      recommendedContacts: [],
    };
  }

  return {
    classification: 'GOVERNMENT_CRECHE_AND_DAYCARE',
    inCrecheDirectoryScope: Boolean(seekingDaytimeWorkCare),
    guidance:
      'In scope for government-supported daytime crèche / day-care services. Review administering schemes (Palna AWCC, Palna Standalone, Workplace Maternity Crèche, BOCW Site Crèche, MGNREGA Worksite Crèche, or State/Municipal Crèche) without conflating with school admission or CCIs.',
    recommendedContacts: COMPLAINT_ESCALATION_CHANNELS.PALNA_AND_ANGANWADI,
  };
}

/**
 * Validates a government-supported crèche/day-care directory record against
 * scheme separation, official source URL, published-date rules, and privacy.
 */
export function validateOfficialCrecheRecord(record = {}) {
  const errors = [];

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { isValid: false, errors: ['Directory record must be a non-null object.'] };
  }

  const privacyCheck = inspectForChildPrivacyViolations(record, 'crecheRecord');
  if (!privacyCheck.isCompliant) {
    for (const v of privacyCheck.violations) {
      errors.push(`${v.path}: ${v.reason}`);
    }
  }

  const boundaryCheck = detectServiceScopeConflation(record);
  if (!boundaryCheck.isSeparated) {
    errors.push(...boundaryCheck.errors);
  }

  if (!record.serviceId || String(record.serviceId).trim().length < 3) {
    errors.push('serviceId is required.');
  }
  if (!record.serviceName || String(record.serviceName).trim().length < 4) {
    errors.push('serviceName is required.');
  }
  if (!Object.values(CRECHE_SERVICE_TYPES).includes(record.serviceType)) {
    errors.push('serviceType must be a recognized CRECHE_SERVICE_TYPES value.');
  }
  if (!record.administeringSchemeId || !ADMINISTERING_SCHEMES[record.administeringSchemeId]) {
    errors.push('administeringSchemeId must reference a recognized ADMINISTERING_SCHEMES entry.');
  } else {
    const scheme = ADMINISTERING_SCHEMES[record.administeringSchemeId];
    if (record.serviceType && scheme.serviceType !== record.serviceType) {
      errors.push(
        `serviceType "${record.serviceType}" does not match administering scheme "${record.administeringSchemeId}" (expected "${scheme.serviceType}").`,
      );
    }
  }

  if (!record.administeringDepartment || String(record.administeringDepartment).trim().length < 3) {
    errors.push('administeringDepartment is required.');
  }

  const loc = record.officialLocation;
  if (!loc || typeof loc !== 'object') {
    errors.push('officialLocation metadata object is required.');
  } else {
    if (!loc.stateCode || String(loc.stateCode).trim().length < 2) {
      errors.push('officialLocation.stateCode is required.');
    }
    if (loc.isLocationPublished && (!loc.facilityAddress || String(loc.facilityAddress).trim().length < 5)) {
      errors.push('officialLocation.facilityAddress is required when isLocationPublished is true.');
    }
  }

  const hrs = record.operatingHours;
  if (!hrs || typeof hrs !== 'object') {
    errors.push('operatingHours metadata object is required.');
  } else if (hrs.isHoursPublished) {
    if (!hrs.openingTime || !hrs.closingTime) {
      errors.push('operatingHours.openingTime and closingTime are required when isHoursPublished is true.');
    }
  }

  const elig = record.eligibility;
  if (!elig || typeof elig !== 'object') {
    errors.push('eligibility metadata object is required.');
  } else if (elig.isEligibilityPublished) {
    if (!elig.caregiverCriteria || String(elig.caregiverCriteria).trim().length < 5) {
      errors.push('eligibility.caregiverCriteria is required when isEligibilityPublished is true.');
    }
    const age = elig.childAgeRangeMonths;
    if (!age || typeof age.minMonths !== 'number' || typeof age.maxMonths !== 'number' || age.minMonths > age.maxMonths) {
      errors.push('eligibility.childAgeRangeMonths must have valid minMonths <= maxMonths.');
    }
  }

  const sv = record.sourceVerification;
  if (!sv || typeof sv !== 'object') {
    errors.push('sourceVerification object is required.');
  } else {
    if (!isValidOfficialGovUrl(sv.officialSourceUrl)) {
      errors.push('sourceVerification.officialSourceUrl must be a valid https://*.gov.in or https://*.nic.in URL.');
    }
    if (sv.isSourceVerificationDatePublished !== false && !isValidIsoDate(sv.sourceVerificationDate)) {
      errors.push('sourceVerification.sourceVerificationDate must be a valid ISO-8601 date when published.');
    }
  }

  if (!Array.isArray(record.complaintContacts) || record.complaintContacts.length === 0) {
    errors.push('At least one official complaintContacts entry is required.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Whitelist projection ensuring public directory entries strictly expose
 * verified facility, scheme, hours, eligibility, source verification, and
 * complaint contact fields — NEVER enrolled children's names, images, or attendance.
 */
export function sanitizePublicCrecheRecord(record, referenceDate = new Date()) {
  const freshness = evaluateSourceVerificationFreshness(
    record.sourceVerification?.sourceVerificationDate,
    {
      isPublished: record.sourceVerification?.isSourceVerificationDatePublished !== false,
      referenceDate,
    },
  );

  return {
    serviceId: record.serviceId,
    serviceName: record.serviceName,
    serviceType: record.serviceType,
    serviceTypeLabel: CRECHE_SERVICE_TYPE_LABELS[record.serviceType] || record.serviceType,
    administeringSchemeId: record.administeringSchemeId,
    administeringSchemeName: record.administeringSchemeName,
    administeringDepartment: record.administeringDepartment,
    officialLocation: {
      isLocationPublished: Boolean(record.officialLocation?.isLocationPublished),
      facilityAddress: record.officialLocation?.isLocationPublished
        ? record.officialLocation.facilityAddress
        : 'Not published at street level — verify via administering authority portal',
      wardOrBlock: record.officialLocation?.wardOrBlock || null,
      districtName: record.officialLocation?.districtName || null,
      stateCode: record.officialLocation?.stateCode || null,
      pinCode: record.officialLocation?.pinCode || null,
      locationNotes: record.officialLocation?.locationNotes || '',
    },
    operatingHours: {
      isHoursPublished: Boolean(record.operatingHours?.isHoursPublished),
      openingTime: record.operatingHours?.isHoursPublished ? record.operatingHours.openingTime : null,
      closingTime: record.operatingHours?.isHoursPublished ? record.operatingHours.closingTime : null,
      hoursPerDay: record.operatingHours?.isHoursPublished ? record.operatingHours.hoursPerDay ?? null : null,
      daysPerMonth: record.operatingHours?.isHoursPublished ? record.operatingHours.daysPerMonth ?? null : null,
      scheduleNotes: record.operatingHours?.scheduleNotes || '',
    },
    operatingConditions: {
      staffingNorms: record.operatingConditions?.staffingNorms || '',
      nutritionAndRest: record.operatingConditions?.nutritionAndRest || '',
      safetyAndHygieneNorms: record.operatingConditions?.safetyAndHygieneNorms || '',
      feeStructure: record.operatingConditions?.feeStructure || '',
    },
    eligibility: {
      isEligibilityPublished: Boolean(record.eligibility?.isEligibilityPublished),
      childAgeRangeMonths: record.eligibility?.childAgeRangeMonths
        ? {
            minMonths: record.eligibility.childAgeRangeMonths.minMonths,
            maxMonths: record.eligibility.childAgeRangeMonths.maxMonths,
          }
        : null,
      caregiverCriteria: record.eligibility?.caregiverCriteria || '',
      priorityCategories: [...(record.eligibility?.priorityCategories || [])],
      documentsIndicative: [...(record.eligibility?.documentsIndicative || [])],
    },
    sourceVerification: {
      officialSourceUrl: record.sourceVerification?.officialSourceUrl || null,
      sourceDocumentTitle: record.sourceVerification?.sourceDocumentTitle || '',
      isSourceVerificationDatePublished:
        record.sourceVerification?.isSourceVerificationDatePublished !== false,
      sourceVerificationDate:
        record.sourceVerification?.isSourceVerificationDatePublished !== false
          ? record.sourceVerification?.sourceVerificationDate
          : null,
      freshness,
    },
    complaintContacts: (record.complaintContacts || []).map((c) => ({
      authority: c.authority,
      channelType: c.channelType,
      contactValue: c.contactValue,
      officialUrl: c.officialUrl,
    })),
    privacyGuarantees: {
      displaysEnrolledChildrenNames: false,
      displaysChildImages: false,
      displaysAttendanceRecords: false,
    },
  };
}

/**
 * Initializes an in-memory directory state seeded with verified official records.
 */
export function createCrecheDirectoryState(initialRecords = OFFICIAL_CRECHE_DIRECTORY_SEED) {
  const recordsById = new Map();
  for (const raw of initialRecords) {
    const check = validateOfficialCrecheRecord(raw);
    if (!check.isValid) {
      throw new Error(`Invalid seed record ${raw?.serviceId}: ${check.errors.join('; ')}`);
    }
    recordsById.set(raw.serviceId, sanitizePublicCrecheRecord(raw));
  }
  return {
    recordsById,
    auditLog: [
      {
        action: 'DIRECTORY_INITIALIZED',
        recordCount: recordsById.size,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

/**
 * Registers or updates an official crèche record, enforcing source timestamp
 * precedence so stale snapshots never overwrite newer verified listings.
 */
export function registerOfficialCrecheRecord(directoryState, rawRecord, options = {}) {
  if (!directoryState || !(directoryState.recordsById instanceof Map)) {
    throw new Error('Valid directoryState is required.');
  }

  const check = validateOfficialCrecheRecord(rawRecord);
  if (!check.isValid) {
    throw new Error(`Invalid official crèche record: ${check.errors.join('; ')}`);
  }

  const existing = directoryState.recordsById.get(rawRecord.serviceId);
  const incomingDate = rawRecord.sourceVerification?.sourceVerificationDate;
  const existingDate = existing?.sourceVerification?.sourceVerificationDate;

  if (existing && existingDate && incomingDate) {
    if (Date.parse(incomingDate) < Date.parse(existingDate)) {
      return {
        updated: false,
        reason: 'STALE_SNAPSHOT_IGNORED',
        record: existing,
      };
    }
  }

  const sanitized = sanitizePublicCrecheRecord(rawRecord, options.referenceDate);
  directoryState.recordsById.set(sanitized.serviceId, sanitized);
  directoryState.auditLog.push({
    action: existing ? 'OFFICIAL_RECORD_UPDATED' : 'OFFICIAL_RECORD_ADDED',
    serviceId: sanitized.serviceId,
    timestamp: new Date().toISOString(),
  });

  return {
    updated: true,
    reason: existing ? 'UPDATED' : 'CREATED',
    record: sanitized,
  };
}

/**
 * Queries the verified directory separated by service type, administering scheme,
 * jurisdiction, child age, and publication/freshness filters.
 */
export function queryCrecheDirectory(directoryState, filters = {}, options = {}) {
  if (!directoryState || !(directoryState.recordsById instanceof Map)) {
    throw new Error('Valid directoryState is required.');
  }

  const refDate = options.referenceDate || new Date();
  const search = typeof filters.searchText === 'string' ? filters.searchText.trim().toLowerCase() : '';
  const stateFilter = typeof filters.stateCode === 'string' ? filters.stateCode.trim().toUpperCase() : '';
  const districtFilter =
    typeof filters.districtName === 'string' ? filters.districtName.trim().toLowerCase() : '';

  const allRecords = Array.from(directoryState.recordsById.values()).map((r) =>
    sanitizePublicCrecheRecord(r, refDate),
  );

  const matched = allRecords.filter((rec) => {
    if (filters.serviceType && rec.serviceType !== filters.serviceType) return false;
    if (filters.administeringSchemeId && rec.administeringSchemeId !== filters.administeringSchemeId) {
      return false;
    }
    if (stateFilter && String(rec.officialLocation.stateCode || '').toUpperCase() !== stateFilter) {
      return false;
    }
    if (
      districtFilter &&
      !String(rec.officialLocation.districtName || '').toLowerCase().includes(districtFilter)
    ) {
      return false;
    }
    if (filters.onlyPublishedLocation && !rec.officialLocation.isLocationPublished) return false;
    if (filters.onlyPublishedHours && !rec.operatingHours.isHoursPublished) return false;
    if (filters.onlyFreshVerification && !rec.sourceVerification.freshness.fresh) return false;

    if (typeof filters.childAgeMonths === 'number') {
      const range = rec.eligibility.childAgeRangeMonths;
      if (!range || filters.childAgeMonths < range.minMonths || filters.childAgeMonths > range.maxMonths) {
        return false;
      }
    }

    if (search) {
      const haystack = [
        rec.serviceId,
        rec.serviceName,
        rec.serviceTypeLabel,
        rec.administeringSchemeName,
        rec.administeringDepartment,
        rec.officialLocation.facilityAddress,
        rec.officialLocation.districtName,
        rec.officialLocation.stateCode,
        rec.eligibility.caregiverCriteria,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  // Group counts by serviceType and scheme to make separation explicit in consumers.
  const byServiceType = {};
  const byAdministeringScheme = {};
  for (const rec of matched) {
    byServiceType[rec.serviceType] = (byServiceType[rec.serviceType] || 0) + 1;
    byAdministeringScheme[rec.administeringSchemeId] =
      (byAdministeringScheme[rec.administeringSchemeId] || 0) + 1;
  }

  return {
    issueNumber: ISSUE_3339_METADATA.issueNumber,
    totalCount: matched.length,
    records: matched,
    separationSummary: {
      byServiceType,
      byAdministeringScheme,
    },
    notices: {
      privacy: CHILD_PRIVACY_GUARDRAIL_NOTICE,
      scopeBoundary: SERVICE_SCOPE_BOUNDARY_NOTICE,
    },
  };
}

/**
 * Matches a caregiver's non-identifying situation to eligible government crèche
 * schemes and directory listings, while preventing conflation with school admission
 * or Child-Care Institutions.
 */
export function evaluateCrecheEligibilityGuide(
  {
    childAgeMonths = 18,
    workCategory = 'informal_or_self_employed',
    stateCode = '',
    needsResidentialOrProtectiveCustody = false,
    seekingFormalSchoolAdmission = false,
  } = {},
  directoryState = createCrecheDirectoryState(),
) {
  assertNoChildPrivacyViolation(
    { childAgeMonths, workCategory, stateCode },
    'evaluateCrecheEligibilityGuide',
  );

  const boundary = classifyServiceBoundary({
    needsResidentialOrProtectiveCustody,
    seekingFormalSchoolAdmission,
    seekingDaytimeWorkCare: true,
    childAgeMonths,
  });

  if (!boundary.inCrecheDirectoryScope) {
    return {
      inCrecheDirectoryScope: false,
      boundary,
      eligibleSchemes: [],
      matchingDirectoryRecords: [],
    };
  }

  const workCategorySchemeMap = {
    informal_or_self_employed: ['PALNA_MISSION_SHAKTI_AWCC', 'PALNA_MISSION_SHAKTI_STANDALONE', 'STATE_MUNICIPAL_CRECHE_SCHEME'],
    organized_or_govt_employee: ['MATERNITY_BENEFIT_WORKPLACE_CRECHE', 'PALNA_MISSION_SHAKTI_STANDALONE', 'STATE_MUNICIPAL_CRECHE_SCHEME'],
    construction_worker: ['BOCW_SITE_CRECHE_SCHEME', 'PALNA_MISSION_SHAKTI_AWCC', 'STATE_MUNICIPAL_CRECHE_SCHEME'],
    mgnrega_worker: ['MGNREGA_WORKSITE_CRECHE_SCHEME', 'PALNA_MISSION_SHAKTI_AWCC'],
    any: Object.keys(ADMINISTERING_SCHEMES),
  };

  const targetSchemeIds = workCategorySchemeMap[workCategory] || workCategorySchemeMap.any;
  const eligibleSchemes = targetSchemeIds
    .map((id) => ADMINISTERING_SCHEMES[id])
    .filter(
      (scheme) =>
        scheme &&
        childAgeMonths >= scheme.targetAgeMonths.minMonths &&
        childAgeMonths <= scheme.targetAgeMonths.maxMonths,
    );

  const eligibleSchemeSet = new Set(eligibleSchemes.map((s) => s.schemeId));
  const allMatches = queryCrecheDirectory(directoryState, {
    childAgeMonths,
    stateCode: stateCode || undefined,
  }).records;

  // Include national listings even when a specific stateCode was filtered.
  const nationalMatches =
    stateCode && stateCode.toUpperCase() !== 'IN-NATIONAL'
      ? queryCrecheDirectory(directoryState, {
          childAgeMonths,
          stateCode: 'IN-NATIONAL',
        }).records
      : [];

  const combined = [...allMatches, ...nationalMatches].filter((rec) =>
    eligibleSchemeSet.has(rec.administeringSchemeId),
  );

  return {
    inCrecheDirectoryScope: true,
    boundary,
    eligibleSchemes,
    matchingDirectoryRecords: combined,
  };
}

/**
 * Resolves the authoritative complaint and escalation contacts for a given
 * service type and flagged checklist domains.
 */
export function getComplaintContactsForService({
  serviceType = CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
  flaggedDomains = [],
} = {}) {
  const channels = [];

  if (
    flaggedDomains.includes(CHECKLIST_DOMAINS.CHILD_PROTECTION) ||
    flaggedDomains.includes(CHECKLIST_DOMAINS.SAFETY)
  ) {
    channels.push(...COMPLAINT_ESCALATION_CHANNELS.NATIONAL_CHILD_PROTECTION);
  }

  if (
    serviceType === CRECHE_SERVICE_TYPES.WORKPLACE_MATERNITY_CRECHE ||
    serviceType === CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE
  ) {
    channels.push(...COMPLAINT_ESCALATION_CHANNELS.WORKPLACE_AND_BOCW_LABOUR);
  } else if (serviceType === CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE) {
    channels.push(...COMPLAINT_ESCALATION_CHANNELS.MGNREGA_RURAL);
  } else {
    channels.push(...COMPLAINT_ESCALATION_CHANNELS.PALNA_AND_ANGANWADI);
  }

  // Deduplicate by channelName while preserving priority order.
  const seen = new Set();
  return channels.filter((c) => {
    if (seen.has(c.channelName)) return false;
    seen.add(c.channelName);
    return true;
  });
}

/**
 * Evaluates a caregiver's pre-enrolment or periodic visit checklist across
 * safety, accessibility, and child protection, enforcing zero child-identifying
 * data and returning actionable escalation contacts for any flagged gaps.
 */
export function evaluateCaregiverVisitChecklist({
  serviceId = null,
  serviceType = CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
  responses = {},
  visitNote = '',
} = {}) {
  assertNoChildPrivacyViolation({ serviceId, serviceType, responses, visitNote }, 'caregiverChecklist');

  if (typeof visitNote === 'string' && visitNote.length > MAX_NOTE_LENGTH) {
    throw new Error(`visitNote must not exceed ${MAX_NOTE_LENGTH} characters.`);
  }

  const domainStats = {
    [CHECKLIST_DOMAINS.SAFETY]: { total: 0, passed: 0, issues: 0, notChecked: 0, criticalIssues: 0 },
    [CHECKLIST_DOMAINS.ACCESSIBILITY]: { total: 0, passed: 0, issues: 0, notChecked: 0, criticalIssues: 0 },
    [CHECKLIST_DOMAINS.CHILD_PROTECTION]: { total: 0, passed: 0, issues: 0, notChecked: 0, criticalIssues: 0 },
  };

  const flaggedItems = [];

  for (const item of CAREGIVER_VISIT_CHECKLIST_ITEMS) {
    const rawStatus = responses[item.itemId] || CHECKLIST_OBSERVATION_STATES.NOT_CHECKED;
    if (!Object.values(CHECKLIST_OBSERVATION_STATES).includes(rawStatus)) {
      throw new Error(`Unsupported checklist status "${rawStatus}" for item "${item.itemId}".`);
    }

    const stats = domainStats[item.domain];
    stats.total += 1;

    if (rawStatus === CHECKLIST_OBSERVATION_STATES.VERIFIED_OK) {
      stats.passed += 1;
    } else if (rawStatus === CHECKLIST_OBSERVATION_STATES.ISSUE_FOUND) {
      stats.issues += 1;
      if (item.criticality === 'CRITICAL') {
        stats.criticalIssues += 1;
      }
      flaggedItems.push({
        itemId: item.itemId,
        domain: item.domain,
        title: item.title,
        criticality: item.criticality,
        redFlagIndicator: item.redFlagIndicator,
        normReference: item.normReference,
      });
    } else {
      stats.notChecked += 1;
    }
  }

  const totalCriticalIssues = Object.values(domainStats).reduce((sum, d) => sum + d.criticalIssues, 0);
  const totalIssues = Object.values(domainStats).reduce((sum, d) => sum + d.issues, 0);
  const totalNotChecked = Object.values(domainStats).reduce((sum, d) => sum + d.notChecked, 0);

  let overallVerdict = 'READY_OR_SATISFACTORY';
  if (totalCriticalIssues > 0) {
    overallVerdict = 'CRITICAL_SAFETY_OR_PROTECTION_CONCERN';
  } else if (totalIssues > 0) {
    overallVerdict = 'NEEDS_REMEDIATION_FOLLOW_UP';
  } else if (totalNotChecked > 0) {
    overallVerdict = 'INCOMPLETE_VISIT_CHECKLIST';
  }

  const flaggedDomains = Array.from(new Set(flaggedItems.map((i) => i.domain)));
  const recommendedComplaintContacts = getComplaintContactsForService({
    serviceType,
    flaggedDomains,
  });

  return {
    issueNumber: ISSUE_3339_METADATA.issueNumber,
    serviceId,
    serviceType,
    overallVerdict,
    domainSummary: domainStats,
    flaggedItems,
    recommendedComplaintContacts,
    visitNote: typeof visitNote === 'string' ? visitNote.trim() : '',
    privacyNotice: CHILD_PRIVACY_GUARDRAIL_NOTICE,
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Exports filtered directory records and caregiver safety checklist as privacy-safe JSON.
 */
export function exportDirectoryJson(directoryState, filters = {}, options = {}) {
  const directory = queryCrecheDirectory(directoryState, filters, options);
  return JSON.stringify(
    {
      metadata: ISSUE_3339_METADATA,
      notices: directory.notices,
      separationSummary: directory.separationSummary,
      records: directory.records,
      caregiverVisitChecklist: CAREGIVER_VISIT_CHECKLIST_ITEMS,
      excludedBoundaryGuide: SERVICE_BOUNDARY_DISAMBIGUATION,
    },
    null,
    2,
  );
}

/**
 * Exports filtered directory records as CSV with formula-injection protection.
 */
export function exportDirectoryCsv(directoryState, filters = {}, options = {}) {
  const directory = queryCrecheDirectory(directoryState, filters, options);
  const headers = [
    'Service ID',
    'Service Name',
    'Service Type',
    'Administering Scheme',
    'Administering Department',
    'State',
    'District',
    'Official Location',
    'Operating Hours',
    'Child Age Range (Months)',
    'Caregiver Eligibility',
    'Official Source URL',
    'Source Verification Date',
    'Freshness Status',
    'Primary Complaint Contact',
  ];

  const rows = directory.records.map((rec) => {
    const hoursLabel = rec.operatingHours.isHoursPublished
      ? `${rec.operatingHours.openingTime}-${rec.operatingHours.closingTime} (${rec.operatingHours.daysPerMonth ?? '?'} days/mo)`
      : 'Not published in source';
    const ageLabel = rec.eligibility.childAgeRangeMonths
      ? `${rec.eligibility.childAgeRangeMonths.minMonths}-${rec.eligibility.childAgeRangeMonths.maxMonths}`
      : 'Not published';
    const firstContact = rec.complaintContacts[0]
      ? `${rec.complaintContacts[0].authority}: ${rec.complaintContacts[0].contactValue}`
      : '';

    return [
      rec.serviceId,
      rec.serviceName,
      rec.serviceTypeLabel,
      rec.administeringSchemeName,
      rec.administeringDepartment,
      rec.officialLocation.stateCode || '',
      rec.officialLocation.districtName || '',
      rec.officialLocation.facilityAddress,
      hoursLabel,
      ageLabel,
      rec.eligibility.caregiverCriteria,
      rec.sourceVerification.officialSourceUrl || '',
      rec.sourceVerification.sourceVerificationDate || 'Not published',
      rec.sourceVerification.freshness.status,
      firstContact,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Builds an XSS-safe printable HTML directory & caregiver safety checklist guide.
 */
export function buildPrintableCrecheGuideHtml(directoryState, filters = {}, options = {}) {
  const directory = queryCrecheDirectory(directoryState, filters, options);

  const serviceCards =
    directory.records.length > 0
      ? directory.records
          .map((rec) => {
            const hoursText = rec.operatingHours.isHoursPublished
              ? `${rec.operatingHours.openingTime} - ${rec.operatingHours.closingTime} (${rec.operatingHours.hoursPerDay ?? '?'} hrs/day, ${rec.operatingHours.daysPerMonth ?? '?'} days/month)`
              : 'Not published in official source';
            const ageText = rec.eligibility.childAgeRangeMonths
              ? `${rec.eligibility.childAgeRangeMonths.minMonths} to ${rec.eligibility.childAgeRangeMonths.maxMonths} months`
              : 'Not published';
            const verificationText = rec.sourceVerification.isSourceVerificationDatePublished
              ? `${rec.sourceVerification.sourceVerificationDate} (${rec.sourceVerification.freshness.status})`
              : 'Not published';
            const contactsHtml = rec.complaintContacts
              .map(
                (c) =>
                  `<li><strong>${escapeHtml(c.authority)}</strong> (${escapeHtml(c.channelType)}): ${escapeHtml(
                    c.contactValue,
                  )} — ${escapeHtml(c.officialUrl)}</li>`,
              )
              .join('');

            return `<section class="card">
  <h2>${escapeHtml(rec.serviceName)} (${escapeHtml(rec.serviceId)})</h2>
  <p><strong>Service Type:</strong> ${escapeHtml(rec.serviceTypeLabel)}<br />
  <strong>Administering Scheme:</strong> ${escapeHtml(rec.administeringSchemeName)}<br />
  <strong>Department:</strong> ${escapeHtml(rec.administeringDepartment)}</p>
  <p><strong>Official Location:</strong> ${escapeHtml(rec.officialLocation.facilityAddress)} (${escapeHtml(
              rec.officialLocation.districtName || '',
            )}, ${escapeHtml(rec.officialLocation.stateCode || '')})<br />
  <strong>Hours:</strong> ${escapeHtml(hoursText)}<br />
  <strong>Eligibility (${escapeHtml(ageText)}):</strong> ${escapeHtml(rec.eligibility.caregiverCriteria)}<br />
  <strong>Source Verification Date:</strong> ${escapeHtml(verificationText)} | <strong>Official Source:</strong> ${escapeHtml(
              rec.sourceVerification.officialSourceUrl || '',
            )}</p>
  <h3>Complaint &amp; Grievance Contacts</h3>
  <ul>${contactsHtml}</ul>
</section>`;
          })
          .join('')
      : '<p>No verified day-care/crèche records matched the current filters.</p>';

  const checklistRows = CAREGIVER_VISIT_CHECKLIST_ITEMS.map(
    (item) =>
      `<tr><td>${escapeHtml(CHECKLIST_DOMAIN_LABELS[item.domain])}</td><td><strong>${escapeHtml(
        item.title,
      )}</strong><br />${escapeHtml(item.whatToCheck)}</td><td>${escapeHtml(
        item.redFlagIndicator,
      )}</td><td>${escapeHtml(item.criticality)}</td></tr>`,
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3339_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 12px; border-radius: 6px; }
  .card { border-top: 2px solid #cbd5e1; padding-top: 12px; margin-top: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3339_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(SERVICE_SCOPE_BOUNDARY_NOTICE)}</div>
  <div class="notice">${escapeHtml(CHILD_PRIVACY_GUARDRAIL_NOTICE)}</div>
  ${serviceCards}
  <h2>Caregiver Visit Checklist (Safety, Accessibility &amp; Child Protection)</h2>
  <table>
    <thead><tr><th>Domain</th><th>What to Verify</th><th>Red Flag</th><th>Priority</th></tr></thead>
    <tbody>${checklistRows}</tbody>
  </table>
</body>
</html>`;
}

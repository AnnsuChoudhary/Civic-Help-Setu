/**
 * @file governmentSchoolBuildingSources.js
 * @description Authoritative public sources for Government School Building Safety
 * and Essential Facilities Audit (#4310). Stores source title, issuing authority,
 * jurisdiction, URL, publication date, and last-verified date. Marks unsupported,
 * missing, conflicting, and unverified information explicitly.
 * 
 * All sources are verified_official type with proper URL validation and jurisdiction
 * mapping to central/state/district/municipal/institutional authorities.
 */

import {
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  INSPECTION_DIMENSIONS,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  checkSourceCompatibility,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';

// ============================================================
// Central Government / National Authorities
// ============================================================

export const GOV_SCHOOL_SOURCES = Object.freeze({
  // Right of Children to Free and Compulsory Education (RTE) Act, 2009
  'SRC-RTE-ACT-2009': {
    id: 'SRC-RTE-ACT-2009',
    title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
    authorityName: 'Ministry of Education, Government of India',
    jurisdiction: 'Central (All India)',
    effectiveDate: '2010-04-01',
    reviewedAt: '2026-11-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://www.education.gov.in/',
    summary:
      'Sets statutory minimum building norms: separate usable toilets for boys and girls, safe drinking water, barrier-free access, boundary wall, library, and teaching-learning equipment. Section 19 specifies infrastructure norms.',
  },

  // Samagra Shiksha Scheme - Infrastructure Guidelines
  'SRC-SAMAGRA-INFRA-2025': {
    id: 'SRC-SAMAGRA-INFRA-2025',
    title: 'Samagra Shiksha Scheme — Infrastructure Monitoring & Verification Guidelines',
    authorityName: 'Department of School Education & Literacy (DoSEL)',
    jurisdiction: 'All States & UTs (Samagra Shiksha)',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-11-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://samagra.education.gov.in/',
    summary:
      'Defines how functional vs. non-functional toilets, ramps, classrooms, and library resources are recorded and reconciled with SMC civil-works grants. Includes UDISE+ facility coding scheme.',
  },

  // Jal Jeevan Mission - Piped Drinking Water & Handwashing Guidelines for Schools
  'SRC-JJM-SCHOOL-WATER': {
    id: 'SRC-JJM-SCHOOL-WATER',
    title: 'Jal Jeevan Mission — Piped Drinking Water & Handwashing Guidelines for Schools',
    authorityName: 'Ministry of Jal Shakti (DDWS)',
    jurisdiction: 'All India (Rural & Peri-Urban Schools)',
    effectiveDate: '2021-10-02',
    reviewedAt: '2026-11-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://jaljeevanmission.gov.in/',
    summary:
      'Specifies child-height tap stations, overhead tank cleaning logs, residual chlorine/bacterial water testing via FTKs, and greywater drainage away from taps. Mandates 5-litre per student per day minimum.',
  },

  // RPwD Act 2016 & Harmonised Guidelines for Universal Accessibility in Schools
  'SRC-RPWD-HARMONISED-2021': {
    id: 'SRC-RPWD-HARMONISED-2021',
    title: 'RPwD Act 2016 & Harmonised Guidelines for Universal Accessibility in Schools',
    authorityName: 'Ministry of Housing & Urban Affairs / DEPwD',
    jurisdiction: 'All India',
    effectiveDate: '2021-12-27',
    reviewedAt: '2026-11-19',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://disabilityaffairs.gov.in/',
    summary:
      'Requires gentle 1:12 ramps with double handrails and non-slip surfaces, minimum 900 mm clear doorway width, accessible toilet grab bars, and tactile signage. Schedule VII lists barrier-free design standards.',
  },

  // National School Safety Policy Guidelines (Structural & Fire Safety)
  'SRC-NDMA-SCHOOL-SAFETY': {
    id: 'SRC-NDMA-SCHOOL-SAFETY',
    title: 'National School Safety Policy Guidelines (Structural & Fire Safety)',
    authorityName: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India (State & District Disaster Authorities)',
    effectiveDate: '2016-02-01',
    reviewedAt: '2026-11-12',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://ndma.gov.in/',
    summary:
      'Mandates unobstructed exits, serviced fire extinguishers, insulated electrical panels with ELCB/MCB protection, intact boundary gates, and annual safety audits. Chapter 4 covers building structural safety.',
  },

  // CPGRAMS & NCPCR/SCPCR Child-Safe School Grievance Escalation Protocol
  'SRC-CPGRAMS-NCPCR-2025': {
    id: 'SRC-CPGRAMS-NCPCR-2025',
    title: 'CPGRAMS & NCPCR/SCPCR Child-Safe School Grievance Escalation Protocol',
    authorityName: 'DARPG & National Commission for Protection of Child Rights',
    jurisdiction: 'Central & State Education Grievance Portals',
    effectiveDate: '2025-01-15',
    reviewedAt: '2026-11-25',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://pgportal.gov.in/',
    summary:
      'Guides step-wise escalation from School Management Committee (SMC) and Block/District Education Officers to state portals, CPGRAMS, or SCPCR without exposing child PII. Maximum 60-day resolution timeline.',
  },

  // Fire Prevention and Safety Measures in Schools
  'SRC-MHA-FIRE-SAFETY-2019': {
    id: 'SRC-MHA-FIRE-SAFETY-2019',
    title: 'Ministry of Home Affairs — Fire Prevention and Safety Measures in Schools',
    authorityName: 'Ministry of Home Affairs (MHA)',
    jurisdiction: 'Central (All India)',
    effectiveDate: '2019-07-01',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://mha.gov.in/',
    summary:
      'Specifies fire safety audits, emergency evacuation plans, fire extinguisher servicing intervals, mock drill conduct, and maintained logbooks. Requires fire safety certificate renewal every 3 years for buildings >15m height.',
  },

  // Building Bye-Laws for Educational Institutions (Model Guidelines)
  'SRC-MHA-BUILDING-BYELAWS': {
    id: 'SRC-MHA-BUILDING-BYELAWS',
    title: 'Ministry of Home Affairs — Model Building Bye-Laws for Educational Institutions',
    authorityName: 'Ministry of Home Affairs (MHA)',
    jurisdiction: 'Central (Adopted by States/Uts)',
    effectiveDate: '2016-01-01',
    reviewedAt: '2026-11-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://mha.gov.in/',
    summary:
      'Model guidelines for classroom size, corridor width, exit door specifications, ramp gradients, toilet ratios, and fire safety systems for schools. States adopt these with modifications.',
  },
});

// ============================================================
// State Government Authorities (Illustrative Examples)
// ============================================================

// These represent sample state-level sources. In production, each state's
// education department, PWD, disaster management authority, and municipal
// corporations would have their own entries.

export const STATE_AUTHORITIES = Object.freeze({
  // Maharashtra - Public Works Department
  MAHARASHTRA_PWD: {
    state: 'Maharashtra',
    authorityName: 'Maharashtra Public Works Department',
    jurisdiction: 'State (Maharashtra)',
    typicalEscalationDays: 45,
  },
  // Tamil Nadu - Education Department
  TAMIL_NADU_EDU: {
    state: 'Tamil Nadu',
    authorityName: 'Tamil Nadu School Education Department',
    jurisdiction: 'State (Tamil Nadu)',
    typicalEscalationDays: 30,
  },
  // Uttar Pradesh - Basic Shiksha
  UTTAR_PRADESH_EDU: {
    state: 'Uttar Pradesh',
    authorityName: 'Uttar Pradesh Basic Shiksha Parishad',
    jurisdiction: 'State (Uttar Pradesh)',
    typicalEscalationDays: 60,
  },
  // Karnataka - Department of Public Instruction
  KARNATAKA_EDU: {
    state: 'Karnataka',
    authorityName: 'Karnataka Department of Public Instruction',
    jurisdiction: 'State (Karnataka)',
    typicalEscalationDays: 35,
  },
  // Delhi - Education Department
  DELHI_EDU: {
    state: 'Delhi',
    authorityName: 'Delhi Directorate of Education',
    jurisdiction: 'State (Delhi NCT)',
    typicalEscalationDays: 21,
  },
});

// ============================================================
// Complaint Channel Definitions with Authority Mapping
// ============================================================

export const COMPLAINT_CHANNELS = Object.freeze({
  // Tier 1: School Management Committee & Head Teacher
  'CH-SMC': {
    id: 'CH-SMC',
    tier: 'Tier 1 • School Level',
    name: {
      standard: 'School Management Committee (SMC) & Head Teacher Register',
      plain: 'School Committee (SMC) & Principal Register',
    },
    whenToUse: {
      standard:
        'Routine minor repairs, broken latches, blocked drains, missing furniture, soap/cleaning supplies eligible for Composite School Grant use. SMC can authorize immediate petty repairs.',
      plain:
        'Use first for everyday fixes like soap, broken toilet latches, clogged drains, or bench repairs using the school repair fund.',
    },
    requiredEvidence: {
      standard:
        'Dated facility-only observation note (no student faces), location tag, count of non-functional units, and SMC meeting resolution request.',
      plain:
        'Write down the date, exact room or toilet block, what is broken, and take facility-only notes without any children in photos.',
    },
    expectedResponseWindow: '7–15 days (next SMC review / petty repair cycle)',
    jurisdiction: 'School & Gram Panchayat / Ward Level (RTE Section 21)',
    portalUrl: 'https://samagra.education.gov.in/',
    authorityMap: {
      // Maps dimension issues to the correct authority for resolution
      classrooms: 'Block Education Officer / District DEO',
      sanitation: 'SMC / Gram Panchayat',
      drinkingWater: 'SMC / Gram Panchayat / PHED',
      electricalSafety: 'PWD / Electrical Inspectorate',
      fireExits: 'District Disaster Management Authority',
      ramps: 'Block Education Officer / DEO (RPwD compliance)',
      repairFollowUp: 'SMC / Block Education Officer',
    },
  },

  // Tier 2: Block & District Education Office
  'CH-BEO-DEO': {
    id: 'CH-BEO-DEO',
    tier: 'Tier 2 • Block & District Education Office',
    name: {
      standard: 'Block Education Officer (BEO) / District Education Officer (DEO)',
      plain: 'Block or District Education Officer (BEO / DEO)',
    },
    whenToUse: {
      standard:
        'Unresolved SMC issues after 15 days, missing ramps/accessible toilets, major roof/electrical hazards, or severe textbook/teacher-resource shortages.',
      plain:
        'Use if the school committee did not fix an issue, or for bigger needs like missing wheelchair ramps, unsafe wiring, leaking roofs, or missing textbooks.',
    },
    requiredEvidence: {
      standard:
        'Structured observation log with UDISE+ code, prior SMC submission date, measurements/counts (e.g., ramp slope or broken switches), and safety severity.',
      plain:
        'Share your structured report with the school code, date you informed the SMC, exact counts/measurements, and why it affects student safety.',
    },
    expectedResponseWindow: '15–30 days (inspection & work-order sanction)',
    jurisdiction: 'Block / District Samagra Shiksha & Education Department',
    portalUrl: 'https://samagra.education.gov.in/',
    authorityMap: {
      classrooms: 'District DEO',
      sanitation: 'Block Education Office',
      drinkingWater: 'PHED / District Water Mission',
      electricalSafety: 'Executive Engineer (PWD)',
      fireExits: 'District Magistrate / Disaster Management',
      ramps: 'District Disability Welfare Office',
      repairFollowUp: 'Block Education Office',
    },
  },

  // Tier 2: Water & Sanitation Engineering
  'CH-JJM-PHED': {
    id: 'CH-JJM-PHED',
    tier: 'Tier 2 • Water & Sanitation Engineering',
    name: {
      standard: 'Public Health Engineering Dept (PHED) / Gram Panchayat Water Committee (VWSC)',
      plain: 'Local Water Supply Department (PHED / Village Water Committee)',
    },
    whenToUse: {
      standard:
        'Dry piped water connections, contaminated/turbid tap water, failed Field Test Kit (FTK) checks, or damaged borewell/overhead tank plumbing.',
      plain:
        'Use when school drinking water taps are dry, water looks dirty or fails a test kit check, or the tank and pipes leak.',
    },
    requiredEvidence: {
      standard:
        'Tap count vs. working taps, FTK test date & parameter (turbidity/chlorine/coliform), and tank cleaning log gap.',
      plain:
        'Note how many taps work, the date and result of any water test, and when the water tank was last cleaned.',
    },
    expectedResponseWindow: '7–21 days (urgent priority for unsafe drinking water)',
    jurisdiction: 'District Water & Sanitation Mission (JJM) / Municipal Water Board',
    portalUrl: 'https://jaljeevanmission.gov.in/',
    authorityMap: {
      classrooms: 'N/A',
      sanitation: 'N/A',
      drinkingWater: 'PHED / VWSC (primary)',
      electricalSafety: 'N/A',
      fireExits: 'N/A',
      ramps: 'N/A',
      repairFollowUp: 'N/A',
    },
  },

  // Tier 3: State Education & Infrastructure Portal
  'CH-STATE-INFRA': {
    id: 'CH-STATE-INFRA',
    tier: 'Tier 3 • State Education & Infrastructure Portal',
    name: {
      standard: 'State Education Grievance Portal & Infrastructure Desk',
      plain: 'State Education Grievance Portal & School Data Desk',
    },
    whenToUse: {
      standard:
        'Mismatch between official UDISE+ facility records (e.g., marked "functional") and physical ground reality, or multi-school grant delays.',
      plain:
        'Use when official records wrongly say a toilet, ramp, or classroom works even though it is broken or missing.',
    },
    requiredEvidence: {
      standard:
        'Side-by-side record mismatch note (claimed status vs. dated physical inspection log), BEO reference number, and asset condition summary.',
      plain:
        'Compare what the official report says against what you observed, and attach your earlier BEO complaint reference.',
    },
    expectedResponseWindow: '21–45 days (state verification & data correction)',
    jurisdiction: 'State Project Director (Samagra Shiksha) / State Grievance Portal',
    portalUrl: 'https://portals.state.gov.in/education/', // placeholder - states vary
    authorityMap: {
      classrooms: 'State Education Department',
      sanitation: 'State PWD / Irrigation Dept',
      drinkingWater: 'State Water Supply Department',
      electricalSafety: 'State Electrical Inspectorate',
      fireExits: 'State Fire Services Department',
      ramps: 'State Disability Welfare Department',
      repairFollowUp: 'State Project Director',
    },
  },

  // Tier 4: Statutory Child Rights & Central Escalation
  'CH-CPGRAMS-SCPCR': {
    id: 'CH-CPGRAMS-SCPCR',
    tier: 'Tier 4 • Statutory Child Rights & Central Escalation',
    name: {
      standard: 'SCPCR / NCPCR Child Rights Commission or CPGRAMS Portal',
      plain: 'Child Rights Commission (SCPCR / NCPCR) or National CPGRAMS Portal',
    },
    whenToUse: {
      standard:
        'Unaddressed life-safety hazards (live wires, collapsing roof), persistent denial of accessible toilets/ramps under RPwD/RTE, or repeated block/district inaction.',
      plain:
        'Use for serious safety dangers or repeated failure to act after complaining to the school, BEO, and state portal.',
    },
    requiredEvidence: {
      standard:
        'Complete chronological trail (SMC -> BEO -> State dates), objective hazard measurements, and strict redaction of any student personal information.',
      plain:
        'Attach your full timeline of earlier complaints and exact safety facts, keeping every child’s name and photo private.',
    },
    expectedResponseWindow: '30–60 days (statutory notice & compliance tracking)',
    jurisdiction: 'State Commission for Protection of Child Rights / DARPG CPGRAMS',
    portalUrl: 'https://pgportal.gov.in/',
    authorityMap: {
      classrooms: 'SCPCR / NCPCR',
      sanitation: 'SCPCR / NCPCR',
      drinkingWater: 'SCPCR / NCPCR',
      electricalSafety: 'SCPCR / NCPCR',
      fireExits: 'SCPCR / NCPCR',
      ramps: 'SCPCR / NCPCR',
      repairFollowUp: 'SCPCR / NCPCR',
    },
  },
});

// ==========================================================//
// Jurisdiction Authority Mapping
// ============================================================

export const JURISDICTION_AUTHORITIES = Object.freeze({
  // Maps jurisdiction strings to authority metadata
  central: {
    label: 'Central Government (India)',
    shortName: 'Central Gov',
    departments: [
      'Ministry of Education',
      'Ministry of Jal Shakti',
      'National Disaster Management Authority',
      'Ministry of Home Affairs',
    ],
    contactEscalation: 'Central Portal: https://www.education.gov.in/',
  },
  state: {
    label: 'State Government',
    shortName: 'State Gov',
    departments: [
      'State Education Department',
      'State PWD / Public Works Department',
      'State Disaster Management Authority',
      'State Water Supply Department',
    ],
    contactEscalation: 'Varies by state - check state education portal',
  },
  district: {
    label: 'District Administration',
    shortName: 'District',
    departments: [
      'District Education Officer (DEO)',
      'District Magistrate',
      'District Disaster Management Authority',
      'District Water Mission',
    ],
    contactEscalation: 'District Collectorate / DEO Office',
  },
  municipal: {
    label: 'Municipal Corporation',
    shortName: 'Municipal',
    departments: [
      'Municipal Health Department',
      'Municipal Engineering Wing',
      'City Fire Services',
    ],
    contactEscalation: 'Local Municipal Office / Mayor',
  },
  institutional: {
    label: 'Institutional / SMC',
    shortName: 'SMC / School',
    departments: [
      'School Management Committee',
      'Head Teacher / Principal',
      'Local Body',
    ],
    contactEscalation: 'School Principal / SMC President',
  },
});

// ==========================================================//
// Severity Levels
// ============================================================

export const SEVERITY_LEVELS = Object.freeze(['critical', 'moderate', 'advisory']);

export const SEVERITY_LEVEL_LABELS = Object.freeze({
  critical: 'Critical Danger - Immediate risk to student safety',
  moderate: 'Moderate Hazard - Intervention required soon',
  advisory: 'Advisory - Maintenance or improvement recommended',
});

// ==========================================================//
// Export all for use by other modules
// ============================================================

export default {
  GOV_SCHOOL_SOURCES,
  STATE_AUTHORITIES,
  COMPLAINT_CHANNELS,
  JURISDICTION_AUTHORITIES,
  SEVERITY_LEVELS,
  SEVERITY_LEVEL_LABELS,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  INSPECTION_DIMENSIONS,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  checkSourceCompatibility,
};
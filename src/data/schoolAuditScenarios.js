/**
 * @file schoolAuditScenarios.js
 * @description Synthetic, child-safe school infrastructure inspection scenarios, dated official
 * policy references, complaint channel definitions, and 5-stage branching levels for the
 * School Infrastructure Audit Quest (#3541).
 */

import {
  QUEST_MODES,
  SCHOOL_AUDIT_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './schoolAuditSchema.js';

export const SCHOOL_AUDIT_DATA_VERSION = '2026.12.1';

export const SCHOOL_AUDIT_SOURCES = Object.freeze({
  'SRC-RTE-NORMS-2009': {
    id: 'SRC-RTE-NORMS-2009',
    title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009 — Schedule Norms',
    authorityName: 'Ministry of Education, Government of India',
    jurisdiction: 'All India (Central Statutory Norms)',
    effectiveDate: '2010-04-01',
    reviewedAt: '2026-10-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://dsel.education.gov.in/rte',
    summary:
      'Sets statutory minimum building norms: separate usable toilets for boys and girls, safe drinking water, barrier-free access, boundary wall, library, and teaching-learning equipment.',
  },
  'SRC-SAMAGRA-UDISE-2025': {
    id: 'SRC-SAMAGRA-UDISE-2025',
    title: 'Samagra Shiksha Infrastructure & UDISE+ Facility Verification Manual',
    authorityName: 'Department of School Education & Literacy (DoSEL)',
    jurisdiction: 'All States & UTs (Samagra Shiksha)',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://samagra.education.gov.in/',
    summary:
      'Defines how functional vs. non-functional toilets, ramps, classrooms, and library resources are recorded and reconciled with SMC civil-works grants.',
  },
  'SRC-JJM-SCHOOL-WATER': {
    id: 'SRC-JJM-SCHOOL-WATER',
    title: 'Jal Jeevan Mission — Piped Drinking Water & Handwashing Guidelines for Schools',
    authorityName: 'Ministry of Jal Shakti (DDWS)',
    jurisdiction: 'All India (Rural & Peri-Urban Schools)',
    effectiveDate: '2021-10-02',
    reviewedAt: '2026-09-28',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://jaljeevanmission.gov.in/',
    summary:
      'Specifies child-height tap stations, overhead tank cleaning logs, residual chlorine/bacterial water testing via FTKs, and greywater drainage away from taps.',
  },
  'SRC-RPWD-HARMONISED-2021': {
    id: 'SRC-RPWD-HARMONISED-2021',
    title: 'RPwD Act 2016 & Harmonised Guidelines for Universal Accessibility in Schools',
    authorityName: 'Ministry of Housing & Urban Affairs / DEPwD',
    jurisdiction: 'All India',
    effectiveDate: '2021-12-27',
    reviewedAt: '2026-10-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://disabilityaffairs.gov.in/',
    summary:
      'Requires gentle 1:12 ramps with double handrails and non-slip surfaces, minimum 900 mm clear doorway width, accessible toilet grab bars, and tactile signage.',
  },
  'SRC-NDMA-SCHOOL-SAFETY': {
    id: 'SRC-NDMA-SCHOOL-SAFETY',
    title: 'National School Safety Policy Guidelines (Structural & Fire Safety)',
    authorityName: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India (State & District Disaster Authorities)',
    effectiveDate: '2016-02-01',
    reviewedAt: '2026-10-12',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://ndma.gov.in/',
    summary:
      'Mandates unobstructed exits, serviced fire extinguishers, insulated electrical panels with ELCB/MCB protection, intact boundary gates, and annual safety audits.',
  },
  'SRC-CPGRAMS-NCPCR-2025': {
    id: 'SRC-CPGRAMS-NCPCR-2025',
    title: 'CPGRAMS & NCPCR/SCPCR Child-Safe School Grievance Escalation Protocol',
    authorityName: 'DARPG & National Commission for Protection of Child Rights',
    jurisdiction: 'Central & State Education Grievance Portals',
    effectiveDate: '2025-01-15',
    reviewedAt: '2026-11-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://pgportal.gov.in/',
    summary:
      'Guides step-wise escalation from School Management Committee (SMC) and Block/District Education Officers to state portals, CPGRAMS, or SCPCR without exposing child PII.',
  },
  'SRC-STATE-CIRCULAR-2023-STALE': {
    id: 'SRC-STATE-CIRCULAR-2023-STALE',
    title: 'Illustrative State Composite School Grant Maintenance Circular (2023)',
    authorityName: 'State Directorate of School Education (Illustrative Reference)',
    jurisdiction: 'State Education Department (Sample Review)',
    effectiveDate: '2023-04-01',
    reviewedAt: '2024-03-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://education.gov.in/',
    summary:
      'Older annual maintenance circular retained for context; exceeds the 180-day freshness window and must be re-verified against current-year state grant norms.',
  },
  'SRC-UNVERIFIED-SOCIAL-CHECKLIST': {
    id: 'SRC-UNVERIFIED-SOCIAL-CHECKLIST',
    title: 'Unverified Community Chat Forward — "Instant School Fine & Suspension Template"',
    authorityName: 'Unverified Community Forward (Not Official)',
    jurisdiction: 'Unverified / No Official Jurisdiction',
    effectiveDate: '2026-08-01',
    reviewedAt: '2026-08-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    official: false,
    url: '',
    summary:
      'Flagged unverified forward claiming citizens can post student photos online and demand instant staff suspension. Violates child safety and official grievance procedure.',
  },

  'SRC-ELECTRICAL-SAFETY-CBSE-2024': {
    id: 'SRC-ELECTRICAL-SAFETY-CBSE-2024',
    title: 'CBSE Guidelines on Electrical Safety in Schools (2024)',
    authorityName: 'Central Board of Secondary Education (CBSE)',
    jurisdiction: 'All India (CBSE-affiliated schools)',
    effectiveDate: '2024-04-01',
    reviewedAt: '2026-10-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://cbseacademic.nic.in/electrical-safety',
    summary:
      'Mandates main switchboard isolation, MCB/ELCB protection for all circuits, child-inaccessible wiring, periodic electrical inspector certification, and no exposed conductors in classroom or play areas.',
  },
  'SRC-ELECTRICAL-SAFETY-NDMA-2023': {
    id: 'SRC-ELECTRICAL-SAFETY-NDMA-2023',
    title: 'NDMA Electrical Safety Protocols for Educational Buildings (2023)',
    authorityName: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India (State & District Disaster Authorities)',
    effectiveDate: '2023-07-15',
    reviewedAt: '2026-09-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://ndma.gov.in/electrical-safety',
    summary:
      'Requires regular insulation resistance testing, earthling verification, load balancing for school panels, and emergency shut-off switch accessibility.',
  },
  'SRC-FIRE-SAFETY-NDMA-2016': {
    id: 'SRC-FIRE-SAFETY-NDMA-2016',
    title: 'National School Safety Policy — Fire Exits & Evacuation Guidelines',
    authorityName: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India (State & District Disaster Authorities)',
    effectiveDate: '2016-02-01',
    reviewedAt: '2026-10-12',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://ndma.gov.in/fire-safety',
    summary:
      'Mandates unobstructed emergency exits, two exit routes per classroom block, clearly marked fire exit signage, functional fire extinguishers at 15m intervals, and quarterly evacuation drill conduct.',
  },
  'SRC-FIRE-SAFETY-STATE-2022': {
    id: 'SRC-FIRE-SAFETY-STATE-2022',
    title: 'State Fire Department Annual Inspection Checklist for Schools (2022)',
    authorityName: 'State Directorate of Fire Services',
    jurisdiction: 'Respective State Jurisdictions',
    effectiveDate: '2022-04-01',
    reviewedAt: '2024-06-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://statedfire.gov.in/school-inspection',
    summary:
      'Annual physical inspection of fire extinguishers, hydrant functionality, exit path clearance, electrical panel accessibility, and ramp compliance with accessibility norms.',
  },
});

export const SCHOOL_AUDIT_COMPLAINT_CHANNELS = Object.freeze({
  'CH-ELECTRICAL-SAFETY': {
    id: 'CH-ELECTRICAL-SAFETY',
    tier: 'Tier 2 • Electrical & Public Works',
    name: {
      standard: 'Electrical Inspector / Public Works Department',
      plain: 'Electrical Inspector / Public Works Dept',
      i18nKey: 'schoolAudit.channel.electrical.name',
    },
    whenToUse: {
      standard:
        'Exposed wiring, sparking fixtures, overloaded panels, absent MCB/ELCB, or any electrical hazard endangering students or staff.',
      plain:
        'Use for exposed wires, sparking, overloaded panels, missing circuit breakers, or any electrical danger in school areas.',
      i18nKey: 'schoolAudit.channel.electrical.when',
    },
    requiredEvidence: {
      standard:
        'Dated observation note with exact location, description of hazard, count of affected fixtures, and prior SMC notice date.',
      plain:
        'Write down the date, exact location of the electrical issue, what you observed, and tell the SMC if you already reported it.',
      i18nKey: 'schoolAudit.channel.electrical.evidence',
    },
    expectedResponseWindow: '7–15 days (inspection & rectification)',
    jurisdiction: 'District Electrical Inspector / Public Works / State Power Dept',
    portalUrl: 'https://power.gov.in/',
  },
  'CH-FIRE-SAFETY': {
    id: 'CH-FIRE-SAFETY',
    tier: 'Tier 3 • Fire & Disaster Authority',
    name: {
      standard: 'Chief Fire Officer / District Fire Department',
      plain: 'Chief Fire Officer / District Fire Dept',
      i18nKey: 'schoolAudit.channel.fire.name',
    },
    whenToUse: {
      standard:
        'Blocked fire exits, missing fire extinguishers, inadequate evacuation routes, or non-functional fire safety equipment.',
      plain:
        'Use when exits are blocked, fire extinguishers are missing or empty, evacuation paths are unclear, or fire equipment is not working.',
      i18nKey: 'schoolAudit.channel.fire.when',
    },
    requiredEvidence: {
      standard:
        'Dated observation note with exact location, description of hazard, count of missing/non-functional items, and prior BEO/SMC notice dates.',
      plain:
        'Write down the date, exactly what is missing or broken regarding fire safety, how many, and whether you told the school or BEO already.',
      i18nKey: 'schoolAudit.channel.fire.evidence',
    },
    expectedResponseWindow: '15–30 days (inspection & compliance)',
    jurisdiction: 'State Fire Department / District Disaster Authority',
    portalUrl: 'https://ndma.gov.in/',
  },
  'CH-SMC': {
    id: 'CH-SMC',
    tier: 'Tier 1 • School Level',
    name: {
      standard: 'School Management Committee (SMC) & Head Teacher Register',
      plain: 'School Committee (SMC) & Principal Register',
      i18nKey: 'schoolAudit.channel.smc.name',
    },
    whenToUse: {
      standard:
        'Routine minor repairs, soap/cleaning supplies, broken latches, blocked drains, or minor classroom furniture issues eligible for Composite School Grant use.',
      plain:
        'Use first for everyday fixes like soap, broken toilet latches, clogged drains, or bench repairs using the school repair fund.',
      i18nKey: 'schoolAudit.channel.smc.when',
    },
    requiredEvidence: {
      standard:
        'Dated facility-only observation note (no student faces), location tag, count of non-functional units, and SMC meeting resolution request.',
      plain:
        'Write down the date, exact room or toilet block, what is broken, and take facility-only notes without any children in photos.',
      i18nKey: 'schoolAudit.channel.smc.evidence',
    },
    expectedResponseWindow: '7–15 days (next SMC review / petty repair cycle)',
    jurisdiction: 'School & Gram Panchayat / Ward Level (RTE Section 21)',
    portalUrl: 'https://samagra.education.gov.in/',
  },
  'CH-BEO-DEO': {
    id: 'CH-BEO-DEO',
    tier: 'Tier 2 • Block & District Education Office',
    name: {
      standard: 'Block Education Officer (BEO) / District Education Officer (DEO)',
      plain: 'Block or District Education Officer (BEO / DEO)',
      i18nKey: 'schoolAudit.channel.beo.name',
    },
    whenToUse: {
      standard:
        'Unresolved SMC issues after 15 days, missing ramps/accessible toilets, major roof/electrical hazards, or severe textbook/teacher-resource shortages.',
      plain:
        'Use if the school committee did not fix an issue, or for bigger needs like missing wheelchair ramps, unsafe wiring, leaking roofs, or missing textbooks.',
      i18nKey: 'schoolAudit.channel.beo.when',
    },
    requiredEvidence: {
      standard:
        'Structured observation log with UDISE+ code, prior SMC submission date, measurements/counts (e.g., ramp slope or broken switches), and safety severity.',
      plain:
        'Share your structured report with the school code, date you informed the SMC, exact counts/measurements, and why it affects student safety.',
      i18nKey: 'schoolAudit.channel.beo.evidence',
    },
    expectedResponseWindow: '15–30 days (inspection & work-order sanction)',
    jurisdiction: 'Block / District Samagra Shiksha & Education Department',
    portalUrl: 'https://samagra.education.gov.in/',
  },
  'CH-JJM-PHED': {
    id: 'CH-JJM-PHED',
    tier: 'Tier 2 • Water & Sanitation Engineering',
    name: {
      standard: 'Public Health Engineering Dept (PHED) / Gram Panchayat Water Committee (VWSC)',
      plain: 'Local Water Supply Department (PHED / Village Water Committee)',
      i18nKey: 'schoolAudit.channel.jjm.name',
    },
    whenToUse: {
      standard:
        'Dry piped water connections, contaminated/turbid tap water, failed Field Test Kit (FTK) checks, or damaged borewell/overhead tank plumbing.',
      plain:
        'Use when school drinking water taps are dry, water looks dirty or fails a test kit check, or the tank and pipes leak.',
      i18nKey: 'schoolAudit.channel.jjm.when',
    },
    requiredEvidence: {
      standard:
        'Tap count vs. working taps, FTK test date & parameter (turbidity/chlorine/coliform), and tank cleaning log gap.',
      plain:
        'Note how many taps work, the date and result of any water test, and when the water tank was last cleaned.',
      i18nKey: 'schoolAudit.channel.jjm.evidence',
    },
    expectedResponseWindow: '7–21 days (urgent priority for unsafe drinking water)',
    jurisdiction: 'District Water & Sanitation Mission (JJM) / Municipal Water Board',
    portalUrl: 'https://jaljeevanmission.gov.in/',
  },
  'CH-SAMAGRA-UDISE': {
    id: 'CH-SAMAGRA-UDISE',
    tier: 'Tier 3 • State Education & Infrastructure Portal',
    name: {
      standard: 'State Education Grievance Portal & Samagra Shiksha / UDISE+ Verification Desk',
      plain: 'State Education Grievance Portal & School Data Verification Desk',
      i18nKey: 'schoolAudit.channel.samagra.name',
    },
    whenToUse: {
      standard:
        'Mismatch between official UDISE+ facility records (e.g., marked "functional") and physical ground reality, or multi-school grant delays.',
      plain:
        'Use when official records wrongly say a toilet, ramp, or classroom works even though it is broken or missing.',
      i18nKey: 'schoolAudit.channel.samagra.when',
    },
    requiredEvidence: {
      standard:
        'Side-by-side record mismatch note (claimed status vs. dated physical inspection log), BEO reference number, and asset condition summary.',
      plain:
        'Compare what the official report says against what you observed, and attach your earlier BEO complaint reference.',
      i18nKey: 'schoolAudit.channel.samagra.evidence',
    },
    expectedResponseWindow: '21–45 days (state verification & data correction)',
    jurisdiction: 'State Project Director (Samagra Shiksha) / State Grievance Portal',
    portalUrl: 'https://samagra.education.gov.in/',
  },
  'CH-CPGRAMS-SCPCR': {
    id: 'CH-CPGRAMS-SCPCR',
    tier: 'Tier 4 • Statutory Child Rights & Central Escalation',
    name: {
      standard: 'SCPCR / NCPCR Child Rights Commission or CPGRAMS Portal',
      plain: 'Child Rights Commission (SCPCR / NCPCR) or National CPGRAMS Portal',
      i18nKey: 'schoolAudit.channel.cpgrams.name',
    },
    whenToUse: {
      standard:
        'Unaddressed life-safety hazards (live wires, collapsing roof), persistent denial of accessible toilets/ramps under RPwD/RTE, or repeated block/district inaction.',
      plain:
        'Use for serious safety dangers or repeated failure to act after complaining to the school, BEO, and state portal.',
      i18nKey: 'schoolAudit.channel.cpgrams.when',
    },
    requiredEvidence: {
      standard:
        'Complete chronological trail (SMC -> BEO -> State dates), objective hazard measurements, and strict redaction of any student personal information.',
      plain:
        'Attach your full timeline of earlier complaints and exact safety facts, keeping every child’s name and photo private.',
      i18nKey: 'schoolAudit.channel.cpgrams.evidence',
    },
    expectedResponseWindow: '30–60 days (statutory notice & compliance tracking)',
    jurisdiction: 'State Commission for Protection of Child Rights / DARPG CPGRAMS',
    portalUrl: 'https://pgportal.gov.in/',
  },
});

export const SCHOOL_AUDIT_SCENARIOS = Object.freeze({
  'SCH-SYNTH-01': {
    id: 'SCH-SYNTH-01',
    synthetic: true,
    availability: 'available',
    syntheticSchoolCode: 'SYNTH-UDISE-0901',
    title: {
      standard: 'Govt. Primary School, Suryapur Block (Fictional Sample #01)',
      plain: 'Suryapur Village Primary School (Practice Sample #01)',
      i18nKey: 'schoolAudit.scenario.s1.title',
    },
    schoolProfile: {
      standard:
        'Fictional rural primary school (Grades 1–5, 145 enrolled students) with a 2-block sanitation unit, handpump + overhead tank, single-step verandah, and 4 classrooms.',
      plain:
        'A practice primary school with 145 students, two toilet blocks, a water tank, one raised step at the entrance, and four classrooms.',
      i18nKey: 'schoolAudit.scenario.s1.profile',
    },
    jurisdiction: 'Fictional Rural Block • Illustrative RTE & Samagra Shiksha Norms',
    effectiveDate: '2026-04-01',
    baselineMetrics: {
      toilets: 42,
      drinkingWater: 48,
      accessibility: 35,
      safety: 50,
      learningResources: 52, electricalSafety: 0, fireSafety: 0,
      electricalSafety: 40,
      fireSafety: 45,
    },
    verifiedSourceIds: [
      'SRC-RTE-NORMS-2009',
      'SRC-SAMAGRA-UDISE-2025',
      'SRC-JJM-SCHOOL-WATER',
      'SRC-RPWD-HARMONISED-2021',
      'SRC-NDMA-SCHOOL-SAFETY',
      'SRC-CPGRAMS-NCPCR-2025',
      'SRC-ELECTRICAL-SAFETY-CBSE-2024',
      'SRC-ELECTRICAL-SAFETY-NDMA-2023',
      'SRC-FIRE-SAFETY-NDMA-2016',
      'SRC-FIRE-SAFETY-STATE-2022',
    ],
  },
  'SCH-SYNTH-02': {
    id: 'SCH-SYNTH-02',
    synthetic: true,
    availability: 'available',
    syntheticSchoolCode: 'SYNTH-UDISE-0902',
    title: {
      standard: 'Composite Upper Primary School, Nadiadpur Ward (Fictional Sample #02)',
      plain: 'Nadiadpur Town Middle School (Practice Sample #02)',
      i18nKey: 'schoolAudit.scenario.s2.title',
    },
    schoolProfile: {
      standard:
        'Fictional peri-urban composite school (Grades 1–8, 310 enrolled students) sharing a municipal water line, two-storey wing, and a recently sanctioned SMC maintenance grant.',
      plain:
        'A larger practice town school with 310 students, a two-floor building, town tap water, and a yearly school repair grant.',
      i18nKey: 'schoolAudit.scenario.s2.profile',
    },
    jurisdiction: 'Fictional Peri-Urban Ward • Illustrative State & Municipal Norms',
    effectiveDate: '2026-04-01',
    baselineMetrics: {
      toilets: 55,
      drinkingWater: 52,
      accessibility: 40,
      safety: 46,
      learningResources: 58, electricalSafety: 0, fireSafety: 0,
      electricalSafety: 42,
      fireSafety: 48,
    },
    verifiedSourceIds: [
      'SRC-RTE-NORMS-2009',
      'SRC-SAMAGRA-UDISE-2025',
      'SRC-JJM-SCHOOL-WATER',
      'SRC-RPWD-HARMONISED-2021',
      'SRC-NDMA-SCHOOL-SAFETY',
      'SRC-CPGRAMS-NCPCR-2025',
      'SRC-ELECTRICAL-SAFETY-CBSE-2024',
      'SRC-ELECTRICAL-SAFETY-NDMA-2023',
      'SRC-FIRE-SAFETY-NDMA-2016',
      'SRC-FIRE-SAFETY-STATE-2022',
    ],
  },
  'SCH-SYNTH-03': {
    id: 'SCH-SYNTH-03',
    synthetic: true,
    availability: 'unavailable',
    syntheticSchoolCode: 'SYNTH-UDISE-0903',
    title: {
      standard: 'Residential Hill Block School (Fictional Sample #03 — Rules Pending)',
      plain: 'Hill Block Hostel School (Practice Sample #03 — Not Ready Yet)',
      i18nKey: 'schoolAudit.scenario.s3.title',
    },
    schoolProfile: {
      standard:
        'Fictional residential hostel-school scenario held offline until hostel sanitation and night-warden safety standards are reviewed.',
      plain:
        'This hostel school practice sample is turned off until its special safety rules are checked.',
      i18nKey: 'schoolAudit.scenario.s3.profile',
    },
    jurisdiction: 'Fictional Hill District • Pending Source Verification',
    effectiveDate: '2026-04-01',
    unavailableReason: {
      standard:
        'Residential hostel-school safety and night-supervision norms for this synthetic scenario are pending official source review. Switch to Sample #01 or Sample #02 to play.',
      plain:
        'The safety rules for this practice hostel school are still being checked. Please pick Sample #01 or Sample #02 instead.',
      i18nKey: 'schoolAudit.scenario.s3.unavailable',
    },
  },
});

export const SCHOOL_AUDIT_LEVELS = [
  {
    id: 'stage-1-toilets',
    order: 1,
    domain: 'sanitation_toilets',
    title: {
      standard: 'Zone 1: Sanitation & Toilet Inspection',
      plain: 'Step 1: Check School Toilets',
      i18nKey: 'schoolAudit.stage1.title',
    },
    objective: {
      standard:
        'Verify whether separate boys’ and girls’ toilets are usable (water, latches, ventilation) and record child-safe objective evidence.',
      plain:
        'Check if boys and girls have separate, working toilets with water and door locks, and write down clear facts without naming students.',
      i18nKey: 'schoolAudit.stage1.objective',
    },
    entryNodeId: 's1-separation-usability',
    nodes: [
      {
        id: 's1-separation-usability',
        title: {
          standard: 'Inspection Point 1A: Toilet Usability & Privacy',
          plain: 'Check 1A: Working Toilets & Door Locks',
          i18nKey: 'schoolAudit.s1n1.title',
        },
        inspectionScene: {
          standard:
            'Official records list 2 boys’ and 2 girls’ toilets. On inspection, both girls’ cubicles exist structurally, but one has a broken latch and no running tap water inside.',
          plain:
            'The register says there are 2 boys’ and 2 girls’ toilets. When you look closely, one girls’ toilet has a broken door lock and no water in the tap.',
          i18nKey: 'schoolAudit.s1n1.scene',
        },
        prompt: {
          standard: 'How should you record this observation in your audit evidence log?',
          plain: 'How should you write this down in your school check report?',
          i18nKey: 'schoolAudit.s1n1.prompt',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'Under Samagra Shiksha & UDISE+ guidelines, a toilet without a working door latch or water supply is counted as non-functional, even if walls and roof exist.',
              plain:
                'A toilet only counts as working if it has a good door lock and water. Without those, mark it as needing repair.',
              i18nKey: 'schoolAudit.s1n1.hint',
            },
          },
        ],
        preferredOptionId: 's1-n1-precise-log',
        preferredEvidenceSummary: {
          standard:
            'Recording exact unit counts ("1 of 2 girls’ cubicles non-functional: broken latch + dry tap") and avoiding student photos matches UDISE+ verification rules and protects child privacy.',
          plain:
            'Counting exact broken items (1 of 2 girls’ toilets lacks a lock and water) without photographing children gives clear proof for repairs.',
          i18nKey: 'schoolAudit.s1n1.prefEvidence',
        },
        options: [
          {
            id: 's1-n1-precise-log',
            label: {
              standard:
                'Log "Girls’ Block: 1 of 2 cubicles non-functional (broken privacy latch, dry tap); facility-only note, no student identifiers" and flag for SMC repair.',
              plain:
                'Write "1 of 2 girls’ toilets is unusable due to broken lock and no water" using facility-only notes and send to the SMC.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 18,
              drinkingWater: 0,
              accessibility: 0,
              safety: 6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Girls’ toilet cubicle #2 unusable: missing privacy latch and dry internal tap.',
              plain: 'One girls’ toilet has a broken door lock and no tap water.',
            },
            evidenceCaptured: {
              standard: 'Unit count (1/2 non-functional), latch & tap status, dated facility-only inspection entry.',
              plain: 'Counted 1 of 2 toilets broken, noted broken lock and dry tap, no child details included.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Actionable evidence! Distinguishing physical presence from functional usability (latch + water) prevents misleading "100% functional" reporting and lets the SMC spend Composite Grant funds immediately.',
              plain:
                'Great choice! Explaining why the toilet cannot be used helps the School Committee fix the lock and tap right away.',
            },
            evidenceSourceIds: ['SRC-RTE-NORMS-2009', 'SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: 's1-hygiene-drainage',
          },
          {
            id: 's1-n1-vague-mark',
            label: {
              standard:
                'Mark "Toilets Present = Yes" because the brick structure is standing and skip details about the lock and water.',
              plain:
                'Mark "Toilets = Yes" because the building is there, and skip writing about the lock or water.',
            },
            points: 6,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 4,
              drinkingWater: 0,
              accessibility: 0,
              safety: -4,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Toilet structure present; functional usability and privacy latches not verified.',
              plain: 'Toilet building exists, but lock and water issues were left out.',
            },
            evidenceCaptured: {
              standard: 'Binary presence check only (incomplete for UDISE+ functional verification).',
              plain: 'Only noted that a building exists, missing repair facts.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Too vague. Merely checking whether walls exist hides usability failures and causes girls to avoid using the toilet during school hours.',
              plain:
                'This misses key facts. Without water and a working lock, students still cannot safely use the toilet.',
            },
            evidenceSourceIds: ['SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: 's1-hygiene-drainage',
          },
          {
            id: 's1-n1-unsafe-post',
            label: {
              standard:
                'Follow the unverified social-media template: interview children by name and post videos online demanding staff suspension.',
              plain:
                'Copy an unverified social-media forward: record children’s names and post videos online.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: -10,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Sanitation issue noted, but improper child-PII collection risked privacy harm.',
              plain: 'Toilet issue noted, but naming children online breaks child privacy.',
            },
            evidenceCaptured: {
              standard: 'Unverified social template used; lacks structured UDISE+ facility breakdown.',
              plain: 'Used an unverified online post instead of safe facility facts.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Unsafe and misrouted. Never publish minors’ names, faces, or interviews, and never rely on unverified forwards over structured facility evidence.',
              plain:
                'Not safe! Never share children’s names or photos online. Stick to facility facts and official school channels.',
            },
            evidenceSourceIds: ['SRC-UNVERIFIED-SOCIAL-CHECKLIST', 'SRC-CPGRAMS-NCPCR-2025'],
            nextNodeId: 's1-hygiene-drainage',
          },
        ],
      },
      {
        id: 's1-hygiene-drainage',
        title: {
          standard: 'Inspection Point 1B: Handwashing, Soap & Record Mismatch',
          plain: 'Check 1B: Soap, Drains & Official Records',
          i18nKey: 'schoolAudit.s1n2.title',
        },
        inspectionScene: {
          standard:
            'The toilet drain overflows into the rear pathway and there is no soap at the handwashing station, yet the monthly register marked sanitation as "Satisfactory" for 3 months.',
          plain:
            'Dirty water from the toilet drain is spilling onto the back path and there is no soap, yet the monthly sheet says everything was "Good" for 3 months.',
          i18nKey: 'schoolAudit.s1n2.scene',
        },
        prompt: {
          standard: 'What combined evidence and escalation step is strongest?',
          plain: 'What should you record and who should review this?',
          i18nKey: 'schoolAudit.s1n2.prompt',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Note both the physical hygiene gap (overflowing drain + absent soap) and the repeated 3-month register mismatch so BEO/Samagra Shiksha can verify.',
              plain:
                'Write down both the overflowing drain/missing soap and that the monthly register hid the issue for 3 months.',
              i18nKey: 'schoolAudit.s1n2.hint',
            },
          },
        ],
        preferredOptionId: 's1-n2-evidence-mismatch',
        preferredEvidenceSummary: {
          standard:
            'Pairing dated drain/soap observations with the 3-month register discrepancy gives both SMC (immediate soap/cleaning) and BEO/UDISE+ Desk (record correction) clear proof.',
          plain:
            'Noting the leaking drain, missing soap, and wrong 3-month report helps both the school committee and the Block Education Officer act.',
          i18nKey: 'schoolAudit.s1n2.prefEvidence',
        },
        options: [
          {
            id: 's1-n2-evidence-mismatch',
            label: {
              standard:
                'Document blocked soak-pit drain, empty soap station, and 3-month UDISE+/register mismatch; route immediate cleaning to SMC and log discrepancy for BEO/Samagra Desk.',
              plain:
                'Write down the overflowing drain, missing soap, and wrong 3-month report; ask SMC to clean it and alert the BEO.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'moderate',
            metricDeltas: {
              toilets: 14,
              drinkingWater: 4,
              accessibility: 0,
              safety: 6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Blocked toilet drain causing path waterlogging; missing handwashing soap; 3-month register mismatch.',
              plain: 'Toilet drain overflows onto path, no soap, and 3-month records did not match.',
            },
            evidenceCaptured: {
              standard: 'Drain overflow location, absent soap count, and 3-month register entry dates compared.',
              plain: 'Noted drain overflow, zero soap bars/liquid, and dates on the mismatched register.',
            },
            recommendedChannelId: 'CH-SAMAGRA-UDISE',
            reasoning: {
              standard:
                'Excellent! You separated immediate maintenance (SMC soap & drain clearing) from systemic reporting accuracy (Samagra/UDISE+ discrepancy).',
              plain:
                'Well done! You solved both the quick cleanup and the wrong paperwork.',
            },
            evidenceSourceIds: ['SRC-SAMAGRA-UDISE-2025', 'SRC-JJM-SCHOOL-WATER'],
            nextNodeId: null,
          },
          {
            id: 's1-n2-skip-register',
            label: {
              standard:
                'Ask a cleaner verbally to mop the path and omit the 3-month register mismatch from your report.',
              plain:
                'Just tell someone verbally to mop the path and do not write about the wrong records.',
            },
            points: 8,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 5,
              drinkingWater: 0,
              accessibility: 0,
              safety: 0,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Verbal cleanup requested; drain blockage and reporting mismatch left undocumented.',
              plain: 'Asked for mopping verbally, but left the blocked drain and wrong records unwritten.',
            },
            evidenceCaptured: {
              standard: 'No written dates or register cross-check recorded.',
              plain: 'No written proof or dates saved.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Partial step. Mopping treats the symptom for one day, but without documenting the blocked soak-pit and wrong records, the overflow will return.',
              plain:
                'Mopping helps today, but the drain will flood again unless the root cause is written down.',
            },
            evidenceSourceIds: ['SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: null,
          },
          {
            id: 's1-n2-cpgrams-first',
            label: {
              standard:
                'Skip SMC and BEO entirely and send an angry one-line demand to the national portal without evidence counts.',
              plain:
                'Skip the school and block office and send an angry one-line message to the national portal.',
            },
            points: 4,
            outcomeKind: 'weak_or_misrouted',
            severity: 'advisory',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 0,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Complaint sent without structured counts, dates, or local escalation record.',
              plain: 'Sent complaint without facts, dates, or checking local offices first.',
            },
            evidenceCaptured: {
              standard: 'Lacks drain inspection specifics and prior SMC notice dates.',
              plain: 'Missing details and dates.',
            },
            recommendedChannelId: 'CH-CPGRAMS-SCPCR',
            reasoning: {
              standard:
                'Misrouted and weak. National portals forward complaints back to district/block offices and delay action when basic observations and Tier 1/2 notices are missing.',
              plain:
                'Sending a vague message straight to the national level slows down repairs because local details are missing.',
            },
            evidenceSourceIds: ['SRC-CPGRAMS-NCPCR-2025'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-2-drinking-water',
    order: 2,
    domain: 'drinking_water',
    title: {
      standard: 'Zone 2: Safe Drinking Water Audit',
      plain: 'Step 2: Check Drinking Water',
      i18nKey: 'schoolAudit.stage2.title',
    },
    objective: {
      standard:
        'Check tap functionality, child-height access, tank cleaning logs, and Field Test Kit (FTK) water-quality records.',
      plain:
        'Check if water taps work at child height, if the water tank is clean, and if water safety tests are up to date.',
      i18nKey: 'schoolAudit.stage2.objective',
    },
    entryNodeId: 's2-tap-quality',
    nodes: [
      {
        id: 's2-tap-quality',
        title: {
          standard: 'Inspection Point 2A: Drinking Water Taps & Quality Testing',
          plain: 'Check 2A: Drinking Taps & Water Safety Tests',
          i18nKey: 'schoolAudit.s2n1.title',
        },
        inspectionScene: {
          standard:
            'Out of 4 drinking water taps, 2 are dry, 1 drips rust-coloured water, and the overhead tank cleaning log shows its last wash was 11 months ago with no FTK test record.',
          plain:
            'Out of 4 drinking water taps, 2 have no water, 1 gives brownish water, and the tank has not been cleaned for 11 months with no water test done.',
          i18nKey: 'schoolAudit.s2n1.scene',
        },
        prompt: {
          standard: 'How do you document this water hazard and which authority should receive it?',
          plain: 'How should you record this water problem and who should fix it?',
          i18nKey: 'schoolAudit.s2n1.prompt',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'Jal Jeevan Mission school guidelines require periodic tank cleaning, functional multi-tap posts, and Field Test Kit (FTK) testing routed to VWSC/PHED.',
              plain:
                'Schools need clean tanks, working taps, and water tests. Report dirty or dry water lines to the local water department (PHED / VWSC).',
              i18nKey: 'schoolAudit.s2n1.hint',
            },
          },
        ],
        preferredOptionId: 's2-n1-phed-log',
        preferredEvidenceSummary: {
          standard:
            'Logging tap-by-tap status (2 dry, 1 discoloured, 1 working), the 11-month cleaning gap, and requesting an FTK check via PHED/VWSC + SMC provides urgent, verifiable evidence.',
          plain:
            'Listing exact tap counts, the 11-month tank cleaning gap, and asking PHED/VWSC for a water test creates strong proof.',
          i18nKey: 'schoolAudit.s2n1.prefEvidence',
        },
        options: [
          {
            id: 's2-n1-phed-log',
            label: {
              standard:
                'Record tap counts (2 dry, 1 turbid/rusty, 1 working), 11-month tank cleaning gap, and missing FTK log; escalate to PHED/VWSC for testing and SMC for interim safe water.',
              plain:
                'Count each broken tap, note the 11-month tank gap, and report to the water department (PHED/VWSC) for water testing plus SMC for safe water.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 22,
              accessibility: 0,
              safety: 6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Drinking water failure: 2/4 taps dry, 1 turbid, overhead tank uncleaned for 11 months, no FTK log.',
              plain: '2 of 4 taps are dry, 1 has dirty water, tank uncleaned for 11 months, no water test.',
            },
            evidenceCaptured: {
              standard: 'Tap-wise flow/clarity tally, last tank wash date (11 months prior), absent FTK register.',
              plain: 'Exact tap tally, last tank cleaning date, and missing water test sheet.',
            },
            recommendedChannelId: 'CH-JJM-PHED',
            reasoning: {
              standard:
                'Strong evidence and correct routing! Unsafe or discoloured drinking water is a critical health issue requiring PHED/VWSC testing alongside SMC tank cleaning.',
              plain:
                'Great work! Dirty water needs immediate testing by the local water department and tank cleaning by the school.',
            },
            evidenceSourceIds: ['SRC-JJM-SCHOOL-WATER', 'SRC-RTE-NORMS-2009'],
            nextNodeId: 's2-access-drainage',
          },
          {
            id: 's2-n1-wait-monsoon',
            label: {
              standard:
                'Note "Water connection exists" because 1 tap still trickles and wait for the next annual inspection.',
              plain:
                'Write "School has water" because 1 tap works and wait until next year.',
            },
            points: 4,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: -6,
              accessibility: 0,
              safety: -6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Single functioning tap recorded without turbidity or tank-hygiene warning.',
              plain: 'Only noted 1 working tap and ignored dirty water and overdue tank cleaning.',
            },
            evidenceCaptured: {
              standard: 'Omitted dry taps, rust discolouration, and missing FTK test.',
              plain: 'Left out broken taps and dirty water facts.',
            },
            recommendedChannelId: 'CH-JJM-PHED',
            reasoning: {
              standard:
                'Risky omission. A single tap for 145+ students creates crowding, and skipping discolouration/tank logs leaves children exposed to waterborne illness.',
              plain:
                'Unsafe choice. One tap is not enough for the whole school, and dirty water must be tested right away.',
            },
            evidenceSourceIds: ['SRC-JJM-SCHOOL-WATER'],
            nextNodeId: 's2-access-drainage',
          },
          {
            id: 's2-n1-stale-circular',
            label: {
              standard:
                'Cite only the 2023 state grant circular without checking current PHED water-testing norms.',
              plain:
                'Use only an old 2023 paper rule and skip asking for a water quality test.',
            },
            points: 10,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 8,
              accessibility: 0,
              safety: 0,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Water tap repairs noted, but current FTK testing requirement and PHED channel omitted.',
              plain: 'Noted tap repairs, but forgot water testing and used an old 2023 rule.',
            },
            evidenceCaptured: {
              standard: 'Tap count logged; stale 2023 grant circular cited without FTK verification.',
              plain: 'Counted taps but missed water test request.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Partially useful, but relying on a stale circular misses Jal Jeevan Mission’s dedicated FTK testing and PHED engineering support.',
              plain:
                'Helpful start, but old rules miss free water quality testing from the local water office.',
            },
            evidenceSourceIds: ['SRC-STATE-CIRCULAR-2023-STALE', 'SRC-JJM-SCHOOL-WATER'],
            nextNodeId: 's2-access-drainage',
          },
        ],
      },
      {
        id: 's2-access-drainage',
        title: {
          standard: 'Inspection Point 2B: Child-Height Taps & Slippery Apron',
          plain: 'Check 2B: Tap Height & Wet Floor Safety',
          i18nKey: 'schoolAudit.s2n2.title',
        },
        inspectionScene: {
          standard:
            'The working tap is mounted at 1.25 m high with a cracked concrete apron where stagnant water breeds algae and creates a slip hazard.',
          plain:
            'The only working tap is too high for small children to reach, and pooled water on the broken floor makes it very slippery.',
          i18nKey: 'schoolAudit.s2n2.scene',
        },
        prompt: {
          standard: 'What evidence makes this actionable for both water safety and universal access?',
          plain: 'What exact facts should go into your report here?',
          i18nKey: 'schoolAudit.s2n2.prompt',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Measure tap height (e.g., 1.25 m vs. 0.70–0.85 m child-accessible height) and note the broken apron drainage.',
              plain:
                'Measure how high the tap is so younger or wheelchair-using students can reach, and note the broken drain.',
              i18nKey: 'schoolAudit.s2n2.hint',
            },
          },
        ],
        preferredOptionId: 's2-n2-height-apron',
        preferredEvidenceSummary: {
          standard:
            'Measuring tap height (1.25 m, unreachable for primary children/wheelchair users) and documenting the cracked apron + pooled drainage connects JJM ergonomics with RPwD accessibility.',
          plain:
            'Writing the tap height (1.25 m) and broken drain floor gives clear instructions to lower a tap and fix the slope.',
          i18nKey: 'schoolAudit.s2n2.prefEvidence',
        },
        options: [
          {
            id: 's2-n2-height-apron',
            label: {
              standard:
                'Log tap mounting height (1.25 m — inaccessible to younger & wheelchair-using children) and cracked apron pooling; recommend adding a 0.75 m tap + soakaway repair via SMC/BEO.',
              plain:
                'Note the tap is too high (1.25 m) for small kids or wheelchairs and the floor pools water; ask SMC/BEO to add a lower tap and fix drainage.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 14,
              accessibility: 10,
              safety: 8,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Drinking tap mounted at 1.25 m (too high for primary/wheelchair access); cracked apron pooling slippery water.',
              plain: 'Working tap is too high (1.25 m) and pooled water on broken floor causes slips.',
            },
            evidenceCaptured: {
              standard: 'Measured tap height (1.25 m), apron crack & standing-water drainage defect.',
              plain: 'Measured 1.25 m height and noted cracked floor drain.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Exact measurements turn a complaint into a repair specification: lowering one spout to ~0.75 m and resurfacing the drain fixes both access and slip risk.',
              plain:
                'Measurements make repairs easy: builders immediately know to add a lower tap and fix the drain slope.',
            },
            evidenceSourceIds: ['SRC-JJM-SCHOOL-WATER', 'SRC-RPWD-HARMONISED-2021'],
            nextNodeId: null,
          },
          {
            id: 's2-n2-only-mop',
            label: {
              standard:
                'Note "Floor is wet" without measuring tap height or noting the cracked concrete slope.',
              plain:
                'Just write "Floor is wet" and skip measuring the tap height or broken concrete.',
            },
            points: 7,
            outcomeKind: 'partial_observation',
            severity: 'advisory',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 4,
              accessibility: 0,
              safety: 2,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Wet floor near tap noted; tap height barrier and structural drain defect omitted.',
              plain: 'Noted wet floor, but missed high tap and broken concrete.',
            },
            evidenceCaptured: {
              standard: 'Qualitative "wet floor" note without dimensions or height barrier.',
              plain: 'No tap height or drain detail saved.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Incomplete. Without measuring the height barrier or cracked apron, younger students remain excluded and pooling continues.',
              plain:
                'Missing key facts. Small children still cannot reach the high tap.',
            },
            evidenceSourceIds: ['SRC-JJM-SCHOOL-WATER'],
            nextNodeId: null,
          },
          {
            id: 's2-n2-ignore-height',
            label: {
              standard:
                'Assume older students can lift younger students to drink and mark accessibility as "Not Applicable".',
              plain:
                'Expect bigger kids to lift smaller kids to the tap and skip this check.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: -4,
              accessibility: -8,
              safety: -6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Tap height barrier dismissed; child-height & RPwD access gap unrecorded.',
              plain: 'High tap barrier was ignored.',
            },
            evidenceCaptured: {
              standard: 'No access barrier recorded.',
              plain: 'No evidence captured.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Violates universal access norms. Every student must be able to drink safely and independently without being lifted over slippery concrete.',
              plain:
                'Not acceptable! All children should be able to reach clean water safely on their own.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021', 'SRC-RTE-NORMS-2009'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-3-accessibility',
    order: 3,
    domain: 'universal_accessibility',
    title: {
      standard: 'Zone 3: Universal Accessibility & Barrier Audit',
      plain: 'Step 3: Check Ramps & Easy Access',
      i18nKey: 'schoolAudit.stage3.title',
    },
    objective: {
      standard:
        'Audit entrance ramps, handrail compliance, doorway widths, and accessible toilet fittings against RPwD Harmonised Guidelines.',
      plain:
        'Check if wheelchair ramps are gentle with side rails, doors are wide enough, and disabled-friendly toilets work.',
      i18nKey: 'schoolAudit.stage3.objective',
    },
    entryNodeId: 's3-ramp-gradient',
    nodes: [
      {
        id: 's3-ramp-gradient',
        title: {
          standard: 'Inspection Point 3A: Entrance Ramp Slope & Handrails',
          plain: 'Check 3A: Ramp Steepness & Side Rails',
          i18nKey: 'schoolAudit.s3n1.title',
        },
        inspectionScene: {
          standard:
            'The verandah has a concrete ramp, but it rises 60 cm over just 2.0 m length (1:3.3 slope — dangerously steep), lacks handrails, and ends in a 6 cm lip.',
          plain:
            'There is a ramp at the front door, but it is very steep (rises 60 cm in just 2 m), has no side handrails, and has a 6 cm bump at the bottom.',
          i18nKey: 'schoolAudit.s3n1.scene',
        },
        prompt: {
          standard: 'How should you evaluate and report this ramp?',
          plain: 'How should you record this steep ramp in your report?',
          i18nKey: 'schoolAudit.s3n1.prompt',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'Harmonised Accessibility Guidelines specify a maximum 1:12 gradient (1 cm rise per 12 cm run), handrails on both sides, and flush landings without a lip.',
              plain:
                'A safe ramp must be gentle (1:12 slope), have handrails on both sides, and sit flat with the ground at the bottom.',
              i18nKey: 'schoolAudit.s3n1.hint',
            },
          },
        ],
        preferredOptionId: 's3-n1-measure-ramp',
        preferredEvidenceSummary: {
          standard:
            'Reporting the measured slope (1:3.3 vs. required 1:12), missing double handrails, and 6 cm bottom lip proves why an existing "ramp" fails RPwD standards and needs BEO civil sanction.',
          plain:
            'Writing the steep 1:3.3 slope, missing side rails, and 6 cm bump shows why the ramp is unsafe and needs rebuilding by the Block Education Office.',
          i18nKey: 'schoolAudit.s3n1.prefEvidence',
        },
        options: [
          {
            id: 's3-n1-measure-ramp',
            label: {
              standard:
                'Log ramp as non-compliant: 1:3.3 slope (exceeds 1:12 norm), no handrails, 6 cm trip lip; escalate to BEO/DEO for Samagra Shiksha civil-works rectification.',
              plain:
                'Write that the ramp is unsafe (1:3.3 slope instead of gentle 1:12, no rails, 6 cm bump) and send to the BEO/DEO for proper rebuilding.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 24,
              safety: 8,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Entrance ramp non-compliant: 1:3.3 steep gradient (60 cm rise / 2.0 m), no handrails, 6 cm lip.',
              plain: 'Entrance ramp is far too steep (1:3.3), has no handrails, and has a 6 cm bump.',
            },
            evidenceCaptured: {
              standard: 'Rise/run measurement (60 cm / 200 cm), handrail absence, 6 cm threshold lip height.',
              plain: 'Measured 60 cm height over 2 m length, no handrails, 6 cm lip.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Spot-on! A steep 1:3.3 ramp with no handrails is a tip-over hazard. Measuring rise and run prevents false "Ramp Available" UDISE+ entries.',
              plain:
                'Great catch! A steep ramp without rails can tip a wheelchair. Exact measurements force a proper rebuild.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021', 'SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: 's3-accessible-toilet',
          },
          {
            id: 's3-n1-mark-present',
            label: {
              standard:
                'Tick "Ramp Present = Yes" because concrete was poured and move to the next zone.',
              plain:
                'Tick "Ramp = Yes" because there is a concrete slope and move on.',
            },
            points: 3,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: -8,
              safety: -6,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Ramp marked present without gradient, handrail, or landing check.',
              plain: 'Marked ramp as present without checking if it is safe to use.',
            },
            evidenceCaptured: {
              standard: 'Unverified binary tick; hazardous slope unrecorded.',
              plain: 'No measurements taken.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Misleading audit result. Counting an unusable 1:3.3 slope as compliant masks accessibility exclusion in official statistics.',
              plain:
                'Counting a dangerous steep ramp as "good" hides the barrier from people who can fund a real ramp.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021'],
            nextNodeId: 's3-accessible-toilet',
          },
          {
            id: 's3-n1-smc-only-note',
            label: {
              standard:
                'Note "Ramp looks steep" and leave it solely for petty cash repair without measurements.',
              plain:
                'Write "Ramp looks steep" without measurements and ask only the school petty fund.',
            },
            points: 10,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 8,
              safety: 2,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Ramp described subjectively as steep; lacks dimensions and BEO civil-grant routing.',
              plain: 'Noted ramp looks steep, but missed measurements and BEO request.',
            },
            evidenceCaptured: {
              standard: 'Qualitative observation only; missing rise/run dimensions.',
              plain: 'No measurements saved.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Helpful intuition, but extending a 60 cm rise to a 7.2 m (1:12) ramp with double handrails exceeds minor SMC petty cash and needs BEO civil engineering approval.',
              plain:
                'Good notice, but building a proper long ramp with rails needs BEO funding and exact measurements.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021'],
            nextNodeId: 's3-accessible-toilet',
          },
        ],
      },
      {
        id: 's3-accessible-toilet',
        title: {
          standard: 'Inspection Point 3B: Accessible Toilet & Classroom Doorway',
          plain: 'Check 3B: Accessible Toilet & Wide Doors',
          i18nKey: 'schoolAudit.s3n2.title',
        },
        inspectionScene: {
          standard:
            'The designated CwSN (Children with Special Needs) toilet door is only 68 cm wide, used as a broom storeroom, and has no grab bars inside.',
          plain:
            'The special accessible toilet has a narrow 68 cm door, is locked and used to store brooms, and has no support grab bars inside.',
          i18nKey: 'schoolAudit.s3n2.scene',
        },
        prompt: {
          standard: 'What two issues must be separated in your observation report?',
          plain: 'Which two problems should you separate in your report?',
          i18nKey: 'schoolAudit.s3n2.prompt',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Clear storage misuse immediately via SMC, while escalating structural widening (68 cm -> >=90 cm clear doorway + grab bars) to BEO/DEO.',
              plain:
                'Ask the school to clear the brooms out right away, and ask the BEO to widen the door (at least 90 cm) and fit grab bars.',
              i18nKey: 'schoolAudit.s3n2.hint',
            },
          },
        ],
        preferredOptionId: 's3-n2-split-action',
        preferredEvidenceSummary: {
          standard:
            'Separating operational misuse (locked as storeroom -> immediate SMC clearance) from structural non-compliance (68 cm door vs. 90 cm minimum + missing grab bars -> BEO/DEO) drives fast + lasting compliance.',
          plain:
            'Asking SMC to clear the room today and BEO to widen the 68 cm door to 90 cm with grab bars solves both quick and structural barriers.',
          i18nKey: 'schoolAudit.s3n2.prefEvidence',
        },
        options: [
          {
            id: 's3-n2-split-action',
            label: {
              standard:
                'Log operational misuse (storeroom lock -> immediate SMC clearance) AND structural barrier (68 cm door vs. 90 cm norm, zero grab bars -> BEO/DEO retrofit).',
              plain:
                'Ask SMC to clear the brooms today, and report the narrow 68 cm door (needs 90 cm) and missing grab bars to the BEO/DEO.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 6,
              drinkingWater: 0,
              accessibility: 20,
              safety: 4,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'CwSN toilet blocked as storeroom; doorway 68 cm (<90 cm RPwD norm) and grab bars absent.',
              plain: 'Accessible toilet is used for broom storage, door is too narrow (68 cm), and has no grab bars.',
            },
            evidenceCaptured: {
              standard: 'Door clear width (68 cm), storeroom misuse status, missing grab-bar inventory.',
              plain: 'Measured 68 cm door, noted broom storage and zero grab bars.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Clear two-track evidence! Clearing the brooms restores short-term access where possible, while the 68 cm measurement triggers funded structural widening.',
              plain:
                'Smart! Moving brooms takes minutes, and measuring the 68 cm door proves a wider door and grab bars are needed.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021', 'SRC-RTE-NORMS-2009'],
            nextNodeId: null,
          },
          {
            id: 's3-n2-brooms-only',
            label: {
              standard:
                'Ask only to move the brooms out and overlook the 68 cm doorway and missing grab bars.',
              plain:
                'Only ask to move the brooms out and skip checking the door width or grab bars.',
            },
            points: 9,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 2,
              drinkingWater: 0,
              accessibility: 6,
              safety: 0,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Storeroom misuse noted; doorway width (68 cm) and grab-bar omission missed.',
              plain: 'Asked to move brooms, but missed narrow door and missing grab bars.',
            },
            evidenceCaptured: {
              standard: 'Operational obstruction logged without doorway/grab-bar metrics.',
              plain: 'Missing door size and grab-bar check.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Incomplete! Even without brooms, a wheelchair user cannot enter a 68 cm doorway or transfer safely without grab bars.',
              plain:
                'Not enough: a wheelchair still cannot fit through a 68 cm door without widening and grab bars.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021'],
            nextNodeId: null,
          },
          {
            id: 's3-n2-skip-cwsn',
            label: {
              standard:
                'Skip inspecting the CwSN toilet because no enrolled child currently uses a wheelchair.',
              plain:
                'Skip checking the accessible toilet because nobody uses a wheelchair right now.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: -10,
              safety: 0,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Accessible toilet inspection skipped based on current enrolment assumption.',
              plain: 'Skipped accessible toilet check.',
            },
            evidenceCaptured: {
              standard: 'No accessibility verification performed.',
              plain: 'No evidence captured.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Exclusionary error. Barrier-free infrastructure is a standing statutory norm so future students, visitors, or temporarily injured children are never excluded.',
              plain:
                'Mistake! Schools must be accessible all the time so any student or visitor can attend safely.',
            },
            evidenceSourceIds: ['SRC-RPWD-HARMONISED-2021', 'SRC-RTE-NORMS-2009'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-4-safety',
    order: 4,
    domain: 'campus_safety',
    title: {
      standard: 'Zone 4: Campus & Structural Safety Audit',
      plain: 'Step 4: Check Building & Campus Safety',
      i18nKey: 'schoolAudit.stage4.title',
    },
    objective: {
      standard:
        'Identify electrical, fire, boundary-wall, and roof/ceiling hazards and separate urgent life-safety escalation from routine fixes.',
      plain:
        'Look for dangerous wires, expired fire safety tools, broken walls or gates, and leaking roofs, and report urgent dangers fast.',
      i18nKey: 'schoolAudit.stage4.objective',
    },
    entryNodeId: 's4-electrical-fire',
    nodes: [
      {
        id: 's4-electrical-fire',
        title: {
          standard: 'Inspection Point 4A: Exposed Wiring & Fire Safety Equipment',
          plain: 'Check 4A: Open Wires & Fire Extinguishers',
          i18nKey: 'schoolAudit.s4n1.title',
        },
        inspectionScene: {
          standard:
            'In the corridor near Classroom 2, an open junction box has bare copper wires at child reach (1.1 m), and the only fire extinguisher gauge is in the red ("Expired 2024").',
          plain:
            'Near Classroom 2, an open electric box has bare wires at child height (1.1 m), and the only fire extinguisher expired in 2024.',
          i18nKey: 'schoolAudit.s4n1.scene',
        },
        prompt: {
          standard: 'What immediate and formal safety escalation should you document?',
          plain: 'What quick safety step and official complaint should you record?',
          i18nKey: 'schoolAudit.s4n1.prompt',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'Exposed live wiring at child reach is an urgent NDMA life-safety hazard: isolate/cordon immediately via Head Teacher/SMC AND escalate to BEO/DEO (or SCPCR if unaddressed).',
              plain:
                'Open wires are an urgent danger: warn the school to switch off/block the area right away and send an urgent report to the BEO/DEO.',
              i18nKey: 'schoolAudit.s4n1.hint',
            },
          },
        ],
        preferredOptionId: 's4-n1-urgent-isolation',
        preferredEvidenceSummary: {
          standard:
            'Tagging the exposed 1.1 m junction box as a Critical hazard (immediate isolation/barricade + BEO/DEO urgent repair) and recording the fire extinguisher expiry date ("2024") satisfies NDMA School Safety Policy.',
          plain:
            'Marking the open wires at 1.1 m as Urgent Danger (block off immediately + report to BEO/DEO) and noting the 2024 expired extinguisher follows national school safety rules.',
          i18nKey: 'schoolAudit.s4n1.prefEvidence',
        },
        options: [
          {
            id: 's4-n1-urgent-isolation',
            label: {
              standard:
                'Mark CRITICAL: request immediate circuit isolation/cordon by Head Teacher, log exact location (Corridor outside Room 2, 1.1 m) + extinguisher expiry (2024), and escalate urgently to BEO/DEO.',
              plain:
                'Mark URGENT DANGER: ask the head teacher to switch off/block off the wires right away, write the exact spot and 2024 extinguisher expiry, and alert the BEO/DEO.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 24,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'CRITICAL: Exposed wiring in open junction box at 1.1 m near Room 2; fire extinguisher expired (2024).',
              plain: 'URGENT: Open electric wires at 1.1 m outside Room 2 and fire extinguisher expired in 2024.',
            },
            evidenceCaptured: {
              standard: 'Exact corridor location, reach height (1.1 m), extinguisher gauge/expiry year (2024), immediate isolation notice.',
              plain: 'Spot outside Room 2, wire height 1.1 m, 2024 expiry date, and request to block area.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Best response! Life-safety hazards require immediate on-site hazard isolation plus formal dated escalation so repairs are prioritized.',
              plain:
                'Right move! Blocking off danger protects children today while the written report gets a fast repair.',
            },
            evidenceSourceIds: ['SRC-NDMA-SCHOOL-SAFETY', 'SRC-CPGRAMS-NCPCR-2025'],
            nextNodeId: 's4-boundary-roof',
          },
          {
            id: 's4-n1-routine-note',
            label: {
              standard:
                'Write "Minor electrical check needed" under general repairs without requesting immediate isolation or noting extinguisher expiry.',
              plain:
                'Write "Minor wire fix needed" as a normal note without blocking the area or checking the extinguisher date.',
            },
            points: 6,
            outcomeKind: 'partial_observation',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 4,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Electrical issue logged as routine; child-reach height and expired fire extinguisher omitted.',
              plain: 'Marked open wires as minor and skipped extinguisher expiry.',
            },
            evidenceCaptured: {
              standard: 'No severity triage or expiry date logged.',
              plain: 'Missing danger level and expiry date.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Under-classified. Calling bare wires at 1.1 m "minor" delays emergency isolation and risks shock injury.',
              plain:
                'Too mild! Open wires at child height must be flagged as urgent danger, not a minor fix.',
            },
            evidenceSourceIds: ['SRC-NDMA-SCHOOL-SAFETY'],
            nextNodeId: 's4-boundary-roof',
          },
          {
            id: 's4-n1-ignore-extinguisher',
            label: {
              standard:
                'Assume a fire extinguisher is not needed in a single-storey school and leave the wiring for the next parent meeting.',
              plain:
                'Think a fire extinguisher is not needed and wait for the next parent meeting about the wires.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: -10,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Electrical and fire-safety hazards deferred without protective action.',
              plain: 'Left open wires and expired fire tool unreported.',
            },
            evidenceCaptured: {
              standard: 'Zero protective escalation recorded.',
              plain: 'No safety proof saved.',
            },
            recommendedChannelId: 'CH-CPGRAMS-SCPCR',
            reasoning: {
              standard:
                'Severe safety failure. Waiting weeks for a meeting leaves children exposed to electrocution and fire hazards.',
              plain:
                'Dangerous delay! Open wires cannot wait weeks for a meeting.',
            },
            evidenceSourceIds: ['SRC-NDMA-SCHOOL-SAFETY'],
            nextNodeId: 's4-boundary-roof',
          },
        ],
      },
      {
        id: 's4-boundary-roof',
        title: {
          standard: 'Inspection Point 4B: Boundary Wall Breach & Roof Dampness',
          plain: 'Check 4B: Broken Boundary Wall & Roof Leaks',
          i18nKey: 'schoolAudit.s4n2.title',
        },
        inspectionScene: {
          standard:
            'A 12-metre section of the roadside boundary wall has collapsed near the play area, and Classroom 4 shows ceiling plaster flaking above benches.',
          plain:
            '12 metres of the boundary wall facing the road has fallen down near the playground, and ceiling plaster is peeling over desks in Classroom 4.',
          i18nKey: 'schoolAudit.s4n2.scene',
        },
        prompt: {
          standard: 'What structured observation prepares a durable repair sanction?',
          plain: 'What details should you record to get the wall and roof fixed?',
          i18nKey: 'schoolAudit.s4n2.prompt',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Record approximate breach length (12 m facing road), cordon off the flaking ceiling area in Classroom 4, and route civil repairs to BEO/DEO (with SMC interim seating shift).',
              plain:
                'Write the 12 m wall gap near the road, move benches away from peeling ceiling plaster, and ask the BEO/DEO for building repair funds.',
              i18nKey: 'schoolAudit.s4n2.hint',
            },
          },
        ],
        preferredOptionId: 's4-n2-structural-log',
        preferredEvidenceSummary: {
          standard:
            'Quantifying the 12 m roadside breach, documenting Classroom 4 ceiling spalling (and shifting seating away immediately), and routing civil works to BEO/DEO aligns with RTE and NDMA safety norms.',
          plain:
            'Recording the 12 m roadside wall gap, peeling ceiling in Room 4, and moving desks to safety while requesting BEO/DEO repair funds gives clear, actionable proof.',
          i18nKey: 'schoolAudit.s4n2.prefEvidence',
        },
        options: [
          {
            id: 's4-n2-structural-log',
            label: {
              standard:
                'Document 12 m roadside wall collapse + Classroom 4 ceiling plaster spalling; recommend temporary seating shift via SMC and civil engineering inspection via BEO/DEO.',
              plain:
                'Note the 12 m broken wall near the road and peeling ceiling in Room 4; ask SMC to move desks safely and send to BEO/DEO for building repair.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 16,
              learningResources: 6, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: '12 m roadside boundary wall collapse; Classroom 4 ceiling plaster flaking over student seating.',
              plain: '12 m boundary wall collapsed near road and ceiling plaster flaking in Classroom 4.',
            },
            evidenceCaptured: {
              standard: 'Wall breach span (12 m), roadside traffic exposure, Room 4 ceiling spalling zone.',
              plain: 'Measured 12 m wall gap by the road and noted peeling ceiling in Room 4.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Comprehensive! You addressed immediate classroom seating safety while giving engineers exact span and room identifiers for structural assessment.',
              plain:
                'Great! Moving desks keeps students safe right now, and exact room/wall numbers help engineers plan repairs.',
            },
            evidenceSourceIds: ['SRC-RTE-NORMS-2009', 'SRC-NDMA-SCHOOL-SAFETY'],
            nextNodeId: null,
          },
          {
            id: 's4-n2-wall-only',
            label: {
              standard:
                'Report only the broken wall and ignore the ceiling flaking as "cosmetic paint".',
              plain:
                'Report only the broken wall and ignore the peeling ceiling as just old paint.',
            },
            points: 8,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 5,
              learningResources: 0, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Boundary wall gap recorded; Classroom 4 ceiling plaster spalling dismissed.',
              plain: 'Noted broken wall, but missed peeling ceiling in Room 4.',
            },
            evidenceCaptured: {
              standard: 'Partial structural log (ceiling spalling omitted).',
              plain: 'Only wall gap saved.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Half-complete. Flaking ceiling plaster often indicates rebar corrosion or roof seepage and can fall onto benches during rain.',
              plain:
                'Incomplete check. Falling ceiling plaster from water leaks can hurt children sitting below.',
            },
            evidenceSourceIds: ['SRC-NDMA-SCHOOL-SAFETY'],
            nextNodeId: null,
          },
          {
            id: 's4-n2-blame-students',
            label: {
              standard:
                'Note "Students should stay indoors during break" instead of reporting the wall collapse.',
              plain:
                'Just tell children to stay inside during break instead of reporting the fallen wall.',
            },
            points: 2,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: -6,
              learningResources: -4, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Boundary collapse left unreported; outdoor play restricted indefinitely.',
              plain: 'Fallen wall was not reported.',
            },
            evidenceCaptured: {
              standard: 'No civil repair evidence recorded.',
              plain: 'No repair details saved.',
            },
            recommendedChannelId: 'CH-BEO-DEO',
            reasoning: {
              standard:
                'Avoids accountability. Boundary walls are an RTE norm protecting children from road traffic and stray hazards.',
              plain:
                'Not fair to students! A boundary wall is required to keep the school yard safe from road traffic.',
            },
            evidenceSourceIds: ['SRC-RTE-NORMS-2009'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-5-learning-escalation',
    order: 5,
    domain: 'learning_and_escalation',
    title: {
      standard: 'Zone 5: Learning Resources & Complaint Channel Mastery',
      plain: 'Step 5: Check Learning Materials & Pick Right Complaint Channel',
      i18nKey: 'schoolAudit.stage5.title',
    },
    objective: {
      standard:
        'Verify usable classroom furniture, library/TLM access, and select the lawful, child-safe escalation sequence when earlier complaints stall.',
      plain:
        'Check desks, books, and learning kits, and pick the right official step if earlier complaints do not get fixed.',
      i18nKey: 'schoolAudit.stage5.objective',
    },
    entryNodeId: 's5-learning-resources',
    nodes: [
      {
        id: 's5-learning-resources',
        title: {
          standard: 'Inspection Point 5A: Classrooms, Desks & Library Access',
          plain: 'Check 5A: Desks, Lighting & Library Books',
          i18nKey: 'schoolAudit.s5n1.title',
        },
        inspectionScene: {
          standard:
            'Classroom 3 has two non-working ceiling fans, dim natural light, 18 students sharing floor mats with damaged edges, and 140 library books locked in a steel cupboard unused for 4 months.',
          plain:
            'Classroom 3 has two broken fans, dim light, worn floor mats for 18 students, and 140 library books locked inside an almirah for 4 months.',
          i18nKey: 'schoolAudit.s5n1.scene',
        },
        prompt: {
          standard: 'How should you separate classroom equipment gaps from library usage access?',
          plain: 'How should you record the broken fans/mats and locked library books?',
          i18nKey: 'schoolAudit.s5n1.prompt',
        },
        hints: [
          {
            id: 'hint-s5-1',
            text: {
              standard:
                'RTE norms cover both physical classroom readiness (lighting, fans, seating) and active student access to library books and Teaching-Learning Material (TLM).',
              plain:
                'Schools need working fans/lights/mats AND children must actually be allowed to read the library books.',
              i18nKey: 'schoolAudit.s5n1.hint',
            },
          },
        ],
        preferredOptionId: 's5-n1-split-learning',
        preferredEvidenceSummary: {
          standard:
            'Recording both the physical classroom deficit (2 broken fans, dim lighting, torn mats in Room 3) and the access gap (140 books locked for 4 months -> SMC reading-corner schedule + BEO furniture request) turns observations into concrete fixes.',
          plain:
            'Noting both the 2 broken fans/torn mats for BEO/SMC repair and asking the school to unlock the 140 books for reading hours improves learning right away.',
          i18nKey: 'schoolAudit.s5n1.prefEvidence',
        },
        options: [
          {
            id: 's5-n1-split-learning',
            label: {
              standard:
                'Log Room 3 deficits (2 broken fans, low light, torn mats -> SMC/BEO repair & furniture request) AND library access gap (140 books locked 4 months -> SMC reading-hour unlock).',
              plain:
                'Write down the 2 broken fans, dim light, and torn mats for SMC/BEO repair, and ask the school to open the 140 locked books for students.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 2,
              safety: 2,
              learningResources: 24, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Room 3: 2 non-working fans, poor lighting, damaged mats; 140 library books locked unused for 4 months.',
              plain: 'Room 3 has 2 broken fans, dim light, torn mats, and 140 library books locked away.',
            },
            evidenceCaptured: {
              standard: 'Itemized Room 3 fixture counts + locked library book count & 4-month inactivity check.',
              plain: 'Counted 2 broken fans, worn mats, and 140 locked books.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Great diagnostic split! Books locked in an almirah satisfy a paper inventory count but fail RTE learning access unless unlocked for students.',
              plain:
                'Smart check! Counting books inside a locked cupboard is not real library access—kids need to read them.',
            },
            evidenceSourceIds: ['SRC-RTE-NORMS-2009', 'SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: 's5-escalation-ladder',
          },
          {
            id: 's5-n1-count-locked',
            label: {
              standard:
                'Count the 140 locked books as "Library Functional = Yes" and skip lighting and seating checks.',
              plain:
                'Mark "Library = Yes" because 140 books exist in the cupboard and skip fans/mats.',
            },
            points: 5,
            outcomeKind: 'partial_observation',
            severity: 'advisory',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 0,
              learningResources: 4, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Library stock counted without checking student reading access or Room 3 fixtures.',
              plain: 'Counted books in cupboard, missed locked access and broken fans.',
            },
            evidenceCaptured: {
              standard: 'Stock count only (140 books).',
              plain: 'Only book count saved.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Paper-only verification. Locked resources and dark classrooms still block daily learning.',
              plain:
                'Misses the real problem: locked books and dark rooms do not help students learn.',
            },
            evidenceSourceIds: ['SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: 's5-escalation-ladder',
          },
          {
            id: 's5-n1-ignore-learning',
            label: {
              standard:
                'Focus only on toilets and water; leave classroom furniture and TLM out of the infrastructure report.',
              plain:
                'Skip classrooms and books completely because toilets and water were already checked.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'advisory',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 0,
              learningResources: -6, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Learning environment and TLM audit omitted.',
              plain: 'Skipped checking classrooms and books.',
            },
            evidenceCaptured: {
              standard: 'No learning-resource evidence recorded.',
              plain: 'No details saved.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Incomplete audit. RTE Schedule norms treat classrooms, library, and learning equipment as core school infrastructure.',
              plain:
                'Incomplete! Classrooms, lighting, seating, and books are a key part of school infrastructure.',
            },
            evidenceSourceIds: ['SRC-RTE-NORMS-2009'],
            nextNodeId: 's5-escalation-ladder',
          },
        ],
      },
      {
        id: 's5-escalation-ladder',
        title: {
          standard: 'Inspection Point 5B: Choosing the Right Escalation After Stalled Action',
          plain: 'Check 5B: Where to Escalate If Repairs Stall',
          i18nKey: 'schoolAudit.s5n2.title',
        },
        inspectionScene: {
          standard:
            'Suppose 30 days after submitting your structured observation report to the SMC and BEO, the exposed wiring and broken 1:3.3 ramp remain unfixed and UDISE+ still lists them "Functional".',
          plain:
            'Suppose 30 days after you gave your clear report to the school committee and Block Officer, the open wires and steep ramp are still not fixed and the portal still marks them "Good".',
          i18nKey: 'schoolAudit.s5n2.scene',
        },
        prompt: {
          standard: 'Which formal, child-safe escalation path is appropriate now?',
          plain: 'Which official complaint step should you use next?',
          i18nKey: 'schoolAudit.s5n2.prompt',
        },
        hints: [
          {
            id: 'hint-s5-2',
            text: {
              standard:
                'Now that Tier 1 (SMC) and Tier 2 (BEO) have a 30-day documented paper trail, escalate with chronological proof and redacted child data to State Samagra/UDISE+ Desk and CPGRAMS / SCPCR.',
              plain:
                'Since you already waited 30 days after telling the SMC and BEO, send your dated timeline and facility facts (with zero child names) to the State Education Portal and CPGRAMS / Child Rights Commission.',
              i18nKey: 'schoolAudit.s5n2.hint',
            },
          },
        ],
        preferredOptionId: 's5-n2-lawful-escalation',
        preferredEvidenceSummary: {
          standard:
            'Submitting the complete dated trail (SMC -> BEO -> 30-day non-compliance), UDISE+ mismatch evidence, and facility-only notes to State Grievance/Samagra Desk and CPGRAMS / SCPCR follows official escalation policy.',
          plain:
            'Sharing your 30-day timeline, portal mismatch proof, and child-safe facility report with the State Portal and CPGRAMS / SCPCR is the right formal step.',
          i18nKey: 'schoolAudit.s5n2.prefEvidence',
        },
        options: [
          {
            id: 's5-n2-lawful-escalation',
            label: {
              standard:
                'Escalate via State Samagra/UDISE+ Verification Desk AND CPGRAMS / SCPCR with the 30-day SMC/BEO timeline, exact hazard measurements, and zero student PII.',
              plain:
                'Send the 30-day timeline, measurements, and wrong portal status (without any child names) to the State Education Portal and CPGRAMS / SCPCR.',
            },
            points: 20,
            outcomeKind: 'actionable_evidence',
            severity: 'critical',
            metricDeltas: {
              toilets: 2,
              drinkingWater: 2,
              accessibility: 4,
              safety: 4,
              learningResources: 12, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: '30-day stalled critical safety & RPwD defects escalated with full chronology to State Desk and CPGRAMS/SCPCR.',
              plain: 'Sent 30-day stalled danger and ramp report with full timeline to State Portal and CPGRAMS/SCPCR.',
            },
            evidenceCaptured: {
              standard: 'SMC + BEO submission dates, 30-day elapsed check, UDISE+ mismatch, child-safe observation log.',
              plain: 'Saved SMC/BEO dates, 30-day wait proof, portal mismatch, and child-safe notes.',
            },
            recommendedChannelId: 'CH-CPGRAMS-SCPCR',
            reasoning: {
              standard:
                'Mastery achieved! Statutory escalation works best when backed by a chronological paper trail, objective measurements, and strict child privacy.',
              plain:
                'Perfect! Official commissions act fastest when you show your earlier dates, exact facts, and protect children’s privacy.',
            },
            evidenceSourceIds: ['SRC-CPGRAMS-NCPCR-2025', 'SRC-SAMAGRA-UDISE-2025'],
            nextNodeId: null,
          },
          {
            id: 's5-n2-resubmit-smc-loop',
            label: {
              standard:
                'Keep submitting the same verbal complaint to the SMC indefinitely without escalating.',
              plain:
                'Keep repeating the same verbal complaint to the school committee without going higher.',
            },
            points: 8,
            outcomeKind: 'partial_observation',
            severity: 'moderate',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: 0,
              learningResources: 4, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Repeated local follow-up without Tier 3/4 statutory escalation.',
              plain: 'Repeated local request without escalating higher.',
            },
            evidenceCaptured: {
              standard: 'Prior SMC date noted, no higher-tier reference created.',
              plain: 'No higher complaint reference.',
            },
            recommendedChannelId: 'CH-SMC',
            reasoning: {
              standard:
                'Stuck in Tier 1. When BEO-level civil repairs or life-safety hazards stall for 30 days, Tier 3/4 statutory channels exist to break the bottleneck.',
              plain:
                'Stuck in a loop. After 30 days with no fix on big safety dangers, higher state and child-rights channels should be used.',
            },
            evidenceSourceIds: ['SRC-CPGRAMS-NCPCR-2025'],
            nextNodeId: null,
          },
          {
            id: 's5-n2-unverified-aadhaar',
            label: {
              standard:
                'Attach copies of parents’ Aadhaar cards and student attendance rolls to an unverified messaging group.',
              plain:
                'Share parents’ Aadhaar numbers and student name lists in an unverified chat group.',
            },
            points: 0,
            outcomeKind: 'weak_or_misrouted',
            severity: 'critical',
            metricDeltas: {
              toilets: 0,
              drinkingWater: 0,
              accessibility: 0,
              safety: -8,
              learningResources: -8, electricalSafety: 0, fireSafety: 0,
            },
            recordedFinding: {
              standard: 'Escalation failed: improper sharing of sensitive personal data outside official channels.',
              plain: 'Wrong step: shared private IDs in an unsafe chat instead of official portals.',
            },
            evidenceCaptured: {
              standard: 'Sensitive PII exposed; no official grievance reference generated.',
              plain: 'No official complaint filed.',
            },
            recommendedChannelId: 'CH-CPGRAMS-SCPCR',
            reasoning: {
              standard:
                'Privacy & procedural violation. Official school infrastructure grievances never require real Aadhaar numbers, bank details, or student identity lists.',
              plain:
                'Unsafe! Never share Aadhaar numbers or student lists. Official school checks only need facility facts.',
            },
            evidenceSourceIds: ['SRC-UNVERIFIED-SOCIAL-CHECKLIST', 'SRC-CPGRAMS-NCPCR-2025'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
];

export const SCHOOL_AUDIT_SCENARIO_PACK = Object.freeze({
  schemaVersion: SCHOOL_AUDIT_SCHEMA_VERSION,
  id: 'school-infrastructure-audit-quest-v1',
  dataVersion: SCHOOL_AUDIT_DATA_VERSION,
  syntheticOnly: true,
  defaultMode: QUEST_MODES.PRACTICE_UNTIMED,
  childSafetyNotice: {
    standard:
      'Synthetic Training Scenario Only: All schools, UDISE codes, and defects are fictional. Never enter real Aadhaar numbers, bank details, passwords, OTPs, or student names/photos.',
    plain:
      'Practice Game Only: Every school and problem here is fictional. Never type real Aadhaar numbers, bank details, passwords, OTPs, or children’s names or photos.',
    i18nKey: 'schoolAudit.childSafetyNotice',
  },
  sources: SCHOOL_AUDIT_SOURCES,
  complaintChannels: SCHOOL_AUDIT_COMPLAINT_CHANNELS,
  scenarios: SCHOOL_AUDIT_SCENARIOS,
  levels: SCHOOL_AUDIT_LEVELS,
});

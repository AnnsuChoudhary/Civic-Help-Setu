/**
 * @file utilityMeterEvidenceData.js
 * @description Schema-versioned domain catalog, multi-level authorities, primary official
 * sources, electricity & water grievance stages, evidence checklist items, and glossary
 * for the Public Utility Meter Reading and Estimated Bill Correction Evidence Workspace (#4351).
 *
 * Non-Inference & Authoritative Wording Rule:
 * - Authoritative regulator/statutory wording is preserved separately from plain-language notes.
 * - Binding statutory rules are strictly separated from explanatory notes and unverified submissions.
 * - Stale verification dates, source conflicts, and missing fields are surfaced explicitly.
 */

export const SCHEMA_VERSION = 'utility-meter-evidence/v1';
export const SOURCE_SCHEMA_VERSION = 'utility-source-registry/v1';
export const DEFAULT_REFERENCE_DATE = '2026-12-23';

export const UTILITY_TYPES = Object.freeze([
  { id: 'electricity', label: 'Electricity (DISCOM)', plainLabel: 'Electricity bill & meter' },
  { id: 'water', label: 'Municipal Water Supply', plainLabel: 'Water bill & meter' },
]);

export const READING_BASES = Object.freeze([
  { id: 'actual_reading', label: 'Actual Meter Reading', plainLabel: 'Reading taken from meter dial' },
  { id: 'estimated_provisional', label: 'Estimated / Provisional Bill', plainLabel: 'Estimated bill (no actual reading)' },
  { id: 'locked_door', label: 'Locked-Door / Inaccessible Assessment', plainLabel: 'Billed as door locked / inaccessible' },
  { id: 'average_billed', label: 'Average / Defective Meter Billing', plainLabel: 'Billed on past average due to meter defect' },
  { id: 'inspection_verified', label: 'Utility Inspection / Lab Test Reading', plainLabel: 'Reading recorded by utility inspector or lab' },
]);

export const BINDING_NATURE = Object.freeze({
  BINDING_REQUIREMENT: 'binding_requirement',
  EXPLANATORY_NOTE: 'explanatory_note',
  UNVERIFIED_SUBMISSION: 'unverified_submission',
});

export const SOURCE_REVIEW_STATES = Object.freeze({
  AWAITING_VERIFICATION: 'awaiting_verification',
  APPROVED: 'approved',
  NEEDS_CORRECTION: 'needs_correction',
  REJECTED: 'rejected',
  RETIRED: 'retired',
});

export const INSPECTION_STATUSES = Object.freeze([
  { id: 'not_requested', label: 'Not Yet Requested', plainLabel: 'No meter check requested yet' },
  { id: 'inspection_requested', label: 'Site Check Requested', plainLabel: 'Asked utility to inspect meter' },
  { id: 'site_inspection_completed', label: 'Site Inspection Completed', plainLabel: 'Utility technician checked meter on site' },
  { id: 'lab_test_ordered', label: 'Meter Accuracy / NABL Lab Test Ordered', plainLabel: 'Meter sent or queued for accuracy test' },
  { id: 'revised_bill_issued', label: 'Revised / Adjusted Bill Issued', plainLabel: 'Utility issued a corrected bill' },
]);

export const GRIEVANCE_STAGES = Object.freeze([
  {
    id: 'stage_1_billing_desk',
    order: 1,
    label: 'Stage 1: Utility Billing Desk / Sub-Division Office',
    plainLabel: 'Step 1: Local electricity or water billing office',
    description: 'Submit meter reading photo, past bills, and written request for actual-reading adjustment or check meter.',
    typicalTimelineDays: 15,
  },
  {
    id: 'stage_2_cgrf_or_zonal',
    order: 2,
    label: 'Stage 2: CGRF (Electricity) / Zonal Revenue Officer (Water)',
    plainLabel: 'Step 2: Consumer Grievance Redressal Forum or Zonal Water Office',
    description: 'Escalate if billing desk does not resolve within the state supply code or municipal citizen charter timeline.',
    typicalTimelineDays: 30,
  },
  {
    id: 'stage_3_ombudsman_commissioner',
    order: 3,
    label: 'Stage 3: Electricity Ombudsman / Municipal Appellate Desk / Consumer Commission',
    plainLabel: 'Step 3: Electricity Ombudsman, Municipal Appeal, or Consumer Commission',
    description: 'File representation against CGRF order or unresolved municipal billing grievance via official external portals.',
    typicalTimelineDays: 60,
  },
  {
    id: 'stage_4_national_helpline',
    order: 4,
    label: 'Parallel Aid: National Consumer Helpline (1915) / State Portal',
    plainLabel: 'Extra Help: National Consumer Helpline (1915)',
    description: 'Log a reference docket with consumerhelpline.gov.in alongside statutory utility escalation.',
    typicalTimelineDays: 30,
  },
]);

export const JOURNEY_STATES = Object.freeze([
  {
    id: 'meter_bill_comparison',
    label: '1. Compare Readings & Bills',
    plainLabel: '1. Compare meter readings and bills',
    description: 'Record chronological meter dial readings alongside billed/estimated amounts and check math transparently.',
  },
  {
    id: 'evidence_photos_inspection',
    label: '2. Safe Photos & Inspection Log',
    plainLabel: '2. Check meter photos and inspection slips',
    description: 'Validate photos/PDFs locally, strip hidden EXIF/GPS metadata, and log utility inspection milestones.',
  },
  {
    id: 'official_sources_stages',
    label: '3. Authorities, Rules & Grievance Stages',
    plainLabel: '3. Check rules, offices, and appeal steps',
    description: 'Search binding regulations vs. notes, check stale/conflict cautions, and follow official external links.',
  },
  {
    id: 'summary_export',
    label: '4. Editable Summary & Export',
    plainLabel: '4. Edit, review, and export your packet',
    description: 'Review generated summary text before copying or printing, or export checklist/evidence index without login.',
  },
  {
    id: 'source_review_appeals',
    label: '5. Source Review, Corrections & Appeals',
    plainLabel: '5. Flag outdated rules or review updates',
    description: 'Report stale or conflicting utility rules for human moderation and inspect audit records.',
  },
]);

export const FEATURE_SPEC = Object.freeze({
  featureId: '4351-public-utility-meter-bill-correction-workspace',
  schemaVersion: SCHEMA_VERSION,
  existingCodebaseGap:
    'WaterMeterDisputeWorkspace covers only 3 municipal water boards with simple ratio spikes; WaterBillVisualizerPage covers 2-period water tariff splits; ElectricityConsumerWorkspace covers SoP/disconnection/CGRF templates. None unify electricity & water chronological reading vs. estimated-bill comparison, inspection records, safe metadata-stripped evidence indexing, multi-level source governance, and registration-free cited export.',
  targetAudiences: [
    'Domestic and small-commercial electricity or municipal water consumers contesting estimated, provisional, locked-door, or sudden-spike bills',
    'Household caregivers, Resident Welfare Associations (RWAs), and community paralegals assembling dated reading and inspection dossiers',
    'Authorized civic reviewers and administrators verifying tariff, supply code, and grievance channel provenance',
  ],
  userStories: [
    {
      id: 'US-1',
      role: 'Consumer / Public Visitor',
      story: 'Compare actual meter readings against billed/estimated readings, log inspection status, and export a cited checklist or evidence index without registering.',
    },
    {
      id: 'US-2',
      role: 'Consumer / Public Visitor',
      story: 'Check meter photographs, bills, and inspection slips on-device so unsafe files are blocked and EXIF/GPS/PDF info metadata is stripped before saving or sharing.',
    },
    {
      id: 'US-3',
      role: 'Signed-in Citizen',
      story: 'Save private reading comparisons and editable correction summaries isolated strictly to my account and review generated text before copying.',
    },
    {
      id: 'US-4',
      role: 'Contributor / Citizen',
      story: 'Flag stale, conflicting, or missing regulatory sources with neutral details and appeal moderation outcomes without exposing personal data.',
    },
    {
      id: 'US-5',
      role: 'Reviewer / Admin',
      story: 'Review, approve, request correction, reject, or retire utility source records in a backend-enforced moderation queue with an immutable audit log.',
    },
  ],
  permissions: {
    public_visitor: [
      'Read approved official utility sources and grievance stages',
      'Search, multi-filter, sort, and reset records',
      'Compare meter readings and estimated bills locally',
      'Validate and strip metadata from evidence files on-device',
      'Export cited checklist (.md) and evidence index (.json) without login',
      'Submit rate-limited source staleness or conflict flags',
    ],
    citizen: [
      'All public visitor capabilities',
      'Save, load, and delete private drafts scoped exclusively to own actorRef',
      'Submit appeals on rejected or needs_correction source flags',
    ],
    reviewer_admin: [
      'All citizen capabilities',
      'Access source-review queue and moderate sources/submissions (approve, needs_correction, reject, retire)',
      'Inspect hash-chained source moderation audit logs',
    ],
  },
  explicitNonGoals: [
    'Does NOT directly submit meter readings, bill correction forms, CGRF petitions, or Ombudsman complaints to any DISCOM or Water Board API.',
    'Does NOT verify consumer account ownership, fetch live utility billing ledgers, or guarantee bill waiver or adjustment.',
    'Does NOT perform authoritative OCR on meter dials; consumers must verify and confirm every reading value manually.',
    'Does NOT publish personal consumer account numbers, addresses, phone numbers, Aadhaar, PAN, or raw uploaded files to public views.',
  ],
});

export const AUTHORITY_LEVELS = Object.freeze([
  { id: 'central', label: 'Central Regulator / Ministry', order: 1 },
  { id: 'state', label: 'State Electricity / Utility Commission', order: 2 },
  { id: 'district', label: 'District CGRF / Ombudsman / Consumer Commission', order: 3 },
  { id: 'municipal', label: 'Municipal Water Board / Urban Local Body', order: 4 },
  { id: 'institutional', label: 'DISCOM / NABL Meter Testing Laboratory', order: 5 },
]);

export const RESPONSIBLE_AUTHORITIES = Object.freeze([
  {
    id: 'auth-mop-cea',
    name: 'Ministry of Power & Central Electricity Authority (CEA)',
    level: 'central',
    utilityType: 'electricity',
    jurisdiction: 'All India',
    roleSummary: 'Frames Electricity (Rights of Consumers) Rules, 2020 (provisional billing limits, meter testing) and CEA Metering Regulations.',
    officialPortal: 'https://powermin.gov.in',
    grievanceChannel: 'Statutory framework enforced via SERCs and DISCOM CGRFs',
  },
  {
    id: 'auth-nch-doca',
    name: 'Department of Consumer Affairs — National Consumer Helpline (NCH 1915)',
    level: 'central',
    utilityType: 'both',
    jurisdiction: 'All India',
    roleSummary: 'Pre-litigation consumer grievance intake (1915 / NCH portal) and e-Daakhil consumer commission filing.',
    officialPortal: 'https://consumerhelpline.gov.in',
    grievanceChannel: 'National Consumer Helpline 1915 & edaakhil.nic.in',
  },
  {
    id: 'auth-merc-maharashtra',
    name: 'Maharashtra Electricity Regulatory Commission (MERC)',
    level: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Maharashtra',
    roleSummary: 'Notifies Electricity Supply Code & Standards of Performance Regulations (provisional billing & meter check timelines).',
    officialPortal: 'https://www.merc.gov.in',
    grievanceChannel: 'DISCOM Internal Grievance Redressal Cell (IGRC) -> CGRF -> MERC Ombudsman',
  },
  {
    id: 'auth-derc-delhi',
    name: 'Delhi Electricity Regulatory Commission (DERC)',
    level: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Delhi',
    roleSummary: 'Enforces DERC Supply Code & Performance Standards Regulations for provisional billing caps and defective meter replacement.',
    officialPortal: 'https://www.derc.gov.in',
    grievanceChannel: 'DISCOM Billing Desk -> CGRF Delhi -> Electricity Ombudsman Delhi',
  },
  {
    id: 'auth-uperc-up',
    name: 'Uttar Pradesh Electricity Regulatory Commission (UPERC)',
    level: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Uttar Pradesh',
    roleSummary: 'Notifies UP Electricity Supply Code regulating provisional bills, meter testing fees, and CGRF/Ombudsman escalation.',
    officialPortal: 'https://www.uperc.org',
    grievanceChannel: 'UPPCL Sub-Division -> District/Zonal CGRF -> UP Electricity Ombudsman',
  },
  {
    id: 'auth-cgrf-ombudsman',
    name: 'District Consumer Grievance Redressal Forum (CGRF) & Electricity Ombudsman',
    level: 'district',
    utilityType: 'electricity',
    jurisdiction: 'All India (District / Zonal)',
    roleSummary: 'Statutory Section 42(5)–(7) Electricity Act forums adjudicating billing, estimated reading, and meter accuracy disputes.',
    officialPortal: 'https://powermin.gov.in',
    grievanceChannel: 'State-notified CGRF offices followed by Electricity Ombudsman representation',
  },
  {
    id: 'auth-djb-delhi',
    name: 'Delhi Jal Board (DJB) — Zonal Revenue & Water Works',
    level: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Delhi',
    roleSummary: 'Handles municipal water meter reading disputes, provisional/average billing corrections, and check-meter testing.',
    officialPortal: 'https://delhijalboard.delhi.gov.in',
    grievanceChannel: 'DJB Zonal Revenue Officer (ZRO) & 1916 Water Helpline / PGMS',
  },
  {
    id: 'auth-bmc-mumbai',
    name: 'Brihanmumbai Municipal Corporation (BMC) — Hydraulic Engineer Dept',
    level: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Maharashtra',
    roleSummary: 'Administers Mumbai municipal water supply billing, meter testing at municipal workshops, and ward Aqua-cell corrections.',
    officialPortal: 'https://portal.mcgm.gov.in',
    grievanceChannel: 'Ward Assistant Engineer (Water Works) / BMC Citizen Portal',
  },
  {
    id: 'auth-bwssb-bengaluru',
    name: 'Bangalore Water Supply and Sewerage Board (BWSSB)',
    level: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Karnataka',
    roleSummary: 'Manages Bengaluru water meter readings, provisional assessment adjustments, and sub-division meter testing.',
    officialPortal: 'https://bwssb.karnataka.gov.in',
    grievanceChannel: 'BWSSB Sub-Division Office & 1916 Helpline',
  },
  {
    id: 'auth-pmc-pune',
    name: 'Pune Municipal Corporation (PMC) — Water Supply Department',
    level: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Maharashtra',
    roleSummary: 'Processes ward water meter billing corrections, meter testing requests, and PMC Care grievance tickets.',
    officialPortal: 'https://www.pmc.gov.in',
    grievanceChannel: 'PMC Water Supply Ward Office & PMC Care Portal',
  },
  {
    id: 'auth-discom-nabl',
    name: 'DISCOM Meter Testing Labs & NABL-Accredited Third-Party Labs',
    level: 'institutional',
    utilityType: 'both',
    jurisdiction: 'All India',
    roleSummary: 'Conducts witnessed accuracy testing of disputed electricity/water meters under CEA/SERC/ULB standards.',
    officialPortal: 'https://nabl-india.org',
    grievanceChannel: 'Requested via Utility Sub-Division with statutory meter-test fee receipt',
  },
]);

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-mop-consumer-rules-2020',
    sourceName: 'Electricity (Rights of Consumers) Rules, 2020 — Rules 6, 7 & 14',
    authority: 'Ministry of Power, Government of India',
    authorityLevel: 'central',
    utilityType: 'electricity',
    jurisdiction: 'All India',
    url: 'https://powermin.gov.in/en/content/electricity-rights-consumers-rules-2020',
    issueDate: '2020-12-31',
    lastCheckedAt: '2026-12-10',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Provisional billing based on estimated consumption shall not continue beyond two consecutive billing cycles without an actual meter reading or statutory notice, and consumers may request witnessed meter testing.',
    plainExplanation:
      'A power company should not keep sending estimated bills cycle after cycle; usually no more than two cycles in a row before taking a real reading or giving notice.',
    uncertaintyNote:
      'Exact day-count timelines for bill revision and test-fee slabs are notified separately by each State Electricity Regulatory Commission (SERC).',
    conflictNote: '',
    missingFields: [],
    tags: ['provisional', 'estimated', 'two cycles', 'meter test', 'cgrf', 'rule 6', 'rule 7'],
  },
  {
    id: 'src-cea-metering-regs',
    sourceName: 'CEA (Installation and Operation of Meters) Regulations, 2006 (as amended)',
    authority: 'Central Electricity Authority (CEA)',
    authorityLevel: 'central',
    utilityType: 'electricity',
    jurisdiction: 'All India',
    url: 'https://cea.nic.in/regulations/',
    issueDate: '2006-03-17',
    lastCheckedAt: '2026-12-05',
    reviewIntervalDays: 120,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Consumer meters must conform to specified accuracy classes and may be tested against calibrated reference standards when accuracy is disputed.',
    plainExplanation:
      'Official meter accuracy rules require electricity meters to pass standard calibration checks when a consumer formally requests a meter test.',
    uncertaintyNote: '',
    conflictNote: '',
    missingFields: [],
    tags: ['cea', 'accuracy', 'calibration', 'testing', 'smart meter'],
  },
  {
    id: 'src-derc-supply-code',
    sourceName: 'DERC (Supply Code and Performance Standards) Regulations — Billing & Defective Meters',
    authority: 'Delhi Electricity Regulatory Commission (DERC)',
    authorityLevel: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Delhi',
    url: 'https://www.derc.gov.in/regulations',
    issueDate: '2017-08-17',
    lastCheckedAt: '2026-12-12',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Where a meter is found fast or slow beyond permissible limits on testing, or where provisional bills exceed actual consumption upon subsequent reading, the licensee shall adjust the bill for the affected period per Supply Code formula.',
    plainExplanation:
      'In Delhi, if a later real reading or meter lab test shows an estimated bill was too high, the DISCOM must recalculate the bill using the DERC formula.',
    uncertaintyNote: '',
    conflictNote:
      'DERC caps provisional billing strictly unless premises remain locked with recorded notice; compare with state-specific caps in Maharashtra/UP.',
    missingFields: [],
    tags: ['derc', 'delhi', 'provisional', 'fast meter', 'adjustment', 'supply code'],
  },
  {
    id: 'src-merc-supply-code',
    sourceName: 'MERC (Electricity Supply Code and Standards of Performance) Regulations',
    authority: 'Maharashtra Electricity Regulatory Commission (MERC)',
    authorityLevel: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Maharashtra',
    url: 'https://www.merc.gov.in/regulations/',
    issueDate: '2021-01-29',
    lastCheckedAt: '2026-06-01', // Deliberately stale (> 90 days before 2026-12-23)
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Consumers may submit self-meter reading photographic evidence during access issues and seek bill revision or check-meter testing through the sub-division and IGRC/CGRF.',
    plainExplanation:
      'In Maharashtra, you can use dated meter photos to dispute an average/locked-door bill and escalate to the Internal Grievance Redressal Cell (IGRC) then CGRF.',
    uncertaintyNote:
      'This source check date is older than 90 days; verify whether MERC issued a 2026 amendment on smart-meter billing.',
    conflictNote: '',
    missingFields: [],
    tags: ['merc', 'maharashtra', 'igrc', 'cgrf', 'locked door', 'self reading'],
  },
  {
    id: 'src-uperc-supply-code',
    sourceName: 'UP Electricity Supply Code — Provisional Billing & Meter Testing Procedure',
    authority: 'Uttar Pradesh Electricity Regulatory Commission (UPERC)',
    authorityLevel: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Uttar Pradesh',
    url: 'https://www.uperc.org/App_File/SupplyCode2005.pdf',
    issueDate: '2005-02-18',
    lastCheckedAt: '2026-12-01',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Provisional billing is restricted to specified cycles and must be trued up in the next actual-reading cycle; disputed meters require check-meter installation or lab testing on prescribed fee.',
    plainExplanation:
      'In UP, provisional bills must be reconciled in the next actual meter reading cycle; if the reading itself is disputed, request a check meter.',
    uncertaintyNote: 'Check UPERC latest amendment orders for rural vs. urban provisional assessment caps.',
    conflictNote:
      'Reported conflict between legacy 2-cycle average rule and newer smart-prepaid consumer circulars; awaiting verification on smart-meter reconciliation.',
    missingFields: ['effectiveAmendmentNumber'],
    tags: ['uperc', 'uttar pradesh', 'uppcl', 'provisional', 'check meter'],
  },
  {
    id: 'src-djb-water-billing',
    sourceName: 'Delhi Jal Board — Water Meter Reading Dispute & Average Bill Adjustment Guide',
    authority: 'Delhi Jal Board (DJB)',
    authorityLevel: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Delhi',
    url: 'https://delhijalboard.delhi.gov.in',
    issueDate: '2024-04-01',
    lastCheckedAt: '2026-12-14',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Consumers with functional private/DJB meters billed on average or provisional basis may submit meter reading photographs and previous bills to the Zonal Revenue Officer (ZRO) for actual-reading reassessment.',
    plainExplanation:
      'If DJB sent an estimated/average water bill while your meter works, take a clear meter photo showing the serial number and dial reading to your Zonal Revenue Officer.',
    uncertaintyNote: '',
    conflictNote: '',
    missingFields: [],
    tags: ['djb', 'delhi', 'water', 'zro', 'average bill', 'reassessment'],
  },
  {
    id: 'src-bmc-water-workshop',
    sourceName: 'BMC Hydraulic Engineer Dept — Water Meter Testing & Bill Revision Procedure',
    authority: 'Brihanmumbai Municipal Corporation (BMC)',
    authorityLevel: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Maharashtra',
    roleSummary: 'Municipal water meter testing & billing correction',
    url: 'https://portal.mcgm.gov.in',
    issueDate: '2023-07-15',
    lastCheckedAt: '2026-04-10', // Deliberately stale
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Ward Aqua-cell receives written applications with prior paid bills and current dial readings for physical inspection and municipal meter-workshop accuracy testing.',
    plainExplanation:
      'In Mumbai, apply to your Ward Water Works Assistant Engineer with past bills and current dial reading to request a site inspection or meter workshop test.',
    uncertaintyNote: 'Testing fee schedule and online portal form path have not been re-verified within 90 days.',
    conflictNote: '',
    missingFields: ['currentTestingFeeScheduleUrl'],
    tags: ['bmc', 'mumbai', 'water', 'aqua', 'inspection', 'workshop'],
  },
  {
    id: 'src-bwssb-pmc-water',
    sourceName: 'BWSSB & PMC Municipal Water Billing & Check-Meter Procedures',
    authority: 'BWSSB (Bengaluru) & PMC Water Supply Dept (Pune)',
    authorityLevel: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Karnataka',
    url: 'https://bwssb.karnataka.gov.in',
    issueDate: '2025-01-10',
    lastCheckedAt: '2026-12-08',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Sudden consumption spikes or provisional estimates can be flagged at the Sub-Division / Ward Water Office for line-leak inspection and meter verification.',
    plainExplanation:
      'For BWSSB or PMC water bills that jump suddenly or rely on estimates, ask the ward/sub-division office for an inspection before paying disputed arrears.',
    uncertaintyNote: 'Applies to municipal sub-divisions listed; check PMC Care separately for Pune-specific turnaround days.',
    conflictNote: '',
    missingFields: [],
    tags: ['bwssb', 'pmc', 'water', 'bengaluru', 'pune', 'leak', 'inspection'],
  },
  {
    id: 'src-nch-consumer-helpline',
    sourceName: 'National Consumer Helpline (1915) & e-Daakhil Utility Grievance Guidance',
    authority: 'Department of Consumer Affairs, Government of India',
    authorityLevel: 'central',
    utilityType: 'both',
    jurisdiction: 'All India',
    url: 'https://consumerhelpline.gov.in',
    issueDate: '2024-09-01',
    lastCheckedAt: '2026-12-16',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'NCH 1915 records consumer grievances for utility billing disputes as an advisory facilitation channel; statutory orders require CGRF, Electricity Ombudsman, or Consumer Commission proceedings.',
    plainExplanation:
      'Calling 1915 or using consumerhelpline.gov.in creates a trackable consumer docket, but binding orders on electricity bills come from CGRF or the Ombudsman.',
    uncertaintyNote: '',
    conflictNote: '',
    missingFields: [],
    tags: ['nch', '1915', 'edaakhil', 'consumer', 'helpline', 'escalation'],
  },
  {
    id: 'src-nabl-meter-lab',
    sourceName: 'NABL Accredited Meter Testing Laboratory Verification Guidance',
    authority: 'National Accreditation Board for Testing and Calibration Laboratories (NABL)',
    authorityLevel: 'institutional',
    utilityType: 'both',
    jurisdiction: 'All India',
    url: 'https://nabl-india.org',
    issueDate: '2025-05-01',
    lastCheckedAt: '2026-11-28',
    reviewIntervalDays: 120,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording:
      'Where a consumer disputes an internal utility lab report, SERC rules allow requesting independent testing at an NABL-accredited or state government testing laboratory.',
    plainExplanation:
      'If you do not agree with the utility company’s own meter test, you can ask for an independent test at an NABL-accredited lab.',
    uncertaintyNote: '',
    conflictNote: '',
    missingFields: ['stateWiseLabDirectoryUrl'],
    tags: ['nabl', 'lab', 'independent', 'accuracy', 'witnessed test'],
  },
  {
    id: 'src-unverified-smart-meter-waiver',
    sourceName: 'Community Report: Smart-Meter Estimated Bill Auto-Reversal Circular (Pending)',
    authority: 'Regional Consumer Forum Submission',
    authorityLevel: 'institutional',
    utilityType: 'electricity',
    jurisdiction: 'Uttar Pradesh',
    url: 'https://www.uperc.org',
    issueDate: '2026-12-18',
    lastCheckedAt: null,
    reviewIntervalDays: 30,
    bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
    reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    authoritativeWording:
      'Unverified report claiming automatic 15-day reversal of smart-meter estimated arrears without physical inspection.',
    plainExplanation:
      'A user reported an alleged 15-day auto-reversal circular. This is NOT verified yet—do not rely on it as an official rule.',
    uncertaintyNote: 'Awaiting primary UPERC/UPPCL gazette verification by an authorized reviewer.',
    conflictNote: 'Potentially conflicts with standard UPERC Supply Code billing-cycle true-up procedure.',
    missingFields: ['circularNumber', 'lastCheckedAt'],
    tags: ['smart meter', 'unverified', 'pending', 'reversal'],
  },
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-chronological-bills',
    title: 'Collect 3–6 prior utility bills showing billing basis (Actual vs. Estimated/Provisional)',
    plainTitle: 'Gather 3 to 6 past bills showing whether they were actual or estimated',
    utilityType: 'both',
    stageId: 'stage_1_billing_desk',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    sourceId: 'src-mop-consumer-rules-2020',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Past 3–6 electricity or water bills (PDF or clear copy)', 'Payment receipts for undisputed periods'],
    actionHint: 'Highlight any consecutive "Estimated", "Provisional", or "Locked Door" remarks on the bill summary.',
  },
  {
    id: 'chk-dated-meter-photo',
    title: 'Capture clear, dated photograph of meter dial, units/kL, and meter serial number',
    plainTitle: 'Take a clear photo showing the meter reading, serial number, and date',
    utilityType: 'both',
    stageId: 'stage_1_billing_desk',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    sourceId: 'src-djb-water-billing',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Meter dial photo with readable digits and serial plate', 'Optional newspaper/date context in frame'],
    actionHint: 'Strip camera GPS/EXIF metadata before sharing publicly; retain original file privately if utility asks for timestamp verification.',
  },
  {
    id: 'chk-provisional-cycle-count',
    title: 'Verify whether provisional/estimated billing exceeded statutory cycle cap',
    plainTitle: 'Check if estimated bills were sent for more than the allowed cycles in a row',
    utilityType: 'electricity',
    stageId: 'stage_1_billing_desk',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    sourceId: 'src-mop-consumer-rules-2020',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh'],
    requiredDocuments: ['Sequence of billed dates and reading-basis labels'],
    actionHint: 'Under Electricity (Rights of Consumers) Rules 2020, provisional billing generally cannot continue beyond two consecutive cycles without notice/actual read.',
  },
  {
    id: 'chk-written-correction-docket',
    title: 'Obtain dated acknowledgement / docket number for written bill-correction request',
    plainTitle: 'Get a dated receipt or complaint number when submitting your correction request',
    utilityType: 'both',
    stageId: 'stage_1_billing_desk',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    sourceId: 'src-derc-supply-code',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Written correction application (masked consumer ref)', 'Stamped counter receipt or portal docket number'],
    actionHint: 'Record the exact date and office desk so escalation timelines to CGRF or ZRO can be measured objectively.',
  },
  {
    id: 'chk-check-meter-or-inspection',
    title: 'Log utility site inspection or witnessed check-meter / NABL lab test record',
    plainTitle: 'Keep the inspection slip or meter-testing report from the utility or lab',
    utilityType: 'both',
    stageId: 'stage_2_cgrf_or_zonal',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    sourceId: 'src-cea-metering-regs',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Site inspection / sealing memo', 'Meter-testing fee receipt & lab calibration report'],
    actionHint: 'If an internal inspection does not resolve the reading jump, request a witnessed accuracy test under CEA/SERC or municipal workshop rules.',
  },
  {
    id: 'chk-cgrf-zonal-escalation',
    title: 'Prepare CGRF (Electricity) or Zonal Revenue / Ward Water Officer escalation dossier',
    plainTitle: 'Prepare your Step 2 escalation packet for CGRF or Zonal Water Office',
    utilityType: 'both',
    stageId: 'stage_2_cgrf_or_zonal',
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    sourceId: 'src-merc-supply-code',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Stage 1 docket number', 'Chronological reading vs. billed table', 'Meter photo & inspection slip'],
    actionHint: 'Note that CGRF handles statutory electricity disputes, while ZRO/Ward Water Engineer handles municipal water bills.',
  },
  {
    id: 'chk-ombudsman-nch-handoff',
    title: 'Escalate unresolved CGRF orders to Electricity Ombudsman or log NCH 1915 docket',
    plainTitle: 'Escalate to the Electricity Ombudsman or National Consumer Helpline (1915)',
    utilityType: 'both',
    stageId: 'stage_3_ombudsman_commissioner',
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    sourceId: 'src-nch-consumer-helpline',
    jurisdictions: ['All India', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'],
    requiredDocuments: ['Copy of CGRF order or 30/45-day unanswered filing proof', 'Updated evidence index'],
    actionHint: 'Civic Help Setu does not file externally—use the official Ombudsman or consumerhelpline.gov.in links after reviewing your text.',
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Estimated / Provisional Bill',
    plainDefinition:
      'A bill calculated from past average consumption when the meter reader could not read the meter or a meter was marked faulty, rather than from an actual dial reading.',
    context: 'Must be reconciled ("trued up") against the next actual reading under state electricity supply codes and municipal water rules.',
  },
  {
    term: 'True-Up / Bill Revision Adjustment',
    plainDefinition:
      'Recalculating past estimated bills once an actual meter reading is recorded, crediting any excess amount charged earlier.',
    context: 'Applies when cumulative consumption across periods is lower than the sum of provisional estimates.',
  },
  {
    term: 'Check Meter / Witnessed Accuracy Test',
    plainDefinition:
      'Installing a calibrated second meter alongside your meter or testing your meter in a lab in your presence to check if it runs fast.',
    context: 'Governed by CEA Metering Regulations, State Supply Codes, or Municipal Water Meter Workshops.',
  },
  {
    term: 'CGRF (Consumer Grievance Redressal Forum)',
    plainDefinition:
      'An independent statutory forum every electricity distribution company must run under Section 42(5) of the Electricity Act, 2003 to decide billing and meter disputes.',
    context: 'Free to approach for electricity consumers; orders can be appealed to the State Electricity Ombudsman.',
  },
  {
    term: 'ZRO / Ward Water Office',
    plainDefinition:
      'Zonal Revenue Officer (e.g., DJB) or Ward Assistant Engineer Water Works (e.g., BMC/PMC) responsible for municipal water bill revisions and site leak checks.',
    context: 'Handles municipal water meter disputes rather than electricity CGRFs.',
  },
]);

export const UPLOAD_PRIVACY_DISCLOSURE = Object.freeze({
  title: 'Before You Check or Attach Meter Photos & Bills',
  storage:
    'Files are validated and stripped of metadata locally on your device. Raw file bytes and data URLs are NEVER uploaded to public views or persisted in browser localStorage; only masked metadata summaries (file name, MIME type, final size, SHA-256 hash, and stripped metadata tags) are kept if you enable private draft saving.',
  retention:
    'Local private drafts remain isolated per signed-in account (or guest browser session) until you delete them or withdraw consent.',
  sharing:
    'Never upload unredacted Aadhaar, PAN, phone numbers, emails, or full consumer/account numbers. Only masked references (e.g., XXXX-4821) are permitted.',
  residualRisks:
    'Automated sanitization strips EXIF/GPS/XMP/IPTC/image comments and PDF /Info metadata, but CANNOT detect or blur sensitive numbers printed visually inside photograph pixels or unparsed XMP streams inside PDFs. Please mask or crop sensitive account details before selecting a file.',
});

export const OFFICIAL_HANDOFF_NOTICE =
  'External Hand-off Notice: Civic Help Setu is an offline-capable evidence and checklist workspace. Submitting or saving a draft here does NOT file a grievance with any DISCOM, Water Board, CGRF, Ombudsman, or NCH 1915. Follow the official portal links below and confirm your receipt directly on the authority website.';

export const NO_GUARANTEE_DISCLAIMER =
  'Informational Workspace Only — No Official Submission or Outcome Guaranteed: Discrepancy math and checklist items are advisory aids based on user-entered readings and cited sources. Final meter testing, bill revision, and refund decisions rest exclusively with the responsible utility authority, CGRF, or Ombudsman.';

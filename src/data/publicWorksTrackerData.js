/**
 * Reusable Models, Multi-Jurisdiction Rules, Contextual Glossary, and Synthetic Fixtures
 * for the Public Works Tender-to-Completion Citizen Milestone Transparency Tracker (#3827).
 *
 * Guardrails:
 * - No legal conclusions, entitlements, fees, deadlines, or statuses are invented or inferred
 *   from incomplete records. Missing fields stay explicitly null with documented notices.
 * - Every public record, rule, and amendment retains source URL, publication date,
 *   verification date, and supersession history.
 * - No credentials or sensitive personal data are collected or stored.
 */

export const DEFAULT_REFERENCE_DATE = '2026-12-19';
export const DEFAULT_STALENESS_DAYS = 90;

export const AUTHORITY_TYPES = Object.freeze({
  MUNICIPAL_CORPORATION: 'municipal_corporation',
  PUBLIC_WORKS_DEPARTMENT: 'public_works_department',
  SMART_CITY_SPV: 'smart_city_spv',
  WATER_BOARD: 'water_board',
  PANCHAYAT_SAMITI: 'panchayat_samiti',
});

export const PUBLIC_WORK_CATEGORIES = Object.freeze({
  ROAD_RESURFACING: 'road_resurfacing',
  STORMWATER_DRAINAGE: 'stormwater_drainage',
  DRINKING_WATER_PIPELINE: 'drinking_water_pipeline',
  FOOTPATH_ACCESSIBILITY: 'footpath_accessibility',
  STREETLIGHTING: 'streetlighting',
  SCHOOL_SANITATION: 'school_sanitation',
});

export const TENDER_STATUSES = Object.freeze({
  PUBLISHED: 'published',
  AMENDED: 'amended',
  AWARDED: 'awarded',
  CANCELLED: 'cancelled',
  STATUS_UNKNOWN: 'status_unknown',
});

export const WORK_ORDER_STATUSES = Object.freeze({
  ISSUED: 'issued',
  MOBILIZING: 'mobilizing',
  IN_PROGRESS: 'in_progress',
  SUSPENDED: 'suspended',
  COMPLETED: 'completed',
  INCOMPLETE_RECORD: 'incomplete_record',
});

export const MILESTONE_STATUSES = Object.freeze({
  PLANNED: 'planned',
  IN_PROGRESS: 'in_progress',
  REPORTED_COMPLETE: 'reported_complete',
  VERIFIED_COMPLETE: 'verified_complete',
  DELAYED: 'delayed',
  DISPUTED: 'disputed',
  UNVERIFIED: 'unverified',
});

export const REVIEW_TYPES = Object.freeze({
  CORRECTION: 'correction',
  CONFLICT: 'conflict',
  EXTRACTED_CLAUSE: 'extracted_clause',
  SENSITIVE_SUBMISSION: 'sensitive_submission',
});

export const REVIEW_DECISIONS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REDACTED_AND_APPROVED: 'redacted_and_approved',
  REJECTED: 'rejected',
  CONFLICT_UNRESOLVED: 'conflict_unresolved',
});

export const OBSERVATION_CONDITIONS = Object.freeze([
  'work_active_matches_board',
  'work_stalled_no_activity',
  'missing_site_display_board',
  'safety_barrier_missing',
  'completed_as_reported',
  'quality_concern_visible',
]);

/**
 * Reusable Authority model constructor.
 */
export function buildAuthorityModel(input = {}) {
  return Object.freeze({
    authorityId: String(input.authorityId || '').trim(),
    name: String(input.name || '').trim() || 'Authority name not published',
    shortName: String(input.shortName || '').trim() || 'Unknown',
    departmentType: Object.values(AUTHORITY_TYPES).includes(input.departmentType)
      ? input.departmentType
      : AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: String(input.jurisdictionCode || '').trim() || 'UNKNOWN',
    portalBaseUrl: String(input.portalBaseUrl || '').trim() || null,
  });
}

/**
 * Reusable Geography model constructor (coarse ward/corridor only — never private addresses).
 */
export function buildGeographyModel(input = {}) {
  return Object.freeze({
    jurisdictionCode: String(input.jurisdictionCode || '').trim() || 'UNKNOWN',
    state: String(input.state || '').trim() || 'Not specified',
    district: String(input.district || '').trim() || 'Not specified',
    ulbOrBlock: String(input.ulbOrBlock || '').trim() || 'Not specified',
    wardCode: input.wardCode ? String(input.wardCode).trim() : null,
    wardLabel: input.wardLabel ? String(input.wardLabel).trim() : 'Ward not specified in source',
    approximateCorridor: input.approximateCorridor
      ? String(input.approximateCorridor).trim()
      : 'Corridor not specified',
  });
}

/**
 * Reusable Category model constructor.
 */
export function buildCategoryModel(input = {}) {
  const categoryId = Object.values(PUBLIC_WORK_CATEGORIES).includes(input.categoryId)
    ? input.categoryId
    : PUBLIC_WORK_CATEGORIES.ROAD_RESURFACING;
  return Object.freeze({
    categoryId,
    label: String(input.label || '').trim() || categoryId.replace(/_/g, ' '),
    plainSummary: String(input.plainSummary || '').trim() || '',
    expectedDocumentTypes: Object.freeze(
      Array.isArray(input.expectedDocumentTypes) ? [...input.expectedDocumentTypes] : []
    ),
  });
}

/**
 * Reusable Status model constructor. Missing statuses are preserved as unknown/incomplete.
 */
export function buildStatusModel(input = {}) {
  return Object.freeze({
    tenderStatus: Object.values(TENDER_STATUSES).includes(input.tenderStatus)
      ? input.tenderStatus
      : TENDER_STATUSES.STATUS_UNKNOWN,
    workOrderStatus: Object.values(WORK_ORDER_STATUSES).includes(input.workOrderStatus)
      ? input.workOrderStatus
      : WORK_ORDER_STATUSES.INCOMPLETE_RECORD,
    statusBasis: String(input.statusBasis || '').trim() || 'No verification basis documented',
  });
}

/**
 * Reusable Effective Dates model constructor.
 * Never invents missing deadlines, effective dates, or verification timestamps.
 */
export function buildEffectiveDatesModel(input = {}) {
  const normalizeDate = (value) => {
    if (!value || typeof value !== 'string') return null;
    const trimmed = value.trim();
    return /^\d{4}-\d{2}-\d{2}/.test(trimmed) ? trimmed.slice(0, 10) : null;
  };
  return Object.freeze({
    publicationDate: normalizeDate(input.publicationDate),
    effectiveDate: normalizeDate(input.effectiveDate),
    verificationDate: normalizeDate(input.verificationDate),
    amendedAt: normalizeDate(input.amendedAt),
    expectedCompletionDate: normalizeDate(input.expectedCompletionDate),
    actualCompletionDate: normalizeDate(input.actualCompletionDate),
    validThroughDate: normalizeDate(input.validThroughDate),
  });
}

/**
 * Reusable Official Source Provenance constructor.
 */
export function buildSourceProvenance(input = {}) {
  return Object.freeze({
    sourceId: String(input.sourceId || '').trim(),
    title: String(input.title || '').trim() || 'Untitled official document',
    url: input.url ? String(input.url).trim() : null,
    authorityId: String(input.authorityId || '').trim() || null,
    publicationDate: input.publicationDate || null,
    verificationDate: input.verificationDate || null,
    documentHash: input.documentHash ? String(input.documentHash).trim() : null,
    supersedesSourceId: input.supersedesSourceId || null,
  });
}

export const AUTHORITIES_BY_ID = Object.freeze({
  'auth-ka-bbmp': buildAuthorityModel({
    authorityId: 'auth-ka-bbmp',
    name: 'Bruhat Bengaluru Mahanagara Palike (Engineering Division)',
    shortName: 'BBMP',
    departmentType: AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: 'IN-KA',
    portalBaseUrl: 'https://eproc.karnataka.gov.in',
  }),
  'auth-ka-mcc': buildAuthorityModel({
    authorityId: 'auth-ka-mcc',
    name: 'Mysuru City Corporation (Water Supply & Works)',
    shortName: 'MCC Mysuru',
    departmentType: AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: 'IN-KA',
    portalBaseUrl: 'https://eproc.karnataka.gov.in',
  }),
  'auth-mh-bmc': buildAuthorityModel({
    authorityId: 'auth-mh-bmc',
    name: 'Brihanmumbai Municipal Corporation (Stormwater Drains Dept)',
    shortName: 'BMC',
    departmentType: AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: 'IN-MH',
    portalBaseUrl: 'https://mahatenders.gov.in',
  }),
  'auth-up-lmc': buildAuthorityModel({
    authorityId: 'auth-up-lmc',
    name: 'Lucknow Municipal Corporation (Public Works Cell)',
    shortName: 'LMC',
    departmentType: AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: 'IN-UP',
    portalBaseUrl: 'https://etender.up.nic.in',
  }),
  'auth-dl-mcd': buildAuthorityModel({
    authorityId: 'auth-dl-mcd',
    name: 'Municipal Corporation of Delhi (Engineering — Rohini Zone)',
    shortName: 'MCD',
    departmentType: AUTHORITY_TYPES.MUNICIPAL_CORPORATION,
    jurisdictionCode: 'IN-DL',
    portalBaseUrl: 'https://govtprocurement.delhi.gov.in',
  }),
});

export const CATEGORIES_BY_ID = Object.freeze({
  [PUBLIC_WORK_CATEGORIES.FOOTPATH_ACCESSIBILITY]: buildCategoryModel({
    categoryId: PUBLIC_WORK_CATEGORIES.FOOTPATH_ACCESSIBILITY,
    label: 'Footpath & Tactile Accessibility',
    plainSummary: 'Paving, kerb ramps, tactile tiles, and pedestrian barrier clearance.',
    expectedDocumentTypes: ['NIT', 'Corrigendum', 'Work Order', 'Measurement Summary'],
  }),
  [PUBLIC_WORK_CATEGORIES.STORMWATER_DRAINAGE]: buildCategoryModel({
    categoryId: PUBLIC_WORK_CATEGORIES.STORMWATER_DRAINAGE,
    label: 'Stormwater Drainage & Desilting',
    plainSummary: 'Drain desilting, silt-trap construction, and safety grating replacement.',
    expectedDocumentTypes: ['NIT', 'Work Order', 'Pre/Post Desilting Log'],
  }),
  [PUBLIC_WORK_CATEGORIES.ROAD_RESURFACING]: buildCategoryModel({
    categoryId: PUBLIC_WORK_CATEGORIES.ROAD_RESURFACING,
    label: 'Road Resurfacing & Patching',
    plainSummary: 'Carriageway milling, bitumen resurfacing, and road marking.',
    expectedDocumentTypes: ['NIT', 'Work Order', 'Core Thickness Test Record'],
  }),
  [PUBLIC_WORK_CATEGORIES.DRINKING_WATER_PIPELINE]: buildCategoryModel({
    categoryId: PUBLIC_WORK_CATEGORIES.DRINKING_WATER_PIPELINE,
    label: 'Drinking Water Pipeline & Valve Repair',
    plainSummary: 'Distribution main replacement, pressure valves, and trench restoration.',
    expectedDocumentTypes: ['NIT', 'Work Order', 'Completion Certificate'],
  }),
  [PUBLIC_WORK_CATEGORIES.STREETLIGHTING]: buildCategoryModel({
    categoryId: PUBLIC_WORK_CATEGORIES.STREETLIGHTING,
    label: 'Streetlighting & Feeder Pillars',
    plainSummary: 'LED luminaire installation, pole earthing, and feeder timer repair.',
    expectedDocumentTypes: ['NIT', 'Work Order', 'Commissioning Sheet'],
  }),
});

/**
 * Jurisdiction-aware procurement & disclosure profiles (source-dated).
 */
export const JURISDICTION_PROFILES = Object.freeze({
  'IN-KA': Object.freeze({
    jurisdictionCode: 'IN-KA',
    stateName: 'Karnataka',
    portalName: 'Karnataka Public Procurement Portal (KPPP)',
    statutoryFramework: 'Karnataka Transparency in Public Procurements (KTPP) Act & Rules',
    sourceUrl: 'https://kppp.karnataka.gov.in/guidelines/public-disclosure',
    publicationDate: '2026-04-01',
    verificationDate: '2026-11-20',
    disclosureScope:
      'Tender notices, corrigenda, and award summaries are published on KPPP; ward-level work orders and measurement abstracts are published separately on ULB portals.',
    citizenRightsNote:
      'Citizens may inspect work-order details and measurement abstracts via municipal disclosure or RTI; missing portal uploads do not imply cancellation.',
  }),
  'IN-MH': Object.freeze({
    jurisdictionCode: 'IN-MH',
    stateName: 'Maharashtra',
    portalName: 'Mahatenders & Municipal Works Portal',
    statutoryFramework: 'Maharashtra Municipal Corporations Act & State e-Tendering Manual',
    sourceUrl: 'https://mahatenders.gov.in/nicgep/app?page=BiddersManualKit',
    publicationDate: '2026-03-15',
    verificationDate: '2026-11-10',
    disclosureScope:
      'Clustered/bundled ward contracts sometimes publish a combined financial cap across multiple sub-works.',
    citizenRightsNote:
      'When a work order is part of a multi-ward cluster, ward-level expenditure cannot be assumed 1:1 without disaggregated billing.',
  }),
  'IN-UP': Object.freeze({
    jurisdictionCode: 'IN-UP',
    stateName: 'Uttar Pradesh',
    portalName: 'UP e-Tender & Nagar Nigam Works Bulletin',
    statutoryFramework: 'UP Municipal Corporation Procurement Guidelines',
    sourceUrl: 'https://etender.up.nic.in/nicgep/app?page=StandardTenderDocuments',
    publicationDate: '2026-02-10',
    verificationDate: '2026-04-05',
    disclosureScope:
      'Tender awards may appear on the state e-tender portal before local municipal divisions upload signed work orders or completion targets.',
    citizenRightsNote:
      'If a work order date or completion deadline is absent from published records, treat the schedule as unpublished rather than overdue or exempt.',
  }),
  'IN-DL': Object.freeze({
    jurisdictionCode: 'IN-DL',
    stateName: 'Delhi (NCT)',
    portalName: 'Delhi Govt e-Procurement & MCD Engineering Portal',
    statutoryFramework: 'CPWD Works Manual & MCD Engineering Disclosure Circular',
    sourceUrl: 'https://govtprocurement.delhi.gov.in/nicgep/app?page=StandardBidding',
    publicationDate: '2026-05-12',
    verificationDate: '2026-11-28',
    disclosureScope:
      'Same tender ID may be mirrored between zonal MCD registries and Smart City / Delhi Govt dashboards.',
    citizenRightsNote:
      'Mirrored listings sharing a tender or work-order reference must be deduplicated before summing budgets or counting active works.',
  }),
});

/**
 * Contextual glossary mapped to plain-language explanations and journey steps.
 */
export const PUBLIC_WORKS_GLOSSARY = Object.freeze([
  {
    termId: 'nit',
    term: 'Notice Inviting Tender (NIT)',
    plainMeaning:
      'The first official public notice inviting contractors to bid for a specific repair or construction job.',
    whyItMatters:
      'Confirms what work was originally advertised, estimated cost, and which authority issued it.',
    stepKeys: ['step1', 'step2'],
    sourceUrl: 'https://doe.gov.in/manuals-and-guidelines-procurement',
    publicationDate: '2026-01-15',
  },
  {
    termId: 'corrigendum',
    term: 'Corrigendum & Supersession',
    plainMeaning:
      'An official correction or update to a tender notice (for example, changing a deadline, material spec, or quantity).',
    whyItMatters:
      'Older notices become superseded—you should check both the latest rule and what changed from earlier versions.',
    stepKeys: ['step2'],
    sourceUrl: 'https://kppp.karnataka.gov.in/guidelines/public-disclosure',
    publicationDate: '2026-04-01',
  },
  {
    termId: 'work_order',
    term: 'Work Order (WO) & Letter of Acceptance (LoA)',
    plainMeaning:
      'A Letter of Acceptance confirms the selected bidder; the Work Order gives the contractor formal permission to start work on site.',
    whyItMatters:
      'A tender award alone does not mean site work has started—look for a dated Work Order reference.',
    stepKeys: ['step2', 'step3'],
    sourceUrl: 'https://govtprocurement.delhi.gov.in/nicgep/app?page=StandardBidding',
    publicationDate: '2026-05-12',
  },
  {
    termId: 'dlp',
    term: 'Defect Liability Period (DLP)',
    plainMeaning:
      'A warranty period after completion during which the contractor must repair defects from poor workmanship at no extra public cost.',
    whyItMatters:
      'Only applies if explicitly stated in the signed work-order clauses and after a verified completion date.',
    stepKeys: ['step2', 'step4', 'step5'],
    sourceUrl: 'https://doe.gov.in/manuals-and-guidelines-procurement',
    publicationDate: '2026-01-15',
  },
  {
    termId: 'non_comparable_spend',
    term: 'Non-Comparable / Bundled Spend',
    plainMeaning:
      'When reported spending covers a multi-ward cluster or annual rate contract rather than one single street project.',
    whyItMatters:
      'Dividing or comparing bundled spending against a single tender estimate creates misleading percentages.',
    stepKeys: ['step3', 'step5'],
    sourceUrl: 'https://mahatenders.gov.in/nicgep/app?page=BiddersManualKit',
    publicationDate: '2026-03-15',
  },
  {
    termId: 'unverified_observation',
    term: 'Citizen Observation vs. Official Verification',
    plainMeaning:
      'Field notes submitted by residents describe visible site conditions but are not official engineering certifications.',
    whyItMatters:
      'Keeping official records and citizen notes clearly separated prevents unverified claims from looking like government rulings.',
    stepKeys: ['step3', 'step4', 'step5'],
    sourceUrl: 'https://kppp.karnataka.gov.in/guidelines/public-disclosure',
    publicationDate: '2026-04-01',
  },
]);

/**
 * Citizen site-verification checklist (PII-free, objective physical observations).
 */
export const CITIZEN_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-display-board',
    label: 'Public project information board is visible near the work corridor',
    plainHint: 'Boards usually list the tender/work-order number, engineer designation, and start date.',
  },
  {
    id: 'chk-work-order-match',
    label: 'Work-order reference on site matches the official record shown here',
    plainHint: 'Note if no work-order number is shown or if a different number appears.',
  },
  {
    id: 'chk-safety-barriers',
    label: 'Pedestrian safety barricades, ramps, or reflective tape are placed around open trenches',
    plainHint: 'Record objective conditions only; avoid photographing faces, number plates, or private homes.',
  },
  {
    id: 'chk-source-checked',
    label: 'Opened or saved the dated official source link & supersession history',
    plainHint: 'Helpful if you later prepare an RTI request or grievance packet.',
  },
]);

/**
 * Journey steps for plain-language guided navigation.
 */
export const JOURNEY_STEPS = Object.freeze([
  { id: 'step1', number: 1, titleKey: 'journey.step1Title', descKey: 'journey.step1Desc' },
  { id: 'step2', number: 2, titleKey: 'journey.step2Title', descKey: 'journey.step2Desc' },
  { id: 'step3', number: 3, titleKey: 'journey.step3Title', descKey: 'journey.step3Desc' },
  { id: 'step4', number: 4, titleKey: 'journey.step4Title', descKey: 'journey.step4Desc' },
  { id: 'step5', number: 5, titleKey: 'journey.step5Title', descKey: 'journey.step5Desc' },
]);

/**
 * Realistic synthetic fixtures covering:
 * 1) Amended notice + supersession history + extracted clauses (IN-KA BBMP)
 * 2) Conflicting tender vs. work-order dates + bundled non-comparable spend (IN-MH BMC)
 * 3) Stale verification (>90 days) + incomplete missing work-order/deadline fields (IN-UP LMC)
 * 4 & 5) Duplicate records sharing tenderRef across municipal & dashboard feeds (IN-DL MCD)
 * 6) Completed and verified record with DLP clause traced to completion certificate (IN-KA MCC)
 */
export const RAW_PUBLIC_WORKS_FIXTURES = Object.freeze([
  {
    projectId: 'PW-KA-BLR-2026-101',
    title: 'Footpath Restoration and Tactile Paving on 14th Main Corridor',
    plainSummary:
      'Rebuilding broken footpath slabs, adding kerb ramps for wheelchair access, and laying tactile guide tiles along a 1.2 km stretch.',
    authority: AUTHORITIES_BY_ID['auth-ka-bbmp'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-KA',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      ulbOrBlock: 'BBMP Mahadevapura Zone',
      wardCode: '150',
      wardLabel: 'Ward 150 - Bellandur',
      approximateCorridor: '14th Main Road (Junction A to Bus Stop Corridor)',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.FOOTPATH_ACCESSIBILITY],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AMENDED,
      workOrderStatus: WORK_ORDER_STATUSES.IN_PROGRESS,
      statusBasis: 'Official KPPP Corrigendum-1 & BBMP Engineering Work Order Register',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-06-10',
      effectiveDate: '2026-07-22',
      verificationDate: '2026-11-20',
      amendedAt: '2026-06-28',
      expectedCompletionDate: '2027-01-31',
      actualCompletionDate: null,
      validThroughDate: '2027-01-31',
    }),
    tenderRef: 'BBMP/W150/TND/2026-14',
    workOrderRef: 'WO-2026-W150-091',
    contractorDisplayName: 'Kaveri Infra Works (Synthetic Fixture)',
    sanctionedAmountInr: 4500000,
    disbursedAmountInr: 2250000,
    spendScopeComparable: true,
    spendComparisonNote: null,
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-ka-101-nit',
        title: 'Original NIT: Footpath Restoration Ward 150',
        url: 'https://eproc.karnataka.gov.in/nit/BBMP-W150-TND-2026-14',
        authorityId: 'auth-ka-bbmp',
        publicationDate: '2026-06-10',
        verificationDate: '2026-11-20',
        documentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      }),
      buildSourceProvenance({
        sourceId: 'src-ka-101-corr1',
        title: 'Corrigendum-1: Tactile Tile Thickness & Bid Extension',
        url: 'https://eproc.karnataka.gov.in/corrigendum/BBMP-W150-TND-2026-14-C1',
        authorityId: 'auth-ka-bbmp',
        publicationDate: '2026-06-28',
        verificationDate: '2026-11-20',
        documentHash: '8b7df143d91c716ecfa5fc1730022f6b421b05cedee8fd52b1fc65a96030ad52',
        supersedesSourceId: 'src-ka-101-nit',
      }),
      buildSourceProvenance({
        sourceId: 'src-ka-101-wo',
        title: 'Issued Work Order WO-2026-W150-091',
        url: 'https://bbmp.gov.in/works/orders/WO-2026-W150-091',
        authorityId: 'auth-ka-bbmp',
        publicationDate: '2026-07-22',
        verificationDate: '2026-11-20',
        documentHash: '4f2d18c78a902e5e287be3e3d49f2a15f8f92e1a12d54a0d542e61d2f8791a03',
      }),
    ],
    supersessionHistory: [
      {
        version: 1,
        sourceId: 'src-ka-101-nit',
        publishedAt: '2026-06-10',
        status: 'superseded',
        supersededBy: 'src-ka-101-corr1',
        supersededAt: '2026-06-28',
        summary: 'Original NIT specified 40mm precast slabs and bid close 2026-06-30.',
        changedFields: ['bidClosingDate', 'tactileTileThicknessMm'],
      },
      {
        version: 2,
        sourceId: 'src-ka-101-corr1',
        publishedAt: '2026-06-28',
        status: 'active',
        supersededBy: null,
        supersededAt: null,
        summary:
          'Corrigendum-1 updated tactile guide tile thickness to 60mm M40 grade and extended bid close to 2026-07-08.',
        changedFields: ['bidClosingDate', 'tactileTileThicknessMm'],
      },
    ],
    extractedClauses: [
      {
        clauseId: 'cl-ka-101-dlp',
        title: 'Defect Liability Period (24 Months)',
        clauseText:
          'Clause 14.2: Contractor remains responsible for joint settlement or broken kerb blocks for 24 months from certified completion.',
        sourceId: 'src-ka-101-wo',
        publicationDate: '2026-07-22',
        verificationStatus: 'verified_clause',
        reviewedByRole: 'civic_reviewer',
      },
      {
        clauseId: 'cl-ka-101-ramp',
        title: 'Kerb Ramp Slope Extraction (Pending Review)',
        clauseText:
          'Extracted draft text from BoQ annexure mentions 1:12 ramp gradient at 8 crossings; exact crossing count requires human verification against drawing sheet 3.',
        sourceId: 'src-ka-101-corr1',
        publicationDate: '2026-06-28',
        verificationStatus: 'pending_human_review',
        reviewedByRole: null,
      },
    ],
    milestones: [
      {
        milestoneId: 'ms-ka-101-1',
        sequence: 1,
        title: 'Work order issued & site demarcation',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-08-05',
        reportedCompletionDate: '2026-08-04',
        verificationDate: '2026-08-12',
        sourceId: 'src-ka-101-wo',
      },
      {
        milestoneId: 'ms-ka-101-2',
        sequence: 2,
        title: 'Sub-base compaction & kerb stone alignment (0.6 km east side)',
        status: MILESTONE_STATUSES.IN_PROGRESS,
        targetDate: '2026-11-15',
        reportedCompletionDate: null,
        verificationDate: '2026-11-20',
        sourceId: 'src-ka-101-wo',
      },
      {
        milestoneId: 'ms-ka-101-3',
        sequence: 3,
        title: '60mm tactile tile laying & 8 accessible kerb ramps',
        status: MILESTONE_STATUSES.PLANNED,
        targetDate: '2027-01-10',
        reportedCompletionDate: null,
        verificationDate: null,
        sourceId: 'src-ka-101-corr1',
      },
      {
        milestoneId: 'ms-ka-101-4',
        sequence: 4,
        title: 'Final third-party quality test & completion certificate',
        status: MILESTONE_STATUSES.PLANNED,
        targetDate: '2027-01-31',
        reportedCompletionDate: null,
        verificationDate: null,
        sourceId: 'src-ka-101-wo',
      },
    ],
    seedObservations: [
      {
        observationId: 'obs-seed-ka-101',
        projectId: 'PW-KA-BLR-2026-101',
        observedDate: '2026-12-04',
        condition: 'work_active_matches_board',
        corridorNote: 'Kerb stones laid along east stretch near Junction A; project board displays WO-2026-W150-091.',
        recordOrigin: 'citizen_observation',
        uncertaintyLabel: 'Citizen-Submitted — Unverified Field Observation',
        reviewStatus: 'approved',
      },
    ],
    seedReviewItems: [
      {
        reviewId: 'rev-seed-ka-clause',
        projectId: 'PW-KA-BLR-2026-101',
        reviewType: REVIEW_TYPES.EXTRACTED_CLAUSE,
        title: 'Verify BoQ Annexure extracted 1:12 kerb ramp count (8 crossings)',
        summary: 'Automated text extraction flagged 8 crossings; reviewer should check against Sheet 3 before marking verified.',
        proposedSourceUrl: 'https://eproc.karnataka.gov.in/corrigendum/BBMP-W150-TND-2026-14-C1',
        submittedAt: '2026-11-21T10:00:00Z',
        decision: REVIEW_DECISIONS.PENDING,
        targetClauseId: 'cl-ka-101-ramp',
      },
    ],
  },

  {
    projectId: 'PW-MH-MUM-2026-204',
    title: 'Stormwater Drain Desilting & Grating Replacement (K/West Cluster)',
    plainSummary:
      'Removing accumulated silt from roadside stormwater drains and replacing broken cast-iron gratings before monsoon peaks.',
    authority: AUTHORITIES_BY_ID['auth-mh-bmc'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      district: 'Mumbai Suburban',
      ulbOrBlock: 'BMC K/West Ward Office',
      wardCode: '64',
      wardLabel: 'Ward 64 - K/West',
      approximateCorridor: 'SV Road & Link Road Feeder Drains (Section II)',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.STORMWATER_DRAINAGE],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AWARDED,
      workOrderStatus: WORK_ORDER_STATUSES.IN_PROGRESS,
      statusBasis: 'Mahatenders LoA & BMC K/West Ward Cluster Work Order',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-05-20',
      effectiveDate: '2026-06-15',
      verificationDate: '2026-11-10',
      amendedAt: null,
      expectedCompletionDate: '2027-01-15',
      actualCompletionDate: null,
      validThroughDate: null,
    }),
    tenderRef: 'BMC/KW/2026-88',
    workOrderRef: 'WO-2026-KW-304',
    contractorDisplayName: 'Konkan Civic Desilting Consortium (Synthetic Fixture)',
    sanctionedAmountInr: 6200000,
    disbursedAmountInr: 5800000,
    spendScopeComparable: false,
    spendComparisonNote:
      'Reported disbursement (INR 58,00,000) covers a multi-ward K/West cluster bill; cannot be compared 1:1 with Ward 64 tender estimate (INR 62,00,000).',
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-mh-204-loa',
        title: 'Letter of Acceptance BMC/KW/2026-88 (Completion cited: 2026-11-30)',
        url: 'https://mahatenders.gov.in/awards/BMC-KW-2026-88',
        authorityId: 'auth-mh-bmc',
        publicationDate: '2026-05-20',
        verificationDate: '2026-11-10',
        documentHash: '1a8c90f223bc4d9e8a1241c6c84a83b19f02a3c4567890abcdef1234567890ab',
      }),
      buildSourceProvenance({
        sourceId: 'src-mh-204-wo',
        title: 'Work Order WO-2026-KW-304 (Completion cited: 2027-01-15)',
        url: 'https://portal.mcgm.gov.in/works/WO-2026-KW-304',
        authorityId: 'auth-mh-bmc',
        publicationDate: '2026-06-15',
        verificationDate: '2026-11-10',
        documentHash: '2b9d01f334cd5e0f9b2352d7d95b94c20a13b4d5678901bcdef2345678901bc',
      }),
    ],
    supersessionHistory: [],
    sourceConflicts: [
      {
        conflictId: 'conf-mh-204-deadline',
        field: 'expectedCompletionDate',
        description:
          'LoA (2026-05-20) states completion target 2026-11-30, whereas Work Order (2026-06-15) lists 2027-01-15 with no published extension order.',
        sourceIds: ['src-mh-204-loa', 'src-mh-204-wo'],
        severity: 'high',
        resolved: false,
      },
    ],
    extractedClauses: [
      {
        clauseId: 'cl-mh-204-ld',
        title: 'Liquidated Damages / Delay Penalty Clause (Unverified)',
        clauseText:
          'Scanned annexure fragment references 0.5% weekly deduction cap; numerical threshold blurred in scan and requires human review.',
        sourceId: 'src-mh-204-wo',
        publicationDate: '2026-06-15',
        verificationStatus: 'pending_human_review',
        reviewedByRole: null,
      },
    ],
    milestones: [
      {
        milestoneId: 'ms-mh-204-1',
        sequence: 1,
        title: 'Pre-monsoon primary drain desilting',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-07-01',
        reportedCompletionDate: '2026-06-29',
        verificationDate: '2026-07-10',
        sourceId: 'src-mh-204-wo',
      },
      {
        milestoneId: 'ms-mh-204-2',
        sequence: 2,
        title: 'Heavy-duty grating replacement along Link Road',
        status: MILESTONE_STATUSES.DISPUTED,
        targetDate: '2026-11-30',
        reportedCompletionDate: null,
        verificationDate: '2026-11-10',
        sourceId: 'src-mh-204-loa',
      },
    ],
    seedObservations: [
      {
        observationId: 'obs-seed-mh-204',
        projectId: 'PW-MH-MUM-2026-204',
        observedDate: '2026-12-02',
        condition: 'safety_barrier_missing',
        corridorNote: 'Three drain grating bays near Bus Stop 4 had temporary wooden planks instead of cast-iron covers.',
        recordOrigin: 'citizen_observation',
        uncertaintyLabel: 'Citizen-Submitted — Corroboration Needed',
        reviewStatus: 'approved',
      },
    ],
    seedReviewItems: [
      {
        reviewId: 'rev-seed-mh-conflict',
        projectId: 'PW-MH-MUM-2026-204',
        reviewType: REVIEW_TYPES.CONFLICT,
        title: 'Deadline discrepancy: LoA (2026-11-30) vs Work Order (2027-01-15)',
        summary: 'Two dated official documents state different completion dates with no uploaded amendment circular.',
        proposedSourceUrl: 'https://portal.mcgm.gov.in/works/WO-2026-KW-304',
        submittedAt: '2026-11-12T08:30:00Z',
        decision: REVIEW_DECISIONS.PENDING,
      },
    ],
  },

  {
    projectId: 'PW-UP-LKO-2026-309',
    title: 'Ward 42 Internal Road Bitumen Resurfacing (Sector C)',
    plainSummary:
      'Resurfacing worn internal residential collector roads; tender award is listed but work-order and completion schedule records are missing.',
    authority: AUTHORITIES_BY_ID['auth-up-lmc'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      ulbOrBlock: 'Lucknow Municipal Corporation',
      wardCode: '42',
      wardLabel: 'Ward 42 - Gomti Nagar Sector C',
      approximateCorridor: 'Sector C Collector Loop',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.ROAD_RESURFACING],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AWARDED,
      workOrderStatus: WORK_ORDER_STATUSES.INCOMPLETE_RECORD,
      statusBasis: 'UP e-Tender award summary only; local Work Order document not found in public portal',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-02-10',
      effectiveDate: null,
      verificationDate: '2026-04-05',
      amendedAt: null,
      expectedCompletionDate: null,
      actualCompletionDate: null,
      validThroughDate: null,
    }),
    tenderRef: 'LMC/Z3/2026/T-309',
    workOrderRef: null,
    contractorDisplayName: null,
    sanctionedAmountInr: 2850000,
    disbursedAmountInr: null,
    spendScopeComparable: false,
    spendComparisonNote: 'Disbursed spend and work-order ledger are missing from published portal records.',
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-up-309-award',
        title: 'UP e-Tender Bid Evaluation & Award Summary LMC/Z3/2026/T-309',
        url: 'https://etender.up.nic.in/awards/LMC-Z3-2026-T-309',
        authorityId: 'auth-up-lmc',
        publicationDate: '2026-02-10',
        verificationDate: '2026-04-05',
        documentHash: '7c3a92d10e44f551a88bc990123ef4567890abcd1234ef567890abcd1234ef56',
      }),
    ],
    supersessionHistory: [],
    extractedClauses: [],
    milestones: [
      {
        milestoneId: 'ms-up-309-1',
        sequence: 1,
        title: 'Tender award published on UP e-Tender portal',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-02-10',
        reportedCompletionDate: '2026-02-10',
        verificationDate: '2026-04-05',
        sourceId: 'src-up-309-award',
      },
      {
        milestoneId: 'ms-up-309-2',
        sequence: 2,
        title: 'Work order issuance & physical start',
        status: MILESTONE_STATUSES.UNVERIFIED,
        targetDate: null,
        reportedCompletionDate: null,
        verificationDate: null,
        sourceId: 'src-up-309-award',
      },
    ],
    seedObservations: [],
    seedReviewItems: [],
  },

  {
    projectId: 'PW-DL-MCD-2026-412',
    title: 'LED Streetlighting Upgrade on Rohini Sector-7 Feeder Roads',
    plainSummary:
      'Replacing sodium vapour fixtures with LED luminaires and repairing feeder control boxes along Sector-7 approach roads.',
    authority: AUTHORITIES_BY_ID['auth-dl-mcd'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-DL',
      state: 'Delhi (NCT)',
      district: 'North West Delhi',
      ulbOrBlock: 'MCD Rohini Zone',
      wardCode: '118',
      wardLabel: 'Ward 118 - Rohini Sector 7',
      approximateCorridor: 'Sector-7 Main Spine & Feeder B',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.STREETLIGHTING],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AWARDED,
      workOrderStatus: WORK_ORDER_STATUSES.IN_PROGRESS,
      statusBasis: 'MCD Engineering Portal Work Order Register',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-08-18',
      effectiveDate: '2026-09-05',
      verificationDate: '2026-11-28',
      amendedAt: null,
      expectedCompletionDate: '2027-01-20',
      actualCompletionDate: null,
      validThroughDate: '2027-01-20',
    }),
    tenderRef: 'MCD/ROH/2026/T-412',
    workOrderRef: 'WO/MCD/2026/889',
    contractorDisplayName: 'Yamuna Electrotech Services (Synthetic Fixture)',
    sanctionedAmountInr: 1920000,
    disbursedAmountInr: 960000,
    spendScopeComparable: true,
    spendComparisonNote: null,
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-dl-412-wo',
        title: 'MCD Work Order WO/MCD/2026/889 (Rohini Sector-7 LED Upgrade)',
        url: 'https://govtprocurement.delhi.gov.in/orders/WO-MCD-2026-889',
        authorityId: 'auth-dl-mcd',
        publicationDate: '2026-09-05',
        verificationDate: '2026-11-28',
        documentHash: '9d4e12f01a88c224b99cd334567ef8901234abcd5678ef901234abcd5678ef90',
      }),
    ],
    supersessionHistory: [],
    extractedClauses: [
      {
        clauseId: 'cl-dl-412-warranty',
        title: '5-Year Luminaire Replacement Clause',
        clauseText: 'Clause 9: LED drivers and fixtures carry a 60-month replacement obligation per NIT specification.',
        sourceId: 'src-dl-412-wo',
        publicationDate: '2026-09-05',
        verificationStatus: 'verified_clause',
        reviewedByRole: 'civic_reviewer',
      },
    ],
    milestones: [
      {
        milestoneId: 'ms-dl-412-1',
        sequence: 1,
        title: 'Pole earthing inspection & feeder timer replacement',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-10-15',
        reportedCompletionDate: '2026-10-14',
        verificationDate: '2026-10-20',
        sourceId: 'src-dl-412-wo',
      },
      {
        milestoneId: 'ms-dl-412-2',
        sequence: 2,
        title: 'Installation of 140 LED luminaires along Sector-7 Spine',
        status: MILESTONE_STATUSES.IN_PROGRESS,
        targetDate: '2027-01-20',
        reportedCompletionDate: null,
        verificationDate: '2026-11-28',
        sourceId: 'src-dl-412-wo',
      },
    ],
    seedObservations: [],
    seedReviewItems: [],
  },

  {
    projectId: 'PW-DL-MCD-2026-412-DUP',
    title: 'Rohini Sector-7 Streetlight LED Conversion (Mirrored Feed Copy)',
    plainSummary:
      'Duplicate portal mirror sharing the same tender and work-order reference as PW-DL-MCD-2026-412 with older verification metadata.',
    authority: AUTHORITIES_BY_ID['auth-dl-mcd'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-DL',
      state: 'Delhi (NCT)',
      district: 'North West Delhi',
      ulbOrBlock: 'MCD Rohini Zone',
      wardCode: '118',
      wardLabel: 'Ward 118 - Rohini Sector 7',
      approximateCorridor: 'Sector-7 Main Spine',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.STREETLIGHTING],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AWARDED,
      workOrderStatus: WORK_ORDER_STATUSES.ISSUED,
      statusBasis: 'Mirrored State Dashboard Feed (Older Snapshot)',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-09-05',
      effectiveDate: '2026-09-05',
      verificationDate: '2026-09-10',
      amendedAt: null,
      expectedCompletionDate: '2027-01-20',
      actualCompletionDate: null,
      validThroughDate: null,
    }),
    tenderRef: 'MCD/ROH/2026/T-412',
    workOrderRef: 'WO/MCD/2026/889',
    contractorDisplayName: 'Yamuna Electrotech Services (Synthetic Fixture)',
    sanctionedAmountInr: 1920000,
    disbursedAmountInr: null,
    spendScopeComparable: false,
    spendComparisonNote: 'Mirrored record without updated disbursement breakdown; verify against primary MCD entry.',
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-dl-412-mirror',
        title: 'Delhi Open Works Mirror Entry T-412',
        url: 'https://delhi.gov.in/open-works/MCD-ROH-2026-T-412',
        authorityId: 'auth-dl-mcd',
        publicationDate: '2026-09-05',
        verificationDate: '2026-09-10',
        documentHash: '0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f0',
      }),
    ],
    supersessionHistory: [],
    extractedClauses: [],
    milestones: [
      {
        milestoneId: 'ms-dl-412-dup-1',
        sequence: 1,
        title: 'Work order logged in state dashboard',
        status: MILESTONE_STATUSES.UNVERIFIED,
        targetDate: '2026-09-05',
        reportedCompletionDate: null,
        verificationDate: null,
        sourceId: 'src-dl-412-mirror',
      },
    ],
    seedObservations: [],
    seedReviewItems: [],
  },

  {
    projectId: 'PW-KA-MYS-2026-508',
    title: 'Ward 18 Drinking Water Distribution Valve & Trench Restoration',
    plainSummary:
      'Replaced leaking sluice valves on the Ward 18 water main and restored the road trench with concrete interlocking blocks.',
    authority: AUTHORITIES_BY_ID['auth-ka-mcc'],
    geography: buildGeographyModel({
      jurisdictionCode: 'IN-KA',
      state: 'Karnataka',
      district: 'Mysuru',
      ulbOrBlock: 'Mysuru City Corporation',
      wardCode: '18',
      wardLabel: 'Ward 18 - Kuvempunagar North',
      approximateCorridor: '3rd Cross Distribution Line',
    }),
    category: CATEGORIES_BY_ID[PUBLIC_WORK_CATEGORIES.DRINKING_WATER_PIPELINE],
    status: buildStatusModel({
      tenderStatus: TENDER_STATUSES.AWARDED,
      workOrderStatus: WORK_ORDER_STATUSES.COMPLETED,
      statusBasis: 'MCC Completion Certificate CC-2026-W18-19',
    }),
    effectiveDates: buildEffectiveDatesModel({
      publicationDate: '2026-07-01',
      effectiveDate: '2026-07-20',
      verificationDate: '2026-12-05',
      amendedAt: null,
      expectedCompletionDate: '2026-11-25',
      actualCompletionDate: '2026-11-22',
      validThroughDate: '2027-11-22',
    }),
    tenderRef: 'MCC/W18/WS/2026-508',
    workOrderRef: 'WO-MCC-2026-508',
    contractorDisplayName: 'Cauvery Pipe & Civil Works (Synthetic Fixture)',
    sanctionedAmountInr: 1450000,
    disbursedAmountInr: 1410000,
    spendScopeComparable: true,
    spendComparisonNote: null,
    officialSources: [
      buildSourceProvenance({
        sourceId: 'src-ka-508-wo',
        title: 'Work Order WO-MCC-2026-508',
        url: 'https://eproc.karnataka.gov.in/orders/WO-MCC-2026-508',
        authorityId: 'auth-ka-mcc',
        publicationDate: '2026-07-20',
        verificationDate: '2026-12-05',
        documentHash: '5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b',
      }),
      buildSourceProvenance({
        sourceId: 'src-ka-508-cc',
        title: 'Completion Certificate CC-2026-W18-19',
        url: 'https://mysurucity.mrc.gov.in/certificates/CC-2026-W18-19',
        authorityId: 'auth-ka-mcc',
        publicationDate: '2026-11-24',
        verificationDate: '2026-12-05',
        documentHash: '6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c',
      }),
    ],
    supersessionHistory: [],
    extractedClauses: [
      {
        clauseId: 'cl-ka-508-dlp',
        title: '12-Month Trench & Valve Defect Liability Period',
        clauseText:
          'Clause 11: Contractor must rectify valve gland leaks or trench settlement through 2027-11-22 based on Completion Certificate CC-2026-W18-19.',
        sourceId: 'src-ka-508-cc',
        publicationDate: '2026-11-24',
        verificationStatus: 'verified_clause',
        reviewedByRole: 'civic_reviewer',
      },
    ],
    milestones: [
      {
        milestoneId: 'ms-ka-508-1',
        sequence: 1,
        title: 'Sluice valve replacement & pressure test',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-09-30',
        reportedCompletionDate: '2026-09-28',
        verificationDate: '2026-10-03',
        sourceId: 'src-ka-508-wo',
      },
      {
        milestoneId: 'ms-ka-508-2',
        sequence: 2,
        title: 'Interlocking trench restoration & completion certificate',
        status: MILESTONE_STATUSES.VERIFIED_COMPLETE,
        targetDate: '2026-11-25',
        reportedCompletionDate: '2026-11-22',
        verificationDate: '2026-12-05',
        sourceId: 'src-ka-508-cc',
      },
    ],
    seedObservations: [
      {
        observationId: 'obs-seed-ka-508',
        projectId: 'PW-KA-MYS-2026-508',
        observedDate: '2026-12-08',
        condition: 'completed_as_reported',
        corridorNote: 'Trench surface is level with interlocking pavers; no standing water near valve chamber.',
        recordOrigin: 'citizen_observation',
        uncertaintyLabel: 'Citizen-Submitted — Independent Site Check',
        reviewStatus: 'approved',
      },
    ],
    seedReviewItems: [],
  },
]);

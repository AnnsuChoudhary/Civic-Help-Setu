/**
 * Reusable domain models, realistic recall fixtures, contextual glossary, and
 * human-review seed records for Issue #3823:
 * Consumer Product Recall and Unsafe Goods Public Alert Aggregator.
 *
 * Design principles:
 * - Every public record carries dated source metadata (`officialSourceUrl`,
 *   `publicationDate`, `verificationDate`, `supersessionHistory`).
 * - Missing fields (`null`, empty arrays, `unknown` jurisdiction) are preserved
 *   transparently and never backfilled by inference.
 * - Official regulator/manufacturer records are strictly separated from
 *   unverified user-submitted observations.
 */

export const RECALL_RECORD_ORIGINS = Object.freeze({
  OFFICIAL_REGULATOR: 'official_regulator',
  OFFICIAL_MANUFACTURER: 'official_manufacturer',
  USER_OBSERVATION: 'user_observation',
});

export const RECALL_STATUSES = Object.freeze([
  'active_recall',
  'amended',
  'superseded',
  'closed_resolved',
  'conflicting_notice',
  'awaiting_verification',
  'unavailable',
]);

export const HAZARD_SEVERITIES = Object.freeze([
  'critical_safety',
  'moderate_hazard',
  'advisory_precaution',
  'unspecified',
]);

export const REMEDY_TYPES = Object.freeze([
  'stop_use_return_refund',
  'free_repair_replacement',
  'batch_quarantine_dispose',
  'dealer_inspection',
  'not_specified',
]);

export const HUMAN_REVIEW_CATEGORIES = Object.freeze([
  'correction',
  'conflict_resolution',
  'extracted_clause',
  'sensitive_submission',
]);

export const HUMAN_REVIEW_DECISIONS = Object.freeze([
  'pending_review',
  'approved',
  'needs_clarification',
  'rejected',
]);

export const PRODUCT_CATEGORIES = Object.freeze([
  {
    id: 'kitchen_household',
    label: 'Kitchen & Household Appliances',
    plainLabel: 'Cookers, heaters & home appliances',
  },
  {
    id: 'food_infant_nutrition',
    label: 'Packaged Food & Infant Nutrition',
    plainLabel: 'Packaged food, formula & drinks',
  },
  {
    id: 'medicines_medical_devices',
    label: 'Medicines & Home Medical Devices',
    plainLabel: 'Syrups, tablets & home medical devices',
  },
  {
    id: 'helmets_automotive',
    label: 'Helmets & Automotive Safety Gear',
    plainLabel: 'Helmets, child seats & vehicle parts',
  },
  {
    id: 'electronics_chargers',
    label: 'Electronics, Batteries & Chargers',
    plainLabel: 'Adapters, power banks & cables',
  },
  {
    id: 'toys_child_products',
    label: 'Toys & Children’s Products',
    plainLabel: 'Toys, cribs & children’s items',
  },
]);

export const RECALL_AUTHORITIES = Object.freeze({
  ccpa: Object.freeze({
    id: 'ccpa',
    shortCode: 'CCPA',
    name: 'Central Consumer Protection Authority (CCPA)',
    authorityType: 'regulator',
    jurisdictionScope: 'National',
    officialPortalUrl: 'https://consumeraffairs.gov.in',
    helpline: '1915 (National Consumer Helpline)',
    verificationDate: '2026-11-28',
  }),
  fssai: Object.freeze({
    id: 'fssai',
    shortCode: 'FSSAI',
    name: 'Food Safety and Standards Authority of India (FSSAI)',
    authorityType: 'regulator',
    jurisdictionScope: 'National',
    officialPortalUrl: 'https://fssai.gov.in',
    helpline: '1800-11-2100',
    verificationDate: '2026-11-20',
  }),
  bis: Object.freeze({
    id: 'bis',
    shortCode: 'BIS',
    name: 'Bureau of Indian Standards (BIS)',
    authorityType: 'standards_body',
    jurisdictionScope: 'National',
    officialPortalUrl: 'https://www.bis.gov.in',
    helpline: '011-23230131',
    verificationDate: '2026-11-25',
  }),
  cdsco: Object.freeze({
    id: 'cdsco',
    shortCode: 'CDSCO',
    name: 'Central Drugs Standard Control Organisation (CDSCO)',
    authorityType: 'regulator',
    jurisdictionScope: 'National',
    officialPortalUrl: 'https://cdsco.gov.in',
    helpline: '1800-11-1454',
    verificationDate: '2026-11-22',
  }),
  mh_fda: Object.freeze({
    id: 'mh_fda',
    shortCode: 'MH-FDA',
    name: 'Food and Drug Administration, Maharashtra',
    authorityType: 'regulator',
    jurisdictionScope: 'State (Maharashtra)',
    officialPortalUrl: 'https://fda.maharashtra.gov.in',
    helpline: '1800-22-2365',
    verificationDate: '2026-11-18',
  }),
  tn_cfs: Object.freeze({
    id: 'tn_cfs',
    shortCode: 'TN-FS',
    name: 'Tamil Nadu Food Safety & Consumer Safety Wing',
    authorityType: 'regulator',
    jurisdictionScope: 'State / District (Tamil Nadu)',
    officialPortalUrl: 'https://foodsafety.tn.gov.in',
    helpline: '9444042322',
    verificationDate: '2026-11-15',
  }),
  manufacturer_voluntary: Object.freeze({
    id: 'manufacturer_voluntary',
    shortCode: 'MFR-NOTICE',
    name: 'Manufacturer Voluntary Recall Bulletin (Cross-Checked)',
    authorityType: 'manufacturer_voluntary',
    jurisdictionScope: 'Varies by bulletin',
    officialPortalUrl: 'https://www.bis.gov.in',
    helpline: null,
    verificationDate: '2026-11-25',
  }),
});

export const CONTEXTUAL_GLOSSARY = Object.freeze([
  {
    id: 'batch_lot_number',
    term: 'Batch / Lot Number',
    plainMeaning:
      'A printed code on the box, label, or bottom of a product showing which factory run made it. A recall often applies only to listed batch numbers, not every unit ever sold.',
    whyItMatters:
      'If your label is worn off or the notice omits batch numbers, do not assume the item is safe—mark it uncertain and contact the authority or seller.',
    sourceLabel: 'CCPA / BIS Recall Guidance',
    sourceUrl: 'https://consumeraffairs.gov.in',
  },
  {
    id: 'supersession',
    term: 'Superseded Notice',
    plainMeaning:
      'An older recall alert that has been replaced by a newer notice. Always follow the newest linked notice rather than an outdated copy.',
    whyItMatters:
      'Newer notices can add affected batches, change drop-off instructions, or narrow/expand affected regions.',
    sourceLabel: 'Civic Help Setu Provenance Model',
    sourceUrl: 'https://consumeraffairs.gov.in',
  },
  {
    id: 'amended_notice',
    term: 'Amended Notice',
    plainMeaning:
      'An official update to an active recall that keeps the main recall open while correcting or expanding specific batch codes, dates, or remedy steps.',
    whyItMatters:
      'A batch not listed in the first bulletin may appear in the amendment.',
    sourceLabel: 'FSSAI Recall Guidelines',
    sourceUrl: 'https://fssai.gov.in',
  },
  {
    id: 'voluntary_vs_mandatory',
    term: 'Voluntary vs. Regulator-Ordered Recall',
    plainMeaning:
      'A manufacturer can announce a voluntary recall on its own, or a government regulator (such as CCPA, FSSAI, BIS, or CDSCO) can order or endorse one.',
    whyItMatters:
      'If a manufacturer notice and a regulator notice disagree on batch numbers or remedies, treat the conflict as unresolved until verified.',
    sourceLabel: 'Consumer Protection Act, 2019 (CCPA)',
    sourceUrl: 'https://consumeraffairs.gov.in',
  },
  {
    id: 'stop_use_quarantine',
    term: 'Stop Use & Quarantine',
    plainMeaning:
      'Immediately stop using, eating, or plugging in the product, unplug or seal it safely away from children, and keep the batch label intact until verified.',
    whyItMatters:
      'Throwing away the packaging before noting or photographing the batch code can make it harder to confirm whether your unit matches the recall.',
    sourceLabel: 'BIS / CCPA Consumer Safety Guidance',
    sourceUrl: 'https://www.bis.gov.in',
  },
  {
    id: 'remedy_vs_entitlement',
    term: 'Remedy Summary vs. Legal Entitlement',
    plainMeaning:
      'A recall notice describes the remedy offered (such as return, refund, or free part replacement). This tool summarises what the dated notice states—it cannot award compensation or issue a legal ruling.',
    whyItMatters:
      'Refund amounts, deadlines, and dispute rights depend on the official order and Consumer Commission rules, not an automated app.',
    sourceLabel: 'National Consumer Helpline (1915)',
    sourceUrl: 'https://consumeraffairs.gov.in',
  },
  {
    id: 'conflicting_notice',
    term: 'Conflicting Notice',
    plainMeaning:
      'Two dated public sources disagree on which batches are affected, which region is covered, or what remedy applies.',
    whyItMatters:
      'Conflicts are visibly flagged and routed for human review instead of guessing which version is right.',
    sourceLabel: 'Civic Help Setu Verification Standard',
    sourceUrl: 'https://cdsco.gov.in',
  },
  {
    id: 'user_observation_vs_official',
    term: 'Official Record vs. User Observation',
    plainMeaning:
      'Official records come from named regulator or manufacturer bulletins with dated URLs. User observations are unverified citizen notes (e.g., spotted still on sale) awaiting human review.',
    whyItMatters:
      'A user report never turns into an official recall without human verification against an official source.',
    sourceLabel: 'Civic Help Setu Data Separation Policy',
    sourceUrl: 'https://consumeraffairs.gov.in',
  },
]);

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    stepNumber: 1,
    id: 'check_jurisdiction_and_product',
    title: 'Check Region & Category',
    plainTitle: '1. Pick your State / UT and product type',
    description:
      'Filter notices by your State/UT or district so local alerts and national recalls are both visible without mixing scopes.',
  },
  {
    stepNumber: 2,
    id: 'match_model_and_batch',
    title: 'Match Model & Batch Code',
    plainTitle: '2. Check the model and batch code on the label',
    description:
      'Compare the exact model number and batch/lot code on the product or pack. If the label is missing or unclear, treat the match as uncertain.',
  },
  {
    stepNumber: 3,
    id: 'verify_source_and_history',
    title: 'Check Source Date & Amendments',
    plainTitle: '3. Check if the notice was updated, replaced, or flagged',
    description:
      'Review publication date, last verification date, supersession history, and any flagged conflicts before acting.',
  },
  {
    stepNumber: 4,
    id: 'follow_hazard_action',
    title: 'Follow Safety & Quarantine Steps',
    plainTitle: '4. Stop using unsafe items and save local proof',
    description:
      'Follow the official hazard instruction (stop use, unplug, isolate) and keep your checklist & private notes locally on this device.',
  },
  {
    stepNumber: 5,
    id: 'use_official_channel',
    title: 'Use Official Remedy or Escalate',
    plainTitle: '5. Contact the official portal or print your case summary',
    description:
      'Use the dated official portal or helpline, or print a case summary without uploading personal IDs or credentials.',
  },
]);

/**
 * Realistic dated fixtures covering:
 * - National active recall with exact model/batch ranges & extracted clauses
 * - Superseded + Amended notice pair with supersession chain
 * - State-level & District-level recalls (jurisdiction differences)
 * - Duplicate regulator + manufacturer records linked by canonicalGroupId
 * - Conflicting notice flagged for human review
 * - Stale (>180 days) & incomplete notice (missing deadline/batch/fee)
 * - Awaiting-verification notice with missing official URL & unknown jurisdiction
 */
export const PRODUCT_RECALL_RECORDS = Object.freeze([
  {
    id: 'recall-ccpa-2026-cooker-01',
    canonicalGroupId: 'grp-cooker-pc500-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'ccpa',
    authorityName: 'Central Consumer Protection Authority (CCPA)',
    noticeReference: 'CCPA/SAFETY/2026/PC-104',
    title: '5L Stainless Steel Pressure Cooker — Gasket Valve Failure Recall',
    plainTitle: '5L Pressure Cooker recalled due to lid gasket & pressure-release defect',
    productName: 'SurakshaChef 5L Stainless Steel Pressure Cooker',
    manufacturerName: 'Suraksha Kitchen Appliances Pvt. Ltd.',
    category: 'kitchen_household',
    status: 'active_recall',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['PC-500X', 'PC-500S'],
    batchNumbers: ['PC500-B19', 'PC500-B22'],
    batchRanges: [{ prefix: 'LOT-2026-', start: 10, end: 50 }],
    publicationDate: '2026-10-12',
    verificationDate: '2026-11-28',
    effectiveFrom: '2026-10-12',
    effectiveTo: null,
    officialSourceUrl: 'https://consumeraffairs.gov.in',
    sourceCitation: 'CCPA Public Safety Alert CCPA/SAFETY/2026/PC-104 (dated 2026-10-12)',
    hazardSummary:
      'Pressure-release safety valve may stick under normal boiling pressure, causing sudden lid opening or steam scald risk.',
    plainHazardSummary:
      'Stop using this cooker immediately. The steam safety valve can jam and cause hot steam or the lid to burst.',
    remedyType: 'stop_use_return_refund',
    remedySummary:
      'Stop use immediately. Notice instructs consumers to return the unit to authorised dealers or the manufacturer recall desk for refund or certified valve replacement.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Stop using the pressure cooker immediately and let it cool completely if recently used.',
      'Check the stamped model (PC-500X or PC-500S) and batch code on the base plate.',
      'Do not attempt home repair of the safety valve; keep purchase proof if available.',
      'Verify dealer drop-off instructions via the dated CCPA/manufacturer notice or National Consumer Helpline (1915).',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-pc500-1',
        text: 'Applies to models PC-500X and PC-500S manufactured in batches LOT-2026-010 through LOT-2026-050, plus PC500-B19 and PC500-B22.',
        reviewStatus: 'approved',
      },
      {
        clauseId: 'cl-pc500-2',
        text: 'No cut-off date for dealer return is stated in the extracted bulletin; confirm active return counter hours directly.',
        reviewStatus: 'pending_review',
      },
    ],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-10-12',
        eventType: 'published',
        summary: 'Initial CCPA public safety recall notice published.',
        sourceUrl: 'https://consumeraffairs.gov.in',
      },
      {
        date: '2026-11-28',
        eventType: 'verified',
        summary: 'Source link and active batch list re-verified.',
        sourceUrl: 'https://consumeraffairs.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-fssai-2026-formula-01-orig',
    canonicalGroupId: 'grp-infant-formula-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'fssai',
    authorityName: 'Food Safety and Standards Authority of India (FSSAI)',
    noticeReference: 'FSSAI/RECALL/2026/INF-01',
    title: 'Infant Cereal & Follow-Up Formula — Initial Batch Recall (Superseded)',
    plainTitle: 'Older infant cereal recall alert (replaced by amended notice)',
    productName: 'PoshanFirst Stage-2 Infant Cereal (400g Tin)',
    manufacturerName: 'NutriCare Dairy Foods Ltd.',
    category: 'food_infant_nutrition',
    status: 'superseded',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['PF-STG2-400G'],
    batchNumbers: ['INF-2026-081', 'INF-2026-082'],
    batchRanges: [],
    publicationDate: '2026-09-04',
    verificationDate: '2026-09-05',
    effectiveFrom: '2026-09-04',
    effectiveTo: '2026-11-10',
    officialSourceUrl: 'https://fssai.gov.in',
    sourceCitation: 'FSSAI Recall Advisory FSSAI/RECALL/2026/INF-01 (superseded on 2026-11-10)',
    hazardSummary:
      'Initial microbial contamination alert covering two batches; replaced by amended notice FSSAI/RECALL/2026/INF-01-AMD1 which expanded the batch list.',
    plainHazardSummary:
      'This is an older alert that was replaced on 2026-11-10. Check the newer amended notice because more batches were added.',
    remedyType: 'batch_quarantine_dispose',
    remedySummary:
      'Superseded by amended notice recall-fssai-2026-formula-02-amd. Refer to the amended notice for current affected batches.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Open the linked amended notice (FSSAI/RECALL/2026/INF-01-AMD1) to check the complete updated batch list.',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-inf-orig-1',
        text: 'Originally covered batches INF-2026-081 and INF-2026-082 only.',
        reviewStatus: 'approved',
      },
    ],
    supersedesId: null,
    supersededById: 'recall-fssai-2026-formula-02-amd',
    supersessionHistory: [
      {
        date: '2026-09-04',
        eventType: 'published',
        summary: 'Initial recall covering batches INF-2026-081 and INF-2026-082.',
        sourceUrl: 'https://fssai.gov.in',
      },
      {
        date: '2026-11-10',
        eventType: 'superseded',
        summary: 'Superseded by FSSAI/RECALL/2026/INF-01-AMD1 adding batches INF-2026-088 through INF-2026-095.',
        sourceUrl: 'https://fssai.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-fssai-2026-formula-02-amd',
    canonicalGroupId: 'grp-infant-formula-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'fssai',
    authorityName: 'Food Safety and Standards Authority of India (FSSAI)',
    noticeReference: 'FSSAI/RECALL/2026/INF-01-AMD1',
    title: 'Infant Cereal & Follow-Up Formula — Amended Recall (Expanded Batches)',
    plainTitle: 'Updated infant cereal recall — more batch codes added',
    productName: 'PoshanFirst Stage-2 Infant Cereal (400g Tin)',
    manufacturerName: 'NutriCare Dairy Foods Ltd.',
    category: 'food_infant_nutrition',
    status: 'amended',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['PF-STG2-400G'],
    batchNumbers: ['INF-2026-081', 'INF-2026-082'],
    batchRanges: [{ prefix: 'INF-2026-', start: 88, end: 95 }],
    publicationDate: '2026-11-10',
    verificationDate: '2026-11-20',
    effectiveFrom: '2026-11-10',
    effectiveTo: null,
    officialSourceUrl: 'https://fssai.gov.in',
    sourceCitation: 'FSSAI Amended Recall FSSAI/RECALL/2026/INF-01-AMD1 (dated 2026-11-10)',
    hazardSummary:
      'Expanded recall due to elevated moisture & microbial test failure in follow-up sampling; do not feed to infants.',
    plainHazardSummary:
      'Do not feed this infant cereal if your tin matches any listed batch. Seal the tin and contact a doctor if a child feels unwell.',
    remedyType: 'batch_quarantine_dispose',
    remedySummary:
      'Do not consume. Seal the tin with batch label intact and return to point of purchase or manufacturer recall desk per the FSSAI notice.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Stop feeding immediately if batch is INF-2026-081, INF-2026-082, or INF-2026-088 to INF-2026-095.',
      'Photograph the tin bottom showing the batch code and expiry date locally.',
      'If an infant consumed the product and shows symptoms, seek prompt medical care (112 / paediatric clinic).',
      'Report any shop still selling these batches to FSSAI helpline 1800-11-2100.',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-inf-amd-1',
        text: 'Amends FSSAI/RECALL/2026/INF-01 by adding batches INF-2026-088 through INF-2026-095.',
        reviewStatus: 'approved',
      },
    ],
    supersedesId: 'recall-fssai-2026-formula-01-orig',
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-09-04',
        eventType: 'published',
        summary: 'Original notice FSSAI/RECALL/2026/INF-01 issued for 2 batches.',
        sourceUrl: 'https://fssai.gov.in',
      },
      {
        date: '2026-11-10',
        eventType: 'amended',
        summary: 'Amended notice added batches INF-2026-088 through INF-2026-095 after follow-up lab check.',
        sourceUrl: 'https://fssai.gov.in',
      },
      {
        date: '2026-11-20',
        eventType: 'verified',
        summary: 'Amended batch list verified against FSSAI portal.',
        sourceUrl: 'https://fssai.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-maharashtra-fda-2026-syrup-01',
    canonicalGroupId: 'grp-mh-syrup-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'mh_fda',
    authorityName: 'Food and Drug Administration, Maharashtra',
    noticeReference: 'MH-FDA/DRUG/2026/NSQ-412',
    title: 'Maharashtra State NSQ Cough Syrup Batch Recall (Batch MH-SYR-2604)',
    plainTitle: 'Maharashtra-only recall for one cough syrup batch',
    productName: 'KoffRelief Expectorant Syrup (100ml)',
    manufacturerName: 'Deccan Formulations Pvt. Ltd.',
    category: 'medicines_medical_devices',
    status: 'active_recall',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'state',
      states: ['Maharashtra'],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['KR-100ML'],
    batchNumbers: ['MH-SYR-2604'],
    batchRanges: [],
    publicationDate: '2026-11-02',
    verificationDate: '2026-11-18',
    effectiveFrom: '2026-11-02',
    effectiveTo: null,
    officialSourceUrl: 'https://fda.maharashtra.gov.in',
    sourceCitation: 'Maharashtra FDA NSQ Drug Alert MH-FDA/DRUG/2026/NSQ-412 (dated 2026-11-02)',
    hazardSummary:
      'Declared Not of Standard Quality (NSQ) in Maharashtra state lab sampling due to impurity and incorrect active assay.',
    plainHazardSummary:
      'Do not take this medicine if the bottle says Batch MH-SYR-2604. Return it to the pharmacy or consult a doctor for a safe alternative.',
    remedyType: 'stop_use_return_refund',
    remedySummary:
      'Stop dispensing/consuming Batch MH-SYR-2604 immediately. Return sealed or partially used bottle to the chemist; check Maharashtra FDA helpline for reporting still-stocked bottles.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Check the batch printed on the syrup bottle label for MH-SYR-2604.',
      'Do not discard without keeping batch photo if seeking pharmacy replacement; keep away from children.',
      'Consult a registered doctor or pharmacist before switching medication.',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-mh-syr-1',
        text: 'State-scoped distribution alert for Maharashtra; other states may issue separate circulars if stock moved interstate.',
        reviewStatus: 'approved',
      },
    ],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-11-02',
        eventType: 'published',
        summary: 'Maharashtra FDA published state NSQ batch recall.',
        sourceUrl: 'https://fda.maharashtra.gov.in',
      },
      {
        date: '2026-11-18',
        eventType: 'verified',
        summary: 'Verified active status on Maharashtra FDA portal.',
        sourceUrl: 'https://fda.maharashtra.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-tn-cfs-2026-heater-01',
    canonicalGroupId: 'grp-tn-heater-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'tn_cfs',
    authorityName: 'Tamil Nadu Food Safety & Consumer Safety Wing',
    noticeReference: 'TN-CONS/2026/CH-089',
    title: 'Chennai District Market Withdrawal — Uncertified Immersion Water Heater',
    plainTitle: 'Chennai district alert for unsafe immersion water heater rods',
    productName: 'QuickBoil 1500W Immersion Rod',
    manufacturerName: 'SparkHeat Appliances (Unverified Mark)',
    category: 'kitchen_household',
    status: 'active_recall',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'district',
      states: ['Tamil Nadu'],
      districts: ['Chennai'],
      localBody: '',
    },
    modelNumbers: ['QB-1500-TN'],
    batchNumbers: ['TN-HTR-26A', 'TN-HTR-26B'],
    batchRanges: [],
    publicationDate: '2026-11-12',
    verificationDate: '2026-11-15',
    effectiveFrom: '2026-11-12',
    effectiveTo: null,
    officialSourceUrl: 'https://foodsafety.tn.gov.in',
    sourceCitation: 'Chennai District Consumer Safety Market Withdrawal TN-CONS/2026/CH-089',
    hazardSummary:
      'Electric shock and insulation breakdown hazard found in uncertified heating coils sold in Chennai retail inspections.',
    plainHazardSummary:
      'Unplug and stop using this immersion heater immediately—faulty wiring can cause electric shock in water.',
    remedyType: 'stop_use_return_refund',
    remedySummary:
      'Unplug immediately and return to retailer; district inspection team directed market withdrawal.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Unplug from wall socket with dry hands; never touch water while plugged in.',
      'Check sticker for model QB-1500-TN and batch TN-HTR-26A or TN-HTR-26B.',
    ],
    extractedClauses: [],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-11-12',
        eventType: 'published',
        summary: 'Chennai district inspection withdrawal notice issued.',
        sourceUrl: 'https://foodsafety.tn.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-bis-2026-helmet-01-reg',
    canonicalGroupId: 'grp-helmet-hv200-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'bis',
    authorityName: 'Bureau of Indian Standards (BIS)',
    noticeReference: 'BIS/IS4151/2026/HV200',
    title: 'Two-Wheeler Helmet Chin-Strap Retention Recall (BIS Directive)',
    plainTitle: 'Two-wheeler helmet recalled because chin strap can snap',
    productName: 'RoadShield HV-200 Pro Full-Face Helmet',
    manufacturerName: 'RoadShield Protective Gear Ltd.',
    category: 'helmets_automotive',
    status: 'active_recall',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['HV-200-PRO'],
    batchNumbers: [],
    batchRanges: [{ prefix: 'HLM-2026-', start: 101, end: 140 }],
    publicationDate: '2026-11-05',
    verificationDate: '2026-11-25',
    effectiveFrom: '2026-11-05',
    effectiveTo: null,
    officialSourceUrl: 'https://www.bis.gov.in',
    sourceCitation: 'BIS IS:4151 Compliance & Recall Directive BIS/IS4151/2026/HV200',
    hazardSummary:
      'Chin-strap buckle failed dynamic impact retention testing under IS 4151, increasing head-injury risk in crashes.',
    plainHazardSummary:
      'Do not rely on this helmet while riding—the chin-strap clip can snap in a crash. Get a free strap/helmet replacement.',
    remedyType: 'free_repair_replacement',
    remedySummary:
      'BIS directive requires manufacturer to provide free buckle assembly replacement or full helmet exchange for batches HLM-2026-101 to HLM-2026-140.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: 'Free replacement specified in notice; no fee stated.',
    actionSteps: [
      'Lift the inner cheek pad to read the stitched batch label (HLM-2026-101 to HLM-2026-140).',
      'Contact an authorised RoadShield dealer or BIS portal for free replacement.',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-hlm-1',
        text: 'Duplicate cross-posted voluntary bulletin exists from manufacturer (recall-mfr-2026-helmet-01-dup).',
        reviewStatus: 'approved',
      },
    ],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-11-05',
        eventType: 'published',
        summary: 'BIS directive published following IS 4151 audit.',
        sourceUrl: 'https://www.bis.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-mfr-2026-helmet-01-dup',
    canonicalGroupId: 'grp-helmet-hv200-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_MANUFACTURER,
    authorityId: 'manufacturer_voluntary',
    authorityName: 'Manufacturer Voluntary Recall Bulletin (Cross-Checked)',
    noticeReference: 'RS-BULLETIN-2026-11',
    title: 'RoadShield HV-200 Pro Helmet Voluntary Exchange Notice (Cross-Posted)',
    plainTitle: 'Manufacturer copy of the RoadShield HV-200 Pro helmet recall',
    productName: 'RoadShield HV-200 Pro Full-Face Helmet',
    manufacturerName: 'RoadShield Protective Gear Ltd.',
    category: 'helmets_automotive',
    status: 'active_recall',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['HV-200-PRO'],
    batchNumbers: [],
    batchRanges: [{ prefix: 'HLM-2026-', start: 101, end: 140 }],
    publicationDate: '2026-11-06',
    verificationDate: '2026-11-25',
    effectiveFrom: '2026-11-06',
    effectiveTo: null,
    officialSourceUrl: 'https://www.bis.gov.in',
    sourceCitation: 'Manufacturer Voluntary Bulletin RS-BULLETIN-2026-11 (mirrored with BIS record)',
    hazardSummary:
      'Manufacturer exchange bulletin corresponding to BIS directive BIS/IS4151/2026/HV200 for the same HV-200-PRO batch range.',
    plainHazardSummary:
      'Same helmet recall as the BIS directive—listed here so duplicate alerts are linked instead of confusing riders.',
    remedyType: 'free_repair_replacement',
    remedySummary: 'Free dealer exchange or strap kit replacement.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Check the primary BIS record (BIS/IS4151/2026/HV200) for regulator compliance details.',
    ],
    extractedClauses: [],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-11-06',
        eventType: 'published',
        summary: 'Manufacturer issued parallel exchange notice.',
        sourceUrl: 'https://www.bis.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-cdsco-2026-glucometer-conflict',
    canonicalGroupId: 'grp-glucometer-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'cdsco',
    authorityName: 'Central Drugs Standard Control Organisation (CDSCO)',
    noticeReference: 'CDSCO/MD/2026/ALERT-31',
    title: 'Home Blood Glucometer Test Strips — Conflicting Batch Scope & Remedy',
    plainTitle: 'Blood sugar test strips recall — regulator and maker disagree on batch list',
    productName: 'GlucoCheck Rapid Test Strips (50-Strip Vial)',
    manufacturerName: 'MedSense Diagnostics India',
    category: 'medicines_medical_devices',
    status: 'conflicting_notice',
    hazardSeverity: 'critical_safety',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['GC-STRIP-50'],
    batchNumbers: ['GLM-26-B1', 'GLM-26-B2', 'GLM-26-B3', 'GLM-26-B4'],
    batchRanges: [],
    publicationDate: '2026-11-14',
    verificationDate: '2026-11-22',
    effectiveFrom: '2026-11-14',
    effectiveTo: null,
    officialSourceUrl: 'https://cdsco.gov.in',
    sourceCitation: 'CDSCO Medical Device Alert CDSCO/MD/2026/ALERT-31 vs. Manufacturer Field Note',
    hazardSummary:
      'Inaccurate falsely low glucose readings reported. CDSCO alert lists batches GLM-26-B1 through GLM-26-B4 with stop-use, whereas manufacturer field note lists only GLM-26-B2.',
    plainHazardSummary:
      'Do not trust blood sugar readings from batches GLM-26-B1 to B4 until human review resolves the conflict between CDSCO and the maker.',
    remedyType: 'stop_use_return_refund',
    remedySummary:
      'Conflicting remedy details between regulator stop-use alert and manufacturer software/strip advisory. Confirm with clinician or CDSCO helpline 1800-11-1454.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Do not adjust insulin or medicine doses based solely on strips from GLM-26-B1 through GLM-26-B4.',
      'Use an alternative verified lab test or non-affected strip batch and consult your doctor.',
    ],
    extractedClauses: [
      {
        clauseId: 'cl-glm-conflict-1',
        text: 'Conflict: CDSCO lists 4 batches (B1-B4); manufacturer press note lists only B2. Flagged for human review.',
        reviewStatus: 'pending_review',
      },
    ],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2026-11-14',
        eventType: 'published',
        summary: 'CDSCO safety alert published for B1–B4.',
        sourceUrl: 'https://cdsco.gov.in',
      },
      {
        date: '2026-11-16',
        eventType: 'conflict_flagged',
        summary: 'Manufacturer field note narrowed scope to B2 without CDSCO amendment; flagged as conflicting.',
        sourceUrl: 'https://cdsco.gov.in',
      },
    ],
    conflicts: [
      {
        field: 'batchNumbers',
        regulatorClaim: 'GLM-26-B1, GLM-26-B2, GLM-26-B3, GLM-26-B4 (CDSCO Alert)',
        manufacturerClaim: 'GLM-26-B2 only (Manufacturer Field Note)',
        resolutionStatus: 'pending_human_review',
      },
      {
        field: 'remedyType',
        regulatorClaim: 'Immediate stop-use & quarantine',
        manufacturerClaim: 'Vial re-calibration check before return',
        resolutionStatus: 'pending_human_review',
      },
    ],
  },
  {
    id: 'recall-stale-2025-charger-01',
    canonicalGroupId: 'grp-usb-charger-2025',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authorityId: 'bis',
    authorityName: 'Bureau of Indian Standards (BIS)',
    noticeReference: 'BIS/CRS/2025/USB-19',
    title: '20W USB-C Wall Adapter Overheating Recall (Stale Verification & Missing Batch List)',
    plainTitle: 'USB-C charger alert — older than 180 days and missing batch codes',
    productName: 'VoltMini 20W Type-C Adapter',
    manufacturerName: 'VoltMini Electronics',
    category: 'electronics_chargers',
    status: 'active_recall',
    hazardSeverity: 'moderate_hazard',
    jurisdiction: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    modelNumbers: ['VM-20W-C'],
    batchNumbers: [],
    batchRanges: [],
    publicationDate: '2025-10-15',
    verificationDate: '2025-11-01',
    effectiveFrom: '2025-10-15',
    effectiveTo: null,
    officialSourceUrl: 'https://www.bis.gov.in',
    sourceCitation: 'BIS CRS Advisory BIS/CRS/2025/USB-19 (last verified 2025-11-01)',
    hazardSummary:
      'Thermal overheating hazard reported in 2025 advisory. Record verification is older than 180 days and exact batch codes are missing.',
    plainHazardSummary:
      'This alert was last checked more than 180 days ago and does not list exact batch numbers. Re-check the BIS portal before relying on it.',
    remedyType: 'not_specified',
    remedySummary:
      'Remedy details were not fully recorded in this older notice; check BIS portal directly.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Check the official BIS portal for whether this 2025 advisory is still open or closed.',
    ],
    extractedClauses: [],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [
      {
        date: '2025-10-15',
        eventType: 'published',
        summary: 'Initial BIS advisory published.',
        sourceUrl: 'https://www.bis.gov.in',
      },
    ],
    conflicts: [],
  },
  {
    id: 'recall-unverified-2026-toy-01',
    canonicalGroupId: 'grp-toy-rattle-2026',
    recordOrigin: RECALL_RECORD_ORIGINS.OFFICIAL_MANUFACTURER,
    authorityId: 'manufacturer_voluntary',
    authorityName: 'Manufacturer Voluntary Recall Bulletin (Cross-Checked)',
    noticeReference: 'PENDING-SOURCE-CHECK',
    title: 'Magnetic Toy Block Set — Small Magnet Detachment Report (Awaiting Official Source)',
    plainTitle: 'Toy block alert waiting for official source link and region check',
    productName: 'BrightStack Magnetic Cubes (24-Piece)',
    manufacturerName: 'PlayCraft Toys',
    category: 'toys_child_products',
    status: 'awaiting_verification',
    hazardSeverity: 'unspecified',
    jurisdiction: null,
    modelNumbers: ['BS-MAG-24'],
    batchNumbers: [],
    batchRanges: [],
    publicationDate: null,
    verificationDate: null,
    effectiveFrom: null,
    effectiveTo: null,
    officialSourceUrl: '',
    sourceCitation: 'Awaiting dated official regulator or manufacturer URL',
    hazardSummary:
      'Reported choking/magnet detachment concern awaiting verified source URL, jurisdiction, and batch scope.',
    plainHazardSummary:
      'Official source details and affected batches are still missing. Do not treat this as a complete official order yet.',
    remedyType: 'not_specified',
    remedySummary: 'Remedy and region details are awaiting verification.',
    remedyDeadlineNote: null,
    feeOrCompensationNote: null,
    actionSteps: [
      'Keep small magnetic toys out of reach of young children as a general precaution.',
      'Wait for verified official bulletin before drawing conclusions on batch coverage.',
    ],
    extractedClauses: [],
    supersedesId: null,
    supersededById: null,
    supersessionHistory: [],
    conflicts: [],
  },
]);

export const INITIAL_HUMAN_REVIEW_ITEMS = Object.freeze([
  {
    reviewId: 'rev-conflict-cdsco-glm-01',
    category: 'conflict_resolution',
    relatedRecordId: 'recall-cdsco-2026-glucometer-conflict',
    summary:
      'Resolve batch mismatch between CDSCO Alert (GLM-26-B1..B4) and MedSense field note (GLM-26-B2 only).',
    proposedUpdate:
      'Keep all four batches flagged as high-caution until CDSCO publishes an official corrigendum or amendment.',
    submittedByRole: 'triage_analyst',
    status: 'pending_review',
    createdAt: '2026-11-16T10:30:00.000Z',
    auditHistory: [
      {
        at: '2026-11-16T10:30:00.000Z',
        action: 'created',
        actorRole: 'triage_analyst',
        note: 'Conflict automatically queued after manufacturer field note diverged from CDSCO batch list.',
      },
    ],
  },
  {
    reviewId: 'rev-clause-pc500-02',
    category: 'extracted_clause',
    relatedRecordId: 'recall-ccpa-2026-cooker-01',
    summary:
      'Verify extracted clause cl-pc500-2 confirming whether CCPA bulletin specifies any return cut-off date.',
    proposedUpdate:
      'Confirmed bulletin text has no cut-off date; keep deadline field null and visibly labeled "Not specified".',
    submittedByRole: 'clause_extractor',
    status: 'pending_review',
    createdAt: '2026-11-28T09:15:00.000Z',
    auditHistory: [
      {
        at: '2026-11-28T09:15:00.000Z',
        action: 'created',
        actorRole: 'clause_extractor',
        note: 'Clause extracted from CCPA PDF summary; awaiting human check against original PDF.',
      },
    ],
  },
]);

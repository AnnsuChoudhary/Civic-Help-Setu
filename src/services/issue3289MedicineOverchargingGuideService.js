/**
 * issue3289MedicineOverchargingGuideService.js
 *
 * Issue #3289: Medicine Overcharging and Price-Ceiling Complaint Preparation Guide.
 *
 * Helps consumers compare a medicine's printed Maximum Retail Price (MRP) with
 * the amount charged, understand pack-size, formulation, and tax/price display
 * distinctions under DPCO 2013, locate current NPPA price notifications and
 * official complaint channels, and generate a local-only receipt-and-pack-photo
 * evidence checklist.
 *
 * Clinical boundary: Strictly informational for price-control comparison and
 * complaint preparation. Never recommends medicine substitutions, dosage
 * changes, or treatment decisions.
 */

export const ISSUE_3289_METADATA = Object.freeze({
  issueNumber: 3289,
  title: 'Medicine Overcharging and Price-Ceiling Complaint Preparation Guide',
  domain: 'healthcare-consumer-protection',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  collectsSensitivePII: false,
  recommendsSubstitutions: false,
  recommendsDosageChanges: false,
  makesTreatmentDecisions: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const MEDICAL_BOUNDARY_NOTICE =
  'Price-comparison and complaint-preparation guidance only. This tool does NOT recommend medicine substitutions (including brand-to-generic switches), dosage changes, or treatment decisions. Consult your prescribing doctor or qualified clinician before changing or stopping any medicine.';

export const PRIVACY_AND_EVIDENCE_NOTICE =
  'Keep preparation notes local and redact personal/patient identifiers (Aadhaar, PAN, phone, email, bank/card numbers, or clinical diagnosis details) before sharing receipts or pack photos with third parties. Submit unredacted pharmacy bills and pack photos only through official government complaint portals.';

export const OFFICIAL_NPPA_SOURCES = Object.freeze([
  {
    id: 'nppa-official-portal',
    title: 'National Pharmaceutical Pricing Authority (NPPA) — Official Portal & Price Notifications',
    authority: 'National Pharmaceutical Pricing Authority, Department of Pharmaceuticals, Govt. of India',
    url: 'https://nppa.gov.in',
    alternateUrl: 'https://www.nppaindia.nic.in',
    regulationRef: 'Drugs (Prices Control) Order, 2013 (DPCO 2013) Gazette / S.O. Ceiling Price Notifications',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Current ceiling price notifications, retail price fixations, DPCO 2013 orders, and overcharging circulars.',
  },
  {
    id: 'pharma-sahi-daam-and-jan-samadhan',
    title: 'Pharma Sahi Daam & Pharma Jan Samadhan (Unified IPDMS Portal)',
    authority: 'National Pharmaceutical Pricing Authority (NPPA)',
    url: 'https://nppaipdms.gov.in',
    helpline: '1800-111-255',
    regulationRef: 'NPPA Integrated Price Search & Consumer Overcharging Redressal Mechanism',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Check notified ceiling/MRP prices of scheduled & non-scheduled medicines and file overpricing, refusal-to-sell, or shortage complaints.',
  },
  {
    id: 'dept-of-pharmaceuticals-dpco',
    title: 'Department of Pharmaceuticals — DPCO 2013 Policy & Schedule I Framework',
    authority: 'Ministry of Chemicals and Fertilizers, Govt. of India',
    url: 'https://pharma-dept.gov.in',
    regulationRef: 'DPCO 2013 (Paragraphs 4, 5, 11, 16, 20, 24 & Schedule I)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Statutory rules governing ceiling price calculation, pro-rata pack pricing, mandatory MRP inclusive of all taxes, and non-scheduled annual price caps.',
  },
  {
    id: 'national-consumer-helpline',
    title: 'National Consumer Helpline (NCH)',
    authority: 'Department of Consumer Affairs, Govt. of India',
    url: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    regulationRef: 'Consumer Protection Act, 2019 & Legal Metrology (Packaged Commodities) Rules',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Retail billing complaints where a pharmacy charges above printed MRP or adds unauthorized taxes/fees on top of MRP.',
  },
  {
    id: 'cdsco-state-drug-control',
    title: 'CDSCO & State Drug Control Authorities',
    authority: 'Central Drugs Standard Control Organisation / State Licensing Authorities',
    url: 'https://cdsco.gov.in',
    regulationRef: 'Drugs and Cosmetics Act, 1940 & Rules, 1945',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Enforcement for defaced/tampered/over-stickered MRP labels, missing batch or expiry details, or suspected misbranded/spurious packs.',
  },
]);

export const PRICE_DISTINCTION_TOPICS = Object.freeze({
  PACK_SIZE: 'pack_size',
  FORMULATION: 'formulation',
  TAX_AND_PRICE_DISPLAY: 'tax_and_price_display',
});

export const PRICE_DISTINCTION_GUIDES = Object.freeze([
  {
    topic: PRICE_DISTINCTION_TOPICS.PACK_SIZE,
    title: 'Pack-Size & Pro-Rata Unit Pricing Distinctions',
    summary:
      'Printed MRP covers the entire labelled pack (e.g., 10 tablets, 15 tablets, 100 ml bottle, or 1 vial). Comparing prices across different pack sizes requires calculating the per-unit price.',
    rules: [
      'Divide the printed pack MRP by the total labelled units (tablets, capsules, ml, or doses) to get the per-unit MRP before comparing across strips or brands.',
      'For cut-strip / loose-tablet purchases (e.g., 4 tablets from a 10-tablet strip), the chemist may charge only the pro-rata amount (`printedPackMrp / printedPackUnits * purchasedUnits`), never the full-strip MRP.',
      'Under DPCO 2013 (Paragraph 11), if a scheduled formulation is sold in a non-standard pack size, the per-unit price must remain pro-rata to the NPPA-notified ceiling price unless NPPA specifically notifies a separate pack/delivery price.',
      'Never compare a 15-tablet strip MRP directly against a 10-tablet notification without normalizing per unit.',
    ],
    commonPitfall:
      'Confusing a 15-tablet strip MRP with a 10-tablet strip MRP, or paying full-strip price for partial/cut-strip tablets without checking per-tablet math.',
  },
  {
    topic: PRICE_DISTINCTION_TOPICS.FORMULATION,
    title: 'Formulation, Strength, Dosage Form & Scheduled Status Distinctions',
    summary:
      'NPPA ceiling prices apply to exact active-ingredient compositions, strengths, and dosage forms listed in Schedule I of DPCO 2013—not broadly to every variant of a drug name.',
    rules: [
      'Match four attributes before comparing against an NPPA notification: (1) exact active ingredient(s) / salt, (2) exact strength (e.g., 500 mg vs. 650 mg, or 250 mg/5 ml), (3) exact dosage form (plain tablet vs. sustained-release SR/ER/XR, dispersible, syrup, injection, inhaler), and (4) single-ingredient vs. Fixed-Dose Combination (FDC).',
      'Scheduled formulations (Schedule I / NLEM) carry a statutory NPPA Ceiling Price; selling above ceiling price (+ applicable GST) is illegal.',
      'Non-scheduled formulations do not have a fixed NPPA ceiling price, though manufacturers cannot increase their MRP by more than 10% in a 12-month period (DPCO 2013 Paragraph 20), and retailers can never charge above printed MRP.',
      'Price-control comparison identifies billing or MRP discrepancies only; it must never be used to recommend switching formulations, substituting brands, or altering a prescribed dose.',
    ],
    commonPitfall:
      'Comparing a plain-release tablet ceiling price against an extended-release (ER/SR) tablet or an FDC combination pack that has a separate or non-scheduled price structure.',
  },
  {
    topic: PRICE_DISTINCTION_TOPICS.TAX_AND_PRICE_DISPLAY,
    title: 'Tax (GST) & Printed MRP vs. NPPA Ceiling Price Display Distinctions',
    summary:
      'Printed pack MRP is ALWAYS inclusive of all taxes (including GST), whereas NPPA Gazette ceiling-price notifications are typically published excluding GST.',
    rules: [
      'Printed MRP on the medicine pack must state "Inclusive of all taxes" under DPCO 2013 and Legal Metrology Rules. A pharmacy CANNOT add GST on top of the printed MRP at the billing counter.',
      'NPPA Ceiling Price notifications list the maximum base price per tablet/capsule/ml/vial excluding GST. Manufacturers add the legally applicable GST slab (e.g., 0%, 5%, or 12%) to that ceiling price to print the final retail MRP.',
      'Retailers may legally sell below printed MRP (offering a discount), but adding GST, cold-chain surcharges, or handling fees above the printed MRP is an overcharge.',
      'Older stock manufactured before a downward NPPA ceiling-price revision or GST rate cut may still need price revision/recall compliance per NPPA transition circulars; check the Batch/Mfg. date and effective notification date.',
    ],
    commonPitfall:
      'Thinking a printed MRP is overcharged because it is 5% or 12% higher than the ex-GST NPPA ceiling price—or conversely, allowing a pharmacy to bill "+5%/+12% GST" on top of an already tax-inclusive printed MRP.',
  },
]);

export const OVERCHARGE_SCENARIOS = Object.freeze({
  BILLED_ABOVE_PRINTED_MRP: 'billed_above_printed_mrp',
  TAX_ADDED_ON_PRINTED_MRP: 'tax_added_on_printed_mrp',
  PACK_MRP_EXCEEDS_NPPA_CEILING: 'pack_mrp_exceeds_nppa_ceiling',
  LOOSE_UNIT_PRO_RATA_MISMATCH: 'loose_unit_pro_rata_mismatch',
  TAMPERED_OR_MISSING_MRP: 'tampered_or_missing_mrp',
  NO_OVERCHARGE_DETECTED: 'no_overcharge_detected',
});

export const COMPLAINT_ROUTES = Object.freeze([
  {
    id: 'nppa-pharma-jan-samadhan',
    scenario: OVERCHARGE_SCENARIOS.PACK_MRP_EXCEEDS_NPPA_CEILING,
    title: 'NPPA Pharma Jan Samadhan (Ceiling-Price / DPCO Violation)',
    authority: 'National Pharmaceutical Pricing Authority (NPPA)',
    url: 'https://nppaipdms.gov.in',
    notificationReferenceUrl: 'https://nppa.gov.in',
    helpline: '1800-111-255',
    whenToUse:
      'Use when the printed MRP on a scheduled medicine pack exceeds the NPPA-notified ceiling price + applicable GST, or when a manufacturer/marketer violates DPCO pricing.',
    requiredProof: 'Clear pack photos (composition, strength, pack size, printed MRP, batch/mfg date) and itemized pharmacy bill.',
  },
  {
    id: 'retail-overcharge-nppa-nch',
    scenario: OVERCHARGE_SCENARIOS.BILLED_ABOVE_PRINTED_MRP,
    title: 'NPPA Pharma Jan Samadhan + National Consumer Helpline (Retail Overcharge Above MRP)',
    authority: 'NPPA / Department of Consumer Affairs (NCH) / State Legal Metrology',
    url: 'https://nppaipdms.gov.in',
    escalationUrl: 'https://consumerhelpline.gov.in',
    helpline: '1800-111-255 (NPPA) / 1915 (NCH)',
    whenToUse:
      'Use when a pharmacy or hospital medical store charges more than the printed MRP or adds GST/handling charges on top of the printed MRP.',
    requiredProof: 'Itemized bill/UPI receipt showing billed amount alongside photo of the pack printed MRP.',
  },
  {
    id: 'loose-unit-billing-route',
    scenario: OVERCHARGE_SCENARIOS.LOOSE_UNIT_PRO_RATA_MISMATCH,
    title: 'Retail Billing Clarification & Pharma Jan Samadhan / NCH Dispute',
    authority: 'NPPA / National Consumer Helpline',
    url: 'https://nppaipdms.gov.in',
    escalationUrl: 'https://consumerhelpline.gov.in',
    helpline: '1800-111-255 / 1915',
    whenToUse:
      'Use when billed for loose/cut-strip units at more than the pro-rata share of the printed strip MRP.',
    requiredProof: 'Itemized bill stating unit quantity billed + photo of the remaining strip showing printed pack size and total MRP.',
  },
  {
    id: 'drug-control-tampered-mrp',
    scenario: OVERCHARGE_SCENARIOS.TAMPERED_OR_MISSING_MRP,
    title: 'State Drug Controller / CDSCO & Legal Metrology',
    authority: 'State Drugs Control Department / CDSCO / Legal Metrology',
    url: 'https://cdsco.gov.in',
    escalationUrl: 'https://nppaipdms.gov.in',
    helpline: '1800-111-255 (NPPA) / State Drug Control Helpline',
    whenToUse:
      'Use when printed MRP is scratched out, overwritten, double-stickered, illegible, or batch/expiry details are missing.',
    requiredProof: 'Close-up photo of altered/missing label area, batch details (if visible), and purchase receipt.',
  },
]);

export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankOrCard', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

export const DISALLOWED_CLINICAL_INPUT_KEYS = Object.freeze([
  'substituteMedicine',
  'recommendedSubstitute',
  'dosageChange',
  'newDosage',
  'treatmentDecision',
  'clinicalDiagnosis',
]);

export const CLINICAL_REQUEST_PATTERNS = Object.freeze([
  /\b(substitut|alternat(e|ive)\s+brand|switch\s+(medicine|drug|tablet))\b/i,
  /\b(dosage|dose\s+change|increase\s+dose|reduce\s+dose|skip\s+dose|stop\s+taking)\b/i,
  /\b(treat(ment)?\s+decision|should\s+i\s+take|which\s+medicine\s+should|prescribe)\b/i,
]);

function roundRupees(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Redacts sensitive personal or payment identifiers from user-supplied notes.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Checks whether a string contains sensitive PII such as Aadhaar, PAN, phone,
 * email, or bank/card digits.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Evaluates freshness of an official NPPA / DPCO source verification date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const ageDays = Math.floor((referenceDate.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { status: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { status: 'fresh', ageDays, needsReview: false };
  }
  return { status: 'stale', ageDays, needsReview: true };
}

/**
 * Checks whether an input payload or text attempts to ask for or supply
 * medicine substitutions, dosage changes, or clinical treatment decisions.
 */
export function detectClinicalBoundaryRequest(input = {}) {
  if (!input || typeof input !== 'object') {
    return { clinicalAdviceRefused: false, reasons: [] };
  }
  const reasons = [];

  for (const key of DISALLOWED_CLINICAL_INPUT_KEYS) {
    if (input[key] !== undefined && input[key] !== null && String(input[key]).trim() !== '') {
      reasons.push(`Field "${key}" relates to clinical/treatment decisions outside price-control scope.`);
    }
  }

  const textToCheck = [input.notes, input.query, input.question].filter((v) => typeof v === 'string').join(' ');
  for (const pattern of CLINICAL_REQUEST_PATTERNS) {
    if (pattern.test(textToCheck)) {
      reasons.push('Guidance on medicine substitutions, dosage changes, or treatment decisions is not provided.');
      break;
    }
  }

  return {
    clinicalAdviceRefused: reasons.length > 0,
    reasons,
    boundaryNotice: MEDICAL_BOUNDARY_NOTICE,
  };
}

/**
 * Compares printed pack MRP against the actual amount billed (accounting for
 * pack size / loose-unit pro-rata calculation, extra GST billed on top of MRP,
 * and optional NPPA ex-GST ceiling price + applicable GST slab).
 *
 * Does not recommend substitutions, dosage changes, or treatment decisions.
 */
export function compareMedicineCharge(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Comparison input must be a non-null object.');
  }

  const printedPackMrp = Number(input.printedPackMrp);
  const printedPackUnits = Number(input.printedPackUnits ?? 1);
  const purchasedUnits = Number(input.purchasedUnits ?? printedPackUnits);
  const amountCharged = Number(input.amountCharged);
  const extraTaxBilledOnTopOfMrp = Boolean(input.extraTaxBilledOnTopOfMrp);
  const mrpTamperedOrMissing = Boolean(input.mrpTamperedOrMissing);

  if (!Number.isFinite(printedPackMrp) || printedPackMrp <= 0) {
    throw new Error('printedPackMrp must be a positive number.');
  }
  if (!Number.isFinite(printedPackUnits) || printedPackUnits <= 0) {
    throw new Error('printedPackUnits must be a positive number.');
  }
  if (!Number.isFinite(purchasedUnits) || purchasedUnits <= 0) {
    throw new Error('purchasedUnits must be a positive number.');
  }
  if (!Number.isFinite(amountCharged) || amountCharged < 0) {
    throw new Error('amountCharged must be a non-negative number.');
  }

  const printedPerUnitMrp = roundRupees(printedPackMrp / printedPackUnits);
  const expectedProRataMrp = roundRupees((printedPackMrp / printedPackUnits) * purchasedUnits);
  const retailOverchargeAmount = roundRupees(Math.max(0, amountCharged - expectedProRataMrp));
  const billedAbovePrintedMrp = amountCharged > expectedProRataMrp + 0.01;
  const isLooseUnitPurchase = purchasedUnits !== printedPackUnits;

  let ceilingAnalysis = null;
  if (input.notifiedCeilingPerUnitExclTax !== undefined && input.notifiedCeilingPerUnitExclTax !== null) {
    const ceilingExclTax = Number(input.notifiedCeilingPerUnitExclTax);
    const applicableGstPercent = Number(input.applicableGstPercent ?? 0);
    if (!Number.isFinite(ceilingExclTax) || ceilingExclTax <= 0) {
      throw new Error('notifiedCeilingPerUnitExclTax must be a positive number when provided.');
    }
    if (!Number.isFinite(applicableGstPercent) || applicableGstPercent < 0 || applicableGstPercent > 28) {
      throw new Error('applicableGstPercent must be between 0 and 28.');
    }

    const ceilingPerUnitInclGst = roundRupees(ceilingExclTax * (1 + applicableGstPercent / 100));
    const expectedCeilingForPack = roundRupees(ceilingPerUnitInclGst * printedPackUnits);
    const packMrpExceedsCeiling = printedPackMrp > expectedCeilingForPack + 0.01;
    const packMrpExcessAmount = roundRupees(Math.max(0, printedPackMrp - expectedCeilingForPack));

    ceilingAnalysis = {
      notifiedCeilingPerUnitExclTax: ceilingExclTax,
      applicableGstPercent,
      ceilingPerUnitInclGst,
      expectedCeilingForPack,
      packMrpExceedsCeiling,
      packMrpExcessAmount,
      taxDisplayNote:
        'NPPA ceiling price is notified excluding GST; applicable GST is added once to compare fairly against the tax-inclusive printed MRP.',
    };
  }

  let primaryScenario = OVERCHARGE_SCENARIOS.NO_OVERCHARGE_DETECTED;
  if (mrpTamperedOrMissing) {
    primaryScenario = OVERCHARGE_SCENARIOS.TAMPERED_OR_MISSING_MRP;
  } else if (extraTaxBilledOnTopOfMrp && billedAbovePrintedMrp) {
    primaryScenario = OVERCHARGE_SCENARIOS.TAX_ADDED_ON_PRINTED_MRP;
  } else if (billedAbovePrintedMrp && isLooseUnitPurchase) {
    primaryScenario = OVERCHARGE_SCENARIOS.LOOSE_UNIT_PRO_RATA_MISMATCH;
  } else if (billedAbovePrintedMrp) {
    primaryScenario = OVERCHARGE_SCENARIOS.BILLED_ABOVE_PRINTED_MRP;
  } else if (ceilingAnalysis?.packMrpExceedsCeiling) {
    primaryScenario = OVERCHARGE_SCENARIOS.PACK_MRP_EXCEEDS_NPPA_CEILING;
  }

  const clinicalBoundary = detectClinicalBoundaryRequest(input);

  return {
    issueNumber: 3289,
    printedPackMrp,
    printedPackUnits,
    purchasedUnits,
    isLooseUnitPurchase,
    printedPerUnitMrp,
    expectedProRataMrp,
    amountCharged,
    billedAbovePrintedMrp,
    retailOverchargeAmount,
    extraTaxBilledOnTopOfMrp,
    mrpTamperedOrMissing,
    ceilingAnalysis,
    primaryScenario,
    recommendsSubstitutions: false,
    recommendsDosageChanges: false,
    makesTreatmentDecisions: false,
    clinicalAdviceRefused: clinicalBoundary.clinicalAdviceRefused,
    clinicalBoundaryReasons: clinicalBoundary.reasons,
    medicalBoundaryNotice: MEDICAL_BOUNDARY_NOTICE,
  };
}

/**
 * Locates the appropriate official complaint route(s) for a price-control
 * or retail overcharging scenario.
 */
export function locateOfficialComplaintRoute(scenarioOrComparison = {}) {
  const scenario =
    typeof scenarioOrComparison === 'string'
      ? scenarioOrComparison
      : scenarioOrComparison?.primaryScenario || OVERCHARGE_SCENARIOS.BILLED_ABOVE_PRINTED_MRP;

  const scenarioMap = {
    [OVERCHARGE_SCENARIOS.TAX_ADDED_ON_PRINTED_MRP]: OVERCHARGE_SCENARIOS.BILLED_ABOVE_PRINTED_MRP,
  };
  const lookupScenario = scenarioMap[scenario] || scenario;

  const matchedRoutes = COMPLAINT_ROUTES.filter((route) => route.scenario === lookupScenario);

  if (scenario === OVERCHARGE_SCENARIOS.NO_OVERCHARGE_DETECTED) {
    return {
      scenario,
      overchargeDetected: false,
      routes: [],
      nextStepNote:
        'Amount billed does not exceed the pro-rata printed MRP (or notified ceiling + GST where checked). Verify exact strength, dosage form, and pack size on Pharma Sahi Daam (https://nppaipdms.gov.in) before submitting a complaint.',
      officialSources: OFFICIAL_NPPA_SOURCES,
      recommendsSubstitutions: false,
      recommendsDosageChanges: false,
      makesTreatmentDecisions: false,
      medicalBoundaryNotice: MEDICAL_BOUNDARY_NOTICE,
    };
  }

  return {
    scenario,
    overchargeDetected: true,
    routes: matchedRoutes.length > 0 ? matchedRoutes : [COMPLAINT_ROUTES[0], COMPLAINT_ROUTES[1]],
    nextStepNote:
      scenario === OVERCHARGE_SCENARIOS.TAX_ADDED_ON_PRINTED_MRP
        ? 'Printed MRP is already inclusive of all taxes (including GST). Adding GST on top of printed MRP is an illegal retail overcharge; report via NPPA Pharma Jan Samadhan and NCH.'
        : 'Prepare clear pack photos and the itemized pharmacy bill before filing on the official portal.',
    officialSources: OFFICIAL_NPPA_SOURCES,
    recommendsSubstitutions: false,
    recommendsDosageChanges: false,
    makesTreatmentDecisions: false,
    medicalBoundaryNotice: MEDICAL_BOUNDARY_NOTICE,
  };
}

/**
 * Generates a local-only receipt-and-pack-photo evidence checklist for filing
 * an NPPA / consumer overcharging complaint, with PII redaction on notes.
 */
export function generateEvidenceChecklist(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const comparison =
    safeOptions.comparison ||
    (safeOptions.printedPackMrp !== undefined && safeOptions.amountCharged !== undefined
      ? compareMedicineCharge(safeOptions)
      : null);

  const scenario = comparison?.primaryScenario || safeOptions.scenario || OVERCHARGE_SCENARIOS.BILLED_ABOVE_PRINTED_MRP;
  const rawNotes = typeof safeOptions.notes === 'string' ? safeOptions.notes : '';
  const notesContainedPII = containsSensitivePII(rawNotes);
  const sanitizedNotes = notesContainedPII ? redactSensitiveText(rawNotes) : rawNotes.trim();
  const clinicalBoundary = detectClinicalBoundaryRequest(safeOptions);

  const items = [
    {
      id: 'photo-pack-mrp',
      category: 'pack_photo',
      title: 'Photo of Printed MRP & Tax Statement',
      instruction:
        'Capture a sharp, well-lit photo of the printed "MRP Rs. ... (Inclusive of all taxes)" line on the strip, bottle, carton, or vial.',
      mandatory: true,
      completed: false,
    },
    {
      id: 'photo-composition-formulation',
      category: 'pack_photo',
      title: 'Photo of Exact Formulation, Strength & Pack Size',
      instruction:
        'Capture the generic salt composition, strength (e.g., mg/ml), dosage form (e.g., Tablet / SR / Syrup / Injection), and total pack unit count (e.g., 10 Tabs / 100 ml).',
      mandatory: true,
      completed: false,
    },
    {
      id: 'photo-batch-expiry',
      category: 'pack_photo',
      title: 'Photo of Batch Number, Mfg. Date & Expiry Date',
      instruction:
        'Capture the batch/lot code and manufacturing/expiry dates so NPPA can verify which price-notification period applied to that batch.',
      mandatory: true,
      completed: false,
    },
    {
      id: 'receipt-itemized-bill',
      category: 'receipt',
      title: 'Itemized Pharmacy Bill / GST Tax Invoice',
      instruction:
        'Keep the printed or digital invoice showing pharmacy name/address, GSTIN/drug licence number (if printed), bill date, medicine name, billed quantity, and billed amount.',
      mandatory: true,
      completed: false,
    },
    {
      id: 'receipt-payment-proof',
      category: 'receipt',
      title: 'Payment Proof (UPI / Card / Cash Receipt)',
      instruction:
        'Save the UPI/card transaction confirmation (masking full bank/card numbers before sharing outside official portals) matching the billed total.',
      mandatory: false,
      completed: false,
    },
  ];

  if (comparison?.isLooseUnitPurchase || scenario === OVERCHARGE_SCENARIOS.LOOSE_UNIT_PRO_RATA_MISMATCH) {
    items.push({
      id: 'photo-loose-strip-math',
      category: 'pack_photo',
      title: 'Loose/Cut-Strip Pro-Rata Verification Photo',
      instruction:
        'Photograph the cut strip alongside the printed pack MRP/unit count and note the exact number of loose units purchased vs. billed.',
      mandatory: true,
      completed: false,
    });
  }

  if (scenario === OVERCHARGE_SCENARIOS.PACK_MRP_EXCEEDS_NPPA_CEILING) {
    items.push({
      id: 'nppa-notification-ref',
      category: 'regulatory_reference',
      title: 'NPPA Ceiling Price Notification / Pharma Sahi Daam Screenshot',
      instruction:
        'Note the matching NPPA S.O. notification number/date or Pharma Sahi Daam lookup showing ceiling price (excl. GST) and applicable GST.',
      mandatory: true,
      completed: false,
    });
  }

  if (scenario === OVERCHARGE_SCENARIOS.TAMPERED_OR_MISSING_MRP) {
    items.push({
      id: 'photo-tampered-label',
      category: 'pack_photo',
      title: 'Close-Up Photo of Tampered, Over-Stickered, or Defaced MRP',
      instruction:
        'Capture an angled and straight-on close-up showing any scratched-out print, double sticker, or missing MRP declaration.',
      mandatory: true,
      completed: false,
    });
  }

  const routeInfo = locateOfficialComplaintRoute(scenario);

  return {
    issueNumber: 3289,
    localOnly: true,
    scenario,
    comparison,
    recommendedRoutes: routeInfo.routes,
    items,
    notesContainedPII,
    sanitizedNotes,
    recommendsSubstitutions: false,
    recommendsDosageChanges: false,
    makesTreatmentDecisions: false,
    clinicalAdviceRefused: clinicalBoundary.clinicalAdviceRefused,
    clinicalBoundaryReasons: clinicalBoundary.reasons,
    medicalBoundaryNotice: MEDICAL_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_EVIDENCE_NOTICE,
  };
}

/**
 * Returns the complete Medicine Overcharging and Price-Ceiling Complaint
 * Preparation Guide overview with source freshness checks.
 */
export function getMedicineOverchargingGuideOverview(options = {}) {
  const { topic = null, referenceDate = new Date() } =
    options && typeof options === 'object' ? options : {};

  const officialSources = OFFICIAL_NPPA_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  const distinctionGuides = topic
    ? PRICE_DISTINCTION_GUIDES.filter((guide) => guide.topic === topic)
    : PRICE_DISTINCTION_GUIDES;

  return {
    metadata: ISSUE_3289_METADATA,
    medicalBoundaryNotice: MEDICAL_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_AND_EVIDENCE_NOTICE,
    officialSources,
    distinctionGuides,
    complaintRoutes: COMPLAINT_ROUTES,
    defaultChecklist: generateEvidenceChecklist().items,
  };
}

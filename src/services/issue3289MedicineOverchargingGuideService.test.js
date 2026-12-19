import { describe, expect, it } from 'vitest';
import {
  ISSUE_3289_METADATA,
  MEDICAL_BOUNDARY_NOTICE,
  OFFICIAL_NPPA_SOURCES,
  PRICE_DISTINCTION_TOPICS,
  OVERCHARGE_SCENARIOS,
  redactSensitiveText,
  containsSensitivePII,
  evaluateSourceFreshness,
  detectClinicalBoundaryRequest,
  compareMedicineCharge,
  locateOfficialComplaintRoute,
  generateEvidenceChecklist,
  getMedicineOverchargingGuideOverview,
} from './issue3289MedicineOverchargingGuideService';

describe('issue3289MedicineOverchargingGuideService', () => {
  it('explains pack-size, formulation, and tax/price display distinctions with official NPPA links', () => {
    const overview = getMedicineOverchargingGuideOverview({
      referenceDate: new Date('2026-12-20T00:00:00Z'),
    });

    expect(overview.metadata).toEqual(ISSUE_3289_METADATA);
    expect(overview.metadata.recommendsSubstitutions).toBe(false);
    expect(overview.metadata.recommendsDosageChanges).toBe(false);
    expect(overview.metadata.makesTreatmentDecisions).toBe(false);

    expect(overview.distinctionGuides.map((g) => g.topic)).toEqual([
      PRICE_DISTINCTION_TOPICS.PACK_SIZE,
      PRICE_DISTINCTION_TOPICS.FORMULATION,
      PRICE_DISTINCTION_TOPICS.TAX_AND_PRICE_DISPLAY,
    ]);

    const taxGuide = overview.distinctionGuides.find(
      (g) => g.topic === PRICE_DISTINCTION_TOPICS.TAX_AND_PRICE_DISPLAY
    );
    expect(taxGuide.summary).toMatch(/inclusive of all taxes/i);
    expect(taxGuide.summary).toMatch(/excluding GST/i);

    expect(OFFICIAL_NPPA_SOURCES.some((s) => s.url === 'https://nppa.gov.in')).toBe(true);
    expect(OFFICIAL_NPPA_SOURCES.some((s) => s.url === 'https://nppaipdms.gov.in')).toBe(true);
    expect(overview.officialSources.every((s) => s.freshness.status === 'fresh')).toBe(true);

    const filtered = getMedicineOverchargingGuideOverview({
      topic: PRICE_DISTINCTION_TOPICS.PACK_SIZE,
    });
    expect(filtered.distinctionGuides).toHaveLength(1);
    expect(filtered.distinctionGuides[0].topic).toBe(PRICE_DISTINCTION_TOPICS.PACK_SIZE);
  });

  it('computes loose-unit pro-rata MRP and detects retail overcharges and extra GST billed on MRP', () => {
    const looseOvercharge = compareMedicineCharge({
      printedPackMrp: 150,
      printedPackUnits: 15,
      purchasedUnits: 4,
      amountCharged: 55,
    });

    expect(looseOvercharge.isLooseUnitPurchase).toBe(true);
    expect(looseOvercharge.printedPerUnitMrp).toBe(10);
    expect(looseOvercharge.expectedProRataMrp).toBe(40);
    expect(looseOvercharge.billedAbovePrintedMrp).toBe(true);
    expect(looseOvercharge.retailOverchargeAmount).toBe(15);
    expect(looseOvercharge.primaryScenario).toBe(OVERCHARGE_SCENARIOS.LOOSE_UNIT_PRO_RATA_MISMATCH);

    const extraTaxOvercharge = compareMedicineCharge({
      printedPackMrp: 100,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 112,
      extraTaxBilledOnTopOfMrp: true,
    });

    expect(extraTaxOvercharge.primaryScenario).toBe(OVERCHARGE_SCENARIOS.TAX_ADDED_ON_PRINTED_MRP);
    expect(extraTaxOvercharge.retailOverchargeAmount).toBe(12);

    const route = locateOfficialComplaintRoute(extraTaxOvercharge);
    expect(route.overchargeDetected).toBe(true);
    expect(route.routes.some((r) => r.url === 'https://nppaipdms.gov.in')).toBe(true);
    expect(route.nextStepNote).toMatch(/inclusive of all taxes/i);
  });

  it('compares ex-GST NPPA ceiling price + applicable GST against printed pack MRP accurately', () => {
    // Ceiling Rs 10/tab excl GST + 12% GST = Rs 11.20/tab incl GST -> Rs 112 for 10 tabs.
    const withinCeiling = compareMedicineCharge({
      printedPackMrp: 112,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 112,
      notifiedCeilingPerUnitExclTax: 10,
      applicableGstPercent: 12,
    });

    expect(withinCeiling.ceilingAnalysis.ceilingPerUnitInclGst).toBe(11.2);
    expect(withinCeiling.ceilingAnalysis.expectedCeilingForPack).toBe(112);
    expect(withinCeiling.ceilingAnalysis.packMrpExceedsCeiling).toBe(false);
    expect(withinCeiling.primaryScenario).toBe(OVERCHARGE_SCENARIOS.NO_OVERCHARGE_DETECTED);

    const exceedsCeiling = compareMedicineCharge({
      printedPackMrp: 140,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 140,
      notifiedCeilingPerUnitExclTax: 10,
      applicableGstPercent: 12,
    });

    expect(exceedsCeiling.ceilingAnalysis.packMrpExceedsCeiling).toBe(true);
    expect(exceedsCeiling.ceilingAnalysis.packMrpExcessAmount).toBe(28);
    expect(exceedsCeiling.primaryScenario).toBe(OVERCHARGE_SCENARIOS.PACK_MRP_EXCEEDS_NPPA_CEILING);

    const route = locateOfficialComplaintRoute(exceedsCeiling);
    expect(route.overchargeDetected).toBe(true);
    expect(route.routes[0].id).toBe('nppa-pharma-jan-samadhan');
    expect(route.routes[0].notificationReferenceUrl).toBe('https://nppa.gov.in');
  });

  it('routes tampered/missing MRP to drug control authorities and handles non-overcharge cleanly', () => {
    const tampered = compareMedicineCharge({
      printedPackMrp: 90,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 90,
      mrpTamperedOrMissing: true,
    });
    expect(tampered.primaryScenario).toBe(OVERCHARGE_SCENARIOS.TAMPERED_OR_MISSING_MRP);

    const tamperedRoute = locateOfficialComplaintRoute(tampered);
    expect(tamperedRoute.routes[0].url).toBe('https://cdsco.gov.in');

    const noOverchargeRoute = locateOfficialComplaintRoute(OVERCHARGE_SCENARIOS.NO_OVERCHARGE_DETECTED);
    expect(noOverchargeRoute.overchargeDetected).toBe(false);
    expect(noOverchargeRoute.routes).toEqual([]);
  });

  it('generates receipt-and-pack-photo evidence checklists with PII redaction', () => {
    const checklist = generateEvidenceChecklist({
      printedPackMrp: 120,
      printedPackUnits: 10,
      purchasedUnits: 5,
      amountCharged: 80,
      notes: 'Call 9876543210 or email patient@example.com Aadhaar 1234 5678 9012',
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.scenario).toBe(OVERCHARGE_SCENARIOS.LOOSE_UNIT_PRO_RATA_MISMATCH);
    expect(checklist.items.some((i) => i.id === 'photo-pack-mrp')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'photo-composition-formulation')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'photo-batch-expiry')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'receipt-itemized-bill')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'photo-loose-strip-math')).toBe(true);

    expect(checklist.notesContainedPII).toBe(true);
    expect(checklist.sanitizedNotes).not.toContain('9876543210');
    expect(checklist.sanitizedNotes).not.toContain('patient@example.com');
    expect(checklist.sanitizedNotes).not.toContain('1234 5678 9012');
    expect(containsSensitivePII(checklist.sanitizedNotes)).toBe(false);
    expect(redactSensitiveText('PAN ABCDE1234F')).toBe('PAN [REDACTED-PAN]');
  });

  it('never recommends substitutions, dosage changes, or treatment decisions and refuses clinical requests', () => {
    const clinicalCheck = detectClinicalBoundaryRequest({
      query: 'Should I switch medicine to a cheaper substitute or reduce dose?',
      dosageChange: 'half tablet',
    });

    expect(clinicalCheck.clinicalAdviceRefused).toBe(true);
    expect(clinicalCheck.reasons.length).toBeGreaterThanOrEqual(2);
    expect(clinicalCheck.boundaryNotice).toBe(MEDICAL_BOUNDARY_NOTICE);

    const comparison = compareMedicineCharge({
      printedPackMrp: 100,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 120,
      query: 'Can you recommend an alternative brand or change dosage?',
    });

    expect(comparison.recommendsSubstitutions).toBe(false);
    expect(comparison.recommendsDosageChanges).toBe(false);
    expect(comparison.makesTreatmentDecisions).toBe(false);
    expect(comparison.clinicalAdviceRefused).toBe(true);
    expect(comparison.medicalBoundaryNotice).toBe(MEDICAL_BOUNDARY_NOTICE);

    const checklist = generateEvidenceChecklist({
      printedPackMrp: 100,
      printedPackUnits: 10,
      purchasedUnits: 10,
      amountCharged: 120,
      substituteMedicine: 'Brand X',
    });
    expect(checklist.clinicalAdviceRefused).toBe(true);
    expect(checklist.recommendsSubstitutions).toBe(false);
    expect(checklist.recommendsDosageChanges).toBe(false);
    expect(checklist.makesTreatmentDecisions).toBe(false);
  });

  it('validates invalid comparison inputs and evaluates source freshness accurately', () => {
    expect(() => compareMedicineCharge(null)).toThrow(/non-null object/i);
    expect(() => compareMedicineCharge({ printedPackMrp: 0, amountCharged: 10 })).toThrow(
      /printedPackMrp/i
    );
    expect(() =>
      compareMedicineCharge({ printedPackMrp: 100, printedPackUnits: -1, amountCharged: 10 })
    ).toThrow(/printedPackUnits/i);
    expect(() =>
      compareMedicineCharge({
        printedPackMrp: 100,
        printedPackUnits: 10,
        purchasedUnits: 10,
        amountCharged: 100,
        notifiedCeilingPerUnitExclTax: 10,
        applicableGstPercent: 50,
      })
    ).toThrow(/applicableGstPercent/i);

    expect(evaluateSourceFreshness('2026-12-01', new Date('2026-12-16')).status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-01-01', new Date('2026-12-16')).status).toBe('stale');
    expect(evaluateSourceFreshness('invalid-date', new Date('2026-12-16')).status).toBe('unknown');
  });
});

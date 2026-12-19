import { describe, it, expect } from 'vitest';
import {
  COMMODITY_SALE_CHANNELS,
  ISSUE_3323_METADATA,
  MANDATORY_DECLARATIONS,
  OBSERVATION_CLASSIFICATIONS,
  OFFICIAL_COMPLAINT_CHANNELS,
  PHOTO_RECEIPT_CHECKLIST,
  RULE_EXEMPTIONS_AND_SPECIAL_CASES,
  SOURCE_VERSION_INFO,
  STATE_LEGAL_METROLOGY_DIRECTORY,
  SUSPECTED_VS_VERIFIED_COMPARISON,
  buildComplaintEscalationRoutes,
  buildPhotoReceiptChecklist,
  calculateExpectedUnitSalePrice,
  classifyPackagedCommodityObservation,
  compareChargedPriceVsMrp,
  detectSensitivePII,
  evaluateOfficialInspectionOutcome,
  evaluateSourceFreshness,
  explainMandatoryDeclarations,
  exportPackagedCommodityReportText,
  filterStateMetrologyDirectory,
  generatePackagedCommodityReport,
  getPackagedCommodityGuideOverview,
  getSourceVersionDisplay,
  isOfficialGovUrl,
  isValidIsoDate,
  lookupStateMetrologyController,
  neutralizeAccusatoryLanguage,
  sanitizeReportText,
} from './issue3323PackagedCommodityMrpLabelGuideService.js';

describe('Issue #3323: Packaged Commodity MRP, Net-Quantity and Label-Declaration Complaint Guide', () => {
  it('exposes accurate metadata, source version display, and verified HTTPS .gov.in/.nic.in URLs', () => {
    expect(ISSUE_3323_METADATA.issueNumber).toBe(3323);
    expect(ISSUE_3323_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3323_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3323_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3323_METADATA.distinguishesSuspectedFromVerified).toBe(true);
    expect(ISSUE_3323_METADATA.displaysSourceVersion).toBe(true);

    const versionDisplay = getSourceVersionDisplay({ referenceDate: '2026-12-18' });
    expect(versionDisplay.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(versionDisplay.primaryStatute).toContain('Legal Metrology Act, 2009');
    expect(versionDisplay.primaryRules).toContain('Packaged Commodities');
    expect(versionDisplay.freshness.status).toBe('fresh');
    expect(isOfficialGovUrl(versionDisplay.officialReferenceUrl)).toBe(true);

    for (const channel of OFFICIAL_COMPLAINT_CHANNELS) {
      expect(isOfficialGovUrl(channel.officialUrl)).toBe(true);
      if (channel.alternateOfficialUrl) {
        expect(isOfficialGovUrl(channel.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(channel.lastVerified)).toBe(true);
      expect(channel.isOfficial).toBe(true);
    }

    for (const state of STATE_LEGAL_METROLOGY_DIRECTORY) {
      expect(isOfficialGovUrl(state.centralDirectoryUrl)).toBe(true);
      if (state.verifiedPortalUrl) expect(isOfficialGovUrl(state.verifiedPortalUrl)).toBe(true);
      if (state.stateGrievancePortalUrl) expect(isOfficialGovUrl(state.stateGrievancePortalUrl)).toBe(true);
      expect(isValidIsoDate(state.lastVerified)).toBe(true);
    }

    expect(isOfficialGovUrl('http://consumeraffairs.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://gov.in.fake.example')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
  });

  it('evaluates source freshness across fresh, aging, stale, and future-dated states', () => {
    expect(evaluateSourceFreshness('2026-12-18', '2026-12-18').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-18').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-18').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-18').status).toBe('future_dated');
    expect(evaluateSourceFreshness('invalid', '2026-12-18').status).toBe('stale');
  });

  it('explains mandatory declarations for retail, imported, and e-commerce packages including Rule 6(10) and Rule 26 exemptions', () => {
    expect(MANDATORY_DECLARATIONS.length).toBeGreaterThanOrEqual(8);
    expect(RULE_EXEMPTIONS_AND_SPECIAL_CASES.length).toBeGreaterThanOrEqual(4);

    const retailFood = explainMandatoryDeclarations({
      channel: COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      isFoodOrPerishable: true,
      netQuantityValue: 500,
      netQuantityUnit: 'g',
    });
    expect(retailFood.coveredUnderRetailRules).toBe(true);
    expect(retailFood.applicableDeclarations.some((d) => d.id === 'best_before_or_use_by')).toBe(true);
    expect(retailFood.applicableDeclarations.some((d) => d.id === 'month_year_mfg_pack_import')).toBe(true);
    expect(retailFood.applicableDeclarations.some((d) => d.id === 'unit_sale_price')).toBe(true);

    const ecom = explainMandatoryDeclarations({
      channel: COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      netQuantityValue: 1,
      netQuantityUnit: 'L',
    });
    expect(ecom.applicableDeclarations.some((d) => d.id === 'month_year_mfg_pack_import')).toBe(false);
    expect(ecom.applicableDeclarations.some((d) => d.id === 'country_of_origin')).toBe(true);
    expect(ecom.ecommerceMonthYearProviso).toMatch(/Rule 6\(10\)/);

    const smallSachet = explainMandatoryDeclarations({
      channel: COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      netQuantityValue: 8,
      netQuantityUnit: 'ml',
    });
    expect(smallSachet.coveredUnderRetailRules).toBe(false);
    expect(smallSachet.potentialExemptions.some((e) => e.id === 'small_pack_10g_10ml')).toBe(true);
  });

  it('computes Rule 6(11) Unit Sale Price and detects retail MRP overcharging', () => {
    const uspGrams = calculateExpectedUnitSalePrice({
      printedMrp: 150,
      netQuantityValue: 500,
      netQuantityUnit: 'g',
      printedUnitSalePrice: 0.3,
    });
    expect(uspGrams.valid).toBe(true);
    expect(uspGrams.expectedUnitSalePrice).toBe(0.3);
    expect(uspGrams.uspDenominatorLabel).toBe('per g');
    expect(uspGrams.uspDiscrepancyDetected).toBe(false);

    const uspKg = calculateExpectedUnitSalePrice({
      printedMrp: 240,
      netQuantityValue: 2000,
      netQuantityUnit: 'g',
      printedUnitSalePrice: 140,
    });
    expect(uspKg.valid).toBe(true);
    expect(uspKg.expectedUnitSalePrice).toBe(120);
    expect(uspKg.uspDenominatorLabel).toBe('per kg');
    expect(uspKg.uspDiscrepancyDetected).toBe(true);

    const overcharge = compareChargedPriceVsMrp({
      printedMrp: 40,
      quantityPurchased: 2,
      billedAmount: 80,
      extraTaxOrFeeAdded: 14.4,
    });
    expect(overcharge.valid).toBe(true);
    expect(overcharge.expectedMaxTotal).toBe(80);
    expect(overcharge.overchargeAmount).toBe(14.4);
    expect(overcharge.isSuspectedMrpOvercharge).toBe(true);
  });

  it('strictly distinguishes suspected discrepancy from verified violation', () => {
    expect(SUSPECTED_VS_VERIFIED_COMPARISON.length).toBe(4);

    const mrpObs = classifyPackagedCommodityObservation({
      printedMrp: 50,
      quantityPurchased: 1,
      billedAmount: 65,
    });
    expect(mrpObs.classification).toBe(OBSERVATION_CLASSIFICATIONS.SUSPECTED_MRP_OVERCHARGE);
    expect(mrpObs.legalStatus).toBe('suspected_discrepancy');
    expect(mrpObs.isVerifiedViolation).toBe(false);

    const dualMrpObs = classifyPackagedCommodityObservation({
      mrpTamperedOrDualSticker: true,
    });
    expect(dualMrpObs.classification).toBe(OBSERVATION_CLASSIFICATIONS.SUSPECTED_MRP_TAMPERING_OR_DUAL);
    expect(dualMrpObs.isVerifiedViolation).toBe(false);

    const smallShortfallObs = classifyPackagedCommodityObservation({
      netQuantityValue: 500,
      netQuantityUnit: 'g',
      observedNetQuantity: 492,
      hasWhenPackedLegend: true,
    });
    expect(smallShortfallObs.classification).toBe(OBSERVATION_CLASSIFICATIONS.POSSIBLE_MPE_OR_TARE_REVIEW_NEEDED);
    expect(smallShortfallObs.isVerifiedViolation).toBe(false);

    const largerShortfallObs = classifyPackagedCommodityObservation({
      netQuantityValue: 1000,
      netQuantityUnit: 'g',
      observedNetQuantity: 910,
    });
    expect(largerShortfallObs.classification).toBe(OBSERVATION_CLASSIFICATIONS.SUSPECTED_NET_QUANTITY_SHORTFALL);
    expect(largerShortfallObs.isVerifiedViolation).toBe(false);

    const ecomOnlyDateMissing = classifyPackagedCommodityObservation({
      channel: COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      ecommerceListingMissingFields: ['month_year_mfg_pack_import'],
    });
    expect(ecomOnlyDateMissing.classification).toBe(OBSERVATION_CLASSIFICATIONS.LIKELY_EXEMPT_OR_OUTSIDE_PC_RULES);
    expect(ecomOnlyDateMissing.isVerifiedViolation).toBe(false);

    const dpcoMed = classifyPackagedCommodityObservation({
      isDpcoMedicine: true,
      printedMrp: 100,
      billedAmount: 130,
    });
    expect(dpcoMed.classification).toBe(OBSERVATION_CLASSIFICATIONS.LIKELY_EXEMPT_OR_OUTSIDE_PC_RULES);
    expect(dpcoMed.recommendedChannelId).toBe('nppa-jan-samadhan');

    // Only an official authority record yields verified_violation
    const unverifiedOutcome = evaluateOfficialInspectionOutcome({
      issuedByLegalMetrologyOfficer: false,
      officialOrderOrPanchnamaRef: 'TEST-1234',
      outcomeType: 'compounding_notice',
    });
    expect(unverifiedOutcome.isVerifiedViolation).toBe(false);

    const verifiedOutcome = evaluateOfficialInspectionOutcome({
      issuedByLegalMetrologyOfficer: true,
      officialOrderOrPanchnamaRef: 'LMO/MH/2026/0091',
      outcomeType: 'compounding_notice',
    });
    expect(verifiedOutcome.isVerifiedViolation).toBe(true);
    expect(verifiedOutcome.legalStatus).toBe('verified_violation');
  });

  it('builds tailored photo/receipt checklist and resolves State Legal Metrology Controller directory & complaint routes', () => {
    expect(PHOTO_RECEIPT_CHECKLIST.length).toBeGreaterThanOrEqual(8);

    const checklist = buildPhotoReceiptChecklist({
      channel: COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      completedIds: [
        'photo_pdp_front',
        'photo_mrp_panel',
        'photo_net_qty_and_usp',
        'photo_mfg_importer_origin',
        'photo_dates_batch_consumer_care',
        'receipt_itemized_bill',
        'privacy_redaction_check',
      ],
    });
    expect(checklist.readyForSubmission).toBe(true);
    expect(checklist.items.find((i) => i.id === 'ecommerce_listing_screenshot')?.applicableNow).toBe(true);

    const mh = lookupStateMetrologyController('MH');
    expect(mh.stateName).toBe('Maharashtra');
    expect(mh.verifiedPortalUrl).toBe('https://www.vaidhmapan.maharashtra.gov.in');

    const fallback = lookupStateMetrologyController('ZZ');
    expect(fallback.stateCode).toBe('OTHER');

    expect(filterStateMetrologyDirectory('kerala').some((s) => s.stateCode === 'KL')).toBe(true);

    const routes = buildComplaintEscalationRoutes({ stateCode: 'DL' });
    expect(routes[0].officialUrl).toBe('https://consumerhelpline.gov.in');
    expect(routes[1].officialUrl).toBe('https://weightnmeasures.delhi.gov.in');
    expect(routes.some((r) => r.officialUrl === 'https://e-jagriti.gov.in')).toBe(true);
    expect(routes.some((r) => r.officialUrl === 'https://pgportal.gov.in')).toBe(true);
  });

  it('redacts PII, neutralizes accusatory language, and exports local-only report with source version', () => {
    const raw = 'Call 9876543210 or test@example.com, Aadhaar 1234 5678 9012, UPI user@okicici. Store committed fraud!';
    expect(detectSensitivePII(raw)).toEqual(
      expect.arrayContaining(['email address', 'phone number', 'Aadhaar-like 12-digit number', 'UPI handle'])
    );

    const sanitized = sanitizeReportText(raw);
    expect(sanitized).not.toContain('9876543210');
    expect(sanitized).not.toContain('test@example.com');
    expect(sanitized).not.toContain('1234 5678 9012');
    expect(sanitized).not.toContain('user@okicici');

    const neutralized = neutralizeAccusatoryLanguage(raw);
    expect(neutralized.text).not.toMatch(/fraud/i);
    expect(neutralized.reframedTerms).toContain('fraud');

    const generated = generatePackagedCommodityReport({
      productName: 'Packaged Wheat Flour 5 kg',
      sellerName: 'Local Mart',
      stateCode: 'KA',
      channel: COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      purchaseDate: '2026-12-17',
      printedMrp: 280,
      billedAmount: 310,
      netQuantityValue: 5,
      netQuantityUnit: 'kg',
      printedUnitSalePrice: 56,
      notes: 'Cashier charged Rs 310 instead of Rs 280 MRP. Contact 9876543210 — total scam!',
      referenceDate: '2026-12-18',
    });

    expect(generated.status).toBe('ready_for_local_review');
    expect(generated.report.isVerifiedViolation).toBe(false);
    expect(generated.report.legalStatus).toBe('suspected_discrepancy');
    expect(generated.report.sourceVersion.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(generated.report.notes).not.toContain('9876543210');
    expect(generated.report.notes).not.toMatch(/scam/i);

    const text = exportPackagedCommodityReportText(generated);
    expect(text).toContain(SOURCE_VERSION_INFO.versionId);
    expect(text).toContain('SUSPECTED DISCREPANCY');
    expect(text).toContain('https://consumerhelpline.gov.in');
    expect(text).toContain('Controller of Legal Metrology, Government of Karnataka');

    const overview = getPackagedCommodityGuideOverview({ referenceDate: '2026-12-18' });
    expect(overview.sourceVersion.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(overview.officialComplaintChannels.length).toBeGreaterThanOrEqual(5);
  });
});

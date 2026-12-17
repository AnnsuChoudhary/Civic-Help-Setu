import { describe, expect, it } from 'vitest';
import {
  FARMER_RECORD_CHECKLIST_ITEMS,
  ISSUE_3352_METADATA,
  LIVE_DATA_AVAILABILITY_POLICY,
  LIVE_FEED_DISCLAIMER_LABEL,
  MSP_VS_PROCUREMENT_DISTINCTION,
  NO_CREDENTIALS_POLICY,
  NOTIFIED_CROP_PROFILES,
  OFFICIAL_NATIONAL_PROCUREMENT_SOURCES,
  PAYMENT_DELAY_CAUSES_AND_REMEDIES,
  PAYMENT_ESCALATION_LADDER,
  PROCUREMENT_WORKFLOW_STAGES,
  QUALITY_CHECK_FAQ_NORMS,
  QUALITY_REJECTION_SAFEGUARDS,
  SCOPE_BOUNDARY_NOTE,
  STATE_PROCUREMENT_PORTALS,
  buildFarmerProcurementChecklist,
  buildMspProcurementPrepSheetHtml,
  distinguishMspFromProcurementEligibility,
  evaluatePortalVerificationFreshness,
  explainQualityCheckAndPaymentFollowup,
  getLiveStatusDisclaimer,
  getMspProcurementGuide,
  getProcurementProcessGuide,
  routeStateAndCropProcurement,
  sanitizeFarmerProcurementInput,
} from './issue3352MspProcurementGuideService.js';

describe('Issue #3352 Minimum Support Price Procurement Centre Token and Payment Status Guide', () => {
  it('enforces zero-credential, non-live-default metadata and clear scope boundaries', () => {
    expect(ISSUE_3352_METADATA.issueNumber).toBe(3352);
    expect(ISSUE_3352_METADATA.liveDataConnectedByDefault).toBe(false);
    expect(ISSUE_3352_METADATA.requestsLoginCredentials).toBe(false);
    expect(ISSUE_3352_METADATA.asksForAadhaarOrPan).toBe(false);
    expect(ISSUE_3352_METADATA.asksForBankCredentials).toBe(false);
    expect(ISSUE_3352_METADATA.storesCredentials).toBe(false);

    expect(SCOPE_BOUNDARY_NOTE.excludedWithoutDuplication.map((e) => e.handledIn)).toEqual([
      'issue3351CropInsuranceRejectionAppealService.js',
      'issue3354SoilHealthCardService.js',
      'issue3358AgriElectricityPumpTariffService.js',
      'issue3359LandConsolidationChakRoadService.js',
    ]);
    expect(NO_CREDENTIALS_POLICY).toMatch(/never share or enter/i);
  });

  it('routes to state and crop-specific official .gov.in/.nic.in procurement portals with freshness checks', () => {
    expect(OFFICIAL_NATIONAL_PROCUREMENT_SOURCES.length).toBeGreaterThanOrEqual(8);
    expect(STATE_PROCUREMENT_PORTALS.length).toBe(15);

    for (const source of OFFICIAL_NATIONAL_PROCUREMENT_SOURCES) {
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }
    for (const state of STATE_PROCUREMENT_PORTALS) {
      expect(state.procurementPortalUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(state.mandiPortalUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    const upWheat = routeStateAndCropProcurement({
      stateCodeOrName: 'UP',
      cropIdOrName: 'wheat',
      districtName: 'Sitapur',
      asOfDate: new Date('2026-12-17'),
    });
    expect(upWheat.stateMatched).toBe(true);
    expect(upWheat.cropMatched).toBe(true);
    expect(upWheat.stateRoute.stateName).toBe('Uttar Pradesh');
    expect(upWheat.stateRoute.procurementPortalUrl).toBe('https://fcs.up.gov.in');
    expect(upWheat.stateRoute.verificationFreshness.status).toBe('FRESH');
    expect(upWheat.cropProfile.cropId).toBe('wheat');
    expect(upWheat.cropProfile.centralNodalAgency).toMatch(/FCI/i);

    const rjMustard = routeStateAndCropProcurement({
      stateCodeOrName: 'Rajasthan',
      cropIdOrName: 'mustard',
      asOfDate: new Date('2027-06-01'),
    });
    expect(rjMustard.stateRoute.stateCode).toBe('RJ');
    expect(rjMustard.stateRoute.procurementPortalUrl).toBe('https://food.rajasthan.gov.in');
    expect(rjMustard.stateRoute.verificationFreshness.status).toBe('STALE');
    expect(rjMustard.cropProfile.schemeType).toBe('PRICE_SUPPORT_SCHEME_PSS');
    expect(rjMustard.cropProfile.centralNodalAgency).toMatch(/NAFED/i);

    const fallback = routeStateAndCropProcurement({
      stateCodeOrName: 'UnknownState',
      cropIdOrName: 'custom_crop',
    });
    expect(fallback.stateMatched).toBe(false);
    expect(fallback.cropMatched).toBe(false);
    expect(fallback.stateRoute.nationalPortals.length).toBeGreaterThan(0);

    expect(evaluatePortalVerificationFreshness('invalid-date').status).toBe('UNKNOWN');
  });

  it('distinguishes MSP announcement from actual procurement eligibility and centre operations', () => {
    expect(MSP_VS_PROCUREMENT_DISTINCTION.keyDistinctions.length).toBe(4);

    const announcedOnly = distinguishMspFromProcurementEligibility({
      cropIdOrName: 'paddy',
      stateCodeOrName: 'MP',
      registrationCompleted: true,
      landAndCropVerified: false,
      centreNotifiedAndOperational: false,
      withinSanctionedWindowAndCap: false,
      faqQualityPassed: false,
    });
    expect(announcedOnly.mspCovered).toBe(true);
    expect(announcedOnly.mspAnnouncementStatus).toBe('CCEA_MSP_ANNOUNCED_BENCHMARK_ONLY');
    expect(announcedOnly.actualProcurementEligible).toBe(false);
    expect(announcedOnly.eligibilityReadiness).toBe(
      'NOT_YET_ELIGIBLE_COMPLETE_OPERATIONAL_PREREQUISITES'
    );
    expect(announcedOnly.blockingReasons.length).toBe(4);

    const readyToSell = distinguishMspFromProcurementEligibility({
      cropIdOrName: 'paddy',
      stateCodeOrName: 'OD',
      registrationCompleted: true,
      landAndCropVerified: true,
      centreNotifiedAndOperational: true,
      withinSanctionedWindowAndCap: true,
      faqQualityPassed: true,
    });
    expect(readyToSell.actualProcurementEligible).toBe(true);
    expect(readyToSell.eligibilityReadiness).toBe('ELIGIBLE_FOR_CENTRE_PROCUREMENT');

    const sugarcane = distinguishMspFromProcurementEligibility({
      cropIdOrName: 'sugarcane',
      stateCodeOrName: 'UP',
    });
    expect(sugarcane.mspCovered).toBe(false);
    expect(sugarcane.mspAnnouncementStatus).toBe('GOVERNED_BY_FRP_NOT_MSP');
    expect(sugarcane.actualProcurementEligible).toBe(false);

    const potato = distinguishMspFromProcurementEligibility({
      cropIdOrName: 'potato',
      stateCodeOrName: 'WB',
    });
    expect(potato.mspCovered).toBe(false);
    expect(potato.mspAnnouncementStatus).toBe('NOT_COVERED_UNDER_REGULAR_MSP');
  });

  it('explains all 6 procurement process stages, FAQ quality checks, and payment reference follow-up', () => {
    expect(PROCUREMENT_WORKFLOW_STAGES.length).toBe(6);
    expect(PROCUREMENT_WORKFLOW_STAGES.map((s) => s.id)).toEqual([
      'PRE_SEASON_REGISTRATION',
      'VERIFICATION_AND_QUANTITY_CAP',
      'TOKEN_OR_SLOT_ALLOTMENT',
      'ARRIVAL_AND_FAQ_QUALITY_CHECK',
      'WEIGHMENT_AND_RECEIPT_ISSUANCE',
      'DBT_PAYMENT_AND_REFERENCE_FOLLOWUP',
    ]);

    const process = getProcurementProcessGuide({
      stateCodeOrName: 'HR',
      cropIdOrName: 'wheat',
      currentStageId: 'TOKEN_OR_SLOT_ALLOTMENT',
    });
    expect(process.activeStage.stageOrder).toBe(3);
    expect(process.routing.stateRoute.procurementPortalUrl).toBe('https://fasal.haryana.gov.in');
    expect(process.qualityCheckNorms.length).toBe(QUALITY_CHECK_FAQ_NORMS.length);
    expect(process.qualityRejectionSafeguards.length).toBe(QUALITY_REJECTION_SAFEGUARDS.length);
    expect(process.paymentDelayRemedies.length).toBe(PAYMENT_DELAY_CAUSES_AND_REMEDIES.length);
    expect(process.paymentEscalationLadder.length).toBe(PAYMENT_ESCALATION_LADDER.length);

    const followup = explainQualityCheckAndPaymentFollowup({
      cropIdOrName: 'cotton',
      paymentIssueId: 'NPCI_OR_AADHAAR_MAPPER_INACTIVE',
      stateCodeOrName: 'GJ',
    });
    expect(followup.cropSpecificFaqSummary).toMatch(/8%/);
    expect(followup.matchedPaymentIssue.issueId).toBe('NPCI_OR_AADHAAR_MAPPER_INACTIVE');
    expect(followup.stateFollowupPortal).toBe('https://fcsca.gujarat.gov.in');
  });

  it('builds a farmer checklist for land/crop records and sale receipts across cultivator types', () => {
    expect(FARMER_RECORD_CHECKLIST_ITEMS.length).toBe(8);

    const ownerPendingPreSale = buildFarmerProcurementChecklist({
      stateCodeOrName: 'PB',
      cropIdOrName: 'paddy',
      farmerCategory: 'OWNER_CULTIVATOR',
      availableItemIds: ['land_ror_extract'],
    });
    expect(ownerPendingPreSale.applicableItems.length).toBe(7);
    expect(ownerPendingPreSale.readinessStatus).toBe('GATHER_PRE_SALE_LAND_CROP_OR_TOKEN_RECORDS');
    expect(ownerPendingPreSale.stateLandRecordTerm).toMatch(/Jamabandi/i);
    expect(ownerPendingPreSale.stateSaleReceiptTerm).toMatch(/J-Form/i);

    const tenantPreSaleReady = buildFarmerProcurementChecklist({
      stateCodeOrName: 'BR',
      cropIdOrName: 'paddy',
      farmerCategory: 'TENANT_OR_SHARECROPPER',
      availableItemIds: [
        'land_ror_extract',
        'crop_sowing_verification',
        'tenant_or_coowner_consent',
        'farmer_registration_acknowledgement',
        'token_or_slot_pass',
        'bank_dbt_readiness_check',
      ],
    });
    expect(tenantPreSaleReady.applicableItems.length).toBe(8);
    expect(tenantPreSaleReady.readinessStatus).toBe(
      'PRE_SALE_READY_COLLECT_SALE_RECEIPTS_AT_CENTRE'
    );
    expect(tenantPreSaleReady.missingSaleReceiptItems.map((i) => i.id)).toEqual([
      'weighment_and_faq_slip',
      'official_sale_receipt_jform',
    ]);
  });

  it('labels live token and payment data unavailable unless connected to a verified authoritative .gov.in/.nic.in feed', () => {
    const defaultStatus = getLiveStatusDisclaimer({
      stateCodeOrName: 'CG',
      cropIdOrName: 'paddy',
    });
    expect(defaultStatus.liveDataAvailable).toBe(false);
    expect(defaultStatus.statusLabel).toBe(LIVE_FEED_DISCLAIMER_LABEL);
    expect(defaultStatus.liveTokenStatus).toBe('UNAVAILABLE');
    expect(defaultStatus.livePaymentStatus).toBe('UNAVAILABLE');
    expect(defaultStatus.disclaimer).toBe(LIVE_DATA_AVAILABILITY_POLICY);
    expect(defaultStatus.officialCheckUrls).toContain('https://khadya.cg.nic.in');
    expect(defaultStatus.officialCheckUrls).toContain('https://pfms.nic.in');

    const unverifiedFeed = getLiveStatusDisclaimer({
      stateCodeOrName: 'CG',
      cropIdOrName: 'paddy',
      feedConnection: {
        connected: true,
        sourceUrl: 'https://unofficial-mandi-tracker.example.com/feed',
        fetchedAt: '2026-12-17T10:00:00Z',
        tokenDataPresent: true,
      },
    });
    expect(unverifiedFeed.liveDataAvailable).toBe(false);
    expect(unverifiedFeed.liveTokenStatus).toBe('UNAVAILABLE');
    expect(unverifiedFeed.rejectionReason).toMatch(/failed authoritative/i);

    const verifiedGovFeed = getLiveStatusDisclaimer({
      stateCodeOrName: 'UP',
      cropIdOrName: 'wheat',
      feedConnection: {
        connected: true,
        sourceUrl: 'https://fcs.up.gov.in/api/live-token-status',
        fetchedAt: '2026-12-17T09:30:00Z',
        tokenDataPresent: true,
        paymentDataPresent: true,
      },
    });
    expect(verifiedGovFeed.liveDataAvailable).toBe(true);
    expect(verifiedGovFeed.liveTokenStatus).toBe('CONNECTED_AUTHORITATIVE_FEED');
    expect(verifiedGovFeed.livePaymentStatus).toBe('CONNECTED_AUTHORITATIVE_FEED');
  });

  it('redacts prohibited PII fields, builds XSS-escaped prep sheet, and returns full guide payload', () => {
    const sanitized = sanitizeFarmerProcurementInput({
      stateCodeOrName: 'MP',
      aadhaar: '1234-5678-9012',
      bankAccount: '112233445566',
      ifsc: 'SBIN0001234',
      otp: '445566',
      districtName: 'Sehore contact 9876543210 pan ABCDE1234F',
    });
    expect(sanitized.redactedCount).toBe(4);
    expect(sanitized.sanitized.aadhaar).toBeUndefined();
    expect(sanitized.sanitized.bankAccount).toBeUndefined();
    expect(sanitized.sanitized.ifsc).toBeUndefined();
    expect(sanitized.sanitized.otp).toBeUndefined();
    expect(sanitized.sanitized.districtName).toBe('Sehore contact [REDACTED_PII] pan [REDACTED_PII]');
    expect(() => sanitizeFarmerProcurementInput([])).toThrow();

    const html = buildMspProcurementPrepSheetHtml({
      stateCodeOrName: 'MP',
      districtName: '<script>alert(1)</script>Sehore',
      cropIdOrName: 'wheat',
      availableItemIds: ['land_ror_extract'],
    });
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Sehore');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain(
      'LIVE TOKEN &amp; PAYMENT DATA UNAVAILABLE — NO AUTHORITATIVE FEED CONNECTED'
    );
    expect(html).toContain('https://mpeuparjan.nic.in');
    expect(html).toContain('https://pfms.nic.in');

    const guide = getMspProcurementGuide({
      stateCodeOrName: 'TG',
      districtName: 'Nizamabad',
      cropIdOrName: 'paddy',
      farmerCategory: 'JOINT_KHATA_FARMER',
      availableItemIds: ['land_ror_extract', 'crop_sowing_verification'],
      currentStageId: 'ARRIVAL_AND_FAQ_QUALITY_CHECK',
      paymentIssueId: 'CENTRE_VOUCHER_NOT_UPLOADED',
      eligibilityInputs: {
        registrationCompleted: true,
        landAndCropVerified: true,
      },
      asOfDate: new Date('2026-12-17'),
    });

    expect(guide.metadata.issueNumber).toBe(3352);
    expect(guide.liveStatus.liveDataAvailable).toBe(false);
    expect(guide.liveStatus.statusLabel).toBe(LIVE_FEED_DISCLAIMER_LABEL);
    expect(guide.stateAndCropRouting.stateRoute.stateCode).toBe('TG');
    expect(guide.mspVsProcurementDistinction.actualProcurementEligible).toBe(false);
    expect(guide.processGuide.activeStage.id).toBe('ARRIVAL_AND_FAQ_QUALITY_CHECK');
    expect(guide.qualityAndPaymentFollowup.matchedPaymentIssue.issueId).toBe(
      'CENTRE_VOUCHER_NOT_UPLOADED'
    );
    expect(guide.farmerChecklist.farmerCategory).toBe('JOINT_KHATA_FARMER');
    expect(NOTIFIED_CROP_PROFILES.length).toBe(10);
  });
});

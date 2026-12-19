import { describe, expect, it } from 'vitest';
import {
  DISPUTE_TIMING_CRITICAL_RULE,
  DISPUTE_TYPES,
  EVIDENCE_CHECKLIST_ITEMS,
  ISSUE_3350_METADATA,
  MARKET_YARD_TERMINOLOGY,
  NATIONAL_MARKET_AND_DISPUTE_SOURCES,
  PRIVATE_EVIDENCE_PRIVACY_POLICY,
  REGULATED_MARKET_VS_PRIVATE_CONTRACT,
  SCOPE_BOUNDARY_NOTE,
  STATE_APMC_DISPUTE_DIRECTORY,
  TERMINOLOGY_CATEGORIES,
  buildDisputeEvidencePrepHtml,
  buildPrivateEvidenceChecklist,
  distinguishMarketProcedureVsPrivateContract,
  evaluateSourceVerificationFreshness,
  explainWeighmentAndAssayingTerm,
  getApmcWeighmentAssayingDisputeGuide,
  routeStateApmcRulesAndContacts,
  sanitizeDisputeInput,
} from './issue3350ApmcWeighmentAssayingDisputeService.js';

describe('Issue #3350 Agricultural Produce Market Yard Weighment and Assaying Dispute Guide', () => {
  it('enforces zero-credential, private-local-checklist metadata and explicit scope boundaries', () => {
    expect(ISSUE_3350_METADATA.issueNumber).toBe(3350);
    expect(ISSUE_3350_METADATA.requestsLoginCredentials).toBe(false);
    expect(ISSUE_3350_METADATA.asksForAadhaarOrPan).toBe(false);
    expect(ISSUE_3350_METADATA.asksForBankCredentials).toBe(false);
    expect(ISSUE_3350_METADATA.storesPrivateEvidenceOnServer).toBe(false);

    expect(SCOPE_BOUNDARY_NOTE.excludedWithoutDuplication.map((e) => e.handledIn)).toEqual([
      'issue3352MspProcurementGuideService.js',
      'issue3351CropInsuranceRejectionAppealService.js',
      'issue3354SoilHealthCardService.js',
      'issue3358AgriElectricityPumpTariffService.js',
      'issue3359LandConsolidationChakRoadService.js',
    ]);
    expect(PRIVATE_EVIDENCE_PRIVACY_POLICY).toMatch(/never enter or share/i);
    expect(DISPUTE_TIMING_CRITICAL_RULE).toMatch(/before the buyer lifts/i);
  });

  it('explains weighment slip, lot/auction record, and assaying terminology accurately', () => {
    expect(MARKET_YARD_TERMINOLOGY.length).toBeGreaterThanOrEqual(10);

    const weighment = explainWeighmentAndAssayingTerm({ query: 'tulaai parchi' });
    expect(weighment.matched).toBe(true);
    expect(weighment.primaryExplanation.termId).toBe('weighment_slip');
    expect(weighment.primaryExplanation.category).toBe(TERMINOLOGY_CATEGORIES.WEIGHMENT_SLIP);
    expect(weighment.primaryExplanation.mandatoryFields.join(' ')).toMatch(/Gross Weight.*Tare Weight.*Net Weight/i);

    const lotAuction = explainWeighmentAndAssayingTerm({ query: 'tak patti' });
    expect(lotAuction.matched).toBe(true);
    expect(lotAuction.primaryExplanation.termId).toBe('lot_auction_record');
    expect(lotAuction.primaryExplanation.category).toBe(TERMINOLOGY_CATEGORIES.LOT_AND_AUCTION_RECORD);

    const assaying = explainWeighmentAndAssayingTerm({ query: 'counter sample' });
    expect(assaying.matched).toBe(true);
    expect(assaying.primaryExplanation.termId).toBe('composite_and_counter_sample');
    expect(assaying.primaryExplanation.category).toBe(TERMINOLOGY_CATEGORIES.ASSAYING_AND_GRADING);

    const deductions = explainWeighmentAndAssayingTerm({
      category: TERMINOLOGY_CATEGORIES.DEDUCTIONS_AND_SAFEGUARDS,
    });
    expect(deductions.matched).toBe(false);
    expect(deductions.entries.length).toBe(1);
    expect(deductions.entries[0].termId).toBe('illegal_katoti_karda');
  });

  it('links to state APMC / market committee rules and official .gov.in/.nic.in complaint contacts', () => {
    expect(NATIONAL_MARKET_AND_DISPUTE_SOURCES.length).toBeGreaterThanOrEqual(7);
    expect(STATE_APMC_DISPUTE_DIRECTORY.length).toBe(15);

    for (const source of NATIONAL_MARKET_AND_DISPUTE_SOURCES) {
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }
    for (const state of STATE_APMC_DISPUTE_DIRECTORY) {
      expect(state.officialPortalUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(state.secondaryPortalUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(state.spotDisputeAuthority.length).toBeGreaterThan(5);
      expect(state.districtAndWeightAuthority.length).toBeGreaterThan(5);
    }

    const mpRoute = routeStateApmcRulesAndContacts({
      stateCodeOrName: 'MP',
      marketYardName: 'Sehore Krishi Upaj Mandi',
      disputeTypeId: 'QUALITY_OR_MOISTURE_DOWNGRADE',
      asOfDate: new Date('2026-12-17'),
    });
    expect(mpRoute.stateMatched).toBe(true);
    expect(mpRoute.stateDirectoryEntry.stateName).toBe('Madhya Pradesh');
    expect(mpRoute.stateDirectoryEntry.primaryOfficialGovUrl).toBe('https://mpmandiboard.gov.in');
    expect(mpRoute.stateDirectoryEntry.verificationFreshness.status).toBe('FRESH');
    expect(mpRoute.escalationLadder.length).toBe(4);
    expect(mpRoute.disputeType.disputeTypeId).toBe('QUALITY_OR_MOISTURE_DOWNGRADE');

    const staleRoute = routeStateApmcRulesAndContacts({
      stateCodeOrName: 'Karnataka',
      asOfDate: new Date('2027-06-15'),
    });
    expect(staleRoute.stateMatched).toBe(true);
    expect(staleRoute.stateDirectoryEntry.stateCode).toBe('KA');
    expect(staleRoute.stateDirectoryEntry.verificationFreshness.status).toBe('STALE');

    const fallback = routeStateApmcRulesAndContacts({ stateCodeOrName: 'UnknownState' });
    expect(fallback.stateMatched).toBe(false);
    expect(fallback.stateDirectoryEntry).toBeNull();
    expect(fallback.nationalContacts.length).toBe(NATIONAL_MARKET_AND_DISPUTE_SOURCES.length);
    expect(evaluateSourceVerificationFreshness('invalid').status).toBe('UNKNOWN');
  });

  it('builds a private evidence checklist for receipts, sample slips, and dates while redacting PII', () => {
    expect(EVIDENCE_CHECKLIST_ITEMS.length).toBe(8);
    expect(DISPUTE_TYPES.length).toBe(5);

    const piiAttempt = sanitizeDisputeInput({
      stateCodeOrName: ' PB ',
      aadhaarNumber: '1234-5678-9012',
      panCard: 'ABCDE1234F',
      bankAccountNo: '999888777',
      ifscCode: 'SBIN0001234',
      mobile: '9876543210',
      otp: '445566',
    });
    expect(piiAttempt.sanitized.stateCodeOrName).toBe('PB');
    expect(piiAttempt.redactedCount).toBe(6);
    expect(piiAttempt.sanitized.aadhaarNumber).toBeUndefined();

    const incomplete = buildPrivateEvidenceChecklist({
      disputeTypeId: 'QUALITY_OR_MOISTURE_DOWNGRADE',
      collectedItemIds: ['gate_entry_lot_slip', 'assaying_lab_sample_slip'],
      recordedDates: {
        gate_entry_lot_slip: '2026-12-16',
        aadhaar: 'should-be-stripped',
      },
      lotMetadata: {
        lotId: 'LOT-2026-8841',
        phone: '9999999999',
      },
    });
    expect(incomplete.storedOnServer).toBe(false);
    expect(incomplete.redactedPiiCount).toBe(2);
    expect(incomplete.sanitizedLotMetadata).toEqual({ lotId: 'LOT-2026-8841' });
    expect(incomplete.readinessStatus).toBe('MISSING_CRITICAL_EVIDENCE');
    expect(incomplete.missingCriticalItems.map((i) => i.itemId)).toEqual([
      'sealed_counter_sample',
      'spot_written_dispute_ack',
    ]);
    expect(incomplete.itemsMissingDates.map((i) => i.itemId)).toEqual(['assaying_lab_sample_slip']);

    const needsDates = buildPrivateEvidenceChecklist({
      disputeTypeId: 'QUALITY_OR_MOISTURE_DOWNGRADE',
      collectedItemIds: [
        'gate_entry_lot_slip',
        'assaying_lab_sample_slip',
        'sealed_counter_sample',
        'spot_written_dispute_ack',
      ],
      recordedDates: {
        gate_entry_lot_slip: '2026-12-16',
        assaying_lab_sample_slip: '2026-12-16',
        sealed_counter_sample: '2026-12-16',
      },
    });
    expect(needsDates.readinessStatus).toBe('COLLECTED_ADD_CRITICAL_DATES');
    expect(needsDates.itemsMissingDates.map((i) => i.itemId)).toEqual(['spot_written_dispute_ack']);

    const ready = buildPrivateEvidenceChecklist({
      disputeTypeId: 'QUALITY_OR_MOISTURE_DOWNGRADE',
      collectedItemIds: [
        'gate_entry_lot_slip',
        'assaying_lab_sample_slip',
        'sealed_counter_sample',
        'spot_written_dispute_ack',
      ],
      recordedDates: {
        gate_entry_lot_slip: '2026-12-16',
        assaying_lab_sample_slip: '2026-12-16',
        sealed_counter_sample: '2026-12-16',
        spot_written_dispute_ack: '2026-12-16',
      },
    });
    expect(ready.readinessStatus).toBe('READY_FOR_DISPUTE_FILING');
    expect(ready.criticalMissingCount).toBe(0);
  });

  it('distinguishes regulated APMC procedures from private procurement contracts and handles Bihar exception', () => {
    expect(REGULATED_MARKET_VS_PRIVATE_CONTRACT.comparisonDimensions.length).toBe(5);

    const apmc = distinguishMarketProcedureVsPrivateContract({
      transactionChannel: 'REGULATED_APMC_YARD',
      stateCodeOrName: 'UP',
    });
    expect(apmc.channelClassification).toBe('REGULATED_APMC_MARKET_YARD');
    expect(apmc.apmcJurisdictionApplies).toBe(true);
    expect(apmc.recommendedComplaintRoute[0]).toMatch(/Mandi Secretary/i);

    const bihar = distinguishMarketProcedureVsPrivateContract({
      transactionChannel: 'REGULATED_APMC_YARD',
      stateCodeOrName: 'BR',
    });
    expect(bihar.channelClassification).toBe('STATE_WITHOUT_APMC_USE_PACS_AND_LEGAL_METROLOGY');
    expect(bihar.apmcJurisdictionApplies).toBe(false);
    expect(bihar.governingFramework).toMatch(/repealed its APMC Act in 2006/i);

    const privateContract = distinguishMarketProcedureVsPrivateContract({
      transactionChannel: 'PRIVATE_CONTRACT',
      occurredInsideNotifiedYard: false,
      hasWrittenContract: true,
      hasPrivateMarketLicence: false,
    });
    expect(privateContract.channelClassification).toBe('PRIVATE_BILATERAL_PROCUREMENT_CONTRACT');
    expect(privateContract.apmcJurisdictionApplies).toBe(false);
    expect(privateContract.governingFramework).toMatch(/Indian Contract Act 1872/i);

    const licensedPrivate = distinguishMarketProcedureVsPrivateContract({
      transactionChannel: 'PRIVATE_CONTRACT',
      occurredInsideNotifiedYard: false,
      hasWrittenContract: true,
      hasPrivateMarketLicence: true,
    });
    expect(licensedPrivate.channelClassification).toBe('STATE_LICENSED_PRIVATE_MARKET_OR_DIRECT_PURCHASE');
    expect(licensedPrivate.privateLicenceOversightApplies).toBe(true);
  });

  it('generates XSS-escaped offline HTML evidence sheet and complete guide payload', () => {
    const html = buildDisputeEvidencePrepHtml({
      stateCodeOrName: 'GJ',
      marketYardName: '<script>alert("xss")</script>Unjha Yard',
      disputeTypeId: 'POST_AUCTION_PRICE_CUT',
      collectedItemIds: ['gate_entry_lot_slip'],
      recordedDates: { gate_entry_lot_slip: '2026-12-17<img src=x onerror=alert(1)>' },
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;Unjha Yard');
    expect(html).toContain('Gujarat');
    expect(html).toContain('https://gsamb.gujarat.gov.in');

    const guide = getApmcWeighmentAssayingDisputeGuide({
      stateCodeOrName: 'MH',
      marketYardName: 'Lasalgaon APMC',
      disputeTypeId: 'TARE_OR_BAG_DEDUCTION',
      transactionChannel: 'REGULATED_APMC_YARD',
      termQuery: 'katoti',
      collectedItemIds: ['gate_entry_lot_slip', 'weighment_slip_original'],
      recordedDates: {
        gate_entry_lot_slip: '2026-12-17',
        weighment_slip_original: '2026-12-17',
        upiId: 'farmer@upi',
      },
      asOfDate: new Date('2026-12-17'),
    });
    expect(guide.metadata.issueNumber).toBe(3350);
    expect(guide.redactedCount).toBe(1);
    expect(guide.terminology.primaryExplanation.termId).toBe('illegal_katoti_karda');
    expect(guide.rulesAndContacts.stateDirectoryEntry.stateCode).toBe('MH');
    expect(guide.regulatedVsPrivate.apmcJurisdictionApplies).toBe(true);
    expect(guide.privateEvidenceChecklist.collectedCount).toBe(2);
  });

  it('throws on invalid non-object input in sanitizeDisputeInput', () => {
    expect(() => sanitizeDisputeInput(null)).toThrow(/non-null object/i);
    expect(() => sanitizeDisputeInput(['invalid'])).toThrow(/non-null object/i);
  });
});

import { describe, it, expect } from 'vitest';
import {
  ISSUE_3374_METADATA,
  RECORD_CATEGORY_IDS,
  SOCIETY_GOVERNANCE_TYPES,
  CHARGE_CLASSIFICATION_LEVELS,
  CHECKLIST_STAGES,
  OFFICIAL_SOURCES,
  RECORD_CATEGORY_EXPLAINERS,
  MEMBER_RECORD_REQUEST_CHECKLIST,
  DISPUTE_VS_MISCONDUCT_MATRIX,
  SCOPE_BOUNDARY_COMPARISON,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  getRepairRecordExplainer,
  getMemberRecordRequestChecklist,
  buildRecordRequestDraft,
  reviewSpecialLevyBasis,
  classifyRepairLevyConcern,
  createLocalRepairReviewTracker,
  readLocalRepairReviewTracker,
  toggleChecklistItem,
  addRepairReviewNote,
  clearLocalRepairReviewTracker,
  buildPrintableRepairReviewHtml,
  getHousingSocietyMajorRepairOverview,
} from './issue3374HousingSocietyMajorRepairService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('Housing Society Major Repair Fund and Special Levy Disclosure Explainer (#3374)', () => {
  it('enforces scope boundary without duplicating municipal procurement red-flag analytics', () => {
    expect(ISSUE_3374_METADATA.issueNumber).toBe(3374);
    expect(ISSUE_3374_METADATA.duplicatesMunicipalProcurementAnalytics).toBe(false);
    expect(ISSUE_3374_METADATA.exposesOtherMemberPii).toBe(false);
    expect(ISSUE_3374_METADATA.localOnlyStorage).toBe(true);
    expect(SCOPE_BOUNDARY_COMPARISON.municipalProcurementRedFlagAnalytics.existingServiceFile).toBe(
      'src/services/openContractingAnalyticsService.js'
    );
    expect(SCOPE_BOUNDARY_COMPARISON.municipalProcurementRedFlagAnalytics.indicatorsNotDuplicated).toHaveLength(5);
  });

  it('explains meeting resolutions, estimates, tender records, and contribution statements', () => {
    const all = getRepairRecordExplainer();
    expect(all.exposesOtherMemberPii).toBe(false);
    expect(all.duplicatesMunicipalProcurementAnalytics).toBe(false);
    expect(all.categories.map((c) => c.id)).toEqual([
      RECORD_CATEGORY_IDS.MEETING_RESOLUTIONS,
      RECORD_CATEGORY_IDS.ESTIMATES_AND_STRUCTURAL_AUDIT,
      RECORD_CATEGORY_IDS.TENDER_AND_CONTRACT_RECORDS,
      RECORD_CATEGORY_IDS.CONTRIBUTION_AND_LEVY_STATEMENTS,
    ]);

    for (const cat of RECORD_CATEGORY_EXPLAINERS) {
      expect(cat.whatToRequest.length).toBeGreaterThanOrEqual(3);
      expect(cat.verificationChecks.length).toBeGreaterThanOrEqual(3);
      expect(cat.commonDisputeTriggers.length).toBeGreaterThanOrEqual(3);
    }

    const filtered = getRepairRecordExplainer(RECORD_CATEGORY_IDS.TENDER_AND_CONTRACT_RECORDS);
    expect(filtered.categories).toHaveLength(1);
    expect(filtered.categories[0].id).toBe(RECORD_CATEGORY_IDS.TENDER_AND_CONTRACT_RECORDS);
  });

  it('grounds member record-request checklist in state law/bylaws and separates AOA from CHS', () => {
    const refDate = new Date('2026-12-17T00:00:00Z');
    const mh = getMemberRecordRequestChecklist({
      governanceType: SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
      referenceDate: refDate,
    });
    expect(mh.isCooperativeRegistrarApplicable).toBe(true);
    expect(mh.governanceProfile.statute).toContain('Maharashtra Co-operative Societies Act');
    expect(mh.checklist.length).toBe(MEMBER_RECORD_REQUEST_CHECKLIST.length);
    expect(mh.officialSources.every((s) => s.officialUrl.startsWith('https://'))).toBe(true);
    expect(mh.officialSources.every((s) => s.freshness.status === 'FRESH')).toBe(true);

    const aoa = getMemberRecordRequestChecklist({
      governanceType: SOCIETY_GOVERNANCE_TYPES.APARTMENT_OWNERSHIP_AOA,
      stage: CHECKLIST_STAGES.REQUEST_RECORDS,
      referenceDate: refDate,
    });
    expect(aoa.isCooperativeRegistrarApplicable).toBe(false);
    expect(aoa.governanceProfile.statute).toContain('Apartment Ownership Act');
    expect(aoa.checklist.every((item) => item.stage === CHECKLIST_STAGES.REQUEST_RECORDS)).toBe(true);
  });

  it('evaluates official source freshness accurately', () => {
    const ref = new Date('2026-12-17T00:00:00Z');
    expect(evaluateSourceFreshness('2026-12-01', ref).status).toBe('FRESH');
    expect(evaluateSourceFreshness('2025-01-01', ref).status).toBe('STALE');
    expect(evaluateSourceFreshness('invalid', ref).status).toBe('UNKNOWN');
    expect(OFFICIAL_SOURCES.every((s) => /\.(gov|nic)\.in/i.test(s.officialUrl))).toBe(true);
  });

  it('generates privacy-safe written record-request drafts with offline placeholders', () => {
    const chsDraft = buildRecordRequestDraft({
      governanceType: SOCIETY_GOVERNANCE_TYPES.DELHI_CGHS,
      levySubject: 'External Plastering Levy Contact 9876543210',
      requestedCategories: [RECORD_CATEGORY_IDS.MEETING_RESOLUTIONS, RECORD_CATEGORY_IDS.ESTIMATES_AND_STRUCTURAL_AUDIT],
    });
    expect(chsDraft.usesOfflinePlaceholders).toBe(true);
    expect(chsDraft.draftText).toContain('[FILL OFFLINE: Wing & Flat/Unit No.]');
    expect(chsDraft.draftText).toContain('Co-operative Housing Society Name');
    expect(chsDraft.draftText).not.toContain('9876543210');
    expect(chsDraft.draftText).toContain('[REDACTED_PHONE]');

    const aoaDraft = buildRecordRequestDraft({
      governanceType: SOCIETY_GOVERNANCE_TYPES.APARTMENT_OWNERSHIP_AOA,
    });
    expect(aoaDraft.draftText).toContain('Managing Board, [FILL OFFLINE: Association Name]');
  });

  it('calculates proportional special levy share and detects calculation discrepancies', () => {
    const aligned = reviewSpecialLevyBasis({
      sanctionedCost: 1500000,
      existingRepairFundApplied: 500000,
      totalUnitsOrArea: 10000,
      memberUnitsOrArea: 1000,
      billedSpecialLevy: 100000,
    });
    expect(aligned.netLevyRequired).toBe(1000000);
    expect(aligned.expectedMemberShare).toBe(100000);
    expect(aligned.hasCalculationDiscrepancy).toBe(false);

    const discrepant = reviewSpecialLevyBasis({
      sanctionedCost: 1500000,
      existingRepairFundApplied: 500000,
      totalUnitsOrArea: 10000,
      memberUnitsOrArea: 1000,
      billedSpecialLevy: 135000,
    });
    expect(discrepant.hasCalculationDiscrepancy).toBe(true);
    expect(discrepant.varianceAmount).toBe(35000);

    expect(() =>
      reviewSpecialLevyBasis({
        sanctionedCost: 1000,
        existingRepairFundApplied: 0,
        totalUnitsOrArea: 0,
        memberUnitsOrArea: 10,
        billedSpecialLevy: 100,
      })
    ).toThrow(/positive share denominators/);
  });

  it('distinguishes a disputed charge and missing disclosures from proven financial misconduct', () => {
    const billingDispute = classifyRepairLevyConcern({
      hasApportionmentOrBillingDiscrepancy: true,
      hasResolutionOrQuorumDefect: true,
    });
    expect(billingDispute.classification).toBe(CHARGE_CLASSIFICATION_LEVELS.PROCEDURAL_OR_CALCULATION_DISPUTE);
    expect(billingDispute.isProvenFinancialMisconduct).toBe(false);
    expect(billingDispute.isDisputedChargeOnly).toBe(true);

    const missingRecords = classifyRepairLevyConcern({
      hasRefusedOrMissingRecords: true,
    });
    expect(missingRecords.classification).toBe(CHARGE_CLASSIFICATION_LEVELS.UNRESOLVED_DISCLOSURE_GAP);
    expect(missingRecords.isProvenFinancialMisconduct).toBe(false);

    const auditNeeded = classifyRepairLevyConcern({
      hasUnexplainedCostVarianceOrUnvouchedSpend: true,
      hasRefusedOrMissingRecords: true,
    });
    expect(auditNeeded.classification).toBe(CHARGE_CLASSIFICATION_LEVELS.ALLEGED_IRREGULARITY_REQUIRING_AUDIT);
    expect(auditNeeded.isProvenFinancialMisconduct).toBe(false);

    const proven = classifyRepairLevyConcern({
      hasCertifiedAuditMisconductFinding: true,
    });
    expect(proven.classification).toBe(CHARGE_CLASSIFICATION_LEVELS.PROVEN_FINANCIAL_MISCONDUCT);
    expect(proven.isProvenFinancialMisconduct).toBe(true);
    expect(proven.isDisputedChargeOnly).toBe(false);

    const compliant = classifyRepairLevyConcern({});
    expect(compliant.classification).toBe(CHARGE_CLASSIFICATION_LEVELS.VERIFIED_COMPLIANT_BASIS);
    expect(compliant.isProvenFinancialMisconduct).toBe(false);
    expect(DISPUTE_VS_MISCONDUCT_MATRIX.filter((r) => r.isProvenMisconduct)).toHaveLength(1);
  });

  it('blocks sensitive PII keys/text and safely manages local-only checklist storage and printable HTML', () => {
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Checked AGM resolution dated 12 Aug')).toBe(false);
    expect(redactSensitiveText('Email test@example.com or IFSC SBIN0001234')).toBe(
      'Email [REDACTED_EMAIL] or IFSC [REDACTED_IFSC]'
    );
    expect(() => assertNoProhibitedPiiKeys({ aadhaarNumber: '123456789012' })).toThrow(/Prohibited PII/);
    expect(() => assertNoProhibitedPiiKeys({ panCard: 'ABCDE1234F' })).toThrow(/Prohibited PII/);
    expect(() => assertNoProhibitedPiiKeys({ bankAccountNo: '1234567890' })).toThrow(/Prohibited PII/);
    expect(() => assertNoProhibitedPiiKeys({ hasApportionmentOrBillingDiscrepancy: true })).not.toThrow();

    const storage = createMemoryStorage();
    const created = createLocalRepairReviewTracker(
      { governanceType: SOCIETY_GOVERNANCE_TYPES.KARNATAKA_CHS, note: 'Requested SGBM minutes.' },
      storage
    );
    expect(created.issueNumber).toBe(3374);

    const toggled = toggleChecklistItem('chk-request-resolutions', true, storage);
    expect(toggled.completedChecklistIds).toContain('chk-request-resolutions');

    const withNote = addRepairReviewNote('Committee promised BOQ copy next week <script>alert(1)</script>', storage);
    expect(withNote.notes).toHaveLength(2);
    expect(() => addRepairReviewNote('Call 9876543210', storage)).toThrow(/Sensitive personal/);

    const loaded = readLocalRepairReviewTracker(storage);
    expect(loaded.completedChecklistIds).toContain('chk-request-resolutions');

    const html = buildPrintableRepairReviewHtml(loaded);
    expect(html).toContain('Housing Society Major Repair Fund and Special Levy Disclosure Explainer');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    clearLocalRepairReviewTracker(storage);
    expect(readLocalRepairReviewTracker(storage)).toBeNull();
  });

  it('returns complete overview payload for issue #3374', () => {
    const overview = getHousingSocietyMajorRepairOverview({
      governanceType: SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
      referenceDate: new Date('2026-12-17T00:00:00Z'),
    });
    expect(overview.metadata.issueNumber).toBe(3374);
    expect(overview.recordExplainer.categories).toHaveLength(4);
    expect(overview.checklistBundle.checklist.length).toBeGreaterThanOrEqual(8);
    expect(overview.disputeVsMisconductMatrix).toHaveLength(4);
  });
});

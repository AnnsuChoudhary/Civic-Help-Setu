import { describe, it, expect } from 'vitest';
import {
  CASE_TRACKER_STATUS,
  DATA_ORIGINS,
  HUMAN_REVIEW_STATUS,
  HUMAN_REVIEW_TYPES,
} from './propertyTaxReassessmentModels.js';
import {
  buildObjectionJourneyChecklist,
  buildPrintableCaseSummary,
  computeTransparentWorksheet,
  createPrivateEvidenceNote,
  createReassessmentCase,
  linkAmendedNoticeToCase,
  lookupJurisdictionRules,
  registerCaseWithDuplicateCheck,
  resolveHumanReviewItem,
  submitForHumanReview,
  transitionCaseStatus,
} from './propertyTaxReassessmentService.js';

describe('propertyTaxReassessmentService (#3828)', () => {
  describe('jurisdiction differences and failed lookups', () => {
    it('applies distinct valuation formulas, cesses, and rebates across MCD, BBMP, BMC, and PMC', () => {
      const mcd = computeTransparentWorksheet({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        categoryId: 'self_occupied_residential',
        assessmentDate: '2026-10-15',
        inputs: {
          coveredAreaSqM: 80,
          buildingAgeYears: 10,
          assessedAnnualTaxInr: 5000,
          earlyPaymentEligible: true,
          seniorCitizenEligible: true,
        },
      });
      expect(mcd.ok).toBe(true);
      expect(mcd.officialRuleData.formulaModel).toBe('unit_area_method');
      expect(mcd.cappedRebatePercent).toBe(40);
      expect(mcd.officialRuleData.source.url).toBe('https://mcdonline.nic.in/');
      expect(mcd.officialRuleData.source.publicationDate).toBe('2026-03-30');
      expect(mcd.officialRuleData.source.supersessionHistory).toHaveLength(1);
      expect(mcd.entitlementConclusion).toBeNull();

      const bbmp = computeTransparentWorksheet({
        authorityId: 'IN-KA-BBMP',
        geographyId: 'KA-BBMP-ZONE-B',
        categoryId: 'self_occupied_residential',
        assessmentDate: '2026-10-15',
        inputs: {
          coveredAreaSqM: 80,
          buildingAgeYears: 10,
          assessedAnnualTaxInr: 6500,
          earlyPaymentEligible: true,
        },
      });
      expect(bbmp.ok).toBe(true);
      expect(bbmp.officialRuleData.formulaModel).toBe('unit_area_value_cess');
      expect(bbmp.cessItems).toHaveLength(3);
      expect(bbmp.totalCessInr).toBeGreaterThan(0);
      expect(bbmp.cappedRebatePercent).toBe(5);
      expect(bbmp.estimatedTaxInr).not.toBe(mcd.estimatedTaxInr);

      const bmc = computeTransparentWorksheet({
        authorityId: 'IN-MH-BMC',
        geographyId: 'MH-BMC-WARD-H-WEST',
        categoryId: 'rented_residential',
        assessmentDate: '2026-10-15',
        inputs: {
          coveredAreaSqM: 75,
          buildingAgeYears: 15,
          assessedAnnualTaxInr: 60000,
        },
      });
      expect(bmc.ok).toBe(true);
      expect(bmc.officialRuleData.formulaModel).toBe('capital_value_system');
      expect(bmc.calculationStatus).toBe('provisional_with_uncertainty');
      expect(bmc.requiresHumanVerification).toBe(true);
      expect(bmc.uncertaintyFlags.some((f) => f.includes('Conflicting'))).toBe(true);

      const pmc = computeTransparentWorksheet({
        authorityId: 'IN-MH-PMC',
        geographyId: 'MH-PMC-ZONE-1',
        categoryId: 'self_occupied_residential',
        assessmentDate: '2025-10-15',
        inputs: {
          coveredAreaSqM: 80,
          buildingAgeYears: 5,
          assessedAnnualTaxInr: 12000,
        },
      });
      expect(pmc.ok).toBe(true);
      expect(pmc.officialRuleData.formulaModel).toBe('annual_rateable_value');
      expect(pmc.calculationStatus).toBe('provisional_with_uncertainty');
      expect(pmc.uncertaintyFlags.some((f) => f.includes('Stale rule warning'))).toBe(true);
    });

    it('fails safely on unknown authority, mismatched geography, or unverified rate schedules without inventing rates', () => {
      const missingAuth = lookupJurisdictionRules({ authorityId: 'IN-XX-NOPE' });
      expect(missingAuth.ok).toBe(false);
      expect(missingAuth.errorCode).toBe('JURISDICTION_NOT_FOUND');
      expect(missingAuth.activeRules).toEqual([]);

      const badGeo = lookupJurisdictionRules({
        authorityId: 'IN-DL-MCD',
        geographyId: 'KA-BBMP-ZONE-B',
      });
      expect(badGeo.ok).toBe(false);
      expect(badGeo.errorCode).toBe('GEOGRAPHY_NOT_FOUND');

      const unverifiedWard = computeTransparentWorksheet({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-UNMAPPED-WARD',
        inputs: { coveredAreaSqM: 90, buildingAgeYears: 5 },
      });
      expect(unverifiedWard.ok).toBe(false);
      expect(unverifiedWard.calculationStatus).toBe('unverified_or_incomplete_rules');
      expect(unverifiedWard.estimatedTaxInr).toBeNull();
      expect(unverifiedWard.entitlementConclusion).toBeNull();

      const unverifiedUlb = computeTransparentWorksheet({
        authorityId: 'IN-UP-LMC',
        geographyId: 'UP-LMC-ZONE-1',
        inputs: { coveredAreaSqM: 90, buildingAgeYears: 5 },
      });
      expect(unverifiedUlb.ok).toBe(false);
      expect(unverifiedUlb.estimatedTaxInr).toBeNull();
    });

    it('rejects out-of-range numeric inputs and separates official data from user observations', () => {
      const invalid = computeTransparentWorksheet({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        inputs: { coveredAreaSqM: 0, buildingAgeYears: 5 },
      });
      expect(invalid.ok).toBe(false);
      expect(invalid.calculationStatus).toBe('invalid_inputs');

      const valid = computeTransparentWorksheet({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        inputs: { coveredAreaSqM: 100, buildingAgeYears: 10, assessedAnnualTaxInr: 4000 },
      });
      expect(valid.officialRuleData.dataOrigin).toBe(DATA_ORIGINS.OFFICIAL_VERIFIED);
      expect(valid.userSubmittedObservations.dataOrigin).toBe(DATA_ORIGINS.USER_SUBMITTED);
    });
  });

  describe('amended notices, duplicate records, and incomplete deadlines', () => {
    it('does not invent deadlines when service date or verified window is missing', () => {
      const missingService = createReassessmentCase({
        authorityId: 'IN-KA-BBMP',
        geographyId: 'KA-BBMP-ZONE-B',
        maskedPropertyRef: 'PID-XXXX-7781',
        noticeNumber: 'BBMP/2026/SN-109',
        issuedDate: '2026-10-12',
        serviceDate: '',
        assessedAnnualTaxInr: 9600,
      });
      expect(missingService.ok).toBe(true);
      expect(missingService.caseRecord.tentativeFilingWindowEnd).toBeNull();
      expect(missingService.caseRecord.deadlineStatus).toBe('unverified_or_incomplete');
      expect(missingService.caseRecord.status).toBe(CASE_TRACKER_STATUS.NEEDS_VERIFICATION);

      const staleRuleCase = createReassessmentCase({
        authorityId: 'IN-MH-PMC',
        geographyId: 'MH-PMC-ZONE-1',
        maskedPropertyRef: 'PMC-XXXX-2201',
        noticeNumber: 'PMC/2025/09',
        serviceDate: '2025-10-10',
        assessedAnnualTaxInr: 8000,
      });
      expect(staleRuleCase.ok).toBe(true);
      expect(staleRuleCase.caseRecord.tentativeFilingWindowEnd).toBeNull();
    });

    it('links an amended notice, tracks demand delta and supersession, and flags missing amended service date', () => {
      const lookup = lookupJurisdictionRules({
        authorityId: 'IN-KA-BBMP',
        geographyId: 'KA-BBMP-ZONE-B',
      });
      const created = createReassessmentCase({
        authorityId: 'IN-KA-BBMP',
        geographyId: 'KA-BBMP-ZONE-B',
        maskedPropertyRef: 'PID-XXXX-7781',
        noticeNumber: 'BBMP/2026/SN-109',
        issuedDate: '2026-10-12',
        serviceDate: '2026-10-16',
        assessedAnnualTaxInr: 9600,
        lookup,
      });
      expect(created.caseRecord.tentativeFilingWindowEnd).toBe('2026-11-15');

      const linked = linkAmendedNoticeToCase({
        caseRecord: created.caseRecord,
        lookup,
        amendedNotice: {
          noticeNumber: 'BBMP/2026/SN-109-AMEND',
          supersedesNoticeNumber: 'BBMP/2026/SN-109',
          issuedDate: '2026-11-12',
          serviceDate: '',
          assessedAnnualTaxInr: 8250,
          reason: 'Plinth area revised on portal',
        },
      });
      expect(linked.ok).toBe(true);
      expect(linked.amendedChain.demandDeltaInr).toBe(-1350);
      expect(linked.caseRecord.tentativeFilingWindowEnd).toBeNull();
      expect(linked.caseRecord.status).toBe(CASE_TRACKER_STATUS.NEEDS_VERIFICATION);
      expect(linked.caseRecord.auditHistory).toHaveLength(2);
    });

    it('detects duplicate records with conflicting demands without silently overwriting records', () => {
      const first = createReassessmentCase({
        authorityId: 'IN-MH-BMC',
        geographyId: 'MH-BMC-WARD-H-WEST',
        maskedPropertyRef: 'SAC-XXXX-5520',
        noticeNumber: 'BMC/2026/HW-8801',
        serviceDate: '2026-11-05',
        assessedAnnualTaxInr: 58400,
      }).caseRecord;

      const second = createReassessmentCase({
        authorityId: 'IN-MH-BMC',
        geographyId: 'MH-BMC-WARD-H-WEST',
        maskedPropertyRef: 'SAC-XXXX-5520',
        noticeNumber: 'BMC/2026/HW-8894',
        serviceDate: '2026-11-17',
        assessedAnnualTaxInr: 67900,
      }).caseRecord;

      const reg = registerCaseWithDuplicateCheck([first], second);
      expect(reg.cases).toHaveLength(2);
      expect(reg.hasDuplicateOrConflict).toBe(true);
      expect(reg.duplicateFindings[0].hasConflictingAmounts).toBe(true);
      expect(reg.duplicateFindings[0].distinctAmountsInr).toEqual([67900, 58400]);
    });

    it('validates case state transitions and maintains audit history', () => {
      const created = createReassessmentCase({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        maskedPropertyRef: 'UPIC-XXXX-1042',
        noticeNumber: 'MCD/2026/SN-4412',
        serviceDate: '2026-11-10',
        assessedAnnualTaxInr: 18500,
      }).caseRecord;

      const badJump = transitionCaseStatus({
        caseRecord: created,
        toStatus: CASE_TRACKER_STATUS.RESOLVED,
      });
      expect(badJump.ok).toBe(false);

      const ready = transitionCaseStatus({
        caseRecord: created,
        toStatus: CASE_TRACKER_STATUS.READY_TO_FILE,
        note: 'Packet verified',
      });
      expect(ready.ok).toBe(true);
      const filed = transitionCaseStatus({
        caseRecord: ready.caseRecord,
        toStatus: CASE_TRACKER_STATUS.OBJECTION_FILED,
        acknowledgementNumber: 'ACK-MCD-992',
      });
      expect(filed.ok).toBe(true);
      expect(filed.caseRecord.acknowledgementNumber).toBe('ACK-MCD-992');
      expect(filed.caseRecord.auditHistory).toHaveLength(3);
    });
  });

  describe('human review, private notes, checklists, and printable summary', () => {
    it('enforces human review governance on corrections, conflicts, extracted clauses, and sensitive items', () => {
      const badCorrection = submitForHumanReview({
        reviewType: HUMAN_REVIEW_TYPES.RULE_CORRECTION,
        authorityId: 'IN-DL-MCD',
        title: 'Wrong Category C rate',
        summary: 'User claims rate changed to 350',
        sourceUrl: 'https://unofficial-blog.example.com/tax',
      });
      expect(badCorrection.ok).toBe(true);
      expect(badCorrection.item.missingOfficialSource).toBe(true);

      const unauthorizedDecision = resolveHumanReviewItem({
        item: badCorrection.item,
        decision: HUMAN_REVIEW_STATUS.APPROVED,
        reviewerActor: { userId: 'u-1', role: 'citizen' },
        rationale: 'Looks fine',
      });
      expect(unauthorizedDecision.ok).toBe(false);

      const blockedApproveWithoutOfficialUrl = resolveHumanReviewItem({
        item: badCorrection.item,
        decision: HUMAN_REVIEW_STATUS.APPROVED,
        reviewerActor: { userId: 'rev-1', role: 'reviewer' },
        rationale: 'Verified',
      });
      expect(blockedApproveWithoutOfficialUrl.ok).toBe(false);
      expect(blockedApproveWithoutOfficialUrl.error).toMatch(/\.gov\.in|\.nic\.in/);

      const goodCorrection = submitForHumanReview({
        reviewType: HUMAN_REVIEW_TYPES.RULE_CORRECTION,
        authorityId: 'IN-DL-MCD',
        title: 'Updated MCD Senior Rebate Circular',
        summary: 'Verified circular link from MCD portal',
        sourceUrl: 'https://mcdonline.nic.in/circular-2026',
      });
      const approved = resolveHumanReviewItem({
        item: goodCorrection.item,
        decision: HUMAN_REVIEW_STATUS.APPROVED,
        reviewerActor: { userId: 'rev-1', role: 'reviewer' },
        rationale: 'Verified against official MCD circular.',
      });
      expect(approved.ok).toBe(true);
      expect(approved.item.publishedDataOrigin).toBe(DATA_ORIGINS.HUMAN_REVIEWED_CORRECTION);
      expect(approved.item.auditHistory).toHaveLength(2);
    });

    it('blocks credentials in private notes and renders separated printable summary', () => {
      const blockedNote = createPrivateEvidenceNote({
        title: 'Portal login',
        body: 'My municipal portal password is secret123',
      });
      expect(blockedNote.ok).toBe(false);

      const validNote = createPrivateEvidenceNote({
        title: 'Domestic electricity bill match',
        body: 'Meter billed under residential tariff; contact 9876543210 redacted.',
        relatedNoticeNumber: 'MCD/2026/SN-4412',
      });
      expect(validNote.ok).toBe(true);
      expect(validNote.note.body).toContain('[REDACTED-PHONE]');

      const lookup = lookupJurisdictionRules({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
      });
      const worksheet = computeTransparentWorksheet({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        inputs: { coveredAreaSqM: 85, buildingAgeYears: 14, assessedAnnualTaxInr: 18500 },
      });
      const checklist = buildObjectionJourneyChecklist({
        lookup,
        objectionGroundIds: ['wrong_usage_factor'],
        serviceDate: '2026-11-10',
      });
      const caseRes = createReassessmentCase({
        authorityId: 'IN-DL-MCD',
        geographyId: 'DL-MCD-CAT-C',
        maskedPropertyRef: 'UPIC-XXXX-1042',
        noticeNumber: 'MCD/2026/SN-4412',
        serviceDate: '2026-11-10',
        assessedAnnualTaxInr: 18500,
        lookup,
      });

      const summary = buildPrintableCaseSummary({
        lookup,
        worksheet,
        checklist,
        notes: [validNote.note],
        cases: [caseRes.caseRecord],
        humanReviewItems: [],
        duplicateFindings: [],
      });
      expect(summary).toContain('OFFICIAL VERIFIED SOURCES & RULES');
      expect(summary).toContain('USER-SUBMITTED WORKSHEET OBSERVATIONS');
      expect(summary).toContain('https://mcdonline.nic.in');
      expect(summary).toContain('UPIC-XXXX-1042');
      expect(summary).toContain('[REDACTED-PHONE]');
    });
  });
});

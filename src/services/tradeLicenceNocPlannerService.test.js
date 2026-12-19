import { describe, expect, it } from 'vitest';
import {
  MUNICIPAL_AUTHORITIES,
  NOC_DEPARTMENT_RULES,
  TRADE_LICENCE_TEST_FIXTURES,
} from '../data/tradeLicenceNocPlannerData.js';
import {
  buildTradeLicencePlan,
  createCitizenReport,
  detectAndDeduplicateRecords,
  detectDependencyCycles,
  evaluateDatedFeesAndWindow,
  evaluateSourceProvenance,
  formatPrintableSummaryText,
  hasProhibitedSensitiveData,
  INITIAL_AUDITABLE_CORRECTION_HISTORY,
  NOT_SPECIFIED_TEXT,
  planNocDependencies,
  redactSensitiveData,
  REPORT_STATUSES,
  reviewCitizenReport,
  validateCitizenReport,
  validatePlannerInput,
} from './tradeLicenceNocPlannerService.js';

describe('tradeLicenceNocPlannerService (#3829)', () => {
  it('builds a jurisdiction-aware plan with visible jurisdiction, financial year, provenance, and non-guarantee notice', () => {
    const plan = buildTradeLicencePlan({
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
      asOfDate: '2026-11-20',
      serviceId: 'renewal',
      categoryId: 'eating_house',
      areaSqFt: 650,
      motorHp: 6,
      hasCookingOrFlame: true,
      hasFoodHandling: true,
      lateNightAfter11Pm: true,
    });

    expect(plan.sourceLayer).toBe('verified_official_catalog');
    expect(plan.jurisdictionId).toBe('IN-DL-MCD');
    expect(plan.financialYear).toBe('2026-27');
    expect(plan.authorityProvenance.status).toBe('active');
    expect(plan.nonGuaranteeNotice.summary).toContain('does NOT guarantee');

    const nocIds = plan.nocPlan.triggeredNocs.map((n) => n.nocId);
    expect(nocIds).toContain('zoning_property_tax_clearance');
    expect(nocIds).toContain('fire_noc');
    expect(nocIds).toContain('fssai_licence');
    expect(nocIds).toContain('spcb_consent');
    expect(nocIds).toContain('police_eating_noc');
    expect(plan.nocPlan.triggeredNocs.indexOf(plan.nocPlan.triggeredNocs.find((n) => n.nocId === 'fire_noc'))).toBeLessThan(
      plan.nocPlan.triggeredNocs.indexOf(plan.nocPlan.triggeredNocs.find((n) => n.nocId === 'police_eating_noc'))
    );
  });

  it('handles boundary cases: invalid dates, leap-year BBMP cutoff, out-of-range area/HP, and invalid FY', () => {
    const badInput = validatePlannerInput({
      areaSqFt: -10,
      motorHp: -2,
      asOfDate: '2026-02-29', // 2026 is not a leap year
      financialYear: '2026-29',
    });
    expect(badInput.valid).toBe(false);
    expect(badInput.errors.length).toBeGreaterThanOrEqual(4);

    // Leap year boundary for BBMP FY 2023-24: 2024-02-29 is on-time; 2024-03-01 is late
    const bbmp = MUNICIPAL_AUTHORITIES.find((a) => a.jurisdictionId === 'IN-KA-BBMP');
    const onLeapDay = evaluateDatedFeesAndWindow(
      {
        jurisdictionId: 'IN-KA-BBMP',
        financialYear: '2023-24',
        asOfDate: '2024-02-29',
        serviceId: 'renewal',
        categoryId: 'retail_general',
        areaSqFt: 180,
      },
      bbmp,
      { unavailableInJurisdictions: [] }
    );
    expect(onLeapDay.renewalWindowStatus).toBe('open_on_time');

    const dayAfterLeap = evaluateDatedFeesAndWindow(
      {
        jurisdictionId: 'IN-KA-BBMP',
        financialYear: '2023-24',
        asOfDate: '2024-03-01',
        serviceId: 'renewal',
        categoryId: 'retail_general',
        areaSqFt: 180,
      },
      bbmp,
      { unavailableInJurisdictions: [] }
    );
    expect(dayAfterLeap.renewalWindowStatus).toBe('late_penalty_applicable');
  });

  it('classifies expired sources (>180 days, past effectiveTo, and undated) accurately', () => {
    const expiredEval = evaluateSourceProvenance(
      TRADE_LICENCE_TEST_FIXTURES.expiredAuthorityFixture,
      '2026-11-20'
    );
    expect(expiredEval.status).toBe('expired');
    expect(expiredEval.isExpired).toBe(true);
    expect(expiredEval.warnings.length).toBeGreaterThan(0);

    const planWithExpired = buildTradeLicencePlan(
      {
        jurisdictionId: 'IN-RJ-JMC-EXPIRED',
        financialYear: '2024-25',
        asOfDate: '2026-11-20',
      },
      {
        authorities: [TRADE_LICENCE_TEST_FIXTURES.expiredAuthorityFixture, ...MUNICIPAL_AUTHORITIES],
      }
    );
    expect(planWithExpired.authorityProvenance.isExpired).toBe(true);
    expect(planWithExpired.advisories.missingDataFlags.some((f) => f.includes('expired'))).toBe(true);

    const missingTimestampEval = evaluateSourceProvenance(
      {
        sourceProvenance: { sourceTitle: 'Undated', sourceUrl: 'https://mcdonline.nic.in' },
      },
      '2026-11-20'
    );
    expect(missingTimestampEval.isExpired).toBe(true);
  });

  it('detects and deduplicates duplicate authority, fee schedule, and NOC records', () => {
    const dupAuth = detectAndDeduplicateRecords(
      TRADE_LICENCE_TEST_FIXTURES.duplicateAuthorityRecordsFixture,
      (r) => `${r.jurisdictionId}::${r.financialYear}`
    );
    expect(dupAuth.hasDuplicates).toBe(true);
    expect(dupAuth.uniqueRecords).toHaveLength(1);
    expect(dupAuth.duplicateCount).toBe(1);

    const dupPlan = buildTradeLicencePlan(
      {
        jurisdictionId: 'IN-DL-MCD',
        financialYear: '2026-27',
        categoryId: 'retail_general',
        serviceId: 'renewal',
      },
      {
        authorities: [...MUNICIPAL_AUTHORITIES, ...TRADE_LICENCE_TEST_FIXTURES.duplicateAuthorityRecordsFixture],
        feeSchedules: TRADE_LICENCE_TEST_FIXTURES.duplicateFeeSchedulesFixture,
        nocRules: [...NOC_DEPARTMENT_RULES, NOC_DEPARTMENT_RULES[0]],
      }
    );
    expect(dupPlan.duplicateDiagnostics.authorityDuplicates).toBe(2);
    expect(dupPlan.duplicateDiagnostics.feeDuplicates).toBe(1);
    expect(dupPlan.duplicateDiagnostics.nocDuplicates).toBe(1);
    expect(dupPlan.feeEvaluation.matchedSlab.baseFeeInr).toBe(1200);
  });

  it('handles unavailable services, unlisted ULBs, stale links, conflicts, and not-specified fees explicitly', () => {
    const unlistedPlan = buildTradeLicencePlan({
      jurisdictionId: 'IN-UNLISTED-ULB',
      serviceId: 'renewal',
      categoryId: 'retail_general',
      financialYear: '2026-27',
    });
    expect(unlistedPlan.authorityProvenance.isUnavailable).toBe(true);
    expect(unlistedPlan.service.isUnavailable).toBe(true);
    expect(unlistedPlan.feeEvaluation.displayAmount).toBe(NOT_SPECIFIED_TEXT);

    const ghmcSurrender = buildTradeLicencePlan({
      jurisdictionId: 'IN-TG-GHMC',
      serviceId: 'surrender_closure',
      categoryId: 'retail_general',
      financialYear: '2026-27',
    });
    expect(ghmcSurrender.service.isUnavailable).toBe(true);
    expect(ghmcSurrender.authorityProvenance.isStaleLink).toBe(true);
    expect(ghmcSurrender.advisories.staleLinkNotices).toHaveLength(1);

    const mcdConflicts = buildTradeLicencePlan({
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
    });
    expect(mcdConflicts.advisories.conflictingRules.length).toBeGreaterThan(0);

    const kmcHazardous = buildTradeLicencePlan({
      jurisdictionId: 'IN-WB-KMC',
      categoryId: 'hazardous_storage',
      financialYear: '2026-27',
      serviceId: 'renewal',
    });
    expect(kmcHazardous.feeEvaluation.feeStatus).toBe('not_specified');
    expect(kmcHazardous.feeEvaluation.displayAmount).toBe(NOT_SPECIFIED_TEXT);
  });

  it('detects dependency cycles if malformed NOC rules contain circular dependencies', () => {
    const cyclic = detectDependencyCycles([
      { nocId: 'a', dependsOn: ['b'] },
      { nocId: 'b', dependsOn: ['a'] },
    ]);
    expect(cyclic.hasCycle).toBe(true);

    const builtIn = detectDependencyCycles(NOC_DEPARTMENT_RULES);
    expect(builtIn.hasCycle).toBe(false);

    const nocPlan = planNocDependencies({
      jurisdictionId: 'IN-KA-BBMP',
      serviceId: 'renewal',
      categoryId: 'wellness_clinic',
      areaSqFt: 300,
      motorHp: 1,
      generatesBiomedicalWaste: true,
      asOfDate: '2026-11-20',
    });
    expect(nocPlan.triggeredNocs.some((n) => n.nocId === 'biomedical_waste_auth')).toBe(true);
  });

  it('enforces privacy-by-default: detects and redacts OTPs, passwords, Aadhaar, PAN, GSTIN, phone, and email', () => {
    expect(hasProhibitedSensitiveData('My OTP is 445566')).toBe(true);
    expect(hasProhibitedSensitiveData('portal password is secret123')).toBe(true);
    expect(hasProhibitedSensitiveData('Aadhaar 2345 6789 0123')).toBe(true);
    expect(hasProhibitedSensitiveData('PAN ABCDE1234F')).toBe(true);
    expect(hasProhibitedSensitiveData('Call 9876543210')).toBe(true);
    expect(hasProhibitedSensitiveData('Main Market Bakery Ward 12')).toBe(false);

    const redacted = redactSensitiveData('Shop OTP 123456 PAN ABCDE1234F test@example.com');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('test@example.com');
    expect(redacted).toContain('[REDACTED-CREDENTIAL]');
  });

  it('separates user reports from official rules and records an auditable human verification history', () => {
    const invalidErrors = validateCitizenReport({
      jurisdictionId: 'IN-DL-MCD',
      reportType: 'fee_change',
      summary: 'Fee changed, call 9876543210 with OTP 123456',
      officialSourceUrl: 'https://fakeblog.example.com/fees',
      sourceDate: '2026-11-10',
    });
    expect(invalidErrors.length).toBeGreaterThanOrEqual(2);

    const created = createCitizenReport(
      {
        jurisdictionId: 'IN-DL-MCD',
        financialYear: '2026-27',
        reportType: 'fee_change',
        targetSection: 'eating_house_slab',
        summary: 'MCD updated eating house fee slab notification for FY 2026-27.',
        officialSourceUrl: 'https://mcdonline.nic.in/circular-2026',
        sourceDate: '2026-11-10',
      },
      '2026-11-20T10:00:00Z'
    );
    expect(created.ok).toBe(true);
    expect(created.report.sourceLayer).toBe('unverified_citizen_report');
    expect(created.report.status).toBe(REPORT_STATUSES.PENDING_REVIEW);

    const unauthorizedReview = reviewCitizenReport({
      reports: [created.report],
      correctionHistory: INITIAL_AUDITABLE_CORRECTION_HISTORY,
      reportId: created.report.reportId,
      decision: REPORT_STATUSES.APPROVED_FOR_CATALOG_UPDATE,
      reviewerRole: 'citizen',
    });
    expect(unauthorizedReview.ok).toBe(false);

    const approved = reviewCitizenReport({
      reports: [created.report],
      correctionHistory: INITIAL_AUDITABLE_CORRECTION_HISTORY,
      reportId: created.report.reportId,
      decision: REPORT_STATUSES.APPROVED_FOR_CATALOG_UPDATE,
      reviewerId: 'mod-delhi-01',
      reviewerRole: 'moderator',
      reviewNote: 'Verified against MCD circular.',
      nowIso: '2026-11-20T11:00:00Z',
    });
    expect(approved.ok).toBe(true);
    expect(approved.report.status).toBe(REPORT_STATUSES.APPROVED_FOR_CATALOG_UPDATE);
    expect(approved.correctionHistory[0].reviewerId).toBe('mod-delhi-01');
    expect(approved.correctionHistory.length).toBe(INITIAL_AUDITABLE_CORRECTION_HISTORY.length + 1);
  });

  it('formats printable evidence summary with jurisdiction, year, provenance, checklist, and non-guarantee caveat', () => {
    const plan = buildTradeLicencePlan({
      jurisdictionId: 'IN-MH-BMC',
      financialYear: '2026-27',
      categoryId: 'eating_house',
      areaSqFt: 600,
      hasCookingOrFlame: true,
    });
    const text = formatPrintableSummaryText(plan, { 'doc-prev-licence': true }, 'Corner Cafe OTP 1234');
    expect(text).toContain('IN-MH-BMC');
    expect(text).toContain('FY 2026-27');
    expect(text).toContain('[X] (MANDATORY) Previous Municipal Trade Licence');
    expect(text).toContain('does NOT guarantee');
    expect(text).toContain('[REDACTED-CREDENTIAL]');
  });
});

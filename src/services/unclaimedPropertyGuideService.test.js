import { describe, expect, it } from 'vitest';
import {
  buildPrintableCaseSummary,
  containsProhibitedCredentialOrPii,
  evaluateAntiScamCheck,
  lookupOfficialNotices,
  validateHumanReviewSubmission,
} from './unclaimedPropertyGuideService.js';
import { PROPERTY_CATEGORIES } from './unclaimedPropertyModels.js';
import { UNCLAIMED_PROPERTY_NOTICES } from '../data/unclaimedPropertyData.js';

const REF_DATE = new Date('2026-12-19T00:00:00Z');

describe('unclaimedPropertyGuideService (#3822)', () => {
  it('enforces jurisdiction differences and prevents national fallback for immovable property coverage gaps', () => {
    const mhResult = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY, state: 'Maharashtra' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    expect(mhResult.records.some((r) => r.id === 'mh-rev-escheat-2025-v2')).toBe(true);
    expect(mhResult.jurisdictionCoverage.isImmovableCoverageGap).toBe(false);

    const upResult = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY, state: 'Uttar Pradesh', district: 'Lucknow' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    expect(upResult.records).toHaveLength(0);
    expect(upResult.jurisdictionCoverage.isImmovableCoverageGap).toBe(true);
    expect(upResult.jurisdictionCoverage.message).toMatch(/Uttar Pradesh/i);
  });

  it('handles amended notices via asOfDate and includeSuperseded', () => {
    const currentView = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS, state: 'all', includeSuperseded: false },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    expect(currentView.records.some((r) => r.id === 'rbi-deaf-2014-v1')).toBe(false);
    const udgam = currentView.records.find((r) => r.id === 'rbi-udgam-2024-v2');
    expect(udgam).toBeTruthy();
    expect(udgam.supersession.chain.map((c) => c.id)).toEqual([
      'rbi-deaf-2014-v1',
      'rbi-udgam-2024-v2',
    ]);

    const historicalView = lookupOfficialNotices(
      {
        category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
        state: 'all',
        includeSuperseded: true,
        asOfDate: '2020-06-01',
      },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    expect(historicalView.records.some((r) => r.id === 'rbi-deaf-2014-v1')).toBe(true);
  });

  it('visibly identifies duplicate, conflicting, stale, and incomplete records without inventing fields', () => {
    const tnResult = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY, state: 'Tamil Nadu' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    const orig = tnResult.records.find((r) => r.id === 'tn-rev-notice-2025-a');
    const dup = tnResult.records.find((r) => r.id === 'tn-rev-notice-2025-a-dup');
    const conflict = tnResult.records.find((r) => r.id === 'tn-mun-notice-2026-b');
    expect(orig.duplicate.isDuplicate).toBe(true);
    expect(dup.duplicate.isDuplicate).toBe(true);
    expect(orig.conflict.hasConflict).toBe(true);
    expect(conflict.conflict.hasConflict).toBe(true);

    const kaResult = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY, state: 'Karnataka' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    expect(kaResult.records[0].freshness.isStale).toBe(true);

    const dlResult = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY, state: 'Delhi' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    const inc = dlResult.records[0];
    expect(inc.completeness.isIncomplete).toBe(true);
    expect(inc.displayedFee).toMatch(/Not stated in verified record/i);
    expect(inc.displayedDeadline).toMatch(/Not stated in verified record/i);
    expect(inc.displayedStatus).toMatch(/not stated in verified record/i);
  });

  it('runs anti-scam checks for lookalike URLs, upfront fee demands, and credential asks while blocking PII', () => {
    const risky = evaluateAntiScamCheck({
      claimedUrl: 'https://udgam-claim-fast.example.com/pay',
      claimedText: 'Pay Rs 1500 processing fee on UPI within 24 hours and share OTP',
      asksForUpfrontFee: true,
      asksForCredentialsOrOtp: true,
    });
    expect(risky.ok).toBe(true);
    expect(risky.riskLevel).toBe('critical');
    expect(risky.flags.length).toBeGreaterThanOrEqual(3);

    const official = evaluateAntiScamCheck({
      claimedUrl: 'https://udgam.rbi.org.in',
      claimedText: 'Official RBI portal search',
    });
    expect(official.ok).toBe(true);
    expect(official.urlCheck.isOfficialDomain).toBe(true);
    expect(official.uncertaintyDisclaimer).toMatch(/does NOT confirm authenticity/i);

    const blockedPii = evaluateAntiScamCheck({
      claimedText: 'My Aadhaar is 1234 5678 9012',
    });
    expect(blockedPii.ok).toBe(false);
  });

  it('separates official data from unverified user observations in printable case summary', () => {
    const lookup = lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS, state: 'all' },
      UNCLAIMED_PROPERTY_NOTICES,
      REF_DATE
    );
    const summary = buildPrintableCaseSummary({
      categoryId: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
      state: 'Maharashtra',
      matchedNotices: lookup.records,
      checkedChecklistIds: ['udgam_free_search'],
      userObservationNote: 'Checked parent passbook year 2011 at Pune branch.',
    });
    expect(summary.ok).toBe(true);
    expect(summary.officialSection.origin).toBe('official_source');
    expect(summary.userObservationSection.origin).toBe('user_observation');
    expect(summary.plainTextReport).toContain('OFFICIAL DATED SOURCE RECORDS');
    expect(summary.plainTextReport).toContain('USER-SUBMITTED OBSERVATIONS & CHECKLIST (UNVERIFIED)');
  });

  it('rejects credentials and sensitive PII in containsProhibitedCredentialOrPii and submission validation', () => {
    expect(containsProhibitedCredentialOrPii('password is secret123').blocked).toBe(true);
    expect(containsProhibitedCredentialOrPii('PAN ABCDE1234F').blocked).toBe(true);
    expect(containsProhibitedCredentialOrPii('a/c no 123456789012').blocked).toBe(true);

    const errors = validateHumanReviewSubmission(
      {
        submissionType: 'extracted_clause',
        categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
        state: 'Maharashtra',
        summary: 'Clause extracted from notice MH/2025/42 with conflicting date.',
        extractedClauseText: 'short',
        officialSourceUrl: 'ftp://bad-url.example',
        sourceDate: '2099-01-01',
      },
      '2026-12-19'
    );
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});

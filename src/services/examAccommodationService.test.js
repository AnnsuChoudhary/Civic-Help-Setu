import { describe, expect, it } from 'vitest';
import {
  EXAM_ACCOMMODATION_RULES,
  EXAM_AUTHORITIES,
} from '../data/examAccommodationData.js';
import {
  getPlannerLanguageStatus,
  translatePlannerMessage,
} from '../data/examAccommodationMessages.js';
import {
  FIXTURE_BOUNDARY_VALID_180D_RULE,
  FIXTURE_CHANGED_NOTICE_RULE,
  FIXTURE_CONFLICTING_PAIR,
  FIXTURE_DUPLICATE_RULES,
  FIXTURE_EXPIRED_181D_RULE,
  FIXTURE_NOW_MS,
  FIXTURE_PAST_EFFECTIVE_TO_RULE,
  FIXTURE_STALE_LINK_RULE,
  FIXTURE_UNAVAILABLE_SERVICE_RULE,
} from '../data/__fixtures__/examAccommodationFixtures.js';
import {
  buildJourneyPlan,
  buildLowBandwidthDirectoryText,
  buildShareablePlannerUrl,
  deduplicateRules,
  detectConflictingRules,
  detectDuplicateCorrection,
  evaluateRuleProvenanceAndStatus,
  filterExamRules,
  formatPrintableRequestSummary,
  getAuthorityCoverageSummary,
  hasForbiddenSensitiveData,
  isOfficialHttpsUrl,
  validateCorrectionReport,
} from './examAccommodationService.js';

describe('examAccommodationService (#3833)', () => {
  it('handles exact 180-day boundary vs 181-day expired source and past effectiveTo date', () => {
    const validBoundary = evaluateRuleProvenanceAndStatus(FIXTURE_BOUNDARY_VALID_180D_RULE, FIXTURE_NOW_MS);
    expect(validBoundary.effectiveStatus).toBe('verified');
    expect(validBoundary.ageDays).toBe(180);
    expect(validBoundary.isExpired).toBe(false);

    const expired181 = evaluateRuleProvenanceAndStatus(FIXTURE_EXPIRED_181D_RULE, FIXTURE_NOW_MS);
    expect(expired181.effectiveStatus).toBe('expired');
    expect(expired181.ageDays).toBe(181);
    expect(expired181.isExpired).toBe(true);
    expect(expired181.reason).toBe('stale_over_180_days');

    const pastWindow = evaluateRuleProvenanceAndStatus(FIXTURE_PAST_EFFECTIVE_TO_RULE, FIXTURE_NOW_MS);
    expect(pastWindow.effectiveStatus).toBe('expired');
    expect(pastWindow.reason).toBe('effective_window_closed');
  });

  it('flags changed notices, stale links, conflicting rules, and unavailable services explicitly', () => {
    const changed = evaluateRuleProvenanceAndStatus(FIXTURE_CHANGED_NOTICE_RULE, FIXTURE_NOW_MS);
    expect(changed.effectiveStatus).toBe('changed_notice');
    expect(changed.hasChangedNotice).toBe(true);

    const staleLink = evaluateRuleProvenanceAndStatus(FIXTURE_STALE_LINK_RULE, FIXTURE_NOW_MS);
    expect(staleLink.effectiveStatus).toBe('stale_link');
    expect(staleLink.isStaleLink).toBe(true);

    const unavailable = evaluateRuleProvenanceAndStatus(FIXTURE_UNAVAILABLE_SERVICE_RULE, FIXTURE_NOW_MS);
    expect(unavailable.effectiveStatus).toBe('unavailable');
    expect(unavailable.hasMissingData).toBe(true);
    expect(unavailable.missingFields.length).toBeGreaterThan(0);

    const conflicts = detectConflictingRules(FIXTURE_CONFLICTING_PAIR);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].conflictGroupId).toBe('own-scribe-qualification-rule');
    expect(conflicts[0].ruleIds).toContain('fixture-conflict-state');
  });

  it('deduplicates duplicate official rules and detects duplicate community reports', () => {
    const { unique, duplicates } = deduplicateRules(FIXTURE_DUPLICATE_RULES);
    expect(unique).toHaveLength(1);
    expect(duplicates).toHaveLength(2);

    const dupReport = detectDuplicateCorrection(
      {
        authorityId: 'cbse',
        examYear: '2026-27',
        reportType: 'changed_notice',
        proposedChange: 'CBSE published revised CWSN schedule circular.',
      },
      [
        {
          id: 'rep-1',
          authorityId: 'cbse',
          examYear: '2026-27',
          reportType: 'changed_notice',
          proposedChange: 'CBSE published revised CWSN schedule circular.',
          status: 'pending_review',
        },
      ]
    );
    expect(dupReport?.id).toBe('rep-1');
  });

  it('filters by jurisdiction, exam year, service type, and safely strips sensitive URL queries', () => {
    const mhRules = filterExamRules(
      { jurisdictionState: 'Maharashtra', examYear: '2026-27', serviceType: 'assistive_device' },
      EXAM_ACCOMMODATION_RULES,
      EXAM_AUTHORITIES,
      FIXTURE_NOW_MS
    );
    expect(mhRules.some((r) => r.id === 'maharashtra-2026-assistive-device')).toBe(true);
    expect(mhRules.some((r) => r.jurisdiction.state === 'Tamil Nadu')).toBe(false);

    const summary = getAuthorityCoverageSummary(EXAM_AUTHORITIES, EXAM_ACCOMMODATION_RULES, FIXTURE_NOW_MS);
    expect(summary.totalAuthorities).toBeGreaterThanOrEqual(7);
    expect(summary.statusCounts.unavailable).toBeGreaterThanOrEqual(1);

    const blockedUrl = buildShareablePlannerUrl({
      jurisdictionState: 'Delhi',
      query: 'OTP 123456 roll number 9988',
    });
    expect(blockedUrl.strippedSensitiveQuery).toBe(true);
    expect(blockedUrl.path).toBe('/exam-accommodation-planner?state=Delhi');
  });

  it('rejects OTPs, passwords, Aadhaar, phone numbers, roll numbers, and clinical diagnoses', () => {
    expect(hasForbiddenSensitiveData('My OTP is 4321')).toBe(true);
    expect(hasForbiddenSensitiveData('password: secret123')).toBe(true);
    expect(hasForbiddenSensitiveData('Aadhaar 1234 5678 9012')).toBe(true);
    expect(hasForbiddenSensitiveData('Roll No 22104567')).toBe(true);
    expect(hasForbiddenSensitiveData('Clinical diagnosis: severe dyslexia')).toBe(true);
    expect(hasForbiddenSensitiveData('CBSE 2026-27 CWSN circular scribe window')).toBe(false);

    expect(isOfficialHttpsUrl('https://www.cbse.gov.in/circular.pdf')).toBe(true);
    expect(isOfficialHttpsUrl('http://www.cbse.gov.in/circular.pdf')).toBe(false);
    expect(isOfficialHttpsUrl('https://random-blog.example.com/guide')).toBe(false);

    const invalidErrors = validateCorrectionReport(
      {
        jurisdictionState: 'All India',
        examBoard: 'CBSE',
        examYear: '2026-27',
        reportType: 'incorrect_rule',
        proposedChange: 'Call 9876543210 or share OTP 1234 for scribe approval',
        officialSourceUrl: 'https://www.cbse.gov.in/notice.pdf',
      },
      '2026-12-19'
    );
    expect(invalidErrors.length).toBeGreaterThan(0);
  });

  it('builds plain-language journeys, printable summaries, low-bandwidth output, and multilingual fallback', () => {
    const cbseRule = EXAM_ACCOMMODATION_RULES.find((r) => r.id === 'cbse-2026-scribe-extratime');
    const plan = buildJourneyPlan({ rule: cbseRule, stageId: 'file_appeal', isPlainLanguage: true });
    expect(plan.examYear).toBe('2026-27');
    expect(plan.checklist.length).toBeGreaterThan(0);
    expect(plan.nonGuaranteeDisclaimer).toMatch(/does not guarantee/i);

    const summary = formatPrintableRequestSummary({
      caseRecord: {
        requestStage: 'appeal_filed',
        requestDate: '2026-11-20',
        checklistCompleted: { doc_0: true },
        notes: 'Submitted written request to Principal.',
      },
      rule: cbseRule,
      nowIso: '2026-12-19',
    });
    expect(summary).toContain('Jurisdiction: All India');
    expect(summary).toContain('Exam Year: 2026-27');
    expect(summary).toContain('[x] UDID card');
    expect(summary).toContain('does not guarantee');

    const lowBw = buildLowBandwidthDirectoryText([cbseRule], { jurisdictionState: 'All India', examYear: '2026-27' });
    expect(lowBw).toContain('LOW-BANDWIDTH TEXT');
    expect(lowBw).toContain('https://www.cbse.gov.in');

    const hiStatus = getPlannerLanguageStatus('hi');
    expect(hiStatus.usesFallback).toBe(true);
    const bnFallback = translatePlannerMessage('bn', 'sections.officialRules');
    expect(bnFallback.isFallback).toBe(true);
    expect(bnFallback.resolvedLanguage).toBe('en');
  });
});

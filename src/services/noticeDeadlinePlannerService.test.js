import { describe, it, expect } from 'vitest';
import {
  GAME_DISCLAIMER,
  buildActionChecklist,
  buildTimelineSummaryText,
  calculateNoticeTimeline,
  computeChallengeSummary,
  evaluateBranchingPath,
  evaluateRuleVerification,
  parseHolidayList,
  parseIsoDate,
  validateScenarioPack,
} from './noticeDeadlinePlannerService.js';
import municipalScenario from '../data/noticeDeadlineScenarios/municipal-stall-notice.js';

const VERIFIED_RULE = {
  id: 'r-verified',
  title: 'Test Verified Rule',
  jurisdiction: 'India — Test Jurisdiction',
  authority: 'Test Authority',
  citation: 'Section 10',
  sourceVersion: 'v2026.1',
  effectiveDate: '2026-01-01',
  lastVerifiedDate: '2026-12-01',
  verificationStatus: 'verified',
  sourceUrl: 'https://www.indiacode.nic.in/',
  countingMode: 'calendar_days',
  defaultPeriodDays: 15,
  excludeStartDay: true,
  assumptions: [],
  caveats: [],
};

describe('noticeDeadlinePlannerService', () => {
  it('validates real ISO calendar dates and rejects invalid calendar dates', () => {
    expect(parseIsoDate('2024-02-29')).not.toBeNull();
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('10-11-2026')).toBeNull();
  });

  it('parses valid and invalid holidays cleanly', () => {
    const parsed = parseHolidayList('2026-11-19, bad-date, 2026-11-19; 2026-12-25');
    expect(parsed.holidays).toEqual(['2026-11-19', '2026-12-25']);
    expect(parsed.invalid).toEqual(['bad-date']);
  });

  it('flags stale and unverified rules accurately', () => {
    const ok = evaluateRuleVerification(VERIFIED_RULE, '2026-12-17');
    expect(ok.status).toBe('verified');
    expect(ok.isVerified).toBe(true);

    const staleByAge = evaluateRuleVerification(
      { ...VERIFIED_RULE, lastVerifiedDate: '2025-01-01' },
      '2026-12-17'
    );
    expect(staleByAge.status).toBe('stale');
    expect(staleByAge.isStale).toBe(true);
    expect(staleByAge.warnings[0]).toContain('STALE SOURCE WARNING');

    const unverified = evaluateRuleVerification(
      { ...VERIFIED_RULE, verificationStatus: 'unverified', sourceUrl: '' },
      '2026-12-17'
    );
    expect(unverified.status).toBe('unverified');
    expect(unverified.isUnverified).toBe(true);
    expect(unverified.warnings[0]).toContain('UNVERIFIED CONTENT');
  });

  it('refuses to assume a deadline without a rule or with an unverified rule unless preview is opted in', () => {
    const missing = calculateNoticeTimeline(null, { eventDate: '2026-11-04' });
    expect(missing.ok).toBe(false);
    expect(missing.blockedReason).toBe('MISSING_RULE');

    const unverifiedRule = {
      ...VERIFIED_RULE,
      verificationStatus: 'unverified',
      sourceUrl: '',
      effectiveDate: '',
      lastVerifiedDate: '',
    };
    const blocked = calculateNoticeTimeline(unverifiedRule, {
      eventDate: '2026-11-04',
      periodDays: 15,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.blockedReason).toBe('UNVERIFIED_RULE');

    const preview = calculateNoticeTimeline(unverifiedRule, {
      eventDate: '2026-11-04',
      periodDays: 15,
      allowUnverifiedPreview: true,
    });
    expect(preview.ok).toBe(true);
    expect(preview.isUnverifiedCalculation).toBe(true);
    expect(preview.dueDate).toBe('2026-11-19');
  });

  it('calculates calendar days, excluded gap days, working days, holidays, and next open day deterministically', () => {
    // Calendar days with gap
    const rti = calculateNoticeTimeline(VERIFIED_RULE, {
      eventDate: '2026-10-01',
      periodDays: 30,
      countingMode: 'calendar_days',
      excludedGapDays: 6,
      referenceDate: '2026-12-10',
    });
    expect(rti.ok).toBe(true);
    expect(rti.dueDate).toBe('2026-11-06');

    // Working days skipping Sundays and listed holiday 2026-11-19
    const working = calculateNoticeTimeline(VERIFIED_RULE, {
      eventDate: '2026-11-10',
      periodDays: 14,
      countingMode: 'working_days',
      holidays: ['2026-11-19'],
      referenceDate: '2026-12-10',
    });
    expect(working.ok).toBe(true);
    expect(working.dueDate).toBe('2026-11-27');
    expect(working.landsOnClosed).toBe(false);

    // Due date falling on Sunday 2026-11-15 surfaces nextOpenDay 2026-11-16
    const sundayEnd = calculateNoticeTimeline(VERIFIED_RULE, {
      eventDate: '2026-11-01',
      periodDays: 14,
      countingMode: 'calendar_days',
      referenceDate: '2026-12-10',
    });
    expect(sundayEnd.ok).toBe(true);
    expect(sundayEnd.dueDate).toBe('2026-11-15');
    expect(sundayEnd.landsOnClosed).toBe(true);
    expect(sundayEnd.nextOpenDay).toBe('2026-11-16');
  });

  it('evaluates branching decisions and tailors the action checklist deterministically', () => {
    const carefulBranch = evaluateBranchingPath(municipalScenario, [
      'confirm-in-writing',
      'prepare-appeal-notes',
    ]);
    expect(carefulBranch.terminalReached).toBe(true);
    expect(carefulBranch.currentNode.id).toBe('terminal-timely-plan');
    expect(carefulBranch.points).toBe(40);
    const carefulChecklist = buildActionChecklist(municipalScenario, carefulBranch);
    expect(carefulChecklist.some((c) => c.id === 'chk-stamped-receipt')).toBe(true);
    expect(carefulChecklist.some((c) => c.id === 'chk-late-request')).toBe(false);

    const lateBranch = evaluateBranchingPath(municipalScenario, [
      'wait-for-inspection',
      'seek-dlSA-and-file',
    ]);
    expect(lateBranch.terminalReached).toBe(true);
    expect(lateBranch.currentNode.id).toBe('terminal-recovery-plan');
    const lateChecklist = buildActionChecklist(municipalScenario, lateBranch);
    expect(lateChecklist.some((c) => c.id === 'chk-late-request')).toBe(true);
    expect(lateChecklist.some((c) => c.id === 'chk-legal-aid')).toBe(true);
  });

  it('computes non-competitive summary and text export with disclaimers', () => {
    const calcResult = calculateNoticeTimeline(municipalScenario.rules[0], {
      eventDate: '2026-11-04',
      periodDays: 15,
      referenceDate: '2026-12-10',
    });
    const session = {
      interpretations: {
        'interp-trigger-date': 'receipt-date',
        'interp-unverified-rule': 'reject-unverified',
      },
      calculationVerified: true,
      calculatedResult: calcResult,
      branchChoices: ['confirm-in-writing', 'prepare-appeal-notes'],
      checklistTicks: { 'chk-notice-copy': true },
      hintsUsed: 2,
    };
    const summary = computeChallengeSummary(municipalScenario, session);
    expect(summary.totalScore).toBe(100);
    expect(summary.maxScore).toBe(100);
    expect(summary.feedbackTone).toBe('Thorough Timeline Planner');
    expect(summary.disclaimer).toBe(GAME_DISCLAIMER);

    const text = buildTimelineSummaryText(municipalScenario, session, summary);
    expect(text).toContain('2026-11-19');
    expect(text).toContain('Practice simulation only.');
    expect(text).toContain('[x] Keep a clear copy');
  });

  it('rejects scenario packs with overclaims, PII requests, or broken branching graphs', () => {
    const badOverclaim = {
      ...municipalScenario,
      summary: 'This rule is universally accepted everywhere.',
    };
    expect(validateScenarioPack(badOverclaim).some((p) => p.includes('over-claim'))).toBe(true);

    const badPii = {
      ...municipalScenario,
      checklistTemplates: [
        ...municipalScenario.checklistTemplates,
        { id: 'bad', label: 'Enter your real Aadhaar number to verify.', category: 'Bad' },
      ],
    };
    expect(validateScenarioPack(badPii).some((p) => p.includes('real PII'))).toBe(true);

    const badCycle = {
      ...municipalScenario,
      branching: {
        startNodeId: 'n1',
        nodes: {
          n1: {
            id: 'n1',
            title: 'Loop',
            situation: 'Looping node',
            choices: [
              {
                id: 'c1',
                label: 'Go n1',
                nextNodeId: 'n1',
                outcomeExplain: 'Loop',
                evidenceRef: 'c1',
                ruleCitation: 'r1',
              },
              {
                id: 'c2',
                label: 'Go n1 again',
                nextNodeId: 'n1',
                outcomeExplain: 'Loop',
                evidenceRef: 'c1',
                ruleCitation: 'r1',
              },
            ],
          },
        },
      },
    };
    expect(validateScenarioPack(badCycle).some((p) => p.includes('cycle'))).toBe(true);
  });
});

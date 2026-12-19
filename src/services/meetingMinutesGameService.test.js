import { describe, it, expect } from 'vitest';
import {
  computeMinutesDebrief,
  computeOverallProgress,
  createInitialRunState,
  createMinutesTranslator,
  detectSensitiveInput,
  evaluateBranchAction,
  evaluateReconstruction,
  evaluateVerificationReadiness,
  getHintsForStage,
  getNextHint,
  resolveBranchNode,
  resolveMinutesViewState,
  selectPlainOrStandard,
} from './meetingMinutesGameService.js';
import { MEETING_MINUTES_SCENARIOS } from '../data/meetingMinutesScenarios/index.js';

describe('meetingMinutesGameService', () => {
  const level1 = MEETING_MINUTES_SCENARIOS[0];
  const level4 = MEETING_MINUTES_SCENARIOS[3];

  it('scores exact reconstruction, branching, and verification deterministically with zero hint penalty', () => {
    const run = {
      ...createInitialRunState(),
      inspectedRecordIds: level1.records.map((r) => r.id),
      itemStatuses: {
        'item-drain-desilting': 'decided',
        'item-tank-valve': 'pending',
        'item-tea-stall-shade': 'not_adopted',
      },
      itemCitations: {
        'item-drain-desilting': ['rec-l1-attendance', 'rec-l1-resolution', 'rec-l1-atr'],
        'item-tank-valve': ['rec-l1-resolution', 'rec-l1-atr'],
        'item-tea-stall-shade': ['rec-l1-agenda', 'rec-l1-resolution'],
      },
      revealedHintIds: level1.hints.map((h) => h.id),
    };

    const reconEval = evaluateReconstruction(level1, run.itemStatuses, run.itemCitations);
    expect(reconEval.allExact).toBe(true);
    expect(reconEval.statusScore).toBe(35);
    expect(reconEval.citationScore).toBe(25);

    const branchRule = resolveBranchNode(level1, reconEval);
    expect(branchRule.matchType).toBe('exact_reconstruction');
    const recommendedBranch = branchRule.options.find((o) => o.isRecommended);
    run.branchOptionId = recommendedBranch.id;

    const branchEval = evaluateBranchAction(branchRule, run.branchOptionId);
    expect(branchEval.score).toBe(25);

    const recAction = level1.verificationStage.verificationActions.find((a) => a.isRecommended);
    run.verificationActionId = recAction.id;
    run.checklistIds = level1.verificationStage.checklist
      .filter((c) => c.isRecommended)
      .map((c) => c.id);

    const verEval = evaluateVerificationReadiness(level1, run.verificationActionId, run.checklistIds);
    expect(verEval.score).toBe(15);

    const debrief = computeMinutesDebrief(level1, run, new Date('2026-12-19T00:00:00Z'));
    expect(debrief.totalScore).toBe(100);
    expect(debrief.hintPenalty).toBe(0);
    expect(debrief.hintsUsedCount).toBe(level1.hints.length);
    expect(debrief.auditSummary.containsPersonalData).toBe(false);
    expect(debrief.nonDeterminationNotice).toContain('never measure or infer eligibility');
  });

  it('routes to targeted clarification branch when player misses pending or draft-conflict status', () => {
    const reconL4 = evaluateReconstruction(
      level4,
      {
        'item-health-camp': 'decided',
        'item-scale-audit': 'decided', // fooled by unsigned HR-DRAFT-12
        'item-bulletin-board': 'not_adopted',
      },
      {
        'item-health-camp': ['rec-l4-attendance', 'rec-l4-resolution', 'rec-l4-atr'],
        'item-scale-audit': ['rec-l4-draft-note'],
        'item-bulletin-board': ['rec-l4-resolution', 'rec-l4-atr'],
      }
    );

    expect(reconL4.allExact).toBe(false);
    const branchRule = resolveBranchNode(level4, reconL4);
    expect(branchRule.id).toBe('branch-l4-fooled-by-draft');
    expect(branchRule.targetItemId).toBe('item-scale-audit');
  });

  it('orders progressive hints by tier and reveals next unshown hint', () => {
    const hints = getHintsForStage(level1, 'records');
    expect(hints.length).toBeGreaterThan(0);
    expect(getNextHint(level1, 'records', [])?.id).toBe(hints[0].id);
    expect(getNextHint(level1, 'records', [hints[0].id])).toBeNull();
  });

  it('detects sensitive Aadhaar, PAN, OTP, password, UPI, and JWT inputs', () => {
    expect(detectSensitiveInput('Check RES-01 against ATR-01').hasSensitiveData).toBe(false);
    expect(detectSensitiveInput('Aadhaar 4321 8765 1234').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('OTP: 549201').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('password=mysecret').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('citizen@oksbi').hasSensitiveData).toBe(true);
  });

  it('supports plain-language selection, localisation fallback, view state resolution, and progress summaries', () => {
    expect(selectPlainOrStandard('Standard text', 'Simple text', true)).toBe('Simple text');
    expect(selectPlainOrStandard('Standard text', 'Simple text', false)).toBe('Standard text');

    const trHi = createMinutesTranslator('hi');
    const trUnknown = createMinutesTranslator('fr');
    expect(trHi('untimedBadge')).toBe('बिना समय सीमा मोड');
    expect(trUnknown('untimedBadge')).toBe('Untimed Mode');

    expect(resolveMinutesViewState({ statusOverride: 'loading' }).view).toBe('loading');
    expect(resolveMinutesViewState({ statusOverride: 'error' }).view).toBe('error');
    expect(resolveMinutesViewState({ scenarios: [] }).view).toBe('empty');
    expect(
      resolveMinutesViewState({
        scenarios: MEETING_MINUTES_SCENARIOS,
        activeScenario: null,
        scenarioId: 'missing-id',
      }).view
    ).toBe('unavailable');
    expect(
      resolveMinutesViewState({
        isOnline: false,
        scenarios: MEETING_MINUTES_SCENARIOS,
        activeScenario: level1,
      })
    ).toEqual({ view: 'ready', isOffline: true, reason: 'OK' });

    const progress = computeOverallProgress(MEETING_MINUTES_SCENARIOS, {
      [level1.id]: { completed: true, stageIndex: 4, lastScore: 100 },
      [level4.id]: { completed: false, stageIndex: 1 },
    });
    expect(progress.completedCount).toBe(1);
    expect(progress.inProgressCount).toBe(1);
    expect(progress.byId[level1.id].status).toBe('completed');
    expect(progress.byId[level4.id].status).toBe('in_progress');
  });
});

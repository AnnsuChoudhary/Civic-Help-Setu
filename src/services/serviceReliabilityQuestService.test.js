import { describe, it, expect } from 'vitest';
import {
  buildSyntheticDiagnosticSummary,
  computeOverallProgress,
  computeQuestDebrief,
  createInitialRunState,
  createQuestTranslator,
  detectSensitiveInput,
  evaluateBranchAction,
  evaluateDiagnosis,
  evaluateEvidenceInspection,
  evaluateSupportReadiness,
  getHintsForStage,
  getNextHint,
  resolveBranchNode,
  resolveQuestViewState,
  selectPlainOrStandard,
} from './serviceReliabilityQuestService.js';
import { SERVICE_RELIABILITY_SCENARIOS } from '../data/serviceReliabilityScenarios/index.js';

const level1 = SERVICE_RELIABILITY_SCENARIOS[0];
const level5 = SERVICE_RELIABILITY_SCENARIOS[4];

describe('serviceReliabilityQuestService', () => {
  it('scores diagnosis and supporting evidence deterministically with reasoning and distractor feedback', () => {
    const first = evaluateDiagnosis(level1, 'browser', ['L1-C1', 'L1-C2']);
    const second = evaluateDiagnosis(level1, 'browser', ['L1-C1', 'L1-C2']);
    expect(first).toEqual(second);
    expect(first.isCorrect).toBe(true);
    expect(first.diagnosisPoints).toBe(40);
    expect(first.evidencePoints).toBe(20);
    expect(first.totalPoints).toBe(60);
    expect(first.reasoning).toContain('L1-C1');

    const partial = evaluateDiagnosis(level1, 'browser', ['L1-C1', 'L1-C4']);
    expect(partial.isCorrect).toBe(true);
    expect(partial.evidencePoints).toBe(10);
    expect(partial.missingEvidenceIds).toEqual(['L1-C2']);
    expect(partial.irrelevantEvidenceIds).toEqual(['L1-C4']);

    const wrong = evaluateDiagnosis(level1, 'portal_outage', ['L1-C4']);
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.diagnosisPoints).toBe(0);
    expect(wrong.reasoning).toContain('L1-C4');
    expect(wrong.evidenceRefs).toContain('L1-C1');
  });

  it('resolves branching decisions deterministically for correct diagnosis and recovery fallback', () => {
    const correctDiag = evaluateDiagnosis(level1, 'browser', ['L1-C1', 'L1-C2']);
    const correctBranch = resolveBranchNode(level1, correctDiag);
    expect(correctBranch.id).toBe('L1-branch-correct');

    const wrongDiag = evaluateDiagnosis(level1, 'network', ['L1-C3']);
    const fallbackBranch = resolveBranchNode(level1, wrongDiag);
    expect(fallbackBranch.id).toBe('L1-branch-recovery');

    const safeEval = evaluateBranchAction(level1, correctBranch, 'L1-opt-safe-clear');
    expect(safeEval.isSafe).toBe(true);
    expect(safeEval.points).toBe(25);
    expect(safeEval.safeRetrySteps.length).toBeGreaterThan(0);

    const riskyEval = evaluateBranchAction(level1, correctBranch, 'L1-opt-install-ext');
    expect(riskyEval.isSafe).toBe(false);
    expect(riskyEval.points).toBe(0);
  });

  it('evaluates hints progressively without deducting learning points', () => {
    const stageHints = getHintsForStage(level1, 'inspect');
    expect(stageHints.length).toBeGreaterThanOrEqual(2);
    expect(stageHints[0].tier).toBe('nudge');

    const h1 = getNextHint(level1, 'inspect', []);
    expect(h1.id).toBe(stageHints[0].id);

    const h2 = getNextHint(level1, 'inspect', [h1.id]);
    expect(h2.id).toBe(stageHints[1].id);

    const none = getNextHint(level1, 'inspect', stageHints.map((h) => h.id));
    expect(none).toBeNull();

    const run = {
      ...createInitialRunState(),
      inspectedClueIds: ['L1-C1', 'L1-C2'],
      selectedCategory: 'browser',
      citedEvidenceIds: ['L1-C1', 'L1-C2'],
      branchOptionId: 'L1-opt-safe-clear',
      selectedRetryId: 'L1-retry-site-only',
      selectedSupportId: 'L1-sup-official-faq',
      safetyChecklistIds: ['L1-chk-no-pwd', 'L1-chk-browser-ver', 'L1-chk-save-draft'],
      revealedHintIds: stageHints.map((h) => h.id),
    };
    const debrief = computeQuestDebrief(level1, run, '2026-12-18');
    expect(debrief.totalScore).toBe(100);
    expect(debrief.hintsUsedCount).toBe(stageHints.length);
    expect(debrief.nonCompetitive).toBe(true);
    expect(debrief.flaggedSourceCount).toBeGreaterThanOrEqual(1);
    expect(debrief.decisionLog.length).toBe(5);
    expect(debrief.nonDeterminationNotice).toMatch(/never measure or infer eligibility/i);
  });

  it('evaluates evidence inspection and support readiness across Level 5 backend status', () => {
    const insp = evaluateEvidenceInspection(level5, ['L5-C1']);
    expect(insp.inspectedKeyCount).toBe(1);
    expect(insp.allKeyEvidenceInspected).toBe(false);

    const readiness = evaluateSupportReadiness(
      level5,
      'L5-retry-check-status',
      'L5-sup-grievance-ref',
      ['L5-chk-keep-ref', 'L5-chk-no-bank-otp']
    );
    expect(readiness.isComplete).toBe(true);
    expect(readiness.checklistCompletedCount).toBe(2);
    expect(readiness.requiredChecklistTotal).toBe(3);
    expect(readiness.missingChecklistIds).toEqual(['L5-chk-check-official']);
    expect(readiness.points).toBeLessThan(15);
  });

  it('detects sensitive personal/credential patterns and keeps synthetic ticket summary PII-free', () => {
    expect(detectSensitiveInput('Checking L1-C1 and L1-C2').hasSensitiveData).toBe(false);
    expect(detectSensitiveInput('My Aadhaar is 1234 5678 9012').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('OTP: 482910').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('password=mySecretValue').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('upi demo@okaxis').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('IFSC SBIN0001234').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('PAN ABCDE1234F').hasSensitiveData).toBe(true);

    const summary = buildSyntheticDiagnosticSummary(level5, {
      ...createInitialRunState(),
      selectedCategory: 'backend_status',
      inspectedClueIds: ['L5-C1'],
      citedEvidenceIds: ['L5-C1', 'L5-C2'],
      learnerNote: 'Aadhaar 1234 5678 9012',
    });
    expect(summary).toContain('DEMO-HRP-2026-205');
    expect(summary).not.toContain('1234 5678 9012');
    expect(detectSensitiveInput(summary).hasSensitiveData).toBe(false);
  });

  it('supports localisation fallback, plain language selection, overall progress, and view states', () => {
    const t = createQuestTranslator('hi');
    expect(t('pageTitle')).toBe('Digital Public Service Reliability Quest');
    expect(t('missingKey', 'Fallback')).toBe('Fallback');

    expect(selectPlainOrStandard('Standard text', 'Simple text', true)).toBe('Simple text');
    expect(selectPlainOrStandard('Standard text', 'Simple text', false)).toBe('Standard text');

    const progress = computeOverallProgress(SERVICE_RELIABILITY_SCENARIOS, {
      [level1.id]: { completed: true, stageIndex: 4, savedAt: '2026-12-18T10:00:00Z' },
      [level5.id]: { completed: false, stageIndex: 2, inspectedClueIds: ['L5-C1'] },
    });
    expect(progress.totalLevels).toBe(5);
    expect(progress.completedCount).toBe(1);
    expect(progress.inProgressCount).toBe(1);
    expect(progress.notStartedCount).toBe(3);

    expect(resolveQuestViewState({ statusOverride: 'loading' }).view).toBe('loading');
    expect(resolveQuestViewState({ statusOverride: 'error' }).view).toBe('error');
    expect(resolveQuestViewState({ statusOverride: 'empty' }).view).toBe('empty');
    expect(resolveQuestViewState({ statusOverride: 'unavailable' }).view).toBe('unavailable');
    expect(resolveQuestViewState({ scenarios: [] }).view).toBe('empty');
    expect(
      resolveQuestViewState({ scenarios: SERVICE_RELIABILITY_SCENARIOS, scenarioId: 'nope', activeScenario: null }).view
    ).toBe('unavailable');
    expect(
      resolveQuestViewState({
        scenarios: SERVICE_RELIABILITY_SCENARIOS,
        activeScenario: level1,
        isOnline: false,
      })
    ).toEqual({ view: 'ready', isOffline: true, reason: 'READY' });
  });
});

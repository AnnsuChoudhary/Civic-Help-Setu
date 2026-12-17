import { describe, it, expect } from 'vitest';
import { KIOSK_USABILITY_SCENARIOS } from '../data/kioskUsabilityScenarios/index.js';
import {
  NON_DETERMINATION_NOTICE,
  assessSourceCurrency,
  calculateProjectedMetrics,
  completeChallenge,
  computeUsabilityScore,
  createInitialSession,
  findScenarioBySlug,
  migrateProgressPayload,
  recordInspectionAnswer,
  revealStageHint,
  selectBranchOption,
  toggleUsabilityFix,
} from './kioskUsabilityService.js';

describe('kioskUsabilityService', () => {
  const scenario = findScenarioBySlug('ration-token-kiosk', KIOSK_USABILITY_SCENARIOS);

  it('creates deterministic initial sessions and records Stage 1 inspections', () => {
    let session = createInitialSession(scenario);
    expect(session.stageIndex).toBe(0);
    expect(session.completed).toBe(false);

    scenario.stages[0].elements.forEach((el) => {
      session = recordInspectionAnswer(session, scenario, el.id, el.expectedCategory);
    });

    const score = computeUsabilityScore(session, scenario);
    expect(score.breakdown.inspectCorrectCount).toBe(scenario.stages[0].elements.length);
    expect(score.breakdown.inspectPoints).toBe(40);
  });

  it('supports branching decision paths and prevents duplicate node scoring', () => {
    let session = createInitialSession(scenario);
    session = selectBranchOption(session, scenario, 'opt-extend-and-paper');
    expect(session.currentBranchNodeId).toBe('node-verify-privacy');
    expect(session.branchHistory).toHaveLength(1);

    session = selectBranchOption(session, scenario, 'opt-masked-autoclear');
    expect(session.currentBranchNodeId).toBeNull();
    expect(session.branchHistory).toHaveLength(2);

    const score = computeUsabilityScore(session, scenario);
    expect(score.breakdown.branchComplete).toBe(true);
    expect(score.breakdown.branchPoints).toBe(40);
  });

  it('supports alternative recovery branching path when a harmful choice is made first', () => {
    let session = createInitialSession(scenario);
    session = selectBranchOption(session, scenario, 'opt-force-otp');
    expect(session.currentBranchNodeId).toBe('node-recovery-blocked');

    session = selectBranchOption(session, scenario, 'opt-fallback-desk');
    expect(session.currentBranchNodeId).toBeNull();

    const score = computeUsabilityScore(session, scenario);
    expect(score.breakdown.branchPoints).toBe(14);
  });

  it('computes measurable Before/After metrics and penalizes decoy fixes', () => {
    const recommendedIds = scenario.stages[2].fixes
      .filter((f) => f.recommended)
      .map((f) => f.id);
    const projectedGood = calculateProjectedMetrics(scenario, recommendedIds);
    expect(projectedGood.tapTargetPx).toBeGreaterThanOrEqual(44);
    expect(projectedGood.contrastRatio).toBeGreaterThanOrEqual(4.5);
    expect(projectedGood.readingGradeLevel).toBeLessThanOrEqual(6);
    expect(projectedGood.exposedPersonalFields).toBeLessThanOrEqual(1);
    expect(projectedGood.estimatedCompletionPct).toBeGreaterThan(
      scenario.baselineMetrics.estimatedCompletionPct
    );

    let session = createInitialSession(scenario);
    scenario.stages[0].elements.forEach((el) => {
      session = recordInspectionAnswer(session, scenario, el.id, el.expectedCategory);
    });
    session = selectBranchOption(session, scenario, 'opt-extend-and-paper');
    session = selectBranchOption(session, scenario, 'opt-masked-autoclear');
    recommendedIds.forEach((id) => {
      session = toggleUsabilityFix(session, scenario, id);
    });
    session = completeChallenge(session);

    const fullScore = computeUsabilityScore(session, scenario);
    expect(fullScore.totalScore).toBe(100);
    expect(fullScore.practiceBand).toBe('Inclusive Kiosk Architect');
    expect(fullScore.nonDeterminationNotice).toBe(NON_DETERMINATION_NOTICE);

    // Selecting decoy reduces fix points deterministically
    const withDecoy = toggleUsabilityFix(session, scenario, 'fix-decoy-strict-timer');
    const decoyScore = computeUsabilityScore(withDecoy, scenario);
    expect(decoyScore.breakdown.chosenDecoys).toBe(1);
    expect(decoyScore.breakdown.fixPoints).toBe(14);
  });

  it('reveals progressive hints up to the stage limit', () => {
    let session = createInitialSession(scenario);
    const totalHints = scenario.stages[0].hints.length;
    for (let i = 0; i < totalHints + 2; i += 1) {
      session = revealStageHint(session, scenario, 'inspect');
    }
    expect(session.hintsRevealed.inspect).toBe(totalHints);
  });

  it('detects stale sources and unverified citations deterministically', () => {
    const staleScenario = findScenarioBySlug('property-tax-grievance-kiosk', KIOSK_USABILITY_SCENARIOS);
    const assessment = assessSourceCurrency(staleScenario, '2026-12-17');
    expect(assessment.isStale).toBe(true);
    expect(assessment.hasUnverifiedContent).toBe(true);
    expect(assessment.warnings.length).toBeGreaterThanOrEqual(2);

    const freshScenario = findScenarioBySlug('hospital-opd-kiosk', KIOSK_USABILITY_SCENARIOS);
    const freshAssessment = assessSourceCurrency(freshScenario, '2026-12-17');
    expect(freshAssessment.isStale).toBe(false);
    expect(freshAssessment.hasUnverifiedContent).toBe(false);
  });

  it('sanitizes tampered or mismatched progress snapshots during migration', () => {
    const cleaned = migrateProgressPayload(
      {
        scenarioSlug: scenario.slug,
        stageIndex: 99,
        inspectedAnswers: {
          'el-jargon-cta': 'confusing_label',
          'fake-el': 'privacy_risk',
          'el-tiny-confirm': 'invalid-cat',
        },
        selectedFixIds: ['fix-plain-bilingual', 'unknown-fix'],
        currentBranchNodeId: 'bad-node',
      },
      scenario
    );
    expect(cleaned.stageIndex).toBe(0);
    expect(cleaned.inspectedAnswers).toEqual({ 'el-jargon-cta': 'confusing_label' });
    expect(cleaned.selectedFixIds).toEqual(['fix-plain-bilingual']);
    expect(cleaned.currentBranchNodeId).toBe('node-popup');

    expect(migrateProgressPayload({ scenarioSlug: 'other-slug' }, scenario)).toBeNull();
  });
});

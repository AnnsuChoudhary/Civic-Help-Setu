import { describe, it, expect } from 'vitest';
import {
  GAME_MODES,
  advanceStage,
  applyBranchDecision,
  computeBoundaryDiff,
  computeProgressMetrics,
  computeSimulationSummary,
  createSessionState,
  findScenario,
  loadScenarios,
  migrateProgressPayload,
  restartSession,
  revealHint,
  setGameMode,
  setImpactMappingAnswer,
  submitImpactMappingStage,
  summarizeSourceHealth,
  updateReflectionNote,
  validateScenario,
} from './wardBoundarySimulatorService';

describe('wardBoundarySimulatorService', () => {
  const scenarios = loadScenarios();
  const splitScenario = findScenario('suryanagar-ward-split', scenarios);
  const mergerScenario = findScenario('kaveripuram-ward-merger', scenarios);

  it('rejects invalid or non-synthetic scenarios during validation', () => {
    expect(validateScenario(null).valid).toBe(false);
    const nonSynthetic = { ...splitScenario, isSynthetic: false };
    const check = validateScenario(nonSynthetic);
    expect(check.valid).toBe(false);
    expect(check.errors.some((e) => e.includes('isSynthetic'))).toBe(true);

    const piiScenario = {
      ...splitScenario,
      summary: 'Please enter your Aadhaar number and OTP to continue.',
    };
    expect(validateScenario(piiScenario).valid).toBe(false);
  });

  it('computes deterministic before/after boundary diffs across all four domains', () => {
    const diff = computeBoundaryDiff(splitScenario);
    expect(diff.totalBlocks).toBe(4);
    expect(diff.changedBlocks).toBe(4);
    expect(diff.totalHouseholds).toBe(1900);
    expect(diff.affectedOpenGrievances).toBe(48);
    expect(diff.domainChanges.jurisdiction).toBe(4);
    expect(diff.domainChanges.polling).toBe(4);
    expect(diff.domainChanges.waste).toBe(4);
    expect(diff.domainChanges.grievance).toBe(4);
  });

  it('flags unverified and stale sources accurately', () => {
    const cleanHealth = summarizeSourceHealth(splitScenario, '2026-12-17');
    expect(cleanHealth.hasUnverified).toBe(false);
    expect(cleanHealth.hasStale).toBe(false);
    expect(cleanHealth.overallStatus).toBe('verified');

    const draftHealth = summarizeSourceHealth(mergerScenario, '2026-12-17');
    expect(draftHealth.hasUnverified).toBe(true);
    expect(draftHealth.hasStale).toBe(true);
    expect(draftHealth.overallStatus).toBe('unverified');
    expect(draftHealth.staleSources.map((s) => s.id)).toContain('src-kmc-legacy-waste');
  });

  it('executes deterministic optimal path with impact mapping, hints, and debrief summary', () => {
    let session = createSessionState(splitScenario);
    session = setGameMode(session, GAME_MODES.GUIDED);
    expect(session.mode).toBe(GAME_MODES.GUIDED);

    session = revealHint(session, splitScenario, 'hint-map-audit');
    session = revealHint(session, splitScenario, 'hint-map-audit');
    expect(session.revealedHintIds).toEqual(['hint-map-audit']);

    session = applyBranchDecision(session, splitScenario, 'stage-map-audit', 'opt-audit-correct');
    expect(session.alignmentScore).toBe(25);
    expect(session.decisions['stage-map-audit'].citedSources.length).toBeGreaterThan(0);
    session = advanceStage(session, splitScenario);
    expect(session.currentStageId).toBe('stage-impact-map');

    session = setImpactMappingAnswer(session, 'stage-impact-map', 'map-item-jurisdiction', 'target-ward14b-office');
    session = setImpactMappingAnswer(session, 'stage-impact-map', 'map-item-polling', 'target-booth-14b02');
    session = setImpactMappingAnswer(session, 'stage-impact-map', 'map-item-waste', 'target-route-14a');
    session = setImpactMappingAnswer(session, 'stage-impact-map', 'map-item-grievance', 'target-je-14b-sla');
    session = submitImpactMappingStage(session, splitScenario, 'stage-impact-map');
    expect(session.impactResults['stage-impact-map'].correctCount).toBe(4);
    expect(session.alignmentScore).toBe(50);

    session = advanceStage(session, splitScenario);
    expect(session.currentStageId).toBe('stage-branch-grievance');

    session = applyBranchDecision(
      session,
      splitScenario,
      'stage-branch-grievance',
      'opt-grievance-dual-bridge'
    );
    session = advanceStage(session, splitScenario);
    expect(session.currentStageId).toBe('stage-branch-polling');

    session = applyBranchDecision(
      session,
      splitScenario,
      'stage-branch-polling',
      'opt-cutover-full-notice'
    );
    session = advanceStage(session, splitScenario);
    expect(session.currentStageId).toBe('stage-debrief');
    expect(session.completed).toBe(true);

    const progress = computeProgressMetrics(session, splitScenario);
    expect(progress.percent).toBe(100);

    const summary = computeSimulationSummary(session, splitScenario);
    expect(summary.alignmentPercent).toBe(100);
    expect(summary.isLegalDetermination).toBe(false);
    expect(summary.isEligibilityDecision).toBe(false);
    expect(summary.isRiskAssessment).toBe(false);
  });

  it('routes to the recovery branch when pending grievances are closed instead of migrated', () => {
    let session = createSessionState(splitScenario);
    session = applyBranchDecision(session, splitScenario, 'stage-map-audit', 'opt-audit-correct');
    session = advanceStage(session, splitScenario);
    session = submitImpactMappingStage(session, splitScenario, 'stage-impact-map');
    session = advanceStage(session, splitScenario);

    session = applyBranchDecision(
      session,
      splitScenario,
      'stage-branch-grievance',
      'opt-grievance-close-refile'
    );
    session = advanceStage(session, splitScenario);
    expect(session.currentStageId).toBe('stage-branch-polling-recovery');
    expect(session.branchTags).toContain('grievance-reset-risk');

    session = updateReflectionNote(session, 'Always preserve SLA clocks during ward split.');
    expect(session.reflectionNote).toContain('preserve SLA');

    const restarted = restartSession(splitScenario);
    expect(restarted.currentStageId).toBe('stage-map-audit');
    expect(restarted.alignmentScore).toBe(0);
  });

  it('migrates valid saved payloads and rejects mismatched scenario payloads', () => {
    let session = createSessionState(splitScenario);
    session = applyBranchDecision(session, splitScenario, 'stage-map-audit', 'opt-audit-correct');
    const migrated = migrateProgressPayload(session, splitScenario);
    expect(migrated.alignmentScore).toBe(25);
    expect(migrateProgressPayload(session, mergerScenario)).toBeNull();
  });
});

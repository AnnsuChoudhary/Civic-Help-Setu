import { describe, it, expect } from 'vitest';
import {
  GAME_MODES,
  advanceStage,
  applyBranchDecision,
  computeProgressMetrics,
  computeVersionDiff,
  createSessionState,
  detectProhibitedPersonalInput,
  findScenario,
  getAvailableHintsForStage,
  loadScenarios,
  migrateProgressPayload,
  resolveBranchContext,
  restartSession,
  revealHint,
  setGameMode,
  setImpactMappingAnswer,
  submitImpactMappingStage,
  summarizeSourceHealth,
  updateReflectionNote,
} from './schemeChangeImpactService.js';

const scenarios = loadScenarios();
const nirmal = findScenario('nirmal-jal-subsidy-amendment', scenarios);
const kiran = findScenario('kiran-skill-stipend-amendment', scenarios);

describe('schemeChangeImpactService', () => {
  it('computes preserved version diffs across all 4 domains or a filtered domain', () => {
    const allDiffs = computeVersionDiff(nirmal, 'all');
    expect(allDiffs.length).toBe(4);
    expect(allDiffs.map((d) => d.domain)).toEqual([
      'eligibility',
      'documents',
      'deadlines',
      'pending',
    ]);
    expect(allDiffs[0].priorVersionCode).toBe('NJ-2024.1');
    expect(allDiffs[0].priorEffectiveDate).toBe('2024-04-01');
    expect(allDiffs[0].amendedVersionCode).toBe('NJ-2026.2');
    expect(allDiffs[0].amendedEffectiveDate).toBe('2026-10-01');

    const pendingOnly = computeVersionDiff(nirmal, 'pending');
    expect(pendingOnly.length).toBe(1);
    expect(pendingOnly[0].impactType).toBe('grandfathered');
  });

  it('detects verified vs unverified and stale (>180 days) source metadata', () => {
    const nirmalHealth = summarizeSourceHealth(nirmal, '2026-12-18');
    expect(nirmalHealth.hasUnverified).toBe(false);
    expect(nirmalHealth.hasStale).toBe(false);
    expect(nirmalHealth.overallStatus).toBe('verified');

    const kiranHealth = summarizeSourceHealth(kiran, '2026-12-18');
    expect(kiranHealth.hasUnverified).toBe(true);
    expect(kiranHealth.hasStale).toBe(true);
    expect(kiranHealth.staleSources.map((s) => s.id)).toContain('src-ks-2025-stale');
    expect(kiranHealth.unverifiedSources.map((s) => s.id)).toContain('src-ks-2026-draft');
  });

  it('runs deterministic multi-stage gameplay, hints, branching context, and scoring', () => {
    let session = createSessionState(nirmal);
    expect(session.currentStageId).toBe('stage-nj-diff-audit');
    expect(getAvailableHintsForStage(nirmal, 'stage-nj-diff-audit', session)).toEqual([]);

    // Reveal hint one at a time in Practice mode
    session = revealHint(nirmal, session, 'stage-nj-diff-audit');
    expect(getAvailableHintsForStage(nirmal, 'stage-nj-diff-audit', session).length).toBe(1);

    // Guided mode shows all hints immediately
    const guided = setGameMode(session, GAME_MODES.GUIDED);
    expect(getAvailableHintsForStage(nirmal, 'stage-nj-diff-audit', guided).length).toBe(2);

    // Stage 1 decision
    session = applyBranchDecision(nirmal, session, 'stage-nj-diff-audit', 'opt-nj-1-correct');
    expect(session.score).toBe(25);
    session = advanceStage(nirmal, session);
    expect(session.currentStageId).toBe('stage-nj-impact-map');

    // Stage 2 impact mapping
    session = setImpactMappingAnswer(session, 'item-nj-1', 'tgt-nj-elig');
    session = setImpactMappingAnswer(session, 'item-nj-2', 'tgt-nj-doc');
    session = setImpactMappingAnswer(session, 'item-nj-3', 'tgt-nj-dead');
    session = setImpactMappingAnswer(session, 'item-nj-4', 'tgt-nj-pend');
    session = submitImpactMappingStage(nirmal, session, 'stage-nj-impact-map');
    expect(session.impactScore).toBe(25);
    expect(session.score).toBe(50);

    session = advanceStage(nirmal, session);
    expect(session.currentStageId).toBe('stage-nj-branch-queue');

    // Stage 3 branching decision
    session = applyBranchDecision(nirmal, session, 'stage-nj-branch-queue', 'opt-nj-3-bridge');
    session = advanceStage(nirmal, session);
    expect(session.currentStageId).toBe('stage-nj-branch-comms');

    const stage4 = nirmal.stages.find((s) => s.id === 'stage-nj-branch-comms');
    expect(resolveBranchContext(stage4, session)).toContain('180 grandfathered');

    // Stage 4 decision -> Debrief
    session = applyBranchDecision(nirmal, session, 'stage-nj-branch-comms', 'opt-nj-4-dual-label');
    session = advanceStage(nirmal, session);
    expect(session.currentStageId).toBe('stage-nj-debrief');
    expect(session.completed).toBe(true);

    const metrics = computeProgressMetrics(nirmal, session);
    expect(metrics.currentScore).toBe(100);
    expect(metrics.maxScore).toBe(100);
    expect(metrics.percentComplete).toBe(100);
    expect(metrics.learningBand).toBe('Strong Amendment Impact Practice');

    // Restart preserves mode and resets progress
    const restarted = restartSession(nirmal, guided);
    expect(restarted.mode).toBe(GAME_MODES.GUIDED);
    expect(restarted.score).toBe(0);
    expect(restarted.currentStageId).toBe('stage-nj-diff-audit');
  });

  it('blocks prohibited PII/credential patterns in reflection notes and migrated payloads', () => {
    const check = detectProhibitedPersonalInput('OTP 458912');
    expect(check.ok).toBe(false);

    const session = createSessionState(nirmal);
    const blocked = updateReflectionNote(session, 'My Aadhaar 1234 5678 9012');
    expect(blocked.ok).toBe(false);
    expect(blocked.session.reflectionNote).toBe('');

    const allowed = updateReflectionNote(session, 'Always verify effective dates first.');
    expect(allowed.ok).toBe(true);
    expect(allowed.session.reflectionNote).toBe('Always verify effective dates first.');

    const migrated = migrateProgressPayload(
      { currentStageId: 'unknown-id', reflectionNote: 'password=secret' },
      nirmal
    );
    expect(migrated.currentStageId).toBe('stage-nj-diff-audit');
    expect(migrated.reflectionNote).toBe('');
  });
});

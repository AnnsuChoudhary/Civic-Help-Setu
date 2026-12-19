import { describe, it, expect } from 'vitest';
import { CIVIC_RIGHTS_ESCAPE_SCENARIOS } from '../data/civicRightsEscapeScenarios/index.js';
import {
  advanceStage,
  applyBranchChoice,
  buildPracticeSummaryText,
  computeMasterySummary,
  createSessionState,
  findEscapeScenario,
  inspectClue,
  isReferenceStale,
  isReferenceUnverified,
  migrateProgressPayload,
  restartScenario,
  revealHint,
  sanitizeEscapeNote,
  summarizeSourceHealth,
  updateReflectionNote,
} from './civicRightsEscapeService.js';

describe('civicRightsEscapeService (#3568)', () => {
  const rationScenario = findEscapeScenario('service-denial-ration-pension', CIVIC_RIGHTS_ESCAPE_SCENARIOS);

  it('executes deterministic optimal path through all 4 doors and computes mastery', () => {
    let state = createSessionState(rationScenario);
    state = inspectClue(state, 'clue-fps-slip');
    state = inspectClue(state, 'clue-fps-slip'); // idempotent
    expect(state.inspectedClueIds).toEqual(['clue-fps-slip']);

    state = revealHint(rationScenario, state);
    expect(state.hintsUsedByStage['room-1-ration-forum']).toBe(1);

    const optimalChoices = [
      'opt-dgro-exception',
      'opt-social-welfare-psga',
      'opt-state-food-commission',
      'opt-verified-closing',
    ];

    for (const optId of optimalChoices) {
      state = applyBranchChoice(rationScenario, state, optId);
      expect(state.pendingChoice?.optionId).toBe(optId);
      state = advanceStage(rationScenario, state);
    }

    expect(state.completed).toBe(true);
    expect(state.currentStageId).toBe('victory-escaped');

    const summary = computeMasterySummary(rationScenario, state);
    expect(summary.isLegalDetermination).toBe(false);
    expect(summary.isEligibilityDecision).toBe(false);
    expect(summary.isRiskAssessment).toBe(false);
    expect(summary.firstTryOptimalCount).toBe(4);
    expect(summary.mainDoorsTotal).toBe(4);
    expect(summary.accuracyPercent).toBe(100);
    expect(summary.detoursVisited).toBe(0);
    expect(summary.reflectionTier).toBe('thorough-navigator');

    const text = buildPracticeSummaryText(rationScenario, state);
    expect(text).toContain('Untimed, Non-Competitive Practice');
    expect(text).toContain('never a legal determination');
  });

  it('branches into a detour when a wrong forum is chosen and recovers deterministically', () => {
    let state = createSessionState(rationScenario);
    state = applyBranchChoice(rationScenario, state, 'opt-consumer-commission');
    expect(state.pendingChoice?.isOptimal).toBe(false);
    state = advanceStage(rationScenario, state);
    expect(state.currentStageId).toBe('detour-consumer-no-consideration');

    state = applyBranchChoice(rationScenario, state, 'opt-recover-dgro-1a');
    state = advanceStage(rationScenario, state);
    expect(state.currentStageId).toBe('room-2-pension-forum');

    const partial = computeMasterySummary(rationScenario, state);
    expect(partial.detoursVisited).toBe(1);
    expect(partial.firstTryOptimalCount).toBe(0);

    const restarted = restartScenario(rationScenario);
    expect(restarted.currentStageId).toBe(rationScenario.startStageId);
    expect(restarted.decisionHistory).toEqual([]);
  });

  it('blocks PII, OTPs, PANs, Aadhaar numbers, and JWTs in reflection notes', () => {
    expect(sanitizeEscapeNote('Remember DGRO handles ration grievances').safe).toBe(true);
    expect(sanitizeEscapeNote('Never share OTP or PIN with refund callers').safe).toBe(true);
    expect(sanitizeEscapeNote('Aadhaar is 5544 3322 1100').safe).toBe(false);
    expect(sanitizeEscapeNote('PAN ABCDE1234F').safe).toBe(false);
    expect(sanitizeEscapeNote('OTP: 482910').safe).toBe(false);
    expect(sanitizeEscapeNote('password=secret123').safe).toBe(false);
    expect(sanitizeEscapeNote('Card 4111 2222 3333 4444').safe).toBe(false);

    const state = createSessionState(rationScenario);
    const blocked = updateReflectionNote(state, 'My OTP is 998877');
    expect(blocked.accepted).toBe(false);
    expect(blocked.blockedReason).toContain('OTPs');
    expect(blocked.state.reflectionNote).toBe('');
  });

  it('flags stale (>180d) and unverified references accurately', () => {
    const now = new Date('2026-12-17T00:00:00Z');
    const health = summarizeSourceHealth(rationScenario, now);
    expect(health.hasWarnings).toBe(false);
    expect(health.verifiedFreshCount).toBe(rationScenario.references.length);

    const staleRef = {
      ...rationScenario.references[0],
      checkedOn: '2025-01-01',
    };
    expect(isReferenceStale(staleRef, now)).toBe(true);
    expect(isReferenceUnverified(staleRef)).toBe(false);

    const unverifiedRef = {
      ...rationScenario.references[0],
      verificationStatus: 'unverified',
    };
    expect(isReferenceUnverified(unverifiedRef)).toBe(true);

    const flaggedHealth = summarizeSourceHealth(
      { ...rationScenario, references: [staleRef, unverifiedRef] },
      now
    );
    expect(flaggedHealth.hasWarnings).toBe(true);
    expect(flaggedHealth.staleCount).toBe(1);
    expect(flaggedHealth.unverifiedCount).toBe(1);
  });

  it('migrates valid saved payloads and rejects mismatched/unsafe payloads', () => {
    const state = createSessionState(rationScenario);
    const migrated = migrateProgressPayload(
      { ...state, reflectionNote: '5544 3322 1100', currentStageId: 'nonexistent' },
      rationScenario
    );
    expect(migrated).not.toBeNull();
    expect(migrated.currentStageId).toBe(rationScenario.startStageId);
    expect(migrated.reflectionNote).toBe('');

    expect(migrateProgressPayload({ scenarioId: 'other-id' }, rationScenario)).toBeNull();
  });
});

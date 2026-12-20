import { describe, it, expect } from 'vitest';
import { COMMUNITY_MEDIATION_SCENARIOS } from '../data/communityMediationScenarios/index.js';
import {
  advanceStage,
  advanceTurnSpeaker,
  applyMediationDecision,
  buildNonBindingAgreementSummary,
  buildPlainTextAgreementSummary,
  computeMediationFeedback,
  createSessionState,
  findMediationScenario,
  isReferenceStale,
  isReferenceUnverified,
  loadMediationScenarios,
  migrateProgressPayload,
  restartSession,
  revealHint,
  sanitizeMediationNote,
  SCHEMA_VERSION,
  summarizeSourceHealth,
  toggleAccessibilityAccommodation,
  toggleAgreementClause,
  toggleGroundRule,
  togglePowerSafeguard,
  updateAgreementNote,
} from './communityMediationService.js';

describe('communityMediationService (#3560)', () => {
  const level1 = COMMUNITY_MEDIATION_SCENARIOS[0];
  const level2 = COMMUNITY_MEDIATION_SCENARIOS[1];
  const level3 = COMMUNITY_MEDIATION_SCENARIOS[2];

  it('loads valid scenarios and finds levels by slug', () => {
    const loaded = loadMediationScenarios();
    expect(loaded).toHaveLength(3);
    expect(findMediationScenario('shared-water-tap-timing')?.id).toBe(level1.id);
    expect(findMediationScenario('non-existent-slug')).toBeNull();
  });

  it('scores direct optimal path deterministically to 100/100 with reasoning and evidence', () => {
    let state = createSessionState(level1);
    expect(state.untimedMode).toBe(true);

    // Step 1 -> Step 2 -> Step 3 -> Step 4 -> Terminal
    state = applyMediationDecision(level1, state, 'opt-s1-rules-first');
    expect(state.pendingChoice.reasoning).toContain('Establishing physical comfort');
    expect(state.pendingChoice.evidencePoints.length).toBeGreaterThan(0);
    state = advanceStage(level1, state);

    state = applyMediationDecision(level1, state, 'opt-s2-hold-turn');
    state = advanceStage(level1, state);

    state = applyMediationDecision(level1, state, 'opt-s3-caucus');
    state = advanceStage(level1, state);

    state = applyMediationDecision(level1, state, 'opt-s4-balanced-nonbinding');
    state = advanceStage(level1, state);

    expect(state.completed).toBe(true);
    const feedback = computeMediationFeedback(level1, state);
    expect(feedback.totalScore).toBe(100);
    expect(feedback.scorePercent).toBe(100);
    expect(feedback.bandId).toBe('process-steward');
    expect(feedback.isLegalDetermination).toBe(false);
    expect(feedback.isEligibilityDecision).toBe(false);
    expect(feedback.isCredibilityScore).toBe(false);
    expect(feedback.isRiskAssessment).toBe(false);
    expect(feedback.nonCompetitive).toBe(true);
    expect(feedback.scoredDecisions).toHaveLength(4);
  });

  it('handles detour recovery branching, hints, turn rotation, and safeguard toggles', () => {
    let state = createSessionState(level1);
    state = toggleGroundRule(level1, state, level1.groundRules[0].id);
    state = toggleAccessibilityAccommodation(level1, state, level1.accessibilityAccommodations[0].id);
    state = togglePowerSafeguard(level1, state, level1.powerImbalanceSafeguards[0].id);
    expect(state.confirmedGroundRuleIds).toHaveLength(1);
    expect(state.selectedAccessibilityIds).toHaveLength(1);
    expect(state.activatedSafeguardIds).toHaveLength(1);

    state = advanceTurnSpeaker(level1, state);
    expect(state.turnIndex).toBe(1);

    state = revealHint(level1, state);
    state = revealHint(level1, state);
    state = revealHint(level1, state); // capped at hint count
    expect(state.hintsUsedByStage[level1.startStageId]).toBe(2);

    // Choose suboptimal path into Detour 1A and recover
    state = applyMediationDecision(level1, state, 'opt-s1-rush-debate');
    state = advanceStage(level1, state);
    expect(state.currentStageId).toBe('detour-1a-standing-rush');

    state = applyMediationDecision(level1, state, 'opt-detour1-reset');
    state = advanceStage(level1, state);
    expect(state.currentStageId).toBe('stage-2-turn-taking');

    // Finish remaining optimal steps
    state = applyMediationDecision(level1, state, 'opt-s2-hold-turn');
    state = advanceStage(level1, state);
    state = applyMediationDecision(level1, state, 'opt-s3-caucus');
    state = advanceStage(level1, state);
    state = applyMediationDecision(level1, state, 'opt-s4-balanced-nonbinding');
    state = advanceStage(level1, state);

    const feedback = computeMediationFeedback(level1, state);
    expect(feedback.detoursExplored).toBe(1);
    expect(feedback.totalScore).toBeLessThan(100);
    expect(feedback.totalScore).toBeGreaterThan(70);

    const restarted = restartSession(level1);
    expect(restarted.currentStageId).toBe(level1.startStageId);
    expect(restarted.decisionHistory).toHaveLength(0);
  });

  it('flags stale and unverified material accurately', () => {
    const refNow = new Date('2026-12-18T00:00:00Z');
    const l2Health = summarizeSourceHealth(level2, refNow);
    expect(l2Health.unverifiedCount).toBe(1);
    expect(l2Health.hasWarnings).toBe(true);

    const l3Health = summarizeSourceHealth(level3, refNow);
    expect(l3Health.staleCount).toBe(1);
    expect(l3Health.hasWarnings).toBe(true);

    const l1Health = summarizeSourceHealth(level1, refNow);
    expect(l1Health.hasWarnings).toBe(false);
    expect(l1Health.verifiedFreshCount).toBe(2);

    expect(isReferenceUnverified({ verificationStatus: 'unverified' })).toBe(true);
    expect(isReferenceStale({ verificationStatus: 'verified', checkedOn: '2025-01-01' }, refNow)).toBe(
      true
    );
  });

  it('builds non-binding agreement summaries and flags unbalanced clauses', () => {
    let state = createSessionState(level1);
    state = applyMediationDecision(level1, state, 'opt-s1-rules-first');
    state = advanceStage(level1, state);
    state = applyMediationDecision(level1, state, 'opt-s2-hold-turn');
    state = advanceStage(level1, state);
    state = applyMediationDecision(level1, state, 'opt-s3-caucus');
    state = advanceStage(level1, state);
    state = applyMediationDecision(level1, state);
    state = applyMediationDecision(level1, state, 'opt-s4-balanced-nonbinding');
    state = advanceStage(level1, state);

    const summary = buildNonBindingAgreementSummary(level1, state);
    expect(summary.isBinding).toBe(false);
    expect(summary.isLegalOrder).toBe(false);
    expect(summary.hasUnbalancedClauses).toBe(false);
    expect(summary.selectedClauses.length).toBe(4);

    // Selecting the coercive ₹500 fine clause triggers unbalanced flag
    state = toggleAgreementClause(level1, state, 'clause-unfair-fine');
    const flaggedSummary = buildNonBindingAgreementSummary(level1, state);
    expect(flaggedSummary.hasUnbalancedClauses).toBe(true);
    expect(flaggedSummary.flaggedUnbalancedClauses[0].id).toBe('clause-unfair-fine');

    const text = buildPlainTextAgreementSummary(level1, state);
    expect(text).toContain('NON-BINDING NOTICE');
    expect(text).toContain(level1.fictionalProfile.caseCode);
  });

  it('blocks PII, Aadhaar, PAN, bank numbers, OTPs, and credentials in notes', () => {
    expect(sanitizeMediationNote('5544 3322 1100').safe).toBe(false);
    expect(sanitizeMediationNote('PAN ABCDE1234F').safe).toBe(false);
    expect(sanitizeMediationNote('Account 12345678901234').safe).toBe(false);
    expect(sanitizeMediationNote('OTP is 482910').safe).toBe(false);
    expect(sanitizeMediationNote('password=secret123').safe).toBe(false);

    const state = createSessionState(level1);
    const rejected = updateAgreementNote(state, 'My Aadhaar 5544 3322 1100');
    expect(rejected.accepted).toBe(false);
    expect(rejected.blockedReason).toContain('12-digit');

    const accepted = updateAgreementNote(state, 'Use shaded veranda chairs at 6:30 AM.');
    expect(accepted.accepted).toBe(true);
    expect(accepted.state.agreementNote).toBe('Use shaded veranda chairs at 6:30 AM.');
  });

  it('migrates legacy versioned progress payloads safely and rejects mismatched scenario IDs', () => {
    expect(migrateProgressPayload({ scenarioId: 'other-id' }, level1)).toBeNull();
    expect(migrateProgressPayload(null, level1)).toBeNull();

    const legacy = {
      schemaVersion: '0.9.0',
      scenarioId: level1.id,
      currentStageId: 'stage-2-turn-taking',
      visitedStageIds: ['stage-1-ground-rules', 'invalid-stage', 'stage-2-turn-taking'],
      confirmedGroundRuleIds: ['gr-one-speaker', 'unknown-rule'],
      reflectionNote: 'Legacy note retained safely',
      turnIndex: 5,
    };

    const migrated = migrateProgressPayload(legacy, level1);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.currentStageId).toBe('stage-2-turn-taking');
    expect(migrated.visitedStageIds).toEqual(['stage-1-ground-rules', 'stage-2-turn-taking']);
    expect(migrated.confirmedGroundRuleIds).toEqual(['gr-one-speaker']);
    expect(migrated.agreementNote).toBe('Legacy note retained safely');
    expect(migrated.turnIndex).toBe(2); // 5 % 3 parties
  });
});

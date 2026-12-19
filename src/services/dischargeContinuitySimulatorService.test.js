import { describe, it, expect } from 'vitest';
import {
  GAME_MODES,
  NON_CLINICAL_BOUNDARY_NOTICE,
  NON_DETERMINATION_NOTICE,
  advanceStage,
  applyBranchDecision,
  computeProgressMetrics,
  createSessionState,
  detectProhibitedPersonalInput,
  findScenario,
  getStageByIndex,
  inspectSourceHealth,
  loadScenarios,
  restartSession,
  revealHint,
  scoreAuditStage,
  setAuditAnswer,
  setGameMode,
  submitAuditStage,
  summarizeSourceHealth,
  updateReflectionNote,
  validateScenarioSchema,
} from './dischargeContinuitySimulatorService.js';

describe('dischargeContinuitySimulatorService', () => {
  const scenarios = loadScenarios();
  const foundational = findScenario('kaveri-ward-transit-handoff', scenarios);

  it('exposes explicit non-clinical and non-determination policy notices', () => {
    expect(NON_CLINICAL_BOUNDARY_NOTICE).toMatch(/NOT clinical or medical advice/i);
    expect(NON_DETERMINATION_NOTICE).toMatch(/never a legal determination/i);
  });

  it('evaluates deterministic Stage 1 coordination audit scoring and explanations', () => {
    const auditStage = getStageByIndex(foundational, 0);
    let session = createSessionState(foundational);

    auditStage.items.forEach((item) => {
      session = setAuditAnswer(session, item.id, item.recommendedTarget);
    });

    const preview = scoreAuditStage(auditStage, session.auditAnswers);
    expect(preview.complete).toBe(true);
    expect(preview.matchedCount).toBe(auditStage.items.length);

    session = submitAuditStage(foundational, session);
    expect(session.auditSubmitted).toBe(true);
    expect(session.auditResult.perItem.every((r) => r.sourceIds.length > 0)).toBe(true);
  });

  it('blocks advancing stages prematurely and unlocks stages deterministically', () => {
    let session = createSessionState(foundational);
    const blockedAdvance = advanceStage(foundational, session, 1);
    expect(blockedAdvance.stageIndex).toBe(0);

    const auditStage = getStageByIndex(foundational, 0);
    auditStage.items.forEach((item) => {
      session = setAuditAnswer(session, item.id, item.recommendedTarget);
    });
    session = submitAuditStage(foundational, session);
    session = advanceStage(foundational, session, 1);
    expect(session.stageIndex).toBe(1);
  });

  it('executes both direct and recovery branching paths with rule citations', () => {
    let direct = createSessionState(foundational);
    const auditStage = getStageByIndex(foundational, 0);
    auditStage.items.forEach((item) => {
      direct = setAuditAnswer(direct, item.id, item.recommendedTarget);
    });
    direct = submitAuditStage(foundational, direct);
    direct = advanceStage(foundational, direct, 1);

    // Direct constructive path: interim slip -> verified accessible handoff
    direct = applyBranchDecision(foundational, direct, 'opt-interim-slip');
    expect(direct.currentBranchNodeId).toBe('node-transport-bay');
    expect(direct.branchCompleted).toBe(false);

    direct = applyBranchDecision(foundational, direct, 'opt-verified-accessible-handoff');
    expect(direct.branchCompleted).toBe(true);
    expect(direct.completed).toBe(true);
    expect(direct.stageIndex).toBe(2);

    const directMetrics = computeProgressMetrics(foundational, direct);
    expect(directMetrics.overallReadiness).toBeGreaterThanOrEqual(80);
    expect(directMetrics.readinessBand).toBe('Coordinated Civic Handoff');
    expect(directMetrics.citationsCount).toBeGreaterThanOrEqual(3);

    // Recovery branch path: leave empty -> recover ward slip -> unverified shuttle
    let recovery = createSessionState(foundational);
    auditStage.items.forEach((item) => {
      recovery = setAuditAnswer(recovery, item.id, item.recommendedTarget);
    });
    recovery = submitAuditStage(foundational, recovery);
    recovery = advanceStage(foundational, recovery, 1);
    recovery = applyBranchDecision(foundational, recovery, 'opt-leave-empty');
    expect(recovery.currentBranchNodeId).toBe('node-missing-paper-recovery');
    recovery = applyBranchDecision(foundational, recovery, 'opt-recover-ward-slip');
    expect(recovery.currentBranchNodeId).toBe('node-transport-bay');
    recovery = applyBranchDecision(foundational, recovery, 'opt-unverified-shuttle-only');
    expect(recovery.completed).toBe(true);
    expect(recovery.branchHistory.length).toBe(3);
  });

  it('tracks untimed hints, mode switching, and restart cleanly', () => {
    let session = createSessionState(foundational);
    session = setGameMode(session, GAME_MODES.PRACTICE);
    expect(session.mode).toBe(GAME_MODES.PRACTICE);

    session = revealHint(session, 'stage-audit-hint');
    const metrics = computeProgressMetrics(foundational, session);
    expect(metrics.hintsUsedCount).toBe(1);

    const restarted = restartSession(foundational, session);
    expect(restarted.stageIndex).toBe(0);
    expect(restarted.mode).toBe(GAME_MODES.PRACTICE);
    expect(restarted.branchHistory).toEqual([]);
  });

  it('blocks real Aadhaar, ABHA, OTP, PAN, and bank/UPI data in reflection notes', () => {
    expect(detectProhibitedPersonalInput('5544 3322 1100').blocked).toBe(true);
    expect(detectProhibitedPersonalInput('12-3456-7890-1234').blocked).toBe(true);
    expect(detectProhibitedPersonalInput('OTP 482910').blocked).toBe(true);
    expect(detectProhibitedPersonalInput('ABCDE1234F').blocked).toBe(true);
    expect(detectProhibitedPersonalInput('user@oksbi').blocked).toBe(true);

    let session = createSessionState(foundational);
    session = updateReflectionNote(session, 'My Aadhaar is 5544 3322 1100');
    expect(session.reflectionNote).toBe('');
    expect(session.reflectionError).toMatch(/Blocked sensitive input/i);

    session = updateReflectionNote(session, 'Collect signed interim note at Ward B counter.');
    expect(session.reflectionError).toBe('');
    expect(session.reflectionNote).toContain('Ward B');
  });

  it('detects stale and unverified sources accurately', () => {
    const stale = inspectSourceHealth(
      {
        id: 'old-verified',
        title: 'Older Circular',
        jurisdiction: 'National',
        sourceVersion: 'v1',
        effectiveDate: '2025-01-01',
        lastVerified: '2026-06-01',
        verificationStatus: 'verified',
      },
      '2026-12-17'
    );
    expect(stale.isStale).toBe(true);
    expect(stale.isUnverified).toBe(false);
    expect(stale.warningLabel).toMatch(/Stale Verification/i);

    const summary = summarizeSourceHealth(foundational, '2026-12-17');
    expect(summary.unverifiedCount).toBe(1);
    expect(summary.hasWarnings).toBe(true);
  });

  it('rejects malformed scenario schemas', () => {
    const invalid = validateScenarioSchema({ slug: 'bad', fictional: false });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);
  });
});

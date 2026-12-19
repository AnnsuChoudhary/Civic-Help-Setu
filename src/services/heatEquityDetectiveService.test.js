import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  computeAggregationBlindSpots,
  computeOutcomeScore,
  createSessionState,
  evaluateOutreachPlan,
  findScenario,
  GAME_MODES,
  isReferenceStale,
  migrateProgressPayload,
  revealHint,
  sanitizeInvestigatorNote,
  SCHEMA_VERSION,
  setActiveSpatialLayer,
  setGameMode,
  summarizeSourceHealth,
  toggleLimitationItem,
  toggleOutreachZoneSelection,
  toggleZoneInspection,
  updateInvestigatorNote,
  validateScenario,
} from './heatEquityDetectiveService';

describe('heatEquityDetectiveService', () => {
  const suryapur = findScenario('suryapur-canopy-dilution');

  it('computes deterministic ward aggregate vs micro-zone blind spots', () => {
    const analysis = computeAggregationBlindSpots(suryapur);
    expect(analysis.wardAggregate.surfaceTempC).toBe(41.2);
    expect(analysis.wardAggregate.treeCanopyPct).toBe(16.8);

    const zC1 = analysis.zones.find((z) => z.id === 'Z-C1');
    const zA1 = analysis.zones.find((z) => z.id === 'Z-A1');
    expect(zC1.isBlindSpot).toBe(true);
    expect(zC1.estimatedMissingResidents).toBe(1248);
    expect(zC1.tempGapC).toBeGreaterThan(5);
    expect(zA1.isBlindSpot).toBe(false);
  });

  it('evaluates outreach zone selections deterministically within budget', () => {
    const strongPlan = evaluateOutreachPlan(suryapur, ['Z-C1', 'Z-C2']);
    expect(strongPlan.coveredMissingResidents).toBe(1930);
    expect(strongPlan.equityReachLabel).toBe('Strong Equity Coverage');
    expect(strongPlan.bonusPoints).toBe(25);

    const weakPlan = evaluateOutreachPlan(suryapur, ['Z-A1', 'Z-A2']);
    expect(weakPlan.equityReachLabel).toBe('Low Equity Coverage');
    expect(weakPlan.bonusPoints).toBe(0);
  });

  it('branches deterministically to remedial check on non-optimal stage 1 answer and completes full path', () => {
    let session = createSessionState(suryapur, GAME_MODES.PRACTICE);
    expect(session.currentStageId).toBe('stage-1-spatial-audit');

    session = toggleZoneInspection(session, 'Z-C1');
    session = setActiveSpatialLayer(session, 'canopy');
    expect(session.inspectedZoneIds).toEqual(['Z-C1']);
    expect(session.activeLayer).toBe('canopy');

    session = revealHint(session, suryapur, 'stage-1-spatial-audit');
    expect(session.hintsRevealed['stage-1-spatial-audit']).toBe(1);

    // Choose non-optimal option -> routes to remedial branch
    session = applyStageDecision(session, suryapur, 'stage-1-spatial-audit', 'opt-blame-walk');
    expect(session.pendingNextStageId).toBe('stage-2b-remedial-check');
    session = advanceStage(session, suryapur);
    expect(session.currentStageId).toBe('stage-2b-remedial-check');

    // Complete remedial branch -> routes to stage-2
    session = applyStageDecision(session, suryapur, 'stage-2b-remedial-check', 'opt-remedial-east-cluster');
    session = advanceStage(session, suryapur);
    expect(session.currentStageId).toBe('stage-2-aggregation-diagnosis');

    // Stage 2 -> Stage 3
    session = applyStageDecision(session, suryapur, 'stage-2-aggregation-diagnosis', 'opt-combined-blindspot');
    session = advanceStage(session, suryapur);
    expect(session.currentStageId).toBe('stage-3-outreach-prioritisation');

    // Select 2 outreach zones (rolling cap of 2)
    session = toggleOutreachZoneSelection(session, suryapur, 'Z-A1');
    session = toggleOutreachZoneSelection(session, suryapur, 'Z-C1');
    session = toggleOutreachZoneSelection(session, suryapur, 'Z-C2');
    expect(session.selectedOutreachZoneIds).toEqual(['Z-C1', 'Z-C2']);

    session = applyStageDecision(session, suryapur, 'stage-3-outreach-prioritisation', 'opt-mobile-local-hubs');
    session = advanceStage(session, suryapur);
    expect(session.currentStageId).toBe('stage-4-privacy-guardrail');

    session = applyStageDecision(session, suryapur, 'stage-4-privacy-guardrail', 'opt-grid-k-anon');
    session = advanceStage(session, suryapur);
    expect(session.currentStageId).toBe('stage-5-evidence-limits');

    session = toggleLimitationItem(session, 'stage-5-evidence-limits', 'lim-indoor-heat');
    session = toggleLimitationItem(session, 'stage-5-evidence-limits', 'lim-not-legal');
    session = applyStageDecision(session, suryapur, 'stage-5-evidence-limits', 'opt-complete-audit');
    session = advanceStage(session, suryapur);
    expect(session.completed).toBe(true);

    const outcome = computeOutcomeScore(session, suryapur);
    expect(outcome.equityScore).toBeGreaterThan(100);
    expect(outcome.privacyScore).toBeGreaterThanOrEqual(60);
    expect(outcome.masteryBand).toBe('Strong Equity & Privacy Audit');
  });

  it('sanitizes investigator notes against HTML injection and sensitive ID/credential patterns', () => {
    const htmlNote = sanitizeInvestigatorNote('<script>alert(1)</script> Check eastern shade.');
    expect(htmlNote.redacted).toBe(false);
    expect(htmlNote.text).not.toContain('<');
    expect(htmlNote.text).not.toContain('>');

    const aadhaarNote = sanitizeInvestigatorNote('Resident Aadhaar 1234 5678 9012');
    expect(aadhaarNote.redacted).toBe(true);
    expect(aadhaarNote.text).toBe('');

    let session = createSessionState(suryapur);
    session = updateInvestigatorNote(session, 'otp=998877');
    expect(session.investigatorNote).toBe('');
    expect(session.noteRedactedCount).toBe(1);
  });

  it('switches game mode safely without timers', () => {
    let session = createSessionState(suryapur);
    expect(session.mode).toBe(GAME_MODES.PRACTICE);
    session = setGameMode(session, GAME_MODES.GUIDED_AUDIT);
    expect(session.mode).toBe(GAME_MODES.GUIDED_AUDIT);
  });

  it('detects stale and unverified references accurately', () => {
    const refFresh = {
      verificationStatus: 'verified',
      checkedOn: '2026-11-15',
    };
    const refOld = {
      verificationStatus: 'verified',
      checkedOn: '2025-01-01',
    };
    const refUnverified = {
      verificationStatus: 'unverified',
      checkedOn: '2026-12-01',
    };
    const now = new Date('2026-12-17');
    expect(isReferenceStale(refFresh, now)).toBe(false);
    expect(isReferenceStale(refOld, now)).toBe(true);
    expect(isReferenceStale(refUnverified, now)).toBe(true);

    const health = summarizeSourceHealth(suryapur, now);
    expect(health.staleCount).toBe(1);
    expect(health.verifiedCount).toBe(1);
    expect(health.hasWarnings).toBe(true);
  });

  it('rejects scenarios with legal over-claims or credential prompts during validation', () => {
    const badScenario = structuredClone(suryapur);
    badScenario.summary = 'This tool makes a legally binding determination and asks you to enter your aadhaar.';
    const res = validateScenario(badScenario);
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('handles valid, corrupted, and incompatible saved progress payloads cleanly', () => {
    const validSession = createSessionState(suryapur);
    const ok = migrateProgressPayload(validSession, suryapur);
    expect(ok.status).toBe('ok');

    const badSchema = migrateProgressPayload({ ...validSession, schemaVersion: '9.9.9' }, suryapur);
    expect(badSchema.status).toBe('incompatible');
    expect(badSchema.reason).toContain(SCHEMA_VERSION);

    const corrupted = migrateProgressPayload('not-an-object', suryapur);
    expect(corrupted.status).toBe('corrupted');
  });
});

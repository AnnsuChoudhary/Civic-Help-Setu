import { describe, it, expect } from 'vitest';
import {
  applyStageDecision,
  advanceStage,
  computeMaxPossibleScore,
  computeObservationDiagnostics,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  evaluateHealthClaimGuard,
  evaluateMetadataChecklist,
  findScenario,
  GAME_MODES,
  getOrderedMainStages,
  latestVerified,
  loadScenarios,
  migrateProgressPayload,
  NOT_LIVE_NOTICE,
  revealHint,
  sanitizeFieldNote,
  setGameMode,
  summarizeSourceHealth,
  toggleHealthClaimGuard,
  toggleMetadataChecklistItem,
  updateFieldNote,
  validateScenario,
} from './pollutionEvidenceQuestService.js';

const scenarios = loadScenarios();
const airScenario = findScenario('air-pm25-roadside-calibration', scenarios);
const waterScenario = findScenario('water-turbidity-drain-sampling', scenarios);
const noiseScenario = findScenario('noise-curfew-acoustic-metadata', scenarios);

describe('pollutionEvidenceQuestService (#3574)', () => {
  it('exposes explicit synthetic and non-determination policy notices', () => {
    expect(NOT_LIVE_NOTICE.toLowerCase()).toContain('synthetic');
    expect(NOT_LIVE_NOTICE.toLowerCase()).toContain('otp');
    expect(EDUCATIONAL_DISCLAIMER.toLowerCase()).toContain('legal determination');
    expect(EDUCATIONAL_DISCLAIMER.toLowerCase()).toContain('risk assessment');
  });

  it('computes deterministic observation diagnostics for air, water, and noise datasets', () => {
    const airDiag = computeObservationDiagnostics(airScenario.observations);
    expect(airDiag.rowCount).toBe(4);
    expect(airDiag.peakSensorValue).toBe(245);
    expect(airDiag.peakReferenceValue).toBe(92);
    expect(airDiag.maxDelta).toBe(157);
    expect(airDiag.metadataTotalCount).toBe(6);
    expect(airDiag.metadataMissingCount).toBe(3);
    expect(airDiag.metadataCompletenessPct).toBe(50);
    expect(airDiag.windowCoveragePct).toBe(4.2);
    expect(airDiag.hasCalibrationGap).toBe(true);

    const waterDiag = computeObservationDiagnostics(waterScenario.observations);
    expect(waterDiag.metadataMissingCount).toBe(4);
    expect(waterDiag.metadataCompletenessPct).toBe(33);
    expect(waterDiag.hasCalibrationGap).toBe(true);

    const noiseDiag = computeObservationDiagnostics(noiseScenario.observations);
    expect(noiseDiag.peakSensorValue).toBe(84);
    expect(noiseDiag.hasCalibrationGap).toBe(true);
  });

  it('supports deterministic branching path through calibration_recheck and normal path to debrief', () => {
    let session = createSessionState(airScenario, GAME_MODES.PRACTICE);
    expect(session.currentStageId).toBe('calibration_audit');
    expect(session.maxPossibleScore).toBe(100);
    expect(computeMaxPossibleScore(airScenario)).toBe(100);

    // Take secondary branch option -> goes to calibration_recheck
    session = applyStageDecision(airScenario, session, 'calibration_audit', 'cal-opt-verify-only-zero');
    expect(session.decisions.calibration_audit.nextStageId).toBe('calibration_recheck');
    session = advanceStage(airScenario, session);
    expect(session.currentStageId).toBe('calibration_recheck');
    expect(session.visitedStageIds).toContain('calibration_recheck');

    // Complete calibration_recheck -> merges back to sampling_bias_audit
    session = applyStageDecision(airScenario, session, 'calibration_recheck', 'recheck-rh-curve');
    session = advanceStage(airScenario, session);
    expect(session.currentStageId).toBe('sampling_bias_audit');

    // Complete remaining stages cleanly
    session = applyStageDecision(airScenario, session, 'sampling_bias_audit', 'bias-both-plume-window');
    session = advanceStage(airScenario, session);
    expect(session.currentStageId).toBe('metadata_checklist');

    session = applyStageDecision(airScenario, session, 'metadata_checklist', 'meta-attach-gaps');
    session = advanceStage(airScenario, session);
    expect(session.currentStageId).toBe('responsible_reporting');

    session = applyStageDecision(airScenario, session, 'responsible_reporting', 'rep-evidence-bounded');
    session = advanceStage(airScenario, session);
    expect(session.completed).toBe(true);
    expect(session.currentStageId).toBe('debrief');
    expect(session.score).toBe(18 + 12 + 30 + 20 + 20);
  });

  it('supports progressive hints without score penalty and mode switching', () => {
    let session = createSessionState(waterScenario);
    expect(session.mode).toBe(GAME_MODES.PRACTICE);
    session = setGameMode(session, GAME_MODES.GUIDED_REVIEW);
    expect(session.mode).toBe(GAME_MODES.GUIDED_REVIEW);

    session = revealHint(waterScenario, session, 'calibration_audit');
    expect(session.hintsRevealed.calibration_audit).toBe(1);
    session = revealHint(waterScenario, session, 'calibration_audit');
    // Only 1 hint exists on water stage 1, so capped cleanly
    expect(session.hintsRevealed.calibration_audit).toBe(1);
    expect(session.score).toBe(0);
  });

  it('evaluates metadata checklist and health-claim guard deterministically', () => {
    let session = createSessionState(airScenario);
    const metaStage = getOrderedMainStages(airScenario).find((s) => s.id === 'metadata_checklist');
    session = toggleMetadataChecklistItem(session, 'metadata_checklist', 'co_location_date');
    session = toggleMetadataChecklistItem(session, 'metadata_checklist', 'inlet_height_distance');
    session = toggleMetadataChecklistItem(session, 'metadata_checklist', 'wind_direction');

    const metaEval = evaluateMetadataChecklist(
      metaStage,
      session.metadataSelections.metadata_checklist
    );
    expect(metaEval.allMissingIdentified).toBe(true);
    expect(metaEval.caughtCount).toBe(3);

    const repStage = getOrderedMainStages(airScenario).find((s) => s.id === 'responsible_reporting');
    session = toggleHealthClaimGuard(session, 'responsible_reporting', 'hc-2');
    const guardEval = evaluateHealthClaimGuard(
      repStage,
      session.healthGuardFlags.responsible_reporting
    );
    expect(guardEval.allUnsupportedCaught).toBe(true);
    expect(guardEval.overFlaggedCount).toBe(0);
  });

  it('sanitizes field notes and blocks Aadhaar, PAN, JWT, and OTP/credential patterns', () => {
    expect(sanitizeFieldNote('<b>Check wind</b> at 07:00').value).toBe('bCheck wind/b at 07:00'.replace('/b', '/b'));
    expect(sanitizeFieldNote('Check <script>alert(1)</script>').value).not.toContain('<');

    expect(sanitizeFieldNote('My Aadhaar 1234 5678 9012').blocked).toBe(true);
    expect(sanitizeFieldNote('PAN ABCDE1234F').blocked).toBe(true);
    expect(sanitizeFieldNote('otp=994422').blocked).toBe(true);
    expect(sanitizeFieldNote('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig').blocked).toBe(true);

    let session = createSessionState(airScenario);
    session = updateFieldNote(session, 'Clean note about fog');
    expect(session.fieldNote).toBe('Clean note about fog');
    expect(session.fieldNoteWarning).toBeNull();

    session = updateFieldNote(session, 'My Aadhaar is 1234 5678 9012');
    expect(session.fieldNote).toBe('Clean note about fog');
    expect(session.fieldNoteWarning).toContain('Sensitive pattern detected');
  });

  it('detects stale and unverified sources and resolves latest verified date', () => {
    const health = summarizeSourceHealth(airScenario.officialReferences, '2026-04-01');
    expect(health.verifiedCount).toBe(1);
    expect(health.staleCount).toBe(1);
    expect(health.unverifiedCount).toBe(1);
    expect(health.hasStaleWarning).toBe(true);
    expect(health.hasUnverifiedWarning).toBe(true);
    expect(latestVerified(airScenario)).toBe('2026-03-01');
  });

  it('migrates valid saved snapshots and rejects mismatched or invalid schemas', () => {
    let session = createSessionState(noiseScenario);
    session = applyStageDecision(noiseScenario, session, 'calibration_audit', 'noi-cal-flag-app');
    session = advanceStage(noiseScenario, session);

    const migrated = migrateProgressPayload(session, noiseScenario);
    expect(migrated.status).toBe('ready');
    expect(migrated.session.currentStageId).toBe('sampling_bias_audit');
    expect(migrated.session.score).toBe(30);

    const mismatched = migrateProgressPayload(session, airScenario);
    expect(mismatched.status).toBe('corrupted');

    const badValidation = validateScenario({ slug: 'broken' });
    expect(badValidation.valid).toBe(false);
    expect(badValidation.errors.length).toBeGreaterThan(0);
  });
});

import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  computeLinkageDiagnostics,
  computeMaxPossibleScore,
  createSessionState,
  evaluateCorroborationStage,
  evaluateRecordPairLink,
  findScenario,
  GAME_MODES,
  getOrderedMainStages,
  goToPreviousStage,
  latestVerified,
  loadScenarios,
  migrateProgressPayload,
  revealHint,
  sanitizeFieldNote,
  SCHEMA_VERSION,
  setComparedRecords,
  setGameMode,
  summarizeSourceHealth,
  toggleChecklistItem,
  toggleUnsafeGuardFlag,
  updateFieldNote,
  validateScenario,
} from './publicAssetMysteryService.js';

describe('publicAssetMysteryService (#3573)', () => {
  const scenarios = loadScenarios();
  const level1 = findScenario('ward-community-hall-deed-split', scenarios);
  const level3 = findScenario('heritage-market-easement-conflict', scenarios);

  it('computes deterministic linkage diagnostics across records and fields', () => {
    const diag1 = computeLinkageDiagnostics(level1);
    expect(diag1.recordCount).toBe(4);
    expect(diag1.verifiedCount).toBe(2);
    expect(diag1.staleCount).toBe(1);
    expect(diag1.unverifiedCount).toBe(1);
    expect(diag1.conflictCount).toBe(1);
    expect(diag1.missingProvenanceCount).toBe(1);
    expect(diag1.uncertaintyLevel).toBe('high');
    expect(diag1.matchConfidencePct).toBeGreaterThan(0);
    expect(diag1.matchConfidencePct).toBeLessThan(100);

    const emptyDiag = computeLinkageDiagnostics({ records: [], linkageFields: [] });
    expect(emptyDiag.uncertaintyLevel).toBe('high');
    expect(emptyDiag.matchConfidencePct).toBe(0);
  });

  it('evaluates pairwise record linkage deterministically', () => {
    const deed = level1.records[0];
    const building = level1.records[1];
    const handover = level1.records[2];

    const pairDeedBuilding = evaluateRecordPairLink(deed, building);
    expect(pairDeedBuilding.areaDeltaSqM).toBe(280);
    expect(pairDeedBuilding.status).toBe('conflict_or_uncertain');

    const pairDeedHandover = evaluateRecordPairLink(deed, handover);
    expect(pairDeedHandover.status).toBe('conflict_or_uncertain');

    const missingPair = evaluateRecordPairLink(deed, null);
    expect(missingPair.status).toBe('insufficient');
  });

  it('supports branching remediation, backtracking, hints, checklist bonuses, and scoring', () => {
    let session = createSessionState(level1, GAME_MODES.PRACTICE);
    expect(session.currentStageId).toBe('stage-l1-linkage');
    expect(computeMaxPossibleScore(level1)).toBe(135);

    // Reveal hints progressively without exceeding available hints
    session = revealHint(level1, session, 'stage-l1-linkage');
    session = revealHint(level1, session, 'stage-l1-linkage');
    session = revealHint(level1, session, 'stage-l1-linkage');
    session = revealHint(level1, session, 'stage-l1-linkage');
    expect(session.hintsRevealed['stage-l1-linkage']).toBe(3);

    // Choose suboptimal option -> branches to remediation stage
    session = applyStageDecision(level1, session, 'stage-l1-linkage', 'l1-s1-opt-a');
    expect(session.score).toBe(5);
    session = advanceStage(level1, session, 'stage-l1-linkage');
    expect(session.currentStageId).toBe('stage-l1-remediate-id');

    // Backtrack to Stage 1 and switch to optimal path
    session = goToPreviousStage(session);
    expect(session.currentStageId).toBe('stage-l1-linkage');
    session = applyStageDecision(level1, session, 'stage-l1-linkage', 'l1-s1-opt-b');
    expect(session.score).toBe(30);
    session = advanceStage(level1, session, 'stage-l1-linkage');
    expect(session.currentStageId).toBe('stage-l1-provenance');

    // Complete Stage 2
    session = applyStageDecision(level1, session, 'stage-l1-provenance', 'l1-s2-opt-b');
    session = advanceStage(level1, session, 'stage-l1-provenance');
    expect(session.currentStageId).toBe('stage-l1-corroboration');

    // Stage 3 checklist + unsafe guard evaluation
    const stage3 = level1.stages.find((s) => s.id === 'stage-l1-corroboration');
    session = toggleChecklistItem(session, 'stage-l1-corroboration', 'l1-chk-survey');
    session = toggleChecklistItem(session, 'stage-l1-corroboration', 'l1-chk-countersign');
    session = toggleChecklistItem(session, 'stage-l1-corroboration', 'l1-chk-ledger-audit');
    session = toggleUnsafeGuardFlag(session, 'stage-l1-corroboration', 'l1-guard-aadhaar');
    session = toggleUnsafeGuardFlag(session, 'stage-l1-corroboration', 'l1-guard-hearsay');

    const eval3 = evaluateCorroborationStage(
      stage3,
      session.checklistSelections['stage-l1-corroboration'],
      session.unsafeGuardFlags['stage-l1-corroboration']
    );
    expect(eval3.allComplete).toBe(true);
    expect(eval3.bonusPoints).toBe(25);

    session = applyStageDecision(level1, session, 'stage-l1-corroboration', 'l1-s3-opt-continue');
    expect(session.score).toBe(30 + 30 + 20 + 25);
    session = advanceStage(level1, session, 'stage-l1-corroboration');
    expect(session.currentStageId).toBe('stage-l1-referral');

    // Stage 4 -> debrief
    session = applyStageDecision(level1, session, 'stage-l1-referral', 'l1-s4-opt-a');
    session = advanceStage(level1, session, 'stage-l1-referral');
    expect(session.completed).toBe(true);
    expect(session.currentStageId).toBe('debrief');
    expect(session.score).toBe(135);
  });

  it('blocks PII, OTPs, PAN, Aadhaar, and tokens in scratchpad field notes', () => {
    expect(sanitizeFieldNote('Check Plot 204/A <script>').value).toBe('Check Plot 204/A script');
    expect(sanitizeFieldNote('Resident Aadhaar 1234 5678 9012').blocked).toBe(true);
    expect(sanitizeFieldNote('PAN ABCDE1234F').blocked).toBe(true);
    expect(sanitizeFieldNote('otp: 482910').blocked).toBe(true);
    expect(sanitizeFieldNote('upi: test@bank').blocked).toBe(true);

    let session = createSessionState(level3);
    session = updateFieldNote(session, 'otp: 998877');
    expect(session.fieldNote).toBe('');
    expect(session.fieldNoteWarning).toContain('Sensitive pattern detected');

    session = updateFieldNote(session, 'Confirm 1985 drain setback width');
    expect(session.fieldNote).toBe('Confirm 1985 drain setback width');
    expect(session.fieldNoteWarning).toBeNull();
  });

  it('flags stale references (>365 days) and unverified content accurately', () => {
    const health = summarizeSourceHealth(level3.officialReferences, '2026-12-17');
    expect(health.verifiedCount).toBe(1);
    expect(health.staleCount).toBe(1);
    expect(health.unverifiedCount).toBe(1);
    expect(health.hasStaleWarning).toBe(true);
    expect(health.hasUnverifiedWarning).toBe(true);
    expect(latestVerified(level3)).toBe('2026-11-25');

    // Aged verified reference (>365 days) becomes stale automatically
    const agedHealth = summarizeSourceHealth(
      [
        {
          id: 'aged',
          verificationStatus: 'verified',
          checkedOn: '2024-01-01',
        },
      ],
      '2026-12-17'
    );
    expect(agedHealth.items[0].effectiveStatus).toBe('stale');
  });

  it('validates scenario contracts and rejects malformed payloads', () => {
    const bad = validateScenario({ slug: 'broken', domain: 'unknown' });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(3);

    expect(getOrderedMainStages(level1)).toHaveLength(4);
  });

  it('migrates valid snapshots and rejects mismatched or incompatible schemas', () => {
    let session = createSessionState(level1, GAME_MODES.PRACTICE);
    session = setGameMode(session, GAME_MODES.GUIDED_REVIEW);
    session = setComparedRecords(session, ['rec-l1-deed', 'rec-l1-maintenance']);
    session = applyStageDecision(level1, session, 'stage-l1-linkage', 'l1-s1-opt-b');

    const ok = migrateProgressPayload(session, level1);
    expect(ok.status).toBe('ready');
    expect(ok.session.score).toBe(30);
    expect(ok.session.comparedRecordIds).toEqual(['rec-l1-deed', 'rec-l1-maintenance']);

    const mismatch = migrateProgressPayload({ scenarioSlug: 'other-slug', schemaVersion: SCHEMA_VERSION }, level1);
    expect(mismatch.status).toBe('mismatch');

    const oldSchema = migrateProgressPayload({ scenarioSlug: level1.slug, schemaVersion: '0.1.0' }, level1);
    expect(oldSchema.status).toBe('incompatible');
  });
});

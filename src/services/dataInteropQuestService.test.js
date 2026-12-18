import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyRecordMatch,
  applySchemaMapping,
  applyStageDecision,
  computeMaxPossibleScore,
  createSessionState,
  DATA_VERSION,
  DISTINCT_NO_MATCH_ID,
  EDUCATIONAL_DISCLAIMER,
  evaluateRecordMatches,
  evaluateSchemaMappings,
  findScenario,
  GAME_MODES,
  loadScenarios,
  migrateProgressPayload,
  NOT_LIVE_NOTICE,
  revealHint,
  sanitizePracticeNote,
  SCHEMA_VERSION,
  setGameMode,
  summarizeSourceHealth,
  updatePracticeNote,
  validateScenario,
} from './dataInteropQuestService.js';

describe('dataInteropQuestService (#3563)', () => {
  const scenarios = loadScenarios();
  const assetScenario = findScenario('asset-drainage-culvert-sync', scenarios);
  const projectScenario = findScenario('project-school-solar-convergence', scenarios);
  const serviceScenario = findScenario('service-request-water-grievance-dedup', scenarios);

  it('exposes non-determination disclaimer and synthetic-only notice', () => {
    expect(NOT_LIVE_NOTICE).toMatch(/Aadhaar/i);
    expect(NOT_LIVE_NOTICE).toMatch(/synthetic/i);
    expect(EDUCATIONAL_DISCLAIMER).toMatch(/Never infer citizen eligibility, credibility, legal outcomes/i);
  });

  it('evaluates record matching and schema mapping deterministically with reasoning and citations', () => {
    let session = createSessionState(assetScenario, GAME_MODES.PRACTICE);
    expect(session.score).toBe(0);
    expect(session.maxPossibleScore).toBe(computeMaxPossibleScore(assetScenario));

    session = applyRecordMatch(assetScenario, session, 'AST-W04-CLV-019', 'GIS-CLV-4019-N');
    session = applyRecordMatch(assetScenario, session, 'AST-W04-CLV-027', 'GIS-CLV-4027-OLD');
    session = applyRecordMatch(assetScenario, session, 'AST-W04-CLV-031', DISTINCT_NO_MATCH_ID);

    const matchResult = evaluateRecordMatches(assetScenario, session.matchSelections);
    expect(matchResult.allAnswered).toBe(true);
    expect(matchResult.allCorrect).toBe(true);
    expect(matchResult.earnedPoints).toBe(60);
    matchResult.items.forEach((item) => {
      expect(item.explanation).toBeTruthy();
      expect(item.citation).toBeTruthy();
    });

    session = applySchemaMapping(assetScenario, session, 'map_ward', 'canonical_ward_code');
    session = applySchemaMapping(assetScenario, session, 'map_width', 'canonical_span_meters');

    const schemaResult = evaluateSchemaMappings(assetScenario, session.schemaSelections);
    expect(schemaResult.allCorrect).toBe(true);
    expect(schemaResult.earnedPoints).toBe(20);
    expect(session.score).toBe(80);
  });

  it('supports deterministic branching into remediation stages and back to main track', () => {
    let session = createSessionState(assetScenario);
    expect(session.currentStageId).toBe('stage_match_assets');

    // Suboptimal decision triggers branch-only recovery stage
    session = applyStageDecision(
      assetScenario,
      session,
      'stage_match_assets',
      'opt_width_ward_only'
    );
    expect(session.decisions.stage_match_assets.isOptimal).toBe(false);
    expect(session.decisions.stage_match_assets.points).toBe(5);

    session = advanceStage(assetScenario, session);
    expect(session.currentStageId).toBe('stage_branch_false_merge');
    expect(session.completed).toBe(false);

    // Recover cleanly on branch stage
    session = applyStageDecision(
      assetScenario,
      session,
      'stage_branch_false_merge',
      'opt_split_audit_log'
    );
    session = advanceStage(assetScenario, session);
    expect(session.currentStageId).toBe('stage_provenance_resolution');

    session = applyStageDecision(
      assetScenario,
      session,
      'stage_provenance_resolution',
      'opt_custodian_provenance_merge'
    );
    session = advanceStage(assetScenario, session);
    expect(session.completed).toBe(true);
    expect(session.currentStageId).toBe('debrief');
  });

  it('supports progressive untimed hints without score penalty and mode switching', () => {
    let session = createSessionState(serviceScenario, GAME_MODES.PRACTICE);
    expect(session.mode).toBe(GAME_MODES.PRACTICE);

    session = revealHint(serviceScenario, session, 'stage_ticket_dedup');
    expect(session.hintsRevealed.stage_ticket_dedup).toBe(1);
    expect(session.score).toBe(0);

    session = revealHint(serviceScenario, session, 'stage_ticket_dedup');
    session = revealHint(serviceScenario, session, 'stage_ticket_dedup');
    // Clamps to available hints length
    expect(session.hintsRevealed.stage_ticket_dedup).toBe(2);

    session = setGameMode(session, GAME_MODES.GUIDED_REVIEW);
    expect(session.mode).toBe(GAME_MODES.GUIDED_REVIEW);
  });

  it('blocks sensitive PII, Aadhaar, bank IFSC, OTPs, and JWTs in practice notes', () => {
    expect(sanitizePracticeNote('1234 5678 9012').blocked).toBe(true);
    expect(sanitizePracticeNote('IFSC: HDFC0001234').blocked).toBe(true);
    expect(sanitizePracticeNote('otp=994120').blocked).toBe(true);
    expect(sanitizePracticeNote('ABCDE1234F').blocked).toBe(true);

    const safe = sanitizePracticeNote('<script>Verify VLV-SN-14</script>');
    expect(safe.blocked).toBe(false);
    expect(safe.value).toBe('scriptVerify VLV-SN-14/script');

    let session = createSessionState(serviceScenario);
    session = updatePracticeNote(session, 'Check valve VLV-SN-14');
    expect(session.practiceNote).toBe('Check valve VLV-SN-14');
    expect(session.practiceNoteWarning).toBeNull();

    session = updatePracticeNote(session, 'Aadhaar 4433 2211 0099');
    expect(session.practiceNote).toBe('Check valve VLV-SN-14');
    expect(session.practiceNoteWarning).toMatch(/Sensitive identifier/i);
  });

  it('validates scenario contracts and rejects malformed schemas', () => {
    const broken = {
      ...assetScenario,
      domain: 'unknown_domain',
      effectiveDate: '18-12-2026',
      datasetView: {
        ...assetScenario.datasetView,
        matchTargets: [
          {
            leftId: 'NON_EXISTENT',
            expectedRightId: 'BAD_RIGHT',
            explanation: '',
            citation: '',
          },
        ],
      },
    };
    const res = validateScenario(broken);
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('migrates legacy 0.9.0 snapshots, flags dataVersion upgrades, and recomputes deterministic score', () => {
    const legacySnapshot = {
      schemaVersion: '0.9.0',
      dataVersion: '2026.01.0',
      scenarioSlug: projectScenario.slug,
      mode: 'practice',
      currentStageId: 'stage_unverified_sheet_check',
      selectedMatches: {
        'PRJ-DWP-2025-114': 'ETSL-SAN-09A',
      },
      selectedMappings: {
        map_budget_lakhs: 'canonical_amount_inr',
      },
      stageDecisions: {
        stage_project_matching: {
          optionId: 'opt_parent_phase_model',
          points: 9999, // tampered score must be ignored
        },
      },
      fieldNote: 'Legacy note <b>ok</b>',
    };

    const migrated = migrateProgressPayload(legacySnapshot, projectScenario);
    expect(migrated.status).toBe('ready');
    expect(migrated.migratedFromVersion).toBe('0.9.0');
    expect(migrated.dataVersionChanged).toBe(true);
    expect(migrated.session.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.session.dataVersion).toBe(DATA_VERSION);
    expect(migrated.session.matchSelections['PRJ-DWP-2025-114']).toBe('ETSL-SAN-09A');
    expect(migrated.session.schemaSelections.map_budget_lakhs).toBe('canonical_amount_inr');
    // 20 (match) + 10 (schema) + 20 (stage) = 50 (tampered 9999 rejected)
    expect(migrated.session.score).toBe(50);
    expect(migrated.session.practiceNote).toBe('Legacy note bok/b');

    const corrupted = migrateProgressPayload({ scenarioSlug: 'wrong-slug' }, projectScenario);
    expect(corrupted.status).toBe('corrupted');
  });

  it('detects verified, aged stale (>365 days), and unverified sources cleanly', () => {
    const health = summarizeSourceHealth(
      [
        ...assetScenario.officialReferences,
        ...projectScenario.officialReferences.filter((r) => r.verificationStatus === 'unverified'),
      ],
      '2026-12-18'
    );
    expect(health.verifiedCount).toBe(1);
    expect(health.staleCount).toBe(1);
    expect(health.unverifiedCount).toBe(1);
    expect(health.hasStaleWarning).toBe(true);
    expect(health.hasUnverifiedWarning).toBe(true);

    // Also test age-based staleness for an older verified date
    const agedHealth = summarizeSourceHealth(
      [
        {
          id: 'old_ref',
          title: 'Older Verified Doc',
          jurisdiction: 'Test',
          sourceVersion: 'v1',
          effectiveDate: '2024-01-01',
          checkedOn: '2024-02-01',
          verificationStatus: 'verified',
        },
      ],
      '2026-12-18'
    );
    expect(agedHealth.items[0].effectiveStatus).toBe('stale');
    expect(agedHealth.hasStaleWarning).toBe(true);
  });
});

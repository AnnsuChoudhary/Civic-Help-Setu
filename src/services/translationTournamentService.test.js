import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  buildHumanReviewSubmission,
  computeClauseDiagnostics,
  computeMaxPossibleScore,
  createSessionState,
  evaluateClausePair,
  evaluateCorrectionStage,
  findScenario,
  GAME_MODES,
  getNonCompetitiveTier,
  getOrderedMainStages,
  goToPreviousStage,
  latestVerified,
  loadScenarios,
  migrateProgressPayload,
  revealHint,
  sanitizeReviewerNote,
  selectClauseCorrection,
  setGameMode,
  summarizeSourceHealth,
  toggleChecklistItem,
  toggleClauseInspection,
  toggleUnsafeShortcutFlag,
  updateReviewerNote,
  validateScenario,
} from './translationTournamentService.js';

const scenarios = loadScenarios();
const showCause = findScenario('show-cause-hearing-translation', scenarios);

describe('translationTournamentService', () => {
  it('evaluates clause pairs and computes deterministic notice diagnostics', () => {
    const diag = computeClauseDiagnostics(showCause);
    expect(diag).toEqual({
      totalClauses: 3,
      criticalInversionCount: 1,
      highAmbiguityCount: 1,
      accurateCount: 1,
      unverifiedCount: 2,
      correctableClauseCount: 2,
      meaningPreservationPct: 33,
      publicationSafe: false,
    });

    const clause1Eval = evaluateClausePair(showCause.clausePairs[0]);
    expect(clause1Eval.isHazardous).toBe(true);
    expect(clause1Eval.hasCorrectionChoices).toBe(true);
    expect(clause1Eval.needsHumanReview).toBe(true);

    const emptyDiag = computeClauseDiagnostics({ clausePairs: [] });
    expect(emptyDiag.totalClauses).toBe(0);
    expect(emptyDiag.meaningPreservationPct).toBe(0);
  });

  it('supports branching remediation, back navigation, hints, and mode switching', () => {
    let session = createSessionState(showCause, GAME_MODES.PRACTICE);
    expect(session.currentStageId).toBe('stage-clause-audit');
    expect(session.maxScore).toBe(computeMaxPossibleScore(showCause));

    session = setGameMode(session, GAME_MODES.GUIDED_REVIEW);
    expect(session.mode).toBe(GAME_MODES.GUIDED_REVIEW);

    session = revealHint(session, showCause, 'stage-clause-audit');
    expect(session.hintsRevealed['stage-clause-audit']).toBe(1);
    session = revealHint(session, showCause, 'stage-clause-audit');
    expect(session.hintsRevealed['stage-clause-audit']).toBe(2);

    session = toggleClauseInspection(session, 'clause-1');
    expect(session.inspectedClauses).toEqual(['clause-1']);
    session = toggleClauseInspection(session, 'clause-1');
    expect(session.inspectedClauses).toEqual([]);

    // Choose distractor option to branch to remediation
    session = applyStageDecision(session, showCause, 'stage-clause-audit', 's1-opt-fee-distractor');
    session = advanceStage(session, showCause);
    expect(session.currentStageId).toBe('branch-remediation-clause');
    expect(session.score).toBe(5);

    // Go back and pick accurate option
    session = goToPreviousStage(session, showCause);
    expect(session.currentStageId).toBe('stage-clause-audit');
    session = applyStageDecision(session, showCause, 'stage-clause-audit', 's1-opt-accurate');
    session = advanceStage(session, showCause);
    expect(session.currentStageId).toBe('stage-harm-triage');
    expect(session.score).toBe(30);
  });

  it('evaluates correction builder, checklist, unsafe shortcuts, and builds review packet', () => {
    let session = createSessionState(showCause);
    session = applyStageDecision(session, showCause, 'stage-clause-audit', 's1-opt-accurate');
    session = advanceStage(session, showCause);
    session = applyStageDecision(session, showCause, 'stage-harm-triage', 's2-opt-hold');
    session = advanceStage(session, showCause);
    expect(session.currentStageId).toBe('stage-correction-builder');

    session = selectClauseCorrection(session, showCause, 'clause-1', 'c1-opt-accurate');
    session = selectClauseCorrection(session, showCause, 'clause-2', 'c2-opt-accurate');
    session = toggleChecklistItem(session, showCause, 'stage-correction-builder', 'chk-modal');
    session = toggleChecklistItem(session, showCause, 'stage-correction-builder', 'chk-receipt-clock');
    session = toggleChecklistItem(session, showCause, 'stage-correction-builder', 'chk-source-citation');
    session = toggleUnsafeShortcutFlag(
      session,
      showCause,
      'stage-correction-builder',
      'guard-auto-publish'
    );
    session = toggleUnsafeShortcutFlag(
      session,
      showCause,
      'stage-correction-builder',
      'guard-drop-written-reply'
    );

    const stage3 = showCause.stages.find((s) => s.id === 'stage-correction-builder');
    const evalRes = evaluateCorrectionStage(
      showCause,
      stage3,
      session.clauseCorrections,
      session.checklistSelections['stage-correction-builder'],
      session.unsafeShortcutFlags['stage-correction-builder']
    );
    expect(evalRes.allComplete).toBe(true);
    expect(evalRes.bonusPoints).toBe(45); // 2*10 + 3*5 + 2*5

    const noteRes = updateReviewerNote(session, 'Clause 1 changed may to must; please verify.');
    expect(noteRes.blocked).toBe(false);
    session = noteRes.session;

    session = applyStageDecision(
      session,
      showCause,
      'stage-correction-builder',
      's3-opt-submit-packet'
    );
    expect(session.humanReviewPacket).toBeTruthy();
    expect(session.humanReviewPacket.isSimulatedLocalOnly).toBe(true);
    expect(session.humanReviewPacket.proposedChanges).toHaveLength(2);
    expect(session.humanReviewPacket.proposedChanges.every((p) => p.isAccurate)).toBe(true);

    session = advanceStage(session, showCause);
    session = applyStageDecision(session, showCause, 'stage-final-governance', 's4-opt-glossary-lock');
    session = advanceStage(session, showCause);
    expect(session.completed).toBe(true);
    expect(session.currentStageId).toBe('debrief');
    expect(session.score).toBe(session.maxScore);

    const tier = getNonCompetitiveTier(session.score, session.maxScore);
    expect(tier.pct).toBe(100);
    expect(tier.label).toBe('Thorough Translation Reviewer');
  });

  it('blocks PII, tokens, OTPs, and HTML brackets in reviewer notes', () => {
    expect(sanitizeReviewerNote('1234 5678 9012').blocked).toBe(true);
    expect(sanitizeReviewerNote('ABCDE1234F').blocked).toBe(true);
    expect(sanitizeReviewerNote('OTP: 482910').blocked).toBe(true);
    expect(sanitizeReviewerNote('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.abc').blocked).toBe(true);

    const clean = sanitizeReviewerNote('Check <script> clause 1');
    expect(clean.blocked).toBe(false);
    expect(clean.value).toBe('Check script clause 1');
  });

  it('flags stale (>365 days) and unverified references accurately', () => {
    const health = summarizeSourceHealth(showCause.officialReferences, '2026-12-17');
    expect(health.verifiedCount).toBe(1);
    expect(health.staleCount).toBe(1);
    expect(health.unverifiedCount).toBe(1);
    expect(health.hasStaleWarning).toBe(true);
    expect(health.hasUnverifiedWarning).toBe(true);
    expect(latestVerified(showCause)).toBe('2026-11-20');
  });

  it('migrates legacy snapshots and strips invalid stages or PII', () => {
    const legacy = {
      schemaVersion: '0.9.0',
      currentStageId: 'non-existent-stage',
      stageHistory: ['stage-clause-audit', 'non-existent-stage'],
      decisions: {
        'stage-clause-audit': {
          optionId: 's1-opt-accurate',
          nextStageId: 'stage-harm-triage',
          isRecommended: true,
        },
      },
      reviewerNote: '1234 5678 9012',
    };
    const migrated = migrateProgressPayload(legacy, showCause);
    expect(migrated.status).toBe('migrated');
    expect(migrated.session.currentStageId).toBe(getOrderedMainStages(showCause)[0].id);
    expect(migrated.session.stageHistory).toEqual(['stage-clause-audit']);
    expect(migrated.session.reviewerNote).toBe('');
    expect(migrated.session.score).toBe(30);
  });

  it('rejects malformed scenarios during validation and builds null packet on null input', () => {
    expect(validateScenario(null).valid).toBe(false);
    const bad = { ...showCause, effectiveDate: '15-08-2026', clausePairs: [] };
    const res = validateScenario(bad);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('effectiveDate'))).toBe(true);
    expect(res.errors.some((e) => e.includes('clausePairs'))).toBe(true);
    expect(buildHumanReviewSubmission(null, null)).toBeNull();
  });
});

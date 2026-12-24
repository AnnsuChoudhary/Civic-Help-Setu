import { describe, expect, it } from 'vitest';
import {
  TRIAGE_DIMENSIONS,
  TRIAGE_MODES,
  TRIAGE_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/misinformationTriageSchema.js';
import {
  TRIAGE_DATA_VERSION,
  TRIAGE_SCENARIO_PACK,
} from '../src/data/misinformationTriageScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createTriageSession,
  formatTimerSeconds,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  inspectClue,
  isTriageComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
  tickTimer,
} from '../src/services/misinformationTriageEngine.js';
import {
  deleteAllTriageData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/misinformationTriageStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Civic Misinformation Triage Arena — Unit Tests (#3535)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled fictional scenario pack and rejects invalid or non-synthetic packs', () => {
    const validRes = validateScenarioPack(TRIAGE_SCENARIO_PACK);
    expect(validRes.valid).toBe(true);
    expect(validRes.errors).toEqual([]);

    const nonSyntheticPack = {
      ...TRIAGE_SCENARIO_PACK,
      syntheticOnly: false,
    };
    expect(validateScenarioPack(nonSyntheticPack).valid).toBe(false);

    const requiresPiiPack = {
      ...TRIAGE_SCENARIO_PACK,
      requiresRealPersonalData: true,
    };
    expect(validateScenarioPack(requiresPiiPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...TRIAGE_SCENARIO_PACK,
      levels: [
        {
          ...TRIAGE_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...TRIAGE_SCENARIO_PACK.levels[0].nodes[0],
              options: TRIAGE_SCENARIO_PACK.levels[0].nodes[0].options.map((opt) => ({
                ...opt,
                nextNodeId: 's1-classify-forward',
              })),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns and ensures zero PII in bundled pack', () => {
    expect(findSensitivePersonalData(TRIAGE_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      note: 'Test Aadhaar 1234 5678 9012 and IFSC SBIN0001234 and UPI demo@oksbi',
      otp: '998877',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(4);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(TRIAGE_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(3);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-PDS-CIRCULAR-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-VIRAL-FORWARD-UNVERIFIED');

    const staleEval = evaluateSourceProvenance(
      TRIAGE_SCENARIO_PACK.sources['SRC-PDS-CIRCULAR-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      TRIAGE_SCENARIO_PACK.sources['SRC-VIRAL-FORWARD-UNVERIFIED'],
      refDate
    );
    expect(unverifiedEval.isVerified).toBe(false);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, clue inspection, zero-penalty hints, and non-punitive soft timer', () => {
    let session = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      scenarioId: 'MSG-PACK-SUBSIDY-01',
      mode: TRIAGE_MODES.TIMED_TRIAGE,
      referenceDate: refDate,
      stageSeconds: 90,
    });

    expect(session.punitiveTimer).toBe(false);
    expect(session.competitiveRanking).toBe(false);
    expect(session.stageTimeRemainingSec).toBe(90);
    expect(formatTimerSeconds(session.stageTimeRemainingSec)).toBe('1:30');

    // Tick timer down past 0: non-punitive, deducts 0 points and leaves choices unlocked
    session = tickTimer({ session, secondsElapsed: 95 });
    expect(session.stageTimeRemainingSec).toBe(0);
    expect(session.softTimerExpired).toBe(true);
    expect(session.timerPenaltyPoints).toBe(0);
    expect(session.score).toBe(0);

    // Inspect clues and reveal hint without penalty
    session = inspectClue({ session, clueId: 'clue-s1-source' });
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.inspectedClueIds).toContain('clue-s1-source');
    expect(session.revealedHintIds).toContain('hint-s1-1');
    expect(session.score).toBe(0);

    // Apply preferred decision even after soft timer expired
    session = applyDecision({
      pack: TRIAGE_SCENARIO_PACK,
      session,
      optionId: 's1-opt-misleading',
      referenceDate: refDate,
    });
    expect(session.score).toBe(25);
    expect(session.currentNodeId).toBe('s1-verify-step');
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Switch seamlessly to Untimed Practice Mode
    const practiceSession = switchMode({
      session,
      mode: TRIAGE_MODES.PRACTICE_UNTIMED,
    });
    expect(practiceSession.untimed).toBe(true);
    expect(practiceSession.stageTimeRemainingSec).toBeNull();
    expect(practiceSession.score).toBe(25);

    // Restart current stage resets Stage 1 cleanly
    const restarted = restartCurrentStage({
      pack: TRIAGE_SCENARIO_PACK,
      session: practiceSession,
    });
    expect(restarted.currentNodeId).toBe('s1-classify-forward');
    expect(restarted.score).toBe(0);
    expect(restarted.metrics).toEqual(
      TRIAGE_SCENARIO_PACK.scenarios['MSG-PACK-SUBSIDY-01'].baselineMetrics
    );
  });

  it('completes all 4 stages deterministically and produces a non-inference debrief summary', () => {
    let session = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      scenarioId: 'MSG-PACK-UTILITY-02',
      mode: TRIAGE_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(TRIAGE_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal || session.stageCompleted) break;
        session = applyDecision({
          pack: TRIAGE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      expect(session.stageCompleted).toBe(true);
      if (i < ordered.length - 1) {
        session = advanceToNextStage({ pack: TRIAGE_SCENARIO_PACK, session });
      }
    }

    expect(isTriageComplete(TRIAGE_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary(TRIAGE_SCENARIO_PACK, session, refDate);
    expect(debrief.score).toBe(200);
    expect(debrief.maxScore).toBe(200);
    expect(debrief.percentage).toBe(100);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.metricsSummary.length).toBe(TRIAGE_DIMENSIONS.length);
    expect(debrief.nonInferenceDisclaimer).toContain('never determine real-world legal eligibility');
  });

  it('handles schema/data-version validation and consent-gated scoped storage with PII rejection', () => {
    const storage = createMemoryStorage();
    const actor = { id: 'citizen-triage-1', role: 'citizen' };
    const session = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      referenceDate: refDate,
    });

    expect(resolveStorageScope(null)).toBe('guest');
    expect(resolveStorageScope(actor)).toBe('user:citizen-triage-1');

    // Cannot save without consent
    const denied = saveProgressWithConsent(session, { storage, actor });
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('consent_required');

    expect(grantStorageConsent({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(true);

    // Reject sensitive data
    const badSession = { ...session, aadhaar: '1234 5678 9012' };
    const rejected = saveProgressWithConsent(badSession, { storage, actor });
    expect(rejected.ok).toBe(false);
    expect(rejected.reason).toBe('sensitive_data_rejected');

    // Save valid progress & verify load
    const saved = saveProgressWithConsent(session, { storage, actor });
    expect(saved.ok).toBe(true);

    const loaded = loadProgressIfConsented(
      TRIAGE_DATA_VERSION,
      TRIAGE_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe(session.scenarioId);

    // Data-version mismatch handling
    const versionMismatch = loadProgressIfConsented(
      '2099.01.1',
      TRIAGE_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(versionMismatch.status).toBe('data_version_mismatch');

    const schemaMismatch = validatePersistedProgress(
      { ...session, schemaVersion: '9.9.9' },
      { expectedSchemaVersion: TRIAGE_SCHEMA_VERSION }
    );
    expect(schemaMismatch.valid).toBe(false);
    expect(schemaMismatch.reason).toBe('schema_version_mismatch');

    // Reset & delete all data
    expect(resetProgressOnly({ storage, actor })).toBe(true);
    expect(
      loadProgressIfConsented(TRIAGE_DATA_VERSION, TRIAGE_SCHEMA_VERSION, {
        storage,
        actor,
      }).status
    ).toBe('empty');

    expect(deleteAllTriageData({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(false);
  });

  it('resolves standard, plain-language, and unavailable scenario switching cleanly', () => {
    const level = TRIAGE_SCENARIO_PACK.levels[0];
    expect(resolveTextVariant(level, 'title', false)).toContain('Stage 1: Inspecting');
    expect(resolveTextVariant(level, 'title', true)).toContain('Stage 1: Check Who Sent It');

    let session = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      referenceDate: refDate,
    });
    session = switchScenario({
      pack: TRIAGE_SCENARIO_PACK,
      session,
      scenarioId: 'MSG-PACK-OFFLINE-03',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('MSG-PACK-OFFLINE-03');
  });
});

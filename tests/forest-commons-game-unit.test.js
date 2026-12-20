import { describe, expect, it } from 'vitest';
import {
  COLLABORATOR_ROLES,
  FOREST_GAME_SCHEMA_VERSION,
  GAME_MODES,
  STEWARDSHIP_DIMENSIONS,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/forestCommonsSchema.js';
import {
  FOREST_COMMONS_DATA_VERSION,
  FOREST_COMMONS_SCENARIO_PACK,
} from '../src/data/forestCommonsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeStewardshipSnapshot,
  createGameSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isGameComplete,
  restartCurrentStage,
  revealHint,
  switchCollaboratorRole,
  switchMode,
  switchScenario,
} from '../src/services/forestCommonsEngine.js';
import {
  deleteAllGameData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/forestCommonsStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Forest Commons Stewardship Game — Unit Tests (#3544)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled fictional scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(FOREST_COMMONS_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const nonSyntheticScenarioPack = {
      ...FOREST_COMMONS_SCENARIO_PACK,
      scenarios: {
        ...FOREST_COMMONS_SCENARIO_PACK.scenarios,
        'VILLAGE-SAL-01': {
          ...FOREST_COMMONS_SCENARIO_PACK.scenarios['VILLAGE-SAL-01'],
          synthetic: false,
        },
      },
    };
    expect(validateScenarioPack(nonSyntheticScenarioPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...FOREST_COMMONS_SCENARIO_PACK,
      levels: [
        {
          ...FOREST_COMMONS_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...FOREST_COMMONS_SCENARIO_PACK.levels[0].nodes[0],
              options: FOREST_COMMONS_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-claim-classification' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('rejects sensitive personal data keys and patterns (Aadhaar, PAN, IFSC, bank, OTP)', () => {
    expect(findSensitivePersonalData(FOREST_COMMONS_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      note: 'Aadhaar 1234 5678 9012 with IFSC SBIN0001234 and PAN ABCDE1234F',
      bankAccount: '9988776655',
      otp: '445566',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('evaluates dated official references and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(FOREST_COMMONS_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(5);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-STATE-NFP-CIRCULAR-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-COMM-UNVERIFIED-MEMO');

    const staleEval = evaluateSourceProvenance(
      FOREST_COMMONS_SCENARIO_PACK.sources['SRC-STATE-NFP-CIRCULAR-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      FOREST_COMMONS_SCENARIO_PACK.sources['SRC-COMM-UNVERIFIED-MEMO'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 5-dimension scoring, hints with zero penalty, and stage restart', () => {
    let session = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      scenarioId: 'VILLAGE-SAL-01',
      mode: GAME_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    const initialMetrics = { ...session.metrics };
    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);

    // Hint carries zero score penalty
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.revealedHintIds).toEqual(['hint-s1-1']);
    expect(session.score).toBe(0);

    // Apply first decision (non-preferred trade-off/strain) -> verify feedback includes preferred answer evidence
    session = applyDecision({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session,
      optionId: 's1-opt-split-ifr',
      referenceDate: refDate,
    });
    expect(session.score).toBe(5);
    expect(session.lastDecision.chosenWasPreferred).toBe(false);
    expect(session.lastDecision.preferredOptionId).toBe('s1-opt-cr-shared');
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Restart stage cleanly restores baseline metrics and score
    session = restartCurrentStage({ pack: FOREST_COMMONS_SCENARIO_PACK, session });
    expect(session.score).toBe(0);
    expect(session.metrics).toEqual(initialMetrics);
    expect(session.currentNodeId).toBe('s1-claim-classification');

    // Replay preferred path deterministically
    session = applyDecision({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session,
      optionId: 's1-opt-cr-shared',
      referenceDate: refDate,
    });
    expect(session.score).toBe(25);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    for (const dim of STEWARDSHIP_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }
  });

  it('completes all 4 stages deterministically and enforces strict educational non-inference debrief', () => {
    let session = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      scenarioId: 'VILLAGE-SHOLA-02',
      collaboratorRole: COLLABORATOR_ROLES[2].id,
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(FOREST_COMMONS_SCENARIO_PACK);
    expect(ordered.length).toBe(4);

    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: FOREST_COMMONS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({ pack: FOREST_COMMONS_SCENARIO_PACK, session });
      }
    }

    expect(isGameComplete(FOREST_COMMONS_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });

    expect(debrief.score).toBe(200);
    expect(debrief.maxPossibleScore).toBe(200);
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.untimed).toBe(true);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();

    const snapshot = computeStewardshipSnapshot(session.metrics, session.history);
    expect(snapshot.educationalOnly).toBe(true);
    expect(snapshot.rightsBalancePct).toBeGreaterThan(0);
    expect(snapshot.safeguardBalancePct).toBeGreaterThan(0);
  });

  it('switches modes, collaborator roles, and scenarios safely including unavailable scenario guard', () => {
    let session = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });

    session = switchMode({ session, mode: GAME_MODES.COLLABORATIVE_REFLECTION });
    expect(session.mode).toBe(GAME_MODES.COLLABORATIVE_REFLECTION);
    expect(session.untimed).toBe(true);

    session = switchCollaboratorRole({ session, collaboratorRole: 'ecology_steward' });
    expect(session.collaboratorRole).toBe('ecology_steward');

    const unavailable = switchScenario({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session,
      scenarioId: 'VILLAGE-MANGROVE-03',
      referenceDate: refDate,
    });
    const afterAttempt = applyDecision({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session: unavailable,
      optionId: 's1-opt-cr-shared',
      referenceDate: refDate,
    });
    expect(afterAttempt.history.length).toBe(0);
  });

  it('enforces explicit storage consent, actor scoping, PII guard, and schema/data version checks', () => {
    const storage = createMemoryStorage();
    const actor = { id: 'steward-user-42', role: 'citizen' };
    const session = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });

    expect(resolveStorageScope(null)).toBe('guest');
    expect(resolveStorageScope(actor)).toBe('user:steward-user-42');
    expect(readStorageConsent({ storage, actor })).toBe(false);

    // Refuses write without consent
    const withoutConsent = saveProgressWithConsent(session, { storage, actor });
    expect(withoutConsent.ok).toBe(false);
    expect(withoutConsent.reason).toBe('consent_required');

    // Grants consent & saves
    expect(grantStorageConsent({ storage, actor })).toBe(true);
    const saved = saveProgressWithConsent(session, { storage, actor });
    expect(saved.ok).toBe(true);

    // Rejects PII in saved state
    const piiAttempt = saveProgressWithConsent(
      { ...session, notes: 'Aadhaar 1234 5678 9012' },
      { storage, actor }
    );
    expect(piiAttempt.ok).toBe(false);
    expect(piiAttempt.reason).toBe('sensitive_data_rejected');

    // Loads with matching versions
    const loaded = loadProgressIfConsented(
      FOREST_COMMONS_DATA_VERSION,
      FOREST_GAME_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe('VILLAGE-SAL-01');

    // Detects dataVersion and schemaVersion mismatches cleanly
    const staleDataLoad = loadProgressIfConsented('2025.01.0', FOREST_GAME_SCHEMA_VERSION, {
      storage,
      actor,
    });
    expect(staleDataLoad.status).toBe('data_version_mismatch');

    const badSchemaLoad = loadProgressIfConsented(FOREST_COMMONS_DATA_VERSION, '9.9.9', {
      storage,
      actor,
    });
    expect(badSchemaLoad.status).toBe('schema_mismatch');

    expect(validatePersistedProgress(null).reason).toBe('corrupt_data');

    // Reset & delete
    expect(resetProgressOnly({ storage, actor })).toBe(true);
    expect(
      loadProgressIfConsented(FOREST_COMMONS_DATA_VERSION, FOREST_GAME_SCHEMA_VERSION, {
        storage,
        actor,
      }).status
    ).toBe('empty');

    expect(deleteAllGameData({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(false);
  });

  it('resolves plain-language and i18n text variants deterministically', () => {
    const sample = {
      standard: 'Standard statutory wording',
      plain: 'Plain everyday wording',
      i18nKey: 'forestGame.stage1Title',
    };
    const tMock = (key, fb) =>
      key === 'forestGame.stage1Title_plain' ? 'Translated Plain Title' : fb;

    expect(resolveTextVariant(sample, false, null)).toBe('Standard statutory wording');
    expect(resolveTextVariant(sample, true, null)).toBe('Plain everyday wording');
    expect(resolveTextVariant(sample, true, tMock)).toBe('Translated Plain Title');
  });
});

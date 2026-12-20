import { describe, expect, it } from 'vitest';
import {
  ENERGY_SIM_SCHEMA_VERSION,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/energyTransitionSchema.js';
import {
  ENERGY_TRANSITION_DATA_VERSION,
  ENERGY_TRANSITION_SCENARIO_PACK,
} from '../src/data/energyTransitionScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computePowerMixSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/energyTransitionEngine.js';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/energyTransitionStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Community Energy Transition Simulator — Unit Tests (#3548)', () => {
  const refDate = new Date('2026-12-19T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(ENERGY_TRANSITION_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingForecastFlag = {
      ...ENERGY_TRANSITION_SCENARIO_PACK,
      assumptions: [
        {
          ...ENERGY_TRANSITION_SCENARIO_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(missingForecastFlag).valid).toBe(false);

    const unreachableLevelPack = {
      ...ENERGY_TRANSITION_SCENARIO_PACK,
      levels: [
        {
          ...ENERGY_TRANSITION_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...ENERGY_TRANSITION_SCENARIO_PACK.levels[0].nodes[0],
              options: ENERGY_TRANSITION_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-allocation' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns', () => {
    expect(findSensitivePersonalData(ENERGY_TRANSITION_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      notes: 'Synthetic Aadhaar 1234 5678 9012 and IFSC SBIN0001234',
      bankAccount: '9988776655',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(3);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(ENERGY_TRANSITION_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(4);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-UPERC-SOLAR-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-COMM-RURAL-NOTES');

    const staleEval = evaluateSourceProvenance(
      ENERGY_TRANSITION_SCENARIO_PACK.sources['SRC-UPERC-SOLAR-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');
  });

  it('runs deterministic branching, 5-dimension scoring, hints with zero penalty, and stage restart', () => {
    let session = createSimulationSession({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      scenarioId: 'WARD-URBAN-01',
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('stage-1-rooftop-solar');
    expect(session.currentNodeId).toBe('s1-allocation');

    // Reveal hint without deducting points
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.revealedHintIds).toContain('hint-s1-1');
    expect(session.score).toBe(0);

    // Apply preferred option in Stage 1 node 1
    session = applyDecision({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      session,
      optionId: 's1-alloc-mixed',
      referenceDate: refDate,
    });
    expect(session.currentNodeId).toBe('s1-metering');
    expect(session.score).toBe(25);
    expect(session.metrics.rooftopSolar).toBe(46);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Restarting Stage 1 restores Stage 1 baseline cleanly
    const restarted = restartCurrentStage({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      session,
    });
    expect(restarted.currentNodeId).toBe('s1-allocation');
    expect(restarted.score).toBe(0);
    expect(restarted.metrics).toEqual(
      ENERGY_TRANSITION_SCENARIO_PACK.scenarios['WARD-URBAN-01'].baselineMetrics
    );
  });

  it('completes all 4 stages deterministically and produces non-inference debrief summary', () => {
    let session = createSimulationSession({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      scenarioId: 'WARD-PERI-02',
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(ENERGY_TRANSITION_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: ENERGY_TRANSITION_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: ENERGY_TRANSITION_SCENARIO_PACK,
          session,
        });
      }
    }

    expect(isSimulationComplete(ENERGY_TRANSITION_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });

    expect(debrief.isComplete).toBe(true);
    expect(debrief.score).toBe(200);
    expect(debrief.maxPossibleScore).toBe(200);
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();

    const mix = computePowerMixSnapshot(session.metrics);
    expect(mix.illustrativeOnly).toBe(true);
    expect(
      mix.rooftopSolarPct +
        mix.communityCleanPct +
        mix.storageFirmingPct +
        mix.conventionalGridPct
    ).toBe(100);
    for (const dim of PLANNING_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }
  });

  it('handles scenario switching, mode switching without timers, and plain-language/i18n resolution', () => {
    let session = createSimulationSession({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      scenarioId: 'WARD-URBAN-01',
      referenceDate: refDate,
    });

    session = switchMode({ session, mode: SIMULATOR_MODES.CHALLENGE_REFLECTION });
    expect(session.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);
    expect(session.untimed).toBe(true);

    session = switchScenario({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      session,
      scenarioId: 'WARD-MICRO-03',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('WARD-MICRO-03');
    expect(session.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);

    const sampleBlock = {
      standard: 'Standard engineering note',
      plain: 'Simple plain note',
      i18nKey: 'energySim.sample',
    };
    expect(resolveTextVariant(sampleBlock, false)).toBe('Standard engineering note');
    expect(resolveTextVariant(sampleBlock, true)).toBe('Simple plain note');
    expect(
      resolveTextVariant(sampleBlock, false, (k) => (k === 'energySim.sample' ? 'Localized' : k))
    ).toBe('Localized');
  });

  it('enforces explicit consent, user-scoped storage, PII rejection, and schema/data version mismatch handling', () => {
    const store = createMemoryStorage();
    const guestActor = null;
    const citizenActor = { id: 'citizen-42', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(citizenActor)).toBe('user:citizen-42');

    const session = createSimulationSession({
      pack: ENERGY_TRANSITION_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Refuses write without explicit consent
    expect(saveProgressWithConsent(session, { storage: store, actor: citizenActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grant consent & persist under authenticated user scope
    expect(grantStorageConsent({ storage: store, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage: store, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage: store, actor: guestActor })).toBe(false);

    expect(saveProgressWithConsent(session, { storage: store, actor: citizenActor }).ok).toBe(true);

    // Reject sensitive PII payload
    const piiAttempt = saveProgressWithConsent(
      { ...session, aadhaar: '123456789012' },
      { storage: store, actor: citizenActor }
    );
    expect(piiAttempt.ok).toBe(false);
    expect(piiAttempt.reason).toBe('sensitive_data_rejected');

    // Load succeeds for matching version
    const loaded = loadProgressIfConsented(
      ENERGY_TRANSITION_DATA_VERSION,
      ENERGY_SIM_SCHEMA_VERSION,
      { storage: store, actor: citizenActor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe('WARD-URBAN-01');

    // Rejects mismatched dataVersion
    const staleDataLoad = loadProgressIfConsented('2025.01.0', ENERGY_SIM_SCHEMA_VERSION, {
      storage: store,
      actor: citizenActor,
    });
    expect(staleDataLoad.status).toBe('data_version_mismatch');

    // Rejects mismatched schemaVersion
    const badSchemaLoad = loadProgressIfConsented(ENERGY_TRANSITION_DATA_VERSION, '2.0.0', {
      storage: store,
      actor: citizenActor,
    });
    expect(badSchemaLoad.status).toBe('schema_mismatch');
    expect(validatePersistedProgress({ schemaVersion: '9.9.9' }).reason).toBe('schema_mismatch');

    // Reset keeps consent, Delete wipes both progress & consent
    expect(resetProgressOnly({ storage: store, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage: store, actor: citizenActor })).toBe(true);
    expect(
      loadProgressIfConsented(ENERGY_TRANSITION_DATA_VERSION, ENERGY_SIM_SCHEMA_VERSION, {
        storage: store,
        actor: citizenActor,
      }).status
    ).toBe('empty');

    expect(deleteAllSimulatorData({ storage: store, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage: store, actor: citizenActor })).toBe(false);
  });
});

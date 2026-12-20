import { describe, expect, it } from 'vitest';
import {
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  WATER_COMMONS_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/waterCommonsSchema.js';
import {
  WATER_COMMONS_DATA_VERSION,
  WATER_COMMONS_SCENARIO_PACK,
} from '../src/data/waterCommonsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeWaterBalanceSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/waterCommonsEngine.js';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/waterCommonsStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Local Water Commons Simulation — Unit Tests (#3538)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(WATER_COMMONS_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingForecastFlag = {
      ...WATER_COMMONS_SCENARIO_PACK,
      assumptions: [
        {
          ...WATER_COMMONS_SCENARIO_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(missingForecastFlag).valid).toBe(false);

    const unreachableLevelPack = {
      ...WATER_COMMONS_SCENARIO_PACK,
      levels: [
        {
          ...WATER_COMMONS_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...WATER_COMMONS_SCENARIO_PACK.levels[0].nodes[0],
              options: WATER_COMMONS_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-catchment-recharge' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);

    const badPathwayPack = {
      ...WATER_COMMONS_SCENARIO_PACK,
      reportingPathways: [
        {
          ...WATER_COMMONS_SCENARIO_PACK.reportingPathways[0],
          sourceId: 'SRC-UNKNOWN-999',
        },
      ],
    };
    expect(validateScenarioPack(badPathwayPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns', () => {
    expect(findSensitivePersonalData(WATER_COMMONS_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      notes: 'Synthetic Aadhaar 1234 5678 9012 and IFSC SBIN0001234',
      bankAccount: '9988776655',
      otp: '123456',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(4);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(WATER_COMMONS_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(5);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-STATE-GW-2022');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-COMM-TANKER-NOTES');

    const staleEval = evaluateSourceProvenance(
      WATER_COMMONS_SCENARIO_PACK.sources['SRC-STATE-GW-2022'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      WATER_COMMONS_SCENARIO_PACK.sources['SRC-COMM-TANKER-NOTES'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 5-dimension scoring, hints with zero penalty, and stage restart', () => {
    let session = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      scenarioId: 'BASIN-PERIURBAN-01',
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('stage-1-watershed-groundwater');
    expect(session.currentNodeId).toBe('s1-catchment-recharge');

    // Reveal hint without deducting points
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.revealedHintIds).toContain('hint-s1-1');
    expect(session.score).toBe(0);

    // Apply preferred option in Stage 1 node 1
    session = applyDecision({
      pack: WATER_COMMONS_SCENARIO_PACK,
      session,
      optionId: 's1-desilt-trenches',
      referenceDate: refDate,
    });
    expect(session.currentNodeId).toBe('s1-borewell-governance');
    expect(session.score).toBe(25);
    expect(session.metrics.watershedRecharge).toBe(56);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Restarting Stage 1 restores Stage 1 baseline cleanly
    const restarted = restartCurrentStage({
      pack: WATER_COMMONS_SCENARIO_PACK,
      session,
    });
    expect(restarted.currentNodeId).toBe('s1-catchment-recharge');
    expect(restarted.score).toBe(0);
    expect(restarted.metrics).toEqual(
      WATER_COMMONS_SCENARIO_PACK.scenarios['BASIN-PERIURBAN-01'].baselineMetrics
    );
  });

  it('completes all 4 stages deterministically and produces non-inference debrief summary', () => {
    let session = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      scenarioId: 'BASIN-RURAL-02',
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(WATER_COMMONS_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: WATER_COMMONS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: WATER_COMMONS_SCENARIO_PACK,
          session,
        });
      }
    }

    expect(isSimulationComplete(WATER_COMMONS_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary({
      pack: WATER_COMMONS_SCENARIO_PACK,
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

    const snapshot = computeWaterBalanceSnapshot(session.metrics);
    expect(snapshot.illustrativeOnly).toBe(true);
    expect(snapshot.basedOnAssumptions).toBe(true);
    const pctSum =
      snapshot.equitableHouseholdPct +
      snapshot.ecologicalReservePct +
      snapshot.distributionLossPct +
      snapshot.sharedBufferPct;
    expect(pctSum).toBe(100);
  });

  it('enforces consent-gated storage, actor scoping, PII rejection, version handling, and reset/delete', () => {
    const storage = createMemoryStorage();
    const guestSession = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Without consent, save must fail
    expect(readStorageConsent({ storage, actor: null })).toBe(false);
    expect(saveProgressWithConsent(guestSession, { storage, actor: null })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grant consent for guest and save
    expect(grantStorageConsent({ storage, actor: null })).toBe(true);
    expect(saveProgressWithConsent(guestSession, { storage, actor: null }).ok).toBe(true);

    // Signed-in actor scope is isolated from guest scope
    const signedInActor = { id: 'citizen-water-42', role: 'citizen' };
    expect(resolveStorageScope(signedInActor)).toBe('user:citizen-water-42');
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(false);

    // Reject PII in persisted state
    const piiSession = {
      ...guestSession,
      history: [{ note: 'Aadhaar 1234-5678-9012' }],
    };
    expect(saveProgressWithConsent(piiSession, { storage, actor: null }).reason).toBe(
      'sensitive_data_rejected'
    );

    // Schema & data version mismatch checks
    const wrongSchema = validatePersistedProgress(
      { ...guestSession, schemaVersion: '0.9.0' },
      {
        expectedSchemaVersion: WATER_COMMONS_SCHEMA_VERSION,
        expectedDataVersion: WATER_COMMONS_DATA_VERSION,
      }
    );
    expect(wrongSchema.valid).toBe(false);
    expect(wrongSchema.reason).toBe('schema_mismatch');

    const wrongDataVer = validatePersistedProgress(
      { ...guestSession, dataVersion: '2025.01.0' },
      {
        expectedSchemaVersion: WATER_COMMONS_SCHEMA_VERSION,
        expectedDataVersion: WATER_COMMONS_DATA_VERSION,
      }
    );
    expect(wrongDataVer.valid).toBe(false);
    expect(wrongDataVer.reason).toBe('data_version_mismatch');

    // Load valid saved session, then reset progress, then delete all
    const loaded = loadProgressIfConsented(
      WATER_COMMONS_DATA_VERSION,
      WATER_COMMONS_SCHEMA_VERSION,
      { storage, actor: null }
    );
    expect(loaded.status).toBe('loaded');
    expect(resetProgressOnly({ storage, actor: null })).toBe(true);
    expect(
      loadProgressIfConsented(WATER_COMMONS_DATA_VERSION, WATER_COMMONS_SCHEMA_VERSION, {
        storage,
        actor: null,
      }).status
    ).toBe('empty');

    expect(deleteAllSimulatorData({ storage, actor: null })).toBe(true);
    expect(readStorageConsent({ storage, actor: null })).toBe(false);
  });

  it('switches scenarios/modes cleanly and resolves plain-language and i18n variants', () => {
    const initial = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });
    const reflection = switchMode({
      session: initial,
      mode: SIMULATOR_MODES.CHALLENGE_REFLECTION,
    });
    expect(reflection.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);
    expect(reflection.untimed).toBe(true);

    const switched = switchScenario({
      pack: WATER_COMMONS_SCENARIO_PACK,
      session: reflection,
      scenarioId: 'BASIN-COASTAL-03',
      referenceDate: refDate,
    });
    expect(switched.scenarioId).toBe('BASIN-COASTAL-03');
    expect(
      PLANNING_DIMENSIONS.every((d) => typeof switched.metrics[d] === 'number')
    ).toBe(true);

    const block = {
      standard: 'Standard watershed wording',
      plain: 'Simple plain watershed wording',
      i18nKey: 'waterCommons.sampleKey',
    };
    expect(resolveTextVariant(block, false)).toBe('Standard watershed wording');
    expect(resolveTextVariant(block, true)).toBe('Simple plain watershed wording');
    const mockT = (k) => (k === 'waterCommons.sampleKey_plain' ? 'Translated Plain' : k);
    expect(resolveTextVariant(block, true, mockT)).toBe('Translated Plain');
  });
});

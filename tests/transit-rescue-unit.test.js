import { describe, expect, it } from 'vitest';
import {
  GAME_MODES,
  TRANSIT_RESCUE_SCHEMA_VERSION,
  TRANSIT_SCORE_DIMENSIONS,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/transitRescueSchema.js';
import {
  TRANSIT_RESCUE_DATA_VERSION,
  TRANSIT_RESCUE_SCENARIO_PACK,
} from '../src/data/transitRescueScenarios.js';
import {
  advanceTransitStage,
  applyTransitDecision,
  computeJourneySnapshot,
  createTransitSession,
  getOrderedLevels,
  getTransitDebriefSummary,
  getTransitProvenanceSummary,
  isTransitJourneyComplete,
  restartTransitStage,
  revealTransitHint,
  switchTransitMode,
  switchTransitScenario,
} from '../src/services/transitRescueEngine.js';
import {
  deleteAllTransitData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/transitRescueStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Transit Network Rescue — Unit Tests (#3545)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(TRANSIT_RESCUE_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingForecastFlag = {
      ...TRANSIT_RESCUE_SCENARIO_PACK,
      assumptions: [
        {
          ...TRANSIT_RESCUE_SCENARIO_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(missingForecastFlag).valid).toBe(false);

    const unreachableLevelPack = {
      ...TRANSIT_RESCUE_SCENARIO_PACK,
      levels: [
        {
          ...TRANSIT_RESCUE_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...TRANSIT_RESCUE_SCENARIO_PACK.levels[0].nodes[0],
              options: TRANSIT_RESCUE_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-feeder-choice' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns', () => {
    expect(findSensitivePersonalData(TRANSIT_RESCUE_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      notes: 'Synthetic Aadhaar 1234 5678 9012 and IFSC SBIN0001234',
      bankAccount: '9988776655',
      otp: '123456',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(4);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getTransitProvenanceSummary(TRANSIT_RESCUE_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(5);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-STATE-FEEDER-CIRCULAR-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-COMM-STOP-AUDIT-NOTES');

    const staleEval = evaluateSourceProvenance(
      TRANSIT_RESCUE_SCENARIO_PACK.sources['SRC-STATE-FEEDER-CIRCULAR-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      TRANSIT_RESCUE_SCENARIO_PACK.sources['SRC-COMM-STOP-AUDIT-NOTES'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 3-dimension scoring, fare/transfer tracking, zero-penalty hints, and stage restart', () => {
    let session = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      scenarioId: 'CORRIDOR-URBAN-01',
      mode: GAME_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('stage-1-first-mile-accessibility');
    expect(session.currentNodeId).toBe('s1-feeder-choice');
    expect(session.estimatedFareInr).toBe(45);
    expect(session.transferWindowMinutes).toBe(5);

    // Reveal hint without deducting points
    session = revealTransitHint({ session, hintId: 'hint-s1-1' });
    expect(session.revealedHintIds).toContain('hint-s1-1');
    expect(session.score).toBe(0);

    // Apply preferred option in Stage 1 node 1
    session = applyTransitDecision({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
      optionId: 's1-lowfloor-feeder',
      referenceDate: refDate,
    });
    expect(session.currentNodeId).toBe('s1-stop-audit');
    expect(session.score).toBe(25);
    expect(session.metrics.affordability).toBe(58);
    expect(session.metrics.reliability).toBe(62);
    expect(session.metrics.inclusion).toBe(68);
    expect(session.estimatedFareInr).toBe(40);
    expect(session.transferWindowMinutes).toBe(9);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Restarting Stage 1 restores Stage 1 baseline cleanly
    const restarted = restartTransitStage({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
    });
    expect(restarted.currentNodeId).toBe('s1-feeder-choice');
    expect(restarted.score).toBe(0);
    expect(restarted.estimatedFareInr).toBe(45);
    expect(restarted.transferWindowMinutes).toBe(5);
    expect(restarted.metrics).toEqual(
      TRANSIT_RESCUE_SCENARIO_PACK.scenarios['CORRIDOR-URBAN-01'].baselineMetrics
    );
  });

  it('completes all 4 stages deterministically and produces non-inference debrief summary', () => {
    let session = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      scenarioId: 'CORRIDOR-URBAN-01',
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(TRANSIT_RESCUE_SCENARIO_PACK);
    expect(ordered).toHaveLength(4);

    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyTransitDecision({
          pack: TRANSIT_RESCUE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
        if (session.completedLevelIds.includes(level.id)) break;
      }
      expect(session.completedLevelIds).toContain(level.id);
      if (i < ordered.length - 1) {
        session = advanceTransitStage({ pack: TRANSIT_RESCUE_SCENARIO_PACK, session });
      }
    }

    expect(isTransitJourneyComplete(TRANSIT_RESCUE_SCENARIO_PACK, session)).toBe(true);

    const debrief = getTransitDebriefSummary({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.untimed).toBe(true);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.score).toBe(200);
    expect(debrief.maxPossibleScore).toBe(200);
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.preferredChoicesCount).toBe(8);
    expect(debrief.complaintRoutes.length).toBe(3);

    const snapshot = computeJourneySnapshot(session);
    expect(snapshot.illustrativeOnly).toBe(true);
    expect(snapshot.estimatedFareInr).toBeLessThanOrEqual(35);
    expect(snapshot.transferWindowMinutes).toBeGreaterThanOrEqual(8);
    for (const dim of TRANSIT_SCORE_DIMENSIONS) {
      expect(debrief.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(debrief.metrics[dim]).toBeLessThanOrEqual(100);
    }
  });

  it('handles scenario switching, unavailable lock, untimed mode switching, and plain-language/i18n resolution', () => {
    let session = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      scenarioId: 'CORRIDOR-URBAN-01',
      referenceDate: refDate,
    });

    session = switchTransitMode({ session, mode: GAME_MODES.GUIDED_CHALLENGE });
    expect(session.mode).toBe(GAME_MODES.GUIDED_CHALLENGE);
    expect(session.untimed).toBe(true);

    session = switchTransitScenario({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
      scenarioId: 'CORRIDOR-NIGHT-03',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('CORRIDOR-NIGHT-03');
    // Unavailable scenario rejects decision mutation
    const afterBlocked = applyTransitDecision({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
      optionId: 's1-lowfloor-feeder',
      referenceDate: refDate,
    });
    expect(afterBlocked.history).toEqual([]);

    const sampleBlock = {
      standard: 'Standard Transit Text',
      plain: 'Plain Simple Transit Text',
      i18nKey: 'transitRescue.sample',
    };
    const mockT = (key, fallback) =>
      key === 'transitRescue.sample_plain' ? 'Translated Plain Transit' : fallback;
    expect(resolveTextVariant(sampleBlock, false, null)).toBe('Standard Transit Text');
    expect(resolveTextVariant(sampleBlock, true, null)).toBe('Plain Simple Transit Text');
    expect(resolveTextVariant(sampleBlock, true, mockT)).toBe('Translated Plain Transit');
  });

  it('enforces explicit consent, user-scoped storage, PII rejection, and schema/data version mismatch handling', () => {
    const storage = createMemoryStorage();
    const guestActor = null;
    const signedInActor = { id: 'citizen-42', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(signedInActor)).toBe('user:citizen-42');

    const session = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      scenarioId: 'CORRIDOR-PERIURBAN-02',
      referenceDate: refDate,
    });

    // Save fails without explicit consent
    const withoutConsent = saveProgressWithConsent(session, {
      storage,
      actor: signedInActor,
    });
    expect(withoutConsent.ok).toBe(false);
    expect(withoutConsent.reason).toBe('consent_required');

    // Grant consent & save
    expect(grantStorageConsent({ storage, actor: signedInActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(true);
    const saved = saveProgressWithConsent(session, { storage, actor: signedInActor });
    expect(saved.ok).toBe(true);
    expect(saved.scope).toBe('user:citizen-42');

    // Guest scope stays isolated
    expect(readStorageConsent({ storage, actor: guestActor })).toBe(false);

    // Reject PII inside session payload
    const piiSave = saveProgressWithConsent(
      { ...session, notes: '1234 5678 9012' },
      { storage, actor: signedInActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Data version & schema version checks
    const loadedOk = loadProgressIfConsented(
      TRANSIT_RESCUE_DATA_VERSION,
      TRANSIT_RESCUE_SCHEMA_VERSION,
      { storage, actor: signedInActor }
    );
    expect(loadedOk.status).toBe('loaded');
    expect(loadedOk.session.scenarioId).toBe('CORRIDOR-PERIURBAN-02');

    const dataMismatch = loadProgressIfConsented(
      '2027.01.0',
      TRANSIT_RESCUE_SCHEMA_VERSION,
      { storage, actor: signedInActor }
    );
    expect(dataMismatch.status).toBe('data_version_mismatch');

    const schemaMismatch = validatePersistedProgress(
      { ...session, schemaVersion: '9.9.9' },
      { expectedSchemaVersion: TRANSIT_RESCUE_SCHEMA_VERSION }
    );
    expect(schemaMismatch.valid).toBe(false);
    expect(schemaMismatch.reason).toBe('schema_mismatch');

    // Reset progress vs delete all
    expect(resetProgressOnly({ storage, actor: signedInActor })).toBe(true);
    expect(
      loadProgressIfConsented(TRANSIT_RESCUE_DATA_VERSION, TRANSIT_RESCUE_SCHEMA_VERSION, {
        storage,
        actor: signedInActor,
      }).status
    ).toBe('empty');
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(true);

    expect(deleteAllTransitData({ storage, actor: signedInActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(false);
  });
});

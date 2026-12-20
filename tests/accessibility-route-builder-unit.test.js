import { describe, expect, it } from 'vitest';
import {
  ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/accessibilityRouteSchema.js';
import {
  ACCESSIBILITY_ROUTE_DATA_VERSION,
  ACCESSIBILITY_ROUTE_SCENARIO_PACK,
} from '../src/data/accessibilityRouteScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeMapState,
  createChallengeSession,
  evaluateAllAccessNeeds,
  evaluateJourneyForProfile,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isChallengeComplete,
  restartCurrentStage,
  revealHint,
  switchAccessProfile,
  switchMode,
  switchScenario,
} from '../src/services/accessibilityRouteEngine.js';
import {
  deleteAllChallengeData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/accessibilityRouteStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Accessibility Route Builder Challenge — Unit Tests (#3537)', () => {
  const refDate = new Date('2026-12-19T00:00:00Z');

  it('validates the full scenario pack, map topology, access profiles, and rejects PII', () => {
    const result = validateScenarioPack(ACCESSIBILITY_ROUTE_SCENARIO_PACK);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);

    const dirtyPack = {
      ...ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      scenarios: {
        ...ACCESSIBILITY_ROUTE_SCENARIO_PACK.scenarios,
        'WARD-BAD': {
          ...ACCESSIBILITY_ROUTE_SCENARIO_PACK.scenarios['WARD-SURYA-01'],
          id: 'WARD-BAD',
          summary: { standard: 'Aadhaar 1234 5678 9012 leak test' },
        },
      },
    };
    const dirtyValidation = validateScenarioPack(dirtyPack);
    expect(dirtyValidation.valid).toBe(false);
    expect(dirtyValidation.errors.some((e) => e.includes('PII'))).toBe(true);

    expect(findSensitivePersonalData({ panNumber: 'ABCDE1234F' }).length).toBeGreaterThan(0);
  });

  it('evaluates dated official source provenance and flags stale & unverified entries', () => {
    const summary = getPackProvenanceSummary(ACCESSIBILITY_ROUTE_SCENARIO_PACK, refDate);
    expect(summary.verifiedCount).toBeGreaterThanOrEqual(4);
    expect(summary.flaggedCount).toBeGreaterThanOrEqual(2);

    const staleSrc = ACCESSIBILITY_ROUTE_SCENARIO_PACK.sources['SRC-STALE-CIRCULAR-2021'];
    const staleCheck = evaluateSourceProvenance(staleSrc, refDate, 180);
    expect(staleCheck.isStale).toBe(true);
    expect(staleCheck.flags).toContain('STALE_SOURCE');

    const unverifiedSrc = ACCESSIBILITY_ROUTE_SCENARIO_PACK.sources['SRC-UNVERIFIED-WARD-NOTE'];
    const unverifiedCheck = evaluateSourceProvenance(unverifiedSrc, refDate, 180);
    expect(unverifiedCheck.isUnverified).toBe(true);
    expect(unverifiedCheck.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('executes deterministic branching, map repairs, access-need journey testing, and stage restart', () => {
    let session = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      scenarioId: 'WARD-SURYA-01',
      referenceDate: refDate,
    });

    const initialMap = computeMapState({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
    });
    expect(initialMap.accessibleCount).toBe(0);
    expect(initialMap.totalSegments).toBe(4);

    const initialWheelchair = evaluateJourneyForProfile({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      profileId: 'wheelchair_mobility',
    });
    expect(initialWheelchair.journeyStatus).toBe('blocked');

    // Reveal hint with zero score penalty
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.score).toBe(0);
    expect(session.revealedHintIds).toContain('hint-s1-1');

    // Apply Stage 1 repairs
    session = applyDecision({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      optionId: 's1-ramp-compliant',
      referenceDate: refDate,
    });
    expect(session.score).toBe(25);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    session = applyDecision({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      optionId: 's1-flush-grate-permanent-ramp',
      referenceDate: refDate,
    });
    expect(session.score).toBe(50);

    const afterStage1Map = computeMapState({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
    });
    expect(afterStage1Map.accessibleCount).toBe(1);

    // Stage restart rolls back Stage 1 cleanly without corrupting session
    const restarted = restartCurrentStage({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
    });
    expect(restarted.score).toBe(0);
    expect(restarted.history.length).toBe(0);
    expect(restarted.currentNodeId).toBe('n1-curb-priority');
  });

  it('completes all 4 stages, unlocks all 4 access-need profiles, and enforces non-inference debrief', () => {
    let session = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      scenarioId: 'WARD-SURYA-01',
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(ACCESSIBILITY_ROUTE_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
          session,
        });
      }
    }

    expect(isChallengeComplete(ACCESSIBILITY_ROUTE_SCENARIO_PACK, session)).toBe(true);
    const allNeeds = evaluateAllAccessNeeds({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
    });
    expect(allNeeds.every((n) => n.journeyStatus === 'pass_accessible')).toBe(true);

    const debrief = getDebriefSummary({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });
    expect(debrief.score).toBe(200);
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
  });

  it('handles scenario/mode/profile switching and plain-language text resolution', () => {
    let session = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      scenarioId: 'WARD-SURYA-01',
      referenceDate: refDate,
    });

    session = switchMode({ session, mode: 'reflection_untimed' });
    expect(session.mode).toBe('reflection_untimed');

    session = switchAccessProfile({ session, profileId: 'low_vision_tactile' });
    expect(session.selectedProfileId).toBe('low_vision_tactile');

    session = switchScenario({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      scenarioId: 'WARD-KAVERI-02',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('WARD-KAVERI-02');
    expect(session.metrics.crossingSafety).toBe(18);

    const block = ACCESSIBILITY_ROUTE_SCENARIO_PACK.nonForecastNotice;
    expect(resolveTextVariant(block, false)).toContain('Fictional Ward Corridors Only');
    expect(resolveTextVariant(block, true)).toContain('Practice Map Only');
  });

  it('enforces explicit-consent storage, actor isolation, data/schema version checks, and reset', () => {
    const storage = createMemoryStorage();
    const actorA = { id: 'citizen-a', role: 'citizen' };
    const actorB = { id: 'citizen-b', role: 'citizen' };

    const session = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Refuses write without consent
    const withoutConsent = saveProgressWithConsent(session, { storage, actor: actorA });
    expect(withoutConsent.ok).toBe(false);
    expect(withoutConsent.reason).toBe('consent_required');

    // Grants consent & saves for actorA without leaking to actorB
    expect(grantStorageConsent({ storage, actor: actorA })).toBe(true);
    expect(readStorageConsent({ storage, actor: actorA })).toBe(true);
    expect(readStorageConsent({ storage, actor: actorB })).toBe(false);

    const saved = saveProgressWithConsent(session, { storage, actor: actorA });
    expect(saved.ok).toBe(true);

    const loadedA = loadProgressIfConsented(
      ACCESSIBILITY_ROUTE_DATA_VERSION,
      ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
      { storage, actor: actorA }
    );
    expect(loadedA.status).toBe('loaded');

    // Version mismatch detection
    const mismatchData = loadProgressIfConsented(
      '2025.01.0',
      ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
      { storage, actor: actorA }
    );
    expect(mismatchData.status).toBe('data_version_mismatch');

    const mismatchSchema = validatePersistedProgress(
      { ...session, schemaVersion: '9.9.9' },
      { expectedSchemaVersion: ACCESSIBILITY_ROUTE_SCHEMA_VERSION }
    );
    expect(mismatchSchema.valid).toBe(false);
    expect(mismatchSchema.reason).toBe('schema_mismatch');

    // Rejects PII in saved payload
    const piiSave = saveProgressWithConsent(
      { ...session, note: '1234 5678 9012' },
      { storage, actor: actorA }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Reset & delete
    expect(resetProgressOnly({ storage, actor: actorA })).toBe(true);
    const afterReset = loadProgressIfConsented(
      ACCESSIBILITY_ROUTE_DATA_VERSION,
      ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
      { storage, actor: actorA }
    );
    expect(afterReset.status).toBe('empty');

    expect(deleteAllChallengeData({ storage, actor: actorA })).toBe(true);
    expect(readStorageConsent({ storage, actor: actorA })).toBe(false);
  });
});

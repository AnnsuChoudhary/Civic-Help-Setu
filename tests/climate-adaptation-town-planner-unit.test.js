import { describe, expect, it } from 'vitest';
import {
  CLIMATE_PLANNER_SCHEMA_VERSION,
  INTERVENTION_TYPES,
  evaluateSourceProvenance,
  findProhibitedLegalClaims,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/climatePlannerSchema.js';
import {
  CLIMATE_PLANNER_DATA_VERSION,
  CLIMATE_PLANNER_SCENARIO_PACK,
} from '../src/data/climatePlannerScenarios.js';
import {
  CLIMATE_ADAPTERS,
  applyLocalisedAdapter,
  validateAllAdapters,
} from '../src/services/climatePlannerAdapters.js';
import {
  advanceStage,
  applyStageDecision,
  buildScenarioReplayTimeline,
  computePlacementSimulation,
  createPlannerSession,
  getDebriefSummary,
  placeIntervention,
  removeIntervention,
  restartCurrentStage,
  restartFullScenario,
  revealHint,
  submitPlacementStage,
  switchAdapter,
} from '../src/services/climatePlannerEngine.js';
import {
  CLIMATE_PLANNER_STORAGE_KEY,
  deleteAllPlannerData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/climatePlannerStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Climate Adaptation Town Planner — Unit Tests (#3534)', () => {
  it('validates the synthetic scenario pack, all 5 intervention types, and all climate adapters', () => {
    const packResult = validateScenarioPack(CLIMATE_PLANNER_SCENARIO_PACK);
    expect(packResult.valid).toBe(true);
    expect(packResult.errors).toEqual([]);

    const typesCovered = new Set(
      CLIMATE_PLANNER_SCENARIO_PACK.interventions.map((item) => item.type)
    );
    INTERVENTION_TYPES.forEach((requiredType) => {
      expect(typesCovered.has(requiredType)).toBe(true);
    });

    const adapterResult = validateAllAdapters(CLIMATE_ADAPTERS);
    expect(adapterResult.valid).toBe(true);
  });

  it('rejects sensitive PII keys/values and prohibited legal/entitlement over-claims', () => {
    const piiFindings = findSensitivePersonalData({
      aadhaar: '1234 5678 9012',
      ifscCode: 'SBIN0001234',
      note: 'User UPI is testuser@oksbi',
    });
    expect(piiFindings.length).toBeGreaterThanOrEqual(3);

    const legalFindings = findProhibitedLegalClaims({
      summary: 'Completing this ward grants legally binding entitlement to compensation.',
    });
    expect(legalFindings.length).toBe(1);
  });

  it('evaluates dated official sources, jurisdiction, 180-day staleness, and unverified observations', () => {
    const refDate = new Date('2026-12-21T00:00:00Z');
    const fresh = evaluateSourceProvenance(
      CLIMATE_PLANNER_SCENARIO_PACK.sources.ndma_heat_action_2024,
      { referenceDate: refDate }
    );
    expect(fresh.isVerifiedOfficial).toBe(true);
    expect(fresh.isStale).toBe(false);
    expect(fresh.flags).toEqual([]);

    const stale = evaluateSourceProvenance(
      CLIMATE_PLANNER_SCENARIO_PACK.sources.state_canopy_circular_stale,
      { referenceDate: refDate }
    );
    expect(stale.isVerifiedOfficial).toBe(true);
    expect(stale.isStale).toBe(true);
    expect(stale.flags).toContain('STALE_SOURCE');

    const unverified = evaluateSourceProvenance(
      CLIMATE_PLANNER_SCENARIO_PACK.sources.community_field_observation_unverified,
      { referenceDate: refDate }
    );
    expect(unverified.isUnverified).toBe(true);
    expect(unverified.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('enforces budget & slot constraints and computes deterministic placement synergies & trade-offs', () => {
    let session = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-surajpur-canal',
    });

    // Place Water Point + Drainage in same zone -> Soakaway synergy
    let res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_water_standpost');
    expect(res.error).toBeNull();
    session = res.session;

    res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_bioswale_drainage');
    expect(res.error).toBeNull();
    session = res.session;

    // Zone slot limit is 2 -> 3rd placement must fail cleanly
    const overSlot = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_shade_canopy');
    expect(overSlot.error).toContain('Zone capacity reached');

    // Place Cooling Space without Accessible Route -> Stranded Cooling trade-off
    res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_anganwadi_hub', 'int_cooling_space');
    expect(res.error).toBeNull();
    session = res.session;

    const simMid = computePlacementSimulation(CLIMATE_PLANNER_SCENARIO_PACK, session);
    expect(simMid.spentLakhs).toBe(14);
    expect(simMid.remainingLakhs).toBe(8);
    expect(simMid.synergies.some((s) => s.id.includes('syn_soakaway'))).toBe(true);
    expect(simMid.tradeoffs.some((t) => t.id === 'tradeoff_stranded_cooling')).toBe(true);

    // Add Shade + Accessible Route in zone_health_corridor -> removes stranded cooling trade-off & adds corridor synergy
    res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_health_corridor', 'int_accessible_route');
    session = res.session;
    res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_health_corridor', 'int_shade_canopy');
    expect(res.error).toContain('Budget constraint'); // 14 + 5 + 4 = 23 > 22!

    // Remove cooling space and place shade instead to verify remove + budget fit
    session = removeIntervention(session, 'zone_anganwadi_hub', 'int_cooling_space');
    res = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_health_corridor', 'int_shade_canopy');
    expect(res.error).toBeNull();
    session = res.session;

    const simFinal = computePlacementSimulation(CLIMATE_PLANNER_SCENARIO_PACK, session);
    expect(simFinal.withinBudget).toBe(true);
    expect(simFinal.synergies.some((s) => s.id.includes('syn_shaded_path'))).toBe(true);
  });

  it('evaluates deterministic branching, non-punitive hints, scenario replay, and non-inference guarantees', () => {
    let session = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-surajpur-canal',
    });

    session = revealHint(session, 'hint_w14_s1_1');
    expect(session.revealedHintIds).toEqual(['hint_w14_s1_1']);
    expect(session.score).toBe(0);

    // Stage 1
    const s1 = applyStageDecision(session, CLIMATE_PLANNER_SCENARIO_PACK, 'opt_w14_s1_integrated');
    expect(s1.error).toBeNull();
    session = advanceStage(s1.session, CLIMATE_PLANNER_SCENARIO_PACK);

    // Stage 2
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_shade_canopy').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_water_standpost').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_canal_basti', 'int_bioswale_drainage').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_health_corridor', 'int_accessible_route').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_anganwadi_hub', 'int_cooling_space').session;

    const s2 = submitPlacementStage(session, CLIMATE_PLANNER_SCENARIO_PACK);
    expect(s2.error).toBeNull();
    expect(s2.session.score).toBeGreaterThan(30);
    session = advanceStage(s2.session, CLIMATE_PLANNER_SCENARIO_PACK);

    // Stage 3
    const s3 = applyStageDecision(session, CLIMATE_PLANNER_SCENARIO_PACK, 'opt_w14_s3_hybrid_resilience');
    expect(s3.error).toBeNull();
    session = advanceStage(s3.session, CLIMATE_PLANNER_SCENARIO_PACK);
    expect(session.currentStageId).toBe('stage_4_debrief');

    // Scenario Replay & Non-Inference
    const timeline = buildScenarioReplayTimeline(CLIMATE_PLANNER_SCENARIO_PACK, session);
    expect(timeline.length).toBe(4); // baseline + 3 stage snapshots
    expect(timeline[0].stageId).toBe('baseline');

    const debrief = getDebriefSummary(CLIMATE_PLANNER_SCENARIO_PACK, session, {
      referenceDate: new Date('2026-12-21T00:00:00Z'),
    });
    expect(debrief.untimed).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();

    // Restart stage & full restart
    const restarted = restartFullScenario(session, CLIMATE_PLANNER_SCENARIO_PACK);
    expect(restarted.score).toBe(0);
    expect(restarted.history).toEqual([]);
    expect(restartCurrentStage(session, CLIMATE_PLANNER_SCENARIO_PACK).currentStageId).toBe('stage_4_debrief');
  });

  it('applies localised climate adapters, handles unavailable adapters, and resolves plain/locale text', () => {
    const baseScenario = CLIMATE_PLANNER_SCENARIO_PACK.scenarios['ward-surajpur-canal'];
    const semiArid = applyLocalisedAdapter(baseScenario, 'semi-arid-water-scarce');
    expect(semiArid.status).toBe('ready');
    expect(semiArid.adaptedScenario.climateConstraints.maxWaterDrawUnits).toBe(
      baseScenario.climateConstraints.maxWaterDrawUnits - 1
    );

    const unavailable = applyLocalisedAdapter(baseScenario, 'mountain-cold-draft');
    expect(unavailable.status).toBe('unavailable_adapter');

    const intervention = CLIMATE_PLANNER_SCENARIO_PACK.interventions[0];
    expect(resolveTextVariant(intervention.name, true, null, 'en')).toBe(intervention.name.plain);
    expect(resolveTextVariant(intervention.name, false, null, 'hi')).toBe(intervention.name.locales.hi);
  });

  it('enforces consent-gated storage, schema/data-version validation, reset, and full deletion', () => {
    const storage = createMemoryStorage();
    expect(STORAGE_INVENTORY_ALLOWLIST[CLIMATE_PLANNER_STORAGE_KEY]).toBeTruthy();

    let session = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-surajpur-canal',
    });

    // Blocked before consent
    expect(saveProgressWithConsent(session, { storage, actor: 'u1' }).reason).toBe('no_consent');

    // Grant consent & save
    grantStorageConsent(true, { storage, actor: 'u1' });
    expect(readStorageConsent({ storage, actor: 'u1' })).toBe(true);
    session = switchAdapter(session, 'coastal-humid-delta');
    expect(saveProgressWithConsent(session, { storage, actor: 'u1' }).saved).toBe(true);

    // Load succeeds with matching versions
    const loaded = loadProgressIfConsented(
      CLIMATE_PLANNER_DATA_VERSION,
      CLIMATE_PLANNER_SCHEMA_VERSION,
      { storage, actor: 'u1' }
    );
    expect(loaded.status).toBe('ok');
    expect(loaded.session.adapterId).toBe('coastal-humid-delta');

    // Data-version & schema-version mismatch rejected safely
    const dataMismatch = loadProgressIfConsented('2099.01.01-r9', CLIMATE_PLANNER_SCHEMA_VERSION, {
      storage,
      actor: 'u1',
    });
    expect(dataMismatch.status).toBe('incompatible');
    expect(dataMismatch.reason).toBe('DATA_VERSION_MISMATCH');

    expect(validatePersistedProgress({ schemaVersion: '9.9.9' }, CLIMATE_PLANNER_DATA_VERSION).reason).toBe(
      'UNSUPPORTED_SCHEMA_VERSION'
    );

    // Reset clears session but keeps consent; deleteAll removes both
    resetProgressOnly({ storage, actor: 'u1' });
    expect(
      loadProgressIfConsented(CLIMATE_PLANNER_DATA_VERSION, CLIMATE_PLANNER_SCHEMA_VERSION, {
        storage,
        actor: 'u1',
      }).status
    ).toBe('empty');

    deleteAllPlannerData({ storage, actor: 'u1' });
    expect(readStorageConsent({ storage, actor: 'u1' })).toBe(false);
  });
});

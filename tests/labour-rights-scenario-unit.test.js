import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_STALE_AFTER_DAYS,
  LABOUR_RIGHTS_SCHEMA_VERSION,
  SIMULATOR_MODES,
  WORKPLACE_DIMENSIONS,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/labourRightsSchema.js';
import {
  LABOUR_RIGHTS_DATA_VERSION,
  LABOUR_RIGHTS_SCENARIO_PACK,
} from '../src/data/labourRightsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeReadinessSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getJurisdictionSources,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/labourRightsEngine.js';
import {
  deleteAllScenarioData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/labourRightsStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Labour Rights Scenario Engine — Unit Tests (#3542)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates the bundled synthetic workplace scenario pack with zero PII findings', () => {
    const validation = validateScenarioPack(LABOUR_RIGHTS_SCENARIO_PACK);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(findSensitivePersonalData(LABOUR_RIGHTS_SCENARIO_PACK)).toEqual([]);
  });

  it('rejects non-synthetic packs, unknown source IDs, unreachable nodes, and sensitive PII', () => {
    const invalidPack = {
      ...LABOUR_RIGHTS_SCENARIO_PACK,
      syntheticOnly: false,
      sources: {
        ...LABOUR_RIGHTS_SCENARIO_PACK.sources,
      },
      levels: [
        {
          ...LABOUR_RIGHTS_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...LABOUR_RIGHTS_SCENARIO_PACK.levels[0].nodes[0],
              options: [
                {
                  ...LABOUR_RIGHTS_SCENARIO_PACK.levels[0].nodes[0].options[0],
                  evidenceSourceIds: ['src-missing-id'],
                  nextNodeId: 'non-existent-node',
                },
                LABOUR_RIGHTS_SCENARIO_PACK.levels[0].nodes[0].options[1],
              ],
            },
          ],
        },
      ],
    };

    const res = validateScenarioPack(invalidPack);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('syntheticOnly'))).toBe(true);
    expect(res.errors.some((e) => e.includes('unknown source'))).toBe(true);
    expect(res.errors.some((e) => e.includes('missing nextNodeId'))).toBe(true);

    const pii = findSensitivePersonalData({
      note: 'Sample 1234 5678 9012',
      ifscCode: 'SBIN0001234',
      aadhaarNumber: '999999999999',
    });
    expect(pii.length).toBeGreaterThanOrEqual(3);
  });

  it('evaluates dated official references, jurisdiction matching, stale (>180d) and unverified flags', () => {
    const provenanceSummary = getPackProvenanceSummary(
      LABOUR_RIGHTS_SCENARIO_PACK,
      refDate
    );

    expect(provenanceSummary.hasFlaggedSources).toBe(true);
    expect(provenanceSummary.staleOfficial.map((s) => s.source.id)).toContain(
      'src-stale-state-circular'
    );
    expect(provenanceSummary.unverifiedInputs.map((s) => s.source.id)).toContain(
      'src-unverified-forum-tip'
    );

    const staleEval = evaluateSourceProvenance(
      LABOUR_RIGHTS_SCENARIO_PACK.sources['src-stale-state-circular'],
      refDate,
      DEFAULT_STALE_AFTER_DAYS
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const mhSources = getJurisdictionSources(
      LABOUR_RIGHTS_SCENARIO_PACK,
      'WORKPLACE-MH-GARMENT-01',
      refDate
    ).map((item) => item.source.id);
    expect(mhSources).toContain('src-mh-mahakamgar');
    expect(mhSources).not.toContain('src-dl-labour');

    const dlSources = getJurisdictionSources(
      LABOUR_RIGHTS_SCENARIO_PACK,
      'WORKPLACE-DL-LOGISTICS-02',
      refDate
    ).map((item) => item.source.id);
    expect(dlSources).toContain('src-dl-labour');
    expect(dlSources).not.toContain('src-mh-mahakamgar');
  });

  it('supports deterministic intra-stage branching, bounded scoring, zero-penalty hints, and stage restart', () => {
    let session = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      scenarioId: 'WORKPLACE-MH-GARMENT-01',
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    // Reveal hint without reducing score
    session = revealHint({ session, hintId: 'hint-w1-1' });
    expect(session.revealedHintIds).toContain('hint-w1-1');
    expect(session.score).toBe(0);

    // Branch A: Preferred choice routes to w1-followup-safe
    const safeBranch = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session,
      optionId: 'w1-opt-written-audit',
      referenceDate: refDate,
    });
    expect(safeBranch.currentNodeId).toBe('w1-followup-safe');
    expect(safeBranch.score).toBe(25);
    expect(safeBranch.lastDecision.chosenWasPreferred).toBe(true);
    expect(safeBranch.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);

    // Branch B: Risky choice routes to w1-followup-pressure
    const pressureBranch = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session,
      optionId: 'w1-opt-share-pin',
      referenceDate: refDate,
    });
    expect(pressureBranch.currentNodeId).toBe('w1-followup-pressure');
    expect(pressureBranch.score).toBe(0);
    expect(pressureBranch.lastDecision.chosenWasPreferred).toBe(false);
    expect(pressureBranch.lastDecision.preferredOptionId).toBe('w1-opt-written-audit');

    // Bounded dimensions remain strictly within 0..100
    for (const dim of WORKPLACE_DIMENSIONS) {
      expect(safeBranch.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(safeBranch.metrics[dim]).toBeLessThanOrEqual(100);
    }

    // Complete stage 1, advance to stage 2, make a decision, then restart only stage 2
    const stage1Done = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: safeBranch,
      optionId: 'w1-safe-notice-labour',
      referenceDate: refDate,
    });
    expect(stage1Done.completedLevelIds).toContain('level-wage-delays');

    const stage2Start = advanceToNextStage({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: stage1Done,
    });
    expect(stage2Start.currentLevelId).toBe('level-unsafe-conditions');

    const stage2Decision = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: stage2Start,
      optionId: 'u1-opt-work-fast',
      referenceDate: refDate,
    });
    const restartedStage2 = restartCurrentStage({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: stage2Decision,
    });
    expect(restartedStage2.currentLevelId).toBe('level-unsafe-conditions');
    expect(restartedStage2.currentNodeId).toBe('u1-initial');
    expect(restartedStage2.score).toBe(stage1Done.score);
    expect(restartedStage2.metrics).toEqual(stage1Done.metrics);
  });

  it('completes all 4 stages deterministically and enforces strict educational non-inference debrief', () => {
    let session = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      scenarioId: 'WORKPLACE-DL-LOGISTICS-02',
      referenceDate: refDate,
    });

    session = switchMode({
      session,
      mode: SIMULATOR_MODES.CHALLENGE_REFLECTION,
    });
    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);

    const ordered = getOrderedLevels(LABOUR_RIGHTS_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (!session.completedLevelIds.includes(lvl.id) && guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        expect(node).toBeTruthy();
        session = applyDecision({
          pack: LABOUR_RIGHTS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      expect(session.completedLevelIds).toContain(lvl.id);
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: LABOUR_RIGHTS_SCENARIO_PACK,
          session,
        });
      }
    }

    expect(isSimulationComplete(LABOUR_RIGHTS_SCENARIO_PACK, session)).toBe(true);
    const readiness = computeReadinessSnapshot(session.metrics);
    expect(readiness.educationalOnly).toBe(true);
    expect(readiness.notLegalAdvice).toBe(true);

    const debrief = getDebriefSummary({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.notLegalAdvice).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.preferredChoicesCount).toBe(8);
  });

  it('enforces consent-gated storage, actor scoping, schema/data-version checks, and clean reset', () => {
    const guestActor = null;
    const signedInActor = { id: 'citizen-99', role: 'citizen' };
    const session = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Blocked without consent
    expect(readStorageConsent({ storage, actor: guestActor })).toBe(false);
    expect(saveProgressWithConsent(session, { storage, actor: guestActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Consent granted for signed-in actor does not leak into guest scope
    grantStorageConsent({ storage, actor: signedInActor });
    expect(saveProgressWithConsent(session, { storage, actor: signedInActor }).ok).toBe(true);
    expect(
      loadProgressIfConsented(
        LABOUR_RIGHTS_DATA_VERSION,
        LABOUR_RIGHTS_SCHEMA_VERSION,
        { storage, actor: guestActor }
      ).status
    ).toBe('no_consent');

    // Loaded cleanly for matching schema and data version
    const loaded = loadProgressIfConsented(
      LABOUR_RIGHTS_DATA_VERSION,
      LABOUR_RIGHTS_SCHEMA_VERSION,
      { storage, actor: signedInActor }
    );
    expect(loaded.status).toBe('loaded');

    // Rejects mismatched dataVersion and schemaVersion cleanly
    const staleDataLoad = loadProgressIfConsented(
      '2025.01.0',
      LABOUR_RIGHTS_SCHEMA_VERSION,
      { storage, actor: signedInActor }
    );
    expect(staleDataLoad.status).toBe('data_version_mismatch');

    const schemaMismatch = validatePersistedProgress(
      { ...session, schemaVersion: '0.9.0' },
      { expectedSchemaVersion: LABOUR_RIGHTS_SCHEMA_VERSION }
    );
    expect(schemaMismatch.valid).toBe(false);
    expect(schemaMismatch.reason).toBe('schema_mismatch');

    // Rejects sensitive PII in storage
    const piiSave = saveProgressWithConsent(
      { ...session, notes: '1234 5678 9012' },
      { storage, actor: signedInActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Reset & full wipe
    expect(resetProgressOnly({ storage, actor: signedInActor })).toBe(true);
    expect(
      loadProgressIfConsented(
        LABOUR_RIGHTS_DATA_VERSION,
        LABOUR_RIGHTS_SCHEMA_VERSION,
        { storage, actor: signedInActor }
      ).status
    ).toBe('empty');

    expect(deleteAllScenarioData({ storage, actor: signedInActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(false);
  });

  it('switches unavailable scenarios cleanly and resolves plain-language & i18n text variants', () => {
    const baseSession = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      referenceDate: refDate,
    });
    const unavailable = switchScenario({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: baseSession,
      scenarioId: 'WORKPLACE-KA-SITE-03',
      referenceDate: refDate,
    });
    const blockedDecision = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: unavailable,
      optionId: 'w1-opt-written-audit',
      referenceDate: refDate,
    });
    expect(blockedDecision.history).toHaveLength(0);

    const sampleBlock = {
      standard: 'Submit written request',
      plain: 'Ask in writing',
      i18nKey: 'labourRights.sample',
    };
    expect(resolveTextVariant(sampleBlock, false)).toBe('Submit written request');
    expect(resolveTextVariant(sampleBlock, true)).toBe('Ask in writing');
    expect(
      resolveTextVariant(sampleBlock, true, (key) =>
        key === 'labourRights.sample_plain' ? 'Translated Plain' : key
      )
    ).toBe('Translated Plain');
  });
});

import { describe, expect, it } from 'vitest';
import {
  COMMUNICATION_DIMENSIONS,
  OUTBREAK_SIM_SCHEMA_VERSION,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/outbreakSimulatorSchema.js';
import {
  OUTBREAK_SIM_DATA_VERSION,
  OUTBREAK_SIM_SCENARIO_PACK,
} from '../src/data/outbreakSimulatorScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeCommunicationSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/outbreakSimulatorEngine.js';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/outbreakSimulatorStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Health Outbreak Information Simulator — Unit Tests (#3540)', () => {
  const refDate = new Date('2026-12-19T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(OUTBREAK_SIM_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingNonClinicalFlag = {
      ...OUTBREAK_SIM_SCENARIO_PACK,
      nonClinicalOnly: false,
    };
    expect(validateScenarioPack(missingNonClinicalFlag).valid).toBe(false);

    const forecastAssumptionPack = {
      ...OUTBREAK_SIM_SCENARIO_PACK,
      assumptions: [
        {
          ...OUTBREAK_SIM_SCENARIO_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(forecastAssumptionPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...OUTBREAK_SIM_SCENARIO_PACK,
      levels: [
        {
          ...OUTBREAK_SIM_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...OUTBREAK_SIM_SCENARIO_PACK.levels[0].nodes[0],
              options: OUTBREAK_SIM_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-anonymised-count-check' })
              ),
            },
            {
              ...OUTBREAK_SIM_SCENARIO_PACK.levels[0].nodes[1],
              options: OUTBREAK_SIM_SCENARIO_PACK.levels[0].nodes[1].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-voice-note-triage' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('rejects sensitive personal data keys and patterns in packs and payloads', () => {
    expect(findSensitivePersonalData(OUTBREAK_SIM_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      notes: 'Aadhaar 1234 5678 9012, IFSC SBIN0001234, PAN ABCDE1234F',
      bankAccount: '9988776655',
      patientName: 'Test Name',
      otp: '123456',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(OUTBREAK_SIM_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(4);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-IDSP-ARCHIVE-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-FORWARDED-VOICE-NOTE');

    const staleEval = evaluateSourceProvenance(
      OUTBREAK_SIM_SCENARIO_PACK.sources['SRC-IDSP-ARCHIVE-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      OUTBREAK_SIM_SCENARIO_PACK.sources['SRC-FORWARDED-VOICE-NOTE'],
      refDate
    );
    expect(unverifiedEval.isFlagged).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 5-dimension scoring, zero-penalty hints, and stage restart', () => {
    let session = createSimulationSession({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      scenarioId: 'DISTRICT-NANDIPUR-01',
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    const initialMetrics = { ...session.metrics };
    session = revealHint({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      nodeId: 's1-voice-note-triage',
    });
    expect(session.revealedHintsByNode['s1-voice-note-triage']).toEqual(['h-s1-1']);
    expect(session.totalPoints).toBe(0);
    expect(session.metrics).toEqual(initialMetrics);

    session = applyDecision({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      optionId: 'opt-s1-verify-and-label',
      referenceDate: refDate,
    });
    expect(session.totalPoints).toBe(25);
    expect(session.currentNodeId).toBe('s1-anonymised-count-check');
    expect(session.lastFeedback.isPreferred).toBe(true);
    expect(session.lastFeedback.preferredEvidenceSummary).toBeTruthy();

    session = applyDecision({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      optionId: 'opt-s1-protect-anonymity',
      referenceDate: refDate,
    });
    expect(session.awaitingStageAdvance).toBe(true);
    expect(session.completedLevelIds).toEqual(['stage-1-rumour-triage']);

    // Restart stage 1 cleanly restores baseline
    const restarted = restartCurrentStage({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
    });
    expect(restarted.totalPoints).toBe(0);
    expect(restarted.metrics).toEqual(initialMetrics);
    expect(restarted.currentNodeId).toBe('s1-voice-note-triage');
    expect(restarted.completedLevelIds).toEqual([]);
  });

  it('completes all 4 stages deterministically and enforces non-clinical / non-inference debrief guarantees', () => {
    let session = createSimulationSession({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      scenarioId: 'DISTRICT-KAVERI-02',
      referenceDate: refDate,
    });

    session = switchMode({ session, mode: SIMULATOR_MODES.SELF_PACED_REVIEW });
    expect(session.mode).toBe(SIMULATOR_MODES.SELF_PACED_REVIEW);

    const ordered = getOrderedLevels(OUTBREAK_SIM_SCENARIO_PACK);
    expect(ordered.length).toBe(4);

    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      while (!session.awaitingStageAdvance && session.currentNodeId) {
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        session = applyDecision({
          pack: OUTBREAK_SIM_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      session = advanceToNextStage({ pack: OUTBREAK_SIM_SCENARIO_PACK, session });
    }

    expect(isSimulationComplete(OUTBREAK_SIM_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });

    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.medicalAdviceProvided).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.totalDecisions).toBe(8);
    expect(debrief.preferredChoicesCount).toBe(8);
    expect(debrief.totalPoints).toBe(200);
    expect(debrief.flaggedSourcesEncountered.length).toBeGreaterThanOrEqual(2);
    expect(debrief.verifiedSourcesUsed.length).toBeGreaterThanOrEqual(3);

    const snapshot = computeCommunicationSnapshot(debrief.metrics);
    expect(snapshot.educationalOnly).toBe(true);
    expect(snapshot.medicalAdviceProvided).toBe(false);
    for (const dim of COMMUNICATION_DIMENSIONS) {
      expect(debrief.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(debrief.metrics[dim]).toBeLessThanOrEqual(100);
    }
  });

  it('persists progress only with explicit consent, rejects PII & version mismatches, and supports reset/delete', () => {
    const storage = createMemoryStorage();
    const actor = { id: 'citizen-42', role: 'citizen' };
    expect(resolveStorageScope(null)).toBe('guest');
    expect(resolveStorageScope(actor)).toBe('user:citizen-42');

    let session = createSimulationSession({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      referenceDate: refDate,
    });
    session = applyDecision({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      optionId: 'opt-s1-verify-and-label',
      referenceDate: refDate,
    });

    // Refuses write without consent
    const withoutConsent = saveProgressWithConsent(session, { storage, actor });
    expect(withoutConsent).toEqual({ ok: false, reason: 'consent_required' });

    // Grants consent and saves
    expect(grantStorageConsent({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(true);
    expect(saveProgressWithConsent(session, { storage, actor }).ok).toBe(true);

    // Rejects PII in persisted payload
    const piiAttempt = saveProgressWithConsent(
      { ...session, notes: 'Aadhaar 1234 5678 9012' },
      { storage, actor }
    );
    expect(piiAttempt.ok).toBe(false);
    expect(piiAttempt.reason).toBe('sensitive_data_rejected');

    // Loads matching dataVersion & schemaVersion
    const loaded = loadProgressIfConsented(
      OUTBREAK_SIM_DATA_VERSION,
      OUTBREAK_SIM_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.totalPoints).toBe(25);

    // Rejects mismatched dataVersion and clears stale payload
    const mismatch = loadProgressIfConsented('2025.01.0', OUTBREAK_SIM_SCHEMA_VERSION, {
      storage,
      actor,
    });
    expect(mismatch.status).toBe('data_version_mismatch');
    expect(mismatch.session).toBeNull();

    // Schema mismatch check
    const schemaCheck = validatePersistedProgress(
      { ...session, schemaVersion: '9.9.9' },
      { expectedSchemaVersion: OUTBREAK_SIM_SCHEMA_VERSION }
    );
    expect(schemaCheck.valid).toBe(false);
    expect(schemaCheck.reason).toBe('schema_mismatch');

    // Reset & full deletion
    saveProgressWithConsent(session, { storage, actor });
    expect(resetProgressOnly({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(true);
    expect(deleteAllSimulatorData({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(false);
  });

  it('switches scenarios cleanly and resolves plain-language and i18n text variants', () => {
    const s1 = createSimulationSession({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      scenarioId: 'DISTRICT-NANDIPUR-01',
      referenceDate: refDate,
    });
    const s2 = switchScenario({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session: s1,
      scenarioId: 'DISTRICT-KAVERI-02',
      referenceDate: refDate,
    });
    expect(s2.scenarioId).toBe('DISTRICT-KAVERI-02');
    expect(s2.metrics.nonClinicalSafety).toBe(65);

    const block = {
      standard: 'Standard technical wording',
      plain: 'Simple plain wording',
      i18nKey: 'outbreakSim.sample',
    };
    expect(resolveTextVariant(block, false)).toBe('Standard technical wording');
    expect(resolveTextVariant(block, true)).toBe('Simple plain wording');
    const mockT = (key) => (key === 'outbreakSim.sample_plain' ? 'Localised plain' : key);
    expect(resolveTextVariant(block, true, mockT)).toBe('Localised plain');
  });
});

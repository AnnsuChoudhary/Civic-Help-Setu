import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STALE_AFTER_DAYS,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  VENDOR_SIM_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validateScenarioPack,
} from '../src/data/streetVendorSimulatorSchema.js';
import {
  STREET_VENDOR_SIM_DATA_VERSION,
  STREET_VENDOR_SIMULATOR_PACK,
} from '../src/data/streetVendorSimulatorScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeLivelihoodBalanceIndex,
  createSimulationSession,
  gatherEvidence,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  inspectDialogue,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchUlbConfig,
} from '../src/services/streetVendorSimulatorEngine.js';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/streetVendorSimulatorStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Street Vendor Livelihood Simulator — Unit Tests (#3543)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled scenario pack and rejects invalid or sensitive payloads', () => {
    const validRes = validateScenarioPack(STREET_VENDOR_SIMULATOR_PACK);
    expect(validRes.valid).toBe(true);
    expect(validRes.errors).toEqual([]);

    const tamperedPack = {
      ...STREET_VENDOR_SIMULATOR_PACK,
      syntheticOnly: false,
    };
    expect(validateScenarioPack(tamperedPack).valid).toBe(false);

    const piiFindings = findSensitivePersonalData({
      note: 'Vendor Aadhaar 4321 8765 1234 and IFSC SBIN0001234',
      bankAccount: '1234567890',
    });
    expect(piiFindings.length).toBeGreaterThanOrEqual(3);
  });

  it('resolves standard, plain-language, and i18n text variants cleanly', () => {
    const block = {
      standard: 'Section 18 30-day statutory notice',
      plain: 'Written 30-day move notice required by law',
      i18nKey: 'vendorSim.sampleKey',
    };
    expect(resolveTextVariant(block, false)).toBe('Section 18 30-day statutory notice');
    expect(resolveTextVariant(block, true)).toBe('Written 30-day move notice required by law');

    const mockT = (key, fallback) =>
      key === 'vendorSim.sampleKey_plain' ? 'Translated plain text' : fallback;
    expect(resolveTextVariant(block, true, mockT)).toBe('Translated plain text');
  });

  it('evaluates source provenance freshness and flags stale & unverified sources', () => {
    const summary = getPackProvenanceSummary(
      STREET_VENDOR_SIMULATOR_PACK,
      refDate,
      DEFAULT_STALE_AFTER_DAYS,
      'ULB-DEL-01'
    );
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBeGreaterThanOrEqual(3);
    expect(summary.staleOfficial.some((s) => s.source.id === 'src-stale-fee-circular-2025')).toBe(
      true
    );
    expect(summary.unverifiedInputs.some((s) => s.source.id === 'src-unverified-chat-rumor')).toBe(
      true
    );

    const unverifiedEval = evaluateSourceProvenance(
      STREET_VENDOR_SIMULATOR_PACK.sources['src-unverified-chat-rumor'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');

    const staleEval = evaluateSourceProvenance(
      STREET_VENDOR_SIMULATOR_PACK.sources['src-stale-fee-circular-2025'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');
  });

  it('tracks evidence gathering, stakeholder consultation, zero-penalty hints, and mode switching', () => {
    let session = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      ulbConfigId: 'ULB-MH-02',
      referenceDate: refDate,
    });

    session = gatherEvidence({ session, evidenceId: 'ev-tvc-survey-slip' });
    session = gatherEvidence({ session, evidenceId: 'ev-tvc-survey-slip' }); // idempotent
    session = inspectDialogue({ session, dialogueId: 'dlg-tvc-survey' });
    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = switchMode({ session, mode: SIMULATOR_MODES.GUIDED_CHALLENGE });

    expect(session.gatheredEvidenceIds).toEqual(['ev-tvc-survey-slip']);
    expect(session.inspectedDialogueIds).toEqual(['dlg-tvc-survey']);
    expect(session.revealedHintIds).toEqual(['hint-s1-1']);
    expect(session.score).toBe(0);
    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
  });

  it('computes deterministic branching, bounded metrics, stage restart, and non-inference debrief', () => {
    const orderedLevels = getOrderedLevels(STREET_VENDOR_SIMULATOR_PACK);
    expect(orderedLevels).toHaveLength(4);

    let session = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      ulbConfigId: 'ULB-DEL-01',
      referenceDate: refDate,
    });

    // Stage 1: choose non-preferred option first, then restart Stage 1
    session = applyDecision({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      session,
      optionId: 's1-n1-opt-broker',
      referenceDate: refDate,
    });
    expect(session.lastDecision.chosenWasPreferred).toBe(false);
    expect(session.lastDecision.preferredOptionId).toBe('s1-n1-opt-official');
    expect(session.score).toBe(0);

    session = restartCurrentStage({ pack: STREET_VENDOR_SIMULATOR_PACK, session });
    expect(session.history).toHaveLength(0);
    expect(session.currentNodeId).toBe('s1-n1');

    // Play full optimal journey across all 4 stages
    const optimalPath = [
      ['s1-n1-opt-official', 's1-n2-opt-stationary'],
      ['s2-n1-opt-clearance', 's2-n2-opt-tvc-protocol'],
      ['s3-n1-opt-challan', 's3-n2-opt-sec19'],
      ['s4-n1-opt-sec18', 's4-n2-opt-package'],
    ];

    optimalPath.forEach((stageOpts, idx) => {
      stageOpts.forEach((optId) => {
        session = applyDecision({
          pack: STREET_VENDOR_SIMULATOR_PACK,
          session,
          optionId: optId,
          referenceDate: refDate,
        });
      });
      if (idx < optimalPath.length - 1) {
        session = advanceToNextStage({ pack: STREET_VENDOR_SIMULATOR_PACK, session });
      }
    });

    expect(isSimulationComplete(STREET_VENDOR_SIMULATOR_PACK, session)).toBe(true);
    for (const dim of PLANNING_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }

    const debrief = getDebriefSummary({
      pack: STREET_VENDOR_SIMULATOR_PACK,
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
    expect(debrief.preferredChoicesCount).toBe(8);
    expect(debrief.totalDecisions).toBe(8);
    expect(debrief.livelihoodIndex).toBe(computeLivelihoodBalanceIndex(session.metrics));
  });

  it('blocks gameplay decisions when switched to an unavailable State/ULB configuration', () => {
    let session = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      ulbConfigId: 'ULB-DEL-01',
      referenceDate: refDate,
    });
    session = switchUlbConfig({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      session,
      ulbConfigId: 'ULB-PEND-04',
      referenceDate: refDate,
    });
    const afterAttempt = applyDecision({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      session,
      optionId: 's1-n1-opt-official',
      referenceDate: refDate,
    });
    expect(afterAttempt.history).toHaveLength(0);
    expect(afterAttempt.score).toBe(0);
  });

  it('enforces explicit consent, actor scoping, PII rejection, and schema/data-version checks in storage', () => {
    const storage = createMemoryStorage();
    const guestActor = null;
    const signedInActor = { id: 'citizen-42', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(signedInActor)).toBe('user:citizen-42');

    const session = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      referenceDate: refDate,
    });

    // Refuses write without consent
    expect(saveProgressWithConsent(session, { storage, actor: signedInActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    grantStorageConsent({ storage, actor: signedInActor });
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: guestActor })).toBe(false);

    // Rejects PII even when consent is granted
    const piiSave = saveProgressWithConsent(
      { ...session, aadhaar: '1234 5678 9012' },
      { storage, actor: signedInActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Saves cleanly for valid synthetic session
    const okSave = saveProgressWithConsent(session, { storage, actor: signedInActor });
    expect(okSave.ok).toBe(true);

    const loadedOk = loadProgressIfConsented(
      STREET_VENDOR_SIM_DATA_VERSION,
      VENDOR_SIM_SCHEMA_VERSION,
      { storage, actor: signedInActor }
    );
    expect(loadedOk.status).toBe('loaded');

    // Rejects dataVersion & schemaVersion mismatches
    const wrongData = loadProgressIfConsented('2025.01.0', VENDOR_SIM_SCHEMA_VERSION, {
      storage,
      actor: signedInActor,
    });
    expect(wrongData.status).toBe('data_version_mismatch');

    const wrongSchema = loadProgressIfConsented(STREET_VENDOR_SIM_DATA_VERSION, '2.0.0', {
      storage,
      actor: signedInActor,
    });
    expect(wrongSchema.status).toBe('schema_mismatch');

    // Reset & full deletion
    expect(resetProgressOnly({ storage, actor: signedInActor })).toBe(true);
    expect(
      loadProgressIfConsented(STREET_VENDOR_SIM_DATA_VERSION, VENDOR_SIM_SCHEMA_VERSION, {
        storage,
        actor: signedInActor,
      }).status
    ).toBe('empty');

    grantStorageConsent({ storage, actor: signedInActor });
    saveProgressWithConsent(session, { storage, actor: signedInActor });
    expect(deleteAllSimulatorData({ storage, actor: signedInActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: signedInActor })).toBe(false);
  });
});

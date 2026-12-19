import { describe, expect, it } from 'vitest';
import {
  SAFE_MIGRATION_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/safeMigrationSchema.js';
import {
  SAFE_MIGRATION_DATA_VERSION,
  SAFE_MIGRATION_SCENARIO_PACK,
} from '../src/data/safeMigrationScenarios.js';
import {
  advanceToNextLevel,
  applyDecision,
  changeSessionCorridor,
  createGameSession,
  getCorridorProvenanceBreakdown,
  getDataVersionStatus,
  getSessionSummary,
  restartCurrentLevel,
  revealHint,
} from '../src/services/safeMigrationEngine.js';
import {
  deleteAllGameData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/safeMigrationStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Safe Migration Planning Game — Unit Tests (#3553)', () => {
  it('validates the default scenario pack against schema 1.0.0 with zero sensitive data', () => {
    const result = validateScenarioPack(SAFE_MIGRATION_SCENARIO_PACK);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.sensitiveFindings).toEqual([]);
  });

  it('rejects unsupported schema versions, missing synthetic flags, and broken node branches', () => {
    const invalidPack = {
      ...SAFE_MIGRATION_SCENARIO_PACK,
      schemaVersion: '9.9.9',
      isSynthetic: false,
      levels: [
        {
          ...SAFE_MIGRATION_SCENARIO_PACK.levels[0],
          nodes: [
            {
              id: 'broken-node',
              prompt: { standard: 'Test?', plain: 'Test?' },
              options: [
                {
                  id: 'opt-1',
                  label: { standard: 'Go', plain: 'Go' },
                  points: 10,
                  outcomeKind: 'safe_verified',
                  nextNodeId: 'non-existent-node',
                  reasoning: { standard: 'Because', plain: 'Because' },
                  evidenceSourceIds: ['eshram-official-portal'],
                },
                {
                  id: 'opt-2',
                  label: { standard: 'Stay', plain: 'Stay' },
                  points: 0,
                  outcomeKind: 'risk_warning',
                  nextNodeId: 'non-existent-node',
                  reasoning: { standard: 'Risk', plain: 'Risk' },
                  evidenceSourceIds: ['eshram-official-portal'],
                },
              ],
            },
          ],
          entryNodeId: 'broken-node',
        },
      ],
    };

    const result = validateScenarioPack(invalidPack);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('schemaVersion'))).toBe(true);
    expect(result.errors.some((e) => e.includes('isSynthetic'))).toBe(true);
    expect(result.errors.some((e) => e.includes('unknown node non-existent-node'))).toBe(true);
  });

  it('detects and blocks sensitive personal data (Aadhaar, IFSC, OTP, bank keys)', () => {
    const dirtyPayload = {
      notes: 'Sample Aadhaar 4321 8765 1234 and IFSC HDFC0001234',
      otp: '449911',
      bankAccount: '12345678901',
    };
    const findings = findSensitivePersonalData(dirtyPayload);
    expect(findings.length).toBeGreaterThanOrEqual(4);

    const storage = createMemoryStorage();
    grantStorageConsent(storage);
    const session = createGameSession({ pack: SAFE_MIGRATION_SCENARIO_PACK });
    const blocked = saveProgressWithConsent({ ...session, otp: '991122' }, storage);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('sensitive_data_rejected');
  });

  it('branches deterministically based on option selection and calculates non-competitive summary', () => {
    const refDate = new Date('2026-12-19T00:00:00Z');
    const initial = createGameSession({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      corridorCode: 'IN-UP-TO-MH',
      referenceDate: refDate,
    });

    // Safe path -> l1-node-2-terms
    const safeStep1 = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session: initial,
      optionId: 'l1-opt-written-verify',
    });
    expect(safeStep1.currentNodeId).toBe('l1-node-2-terms');
    expect(safeStep1.score).toBe(25);
    expect(safeStep1.lastDecision.evidenceSources.length).toBeGreaterThan(0);

    // Risk path -> l1-node-2-pressure
    const riskStep1 = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session: initial,
      optionId: 'l1-opt-pay-and-board',
    });
    expect(riskStep1.currentNodeId).toBe('l1-node-2-pressure');
    expect(riskStep1.score).toBe(0);

    // Safe exit activation increments safeExitActivations without penalty
    const exitStep = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session: riskStep1,
      optionId: 'l1-opt-cancel-and-report',
    });
    expect(exitStep.currentNodeId).toBe('l1-terminal');
    expect(exitStep.safeExitActivations).toBe(1);
    expect(exitStep.completedLevelIds).toContain('level-1-work-contract');

    const summary = getSessionSummary({ pack: SAFE_MIGRATION_SCENARIO_PACK, session: exitStep });
    expect(summary.competitiveRanking).toBe(false);
    expect(summary.untimed).toBe(true);
    expect(summary.inferredEligibility).toBeNull();
    expect(summary.inferredCredibility).toBeNull();
    expect(summary.inferredLegalOutcome).toBeNull();
    expect(summary.inferredRisk).toBeNull();
  });

  it('reveals hints without score penalties and supports level restart and level advancement', () => {
    let session = createGameSession({ pack: SAFE_MIGRATION_SCENARIO_PACK });
    session = revealHint({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session,
      hintId: 'l1-h1',
    });
    expect(session.revealedHintIds).toEqual(['l1-h1']);
    expect(session.score).toBe(0);

    session = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session,
      optionId: 'l1-opt-written-verify',
    });
    session = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session,
      optionId: 'l1-opt-reject-bondage',
    });
    expect(session.score).toBe(50);
    expect(session.completedLevelIds).toEqual(['level-1-work-contract']);

    const restarted = restartCurrentLevel({ pack: SAFE_MIGRATION_SCENARIO_PACK, session });
    expect(restarted.currentNodeId).toBe('l1-node-1');
    expect(restarted.score).toBe(0);
    expect(restarted.completedLevelIds).toEqual([]);
    expect(restarted.revealedHintIds).toEqual([]);

    const nextLvl = advanceToNextLevel({ pack: SAFE_MIGRATION_SCENARIO_PACK, session });
    expect(nextLvl.currentLevelId).toBe('level-2-housing-safety');
    expect(nextLvl.currentNodeId).toBe('l2-node-1');
  });

  it('evaluates source provenance, unverified separation, staleness (>180d), and corridor availability', () => {
    const refDate = new Date('2026-12-19T00:00:00Z');
    const breakdownOdTn = getCorridorProvenanceBreakdown(
      SAFE_MIGRATION_SCENARIO_PACK,
      'IN-OD-TO-TN',
      refDate
    );
    expect(breakdownOdTn.availability).toBe('available');
    expect(breakdownOdTn.staleCount).toBe(1);
    expect(breakdownOdTn.unverifiedCount).toBe(2);

    const staleEval = evaluateSourceProvenance(
      SAFE_MIGRATION_SCENARIO_PACK.sources['stale-state-shelter-circular'],
      { referenceDate: refDate }
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const statusUnavailable = getDataVersionStatus({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      corridorCode: 'IN-AS-TO-KL',
      referenceDate: refDate,
    });
    expect(statusUnavailable.corridorAvailability).toBe('unavailable');
    expect(statusUnavailable.hasWarnings).toBe(true);
  });

  it('resolves plain-language and localized variants accurately', () => {
    const block = {
      standard: 'Standard formal copy',
      plain: 'Short simple copy',
      i18nKey: 'safeMigration.level1Title',
    };
    expect(resolveTextVariant(block, false)).toBe('Standard formal copy');
    expect(resolveTextVariant(block, true)).toBe('Short simple copy');

    const mockT = (key, fallback) =>
      key === 'safeMigration.level1Title_plain' ? 'Translated Plain Title' : fallback;
    expect(resolveTextVariant(block, true, mockT)).toBe('Translated Plain Title');
  });

  it('enforces explicit consent, schema/data versioning checks, reset, and full deletion in storage', () => {
    const storage = createMemoryStorage();
    const session = createGameSession({ pack: SAFE_MIGRATION_SCENARIO_PACK });

    // Never saves without consent
    expect(readStorageConsent(storage)).toBe(false);
    expect(saveProgressWithConsent(session, storage)).toEqual({
      ok: false,
      reason: 'consent_required',
    });
    expect(loadProgressIfConsented(SAFE_MIGRATION_DATA_VERSION, SAFE_MIGRATION_SCHEMA_VERSION, storage).status).toBe(
      'no_consent'
    );

    // Grants consent and saves
    expect(grantStorageConsent(storage)).toBe(true);
    expect(saveProgressWithConsent(session, storage)).toEqual({ ok: true });

    const resumed = loadProgressIfConsented(
      SAFE_MIGRATION_DATA_VERSION,
      SAFE_MIGRATION_SCHEMA_VERSION,
      storage
    );
    expect(resumed.status).toBe('resumed');
    expect(resumed.session.packId).toBe(SAFE_MIGRATION_SCENARIO_PACK.id);

    // Rejects mismatched dataVersion and schemaVersion
    expect(
      loadProgressIfConsented('2025.01.01-old', SAFE_MIGRATION_SCHEMA_VERSION, storage).status
    ).toBe('data_version_mismatch');
    expect(
      loadProgressIfConsented(SAFE_MIGRATION_DATA_VERSION, '0.9.0', storage).status
    ).toBe('schema_version_mismatch');

    const invalidCheck = validatePersistedProgress(
      { ...session, schemaVersion: '2.0.0' },
      { expectedSchemaVersion: SAFE_MIGRATION_SCHEMA_VERSION }
    );
    expect(invalidCheck.valid).toBe(false);

    // Reset progress preserves consent
    resetProgressOnly(storage);
    expect(readStorageConsent(storage)).toBe(true);
    expect(
      loadProgressIfConsented(SAFE_MIGRATION_DATA_VERSION, SAFE_MIGRATION_SCHEMA_VERSION, storage).status
    ).toBe('empty');

    // Delete all clears both progress and consent
    saveProgressWithConsent(session, storage);
    deleteAllGameData(storage);
    expect(readStorageConsent(storage)).toBe(false);
    expect(
      loadProgressIfConsented(SAFE_MIGRATION_DATA_VERSION, SAFE_MIGRATION_SCHEMA_VERSION, storage).status
    ).toBe('no_consent');
  });

  it('switches corridors deterministically while preserving current progress', () => {
    let session = createGameSession({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      corridorCode: 'IN-UP-TO-MH',
    });
    session = applyDecision({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session,
      optionId: 'l1-opt-written-verify',
    });
    const switched = changeSessionCorridor({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      session,
      corridorCode: 'IN-BR-TO-KA',
    });
    expect(switched.corridorCode).toBe('IN-BR-TO-KA');
    expect(switched.score).toBe(25);
  });
});

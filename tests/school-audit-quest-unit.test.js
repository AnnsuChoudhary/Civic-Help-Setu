import { describe, expect, it } from 'vitest';
import {
  INSPECTION_DIMENSIONS,
  QUEST_MODES,
  SCHOOL_AUDIT_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validateObservationEntry,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/schoolAuditSchema.js';
import {
  SCHOOL_AUDIT_DATA_VERSION,
  SCHOOL_AUDIT_SCENARIO_PACK,
} from '../src/data/schoolAuditScenarios.js';
import {
  advanceToNextStage,
  applyAuditDecision,
  buildStructuredObservationReport,
  createAuditSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isAuditComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/schoolAuditEngine.js';
import {
  deleteAllQuestData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/schoolAuditStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('School Infrastructure Audit Quest — Unit Tests (#3541)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(SCHOOL_AUDIT_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);
    // New dimensions (electricalSafety, fireSafety) are now validated in options

    const nonSyntheticPack = {
      ...SCHOOL_AUDIT_SCENARIO_PACK,
      syntheticOnly: false,
    };
    expect(validateScenarioPack(nonSyntheticPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...SCHOOL_AUDIT_SCENARIO_PACK,
      levels: [
        {
          ...SCHOOL_AUDIT_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...SCHOOL_AUDIT_SCENARIO_PACK.levels[0].nodes[0],
              options: SCHOOL_AUDIT_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-separation-usability' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);

    const unknownChannelPack = {
      ...SCHOOL_AUDIT_SCENARIO_PACK,
      levels: [
        {
          ...SCHOOL_AUDIT_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...SCHOOL_AUDIT_SCENARIO_PACK.levels[0].nodes[0],
              options: SCHOOL_AUDIT_SCENARIO_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, recommendedChannelId: 'CH-DOES-NOT-EXIST' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unknownChannelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys, Aadhaar/IFSC patterns, and child PII keys', () => {
    expect(findSensitivePersonalData(SCHOOL_AUDIT_SCENARIO_PACK)).toEqual([]);

    const withPii = {
      notes: 'Sample Aadhaar 1234 5678 9012 and IFSC SBIN0001234',
      bankAccount: '9988776655',
      studentName: 'Test Child',
      minorPhoto: 'img.jpg',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(SCHOOL_AUDIT_SCENARIO_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    // 7 original verified + 4 new (electrical + fire sources) = 11 total
    expect(summary.verifiedOfficial.length).toBe(11);
    // 2 stale: the original state circular + the 2022 state fire safety source
    expect(summary.staleOfficial.length).toBe(2);
    expect(summary.staleOfficial.some((s) => s.source.id === 'SRC-STATE-CIRCULAR-2023-STALE'));
    expect(summary.staleOfficial.some((s) => s.source.id === 'SRC-FIRE-SAFETY-STATE-2022'));

    // 1 unverified source (social checklist)
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-UNVERIFIED-SOCIAL-CHECKLIST');

    const staleEval = evaluateSourceProvenance(
      SCHOOL_AUDIT_SCENARIO_PACK.sources['SRC-STATE-CIRCULAR-2023-STALE'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      SCHOOL_AUDIT_SCENARIO_PACK.sources['SRC-UNVERIFIED-SOCIAL-CHECKLIST'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 5-dimension scoring, zero-penalty hints, observation logging, and zone restart', () => {
    let session = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      scenarioId: 'SCH-SYNTH-01',
      mode: QUEST_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('stage-1-toilets');
    expect(session.currentNodeId).toBe('s1-separation-usability');

    // Reveal hint with zero score penalty
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.revealedHintIds).toContain('hint-s1-1');
    expect(session.score).toBe(0);

    // Apply preferred decision in Zone 1 node 1
    session = applyAuditDecision({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
      optionId: 's1-n1-precise-log',
      referenceDate: refDate,
    });
    expect(session.currentNodeId).toBe('s1-hygiene-drainage');
    expect(session.score).toBe(20);
    expect(session.metrics.toilets).toBe(60);
    expect(session.observations.length).toBe(1);
    expect(validateObservationEntry(session.observations[0]).valid).toBe(true);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.recommendedChannel.id).toBe('CH-SMC');

    // Restarting Zone 1 restores baseline metrics and clears Zone 1 observations
    const restarted = restartCurrentStage({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
    });
    expect(restarted.currentNodeId).toBe('s1-separation-usability');
    expect(restarted.score).toBe(0);
    expect(restarted.observations).toEqual([]);
    expect(restarted.metrics).toEqual(
      SCHOOL_AUDIT_SCENARIO_PACK.scenarios['SCH-SYNTH-01'].baselineMetrics
    );
  });

  it('completes all 5 inspection zones deterministically and generates structured observation report + non-inference debrief', () => {
    let session = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      scenarioId: 'SCH-SYNTH-02',
      referenceDate: refDate,
    });

    const ordered = getOrderedLevels(SCHOOL_AUDIT_SCENARIO_PACK);
    expect(ordered.length).toBe(5);

    for (let i = 0; i < ordered.length; i += 1) {
      const level = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyAuditDecision({
          pack: SCHOOL_AUDIT_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: SCHOOL_AUDIT_SCENARIO_PACK,
          session,
        });
      }
    }

    expect(isAuditComplete(SCHOOL_AUDIT_SCENARIO_PACK, session)).toBe(true);

    const report = buildStructuredObservationReport({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });
    expect(report.syntheticOnly).toBe(true);
    expect(report.childSafeRedacted).toBe(true);
    expect(report.totalObservations).toBe(10);
    expect(report.routedChannels.length).toBeGreaterThanOrEqual(4);

    const debrief = getDebriefSummary({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });

    expect(debrief.isComplete).toBe(true);
    expect(debrief.score).toBe(200);
    expect(debrief.maxPossibleScore).toBe(200);
    expect(debrief.decisionAccuracyPct).toBe(100);
    expect(debrief.actionableCount).toBe(10);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.dimensionSummaries.map((d) => d.id)).toEqual(INSPECTION_DIMENSIONS);
  });

  it('supports untimed mode switching and unavailable scenario handling', () => {
    let session = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      scenarioId: 'SCH-SYNTH-01',
      referenceDate: refDate,
    });
    session = switchMode({ session, mode: QUEST_MODES.STRUCTURED_AUDIT });
    expect(session.mode).toBe(QUEST_MODES.STRUCTURED_AUDIT);
    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);

    const unavailableSession = switchScenario({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
      scenarioId: 'SCH-SYNTH-03',
      referenceDate: refDate,
    });
    expect(unavailableSession.scenarioId).toBe('SCH-SYNTH-03');
    const unchanged = applyAuditDecision({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session: unavailableSession,
      optionId: 's1-n1-precise-log',
      referenceDate: refDate,
    });
    expect(unchanged.history.length).toBe(0);
  });

  it('enforces explicit-consent persistence, actor scoping, version checks, PII rejection, and wipe/reset', () => {
    const storage = createMemoryStorage();
    const guestActor = null;
    const authActor = { id: 'teacher-observer-42', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(authActor)).toBe('user:teacher-observer-42');

    const session = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Without consent, saving fails
    expect(saveProgressWithConsent(session, { storage, actor: guestActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grant consent and save
    expect(grantStorageConsent({ storage, actor: authActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: authActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: guestActor })).toBe(false);

    const saveRes = saveProgressWithConsent(session, { storage, actor: authActor });
    expect(saveRes.ok).toBe(true);

    // Reject PII inside persisted session
    const piiSave = saveProgressWithConsent(
      { ...session, notes: 'Aadhaar 1234 5678 9012' },
      { storage, actor: authActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Version matching & mismatch handling
    const loadedOk = loadProgressIfConsented(
      SCHOOL_AUDIT_DATA_VERSION,
      SCHOOL_AUDIT_SCHEMA_VERSION,
      { storage, actor: authActor }
    );
    expect(loadedOk.status).toBe('loaded');

    const loadedDataMismatch = loadProgressIfConsented(
      '2099.01.0',
      SCHOOL_AUDIT_SCHEMA_VERSION,
      { storage, actor: authActor }
    );
    expect(loadedDataMismatch.status).toBe('data_version_mismatch');

    const schemaMismatch = validatePersistedProgress(
      { ...session, schemaVersion: '0.0.1' },
      { expectedSchemaVersion: SCHOOL_AUDIT_SCHEMA_VERSION }
    );
    expect(schemaMismatch.valid).toBe(false);
    expect(schemaMismatch.reason).toBe('schema_mismatch');

    // Reset progress preserves consent; deleteAllQuestData wipes both
    expect(resetProgressOnly({ storage, actor: authActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: authActor })).toBe(true);
    expect(
      loadProgressIfConsented(SCHOOL_AUDIT_DATA_VERSION, SCHOOL_AUDIT_SCHEMA_VERSION, {
        storage,
        actor: authActor,
      }).status
    ).toBe('empty');

    expect(deleteAllQuestData({ storage, actor: authActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: authActor })).toBe(false);
  });

  it('resolves plain-language and i18n text blocks cleanly', () => {
    const block = {
      standard: 'Right of Children to Free and Compulsory Education norms',
      plain: 'Simple school building rules',
    };
    expect(resolveTextVariant(block, false)).toBe(
      'Right of Children to Free and Compulsory Education norms'
    );
    expect(resolveTextVariant(block, true)).toBe('Simple school building rules');
  });
});

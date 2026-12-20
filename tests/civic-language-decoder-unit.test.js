import { describe, expect, it } from 'vitest';
import {
  DECODER_MODES,
  DECODER_SCHEMA_VERSION,
  DECODER_SKILLS,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/civicLanguageDecoderSchema.js';
import {
  CIVIC_LANGUAGE_DECODER_PACK,
  DECODER_DATA_VERSION,
} from '../src/data/civicLanguageDecoderScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createDecoderSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isDecoderComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/civicLanguageDecoderEngine.js';
import {
  deleteAllDecoderData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/civicLanguageDecoderStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Civic Language Decoder — Unit Tests (#3546)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled fictional notice pack and rejects invalid packs', () => {
    const valid = validateScenarioPack(CIVIC_LANGUAGE_DECODER_PACK);
    expect(valid.valid).toBe(true);
    expect(valid.errors).toEqual([]);

    const nonSyntheticPack = {
      ...CIVIC_LANGUAGE_DECODER_PACK,
      syntheticOnly: false,
    };
    expect(validateScenarioPack(nonSyntheticPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...CIVIC_LANGUAGE_DECODER_PACK,
      levels: [
        {
          ...CIVIC_LANGUAGE_DECODER_PACK.levels[0],
          nodes: [
            {
              ...CIVIC_LANGUAGE_DECODER_PACK.levels[0].nodes[0],
              options: CIVIC_LANGUAGE_DECODER_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 'tax-s1-n1' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns', () => {
    expect(findSensitivePersonalData(CIVIC_LANGUAGE_DECODER_PACK)).toEqual([]);

    const withPii = {
      notes: 'Synthetic Aadhaar 1234 5678 9012 and IFSC SBIN0001234 and PAN ABCDE1234F',
      otp: '998877',
      bankAccount: '1234567890',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(CIVIC_LANGUAGE_DECODER_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBe(4);
    expect(summary.staleOfficial.length).toBe(1);
    expect(summary.staleOfficial[0].source.id).toBe('SRC-STALE-TAX-CIRCULAR-2023');
    expect(summary.unverifiedInputs.length).toBe(1);
    expect(summary.unverifiedInputs[0].source.id).toBe('SRC-UNVERIFIED-WARD-FORUM-NOTE');

    const staleEval = evaluateSourceProvenance(
      CIVIC_LANGUAGE_DECODER_PACK.sources['SRC-STALE-TAX-CIRCULAR-2023'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      CIVIC_LANGUAGE_DECODER_PACK.sources['SRC-UNVERIFIED-WARD-FORUM-NOTE'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('runs deterministic branching, 4-skill scoring, zero-penalty hints, and stage restart', () => {
    let session = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      scenarioId: 'NOTICE-WARD-TAX-01',
      mode: DECODER_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('tax-stage-1-jargon');
    expect(session.currentNodeId).toBe('tax-s1-n1');

    session = revealHint({ session, hintId: 'hint-tax-s1-n1' });
    expect(session.revealedHintIds).toContain('hint-tax-s1-n1');
    expect(session.score).toBe(0);

    session = applyDecision({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session,
      optionId: 'tax-s1-n1-opt-provisional',
      referenceDate: refDate,
    });
    expect(session.currentNodeId).toBe('tax-s1-n2');
    expect(session.score).toBe(25);
    expect(session.skills.jargonTranslation).toBe(63);
    expect(session.lastDecision.chosenWasPreferred).toBe(true);
    expect(session.lastDecision.preferredEvidenceSources.length).toBeGreaterThan(0);
    expect(session.decodedComparisons.length).toBe(1);

    const restarted = restartCurrentStage({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session,
    });
    expect(restarted.currentNodeId).toBe('tax-s1-n1');
    expect(restarted.score).toBe(0);
    expect(restarted.decodedComparisons).toEqual([]);
    expect(restarted.skills).toEqual(
      CIVIC_LANGUAGE_DECODER_PACK.scenarios['NOTICE-WARD-TAX-01'].baselineSkills
    );
  });

  it('completes all 4 stages deterministically and produces side-by-side comparison & non-inference debrief', () => {
    let session = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      scenarioId: 'NOTICE-WARD-TAX-01',
      referenceDate: refDate,
    });

    const orderedLevels = getOrderedLevels(CIVIC_LANGUAGE_DECODER_PACK, 'NOTICE-WARD-TAX-01');
    expect(orderedLevels.length).toBe(4);

    for (const level of orderedLevels) {
      let guard = 0;
      while (session.currentNodeId && guard < 10) {
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        session = applyDecision({
          pack: CIVIC_LANGUAGE_DECODER_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
        guard += 1;
      }
      if (session.pendingNextLevelId) {
        session = advanceToNextStage({
          pack: CIVIC_LANGUAGE_DECODER_PACK,
          session,
        });
      }
    }

    expect(isDecoderComplete(CIVIC_LANGUAGE_DECODER_PACK, session)).toBe(true);

    const debrief = getDebriefSummary(CIVIC_LANGUAGE_DECODER_PACK, session, refDate);
    expect(debrief.completedStages).toBe(4);
    expect(debrief.totalDecisions).toBe(8);
    expect(debrief.preferredMatches).toBe(8);
    expect(debrief.comparisons.length).toBe(8);
    expect(debrief.reviewedPlainBrief).toBeTruthy();
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    for (const skill of DECODER_SKILLS) {
      expect(debrief.skills[skill]).toBeGreaterThanOrEqual(0);
      expect(debrief.skills[skill]).toBeLessThanOrEqual(100);
    }
  });

  it('supports switching scenarios (including DISCOM and unavailable notice), modes, and plain-language resolution', () => {
    let session = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      referenceDate: refDate,
    });

    session = switchScenario({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session,
      scenarioId: 'NOTICE-DISCOM-02',
      referenceDate: refDate,
    });
    expect(session.status).toBe('active');
    expect(session.currentLevelId).toBe('elec-stage-1-jargon');

    session = switchScenario({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session,
      scenarioId: 'NOTICE-PDS-03',
      referenceDate: refDate,
    });
    expect(session.status).toBe('unavailable');

    session = switchMode({ session, mode: DECODER_MODES.GUIDED_CHALLENGE });
    expect(session.mode).toBe(DECODER_MODES.GUIDED_CHALLENGE);
    expect(session.untimed).toBe(true);

    const block = { standard: 'Statutory Assessment', plain: 'Tax Review' };
    expect(resolveTextVariant(block, false)).toBe('Statutory Assessment');
    expect(resolveTextVariant(block, true)).toBe('Tax Review');
  });

  it('enforces explicit consent, user-scoped storage, PII rejection, and schema/data version mismatch handling', () => {
    const storage = createMemoryStorage();
    const guestActor = null;
    const signedActor = { id: 'citizen-3546', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(signedActor)).toBe('user:citizen-3546');
    expect(readStorageConsent({ storage, actor: signedActor })).toBe(false);

    const session = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      referenceDate: refDate,
    });

    // Without consent, save is refused
    const blocked = saveProgressWithConsent(session, { storage, actor: signedActor });
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('consent_required');

    // Grant consent and save
    expect(grantStorageConsent({ storage, actor: signedActor })).toBe(true);
    const saved = saveProgressWithConsent(session, { storage, actor: signedActor });
    expect(saved.ok).toBe(true);
    expect(saved.scope).toBe('user:citizen-3546');

    const loaded = loadProgressIfConsented(
      DECODER_DATA_VERSION,
      DECODER_SCHEMA_VERSION,
      { storage, actor: signedActor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe(session.scenarioId);

    // Schema / data version mismatch is rejected safely
    const dataMismatch = loadProgressIfConsented(
      '2099.01.1',
      DECODER_SCHEMA_VERSION,
      { storage, actor: signedActor }
    );
    expect(dataMismatch.status).toBe('data_version_mismatch');

    const schemaMismatch = validatePersistedProgress(
      { ...session, schemaVersion: '0.9.0' },
      { expectedSchemaVersion: DECODER_SCHEMA_VERSION }
    );
    expect(schemaMismatch.valid).toBe(false);
    expect(schemaMismatch.reason).toBe('schema_mismatch');

    // PII rejection
    const piiSave = saveProgressWithConsent(
      { ...session, aadhaarNumber: '123456789012' },
      { storage, actor: signedActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Reset & delete
    expect(resetProgressOnly({ storage, actor: signedActor })).toBe(true);
    expect(
      loadProgressIfConsented(DECODER_DATA_VERSION, DECODER_SCHEMA_VERSION, {
        storage,
        actor: signedActor,
      }).status
    ).toBe('empty');

    expect(deleteAllDecoderData({ storage, actor: signedActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: signedActor })).toBe(false);
  });
});

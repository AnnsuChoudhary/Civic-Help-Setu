import { describe, expect, it } from 'vitest';
import {
  PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
  SIMULATOR_MODES,
  STAKEHOLDER_DIMENSIONS,
  STAKEHOLDER_ROLE_IDS,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/publicHearingRoleplaySchema.js';
import {
  PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
  PUBLIC_HEARING_ROLEPLAY_PACK,
} from '../src/data/publicHearingRoleplayScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  computeFairnessSummary,
  createRoleplaySession,
  getDebriefSummary,
  getDocumentedOutcomeRecord,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  selectPlayerRole,
  switchMode,
  switchScenario,
  toggleEvidenceSubmission,
} from '../src/services/publicHearingRoleplayEngine.js';
import {
  deleteAllRoleplayData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/publicHearingRoleplayStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Hearing Roleplay Studio — Unit Tests (#3536)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(PUBLIC_HEARING_ROLEPLAY_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingForecastFlag = {
      ...PUBLIC_HEARING_ROLEPLAY_PACK,
      assumptions: [
        {
          ...PUBLIC_HEARING_ROLEPLAY_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(missingForecastFlag).valid).toBe(false);

    const unreachableLevelPack = {
      ...PUBLIC_HEARING_ROLEPLAY_PACK,
      levels: [
        {
          ...PUBLIC_HEARING_ROLEPLAY_PACK.levels[0],
          nodes: [
            {
              ...PUBLIC_HEARING_ROLEPLAY_PACK.levels[0].nodes[0],
              options: PUBLIC_HEARING_ROLEPLAY_PACK.levels[0].nodes[0].options.map(
                (opt) => ({ ...opt, nextNodeId: 's1-notice-setup' })
              ),
            },
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('detects sensitive personal data keys and patterns', () => {
    expect(findSensitivePersonalData(PUBLIC_HEARING_ROLEPLAY_PACK)).toEqual([]);

    const withPii = {
      notes: 'Sample Aadhaar 1234 5678 9012 and IFSC SBIN0001234 and PAN ABCDE1234F',
      bankAccount: '9988776655',
    };
    const findings = findSensitivePersonalData(withPii);
    expect(findings.length).toBeGreaterThanOrEqual(4);
  });

  it('evaluates dated official source provenance and flags stale and unverified sources', () => {
    const summary = getPackProvenanceSummary(PUBLIC_HEARING_ROLEPLAY_PACK, refDate);
    expect(summary.hasFlaggedSources).toBe(true);
    expect(summary.verifiedOfficial.length).toBeGreaterThanOrEqual(4);
    expect(summary.staleOfficial.map((s) => s.source.id)).toContain('src-stale-tree-circular');
    expect(summary.unverifiedInputs.map((s) => s.source.id)).toContain(
      'src-unverified-chat-flyer'
    );

    const staleEval = evaluateSourceProvenance(
      PUBLIC_HEARING_ROLEPLAY_PACK.sources['src-stale-tree-circular'],
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      PUBLIC_HEARING_ROLEPLAY_PACK.sources['src-unverified-chat-flyer'],
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('supports all 5 stakeholder roles, evidence submission, and deterministic fairness scoring', () => {
    expect(STAKEHOLDER_ROLE_IDS).toEqual([
      'resident',
      'official',
      'disability_advocate',
      'vendor',
      'environmental_group',
    ]);

    let session = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      scenarioId: 'WARD-MARKET-PLAZA-01',
      selectedRoleId: 'disability_advocate',
      referenceDate: refDate,
    });
    expect(session.selectedRoleId).toBe('disability_advocate');
    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);

    session = selectPlayerRole({ session, roleId: 'vendor' });
    expect(session.selectedRoleId).toBe('vendor');

    // Submit 2 verified evidence items and 1 unverified rumour
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-tvc-survey',
    });
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-cpwd-audit',
    });
    let fairness = computeFairnessSummary({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      referenceDate: refDate,
    });
    expect(fairness.verifiedEvidenceCount).toBe(2);
    expect(fairness.flaggedEvidenceCount).toBe(0);
    expect(fairness.evidenceGroundingScore).toBe(66);

    // Toggle unverified item on and back off
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-rumour-eviction',
    });
    fairness = computeFairnessSummary({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      referenceDate: refDate,
    });
    expect(fairness.flaggedEvidenceCount).toBe(1);
    expect(fairness.evidenceGroundingScore).toBe(60);

    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-rumour-eviction',
    });
    expect(session.submittedEvidenceIds).toEqual(['ev-tvc-survey', 'ev-cpwd-audit']);
  });

  it('executes deterministic branching, zero-penalty hints, stage restart, and non-inference debrief', () => {
    let session = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      scenarioId: 'WARD-MARKET-PLAZA-01',
      referenceDate: refDate,
    });

    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-tvc-survey',
    });
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-cpwd-audit',
    });
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-tree-realignment',
    });

    // Reveal hint with zero score penalty
    session = revealHint({ session, hintId: 'hint-s1-1' });
    expect(session.score).toBe(0);
    expect(session.revealedHintIds).toContain('hint-s1-1');

    // Apply suboptimal decision then restart current stage
    const afterSuboptimal = applyDecision({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      optionId: 's1-keep-7day',
      referenceDate: refDate,
    });
    expect(afterSuboptimal.score).toBe(5);
    expect(afterSuboptimal.lastDecision.chosenWasPreferred).toBe(false);
    expect(afterSuboptimal.lastDecision.preferredOptionId).toBe('s1-accessible-30day');

    const restarted = restartCurrentStage({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session: afterSuboptimal,
    });
    expect(restarted.score).toBe(0);
    expect(restarted.history).toEqual([]);
    expect(restarted.currentNodeId).toBe('s1-notice-setup');
    expect(restarted.metrics).toEqual(
      PUBLIC_HEARING_ROLEPLAY_PACK.scenarios['WARD-MARKET-PLAZA-01'].baselineMetrics
    );

    // Complete all 4 stages along preferred path
    const ordered = getOrderedLevels(PUBLIC_HEARING_ROLEPLAY_PACK);
    session = restarted;
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: PUBLIC_HEARING_ROLEPLAY_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: PUBLIC_HEARING_ROLEPLAY_PACK,
          session,
        });
      }
    }

    expect(isSimulationComplete(PUBLIC_HEARING_ROLEPLAY_PACK, session)).toBe(true);
    expect(session.score).toBe(200);
    expect(session.maxPossibleScore).toBe(200);

    for (const dim of STAKEHOLDER_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }

    const debrief = getDebriefSummary({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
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
    expect(debrief.fairness.fairnessBand).toBe('Balanced Inclusive Consensus');

    const record = getDocumentedOutcomeRecord({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      referenceDate: refDate,
    });
    expect(record.recordType).toBe('SYNTHETIC_PUBLIC_HEARING_OUTCOME');
    expect(record.nonBinding).toBe(true);
    expect(record.agreedClauses).toHaveLength(8);
    expect(record.submittedEvidence).toHaveLength(3);
  });

  it('handles mode switching, scenario switching, and plain-language/i18n resolution', () => {
    let session = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      referenceDate: refDate,
    });
    session = switchMode({
      session,
      mode: SIMULATOR_MODES.CHALLENGE_REFLECTION,
    });
    expect(session.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);
    expect(session.untimed).toBe(true);

    session = switchScenario({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      scenarioId: 'WARD-RIVERFRONT-02',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('WARD-RIVERFRONT-02');
    expect(session.submittedEvidenceIds).toEqual([]);

    const block = {
      standard: 'Standard statutory wording',
      plain: 'Plain citizen wording',
      i18nKey: 'hearingRoleplay.sampleKey',
    };
    expect(resolveTextVariant(block, false)).toBe('Standard statutory wording');
    expect(resolveTextVariant(block, true)).toBe('Plain citizen wording');
    expect(
      resolveTextVariant(block, true, (key) =>
        key === 'hearingRoleplay.sampleKey_plain' ? 'Localised plain copy' : key
      )
    ).toBe('Localised plain copy');
  });

  it('enforces consent-gated persistence, actor scoping, PII rejection, and schema/data-version checks', () => {
    const storage = createMemoryStorage();
    const actor = { id: 'resident-42', role: 'citizen' };
    expect(resolveStorageScope(null)).toBe('guest');
    expect(resolveStorageScope(actor)).toBe('user:resident-42');

    const session = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      referenceDate: refDate,
    });

    // Without consent, writes are blocked
    expect(readStorageConsent({ storage, actor })).toBe(false);
    expect(saveProgressWithConsent(session, { storage, actor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grant consent & persist
    expect(grantStorageConsent({ storage, actor })).toBe(true);
    const saved = saveProgressWithConsent(session, { storage, actor });
    expect(saved.ok).toBe(true);
    expect(saved.scope).toBe('user:resident-42');

    // Sensitive PII rejected even with consent
    const piiSave = saveProgressWithConsent(
      { ...session, notes: 'Aadhaar 1234 5678 9012' },
      { storage, actor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Matching versions load cleanly
    const loaded = loadProgressIfConsented(
      PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
      PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe(session.scenarioId);

    // Data version & schema version mismatches rejected cleanly
    const staleData = loadProgressIfConsented(
      '2025.01.0',
      PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
      { storage, actor }
    );
    expect(staleData.status).toBe('data_version_mismatch');

    const badSchema = validatePersistedProgress(
      { ...session, schemaVersion: '9.9.9' },
      { expectedSchemaVersion: PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION }
    );
    expect(badSchema.valid).toBe(false);
    expect(badSchema.reason).toBe('schema_mismatch');

    // Reset & wipe
    expect(resetProgressOnly({ storage, actor })).toBe(true);
    expect(
      loadProgressIfConsented(
        PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
        PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
        { storage, actor }
      ).status
    ).toBe('empty');

    expect(deleteAllRoleplayData({ storage, actor })).toBe(true);
    expect(readStorageConsent({ storage, actor })).toBe(false);
  });
});

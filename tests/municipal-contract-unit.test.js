import { describe, expect, it } from 'vitest';
import {
  ANOMALY_CATEGORIES,
  CONTRACT_MONITOR_SCHEMA_VERSION,
  MONITOR_DIMENSIONS,
  SIMULATOR_MODES,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/municipalContractSchema.js';
import {
  MUNICIPAL_CONTRACT_DATA_VERSION,
  MUNICIPAL_CONTRACT_SCENARIO_PACK,
} from '../src/data/municipalContractScenarios.js';
import {
  NON_INFERENCE_DISCLAIMER,
  advanceToNextStage,
  applyDecision,
  buildNeutralFollowUpBrief,
  computeContractParitySnapshot,
  createMonitorSession,
  getDebriefSummary,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
  toggleAnomalyFlag,
} from '../src/services/municipalContractEngine.js';
import {
  deleteAllMonitorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/municipalContractStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Municipal Contract Monitor — Unit Tests (#3547)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled synthetic scenario pack and rejects invalid packs', () => {
    const validResult = validateScenarioPack(MUNICIPAL_CONTRACT_SCENARIO_PACK);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual([]);

    const missingForecastFlag = {
      ...MUNICIPAL_CONTRACT_SCENARIO_PACK,
      assumptions: [
        {
          ...MUNICIPAL_CONTRACT_SCENARIO_PACK.assumptions[0],
          isForecast: true,
        },
      ],
    };
    expect(validateScenarioPack(missingForecastFlag).valid).toBe(false);

    const missingLedgerPack = {
      ...MUNICIPAL_CONTRACT_SCENARIO_PACK,
      scenarios: {
        ...MUNICIPAL_CONTRACT_SCENARIO_PACK.scenarios,
        'WARD-ROAD-DRAIN-01': {
          ...MUNICIPAL_CONTRACT_SCENARIO_PACK.scenarios['WARD-ROAD-DRAIN-01'],
          contractLedger: null,
        },
      },
    };
    expect(validateScenarioPack(missingLedgerPack).valid).toBe(false);

    const unreachableLevelPack = {
      ...MUNICIPAL_CONTRACT_SCENARIO_PACK,
      levels: [
        {
          ...MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0],
          nodes: [
            {
              ...MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0].nodes[0],
              options: MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0].nodes[0].options.map((opt) => ({
                ...opt,
                nextNodeId: 's1-boq-variance',
              })),
            },
            MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0].nodes[1],
            MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0].nodes[2],
          ],
        },
      ],
    };
    expect(validateScenarioPack(unreachableLevelPack).valid).toBe(false);
  });

  it('rejects real sensitive personal data patterns in scenarios or payloads', () => {
    expect(findSensitivePersonalData(MUNICIPAL_CONTRACT_SCENARIO_PACK)).toEqual([]);

    const leaked = {
      aadhaar: '1234 5678 9012',
      ifsc: 'SBIN0001234',
      panNumber: 'ABCDE1234F',
      upiId: 'citizen@oksbi',
      otp: '482910',
    };
    const findings = findSensitivePersonalData(leaked);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('runs deterministic multi-stage branching, scoring, clamping, and stage restart', () => {
    let session = createMonitorSession({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      scenarioId: 'WARD-ROAD-DRAIN-01',
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });

    expect(session.untimed).toBe(true);
    expect(session.competitiveRanking).toBe(false);
    expect(session.currentLevelId).toBe('stage-1-estimates');

    // Stage 1: apply preferred option
    session = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's1-flag-variance',
      referenceDate: refDate,
    });
    expect(session.score).toBe(25);
    expect(session.lastDecision.isPreferred).toBe(true);
    expect(session.currentNodeId).toBe('s1-baseline-schedule');

    // Duplicate submission guard on already answered node
    const afterDup = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's1-flag-variance',
      referenceDate: refDate,
    });
    expect(afterDup.history.length).toBe(1);

    // Finish Stage 1
    session = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's1-check-hindrance',
      referenceDate: refDate,
    });
    expect(session.completedLevelIds).toContain('stage-1-estimates');
    expect(session.score).toBe(50);

    // Advance to Stage 2, make a weak choice, then restart Stage 2 cleanly
    session = advanceToNextStage({ pack: MUNICIPAL_CONTRACT_SCENARIO_PACK, session });
    expect(session.currentLevelId).toBe('stage-2-milestones-site');

    const beforeStage2Score = session.score;
    session = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's2-trust-verbal',
      referenceDate: refDate,
    });
    expect(session.score).toBe(beforeStage2Score + 5);

    session = restartCurrentStage({ pack: MUNICIPAL_CONTRACT_SCENARIO_PACK, session });
    expect(session.currentNodeId).toBe('s2-quality-gap');
    expect(session.score).toBe(beforeStage2Score);
    expect(session.history.length).toBe(2);

    // All metrics remain bounded in 0..100
    for (const dim of MONITOR_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }
  });

  it('completes all 4 stages, flags anomalies, and builds a neutral evidence-backed follow-up brief', () => {
    let session = createMonitorSession({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      scenarioId: 'WARD-ROAD-DRAIN-01',
      referenceDate: refDate,
    });

    // Zero-penalty hint check
    session = revealHint({ session, hintId: 'h-s1-1' });
    expect(session.revealedHintIds).toEqual(['h-s1-1']);
    expect(session.score).toBe(0);

    // Toggle two anomalies
    session = toggleAnomalyFlag({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      signalId: 'SIG-14-CO',
    });
    session = toggleAnomalyFlag({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      signalId: 'SIG-14-PAY',
    });
    expect(session.flaggedAnomalyIds).toEqual(['SIG-14-CO', 'SIG-14-PAY']);

    const parity = computeContractParitySnapshot({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      scenarioId: 'WARD-ROAD-DRAIN-01',
      metrics: session.metrics,
      flaggedAnomalyIds: session.flaggedAnomalyIds,
    });
    expect(parity.illustrativeOnly).toBe(true);
    expect(parity.flaggedSignalsCount).toBe(2);
    expect(parity.maxDelayDays).toBe(28);
    expect(parity.unapprovedChangeOrdersCount).toBe(1);

    const preferredIds = [
      's1-flag-variance',
      's1-check-hindrance',
      's2-flag-test-gap',
      's2-pair-current-sources',
      's3-flag-unapproved-co',
      's3-flag-payment-mismatch',
      's4-neutral-citation-brief',
      's4-structured-rti-audit',
    ];

    const ordered = getOrderedLevels(MUNICIPAL_CONTRACT_SCENARIO_PACK);
    let idx = 0;
    for (let sIdx = 0; sIdx < ordered.length; sIdx += 1) {
      session = applyDecision({
        pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
        session,
        optionId: preferredIds[idx++],
        referenceDate: refDate,
      });
      session = applyDecision({
        pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
        session,
        optionId: preferredIds[idx++],
        referenceDate: refDate,
      });
      if (sIdx < ordered.length - 1) {
        session = advanceToNextStage({ pack: MUNICIPAL_CONTRACT_SCENARIO_PACK, session });
      }
    }

    expect(isSimulationComplete(MUNICIPAL_CONTRACT_SCENARIO_PACK, session)).toBe(true);
    const debrief = getDebriefSummary({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      referenceDate: refDate,
    });
    expect(debrief.score).toBe(200);
    expect(debrief.preferredCount).toBe(8);
    expect(debrief.disclaimer).toBe(NON_INFERENCE_DISCLAIMER);
    expect(debrief.followUpBrief.isEducationalOnly).toBe(true);
    expect(debrief.followUpBrief.nonDefamatory).toBe(true);
    expect(debrief.followUpBrief.usedDefaultSignalsFallback).toBe(false);
    expect(debrief.followUpBrief.items.map((i) => i.artifactRef)).toEqual(['CO-02', 'PAY-RA02']);
    expect(debrief.followUpBrief.plainTextBrief).toContain('SYN-ULB-2026-14A');
    expect(debrief.followUpBrief.plainTextBrief).not.toContain('SRC-COMMUNITY-POST');

    // Fallback brief when no anomalies are manually toggled
    const fallbackBrief = buildNeutralFollowUpBrief({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session: { ...session, flaggedAnomalyIds: [] },
    });
    expect(fallbackBrief.usedDefaultSignalsFallback).toBe(true);
    expect(fallbackBrief.items.length).toBe(4);
    expect(
      fallbackBrief.items.some((i) => i.category === ANOMALY_CATEGORIES.ESTIMATE_VARIANCE)
    ).toBe(true);
  });

  it('evaluates source provenance freshness and flags stale & unverified sources', () => {
    const summary = getPackProvenanceSummary(MUNICIPAL_CONTRACT_SCENARIO_PACK, refDate);
    expect(summary.verifiedCount).toBe(3);
    expect(summary.staleCount).toBe(1);
    expect(summary.unverifiedCount).toBe(1);

    const staleSrc = summary.sources.find((s) => s.id === 'SRC-STATE-AUDIT-CIRCULAR');
    expect(staleSrc.provenance.statusLabel).toBe('STALE');
    expect(staleSrc.provenance.isStale).toBe(true);

    const unverifiedSrc = summary.sources.find((s) => s.id === 'SRC-COMMUNITY-POST');
    expect(unverifiedSrc.provenance.statusLabel).toBe('UNVERIFIED');
    expect(unverifiedSrc.provenance.isUnverified).toBe(true);

    const freshEval = evaluateSourceProvenance(
      MUNICIPAL_CONTRACT_SCENARIO_PACK.sources[0],
      refDate
    );
    expect(freshEval.statusLabel).toBe('VERIFIED');
    expect(freshEval.isStale).toBe(false);
  });

  it('supports mode/scenario switching and plain-language/i18n resolution', () => {
    let session = createMonitorSession({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      referenceDate: refDate,
    });
    session = switchMode({ session, mode: SIMULATOR_MODES.CHALLENGE_REFLECTION });
    expect(session.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);

    session = switchScenario({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      scenarioId: 'WARD-WATER-PIPE-02',
      referenceDate: refDate,
    });
    expect(session.scenarioId).toBe('WARD-WATER-PIPE-02');
    expect(session.mode).toBe(SIMULATOR_MODES.CHALLENGE_REFLECTION);

    const levelTitle = MUNICIPAL_CONTRACT_SCENARIO_PACK.levels[0].title;
    expect(resolveTextVariant(levelTitle, false)).toContain('Estimates & Baseline');
    expect(resolveTextVariant(levelTitle, true)).toContain('Approved Costs & Planned Dates');
  });

  it('enforces consent-gated storage, schema/data-version checks, actor scoping, and reset', () => {
    const storage = createMemoryStorage();
    const guestActor = null;
    const authActor = { id: 'citizen-audit-42', role: 'citizen' };

    expect(resolveStorageScope(guestActor)).toBe('guest');
    expect(resolveStorageScope(authActor)).toBe('user:citizen-audit-42');

    const session = createMonitorSession({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      referenceDate: refDate,
    });

    // Save fails before consent
    expect(saveProgressWithConsent(session, { storage, actor: authActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    grantStorageConsent({ storage, actor: authActor });
    expect(readStorageConsent({ storage, actor: authActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: guestActor })).toBe(false);

    // Reject sensitive PII even when consent granted
    const piiSession = { ...session, aadhaar: '9999 8888 7777' };
    expect(saveProgressWithConsent(piiSession, { storage, actor: authActor }).reason).toBe(
      'sensitive_data_rejected'
    );

    // Valid save & load
    expect(saveProgressWithConsent(session, { storage, actor: authActor })).toEqual({ ok: true });
    const loaded = loadProgressIfConsented(
      MUNICIPAL_CONTRACT_DATA_VERSION,
      CONTRACT_MONITOR_SCHEMA_VERSION,
      { storage, actor: authActor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe('WARD-ROAD-DRAIN-01');

    // Data-version mismatch clears stale progress safely
    const mismatch = loadProgressIfConsented(
      '2099.01.0',
      CONTRACT_MONITOR_SCHEMA_VERSION,
      { storage, actor: authActor }
    );
    expect(mismatch.status).toBe('data_version_mismatch');

    // Schema-version validation rejects unsupported versions
    expect(
      validatePersistedProgress(
        { ...session, schemaVersion: '9.9.9' },
        { expectedSchemaVersion: CONTRACT_MONITOR_SCHEMA_VERSION }
      ).reason
    ).toBe('unsupported_schema_version');

    // Save again then test resetProgressOnly & deleteAllMonitorData
    saveProgressWithConsent(session, { storage, actor: authActor });
    resetProgressOnly({ storage, actor: authActor });
    expect(
      loadProgressIfConsented(MUNICIPAL_CONTRACT_DATA_VERSION, CONTRACT_MONITOR_SCHEMA_VERSION, {
        storage,
        actor: authActor,
      }).status
    ).toBe('empty');
    expect(readStorageConsent({ storage, actor: authActor })).toBe(true);

    deleteAllMonitorData({ storage, actor: authActor });
    expect(readStorageConsent({ storage, actor: authActor })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import {
  DATA_VIZ_SCHEMA_VERSION,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/dataVizChallengeSchema.js';
import { DATA_VIZ_SCENARIO_PACK } from '../src/data/dataVizChallengeScenarios.js';
import {
  PRACTICE_MODE,
  advanceToNextLevel,
  applyChallengeDecision,
  computeLevelMaxScores,
  createChallengeSession,
  evaluateSourceProvenance,
  getCurrentNode,
  restartChallenge,
  restartLevel,
  revealChallengeHint,
  runAutomatedHonestyAudit,
  summarizeChallengeProgress,
  toggleDetectionCheck,
} from '../src/services/dataVizChallengeEngine.js';
import {
  DATA_VIZ_STORAGE_KEYS,
  deleteAllChallengeData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/dataVizChallengeStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Data Visualisation Challenge — Unit Tests (#3549)', () => {
  it('validates the bundled 4-level synthetic scenario pack cleanly', () => {
    const result = validateScenarioPack(DATA_VIZ_SCENARIO_PACK);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(DATA_VIZ_SCENARIO_PACK.isSynthetic).toBe(true);
    expect(DATA_VIZ_SCENARIO_PACK.practiceMode).toBe(PRACTICE_MODE);
    expect(DATA_VIZ_SCENARIO_PACK.levels).toHaveLength(4);
  });

  it('rejects unsupported schemaVersion, unreachable terminals, invalid score sums, and sensitive PII', () => {
    const brokenPack = structuredClone(DATA_VIZ_SCENARIO_PACK);
    brokenPack.schemaVersion = '9.9.9';
    brokenPack.levels[0].nodes[0].options[0].points = 999;
    brokenPack.levels[0].nodes[0].options.forEach((opt) => {
      opt.nextNodeId = 'l1-chart-and-scale';
    });
    brokenPack.levels[0].nodes[0].prompt.standard = 'Enter Aadhaar 1234 5678 9012 to view chart';

    const result = validateScenarioPack(brokenPack);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Unsupported schemaVersion'))).toBe(true);
    expect(result.errors.some((e) => e.includes('points must equal'))).toBe(true);
    expect(result.errors.some((e) => e.includes('no reachable terminal node'))).toBe(true);
    expect(result.errors.some((e) => e.includes('sensitive PII'))).toBe(true);
  });

  it('resolves plain-language, standard, and i18nKey variants deterministically', () => {
    const block = {
      standard: 'Standard statistical explanation',
      plain: 'Simple citizen explanation',
      i18nKey: 'dataVizChallenge.level1Title',
    };
    const tMock = (key) => (key.endsWith('_plain') ? 'Translated plain' : 'Translated standard');
    expect(resolveTextVariant(block, false, tMock)).toBe('Translated standard');
    expect(resolveTextVariant(block, true, tMock)).toBe('Translated plain');
    expect(resolveTextVariant(block, true, null)).toBe('Simple citizen explanation');
  });

  it('updates active vizSpec and automated statistical honesty audit across branching & remediation', () => {
    let session = createChallengeSession({
      pack: DATA_VIZ_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    const initialAudit = runAutomatedHonestyAudit(
      session.levelStates['level-1-chart-scale'].activeVizSpec
    );
    expect(initialAudit.checks.find((c) => c.id === 'audit-scale-encoding')?.status).toBe('fail');

    // Choose misleading pie chart -> branches to l1-remediation
    session = applyChallengeDecision(session, 'l1-opt-pie-chart', DATA_VIZ_SCENARIO_PACK);
    expect(session.currentNodeId).toBe('l1-remediation');
    expect(session.lastFeedback.outcomeKind).toBe('misleading_visual');
    expect(session.levelStates['level-1-chart-scale'].activeVizSpec.chartType).toBe('pie');

    // Repair via remediation -> advances to l1-scale-framing with clean scale audit
    session = applyChallengeDecision(session, 'l1-remed-zero-bar', DATA_VIZ_SCENARIO_PACK);
    expect(session.currentNodeId).toBe('l1-scale-framing');
    const repairedAudit = runAutomatedHonestyAudit(
      session.levelStates['level-1-chart-scale'].activeVizSpec
    );
    expect(repairedAudit.checks.find((c) => c.id === 'audit-scale-encoding')?.status).toBe('pass');
  });

  it('deterministically tracks detection cues, progressive hints, restarts, and dual-dimension 4-level scoring', () => {
    for (const lvl of DATA_VIZ_SCENARIO_PACK.levels) {
      expect(computeLevelMaxScores(lvl)).toEqual({
        interpretability: 50,
        honesty: 50,
        total: 100,
      });
    }

    let session = createChallengeSession({
      pack: DATA_VIZ_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    session = toggleDetectionCheck(session, 'level-1-chart-scale', 'det-l1-truncated');
    expect(session.levelStates['level-1-chart-scale'].checkedDetectionIds).toContain(
      'det-l1-truncated'
    );

    session = revealChallengeHint(session, 'l1-chart-and-scale', DATA_VIZ_SCENARIO_PACK);
    expect(session.levelStates['level-1-chart-scale'].revealedHintIds).toEqual(['h1-1']);

    // Level 1 optimal path
    session = applyChallengeDecision(session, 'l1-opt-zero-bar', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l1-opt-dot-labelled', DATA_VIZ_SCENARIO_PACK);
    expect(getCurrentNode(session, DATA_VIZ_SCENARIO_PACK)?.isTerminal).toBe(true);

    // Restart Level 1 and re-play cleanly
    session = restartLevel(session, 'level-1-chart-scale', DATA_VIZ_SCENARIO_PACK);
    expect(session.levelStates['level-1-chart-scale'].score).toBe(0);
    session = applyChallengeDecision(session, 'l1-opt-zero-bar', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l1-opt-dot-labelled', DATA_VIZ_SCENARIO_PACK);

    // Level 2 optimal path
    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l2-opt-per-10k-plus-raw', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l2-opt-testing-caveat', DATA_VIZ_SCENARIO_PACK);

    // Level 3 optimal path
    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l3-opt-disaggregate', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l3-opt-show-fraction-flag', DATA_VIZ_SCENARIO_PACK);

    // Level 4 optimal path
    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l4-opt-full-single-axis', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l4-opt-break-and-label', DATA_VIZ_SCENARIO_PACK);

    const summary = summarizeChallengeProgress(session, DATA_VIZ_SCENARIO_PACK);
    expect(summary.allCompleted).toBe(true);
    expect(summary.interpretabilityScore).toBe(200);
    expect(summary.honestyScore).toBe(200);
    expect(summary.totalScore).toBe(400);
    expect(summary.maxScore).toBe(400);
    expect(summary.learningBand?.id).toBe('steward');

    const restarted = restartChallenge(DATA_VIZ_SCENARIO_PACK, new Date('2026-12-19T00:00:00Z'));
    expect(restarted.completedLevelIds).toEqual([]);
    expect(restarted.currentLevelId).toBe('level-1-chart-scale');
  });

  it('splits verified official sources from stale and unverified sources', () => {
    const prov = evaluateSourceProvenance(
      DATA_VIZ_SCENARIO_PACK.sources,
      new Date('2026-12-19T00:00:00Z'),
      180
    );
    expect(prov.verifiedOfficial.map((s) => s.id)).toEqual([
      'ndsap_ogd_guidelines',
      'mospi_quality_framework',
      'rti_proactive_disclosure',
    ]);
    expect(prov.flaggedStaleOrUnverified.map((s) => s.id)).toEqual([
      'municipal_viz_circular_2022',
      'social_infographic_thread',
    ]);
    expect(prov.flaggedStaleOrUnverified[0].isStale).toBe(true);
    expect(prov.flaggedStaleOrUnverified[1].isUnverified).toBe(true);
  });

  it('enforces explicit consent, data versioning, PII rejection, and reset vs delete controls', () => {
    const storage = createMemoryStorage();
    const session = createChallengeSession({
      pack: DATA_VIZ_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    // Without consent, nothing is saved or loaded
    expect(readStorageConsent(storage)).toBe(false);
    expect(saveProgressWithConsent(session, storage)).toEqual({
      ok: false,
      reason: 'consent_required',
    });
    expect(loadProgressIfConsented(DATA_VIZ_SCENARIO_PACK.dataVersion, DATA_VIZ_SCHEMA_VERSION, storage)).toEqual({
      status: 'no_consent',
      session: null,
    });

    // Grant consent and save
    expect(grantStorageConsent(storage)).toBe(true);
    expect(saveProgressWithConsent(session, storage)).toEqual({ ok: true });

    const loaded = loadProgressIfConsented(
      DATA_VIZ_SCENARIO_PACK.dataVersion,
      DATA_VIZ_SCHEMA_VERSION,
      storage
    );
    expect(loaded.status).toBe('resumed');
    expect(loaded.session.currentLevelId).toBe('level-1-chart-scale');

    // Data version mismatch cleanly blocks stale save
    const versionMismatch = loadProgressIfConsented('2027.01.01-r2', DATA_VIZ_SCHEMA_VERSION, storage);
    expect(versionMismatch.status).toBe('version_mismatch');

    // Rejects PII in persisted payload
    const piiSession = { ...session, note: 'PAN ABCDE1234F or OTP code 123456' };
    expect(findSensitivePersonalData(piiSession).length).toBeGreaterThan(0);
    expect(saveProgressWithConsent(piiSession, storage).reason).toBe('sensitive_data_rejected');
    expect(validatePersistedProgress(piiSession).reason).toBe('sensitive_data_rejected');

    // Corrupted JSON handled cleanly
    storage.setItem(DATA_VIZ_STORAGE_KEYS.progress, '{broken-json');
    expect(
      loadProgressIfConsented(DATA_VIZ_SCENARIO_PACK.dataVersion, DATA_VIZ_SCHEMA_VERSION, storage)
        .status
    ).toBe('corrupted');

    // Reset keeps consent, Delete removes both
    expect(resetProgressOnly(storage)).toBe(true);
    expect(readStorageConsent(storage)).toBe(true);
    expect(deleteAllChallengeData(storage)).toBe(true);
    expect(readStorageConsent(storage)).toBe(false);
  });
});

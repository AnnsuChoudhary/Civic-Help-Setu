import { describe, expect, it } from 'vitest';
import {
  SITE_DIARY_DATA_VERSION,
  SITE_DIARY_SCHEMA_VERSION,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validateLevel,
  validateScenarioPack,
} from '../src/data/siteDiarySchema.js';
import { SITE_DIARY_SCENARIO_PACK } from '../src/data/siteDiaryScenarios.js';
import {
  advanceToNextLevel,
  applyInvestigationDecision,
  checkChronologyOrder,
  computeMaxPossibleScore,
  createInvestigationSession,
  getCurrentLevel,
  getCurrentNode,
  getPackSourceProvenance,
  getSessionProgressSummary,
  jumpToLevel,
  moveChronologyEvent,
  restartCurrentLevel,
  restartInvestigation,
  revealHint,
  setSessionMode,
  setSessionWorksite,
} from '../src/services/siteDiaryEngine.js';
import {
  deleteAllInvestigatorData,
  grantStorageConsent,
  hasStorageConsent,
  loadProgressIfConsented,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/siteDiaryStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('Public Works Site Diary Investigator — Unit Tests (#3552)', () => {
  it('validates the default synthetic scenario pack and enforces schema invariants', () => {
    const res = validateScenarioPack(SITE_DIARY_SCENARIO_PACK);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(SITE_DIARY_SCENARIO_PACK.isSynthetic).toBe(true);
    expect(SITE_DIARY_SCENARIO_PACK.scoringRubric.timed).toBe(false);
    expect(SITE_DIARY_SCENARIO_PACK.scoringRubric.hintPenalty).toBe(0);
    expect(SITE_DIARY_SCENARIO_PACK.scoringRubric.competitiveRanking).toBe(false);
    expect(SITE_DIARY_SCENARIO_PACK.scoringRubric.nonInferencePolicy).toBe(true);
  });

  it('rejects unsupported schemaVersion, non-synthetic packs, and unreachable level graphs', () => {
    const badPack = {
      ...SITE_DIARY_SCENARIO_PACK,
      schemaVersion: '9.9.9',
      isSynthetic: false,
      scoringRubric: {
        ...SITE_DIARY_SCENARIO_PACK.scoringRubric,
        hintPenalty: 5,
        timed: true,
      },
    };
    const res = validateScenarioPack(badPack);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('Unsupported schemaVersion'))).toBe(true);
    expect(res.errors.some((e) => e.includes('isSynthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('hintPenalty'))).toBe(true);
    expect(res.errors.some((e) => e.includes('timed'))).toBe(true);

    const loopLevel = {
      id: 'loop-level',
      order: 1,
      domain: 'photo_diary_crosscheck',
      title: 'Loop',
      summary: 'Loop',
      entryNodeId: 'n1',
      nodes: [
        {
          id: 'n1',
          prompt: 'Q1',
          options: [
            {
              id: 'o1',
              label: 'A',
              points: 10,
              outcomeKind: 'verified_finding',
              nextNodeId: 'n1',
              reasoning: 'Loops back',
              evidenceSourceIds: ['src-work-order-ward14'],
            },
            {
              id: 'o2',
              label: 'B',
              points: 0,
              outcomeKind: 'missed_gap',
              nextNodeId: 'n1',
              reasoning: 'Loops back',
              evidenceSourceIds: ['src-work-order-ward14'],
            },
          ],
        },
      ],
    };
    const levelRes = validateLevel(
      loopLevel,
      new Set(['src-work-order-ward14']),
      new Set()
    );
    expect(levelRes.valid).toBe(false);
    expect(levelRes.errors.some((e) => e.includes('no reachable terminal node'))).toBe(true);
  });

  it('detects and blocks Aadhaar, IFSC, PAN, UPI, and prohibited credential keys', () => {
    const findings = findSensitivePersonalData({
      aadhaar: '1234 5678 9012',
      bankAccount: '9988776655',
      ifsc: 'HDFC0001234',
      otp: '456123',
      nested: { note: 'PAN ABCDE1234F and UPI citizen@okaxis' },
    });
    expect(findings.length).toBeGreaterThanOrEqual(6);
  });

  it('evaluates source provenance for verified, unverified, and stale (>180d) material', () => {
    const refDate = new Date('2026-12-19T00:00:00Z');
    const provenance = getPackSourceProvenance(
      SITE_DIARY_SCENARIO_PACK,
      'WORK-SYN-WARD14-DRAIN',
      refDate
    );
    expect(provenance.hasStaleOrUnverified).toBe(true);
    expect(provenance.verifiedSources.length).toBeGreaterThan(0);
    expect(provenance.unverifiedSources.length).toBeGreaterThan(0);
    expect(provenance.staleSources.some((r) => r.source.id === 'src-legacy-drain-circular')).toBe(
      true
    );

    const legacy = SITE_DIARY_SCENARIO_PACK.sources.find(
      (s) => s.id === 'src-legacy-drain-circular'
    );
    const legacyRev = evaluateSourceProvenance(legacy, refDate);
    expect(legacyRev.isStale).toBe(true);
    expect(legacyRev.flags).toContain('STALE_SOURCE');

    const citizenSrc = SITE_DIARY_SCENARIO_PACK.sources.find(
      (s) => s.id === 'src-citizen-obs-14'
    );
    const citizenRev = evaluateSourceProvenance(citizenSrc, refDate);
    expect(citizenRev.isUnverified).toBe(true);
    expect(citizenRev.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('resolves plain-language vs standard text blocks deterministically', () => {
    const block = {
      standard: 'Sanctioned BOQ extract',
      plain: 'Approved work plan',
    };
    expect(resolveTextVariant(block, false)).toBe('Sanctioned BOQ extract');
    expect(resolveTextVariant(block, true)).toBe('Approved work plan');
  });

  it('runs deterministic branching transitions, scoring, untimed hints, and non-inference summaries', () => {
    let session = createInvestigationSession(SITE_DIARY_SCENARIO_PACK);
    expect(session.timed).toBe(false);
    expect(session.score).toBe(0);
    expect(computeMaxPossibleScore(SITE_DIARY_SCENARIO_PACK)).toBe(125);

    // Reveal hint: zero penalty
    session = revealHint(SITE_DIARY_SCENARIO_PACK, session, 'l1-h1');
    expect(session.revealedHintIds).toContain('l1-h1');
    expect(session.score).toBe(0);

    // Level 1, Node 1 -> Node 2 -> Terminal
    session = applyInvestigationDecision(
      SITE_DIARY_SCENARIO_PACK,
      session,
      'l1-opt-flag-mismatch'
    );
    expect(session.score).toBe(25);
    expect(getCurrentNode(SITE_DIARY_SCENARIO_PACK, session).id).toBe('l1-weather-branch');

    session = applyInvestigationDecision(SITE_DIARY_SCENARIO_PACK, session, 'l1-wb-neutral');
    expect(session.score).toBe(50);
    expect(getCurrentNode(SITE_DIARY_SCENARIO_PACK, session).isTerminal).toBe(true);
    expect(session.completedLevelIds).toContain('level-1-photos-vs-diary');

    // Advance to Level 2 and pick an unsupported allegation branch (0 pts)
    session = advanceToNextLevel(SITE_DIARY_SCENARIO_PACK, session);
    expect(getCurrentLevel(SITE_DIARY_SCENARIO_PACK, session).id).toBe(
      'level-2-measurement-sheets'
    );
    session = applyInvestigationDecision(
      SITE_DIARY_SCENARIO_PACK,
      session,
      'l2-opt-reject-all'
    );
    expect(session.score).toBe(55);

    // Restart Level 2 resets only Level 2 points
    session = restartCurrentLevel(SITE_DIARY_SCENARIO_PACK, session);
    expect(session.score).toBe(50);
    expect(session.completedLevelIds).not.toContain('level-2-measurement-sheets');

    // Complete Levels 2, 3, 4 cleanly
    session = applyInvestigationDecision(
      SITE_DIARY_SCENARIO_PACK,
      session,
      'l2-opt-exact-mb-gap'
    );
    session = advanceToNextLevel(SITE_DIARY_SCENARIO_PACK, session);
    session = applyInvestigationDecision(
      SITE_DIARY_SCENARIO_PACK,
      session,
      'l3-opt-corroborate-split'
    );
    session = advanceToNextLevel(SITE_DIARY_SCENARIO_PACK, session);
    session = applyInvestigationDecision(
      SITE_DIARY_SCENARIO_PACK,
      session,
      'l4-opt-structured-brief'
    );
    session = advanceToNextLevel(SITE_DIARY_SCENARIO_PACK, session);

    expect(session.isComplete).toBe(true);
    expect(session.score).toBe(125);

    const summary = getSessionProgressSummary(
      SITE_DIARY_SCENARIO_PACK,
      session,
      new Date('2026-12-19T00:00:00Z')
    );
    expect(summary.completedLevels).toBe(4);
    expect(summary.percentage).toBe(100);
    expect(summary.competitiveRanking).toBe(false);
    expect(summary.timed).toBe(false);
    expect(summary.inferredEligibility).toBeNull();
    expect(summary.inferredCredibility).toBeNull();
    expect(summary.inferredLegalOutcome).toBeNull();
    expect(summary.inferredRisk).toBeNull();

    // Jump & full restart
    const jumped = jumpToLevel(SITE_DIARY_SCENARIO_PACK, session, 0);
    expect(jumped.currentLevelIndex).toBe(0);
    const restarted = restartInvestigation(SITE_DIARY_SCENARIO_PACK, session);
    expect(restarted.score).toBe(0);
    expect(restarted.decisions).toEqual([]);
  });

  it('orders chronology events deterministically and checks exact date sequence', () => {
    let session = createInvestigationSession(SITE_DIARY_SCENARIO_PACK);
    const lvl4Id = 'level-4-chronology-and-escalation';

    // Initial order is shuffled: [chr-3, chr-1, chr-4, chr-2]
    session = checkChronologyOrder(SITE_DIARY_SCENARIO_PACK, session, lvl4Id);
    expect(session.chronologyChecked[lvl4Id].isExactOrder).toBe(false);

    // Move chr-1 up to index 0, chr-2 up to index 1
    session = moveChronologyEvent(SITE_DIARY_SCENARIO_PACK, session, lvl4Id, 'chr-1-work-order', 'up');
    session = moveChronologyEvent(SITE_DIARY_SCENARIO_PACK, session, lvl4Id, 'chr-2-photo-a', 'up');
    session = moveChronologyEvent(SITE_DIARY_SCENARIO_PACK, session, lvl4Id, 'chr-2-photo-a', 'up');
    session = checkChronologyOrder(SITE_DIARY_SCENARIO_PACK, session, lvl4Id);

    expect(session.chronologyOrders[lvl4Id]).toEqual([
      'chr-1-work-order',
      'chr-2-photo-a',
      'chr-3-contractor-claim',
      'chr-4-mb-verification',
    ]);
    expect(session.chronologyChecked[lvl4Id].isExactOrder).toBe(true);
    expect(session.chronologyChecked[lvl4Id].matchedCount).toBe(4);
  });

  it('switches worksite and untimed mode cleanly', () => {
    let session = createInvestigationSession(SITE_DIARY_SCENARIO_PACK);
    session = setSessionWorksite(SITE_DIARY_SCENARIO_PACK, session, 'WORK-SYN-RURAL-PENDING');
    expect(session.worksiteCode).toBe('WORK-SYN-RURAL-PENDING');

    session = setSessionMode(session, 'self_check_practice');
    expect(session.mode).toBe('self_check_practice');
    expect(session.timed).toBe(false);
  });

  it('persists progress only with explicit consent, rejects version mismatch & PII, and supports reset/delete', () => {
    const storage = createMemoryStorage();
    const session = createInvestigationSession(SITE_DIARY_SCENARIO_PACK);

    // Without consent: blocked
    expect(hasStorageConsent(storage)).toBe(false);
    expect(saveProgressWithConsent(session, { storage })).toEqual({
      saved: false,
      reason: 'CONSENT_NOT_GRANTED',
    });

    // With consent: succeeds
    grantStorageConsent(storage);
    expect(hasStorageConsent(storage)).toBe(true);
    expect(saveProgressWithConsent(session, { storage }).saved).toBe(true);

    // Loads cleanly on matching version
    const loaded = loadProgressIfConsented({
      expectedSchemaVersion: SITE_DIARY_SCHEMA_VERSION,
      expectedDataVersion: SITE_DIARY_DATA_VERSION,
      storage,
    });
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.packId).toBe(SITE_DIARY_SCENARIO_PACK.packId);

    // Rejects outdated dataVersion
    const staleLoad = loadProgressIfConsented({
      expectedSchemaVersion: SITE_DIARY_SCHEMA_VERSION,
      expectedDataVersion: '2027.01.0',
      storage,
    });
    expect(staleLoad.status).toBe('invalid_or_outdated');

    // Rejects sensitive data if injected into session
    const piiAttempt = saveProgressWithConsent(
      { ...session, aadhaar: '1234 5678 9012' },
      { storage }
    );
    expect(piiAttempt.saved).toBe(false);
    expect(piiAttempt.reason).toBe('PROHIBITED_SENSITIVE_DATA');

    // Reset keeps consent, clears progress; Delete clears everything
    resetProgressOnly(storage);
    expect(hasStorageConsent(storage)).toBe(true);
    expect(loadProgressIfConsented({ storage }).status).toBe('empty');

    saveProgressWithConsent(session, { storage });
    deleteAllInvestigatorData(storage);
    expect(hasStorageConsent(storage)).toBe(false);
    expect(loadProgressIfConsented({ storage }).status).toBe('no_consent');
  });
});

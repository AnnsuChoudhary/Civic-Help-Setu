import { describe, expect, it } from 'vitest';
import {
  CYBER_ESCAPE_SCHEMA_VERSION,
  DEFENSE_DIMENSIONS,
  ESCAPE_MODES,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  resolveTextVariant,
  validateMockScreen,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/cyberSafetySchema.js';
import {
  CYBER_SAFETY_DATA_VERSION,
  CYBER_SAFETY_SCENARIO_PACK,
} from '../src/data/cyberSafetyScenarios.js';
import {
  advanceAfterDecision,
  applyDecision,
  createEscapeSession,
  getDebriefSummary,
  getOrderedRooms,
  getPackProvenanceSummary,
  inspectClue,
  isEscapeComplete,
  restartCurrentRoom,
  revealHint,
  switchMode,
  switchScenario,
} from '../src/services/cyberSafetyEngine.js';
import {
  deleteAllEscapeRoomData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../src/services/cyberSafetyStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Civic Cyber-Safety Escape Room — Unit Tests (#3539)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('validates the bundled 5-room scenario pack with zero PII findings', () => {
    const result = validateScenarioPack(CYBER_SAFETY_SCENARIO_PACK);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.sensitiveFindings).toEqual([]);
    expect(getOrderedRooms(CYBER_SAFETY_SCENARIO_PACK)).toHaveLength(5);
  });

  it('rejects mock screens that collect personal data or packs with disallowed PII', () => {
    const badMock = validateMockScreen({
      id: 'BAD-MOCK',
      kind: 'mock_portal',
      syntheticOnly: true,
      collectsPersonalData: true,
      title: 'Bad',
      headerLine: 'https://example.invalid',
      lines: ['Test'],
    });
    expect(badMock.valid).toBe(false);

    const piiFindings = findSensitivePersonalData({
      note: 'User aadhaar 1234 5678 9012 and PAN ABCDE1234F',
      otpCode: '998877',
    });
    expect(piiFindings.length).toBeGreaterThanOrEqual(3);
  });

  it('evaluates official provenance freshness and flags stale & unverified sources', () => {
    const summary = getPackProvenanceSummary(CYBER_SAFETY_SCENARIO_PACK, refDate);
    expect(summary.verifiedFreshSources.length).toBe(4);
    expect(summary.staleCount).toBe(2); // SRC-UIDAI-DOMAIN-STALE + SRC-UNVERIFIED-FORWARD
    expect(summary.unverifiedCount).toBe(1); // SRC-UNVERIFIED-FORWARD

    const staleEval = evaluateSourceProvenance(
      CYBER_SAFETY_SCENARIO_PACK.sources.find((s) => s.id === 'SRC-UIDAI-DOMAIN-STALE'),
      refDate
    );
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.isUnverified).toBe(false);
    expect(staleEval.flags).toContain('STALE_SOURCE');

    const unverifiedEval = evaluateSourceProvenance(
      CYBER_SAFETY_SCENARIO_PACK.sources.find((s) => s.id === 'SRC-UNVERIFIED-FORWARD'),
      refDate
    );
    expect(unverifiedEval.isUnverified).toBe(true);
    expect(unverifiedEval.flags).toContain('UNVERIFIED_SOURCE');
  });

  it('executes deterministic branching, scoring, hints, clues, and room restart across all 5 rooms', () => {
    let session = createEscapeSession({
      pack: CYBER_SAFETY_SCENARIO_PACK,
      mode: ESCAPE_MODES.GUIDED_CHALLENGE,
      referenceDate: refDate,
    });

    session = inspectClue(session, 'clue-r1-urgency');
    session = revealHint(session, 'hint-r1-n1-1');
    expect(session.inspectedClueIds).toEqual(['clue-r1-urgency']);
    expect(session.revealedHintIds).toEqual(['hint-r1-n1-1']);

    // Duplicate decision on same node is ignored until advanceAfterDecision
    session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, 'r1-n1-opt-safe');
    const scoreAfterFirst = session.score;
    session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, 'r1-n1-opt-risk');
    expect(session.score).toBe(scoreAfterFirst);
    expect(session.lastDecision.isPreferred).toBe(true);

    // Advance within room 1
    session = advanceAfterDecision(session, CYBER_SAFETY_SCENARIO_PACK);
    expect(session.currentNodeId).toBe('r1-n2-email');

    // Restart room 1 restores baseline score & entry node
    session = restartCurrentRoom(session, CYBER_SAFETY_SCENARIO_PACK);
    expect(session.currentNodeId).toBe('r1-n1-sms');
    expect(session.score).toBe(0);
    expect(session.history).toHaveLength(0);

    // Complete all 5 rooms deterministically using preferred options
    const rooms = getOrderedRooms(CYBER_SAFETY_SCENARIO_PACK);
    for (const room of rooms) {
      expect(session.currentRoomId).toBe(room.id);
      for (const node of room.nodes) {
        expect(session.currentNodeId).toBe(node.id);
        session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, node.preferredOptionId);
        expect(session.lastDecision.preferredEvidenceSummary).toBeTruthy();
        session = advanceAfterDecision(session, CYBER_SAFETY_SCENARIO_PACK);
      }
      expect(session.completedRoomIds).toContain(room.id);
    }

    expect(isEscapeComplete(session, CYBER_SAFETY_SCENARIO_PACK)).toBe(true);
    expect(session.score).toBe(200);
    expect(session.maxPossibleScore).toBe(200);
    for (const dim of DEFENSE_DIMENSIONS) {
      expect(session.metrics[dim]).toBeGreaterThanOrEqual(0);
      expect(session.metrics[dim]).toBeLessThanOrEqual(100);
    }

    const debrief = getDebriefSummary(session, CYBER_SAFETY_SCENARIO_PACK, refDate);
    expect(debrief.educationalOnly).toBe(true);
    expect(debrief.untimed).toBe(true);
    expect(debrief.competitiveRanking).toBe(false);
    expect(debrief.inferredEligibility).toBeNull();
    expect(debrief.inferredRisk).toBeNull();
    expect(debrief.inferredCredibility).toBeNull();
    expect(debrief.inferredEntitlement).toBeNull();
    expect(debrief.roomsCompleted).toBe(5);
    expect(debrief.totalDecisions).toBe(10);
  });

  it('supports untimed practice mode without numeric score display and scenario switching', () => {
    let session = createEscapeSession({
      pack: CYBER_SAFETY_SCENARIO_PACK,
      scenarioId: 'ACCT-SENIOR-SYNTH-02',
      mode: ESCAPE_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });
    expect(session.metrics.phishingDefense).toBe(45);
    expect(session.untimed).toBe(true);

    const debriefPractice = getDebriefSummary(session, CYBER_SAFETY_SCENARIO_PACK, refDate);
    expect(debriefPractice.practiceMode).toBe(true);
    expect(debriefPractice.score).toBeNull();

    session = switchMode(session, ESCAPE_MODES.GUIDED_CHALLENGE);
    expect(session.mode).toBe(ESCAPE_MODES.GUIDED_CHALLENGE);
    session = switchScenario(session, CYBER_SAFETY_SCENARIO_PACK, 'ACCT-CITIZEN-SYNTH-01', refDate);
    expect(session.scenarioId).toBe('ACCT-CITIZEN-SYNTH-01');
    expect(session.metrics.phishingDefense).toBe(55);
  });

  it('enforces explicit consent, actor scoping, schema/data-version checks, and clean reset in storage', () => {
    const storage = createMemoryStorage();
    const citizenActor = { id: 'citizen-42', role: 'citizen' };
    expect(resolveStorageScope(null)).toBe('guest');
    expect(resolveStorageScope(citizenActor)).toBe('user:citizen-42');

    let session = createEscapeSession({
      pack: CYBER_SAFETY_SCENARIO_PACK,
      referenceDate: refDate,
    });
    session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, 'r1-n1-opt-safe');

    // Refuses write without consent
    expect(saveProgressWithConsent(session, { storage, actor: citizenActor })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grants consent and saves
    expect(grantStorageConsent({ storage, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: citizenActor })).toBe(true);
    expect(saveProgressWithConsent(session, { storage, actor: citizenActor }).ok).toBe(true);

    // Rejects PII if injected into session
    const piiSave = saveProgressWithConsent(
      { ...session, unsafeNote: '1234-5678-9012' },
      { storage, actor: citizenActor }
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.reason).toBe('sensitive_data_rejected');

    // Rejects mismatched dataVersion and schemaVersion cleanly
    expect(
      loadProgressIfConsented('2027.01.0', CYBER_ESCAPE_SCHEMA_VERSION, {
        storage,
        actor: citizenActor,
      }).status
    ).toBe('data_version_mismatch');

    expect(
      loadProgressIfConsented(CYBER_SAFETY_DATA_VERSION, '2.0.0', {
        storage,
        actor: citizenActor,
      }).status
    ).toBe('schema_mismatch');

    // Loads matching version
    const loaded = loadProgressIfConsented(
      CYBER_SAFETY_DATA_VERSION,
      CYBER_ESCAPE_SCHEMA_VERSION,
      { storage, actor: citizenActor }
    );
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.scenarioId).toBe('ACCT-CITIZEN-SYNTH-01');

    // Validate persisted shape helper directly
    expect(validatePersistedProgress({ schemaVersion: '9.9.9' }).reason).toBe(
      'schema_mismatch'
    );

    // Reset progress and revoke consent
    expect(resetProgressOnly({ storage, actor: citizenActor })).toBe(true);
    expect(
      loadProgressIfConsented(CYBER_SAFETY_DATA_VERSION, CYBER_ESCAPE_SCHEMA_VERSION, {
        storage,
        actor: citizenActor,
      }).status
    ).toBe('empty');

    expect(deleteAllEscapeRoomData({ storage, actor: citizenActor })).toBe(true);
    expect(readStorageConsent({ storage, actor: citizenActor })).toBe(false);
  });

  it('resolves plain-language and i18n variants safely', () => {
    const block = {
      standard: 'Standard cyber guidance',
      plain: 'Simple plain cyber guidance',
      i18nKey: 'cyberEscape.sample',
    };
    const mockT = (key, fb) => (key === 'cyberEscape.sample_plain' ? 'Translated Plain' : fb);
    expect(resolveTextVariant(block, false, null)).toBe('Standard cyber guidance');
    expect(resolveTextVariant(block, true, null)).toBe('Simple plain cyber guidance');
    expect(resolveTextVariant(block, true, mockT)).toBe('Translated Plain');
  });
});

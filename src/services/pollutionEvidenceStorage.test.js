import { describe, it, expect, vi } from 'vitest';
import {
  clearAllPollutionQuestProgress,
  getPollutionQuestConsent,
  listSavedPollutionQuestProgress,
  loadPollutionQuestProgress,
  POLLUTION_QUEST_STORAGE_KEY,
  resetPollutionQuestProgress,
  savePollutionQuestProgress,
  setPollutionQuestConsent,
} from './pollutionEvidenceStorage.js';
import {
  applyStageDecision,
  createSessionState,
  findScenario,
  loadScenarios,
} from './pollutionEvidenceQuestService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    _map: store,
  };
}

const scenarios = loadScenarios();
const airScenario = findScenario('air-pm25-roadside-calibration', scenarios);
const waterScenario = findScenario('water-turbidity-drain-sampling', scenarios);

describe('pollutionEvidenceStorage (#3574)', () => {
  it('writes nothing without explicit consent and blocks saves when consent is absent', () => {
    const storage = makeMemoryStorage();
    expect(getPollutionQuestConsent(storage, 'guest')).toBe(false);
    expect(loadPollutionQuestProgress(airScenario, { storage, actorId: 'guest' }).status).toBe('no_consent');

    const session = createSessionState(airScenario);
    const saveRes = savePollutionQuestProgress(airScenario, session, { storage, actorId: 'guest' });
    expect(saveRes).toEqual({ saved: false, reason: 'no_consent' });
    expect(storage._map.size).toBe(0);
  });

  it('saves, loads, lists, resets single scenario, and deletes all on consent withdrawal', () => {
    const storage = makeMemoryStorage();
    setPollutionQuestConsent(true, storage, 'citizen-1');
    expect(getPollutionQuestConsent(storage, 'citizen-1')).toBe(true);

    let session = createSessionState(airScenario);
    session = applyStageDecision(airScenario, session, 'calibration_audit', 'cal-opt-rh-drift');

    const saved = savePollutionQuestProgress(airScenario, session, { storage, actorId: 'citizen-1' });
    expect(saved.saved).toBe(true);

    const loaded = loadPollutionQuestProgress(airScenario, { storage, actorId: 'citizen-1' });
    expect(loaded.status).toBe('ready');
    expect(loaded.session.score).toBe(30);

    // Save second scenario for same actor
    const waterSession = createSessionState(waterScenario);
    savePollutionQuestProgress(waterScenario, waterSession, { storage, actorId: 'citizen-1' });

    const list = listSavedPollutionQuestProgress(scenarios, { storage, actorId: 'citizen-1' });
    expect(Object.keys(list)).toEqual([
      'air-pm25-roadside-calibration',
      'water-turbidity-drain-sampling',
    ]);

    // Reset single scenario
    expect(resetPollutionQuestProgress(airScenario.slug, { storage, actorId: 'citizen-1' })).toBe(true);
    expect(loadPollutionQuestProgress(airScenario, { storage, actorId: 'citizen-1' }).status).toBe('empty');
    expect(loadPollutionQuestProgress(waterScenario, { storage, actorId: 'citizen-1' }).status).toBe('ready');

    // Withdraw consent deletes all stored data for actor
    setPollutionQuestConsent(false, storage, 'citizen-1');
    expect(getPollutionQuestConsent(storage, 'citizen-1')).toBe(false);
    expect(storage.getItem(POLLUTION_QUEST_STORAGE_KEY)).toBeNull();
  });

  it('isolates actors and clears only the active actor when multiple actors exist', () => {
    const storage = makeMemoryStorage();
    setPollutionQuestConsent(true, storage, 'actor-a');
    setPollutionQuestConsent(true, storage, 'actor-b');

    savePollutionQuestProgress(airScenario, createSessionState(airScenario), { storage, actorId: 'actor-a' });
    savePollutionQuestProgress(waterScenario, createSessionState(waterScenario), { storage, actorId: 'actor-b' });

    clearAllPollutionQuestProgress({ storage, actorId: 'actor-a' });
    expect(getPollutionQuestConsent(storage, 'actor-a')).toBe(false);
    expect(getPollutionQuestConsent(storage, 'actor-b')).toBe(true);
    expect(loadPollutionQuestProgress(waterScenario, { storage, actorId: 'actor-b' }).status).toBe('ready');
  });

  it('handles corrupted storage JSON and LeakGuard sensitive-pattern blocking gracefully', () => {
    const storage = makeMemoryStorage();
    storage.setItem(POLLUTION_QUEST_STORAGE_KEY, '{bad json');
    expect(getPollutionQuestConsent(storage, 'guest')).toBe(false);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setPollutionQuestConsent(true, storage, 'guest');
    const session = {
      ...createSessionState(airScenario),
      fieldNote: '1234 5678 9012',
    };
    const res = savePollutionQuestProgress(airScenario, session, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
    warnSpy.mockRestore();
  });
});

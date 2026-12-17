import { describe, it, expect } from 'vitest';
import {
  clearAllTournamentProgress,
  getTournamentStorageConsent,
  listSavedTournamentProgress,
  loadTournamentProgress,
  resetTournamentProgress,
  saveTournamentProgress,
  setTournamentStorageConsent,
  TRANSLATION_TOURNAMENT_STORAGE_KEY,
} from './translationTournamentStorage.js';
import {
  applyStageDecision,
  createSessionState,
  findScenario,
  loadScenarios,
} from './translationTournamentService.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    _map: map,
  };
}

const scenarios = loadScenarios();
const scenario = findScenario('show-cause-hearing-translation', scenarios);

describe('translationTournamentStorage', () => {
  it('blocks writes until explicit user consent is granted', () => {
    const storage = makeMemoryStorage();
    const session = createSessionState(scenario);

    expect(getTournamentStorageConsent(storage, 'guest')).toBe(false);
    expect(saveTournamentProgress(scenario, session, { storage, actorId: 'guest' })).toEqual({
      saved: false,
      reason: 'no_consent',
    });
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();
    expect(loadTournamentProgress(scenario, { storage, actorId: 'guest' }).status).toBe(
      'no_consent'
    );
  });

  it('persists, isolates by actor, resets single scenario, and deletes all on withdrawal', () => {
    const storage = makeMemoryStorage();
    setTournamentStorageConsent(true, storage, 'user-1');
    expect(getTournamentStorageConsent(storage, 'user-1')).toBe(true);
    expect(getTournamentStorageConsent(storage, 'user-2')).toBe(false);

    let session = createSessionState(scenario);
    session = applyStageDecision(session, scenario, 'stage-clause-audit', 's1-opt-accurate');
    const saved = saveTournamentProgress(scenario, session, { storage, actorId: 'user-1' });
    expect(saved.saved).toBe(true);

    const loaded = loadTournamentProgress(scenario, { storage, actorId: 'user-1' });
    expect(loaded.status).toBe('ok');
    expect(loaded.session.score).toBe(30);

    const listed = listSavedTournamentProgress(scenarios, { storage, actorId: 'user-1' });
    expect(listed[scenario.slug].score).toBe(30);
    expect(listSavedTournamentProgress(scenarios, { storage, actorId: 'user-2' })).toEqual({});

    expect(resetTournamentProgress(scenario.slug, { storage, actorId: 'user-1' })).toBe(true);
    expect(loadTournamentProgress(scenario, { storage, actorId: 'user-1' }).status).toBe('empty');

    setTournamentStorageConsent(false, storage, 'user-1');
    expect(getTournamentStorageConsent(storage, 'user-1')).toBe(false);
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();

    setTournamentStorageConsent(true, storage, 'user-1');
    saveTournamentProgress(scenario, session, { storage, actorId: 'user-1' });
    expect(clearAllTournamentProgress({ storage, actorId: 'user-1' })).toBe(true);
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();
  });

  it('blocks storage writes containing prohibited sensitive patterns via LeakGuard', () => {
    const storage = makeMemoryStorage();
    setTournamentStorageConsent(true, storage, 'user-1');
    const dirtySession = {
      ...createSessionState(scenario),
      reviewerNote: '1234 5678 9012',
    };
    const res = saveTournamentProgress(scenario, dirtySession, { storage, actorId: 'user-1' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
  });
});

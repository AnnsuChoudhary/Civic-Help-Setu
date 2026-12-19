import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CIVIC_RIGHTS_ESCAPE_SCENARIOS } from '../data/civicRightsEscapeScenarios/index.js';
import {
  applyBranchChoice,
  advanceStage,
  createSessionState,
} from './civicRightsEscapeService.js';
import {
  clearAllEscapeRoomProgress,
  ESCAPE_ROOM_STORAGE_KEY,
  getEscapeStorageConsent,
  listSavedEscapeRoomProgress,
  loadEscapeRoomProgress,
  resetEscapeRoomProgress,
  saveEscapeRoomProgress,
  setEscapeStorageConsent,
} from './civicRightsEscapeStorage.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((key) => (store.has(key) ? store.get(key) : null)),
    setItem: vi.fn((key, val) => store.set(key, String(val))),
    removeItem: vi.fn((key) => store.delete(key)),
    clear: vi.fn(() => store.clear()),
  };
}

describe('civicRightsEscapeStorage (#3568)', () => {
  const scenario = CIVIC_RIGHTS_ESCAPE_SCENARIOS[0];
  let storage;

  beforeEach(() => {
    storage = makeMockStorage();
  });

  it('never writes to storage without explicit consent', () => {
    expect(getEscapeStorageConsent(storage, 'guest')).toBe(false);
    const session = createSessionState(scenario);
    const res = saveEscapeRoomProgress(scenario, session, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('persists, resumes, isolates by actor, resets, and deletes on consent withdrawal', () => {
    const consentRes = setEscapeStorageConsent(true, storage, 'user-a');
    expect(consentRes.consentGranted).toBe(true);

    let session = createSessionState(scenario);
    session = applyBranchChoice(scenario, session, 'opt-dgro-exception');
    session = advanceStage(scenario, session);

    const saveRes = saveEscapeRoomProgress(scenario, session, { storage, actorId: 'user-a' });
    expect(saveRes.saved).toBe(true);

    const loadedA = loadEscapeRoomProgress(scenario, { storage, actorId: 'user-a' });
    expect(loadedA.status).toBe('loaded');
    expect(loadedA.session?.currentStageId).toBe('room-2-pension-forum');

    const loadedB = loadEscapeRoomProgress(scenario, { storage, actorId: 'user-b' });
    expect(loadedB.status).toBe('consent_not_granted');

    const listedA = listSavedEscapeRoomProgress(CIVIC_RIGHTS_ESCAPE_SCENARIOS, {
      storage,
      actorId: 'user-a',
    });
    expect(Object.keys(listedA)).toEqual([scenario.id]);

    expect(resetEscapeRoomProgress(scenario.id, { storage, actorId: 'user-a' })).toBe(true);
    expect(loadEscapeRoomProgress(scenario, { storage, actorId: 'user-a' }).status).toBe('empty');

    expect(clearAllEscapeRoomProgress({ storage, actorId: 'user-a' })).toBe(true);
    expect(storage.getItem(ESCAPE_ROOM_STORAGE_KEY)).toBeNull();
  });
});

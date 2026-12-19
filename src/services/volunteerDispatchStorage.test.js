import { describe, it, expect } from 'vitest';
import {
  clearAllDispatchProgress,
  getDispatchStorageConsent,
  listSavedDispatchProgress,
  loadDispatchProgress,
  resetDispatchProgress,
  saveDispatchProgress,
  setDispatchStorageConsent,
  VOLUNTEER_DISPATCH_STORAGE_KEY,
} from './volunteerDispatchStorage.js';
import {
  createSessionState,
  findScenario,
  loadScenarios,
  setTaskAssignment,
} from './volunteerDispatchSimulationService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

const scenarios = loadScenarios();
const scenario = findScenario('ward-ration-helpdesk-drive', scenarios);

describe('volunteerDispatchStorage consent-gated persistence', () => {
  it('blocks persistence until explicit consent is granted', () => {
    const storage = makeMemoryStorage();
    const session = createSessionState(scenario);

    expect(getDispatchStorageConsent(storage, 'guest')).toBe(false);
    const saveRes = saveDispatchProgress(scenario, session, { storage, actorId: 'guest' });
    expect(saveRes).toEqual({ saved: false, reason: 'no_consent' });
    expect(storage.getItem(VOLUNTEER_DISPATCH_STORAGE_KEY)).toBeNull();

    const loadRes = loadDispatchProgress(scenario, { storage, actorId: 'guest' });
    expect(loadRes.status).toBe('no_consent');
  });

  it('saves, scopes by actor, resets single scenario, and purges on consent withdrawal', () => {
    const storage = makeMemoryStorage();
    setDispatchStorageConsent(true, storage, 'actor-1');
    expect(getDispatchStorageConsent(storage, 'actor-1')).toBe(true);
    expect(getDispatchStorageConsent(storage, 'actor-2')).toBe(false);

    let session = createSessionState(scenario);
    session = setTaskAssignment(session, 'task-kiosk-desk', 'vol-aarav');
    const saved = saveDispatchProgress(scenario, session, { storage, actorId: 'actor-1' });
    expect(saved.saved).toBe(true);

    const loaded = loadDispatchProgress(scenario, { storage, actorId: 'actor-1' });
    expect(loaded.status).toBe('ok');
    expect(loaded.session.assignments['task-kiosk-desk']).toBe('vol-aarav');

    const map = listSavedDispatchProgress(scenarios, { storage, actorId: 'actor-1' });
    expect(map[scenario.slug]).toBeTruthy();

    resetDispatchProgress(scenario.slug, { storage, actorId: 'actor-1' });
    expect(loadDispatchProgress(scenario, { storage, actorId: 'actor-1' }).status).toBe('empty');

    saveDispatchProgress(scenario, session, { storage, actorId: 'actor-1' });
    clearAllDispatchProgress({ storage, actorId: 'actor-1' });
    expect(getDispatchStorageConsent(storage, 'actor-1')).toBe(false);
    expect(storage.getItem(VOLUNTEER_DISPATCH_STORAGE_KEY)).toBeNull();
  });

  it('blocks storage writes containing prohibited Aadhaar-like 12-digit numbers via LeakGuard', () => {
    const storage = makeMemoryStorage();
    setDispatchStorageConsent(true, storage, 'guest');
    const badSession = {
      ...createSessionState(scenario),
      reflectionNote: '1234 5678 9012',
    };
    const res = saveDispatchProgress(scenario, badSession, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
  });
});

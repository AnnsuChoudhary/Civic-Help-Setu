import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearAllAssetMysteryProgress,
  getAssetMysteryConsent,
  listSavedAssetMysteryProgress,
  loadAssetMysteryProgress,
  PUBLIC_ASSET_MYSTERY_STORAGE_KEY,
  resetAssetMysteryProgress,
  saveAssetMysteryProgress,
  setAssetMysteryConsent,
} from './publicAssetMysteryStorage.js';
import {
  applyStageDecision,
  createSessionState,
  findScenario,
  loadScenarios,
} from './publicAssetMysteryService.js';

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

describe('publicAssetMysteryStorage (#3573)', () => {
  const scenarios = loadScenarios();
  const scenario1 = findScenario('ward-community-hall-deed-split', scenarios);
  const scenario2 = findScenario('dispensary-annex-handover-gap', scenarios);
  let storage;

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('refuses to store progress until explicit consent is granted', () => {
    expect(getAssetMysteryConsent(storage, 'guest')).toBe(false);
    const session = createSessionState(scenario1);
    const saveRes = saveAssetMysteryProgress(scenario1, session, { storage, actorId: 'guest' });
    expect(saveRes.saved).toBe(false);
    expect(saveRes.reason).toBe('no_consent');
    expect(storage._map.size).toBe(0);

    const loadRes = loadAssetMysteryProgress(scenario1, { storage, actorId: 'guest' });
    expect(loadRes.status).toBe('no_consent');
  });

  it('persists, lists, resets, and deletes progress per actor scope', () => {
    setAssetMysteryConsent(true, storage, 'actor-a');
    expect(getAssetMysteryConsent(storage, 'actor-a')).toBe(true);
    expect(getAssetMysteryConsent(storage, 'actor-b')).toBe(false);

    let sessionA = createSessionState(scenario1);
    sessionA = applyStageDecision(scenario1, sessionA, 'stage-l1-linkage', 'l1-s1-opt-b');
    const res = saveAssetMysteryProgress(scenario1, sessionA, { storage, actorId: 'actor-a' });
    expect(res.saved).toBe(true);

    const listedA = listSavedAssetMysteryProgress(scenarios, { storage, actorId: 'actor-a' });
    expect(listedA[scenario1.slug].score).toBe(30);
    expect(listSavedAssetMysteryProgress(scenarios, { storage, actorId: 'actor-b' })).toEqual({});

    // Save scenario2 then reset only scenario1
    const sessionA2 = createSessionState(scenario2);
    saveAssetMysteryProgress(scenario2, sessionA2, { storage, actorId: 'actor-a' });
    resetAssetMysteryProgress(scenario1.slug, { storage, actorId: 'actor-a' });

    const listedAfterReset = listSavedAssetMysteryProgress(scenarios, { storage, actorId: 'actor-a' });
    expect(listedAfterReset[scenario1.slug]).toBeUndefined();
    expect(listedAfterReset[scenario2.slug]).toBeDefined();

    // Clear all removes key cleanly when no actors remain
    clearAllAssetMysteryProgress({ storage, actorId: 'actor-a' });
    expect(storage.getItem(PUBLIC_ASSET_MYSTERY_STORAGE_KEY)).toBeNull();
  });

  it('blocks saving payloads containing sensitive LeakGuard patterns', () => {
    setAssetMysteryConsent(true, storage, 'guest');
    const session = createSessionState(scenario1);
    session.fieldNote = 'Citizen Aadhaar 9988 7766 5544';
    const res = saveAssetMysteryProgress(scenario1, session, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
  });
});

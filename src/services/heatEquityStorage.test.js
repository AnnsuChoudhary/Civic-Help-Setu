import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearAllHeatEquityProgress,
  getHeatEquityStorageConsent,
  HEAT_EQUITY_STORAGE_KEY,
  listSavedHeatEquityProgress,
  loadHeatEquityProgress,
  resetHeatEquityProgress,
  saveHeatEquityProgress,
  setHeatEquityStorageConsent,
} from './heatEquityStorage';
import {
  applyStageDecision,
  createSessionState,
  findScenario,
} from './heatEquityDetectiveService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('heatEquityStorage (consent-gated & actor-scoped)', () => {
  let storage;
  const suryapur = findScenario('suryapur-canopy-dilution');

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('does not write anything without explicit user consent', () => {
    expect(getHeatEquityStorageConsent(storage, 'actor-1')).toBe(false);
    const session = createSessionState(suryapur);
    const saveRes = saveHeatEquityProgress(suryapur, session, { storage, actorId: 'actor-1' });
    expect(saveRes).toEqual({ saved: false, reason: 'no_consent' });
    expect(storage.getItem(HEAT_EQUITY_STORAGE_KEY)).toBeNull();
  });

  it('persists, lists, isolates by actor, resets, and purges on consent withdrawal', () => {
    setHeatEquityStorageConsent(true, storage, 'actor-a');
    expect(getHeatEquityStorageConsent(storage, 'actor-a')).toBe(true);
    expect(getHeatEquityStorageConsent(storage, 'actor-b')).toBe(false);

    let session = createSessionState(suryapur);
    session = applyStageDecision(session, suryapur, 'stage-1-spatial-audit', 'opt-mean-dilution');
    const saved = saveHeatEquityProgress(suryapur, session, { storage, actorId: 'actor-a' });
    expect(saved.saved).toBe(true);

    const loadedA = loadHeatEquityProgress(suryapur, { storage, actorId: 'actor-a' });
    expect(loadedA.status).toBe('ok');
    expect(loadedA.session.equityScore).toBe(30);

    const loadedB = loadHeatEquityProgress(suryapur, { storage, actorId: 'actor-b' });
    expect(loadedB.status).toBe('no_consent');

    const listed = listSavedHeatEquityProgress([suryapur], { storage, actorId: 'actor-a' });
    expect(listed[suryapur.slug].equityScore).toBe(30);

    // Reset single scenario
    expect(resetHeatEquityProgress(suryapur.slug, { storage, actorId: 'actor-a' })).toBe(true);
    expect(loadHeatEquityProgress(suryapur, { storage, actorId: 'actor-a' }).status).toBe('empty');

    // Withdraw consent & delete all
    expect(clearAllHeatEquityProgress({ storage, actorId: 'actor-a' })).toBe(true);
    expect(getHeatEquityStorageConsent(storage, 'actor-a')).toBe(false);
    expect(storage.getItem(HEAT_EQUITY_STORAGE_KEY)).toBeNull();
  });

  it('blocks writing prohibited sensitive patterns via LeakGuard', () => {
    setHeatEquityStorageConsent(true, storage, 'actor-leak');
    const session = createSessionState(suryapur);
    session.investigatorNote = '1234 5678 9012';
    const res = saveHeatEquityProgress(suryapur, session, { storage, actorId: 'actor-leak' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_failed');
  });

  it('handles unavailable storage gracefully without throwing', () => {
    expect(getHeatEquityStorageConsent(null, 'guest')).toBe(false);
    const loaded = loadHeatEquityProgress(suryapur, { storage: null, actorId: 'guest' });
    expect(loaded.status).toBe('unavailable');
    const saved = saveHeatEquityProgress(suryapur, createSessionState(suryapur), {
      storage: null,
      actorId: 'guest',
    });
    expect(saved.saved).toBe(false);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import {
  DISCHARGE_SIM_STORAGE_KEY,
  clearAllDischargeSimProgress,
  getDischargeSimConsent,
  listSavedDischargeSimProgress,
  loadDischargeSimProgress,
  resetDischargeSimProgress,
  saveDischargeSimProgress,
  setDischargeSimConsent,
} from './dischargeContinuityStorage.js';
import { createSessionState, findScenario, loadScenarios } from './dischargeContinuitySimulatorService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
  };
}

describe('dischargeContinuityStorage', () => {
  let storage;
  const scenarios = loadScenarios();
  const scenario = findScenario('kaveri-ward-transit-handoff', scenarios);

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('never stores progress unless explicit consent is granted', () => {
    const session = createSessionState(scenario);
    expect(getDischargeSimConsent(storage, 'guest')).toBe(false);

    const saveRes = saveDischargeSimProgress(scenario.slug, session, { storage, actorId: 'guest' });
    expect(saveRes.ok).toBe(false);
    expect(saveRes.skipped).toBe(true);
    expect(storage.getItem(DISCHARGE_SIM_STORAGE_KEY)).toBeNull();
  });

  it('saves, loads, lists, and deletes progress after explicit consent', () => {
    const consentRes = setDischargeSimConsent(true, storage, 'guest');
    expect(consentRes.ok).toBe(true);
    expect(getDischargeSimConsent(storage, 'guest')).toBe(true);

    const session = { ...createSessionState(scenario), stageIndex: 1, auditSubmitted: true };
    const saveRes = saveDischargeSimProgress(scenario.slug, session, { storage, actorId: 'guest' });
    expect(saveRes.ok).toBe(true);

    const loaded = loadDischargeSimProgress(scenario.slug, { storage, actorId: 'guest' });
    expect(loaded).not.toBeNull();
    expect(loaded.stageIndex).toBe(1);

    const listed = listSavedDischargeSimProgress(scenarios, { storage, actorId: 'guest' });
    expect(Object.keys(listed)).toEqual([scenario.slug]);

    resetDischargeSimProgress(scenario.slug, { storage, actorId: 'guest' });
    expect(loadDischargeSimProgress(scenario.slug, { storage, actorId: 'guest' })).toBeNull();
  });

  it('blocks saving sessions containing prohibited personal identifiers', () => {
    setDischargeSimConsent(true, storage, 'guest');
    const badSession = {
      ...createSessionState(scenario),
      reflectionNote: 'Aadhaar 9988 7766 5544',
    };
    const res = saveDischargeSimProgress(scenario.slug, badSession, { storage, actorId: 'guest' });
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/Blocked sensitive input/i);
  });

  it('purges all saved data on consent withdrawal while isolating other actors', () => {
    setDischargeSimConsent(true, storage, 'actor-1');
    setDischargeSimConsent(true, storage, 'actor-2');
    saveDischargeSimProgress(scenario.slug, createSessionState(scenario), { storage, actorId: 'actor-1' });
    saveDischargeSimProgress(scenario.slug, createSessionState(scenario), { storage, actorId: 'actor-2' });

    clearAllDischargeSimProgress({ storage, actorId: 'actor-1' });
    expect(getDischargeSimConsent(storage, 'actor-1')).toBe(false);
    expect(loadDischargeSimProgress(scenario.slug, { storage, actorId: 'actor-1' })).toBeNull();
    expect(loadDischargeSimProgress(scenario.slug, { storage, actorId: 'actor-2' })).not.toBeNull();

    clearAllDischargeSimProgress({ storage, actorId: 'actor-2' });
    expect(storage.getItem(DISCHARGE_SIM_STORAGE_KEY)).toBeNull();
  });
});

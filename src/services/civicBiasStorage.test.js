import { describe, it, expect, beforeEach } from 'vitest';
import {
  CIVIC_BIAS_STORAGE_KEY,
  clearAllBiasProgress,
  getBiasStorageConsent,
  listSavedBiasProgress,
  loadBiasProgress,
  resetBiasProgress,
  saveBiasProgress,
  setBiasStorageConsent,
} from './civicBiasStorage.js';
import {
  applyStageDecision,
  createSessionState,
  findScenario,
  loadScenarios,
} from './civicBiasInvestigationService.js';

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
const rationScenario = findScenario('digital-kiosk-ration-feedback', scenarios);

describe('civicBiasStorage consent gating and leak guard', () => {
  let storage;

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('refuses to write progress until explicit consent is granted', () => {
    const session = createSessionState(rationScenario);
    const saveRes = saveBiasProgress(rationScenario, session, { storage, actorId: 'citizen-1' });
    expect(saveRes).toEqual({ saved: false, reason: 'no_consent' });
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(false);

    const loadRes = loadBiasProgress(rationScenario, { storage, actorId: 'citizen-1' });
    expect(loadRes.status).toBe('no_consent');
    expect(loadRes.consentGranted).toBe(false);
  });

  it('saves, resumes, resets single scenario, and isolates actors after consent', () => {
    setBiasStorageConsent(true, storage, 'citizen-a');
    expect(getBiasStorageConsent(storage, 'citizen-a')).toBe(true);
    expect(getBiasStorageConsent(storage, 'citizen-b')).toBe(false);

    let session = createSessionState(rationScenario);
    session = applyStageDecision(rationScenario, session, { optionId: 'opt-underrep-offline' }).nextSession;
    const saved = saveBiasProgress(rationScenario, session, { storage, actorId: 'citizen-a' });
    expect(saved.saved).toBe(true);

    const loadedA = loadBiasProgress(rationScenario, { storage, actorId: 'citizen-a' });
    expect(loadedA.status).toBe('ok');
    expect(loadedA.session.score).toBe(25);

    const loadedB = loadBiasProgress(rationScenario, { storage, actorId: 'citizen-b' });
    expect(loadedB.status).toBe('no_consent');

    const listed = listSavedBiasProgress(scenarios, { storage, actorId: 'citizen-a' });
    expect(listed[rationScenario.slug].score).toBe(25);

    expect(resetBiasProgress(rationScenario.slug, { storage, actorId: 'citizen-a' })).toBe(true);
    expect(loadBiasProgress(rationScenario, { storage, actorId: 'citizen-a' }).status).toBe('empty');
  });

  it('purges actor data completely on consent withdrawal or clearAllBiasProgress', () => {
    setBiasStorageConsent(true, storage, 'guest');
    const session = createSessionState(rationScenario);
    saveBiasProgress(rationScenario, session, { storage, actorId: 'guest' });
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(true);

    clearAllBiasProgress({ storage, actorId: 'guest' });
    expect(getBiasStorageConsent(storage, 'guest')).toBe(false);
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(false);

    setBiasStorageConsent(true, storage, 'guest');
    saveBiasProgress(rationScenario, session, { storage, actorId: 'guest' });
    setBiasStorageConsent(false, storage, 'guest');
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(false);
  });

  it('blocks saving payloads containing sensitive Aadhaar-like patterns via LeakGuard', () => {
    setBiasStorageConsent(true, storage, 'guest');
    const session = createSessionState(rationScenario);
    session.analystNote = '1234 5678 9012';
    const res = saveBiasProgress(rationScenario, session, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
  });
});

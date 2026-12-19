import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearAllDataInteropProgress,
  DATA_INTEROP_STORAGE_KEY,
  getDataInteropConsent,
  listSavedDataInteropProgress,
  loadDataInteropProgress,
  resetDataInteropProgress,
  saveDataInteropProgress,
  setDataInteropConsent,
} from './dataInteropStorage.js';
import {
  applyRecordMatch,
  createSessionState,
  findScenario,
  loadScenarios,
} from './dataInteropQuestService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('dataInteropStorage (#3563)', () => {
  let storage;
  const scenarios = loadScenarios();
  const assetScenario = findScenario('asset-drainage-culvert-sync', scenarios);
  const projectScenario = findScenario('project-school-solar-convergence', scenarios);

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('never writes to localStorage without explicit consent', () => {
    expect(getDataInteropConsent(storage, 'guest')).toBe(false);
    const session = createSessionState(assetScenario);
    const saveRes = saveDataInteropProgress(assetScenario, session, { storage, actorId: 'guest' });
    expect(saveRes.saved).toBe(false);
    expect(saveRes.reason).toBe('no_consent');
    expect(storage.getItem(DATA_INTEROP_STORAGE_KEY)).toBeNull();
  });

  it('persists, resumes, isolates per actor, and supports single reset & full delete', () => {
    const consentRes = setDataInteropConsent(true, storage, 'actor-1');
    expect(consentRes.consentGranted).toBe(true);
    expect(getDataInteropConsent(storage, 'actor-1')).toBe(true);
    expect(getDataInteropConsent(storage, 'actor-2')).toBe(false);

    let session = createSessionState(assetScenario);
    session = applyRecordMatch(assetScenario, session, 'AST-W04-CLV-019', 'GIS-CLV-4019-N');
    const saveRes = saveDataInteropProgress(assetScenario, session, {
      storage,
      actorId: 'actor-1',
    });
    expect(saveRes.saved).toBe(true);

    const loaded = loadDataInteropProgress(assetScenario, { storage, actorId: 'actor-1' });
    expect(loaded.status).toBe('ready');
    expect(loaded.session.score).toBe(20);

    // Other actor cannot read actor-1 progress
    const otherLoaded = loadDataInteropProgress(assetScenario, { storage, actorId: 'actor-2' });
    expect(otherLoaded.status).toBe('no_consent');

    // Save second scenario and verify listSavedDataInteropProgress
    const pSession = createSessionState(projectScenario);
    saveDataInteropProgress(projectScenario, pSession, { storage, actorId: 'actor-1' });
    const list = listSavedDataInteropProgress(scenarios, { storage, actorId: 'actor-1' });
    expect(Object.keys(list)).toEqual([assetScenario.slug, projectScenario.slug]);

    // Reset single scenario
    resetDataInteropProgress(assetScenario.slug, { storage, actorId: 'actor-1' });
    const afterSingleReset = listSavedDataInteropProgress(scenarios, { storage, actorId: 'actor-1' });
    expect(Object.keys(afterSingleReset)).toEqual([projectScenario.slug]);

    // Clear all removes key cleanly when no actors remain
    clearAllDataInteropProgress({ storage, actorId: 'actor-1' });
    expect(getDataInteropConsent(storage, 'actor-1')).toBe(false);
    expect(storage.getItem(DATA_INTEROP_STORAGE_KEY)).toBeNull();
  });

  it('blocks writes containing prohibited Aadhaar/JWT payloads via LeakGuard', () => {
    setDataInteropConsent(true, storage, 'guest');
    const tainted = {
      ...createSessionState(assetScenario),
      practiceNote: 'Resident Aadhaar 9988 7766 5544',
    };
    const res = saveDataInteropProgress(assetScenario, tainted, { storage, actorId: 'guest' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('blocked_or_quota');
  });

  it('recovers gracefully from corrupted JSON in storage', () => {
    storage.setItem(DATA_INTEROP_STORAGE_KEY, '{corrupted json');
    expect(getDataInteropConsent(storage, 'guest')).toBe(false);
    const loaded = loadDataInteropProgress(assetScenario, { storage, actorId: 'guest' });
    expect(loaded.status).toBe('no_consent');
  });
});

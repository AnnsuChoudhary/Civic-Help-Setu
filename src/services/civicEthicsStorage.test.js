import { describe, it, expect } from 'vitest';
import {
  clearAllEthicsProgress,
  ETHICS_STORAGE_KEY,
  getStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  saveScenarioProgress,
  setStorageConsent,
} from './civicEthicsStorage';
import { SCHEMA_VERSION } from './civicEthicsService';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('civicEthicsStorage', () => {
  it('refuses to persist progress without explicit consent', () => {
    const storage = createMemoryStorage();
    const ok = saveScenarioProgress(
      'ward-relief-roster-release',
      { currentNodeId: 'stage-intake', completed: false, history: [] },
      { storage, actorId: 'user-a' }
    );
    expect(ok).toBe(false);
    expect(storage.getItem(ETHICS_STORAGE_KEY)).toBeNull();
  });

  it('persists, isolates by actor, resets, and deletes on consent withdrawal', () => {
    const storage = createMemoryStorage();
    expect(setStorageConsent(true, storage, 'user-a').consentGranted).toBe(true);
    expect(getStorageConsent(storage, 'user-a')).toBe(true);
    expect(getStorageConsent(storage, 'user-b')).toBe(false);

    const saved = saveScenarioProgress(
      'ward-relief-roster-release',
      {
        schemaVersion: SCHEMA_VERSION,
        currentNodeId: 'stage-redaction',
        completed: false,
        history: [{ nodeId: 'stage-intake', scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 } }],
      },
      { storage, actorId: 'user-a' }
    );
    expect(saved).toBe(true);
    expect(loadScenarioProgress('ward-relief-roster-release', { storage, actorId: 'user-a' })?.currentNodeId).toBe(
      'stage-redaction'
    );
    expect(loadScenarioProgress('ward-relief-roster-release', { storage, actorId: 'user-b' })).toBeNull();

    resetScenarioProgress('ward-relief-roster-release', { storage, actorId: 'user-a' });
    expect(loadScenarioProgress('ward-relief-roster-release', { storage, actorId: 'user-a' })).toBeNull();

    clearAllEthicsProgress({ storage, actorId: 'user-a' });
    expect(getStorageConsent(storage, 'user-a')).toBe(false);
    expect(storage.getItem(ETHICS_STORAGE_KEY)).toBeNull();
  });
});

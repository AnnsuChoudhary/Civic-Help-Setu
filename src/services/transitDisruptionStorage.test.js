import { describe, it, expect, vi } from 'vitest';
import {
  TRANSIT_STORAGE_KEY,
  TRANSIT_STORAGE_SCHEMA_VERSION,
  clearAllTransitProgress,
  getTransitStorageConsent,
  loadTransitProgressEnvelope,
  loadTransitScenarioProgress,
  resetTransitScenarioProgress,
  saveTransitScenarioProgress,
  setTransitStorageConsent,
} from './transitDisruptionStorage.js';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  exportSanitizedCitizenStorage,
  inspectStorageWrite,
} from './sensitiveStorageGuardService.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

describe('transitDisruptionStorage consent-gated persistence & versioning', () => {
  it('registers its storage key in sensitiveStorageGuardService with consentRequired=true', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[TRANSIT_STORAGE_KEY]).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST[TRANSIT_STORAGE_KEY].consentRequired).toBe(true);
    expect(STORAGE_INVENTORY_ALLOWLIST[TRANSIT_STORAGE_KEY].storageType).toBe('localStorage');
  });

  it('performs zero storage writes until explicit consent is granted', () => {
    const storage = createMemoryStorage();
    expect(getTransitStorageConsent(storage)).toBe(false);

    const skipped = saveTransitScenarioProgress(
      'suryapur-metro-lift-outage',
      { stage: 'reroute', selectedRouteId: 'route-b12-accessible' },
      storage
    );
    expect(skipped.ok).toBe(false);
    expect(skipped.skipped).toBe(true);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('persists, resumes, resets single scenario, and deletes all data on consent withdrawal', () => {
    const storage = createMemoryStorage();
    const consentRes = setTransitStorageConsent(true, storage);
    expect(consentRes.ok).toBe(true);
    expect(getTransitStorageConsent(storage)).toBe(true);

    const saveRes = saveTransitScenarioProgress(
      'suryapur-metro-lift-outage',
      {
        stage: 'branching',
        mode: 'practice',
        selectedRouteId: 'route-b12-accessible',
        selectedBackupId: 'backup-hold-dispatch',
        hintsViewed: 2,
      },
      storage
    );
    expect(saveRes.ok).toBe(true);

    const loaded = loadTransitScenarioProgress('suryapur-metro-lift-outage', storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.stage).toBe('branching');
    expect(loaded.data.selectedRouteId).toBe('route-b12-accessible');
    expect(loaded.data.hintsViewed).toBe(2);

    expect(inspectStorageWrite(TRANSIT_STORAGE_KEY, loaded.data, 'localStorage').allowed).toBe(true);
    const exported = JSON.parse(exportSanitizedCitizenStorage(storage));
    expect(exported.entries[TRANSIT_STORAGE_KEY]).toBeDefined();

    resetTransitScenarioProgress('suryapur-metro-lift-outage', storage);
    expect(loadTransitScenarioProgress('suryapur-metro-lift-outage', storage).data).toBeNull();
    expect(getTransitStorageConsent(storage)).toBe(true);

    clearAllTransitProgress(storage);
    expect(storage.removeItem).toHaveBeenCalledWith(TRANSIT_STORAGE_KEY);
    expect(getTransitStorageConsent(storage)).toBe(false);
  });

  it('blocks saving notes containing Aadhaar/OTP/financial patterns', () => {
    const storage = createMemoryStorage();
    setTransitStorageConsent(true, storage);

    const blocked = saveTransitScenarioProgress(
      'suryapur-metro-lift-outage',
      {
        stage: 'branching',
        reflectionNote: 'Passenger Aadhaar 1234 5678 9012',
      },
      storage
    );
    expect(blocked.ok).toBe(false);
    expect(blocked.blocked).toBe(true);
  });

  it('handles unsupported schema versions and corrupted JSON cleanly', () => {
    const badVersionStorage = createMemoryStorage({
      [TRANSIT_STORAGE_KEY]: JSON.stringify({
        schemaVersion: TRANSIT_STORAGE_SCHEMA_VERSION + 99,
        consentGranted: true,
      }),
    });
    const versionRes = loadTransitProgressEnvelope(badVersionStorage);
    expect(versionRes.ok).toBe(false);
    expect(versionRes.error).toContain('schema version');

    const corruptStorage = createMemoryStorage({
      [TRANSIT_STORAGE_KEY]: '{not-valid-json',
    });
    const corruptRes = loadTransitProgressEnvelope(corruptStorage);
    expect(corruptRes.ok).toBe(false);
    expect(corruptRes.error).toContain('could not be parsed');
  });
});

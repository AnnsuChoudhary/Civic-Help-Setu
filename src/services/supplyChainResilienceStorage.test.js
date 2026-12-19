import { describe, it, expect, vi } from 'vitest';
import {
  SUPPLY_CHAIN_STORAGE_KEY,
  SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION,
  clearAllSupplyChainProgress,
  getSupplyChainStorageConsent,
  loadSupplyChainProgressEnvelope,
  loadSupplyChainScenarioProgress,
  resetSupplyChainScenarioProgress,
  saveSupplyChainScenarioProgress,
  setSupplyChainStorageConsent,
} from './supplyChainResilienceStorage.js';

function makeMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

describe('supplyChainResilienceStorage (#3556)', () => {
  it('writes nothing to storage before explicit consent is granted', () => {
    const storage = makeMemoryStorage();
    expect(getSupplyChainStorageConsent(storage)).toBe(false);

    const saveAttempt = saveSupplyChainScenarioProgress(
      'suryapur-water-chlorination-outage',
      { stage: 'distribution', signalAnswers: { 'sig-1': 'verified_shortage' } },
      storage
    );
    expect(saveAttempt.skipped).toBe(true);
    expect(saveAttempt.reason).toBe('consent_not_granted');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('persists sanitized progress with consent and supports resume, reset, and full wipe', () => {
    const storage = makeMemoryStorage();
    setSupplyChainStorageConsent(true, storage);
    expect(getSupplyChainStorageConsent(storage)).toBe(true);

    const res = saveSupplyChainScenarioProgress(
      'suryapur-water-chlorination-outage',
      {
        stage: 'distribution',
        allocations: { 'zone-tail-end': 8, 'zone-clinic-school': 6 },
        selectedEscalationId: 'esc-l1-mutual-aid-certified',
        reflectionNote: 'Keep 3 reserve loads safe.',
        completed: true,
        lastScore: 94,
      },
      storage
    );
    expect(res.ok).toBe(true);

    const loaded = loadSupplyChainScenarioProgress('suryapur-water-chlorination-outage', storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.stage).toBe('distribution');
    expect(loaded.data.allocations['zone-tail-end']).toBe(8);
    expect(loaded.data.lastScore).toBe(94);

    resetSupplyChainScenarioProgress('suryapur-water-chlorination-outage', storage);
    expect(
      loadSupplyChainScenarioProgress('suryapur-water-chlorination-outage', storage).data
    ).toBeNull();

    setSupplyChainStorageConsent(false, storage);
    expect(storage.removeItem).toHaveBeenCalledWith(SUPPLY_CHAIN_STORAGE_KEY);
    expect(getSupplyChainStorageConsent(storage)).toBe(false);
  });

  it('blocks reflection notes containing sensitive Aadhaar/OTP/UPI patterns', () => {
    const storage = makeMemoryStorage();
    setSupplyChainStorageConsent(true, storage);

    const blocked = saveSupplyChainScenarioProgress(
      'suryapur-water-chlorination-outage',
      { reflectionNote: 'Citizen Aadhaar 9988 7766 5544' },
      storage
    );
    expect(blocked.ok).toBe(false);
    expect(blocked.blocked).toBe(true);
  });

  it('recovers cleanly from unsupported schema versions and corrupted JSON', () => {
    const badVersionStorage = makeMemoryStorage({
      [SUPPLY_CHAIN_STORAGE_KEY]: JSON.stringify({
        schemaVersion: 99,
        consentGranted: true,
        byScenario: {},
      }),
    });
    const versionRes = loadSupplyChainProgressEnvelope(badVersionStorage);
    expect(versionRes.ok).toBe(false);
    expect(versionRes.error).toContain('unsupported schema version');

    const corruptStorage = makeMemoryStorage({
      [SUPPLY_CHAIN_STORAGE_KEY]: '{not-valid-json',
    });
    const corruptRes = loadSupplyChainProgressEnvelope(corruptStorage);
    expect(corruptRes.ok).toBe(false);
    expect(corruptRes.error).toContain('could not be parsed');

    clearAllSupplyChainProgress(corruptStorage);
    expect(corruptStorage.removeItem).toHaveBeenCalledWith(SUPPLY_CHAIN_STORAGE_KEY);
    expect(SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION).toBe(1);
  });
});

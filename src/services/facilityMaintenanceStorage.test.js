import { describe, it, expect, beforeEach } from 'vitest';
import {
  FACILITY_GAME_STORAGE_KEY,
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from './facilityMaintenanceStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('facilityMaintenanceStorage consent & leak guard', () => {
  let storage;

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('registers its key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[FACILITY_GAME_STORAGE_KEY]).toBeTruthy();
    expect(STORAGE_INVENTORY_ALLOWLIST[FACILITY_GAME_STORAGE_KEY].consentRequired).toBe(true);
  });

  it('never writes to storage without explicit consent', () => {
    expect(hasStorageConsent(storage)).toBe(false);
    const res = saveScenarioProgress('nandapur-monsoon-ward', { stageIndex: 1 }, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(FACILITY_GAME_STORAGE_KEY)).toBeNull();
  });

  it('saves, loads, resets single scenario, and deletes all data on consent revocation', () => {
    expect(grantStorageConsent(storage)).toBe(true);
    expect(hasStorageConsent(storage)).toBe(true);

    const saved = saveScenarioProgress(
      'nandapur-monsoon-ward',
      {
        stageIndex: 2,
        fundedIds: ['fac-nandapur-drain'],
        rationaleText: 'Safe verified drain repair.',
      },
      storage
    );
    expect(saved.saved).toBe(true);

    const loaded = loadScenarioProgress('nandapur-monsoon-ward', storage);
    expect(loaded.stageIndex).toBe(2);
    expect(loaded.fundedIds).toEqual(['fac-nandapur-drain']);

    expect(resetScenarioProgress('nandapur-monsoon-ward', storage)).toBe(true);
    expect(loadScenarioProgress('nandapur-monsoon-ward', storage)).toBeNull();
    expect(hasStorageConsent(storage)).toBe(true);

    expect(revokeConsentAndDeleteProgress(storage)).toBe(true);
    expect(hasStorageConsent(storage)).toBe(false);
    expect(storage.getItem(FACILITY_GAME_STORAGE_KEY)).toBeNull();
  });

  it('blocks saving rationale containing prohibited sensitive patterns', () => {
    grantStorageConsent(storage);
    const blocked = saveScenarioProgress(
      'nandapur-monsoon-ward',
      { stageIndex: 3, rationaleText: 'Citizen Aadhaar 1234 5678 9012 submitted' },
      storage
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('SENSITIVE_DATA_BLOCKED');
  });
});

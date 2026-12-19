import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  BUS_CONTRACT_STORAGE_KEY,
  exportAnonymisedBusContractJson,
  grantBusContractStorageConsent,
  hasBusContractStorageConsent,
  loadBusContractStorageEnvelope,
  saveBusContractState,
  withdrawBusContractStorageConsent,
} from './busContractStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('busContractStorage (#3825)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[BUS_CONTRACT_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('does not write to browser storage before explicit user consent', () => {
    expect(hasBusContractStorageConsent(storage)).toBe(false);
    const res = saveBusContractState({ privateNotes: 'Test note' }, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(BUS_CONTRACT_STORAGE_KEY)).toBeNull();
  });

  it('blocks prohibited credentials or personal identifiers and purges on consent withdrawal', () => {
    const granted = grantBusContractStorageConsent({ privateNotes: 'Clean bus note' }, storage);
    expect(granted.saved).toBe(true);
    expect(loadBusContractStorageEnvelope(storage).privateNotes).toBe('Clean bus note');

    const blocked = saveBusContractState({ privateNotes: 'My Aadhaar is 1234 5678 9012' }, storage);
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('PROHIBITED_PII_BLOCKED');

    const exported = JSON.parse(exportAnonymisedBusContractJson({ selectedContractId: 'delhi-dtc-534', observations: [] }));
    expect(exported.anonymised).toBe(true);

    withdrawBusContractStorageConsent(storage);
    expect(hasBusContractStorageConsent(storage)).toBe(false);
    expect(storage.getItem(BUS_CONTRACT_STORAGE_KEY)).toBeNull();
  });
});

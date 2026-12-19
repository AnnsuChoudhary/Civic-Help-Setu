import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import { createCarcassRemovalRequest } from './animalCarcassRemovalService.js';
import {
  CARCASS_STORAGE_KEY,
  deleteCarcassRequestFromStorage,
  exportCarcassRequestsJson,
  grantCarcassStorageConsent,
  hasCarcassStorageConsent,
  loadCarcassStorageEnvelope,
  saveCarcassRequestsList,
  upsertCarcassRequestInStorage,
  withdrawCarcassStorageConsent,
} from './animalCarcassRemovalStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

function makeSampleRequest() {
  return createCarcassRemovalRequest({
    jurisdictionId: 'mumbai-bmc',
    wardOrLocality: 'G/North Ward — Dadar West',
    publicLandmark: 'Senapati Bapat Marg near railway footbridge',
    spaceType: 'footpath_verge',
    animalCategory: 'small_companion_stray',
    roadSafetyRisk: 'school_hospital_market_zone',
    observedAt: '2026-11-20T08:00:00Z',
    observationNotes: 'Near pedestrian railing',
    nonContactAcknowledged: true,
  }).request;
}

describe('animalCarcassRemovalStorage (#3592)', () => {
  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[CARCASS_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('never writes to storage before consent is granted', () => {
    const storage = createMemoryStorage();
    const req = makeSampleRequest();
    expect(hasCarcassStorageConsent(storage)).toBe(false);

    const res = upsertCarcassRequestInStorage(req, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(CARCASS_STORAGE_KEY)).toBeNull();
  });

  it('persists, updates, deletes, and withdraws consent cleanly once opted in', () => {
    const storage = createMemoryStorage();
    const req = makeSampleRequest();

    const grant = grantCarcassStorageConsent([req], storage);
    expect(grant.saved).toBe(true);
    expect(hasCarcassStorageConsent(storage)).toBe(true);
    expect(loadCarcassStorageEnvelope(storage).requests).toHaveLength(1);

    const del = deleteCarcassRequestFromStorage(req.id, storage);
    expect(del.deleted).toBe(true);
    expect(loadCarcassStorageEnvelope(storage).requests).toHaveLength(0);

    expect(withdrawCarcassStorageConsent(storage)).toBe(true);
    expect(hasCarcassStorageConsent(storage)).toBe(false);
    expect(storage.getItem(CARCASS_STORAGE_KEY)).toBeNull();
  });

  it('blocks saving requests containing personal identifiers or precise location', () => {
    const storage = createMemoryStorage();
    grantCarcassStorageConsent([], storage);

    const tainted = {
      ...makeSampleRequest(),
      observationNotes: 'Call 9876543210 outside Flat No 4B',
    };
    const res = saveCarcassRequestsList([tainted], storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('PROHIBITED_DATA_BLOCKED');
  });

  it('handles corrupted or null storage gracefully and exports privacy-bounded JSON', () => {
    const storage = createMemoryStorage();
    storage.setItem(CARCASS_STORAGE_KEY, '{bad-json');
    expect(loadCarcassStorageEnvelope(storage).requests).toEqual([]);
    expect(loadCarcassStorageEnvelope(null).consent).toBe(false);

    const json = JSON.parse(exportCarcassRequestsJson([makeSampleRequest()]));
    expect(json.noLogin).toBe(true);
    expect(json.publicPreciseLocationShared).toBe(false);
    expect(json.requests).toHaveLength(1);
  });
});

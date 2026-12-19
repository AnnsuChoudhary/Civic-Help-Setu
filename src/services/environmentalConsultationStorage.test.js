import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  ENVIRONMENTAL_CONSULTATION_STORAGE_KEY,
  clearConsultationStorage,
  readConsultationState,
  resetConsultationStorageForTesting,
  writeConsultationState,
} from './environmentalConsultationStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('environmentalConsultationStorage (#3812)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    resetConsultationStorageForTesting(storage);
  });

  it('registers key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[ENVIRONMENTAL_CONSULTATION_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('keeps drafts in memory only when consent is not granted', () => {
    const result = writeConsultationState(
      {
        consentGranted: false,
        observations: [{ id: 'obs-1', observationTitle: 'Dust near school' }],
      },
      storage
    );
    expect(result.persistedToBrowser).toBe(false);
    expect(storage.getItem(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY)).toBeNull();
    expect(readConsultationState(storage).observations).toHaveLength(1);
  });

  it('persists sanitized state when consent is granted and blocks prohibited secrets', () => {
    const okResult = writeConsultationState(
      {
        consentGranted: true,
        milestones: [{ id: 'ms-1', title: 'Read notice at panchayat', milestoneDate: '2026-12-01' }],
      },
      storage
    );
    expect(okResult.persistedToBrowser).toBe(true);
    expect(storage.getItem(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY)).toContain('Read notice at panchayat');

    const blockedResult = writeConsultationState(
      {
        consentGranted: true,
        milestones: [{ id: 'ms-2', title: 'Aadhaar 1234 5678 9012 leak' }],
      },
      storage
    );
    expect(blockedResult.persistedToBrowser).toBe(false);
  });

  it('clears all state cleanly on clearConsultationStorage', () => {
    writeConsultationState(
      {
        consentGranted: true,
        milestones: [{ id: 'ms-1', title: 'Drafted comment', milestoneDate: '2026-12-01' }],
      },
      storage
    );
    const cleared = clearConsultationStorage(storage);
    expect(cleared.consentGranted).toBe(false);
    expect(cleared.milestones).toEqual([]);
    expect(storage.getItem(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY)).toBeNull();
  });
});

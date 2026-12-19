import { describe, expect, it, vi } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  UNCLAIMED_PROPERTY_STORAGE_KEY,
  clearAllCaseNotes,
  deleteCaseNote,
  exportCaseNotesJson,
  readCaseNotesMap,
  saveCaseNote,
} from './unclaimedPropertyStorage.js';
import { PROPERTY_CATEGORIES } from './unclaimedPropertyModels.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((key) => map.get(key) ?? null),
    setItem: vi.fn((key, val) => map.set(key, String(val))),
    removeItem: vi.fn((key) => map.delete(key)),
  };
}

describe('unclaimedPropertyStorage (#3822)', () => {
  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[UNCLAIMED_PROPERTY_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('saves, reads, exports, and deletes non-identifying local notes', () => {
    const store = createMemoryStorage();
    saveCaseNote(
      PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
      {
        state: 'Maharashtra',
        noticeRef: 'RBI/2023-24/105',
        notes: 'Visited bank branch to confirm KYC checklist.',
        checkedIds: ['udgam_free_search'],
      },
      store
    );

    const map = readCaseNotesMap(store);
    expect(map[PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS].origin).toBe('user_observation');
    expect(map[PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS].checkedIds).toEqual(['udgam_free_search']);

    const exported = JSON.parse(exportCaseNotesJson(store));
    expect(exported.origin).toBe('user_observation');
    expect(exported.entries[PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS]).toBeTruthy();

    deleteCaseNote(PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS, store);
    expect(readCaseNotesMap(store)).toEqual({});
  });

  it('blocks credentials, OTPs, Aadhaar, PAN, and bank account numbers', () => {
    const store = createMemoryStorage();
    expect(() =>
      saveCaseNote(
        PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
        { notes: 'My OTP is 443211 and Aadhaar 1234 5678 9012' },
        store
      )
    ).toThrow(/prohibited/i);

    expect(() =>
      saveCaseNote(
        PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
        { notes: 'Account no 998877665544 IFSC SBIN0001234' },
        store
      )
    ).toThrow(/prohibited/i);
  });

  it('clears all stored case notes cleanly', () => {
    const store = createMemoryStorage();
    saveCaseNote(PROPERTY_CATEGORIES.FINANCIAL_ASSETS, { notes: 'Check IEPF-5 status' }, store);
    clearAllCaseNotes(store);
    expect(readCaseNotesMap(store)).toEqual({});
  });
});

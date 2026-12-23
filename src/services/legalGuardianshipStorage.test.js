import { describe, expect, it } from 'vitest';
import {
  EMPTY_GUARDIANSHIP_PREP_STATE,
  GUARDIANSHIP_PREP_STORAGE_KEY,
  deleteGuardianshipPrep,
  exportGuardianshipPrep,
  readGuardianshipPrep,
  saveGuardianshipPrep,
  setGuardianshipStorageConsent,
} from './legalGuardianshipStorage.js';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  purgeCitizenStorageOnConsentWithdrawal,
} from './sensitiveStorageGuardService.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('legalGuardianshipStorage (#3708)', () => {
  it('registers chs_legal_guardianship_prep_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired', () => {
    const def = STORAGE_INVENTORY_ALLOWLIST[GUARDIANSHIP_PREP_STORAGE_KEY];
    expect(def).toBeDefined();
    expect(def.consentRequired).toBe(true);
    expect(def.storageType).toBe('localStorage');
  });

  it('requires explicit consent before saving and blocks PII', () => {
    const storage = makeMockStorage();
    expect(readGuardianshipPrep(storage)).toEqual({
      ...EMPTY_GUARDIANSHIP_PREP_STATE,
      completedChecklist: {},
    });

    expect(() =>
      saveGuardianshipPrep({ consentGranted: false, note: 'Check Form A' }, storage)
    ).toThrow(/consent/i);

    setGuardianshipStorageConsent(true, storage);

    expect(() =>
      saveGuardianshipPrep(
        { consentGranted: true, note: 'Ward UDID MH1234567890123456 or phone 9876543210' },
        storage
      )
    ).toThrow(/privacy/i);

    const saved = saveGuardianshipPrep(
      {
        consentGranted: true,
        preparationStage: 'gathering_documents',
        selectedState: 'Kerala',
        completedChecklist: { 'doc-disability-cert': true },
        note: '<script>alert(1)</script>Confirm LLC office timing before visiting.',
      },
      storage
    );
    expect(saved.note).toBe('Confirm LLC office timing before visiting.');
    expect(saved.completedChecklist['doc-disability-cert']).toBe(true);

    const exported = JSON.parse(exportGuardianshipPrep(storage));
    expect(exported.privacyNotice).toContain('Local-only');
    expect(exported.preparation.selectedState).toBe('Kerala');
  });

  it('deletes and purges local data cleanly on delete or consent withdrawal', () => {
    const storage = makeMockStorage();
    setGuardianshipStorageConsent(true, storage);
    saveGuardianshipPrep(
      {
        consentGranted: true,
        preparationStage: 'form_a_prepared',
        note: 'Ask about Form C six-month filing channel.',
      },
      storage
    );
    expect(storage.getItem(GUARDIANSHIP_PREP_STORAGE_KEY)).not.toBeNull();

    deleteGuardianshipPrep(storage);
    expect(storage.getItem(GUARDIANSHIP_PREP_STORAGE_KEY)).toBeNull();

    setGuardianshipStorageConsent(true, storage);
    const purged = purgeCitizenStorageOnConsentWithdrawal(storage);
    expect(purged).toContain(GUARDIANSHIP_PREP_STORAGE_KEY);
    expect(storage.getItem(GUARDIANSHIP_PREP_STORAGE_KEY)).toBeNull();
  });

  it('throws a recoverable error when stored JSON is corrupted', () => {
    const storage = makeMockStorage();
    storage.setItem(GUARDIANSHIP_PREP_STORAGE_KEY, '{bad json');
    expect(() => readGuardianshipPrep(storage)).toThrow(/corrupted/i);
  });
});

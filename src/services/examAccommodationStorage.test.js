import { describe, expect, it } from 'vitest';
import {
  clearAllTrackerData,
  deleteTrackerCase,
  EXAM_ACCOMMODATION_STORAGE_KEY,
  exportTrackerJson,
  readTrackerState,
  saveTrackerCase,
  setTrackerConsent,
} from './examAccommodationStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('examAccommodationStorage (#3833)', () => {
  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[EXAM_ACCOMMODATION_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('requires explicit consent before saving and purges data when consent is withdrawn', () => {
    const storage = createMemoryStorage();
    expect(() =>
      saveTrackerCase('case-1', { requestStage: 'drafting', notes: 'Check deadline' }, storage)
    ).toThrow(/consent/i);

    setTrackerConsent(true, storage);
    const saved = saveTrackerCase(
      'case-1',
      {
        examBoardLabel: 'CBSE',
        jurisdictionState: 'All India',
        examYear: '2026-27',
        requestStage: 'submitted',
        requestDate: '2026-11-25',
        checklistCompleted: { doc_0: true },
        notes: 'Submitted CWSN form to school desk.',
      },
      storage
    );
    expect(saved.requestStage).toBe('submitted');

    const exported = JSON.parse(exportTrackerJson(storage));
    expect(exported.cases['case-1'].requestStage).toBe('submitted');
    expect(exported.privacyNotice).toMatch(/Device-only/i);

    setTrackerConsent(false, storage);
    expect(readTrackerState(storage)).toEqual({ consentGranted: false, cases: {} });
  });

  it('rejects OTPs, passwords, Aadhaar, roll numbers, and clinical diagnoses', () => {
    const storage = createMemoryStorage();
    setTrackerConsent(true, storage);

    expect(() =>
      saveTrackerCase('case-1', { notes: 'OTP 889911 for portal login' }, storage)
    ).toThrow(/OTPs, passwords/i);

    expect(() =>
      saveTrackerCase('case-1', { evidenceRefLabels: 'Roll No 12345678' }, storage)
    ).toThrow(/roll numbers/i);

    saveTrackerCase('case-2', { notes: 'Carried physical envelope to desk.' }, storage);
    deleteTrackerCase('case-2', storage);
    expect(readTrackerState(storage).cases['case-2']).toBeUndefined();

    clearAllTrackerData(storage);
    expect(storage.getItem(EXAM_ACCOMMODATION_STORAGE_KEY)).toBeNull();
  });
});

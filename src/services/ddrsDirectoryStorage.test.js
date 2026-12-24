import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  inspectStorageWrite,
  purgeCitizenStorageOnConsentWithdrawal,
} from './sensitiveStorageGuardService.js';
import {
  DDRS_NOTES_STORAGE_KEY,
  deleteAllDdrsLocalData,
  deleteDdrsEnquiryNote,
  exportDdrsNotesPayload,
  readDdrsLocalData,
  saveDdrsEnquiryNote,
  setDdrsStorageConsent,
} from './ddrsDirectoryStorage.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

describe('ddrsDirectoryStorage', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = makeMockStorage();
  });

  it('registers chs_ddrs_directory_notes_v1 in STORAGE_INVENTORY_ALLOWLIST', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[DDRS_NOTES_STORAGE_KEY]).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST[DDRS_NOTES_STORAGE_KEY].consentRequired).toBe(true);
    const check = inspectStorageWrite(
      DDRS_NOTES_STORAGE_KEY,
      { schemaVersion: 1, consentGranted: true, notes: {} },
      'localStorage'
    );
    expect(check.allowed).toBe(true);
  });

  it('requires explicit storage consent before persisting notes', () => {
    expect(() =>
      saveDdrsEnquiryNote(
        'ddrs-od-subarnapur-nrdc-hi',
        { enquiryStatus: 'not_contacted', note: 'Check District Welfare Office hours.' },
        mockStorage
      )
    ).toThrow(/consent/i);
  });

  it('blocks personal identifiers, UDID numbers, contacts, and clinical data', () => {
    setDdrsStorageConsent(true, mockStorage);
    expect(() =>
      saveDdrsEnquiryNote(
        'ddrs-od-subarnapur-nrdc-hi',
        { note: 'Beneficiary Aadhaar 1234 5678 9012 phone 9876543210' },
        mockStorage
      )
    ).toThrow(/Cannot save note/);

    expect(() =>
      saveDdrsEnquiryNote(
        'ddrs-od-subarnapur-nrdc-hi',
        { note: 'UDID DL0123456789012345 diagnosed with autism' },
        mockStorage
      )
    ).toThrow(/Cannot save note/);
  });

  it('saves, sanitizes, exports, deletes one, deletes all, and purges on consent withdrawal', () => {
    setDdrsStorageConsent(true, mockStorage);
    const saved = saveDdrsEnquiryNote(
      'ddrs-od-subarnapur-nrdc-hi',
      {
        enquiryStatus: 'verifying_with_district_office',
        note: 'Confirm Tuesday timings <script>alert(1)</script> with office.',
        completedChecklist: { udid_ready: true },
      },
      mockStorage
    );
    expect(saved.notes['ddrs-od-subarnapur-nrdc-hi'].note).toBe(
      'Confirm Tuesday timings  with office.'
    );

    const exported = exportDdrsNotesPayload(mockStorage);
    expect(exported.scope).toBe('browser-local-only');
    expect(exported.notes['ddrs-od-subarnapur-nrdc-hi'].completedChecklist.udid_ready).toBe(true);

    const afterSingleDelete = deleteDdrsEnquiryNote('ddrs-od-subarnapur-nrdc-hi', mockStorage);
    expect(afterSingleDelete.notes).toEqual({});

    saveDdrsEnquiryNote(
      'ddrs-tg-rangareddy-shanthiniketan-halfway',
      { note: 'Ask about current State recommendation.' },
      mockStorage
    );
    deleteAllDdrsLocalData(mockStorage);
    expect(readDdrsLocalData(mockStorage).notes).toEqual({});
    expect(readDdrsLocalData(mockStorage).consentGranted).toBe(false);

    setDdrsStorageConsent(true, mockStorage);
    saveDdrsEnquiryNote(
      'ddrs-tg-rangareddy-shanthiniketan-halfway',
      { note: 'Saved before withdrawal.' },
      mockStorage
    );
    const purged = purgeCitizenStorageOnConsentWithdrawal(mockStorage);
    expect(purged).toContain(DDRS_NOTES_STORAGE_KEY);
    expect(readDdrsLocalData(mockStorage).consentGranted).toBe(false);
  });

  it('throws a clear error when saved JSON is corrupted', () => {
    mockStorage.setItem(DDRS_NOTES_STORAGE_KEY, '{bad-json');
    expect(() => readDdrsLocalData(mockStorage)).toThrow(/corrupted/i);
  });
});

import { describe, expect, it } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  GHARAUNDA_STORAGE_KEY,
  deleteAllGharaundaLocalData,
  deleteGharaundaListingReport,
  deleteGharaundaPrivateNote,
  exportGharaundaLocalData,
  readGharaundaLocalState,
  saveGharaundaChecklist,
  saveGharaundaListingReport,
  saveGharaundaPrivateNote,
  setGharaundaStorageConsent,
} from './gharaundaGuideStorage.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('gharaundaGuideStorage (#3706)', () => {
  it('registers chs_gharaunda_guide_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const def = STORAGE_INVENTORY_ALLOWLIST[GHARAUNDA_STORAGE_KEY];
    expect(def).toBeDefined();
    expect(def.consentRequired).toBe(true);
    expect(def.storageType).toBe('localStorage');
  });

  it('requires explicit opt-in consent before saving notes, checklist, or listing reports', () => {
    const storage = createMockStorage();
    expect(() =>
      saveGharaundaPrivateNote('KL', { noteText: 'Ask about vacancy' }, storage)
    ).toThrow(/consent/i);
    expect(() =>
      saveGharaundaChecklist({ 'step-verify-ro': true }, storage)
    ).toThrow(/consent/i);
    expect(storage.getItem(GHARAUNDA_STORAGE_KEY)).toBeNull();
  });

  it('blocks PII, stores sanitized notes & reports, supports export and delete, and purges on consent withdrawal', () => {
    const storage = createMockStorage();
    setGharaundaStorageConsent(true, storage);

    expect(() =>
      saveGharaundaPrivateNote(
        'KL',
        { admissionStage: 'verifying_ro_and_ngo_darpan', noteText: 'Call 9876543210' },
        storage
      )
    ).toThrow(/privacy/i);

    const savedNoteState = saveGharaundaPrivateNote(
      'KL',
      {
        admissionStage: 'confirming_vacancy_ratio',
        noteText: 'Confirm 20/26 seat cap and 10-year lease proof.',
      },
      storage
    );
    expect(savedNoteState.privateNotes.KL.noteText).toContain('20/26 seat cap');

    const checklistState = saveGharaundaChecklist({ 'step-verify-ro': true }, storage);
    expect(checklistState.checklistProgress['step-verify-ro']).toBe(true);

    const withReport = saveGharaundaListingReport(
      {
        id: 'rep-1',
        listingId: 'gharaunda-kl-awaiting',
        listingName: 'Kerala',
        jurisdictionCode: 'KL',
        reasonCategory: 'inaccessible_premises_or_barrier',
        summary: 'Accessible toilet ramp missing at district office.',
        officialSourceUrl: null,
        sourceUnavailableConfirmed: true,
        observedDate: '2026-12-23',
        status: 'awaiting_verification',
        createdAt: '2026-12-23T10:00:00.000Z',
      },
      storage
    );
    expect(withReport.listingReports).toHaveLength(1);

    const exported = JSON.parse(exportGharaundaLocalData(storage));
    expect(exported.storageScope).toBe('browser_local_only');
    expect(exported.privateNotes.KL.noteText).toContain('20/26 seat cap');
    expect(exported.listingReports).toHaveLength(1);

    const afterDeleteNote = deleteGharaundaPrivateNote('KL', storage);
    expect(afterDeleteNote.privateNotes.KL).toBeUndefined();

    const afterDeleteReport = deleteGharaundaListingReport('rep-1', storage);
    expect(afterDeleteReport.listingReports).toHaveLength(0);

    setGharaundaStorageConsent(false, storage);
    expect(storage.getItem(GHARAUNDA_STORAGE_KEY)).toBeNull();
    expect(readGharaundaLocalState(storage).consentGranted).toBe(false);

    setGharaundaStorageConsent(true, storage);
    deleteAllGharaundaLocalData(storage);
    expect(storage.getItem(GHARAUNDA_STORAGE_KEY)).toBeNull();
  });

  it('handles corrupted localStorage JSON safely', () => {
    const storage = createMockStorage();
    storage.setItem(GHARAUNDA_STORAGE_KEY, '{not-valid-json');
    expect(() => readGharaundaLocalState(storage)).toThrow(/corrupted/i);
  });
});

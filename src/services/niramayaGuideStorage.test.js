import { describe, it, expect, beforeEach } from 'vitest';
import {
  NIRAMAYA_NOTES_STORAGE_KEY,
  deleteNiramayaProgress,
  exportNiramayaProgress,
  readNiramayaProgress,
  saveNiramayaProgress,
} from './niramayaGuideStorage';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('niramayaGuideStorage', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('saves, reads, exports, and deletes local progress notes', () => {
    const saved = saveNiramayaProgress(
      {
        progressStatus: 'claim_preparing',
        note: 'Need fresh 6-month speech therapy prescription.',
        completedChecklist: { claim_form_part_a: true, udid_certificate: true },
      },
      storage
    );
    expect(saved.progressStatus).toBe('claim_preparing');

    const loaded = readNiramayaProgress(storage);
    expect(loaded.note).toBe('Need fresh 6-month speech therapy prescription.');
    expect(loaded.completedChecklist.claim_form_part_a).toBe(true);

    const exported = JSON.parse(exportNiramayaProgress(storage));
    expect(exported.progress.note).toBe('Need fresh 6-month speech therapy prescription.');

    deleteNiramayaProgress(storage);
    expect(storage.getItem(NIRAMAYA_NOTES_STORAGE_KEY)).toBeNull();
    expect(readNiramayaProgress(storage).note).toBe('');
  });

  it('rejects PII in local notes', () => {
    expect(() =>
      saveNiramayaProgress(
        {
          progressStatus: 'not_started',
          note: 'Phone 9876543210 and IFSC SBIN0001234',
        },
        storage
      )
    ).toThrow(/Do not store Aadhaar, UDID numbers, phone numbers/i);
  });

  it('throws a clear error when stored JSON is corrupted', () => {
    storage.setItem(NIRAMAYA_NOTES_STORAGE_KEY, '{bad-json');
    expect(() => readNiramayaProgress(storage)).toThrow(/corrupted/i);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import {
  WOMEN_DISABILITY_NOTES_STORAGE_KEY,
  deleteAllPrivateSupportNotes,
  deletePrivateSupportNote,
  exportPrivateSupportNotesPayload,
  readPrivateSupportNotes,
  savePrivateSupportNote,
} from './womenDisabilitySupportStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('womenDisabilitySupportStorage — privacy, delete, and export', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('saves, reads, updates, deletes single, exports JSON, and deletes all local notes', () => {
    const saved = savePrivateSupportNote(
      'depwd-post-matric-scholarship-swd',
      {
        applicationStatus: 'preparing_documents',
        note: 'Ask college nodal officer for bonafide certificate.',
        completedChecklist: { udid_or_cert: true, income_or_bpl: false },
      },
      storage
    );

    expect(saved.applicationStatus).toBe('preparing_documents');
    expect(saved.note).toBe('Ask college nodal officer for bonafide certificate.');

    const all = readPrivateSupportNotes(storage);
    expect(Object.keys(all)).toEqual(['depwd-post-matric-scholarship-swd']);

    const exported = exportPrivateSupportNotesPayload(storage);
    expect(exported.scope).toBe('browser-local-only');
    expect(exported.entryCount).toBe(1);
    expect(exported.entries['depwd-post-matric-scholarship-swd'].note).toContain('bonafide');

    savePrivateSupportNote(
      'wcd-one-stop-centre-sakhi',
      { applicationStatus: 'considering', note: 'Verify district OSC timings.' },
      storage
    );

    deletePrivateSupportNote('depwd-post-matric-scholarship-swd', storage);
    expect(Object.keys(readPrivateSupportNotes(storage))).toEqual(['wcd-one-stop-centre-sakhi']);

    deleteAllPrivateSupportNotes(storage);
    expect(readPrivateSupportNotes(storage)).toEqual({});
    expect(storage.getItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY)).toBeNull();
  });

  it('rejects personal identifiers (Aadhaar, phone, email, UDID) from private notes', () => {
    expect(() =>
      savePrivateSupportNote(
        'depwd-post-matric-scholarship-swd',
        { note: 'Aadhaar 1234 5678 9012' },
        storage
      )
    ).toThrow(/Do not enter/);

    expect(() =>
      savePrivateSupportNote(
        'depwd-post-matric-scholarship-swd',
        { note: 'Call me at 9876543210' },
        storage
      )
    ).toThrow(/Do not enter/);

    expect(() =>
      savePrivateSupportNote(
        'depwd-post-matric-scholarship-swd',
        { note: 'Email applicant@example.com' },
        storage
      )
    ).toThrow(/Do not enter/);
  });

  it('strips markup tags from notes and rejects corrupted storage safely', () => {
    const saved = savePrivateSupportNote(
      'depwd-post-matric-scholarship-swd',
      { note: '<script>alert(1)</script>Check NSP dates' },
      storage
    );
    expect(saved.note).toBe('Check NSP dates');

    storage.setItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY, '{bad json');
    expect(() => readPrivateSupportNotes(storage)).toThrow(/corrupted/i);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  PUBLIC_WORKS_STORAGE_KEY,
  addPrivateEvidenceNote,
  deletePrivateEvidenceNote,
  exportPublicWorksLocalData,
  loadPublicWorksLocalState,
  purgePublicWorksLocalState,
  savePublicWorksLocalState,
} from './publicWorksTrackerStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('publicWorksTrackerStorage (#3827)', () => {
  let mem;

  beforeEach(() => {
    mem = createMemoryStorage();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[PUBLIC_WORKS_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('refuses writes without consent and blocks prohibited PII/credentials', () => {
    const denied = savePublicWorksLocalState({ consentGranted: false }, mem);
    expect(denied.saved).toBe(false);

    const base = loadPublicWorksLocalState(mem);
    expect(() =>
      addPrivateEvidenceNote(
        { ...base, consentGranted: true },
        { projectId: 'PW-KA-BLR-2026-101', noteText: 'My Aadhaar 1234 5678 9012', storage: mem }
      )
    ).toThrow(/Aadhaar/i);

    expect(() =>
      addPrivateEvidenceNote(
        { ...base, consentGranted: true },
        { projectId: 'PW-KA-BLR-2026-101', noteText: 'otp=482910 for portal', storage: mem }
      )
    ).toThrow(/password\/OTP\/secret/i);
  });

  it('persists consented checklists & private notes, exports JSON, deletes notes, and purges safely', () => {
    const consented = {
      ...loadPublicWorksLocalState(mem),
      consentGranted: true,
      checklistsByProject: { 'PW-KA-BLR-2026-101': { 'chk-display-board': true } },
    };

    const { entry, nextState } = addPrivateEvidenceNote(consented, {
      projectId: 'PW-KA-BLR-2026-101',
      noteText: 'Board visible near Junction A; take daylight photo next visit.',
      storage: mem,
    });
    expect(entry.noteId).toBeTruthy();
    expect(nextState.privateNotesByProject['PW-KA-BLR-2026-101'].length).toBe(1);

    const reloaded = loadPublicWorksLocalState(mem);
    expect(reloaded.consentGranted).toBe(true);
    expect(reloaded.privateNotesByProject['PW-KA-BLR-2026-101'].length).toBe(1);

    const exported = JSON.parse(exportPublicWorksLocalData(reloaded));
    expect(exported.checklistsByProject['PW-KA-BLR-2026-101']['chk-display-board']).toBe(true);

    const afterDelete = deletePrivateEvidenceNote(reloaded, {
      projectId: 'PW-KA-BLR-2026-101',
      noteId: entry.noteId,
      storage: mem,
    });
    expect(afterDelete.privateNotesByProject['PW-KA-BLR-2026-101'].length).toBe(0);

    const purged = purgePublicWorksLocalState(mem);
    expect(purged.consentGranted).toBe(false);
    expect(mem.getItem(PUBLIC_WORKS_STORAGE_KEY)).toBeNull();
  });

  it('recovers cleanly from corrupt storage JSON', () => {
    mem.setItem(PUBLIC_WORKS_STORAGE_KEY, '{corrupt-json');
    const recovered = loadPublicWorksLocalState(mem);
    expect(recovered.corruptRecovered).toBe(true);
    expect(recovered.consentGranted).toBe(false);
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  buildLibraryDirectory,
  createFacilityFeedbackReport,
} from './libraryFacilityFeedbackService.js';
import {
  LIBRARY_FEEDBACK_STORAGE_KEY,
  clearAllLibraryFeedbackReports,
  deleteLibraryFeedbackReport,
  getLibraryFeedbackConsent,
  loadLibraryFeedbackReports,
  saveLibraryFeedbackReports,
  setLibraryFeedbackConsent,
  upsertLibraryFeedbackReport,
} from './libraryFacilityFeedbackStorage.js';

function makeMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

describe('libraryFacilityFeedbackStorage (#3615)', () => {
  const directory = buildLibraryDirectory();

  it('requires explicit consent before persisting records and purges all records when withdrawn', () => {
    const storage = makeMockStorage();
    const report = createFacilityFeedbackReport(
      {
        libraryId: 'delhi-public-library-central',
        facilityCategory: 'toilets',
        locationZone: 'Ground Floor Accessible Restroom',
        description: 'Grab bar is loose and restroom latch cannot lock securely.',
      },
      directory,
    );

    expect(getLibraryFeedbackConsent(storage, 'guest')).toBe(false);
    const blocked = upsertLibraryFeedbackReport(report, [], storage, 'guest');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toContain('consent');

    const consentOn = setLibraryFeedbackConsent(true, storage, 'guest');
    expect(consentOn.consentGranted).toBe(true);

    const saved = upsertLibraryFeedbackReport(report, [], storage, 'guest');
    expect(saved.ok).toBe(true);
    expect(saved.reports).toHaveLength(1);

    const loaded = loadLibraryFeedbackReports(storage, 'guest');
    expect(loaded.ok).toBe(true);
    expect(loaded.reports).toHaveLength(1);

    const consentOff = setLibraryFeedbackConsent(false, storage, 'guest');
    expect(consentOff.consentGranted).toBe(false);
    expect(storage.removeItem).toHaveBeenCalledWith(LIBRARY_FEEDBACK_STORAGE_KEY);
    expect(loadLibraryFeedbackReports(storage, 'guest').reports).toEqual([]);
  });

  it('supports updating (correcting), deleting individual records, and clearing all', () => {
    const storage = makeMockStorage();
    setLibraryFeedbackConsent(true, storage, 'actor-1');

    const r1 = createFacilityFeedbackReport(
      {
        libraryId: 'delhi-public-library-central',
        facilityCategory: 'seating',
        locationZone: 'Quiet Study Room',
        description: 'Four study chairs have broken backrests in row three.',
      },
      directory,
    );
    const r2 = createFacilityFeedbackReport(
      {
        libraryId: 'anna-centenary-library-chennai',
        facilityCategory: 'lighting',
        locationZone: '2nd Floor Stairwell',
        description: 'Stairwell emergency light is completely out in the evening.',
      },
      directory,
    );

    let res = upsertLibraryFeedbackReport(r1, [], storage, 'actor-1');
    res = upsertLibraryFeedbackReport(r2, res.reports, storage, 'actor-1');
    expect(res.reports).toHaveLength(2);

    const updatedR1 = { ...r1, locationZone: 'Quiet Study Room Row 4' };
    res = upsertLibraryFeedbackReport(updatedR1, res.reports, storage, 'actor-1');
    expect(res.reports.find((item) => item.id === r1.id).locationZone).toBe('Quiet Study Room Row 4');

    res = deleteLibraryFeedbackReport(r2.id, res.reports, storage, 'actor-1');
    expect(res.ok).toBe(true);
    expect(res.reports).toHaveLength(1);

    const cleared = clearAllLibraryFeedbackReports(storage, 'actor-1');
    expect(cleared.ok).toBe(true);
    expect(loadLibraryFeedbackReports(storage, 'actor-1').reports).toEqual([]);
  });

  it('blocks storage writes containing PII or borrowing history', () => {
    const storage = makeMockStorage();
    setLibraryFeedbackConsent(true, storage, 'actor-1');

    const tainted = {
      id: 'bad-1',
      trackingCode: 'LIB-123456',
      description: 'My borrowing history has missing book and email user@example.com',
    };
    const res = saveLibraryFeedbackReports([tainted], storage, 'actor-1');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Save blocked');
  });

  it('handles corrupt JSON without overwriting existing storage data', () => {
    const storage = makeMockStorage({
      [LIBRARY_FEEDBACK_STORAGE_KEY]: '{invalid-json',
    });
    const res = loadLibraryFeedbackReports(storage, 'guest');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('could not be read');
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});

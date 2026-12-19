import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllFareCaseNotes,
  deleteFareCaseNotes,
  exportFareCaseNotesJson,
  FARE_REVISION_STORAGE_KEY,
  readFareStorageEnvelope,
  saveFareCaseNotes,
  setFareStorageConsent,
} from './fareRevisionStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('fareRevisionStorage (#3824)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('does not write until explicit user consent is granted', () => {
    expect(() =>
      saveFareCaseNotes('delhi-dmrc-metro-fare-2026', { notes: 'Check off-peak tap-in' }, storage)
    ).toThrow(/consent/i);
    expect(storage.getItem(FARE_REVISION_STORAGE_KEY)).toBeNull();
  });

  it('saves, exports, deletes single record, and purges all on consent withdrawal', () => {
    setFareStorageConsent(true, storage);
    const saved = saveFareCaseNotes(
      'delhi-dmrc-metro-fare-2026',
      {
        travelDate: '2026-12-18',
        completed: { verify_effective_date: true },
        notes: 'Checked entry gate timestamp on Yellow Line',
      },
      storage
    );
    expect(saved.notes).toBe('Checked entry gate timestamp on Yellow Line');
    expect(saved.completed.verify_effective_date).toBe(true);

    const exported = JSON.parse(exportFareCaseNotesJson(storage));
    expect(exported.cases['delhi-dmrc-metro-fare-2026'].travelDate).toBe('2026-12-18');

    deleteFareCaseNotes('delhi-dmrc-metro-fare-2026', storage);
    expect(readFareStorageEnvelope(storage).cases['delhi-dmrc-metro-fare-2026']).toBeUndefined();

    saveFareCaseNotes('karnataka-bmtc-bus-fare-2026', { notes: 'Stage 3 ETIM fare check' }, storage);
    setFareStorageConsent(false, storage);
    expect(storage.getItem(FARE_REVISION_STORAGE_KEY)).toBeNull();
    expect(readFareStorageEnvelope(storage).consentGranted).toBe(false);
  });

  it('blocks credentials and PII in private notes', () => {
    setFareStorageConsent(true, storage);
    expect(() =>
      saveFareCaseNotes(
        'karnataka-bmtc-bus-fare-2026',
        { notes: 'My Aadhaar is 1234 5678 9012 and pass no: BMTC123456' },
        storage
      )
    ).toThrow(/sensitive identifiers or credentials/i);

    clearAllFareCaseNotes(storage);
    expect(storage.getItem(FARE_REVISION_STORAGE_KEY)).toBeNull();
  });
});

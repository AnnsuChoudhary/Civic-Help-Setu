import { describe, it, expect, beforeEach } from 'vitest';
import {
  UTILITY_METER_STORAGE_KEY,
  clearUtilityMeterState,
  createDefaultUtilityMeterState,
  loadUtilityMeterState,
  rollbackStoredUtilityMeterState,
  saveUtilityMeterState,
} from './utilityMeterEvidenceStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('utilityMeterEvidenceStorage (#4351)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('requires explicit consent before persisting private drafts', () => {
    const state = createDefaultUtilityMeterState();
    const res = saveUtilityMeterState(state, { storage, actorId: 'user_A' });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(storage.getItem(UTILITY_METER_STORAGE_KEY)).toBeNull();
  });

  it('isolates private drafts and attachment summaries across signed-in accounts', () => {
    const draftA = {
      ...createDefaultUtilityMeterState(),
      consentGranted: true,
      summaryDraft: 'Account A meter comparison draft',
      attachmentSummaries: [
        {
          id: 'att-1',
          displayName: 'dial.png',
          mimeType: 'image/png',
          finalBytes: 1024,
          sha256: 'abc123',
          bytes: new Uint8Array([1, 2, 3]), // must never persist raw bytes
        },
      ],
    };
    const draftB = {
      ...createDefaultUtilityMeterState(),
      consentGranted: true,
      summaryDraft: 'Account B water bill draft',
    };

    expect(saveUtilityMeterState(draftA, { storage, actorId: 'user_A' }).ok).toBe(true);
    expect(saveUtilityMeterState(draftB, { storage, actorId: 'user_B' }).ok).toBe(true);

    const loadedA = loadUtilityMeterState({ storage, actorId: 'user_A' });
    const loadedB = loadUtilityMeterState({ storage, actorId: 'user_B' });
    const loadedGuest = loadUtilityMeterState({ storage, actorId: null });

    expect(loadedA.summaryDraft).toBe('Account A meter comparison draft');
    expect(loadedA.attachmentSummaries[0].bytes).toBeUndefined();
    expect(loadedB.summaryDraft).toBe('Account B water bill draft');
    expect(loadedGuest.summaryDraft).toBe('');

    // Clearing Account A must not touch Account B
    clearUtilityMeterState({ storage, actorId: 'user_A' });
    expect(loadUtilityMeterState({ storage, actorId: 'user_A' }).summaryDraft).toBe('');
    expect(loadUtilityMeterState({ storage, actorId: 'user_B' }).summaryDraft).toBe('Account B water bill draft');
  });

  it('blocks PII writes and supports v0 rollback from stored legacy envelopes', () => {
    const bad = {
      ...createDefaultUtilityMeterState(),
      consentGranted: true,
      summaryDraft: 'My Aadhaar is 1234 5678 9012',
    };
    const res = saveUtilityMeterState(bad, { storage, actorId: 'user_A' });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('forbidden_pii');

    storage.setItem(
      UTILITY_METER_STORAGE_KEY,
      JSON.stringify({
        utilityType: 'water',
        jurisdiction: 'Delhi',
        maskedConsumerRef: 'XXXX-4411',
        consentGranted: true,
        readings: [],
      })
    );
    const rolled = rollbackStoredUtilityMeterState({ storage, actorId: null });
    expect(rolled.utilityType).toBe('water');
    expect(rolled.maskedConsumerRef).toBe('XXXX-4411');
  });
});

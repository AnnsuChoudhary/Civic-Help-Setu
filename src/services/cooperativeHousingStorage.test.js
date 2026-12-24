import { describe, it, expect } from 'vitest';
import {
  COOPERATIVE_HOUSING_STORAGE_KEY,
  clearCooperativeHousingState,
  loadCooperativeHousingState,
  rollbackStoredCooperativeHousingState,
  saveCooperativeHousingState,
} from './cooperativeHousingStorage.js';
import { SCHEMA_VERSION } from './cooperativeHousingService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('cooperativeHousingStorage (#4350)', () => {
  it('enforces explicit storage consent and isolates drafts per account', () => {
    const storage = createMemoryStorage();

    const denied = saveCooperativeHousingState(
      { consentGranted: false, summaryDraft: 'Draft without consent' },
      { storage, actorId: 'user_A' }
    );
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('CONSENT_REQUIRED');

    const savedA = saveCooperativeHousingState(
      {
        consentGranted: true,
        intake: { jurisdiction: 'Maharashtra', societyRegNo: 'MUM/WP/14820', complaintCategory: 'agm_not_held' },
        checkedItemIds: ['chk_reg_cert'],
        attachments: [
          {
            id: 'att_1',
            displayName: 'notice.jpg',
            mime: 'image/jpeg',
            finalBytes: 1024,
            sha256: 'abc123',
            metadataRemoved: ['exif', 'gps'],
            bytes: new Uint8Array([1, 2, 3]), // must never persist into localStorage
          },
        ],
        summaryDraft: 'User A private summary',
      },
      { storage, actorId: 'user_A' }
    );
    expect(savedA.ok).toBe(true);

    const rawStored = storage.getItem(COOPERATIVE_HOUSING_STORAGE_KEY);
    expect(rawStored).toBeTruthy();
    expect(rawStored).not.toContain('"bytes"');

    // User B cannot see User A's draft
    const loadedB = loadCooperativeHousingState({ storage, actorId: 'user_B' });
    expect(loadedB.summaryDraft).toBe('');
    expect(loadedB.attachments).toEqual([]);

    const loadedA = loadCooperativeHousingState({ storage, actorId: 'user_A' });
    expect(loadedA.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loadedA.summaryDraft).toBe('User A private summary');
  });

  it('blocks PII writes via leak guard and clears/rolls back safely', () => {
    const storage = createMemoryStorage();

    const piiBlocked = saveCooperativeHousingState(
      {
        consentGranted: true,
        summaryDraft: 'Resident Aadhaar 4455 6677 8899 and phone 9876543210',
      },
      { storage, actorId: 'user_A' }
    );
    expect(piiBlocked.ok).toBe(false);
    expect(piiBlocked.reason).toBe('PII_BLOCKED');

    saveCooperativeHousingState(
      { consentGranted: true, summaryDraft: 'Clean society summary', checkedItemIds: ['chk_reg_cert'] },
      { storage, actorId: 'user_A' }
    );
    const rolled = rollbackStoredCooperativeHousingState({ storage, actorId: 'user_A' });
    expect(rolled.schemaVersion).toBe('chs-coop-housing/v0');
    expect(rolled.summaryDraft).toBe('Clean society summary');

    clearCooperativeHousingState({ storage, actorId: 'user_A' });
    expect(loadCooperativeHousingState({ storage, actorId: 'user_A' }).summaryDraft).toBe('');
  });
});

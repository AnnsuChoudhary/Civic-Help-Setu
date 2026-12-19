import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CD_DEBRIS_STORAGE_KEY,
  clearAllDebrisRecords,
  deleteDebrisRecord,
  getDebrisStorageConsent,
  listStoredDebrisRecords,
  saveDebrisRecord,
  setDebrisStorageConsent,
  updateDebrisRecord,
} from './constructionDebrisStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
    clear: vi.fn(() => map.clear()),
  };
}

const VALID_INPUT = {
  jurisdictionId: 'pune-pmc',
  siteLabel: 'Kitchen slab replacement',
  wardOrArea: 'Ward 12',
  wasteStream: 'concrete',
  quantityEstimate: '8 sacks',
  disposalMode: 'pending_verification',
  facilityName: 'Pending ULB confirmation',
  receiptRef: 'PMC-88',
  recordedDate: '2026-12-18',
  status: 'planned',
  notes: 'Segregated concrete inside plot.',
};

describe('constructionDebrisStorage (#3618)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[CD_DEBRIS_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });
  });

  it('blocks saving without explicit user consent', () => {
    expect(getDebrisStorageConsent(storage, 'actor-1')).toBe(false);
    expect(() => saveDebrisRecord(VALID_INPUT, { storage, actorId: 'actor-1' })).toThrow(/consent/i);
  });

  it('supports create, correction (update), single delete, and clear all after consent', () => {
    setDebrisStorageConsent(true, storage, 'actor-1');
    expect(getDebrisStorageConsent(storage, 'actor-1')).toBe(true);

    const created = saveDebrisRecord(VALID_INPUT, {
      storage,
      actorId: 'actor-1',
      nowIso: '2026-12-18T09:00:00Z',
    });
    expect(listStoredDebrisRecords({ storage, actorId: 'actor-1' })).toHaveLength(1);

    const corrected = updateDebrisRecord(
      created.id,
      { status: 'receipt_verified', receiptRef: 'PMC-88-VERIFIED', notes: 'Challan collected.' },
      { storage, actorId: 'actor-1', nowIso: '2026-12-18T10:00:00Z' }
    );
    expect(corrected.status).toBe('receipt_verified');
    expect(corrected.receiptRef).toBe('PMC-88-VERIFIED');
    expect(corrected.createdAt).toBe('2026-12-18T09:00:00Z');
    expect(corrected.updatedAt).toBe('2026-12-18T10:00:00Z');

    expect(deleteDebrisRecord(created.id, { storage, actorId: 'actor-1' })).toBe(true);
    expect(listStoredDebrisRecords({ storage, actorId: 'actor-1' })).toHaveLength(0);

    saveDebrisRecord(VALID_INPUT, { storage, actorId: 'actor-1' });
    expect(listStoredDebrisRecords({ storage, actorId: 'actor-1' })).toHaveLength(1);

    clearAllDebrisRecords({ storage, actorId: 'actor-1', revokeConsent: true });
    expect(getDebrisStorageConsent(storage, 'actor-1')).toBe(false);
    expect(listStoredDebrisRecords({ storage, actorId: 'actor-1' })).toEqual([]);
  });

  it('rejects records containing sensitive PII', () => {
    setDebrisStorageConsent(true, storage, 'actor-1');
    expect(() =>
      saveDebrisRecord(
        { ...VALID_INPUT, notes: 'Aadhaar 4455 6677 8899 attached' },
        { storage, actorId: 'actor-1' }
      )
    ).toThrow(/Aadhaar/i);
  });
});

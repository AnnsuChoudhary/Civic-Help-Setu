import { describe, it, expect, beforeEach } from 'vitest';
import {
  DATA_QUALITY_PORTAL_STORAGE_KEY,
  clearDataQualityPortalState,
  loadDataQualityPortalState,
  rollbackStoredDataQualityPortalState,
  saveDataQualityPortalState,
} from './dataQualityPortalStorage';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('dataQualityPortalStorage (#4906)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('requires explicit consent before persisting drafts locally', () => {
    const denied = saveDataQualityPortalState(
      { consentGranted: false, summaryDraft: 'Test note' },
      { storage, actorId: 'user_A' }
    );
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(DATA_QUALITY_PORTAL_STORAGE_KEY)).toBeNull();
  });

  it('isolates drafts per actorId and prevents cross-account leakage', () => {
    const savedA = saveDataQualityPortalState(
      {
        consentGranted: true,
        selectedDatasetId: 'ds-nfsa-fps-allocation',
        summaryDraft: 'Account A draft summary',
      },
      { storage, actorId: 'user_A' }
    );
    expect(savedA.ok).toBe(true);

    const loadedB = loadDataQualityPortalState({ storage, actorId: 'user_B' });
    expect(loadedB.summaryDraft).toBe('');

    const loadedA = loadDataQualityPortalState({ storage, actorId: 'user_A' });
    expect(loadedA.summaryDraft).toBe('Account A draft summary');
  });

  it('blocks PII writes, supports rollback, and clears only the targeted account bucket', () => {
    const piiBlocked = saveDataQualityPortalState(
      {
        consentGranted: true,
        summaryDraft: 'Contact 9876543210 or Aadhaar 1234 5678 9012',
      },
      { storage, actorId: 'user_A' }
    );
    expect(piiBlocked.ok).toBe(false);
    expect(piiBlocked.reason).toBe('PII_BLOCKED');

    saveDataQualityPortalState(
      { consentGranted: true, summaryDraft: 'Valid neutral summary' },
      { storage, actorId: 'user_A' }
    );
    const rolled = rollbackStoredDataQualityPortalState({ storage, actorId: 'user_A' });
    expect(rolled.schemaVersion).toBe('chs-data-quality-portal/v0');
    expect(rolled.summaryDraft).toBe('Valid neutral summary');

    clearDataQualityPortalState({ storage, actorId: 'user_A' });
    expect(loadDataQualityPortalState({ storage, actorId: 'user_A' }).summaryDraft).toBe('');
  });
});

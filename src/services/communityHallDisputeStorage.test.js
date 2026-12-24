import { describe, it, expect, vi } from 'vitest';
import {
  COMMUNITY_HALL_DISPUTE_STORAGE_KEY,
  clearCommunityHallDisputeState,
  createDefaultCommunityHallDisputeState,
  loadCommunityHallDisputeState,
  rollbackStoredCommunityHallDisputeState,
  saveCommunityHallDisputeState,
} from './communityHallDisputeStorage.js';
import { VALID_CANCELLATION_DISPUTE_INTAKE, PII_INFECTED_PAYLOAD } from '../data/__fixtures__/communityHallDisputeFixtures.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

describe('communityHallDisputeStorage (#4347)', () => {
  it('requires explicit consent before persisting drafts locally', () => {
    const storage = createMockStorage();
    const state = {
      ...createDefaultCommunityHallDisputeState(),
      consentGranted: false,
      intake: { ...VALID_CANCELLATION_DISPUTE_INTAKE },
    };
    const res = saveCommunityHallDisputeState(state, { storage, actorId: 'user-a' });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('rejects sensitive PII before writing to storage', () => {
    const storage = createMockStorage();
    const state = {
      ...createDefaultCommunityHallDisputeState(),
      consentGranted: true,
      intake: { ...PII_INFECTED_PAYLOAD },
    };
    const res = saveCommunityHallDisputeState(state, { storage, actorId: 'user-a' });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('forbidden_pii');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('isolates drafts strictly across guest and signed-in accounts on the same browser', () => {
    const storage = createMockStorage();

    const saveA = saveCommunityHallDisputeState(
      {
        ...createDefaultCommunityHallDisputeState(),
        consentGranted: true,
        intake: { ...VALID_CANCELLATION_DISPUTE_INTAKE, localBodyOrHall: 'Account A Barat Ghar' },
      },
      { storage, actorId: 'acct-alpha' }
    );
    expect(saveA.ok).toBe(true);

    const saveB = saveCommunityHallDisputeState(
      {
        ...createDefaultCommunityHallDisputeState(),
        consentGranted: true,
        intake: { ...VALID_CANCELLATION_DISPUTE_INTAKE, localBodyOrHall: 'Account B Samudaya Bhavan' },
      },
      { storage, actorId: 'acct-beta' }
    );
    expect(saveB.ok).toBe(true);

    expect(loadCommunityHallDisputeState({ storage, actorId: 'acct-alpha' }).intake.localBodyOrHall).toBe(
      'Account A Barat Ghar'
    );
    expect(loadCommunityHallDisputeState({ storage, actorId: 'acct-beta' }).intake.localBodyOrHall).toBe(
      'Account B Samudaya Bhavan'
    );
    expect(loadCommunityHallDisputeState({ storage, actorId: null }).intake.localBodyOrHall).toBe('');

    clearCommunityHallDisputeState({ storage, actorId: 'acct-alpha' });
    expect(loadCommunityHallDisputeState({ storage, actorId: 'acct-alpha' }).intake.localBodyOrHall).toBe('');
    expect(loadCommunityHallDisputeState({ storage, actorId: 'acct-beta' }).intake.localBodyOrHall).toBe(
      'Account B Samudaya Bhavan'
    );
  });

  it('supports schema migration rollback on stored legacy state', () => {
    const storage = createMockStorage();
    storage.setItem(
      COMMUNITY_HALL_DISPUTE_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 'v0',
        consentGranted: true,
        hallName: 'Legacy Ward Hall',
        checkedIds: ['chk_tariff_circular'],
      })
    );
    const loaded = loadCommunityHallDisputeState({ storage, actorId: null });
    expect(loaded.intake.localBodyOrHall).toBe('Legacy Ward Hall');
    const rollback = rollbackStoredCommunityHallDisputeState({ storage, actorId: null });
    expect(rollback.ok).toBe(true);
    expect(rollback.restoredSchemaVersion).toBe('v0');
  });
});

import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  PUBLIC_HEARING_OBJECTION_STORAGE_KEY,
  clearHubWorkspaceState,
  getHubStorageConsent,
  loadHubWorkspaceState,
  saveHubWorkspaceState,
  setHubStorageConsent,
} from './publicHearingObjectionStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('publicHearingObjectionStorage (#3811)', () => {
  it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[PUBLIC_HEARING_OBJECTION_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('refuses to persist workspace state before explicit consent', () => {
    const storage = createMemoryStorage();
    expect(getHubStorageConsent(storage, 'actor_1')).toBe(false);

    const res = saveHubWorkspaceState(
      { milestones: [{ id: 'm1', title: 'Reviewed notice' }] },
      { storage, actorId: 'actor_1' }
    );
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(loadHubWorkspaceState({ storage, actorId: 'actor_1' })).toBeNull();
  });

  it('persists actor-scoped state once consent is granted and purges on revocation', () => {
    const storage = createMemoryStorage();
    setHubStorageConsent(true, storage, 'actor_1');
    expect(getHubStorageConsent(storage, 'actor_1')).toBe(true);
    expect(getHubStorageConsent(storage, 'actor_2')).toBe(false);

    const saved = saveHubWorkspaceState(
      {
        milestones: [{ id: 'm1', title: 'Attended hearing', date: '2026-12-19' }],
        proofs: [{ id: 'p1', maskedReceiptRef: 'DIARY-2026-XX' }],
      },
      { storage, actorId: 'actor_1' }
    );
    expect(saved.saved).toBe(true);

    const loaded = loadHubWorkspaceState({ storage, actorId: 'actor_1' });
    expect(loaded.milestones).toHaveLength(1);
    expect(loadHubWorkspaceState({ storage, actorId: 'actor_2' })).toBeNull();

    clearHubWorkspaceState({ storage, actorId: 'actor_1' });
    expect(getHubStorageConsent(storage, 'actor_1')).toBe(false);
    expect(loadHubWorkspaceState({ storage, actorId: 'actor_1' })).toBeNull();
  });

  it('blocks sensitive PII and credentials before writing to localStorage', () => {
    const storage = createMemoryStorage();
    setHubStorageConsent(true, storage, 'actor_1');

    const res = saveHubWorkspaceState(
      {
        milestones: [{ id: 'm1', title: 'Aadhaar 1234 5678 9012' }],
      },
      { storage, actorId: 'actor_1' }
    );
    expect(res.saved).toBe(false);
    expect(res.reason).toMatch(/prohibited_sensitive_data/i);
  });
});

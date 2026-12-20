import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  RTI_PREP_ENGINE_STORAGE_KEY,
  clearRtiPrepWorkspaceState,
  getRtiPrepStorageConsent,
  loadRtiPrepWorkspaceState,
  saveRtiPrepWorkspaceState,
  setRtiPrepStorageConsent,
} from './rtiPreparationEngineStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('rtiPreparationEngineStorage (#3809)', () => {
  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[RTI_PREP_ENGINE_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('requires explicit consent before persisting and purges data on consent withdrawal', () => {
    const storage = createMemoryStorage();

    expect(getRtiPrepStorageConsent(storage, 'actor-1')).toBe(false);
    const blocked = saveRtiPrepWorkspaceState(
      { milestones: [{ id: 'm1', caseTitle: 'Ward 42 Drain RTI' }] },
      { storage, actorId: 'actor-1' }
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('consent_required');

    const granted = setRtiPrepStorageConsent(true, storage, 'actor-1');
    expect(granted.consentGranted).toBe(true);

    const saved = saveRtiPrepWorkspaceState(
      {
        milestones: [{ id: 'm1', caseTitle: 'Ward 42 Drain RTI' }],
        checklistProgress: { 'cit-1': true },
        appealChecklistProgress: { 'fa-chk-1': true },
      },
      { storage, actorId: 'actor-1' }
    );
    expect(saved.saved).toBe(true);

    const loaded = loadRtiPrepWorkspaceState({ storage, actorId: 'actor-1' });
    expect(loaded.milestones).toHaveLength(1);
    expect(loaded.checklistProgress['cit-1']).toBe(true);
    expect(loaded.appealChecklistProgress['fa-chk-1']).toBe(true);

    expect(loadRtiPrepWorkspaceState({ storage, actorId: 'actor-2' })).toBeNull();

    clearRtiPrepWorkspaceState({ storage, actorId: 'actor-1' });
    expect(getRtiPrepStorageConsent(storage, 'actor-1')).toBe(false);
    expect(storage.getItem(RTI_PREP_ENGINE_STORAGE_KEY)).toBeNull();
  });

  it('blocks saving prohibited PII or credentials even when consent is granted', () => {
    const storage = createMemoryStorage();
    setRtiPrepStorageConsent(true, storage, 'actor-1');

    const rejected = saveRtiPrepWorkspaceState(
      {
        milestones: [{ id: 'm1', notes: 'Aadhaar 1122 3344 5566' }],
      },
      { storage, actorId: 'actor-1' }
    );
    expect(rejected.saved).toBe(false);
    expect(rejected.reason).toContain('prohibited_sensitive_data');
  });
});

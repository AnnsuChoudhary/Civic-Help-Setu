import { describe, it, expect } from 'vitest';
import {
  LEGAL_AID_GUIDE_STORAGE_KEY,
  clearLegalAidWorkspaceState,
  getLegalAidStorageConsent,
  loadLegalAidWorkspaceState,
  saveLegalAidWorkspaceState,
  setLegalAidStorageConsent,
} from './legalServicesAuthorityStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('legalServicesAuthorityStorage (#3810)', () => {
  it('requires explicit consent before persisting and purges data on consent withdrawal', () => {
    const storage = createMemoryStorage();

    expect(getLegalAidStorageConsent(storage, 'actor-1')).toBe(false);
    const blocked = saveLegalAidWorkspaceState(
      { milestones: [{ id: 'm1', caseTitle: 'Wage Aid' }] },
      { storage, actorId: 'actor-1' }
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('consent_required');

    const granted = setLegalAidStorageConsent(true, storage, 'actor-1');
    expect(granted.consentGranted).toBe(true);

    const saved = saveLegalAidWorkspaceState(
      {
        milestones: [{ id: 'm1', caseTitle: 'Wage Aid' }],
        checklistProgress: { 'cit-1': true },
      },
      { storage, actorId: 'actor-1' }
    );
    expect(saved.saved).toBe(true);

    const loaded = loadLegalAidWorkspaceState({ storage, actorId: 'actor-1' });
    expect(loaded.milestones).toHaveLength(1);
    expect(loaded.checklistProgress['cit-1']).toBe(true);

    // Other actor cannot read actor-1 data
    expect(loadLegalAidWorkspaceState({ storage, actorId: 'actor-2' })).toBeNull();

    // Consent withdrawal purges stored data
    clearLegalAidWorkspaceState({ storage, actorId: 'actor-1' });
    expect(getLegalAidStorageConsent(storage, 'actor-1')).toBe(false);
    expect(storage.getItem(LEGAL_AID_GUIDE_STORAGE_KEY)).toBeNull();
  });

  it('blocks saving prohibited PII or credentials even when consent is granted', () => {
    const storage = createMemoryStorage();
    setLegalAidStorageConsent(true, storage, 'actor-1');

    const rejected = saveLegalAidWorkspaceState(
      {
        milestones: [{ id: 'm1', notes: 'Aadhaar 1122 3344 5566' }],
      },
      { storage, actorId: 'actor-1' }
    );
    expect(rejected.saved).toBe(false);
    expect(rejected.reason).toContain('prohibited_sensitive_data');
  });
});

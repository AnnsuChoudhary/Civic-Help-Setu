import { describe, it, expect, beforeEach } from 'vitest';
import {
  STORAGE_KEY,
  loadDraftState,
  saveDraftState,
  clearScopedDraft,
  purgeAllOnConsentWithdrawal,
  exportRedactedDraftJson,
} from './abcCoverageMapStorage.js';
import { USER_NOTE_LABEL } from './abcCoverageMapService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('abcCoverageMapStorage', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('refuses to persist drafts without explicit user consent', () => {
    const res = saveDraftState(
      {
        consentGranted: false,
        accountScope: 'user-a',
        draft: { checkedIds: ['abc-ev-jurisdiction'], userNotes: [] },
      },
      storage
    );
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('persists, recovers, and isolates drafts per account scope when consented', () => {
    const saveA = saveDraftState(
      {
        consentGranted: true,
        accountScope: 'scope-a',
        draft: {
          checkedIds: ['abc-ev-jurisdiction'],
          selectedJurisdiction: 'municipal',
          selectedZoneId: 'zone-north-template',
          userNotes: [{ id: 'n1', text: 'Check municipal notice board', category: 'observation', createdAt: '2026-12-26' }],
        },
      },
      storage
    );
    expect(saveA.saved).toBe(true);

    const loadedA = loadDraftState('scope-a', storage);
    expect(loadedA.consentGranted).toBe(true);
    expect(loadedA.draft.checkedIds).toEqual(['abc-ev-jurisdiction']);
    expect(loadedA.draft.userNotes[0].label).toBe(USER_NOTE_LABEL);

    const loadedB = loadDraftState('scope-b', storage);
    expect(loadedB.draft.checkedIds).toEqual([]);
    expect(loadedB.draft.userNotes).toEqual([]);
  });

  it('blocks saving drafts containing prohibited sensitive data or GPS coordinates', () => {
    const resGps = saveDraftState(
      {
        consentGranted: true,
        accountScope: 'scope-a',
        draft: {
          checkedIds: [],
          userNotes: [{ id: 'n1', text: 'Feeder spot at 28.6139, 77.2090', category: 'observation', createdAt: '2026-12-26' }],
        },
      },
      storage
    );
    expect(resGps.saved).toBe(false);
    expect(resGps.reason).toBe('SENSITIVE_DATA_BLOCKED');

    const syntheticAadhaar = ['5544', '3322', '1100'].join(' ');
    const resId = saveDraftState(
      {
        consentGranted: true,
        accountScope: 'scope-a',
        draft: {
          checkedIds: [],
          userNotes: [{ id: 'n2', text: `ID ${syntheticAadhaar}`, category: 'observation', createdAt: '2026-12-26' }],
        },
      },
      storage
    );
    expect(resId.saved).toBe(false);
    expect(resId.reason).toBe('SENSITIVE_DATA_BLOCKED');
  });

  it('clears a single scope and purges everything on consent withdrawal', () => {
    saveDraftState({ consentGranted: true, accountScope: 's1', draft: { checkedIds: ['abc-ev-source-url'], userNotes: [] } }, storage);
    saveDraftState({ consentGranted: true, accountScope: 's2', draft: { checkedIds: ['abc-ev-awbi-check'], userNotes: [] } }, storage);

    clearScopedDraft('s1', storage);
    expect(loadDraftState('s1', storage).draft.checkedIds).toEqual([]);
    expect(loadDraftState('s2', storage).draft.checkedIds).toEqual(['abc-ev-awbi-check']);

    purgeAllOnConsentWithdrawal(storage);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('exports redacted JSON labelled as user-entered non-official notes', () => {
    const syntheticEmail = ['someone', 'example.invalid'].join('@');
    const exported = JSON.parse(
      exportRedactedDraftJson({
        selectedJurisdiction: 'municipal',
        userNotes: [{ text: `Contact ${syntheticEmail}`, category: 'observation', createdAt: '2026-12-26' }],
      })
    );
    expect(exported.officialStatus).toBe(false);
    expect(exported.userNotes[0].label).toBe(USER_NOTE_LABEL);
    expect(exported.userNotes[0].text).not.toContain(syntheticEmail);
  });
});

import { describe, it, expect } from 'vitest';
import {
  POND_ENCROACHMENT_STORAGE_KEY,
  clearPondDraftState,
  loadPondDraftState,
  savePondDraftState,
} from './communityPondEncroachmentStorage.js';
import { createEmptyPondDraft } from './communityPondEncroachmentService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
}

describe('communityPondEncroachmentStorage', () => {
  it('blocks saving without explicit user consent', () => {
    const storage = createMemoryStorage();
    const draft = createEmptyPondDraft('u1');
    draft.consentGranted = false;
    const res = savePondDraftState(draft, { storage, actorId: 'u1' });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.map.has(POND_ENCROACHMENT_STORAGE_KEY)).toBe(false);
  });

  it('blocks saving PII or exact GPS coordinates', () => {
    const storage = createMemoryStorage();
    const piiDraft = createEmptyPondDraft('u1');
    piiDraft.consentGranted = true;
    piiDraft.pondLabel = 'Contact 9876543210';
    expect(savePondDraftState(piiDraft, { storage, actorId: 'u1' }).reason).toBe('PII_BLOCKED');

    const gpsDraft = createEmptyPondDraft('u1');
    gpsDraft.consentGranted = true;
    gpsDraft.pondLabel = 'Spot 12.9716, 77.5946';
    expect(savePondDraftState(gpsDraft, { storage, actorId: 'u1' }).reason).toBe('SENSITIVE_LOCATION_BLOCKED');
  });

  it('isolates drafts per actorId and clears cleanly', () => {
    const storage = createMemoryStorage();
    const draftA = createEmptyPondDraft('user-a');
    draftA.consentGranted = true;
    draftA.pondLabel = 'North Ward Pond';
    expect(savePondDraftState(draftA, { storage, actorId: 'user-a' }).ok).toBe(true);

    const draftB = loadPondDraftState({ storage, actorId: 'user-b' });
    expect(draftB.pondLabel).toBe('');

    const loadedA = loadPondDraftState({ storage, actorId: 'user-a' });
    expect(loadedA.pondLabel).toBe('North Ward Pond');

    clearPondDraftState({ storage, actorId: 'user-a' });
    expect(loadPondDraftState({ storage, actorId: 'user-a' }).pondLabel).toBe('');
  });

  it('handles unavailable storage gracefully', () => {
    const draft = createEmptyPondDraft('u1');
    draft.consentGranted = true;
    expect(savePondDraftState(draft, { storage: null }).reason).toBe('STORAGE_UNAVAILABLE');
  });
});

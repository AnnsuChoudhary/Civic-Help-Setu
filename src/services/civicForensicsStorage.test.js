import { describe, it, expect, vi } from 'vitest';
import {
  clearAllLabProgress,
  CIVIC_FORENSICS_STORAGE_KEY,
  getStorageConsent,
  listSavedScenarioProgress,
  loadLabProgress,
  resetLabProgress,
  saveLabProgress,
  setStorageConsent,
} from './civicForensicsStorage.js';
import { createSessionState, findScenario, loadScenarios } from './civicForensicsLabService.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
    clear: vi.fn(() => store.clear()),
    _map: store,
  };
}

const scenarios = loadScenarios();
const sc = findScenario('ward-drain-desilting-claim', scenarios);

describe('civicForensicsStorage', () => {
  it('registers its storage key in sensitiveStorageGuardService allowlist with consentRequired', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[CIVIC_FORENSICS_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });
  });

  it('refuses to save progress until explicit consent is granted', () => {
    const storage = makeMemoryStorage();
    const session = createSessionState(sc);

    expect(getStorageConsent(storage, 'citizen-1')).toBe(false);
    const saveRes = saveLabProgress(sc.slug, session, { storage, actorId: 'citizen-1' });
    expect(saveRes).toEqual({ saved: false, reason: 'consent_required' });
    expect(storage._map.size).toBe(0);
  });

  it('persists, resumes, isolates by actor, and resets progress cleanly', () => {
    const storage = makeMemoryStorage();
    setStorageConsent(true, storage, 'citizen-a');
    const sessionA = { ...createSessionState(sc), score: 25 };

    expect(saveLabProgress(sc.slug, sessionA, { storage, actorId: 'citizen-a' }).saved).toBe(true);

    // Different actor cannot read citizen-a progress
    const loadB = loadLabProgress(sc, { storage, actorId: 'citizen-b' });
    expect(loadB.status).toBe('no_consent');
    expect(loadB.session).toBeNull();

    // Actor A resumes saved progress
    const loadA = loadLabProgress(sc, { storage, actorId: 'citizen-a' });
    expect(loadA.status).toBe('current');
    expect(loadA.session.score).toBe(25);
    expect(Object.keys(listSavedScenarioProgress(scenarios, { storage, actorId: 'citizen-a' }))).toEqual([sc.slug]);

    // Reset single scenario keeps consent intact
    expect(resetLabProgress(sc.slug, { storage, actorId: 'citizen-a' })).toBe(true);
    expect(loadLabProgress(sc, { storage, actorId: 'citizen-a' }).status).toBe('empty');
    expect(getStorageConsent(storage, 'citizen-a')).toBe(true);

    // Clear all removes actor bucket completely
    expect(clearAllLabProgress({ storage, actorId: 'citizen-a' })).toBe(true);
    expect(getStorageConsent(storage, 'citizen-a')).toBe(false);
  });

  it('blocks accidental sensitive data patterns via sensitiveStorageGuardService', () => {
    const storage = makeMemoryStorage();
    setStorageConsent(true, storage, 'citizen-a');
    const leakedSession = {
      ...createSessionState(sc),
      badNote: '5544 3322 1100',
    };
    const res = saveLabProgress(sc.slug, leakedSession, { storage, actorId: 'citizen-a' });
    expect(res.saved).toBe(false);
  });
});

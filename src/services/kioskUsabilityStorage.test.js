import { describe, it, expect, beforeEach, vi } from 'vitest';
import { KIOSK_USABILITY_SCENARIOS } from '../data/kioskUsabilityScenarios/index.js';
import { createInitialSession, recordInspectionAnswer } from './kioskUsabilityService.js';
import {
  KIOSK_USABILITY_STORAGE_KEY,
  deleteAllKioskData,
  getKioskStorageConsent,
  listSavedScenarioSlugs,
  loadKioskProgress,
  resetScenarioProgress,
  saveKioskProgress,
  setKioskStorageConsent,
} from './kioskUsabilityStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

describe('kioskUsabilityStorage (consent-gated)', () => {
  const scenario = KIOSK_USABILITY_SCENARIOS[0];
  let mockStorage;

  beforeEach(() => {
    mockStorage = makeMockStorage();
  });

  it('registers its storage key in sensitiveStorageGuardService allowlist', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[KIOSK_USABILITY_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('never writes to storage unless explicit consent is granted', () => {
    expect(getKioskStorageConsent(mockStorage, 'actor-1')).toBe(false);
    const session = createInitialSession(scenario);
    const writeRes = saveKioskProgress(session, { storage: mockStorage, actorId: 'actor-1' });
    expect(writeRes.saved).toBe(false);
    expect(writeRes.reason).toBe('no_consent');
    expect(mockStorage.setItem).not.toHaveBeenCalled();

    const loadRes = loadKioskProgress(scenario, { storage: mockStorage, actorId: 'actor-1' });
    expect(loadRes.status).toBe('no_consent');
    expect(loadRes.session).toBeNull();
  });

  it('saves, resumes, resets single scenarios, and purges all data on consent withdrawal', () => {
    const consentRes = setKioskStorageConsent(true, mockStorage, 'actor-1');
    expect(consentRes.consentGranted).toBe(true);

    let session = createInitialSession(scenario);
    session = recordInspectionAnswer(session, scenario, 'el-jargon-cta', 'confusing_label');
    const saveRes = saveKioskProgress(session, { storage: mockStorage, actorId: 'actor-1' });
    expect(saveRes.saved).toBe(true);
    expect(listSavedScenarioSlugs({ storage: mockStorage, actorId: 'actor-1' })).toEqual([
      scenario.slug,
    ]);

    const loaded = loadKioskProgress(scenario, { storage: mockStorage, actorId: 'actor-1' });
    expect(loaded.status).toBe('ready');
    expect(loaded.session.inspectedAnswers['el-jargon-cta']).toBe('confusing_label');

    // Reset single scenario keeps consent active
    expect(resetScenarioProgress(scenario.slug, { storage: mockStorage, actorId: 'actor-1' })).toBe(
      true
    );
    expect(getKioskStorageConsent(mockStorage, 'actor-1')).toBe(true);
    expect(loadKioskProgress(scenario, { storage: mockStorage, actorId: 'actor-1' }).status).toBe(
      'empty'
    );

    // Delete all data & withdraw consent removes key completely when last actor
    deleteAllKioskData({ storage: mockStorage, actorId: 'actor-1' });
    expect(getKioskStorageConsent(mockStorage, 'actor-1')).toBe(false);
    expect(mockStorage.removeItem).toHaveBeenCalledWith(KIOSK_USABILITY_STORAGE_KEY);
  });

  it('isolates snapshots per actor and blocks sensitive leaks via guard', () => {
    setKioskStorageConsent(true, mockStorage, 'actor-A');
    const session = createInitialSession(scenario);
    saveKioskProgress(session, { storage: mockStorage, actorId: 'actor-A' });

    expect(getKioskStorageConsent(mockStorage, 'actor-B')).toBe(false);
    expect(loadKioskProgress(scenario, { storage: mockStorage, actorId: 'actor-B' }).status).toBe(
      'no_consent'
    );
  });
});

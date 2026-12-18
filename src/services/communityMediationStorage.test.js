import { describe, it, expect, beforeEach } from 'vitest';
import { COMMUNITY_MEDIATION_SCENARIOS } from '../data/communityMediationScenarios/index.js';
import { createSessionState } from './communityMediationService.js';
import {
  clearAllMediationProgress,
  getMediationStorageConsent,
  listSavedMediationProgress,
  loadMediationProgress,
  MEDIATION_STORAGE_KEY,
  resetMediationProgress,
  saveMediationProgress,
  setMediationStorageConsent,
} from './communityMediationStorage.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('communityMediationStorage (#3560)', () => {
  let storage;
  const scenario = COMMUNITY_MEDIATION_SCENARIOS[0];

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('denies persistence by default until explicit consent is granted', () => {
    expect(getMediationStorageConsent(storage, 'actor-a')).toBe(false);
    const session = createSessionState(scenario);
    const saveRes = saveMediationProgress(scenario, session, { storage, actorId: 'actor-a' });
    expect(saveRes).toEqual({ saved: false, reason: 'consent_required' });
    expect(loadMediationProgress(scenario, { storage, actorId: 'actor-a' }).status).toBe(
      'consent_not_granted'
    );
  });

  it('persists, isolates per actor, resets, and deletes progress cleanly with consent', () => {
    setMediationStorageConsent(true, storage, 'actor-a');
    expect(getMediationStorageConsent(storage, 'actor-a')).toBe(true);
    expect(getMediationStorageConsent(storage, 'actor-b')).toBe(false);

    const session = createSessionState(scenario);
    session.currentStageId = 'stage-2-turn-taking';
    const saveRes = saveMediationProgress(scenario, session, { storage, actorId: 'actor-a' });
    expect(saveRes.saved).toBe(true);

    const loaded = loadMediationProgress(scenario, { storage, actorId: 'actor-a' });
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.currentStageId).toBe('stage-2-turn-taking');
    expect(Object.keys(listSavedMediationProgress(COMMUNITY_MEDIATION_SCENARIOS, { storage, actorId: 'actor-a' }))).toEqual([
      scenario.id,
    ]);

    resetMediationProgress(scenario.id, { storage, actorId: 'actor-a' });
    expect(loadMediationProgress(scenario, { storage, actorId: 'actor-a' }).status).toBe('empty');

    clearAllMediationProgress({ storage, actorId: 'actor-a' });
    expect(getMediationStorageConsent(storage, 'actor-a')).toBe(false);
    expect(storage.getItem(MEDIATION_STORAGE_KEY)).toBeNull();
  });

  it('blocks sensitive data leaks via sensitiveStorageGuardService and handles corrupt storage', () => {
    setMediationStorageConsent(true, storage, 'actor-a');
    const badSession = createSessionState(scenario);
    badSession.agreementNote = 'Aadhaar 5544 3322 1100';
    const blocked = saveMediationProgress(scenario, badSession, { storage, actorId: 'actor-a' });
    expect(blocked.saved).toBe(false);

    storage.setItem(MEDIATION_STORAGE_KEY, '{not-valid-json');
    expect(getMediationStorageConsent(storage, 'actor-a')).toBe(false);

    setMediationStorageConsent(true, storage, 'actor-a');
    const env = JSON.parse(storage.getItem(MEDIATION_STORAGE_KEY));
    env.actors['actor-a'].scenarios[scenario.id] = 'corrupted-string';
    storage.setItem(MEDIATION_STORAGE_KEY, JSON.stringify(env));
    expect(loadMediationProgress(scenario, { storage, actorId: 'actor-a' }).status).toBe('corrupted');
  });
});

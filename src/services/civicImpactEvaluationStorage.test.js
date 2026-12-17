import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearAllImpactLabProgress,
  getStorageConsent,
  IMPACT_EVAL_STORAGE_KEY,
  listSavedImpactLabProgress,
  loadImpactLabProgress,
  resetImpactLabProgress,
  saveImpactLabProgress,
  setStorageConsent,
} from './civicImpactEvaluationStorage';
import {
  createSessionState,
  DESIGN_METHODS,
  loadScenarios,
  selectEvaluationDesign,
} from './civicImpactEvaluationService';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

const scenarios = loadScenarios();
const noorpur = scenarios[0];

describe('civicImpactEvaluationStorage', () => {
  let storage;

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('never writes to storage without explicit consent', () => {
    expect(getStorageConsent(storage, 'actor-1')).toBe(false);
    const session = createSessionState(noorpur);
    const res = saveImpactLabProgress(noorpur, session, { storage, actorId: 'actor-1' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(storage.getItem(IMPACT_EVAL_STORAGE_KEY)).toBeNull();
  });

  it('saves, scopes by actor, lists, and resets progress only when consent is granted', () => {
    setStorageConsent(true, storage, 'actor-1');
    expect(getStorageConsent(storage, 'actor-1')).toBe(true);
    expect(getStorageConsent(storage, 'actor-2')).toBe(false);

    const session = selectEvaluationDesign(
      createSessionState(noorpur),
      DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES
    );
    const saved = saveImpactLabProgress(noorpur, session, { storage, actorId: 'actor-1' });
    expect(saved.saved).toBe(true);

    const loaded = loadImpactLabProgress(noorpur, { storage, actorId: 'actor-1' });
    expect(loaded.status).toBe('loaded');
    expect(loaded.session.selectedDesign).toBe(DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);

    const listed = listSavedImpactLabProgress(scenarios, { storage, actorId: 'actor-1' });
    expect(listed[noorpur.slug]).toBeTruthy();
    expect(listed[noorpur.slug].selectedDesign).toBe(DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);

    expect(loadImpactLabProgress(noorpur, { storage, actorId: 'actor-2' }).status).toBe('no_consent');

    resetImpactLabProgress(noorpur.slug, { storage, actorId: 'actor-1' });
    expect(loadImpactLabProgress(noorpur, { storage, actorId: 'actor-1' }).status).toBe('empty');
  });

  it('blocks sensitive PII writes via LeakGuard and purges all on consent withdrawal', () => {
    setStorageConsent(true, storage, 'actor-1');
    const badSession = {
      ...createSessionState(noorpur),
      customNote: 'My Aadhaar is 5544 3322 1100',
    };
    const res = saveImpactLabProgress(noorpur, badSession, { storage, actorId: 'actor-1' });
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('write_blocked');

    clearAllImpactLabProgress({ storage, actorId: 'actor-1' });
    expect(getStorageConsent(storage, 'actor-1')).toBe(false);
    expect(storage.getItem(IMPACT_EVAL_STORAGE_KEY)).toBeNull();
  });
});

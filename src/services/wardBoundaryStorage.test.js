import { describe, it, expect } from 'vitest';
import {
  WARD_BOUNDARY_STORAGE_KEY,
  clearAllBoundarySimProgress,
  getBoundarySimConsent,
  listSavedBoundarySimProgress,
  loadBoundarySimProgress,
  resetBoundarySimProgress,
  saveBoundarySimProgress,
  setBoundarySimConsent,
} from './wardBoundaryStorage';
import {
  applyBranchDecision,
  createSessionState,
  findScenario,
  loadScenarios,
  updateReflectionNote,
} from './wardBoundarySimulatorService';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('wardBoundaryStorage', () => {
  const scenarios = loadScenarios();
  const splitScenario = findScenario('suryanagar-ward-split', scenarios);

  it('blocks saving progress until explicit consent is granted', () => {
    const storage = makeMemoryStorage();
    const session = createSessionState(splitScenario);

    expect(getBoundarySimConsent(storage, 'user-1')).toBe(false);
    expect(saveBoundarySimProgress(splitScenario, session, { storage, actorId: 'user-1' })).toBe(false);
    expect(storage.getItem(WARD_BOUNDARY_STORAGE_KEY)).toBeNull();
    expect(loadBoundarySimProgress(splitScenario, { storage, actorId: 'user-1' }).status).toBe('no_consent');
  });

  it('persists, resumes, resets, and deletes progress per actor when consent is granted', () => {
    const storage = makeMemoryStorage();
    setBoundarySimConsent(true, storage, 'actor-a');
    setBoundarySimConsent(true, storage, 'actor-b');

    let sessionA = createSessionState(splitScenario);
    sessionA = applyBranchDecision(sessionA, splitScenario, 'stage-map-audit', 'opt-audit-correct');
    expect(saveBoundarySimProgress(splitScenario, sessionA, { storage, actorId: 'actor-a' })).toBe(true);

    const loadedA = loadBoundarySimProgress(splitScenario, { storage, actorId: 'actor-a' });
    expect(loadedA.status).toBe('loaded');
    expect(loadedA.session.alignmentScore).toBe(25);

    const loadedB = loadBoundarySimProgress(splitScenario, { storage, actorId: 'actor-b' });
    expect(loadedB.status).toBe('empty');

    const listedA = listSavedBoundarySimProgress(scenarios, { storage, actorId: 'actor-a' });
    expect(listedA[splitScenario.id].alignmentScore).toBe(25);

    resetBoundarySimProgress(splitScenario.id, { storage, actorId: 'actor-a' });
    expect(loadBoundarySimProgress(splitScenario, { storage, actorId: 'actor-a' }).status).toBe('empty');

    saveBoundarySimProgress(splitScenario, sessionA, { storage, actorId: 'actor-a' });
    clearAllBoundarySimProgress({ storage, actorId: 'actor-a', withdrawConsent: true });
    expect(getBoundarySimConsent(storage, 'actor-a')).toBe(false);
    expect(getBoundarySimConsent(storage, 'actor-b')).toBe(true);
  });

  it('blocks storage writes containing prohibited sensitive patterns via leak guard', () => {
    const storage = makeMemoryStorage();
    setBoundarySimConsent(true, storage, 'guest');

    let session = createSessionState(splitScenario);
    session = updateReflectionNote(session, '1234 5678 9012');
    const saved = saveBoundarySimProgress(splitScenario, session, { storage, actorId: 'guest' });
    expect(saved).toBe(false);
  });
});

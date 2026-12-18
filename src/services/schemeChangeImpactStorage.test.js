import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  SCHEME_CHANGE_IMPACT_STORAGE_KEY,
  clearAllSchemeSimProgress,
  getSchemeSimConsent,
  listSavedSchemeSimProgress,
  loadSchemeSimProgress,
  resetSchemeSimProgress,
  saveSchemeSimProgress,
  setSchemeSimConsent,
} from './schemeChangeImpactStorage.js';
import {
  advanceStage,
  applyBranchDecision,
  createSessionState,
  findScenario,
  loadScenarios,
} from './schemeChangeImpactService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

const scenarios = loadScenarios();
const nirmal = findScenario('nirmal-jal-subsidy-amendment', scenarios);

describe('schemeChangeImpactStorage', () => {
  it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[SCHEME_CHANGE_IMPACT_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('refuses to write progress until explicit consent is granted', () => {
    const storage = makeMemoryStorage();
    expect(getSchemeSimConsent(storage, 'guest')).toBe(false);

    const session = createSessionState(nirmal);
    const denied = saveSchemeSimProgress(nirmal.id, session, { storage, actorId: 'guest' });
    expect(denied.ok).toBe(false);
    expect(storage.getItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY)).toBeNull();
  });

  it('persists, resumes, resets, isolates actors, and deletes all data upon consent withdrawal', () => {
    const storage = makeMemoryStorage();
    setSchemeSimConsent(true, storage, 'citizen-1');
    expect(getSchemeSimConsent(storage, 'citizen-1')).toBe(true);
    expect(getSchemeSimConsent(storage, 'citizen-2')).toBe(false);

    let session = createSessionState(nirmal);
    session = applyBranchDecision(nirmal, session, 'stage-nj-diff-audit', 'opt-nj-1-correct');
    session = advanceStage(nirmal, session);

    const saved = saveSchemeSimProgress(nirmal.id, session, { storage, actorId: 'citizen-1' });
    expect(saved.ok).toBe(true);

    const loaded = loadSchemeSimProgress(nirmal, { storage, actorId: 'citizen-1' });
    expect(loaded.currentStageId).toBe('stage-nj-impact-map');
    expect(loaded.score).toBe(25);

    const summary = listSavedSchemeSimProgress(scenarios, { storage, actorId: 'citizen-1' });
    expect(summary[nirmal.id].score).toBe(25);

    // Rejects prohibited PII in reflection notes
    const piiBlocked = saveSchemeSimProgress(
      nirmal.id,
      { ...session, reflectionNote: 'My OTP is 123456' },
      { storage, actorId: 'citizen-1' }
    );
    expect(piiBlocked.ok).toBe(false);

    // Per-scenario reset
    resetSchemeSimProgress(nirmal.id, { storage, actorId: 'citizen-1' });
    expect(loadSchemeSimProgress(nirmal, { storage, actorId: 'citizen-1' })).toBeNull();

    // Re-save then withdraw consent -> full wipe
    saveSchemeSimProgress(nirmal.id, session, { storage, actorId: 'citizen-1' });
    clearAllSchemeSimProgress({ storage, actorId: 'citizen-1', withdrawConsent: true });
    expect(getSchemeSimConsent(storage, 'citizen-1')).toBe(false);
    expect(storage.getItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY)).toBeNull();
  });

  it('handles corrupted storage JSON gracefully', () => {
    const storage = makeMemoryStorage();
    storage.setItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY, '{not-valid-json');
    expect(getSchemeSimConsent(storage, 'guest')).toBe(false);
    expect(loadSchemeSimProgress(nirmal, { storage, actorId: 'guest' })).toBeNull();
  });
});

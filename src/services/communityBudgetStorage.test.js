import { describe, it, expect, beforeEach } from 'vitest';
import {
  COMMUNITY_BUDGET_STORAGE_KEY,
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from './communityBudgetStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('communityBudgetStorage consent-gated persistence', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('refuses to write anything until explicit consent is granted', () => {
    expect(hasStorageConsent(storage)).toBe(false);
    const res = saveScenarioProgress('amritpur-ward-4-assembly', { stageIndex: 1 }, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(COMMUNITY_BUDGET_STORAGE_KEY)).toBeNull();
  });

  it('saves and loads progress once explicit consent is granted', () => {
    expect(grantStorageConsent(storage)).toBe(true);
    expect(hasStorageConsent(storage)).toBe(true);

    const saved = saveScenarioProgress(
      'amritpur-ward-4-assembly',
      {
        stageIndex: 2,
        fundedIds: ['prop-amrit-drain'],
        ballotChoices: ['prop-amrit-drain'],
        rationaleText: 'Prioritised flood-prone basti drain within budget.',
      },
      storage
    );
    expect(saved.saved).toBe(true);

    const loaded = loadScenarioProgress('amritpur-ward-4-assembly', storage);
    expect(loaded.stageIndex).toBe(2);
    expect(loaded.fundedIds).toEqual(['prop-amrit-drain']);
  });

  it('blocks saving progress containing sensitive personal or financial patterns', () => {
    grantStorageConsent(storage);
    const blocked = saveScenarioProgress(
      'amritpur-ward-4-assembly',
      {
        stageIndex: 3,
        rationaleText: 'My Aadhaar 5544 3322 1100 or otp: 123456',
      },
      storage
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('SENSITIVE_DATA_BLOCKED');
  });

  it('supports per-scenario reset and full delete with consent revocation', () => {
    grantStorageConsent(storage);
    saveScenarioProgress('amritpur-ward-4-assembly', { stageIndex: 1 }, storage);
    saveScenarioProgress('shastri-basti-equity-assembly', { stageIndex: 2 }, storage);

    expect(resetScenarioProgress('amritpur-ward-4-assembly', storage)).toBe(true);
    expect(loadScenarioProgress('amritpur-ward-4-assembly', storage)).toBeNull();
    expect(loadScenarioProgress('shastri-basti-equity-assembly', storage)?.stageIndex).toBe(2);

    expect(revokeConsentAndDeleteProgress(storage)).toBe(true);
    expect(hasStorageConsent(storage)).toBe(false);
    expect(storage.getItem(COMMUNITY_BUDGET_STORAGE_KEY)).toBeNull();
  });
});

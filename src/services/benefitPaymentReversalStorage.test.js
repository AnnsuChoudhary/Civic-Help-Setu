import { describe, it, expect, beforeEach } from 'vitest';
import {
  BENEFIT_REVERSAL_STORAGE_KEY,
  clearBenefitReversalState,
  loadBenefitReversalState,
  rollbackStoredBenefitReversalState,
  saveBenefitReversalState,
} from './benefitPaymentReversalStorage.js';
import { SCHEMA_VERSION } from './benefitPaymentReversalService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('benefitPaymentReversalStorage (#4352)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('refuses saving without explicit consent and blocks sensitive PII', () => {
    const noConsent = saveBenefitReversalState(
      { consentGranted: false, checkedItemIds: ['chk-portal-payment-extract'] },
      { storage, actorId: 'user_A' }
    );
    expect(noConsent.ok).toBe(false);
    expect(noConsent.reason).toBe('consent_required');

    const piiBlocked = saveBenefitReversalState(
      {
        consentGranted: true,
        intake: {
          schemeCategory: 'all_dbt',
          failureMode: 'aadhaar_mapper_inactive',
          maskedReference: '1234 5678 9012',
        },
      },
      { storage, actorId: 'user_A' }
    );
    expect(piiBlocked.ok).toBe(false);
    expect(piiBlocked.reason).toBe('forbidden_pii');
  });

  it('isolates private drafts and attachment metadata across accounts on the same browser', () => {
    const saveA = saveBenefitReversalState(
      {
        consentGranted: true,
        intake: {
          schemeCategory: 'social_pension_nsap',
          failureMode: 'bank_account_closed_frozen',
          jurisdiction: 'Tamil Nadu',
          maskedReference: 'TN-2026-XXXX-11',
        },
        checkedItemIds: ['chk-portal-payment-extract'],
        summaryDraft: 'Account A private draft',
      },
      { storage, actorId: 'user_A' }
    );
    expect(saveA.ok).toBe(true);

    const saveB = saveBenefitReversalState(
      {
        consentGranted: true,
        intake: {
          schemeCategory: 'agriculture_pmkisan',
          failureMode: 'aadhaar_mapper_inactive',
          jurisdiction: 'Maharashtra',
          maskedReference: 'MH-2026-XXXX-22',
        },
        checkedItemIds: ['chk-npci-mapper-consent'],
        summaryDraft: 'Account B private draft',
      },
      { storage, actorId: 'user_B' }
    );
    expect(saveB.ok).toBe(true);

    const loadedA = loadBenefitReversalState({ storage, actorId: 'user_A' });
    const loadedB = loadBenefitReversalState({ storage, actorId: 'user_B' });
    const loadedGuest = loadBenefitReversalState({ storage, actorId: null });

    expect(loadedA.summaryDraft).toBe('Account A private draft');
    expect(loadedB.summaryDraft).toBe('Account B private draft');
    expect(loadedGuest.summaryDraft).toBe('');

    // Clearing user_A does not erase user_B
    clearBenefitReversalState({ storage, actorId: 'user_A' });
    expect(loadBenefitReversalState({ storage, actorId: 'user_A' }).checkedItemIds).toEqual([]);
    expect(loadBenefitReversalState({ storage, actorId: 'user_B' }).summaryDraft).toBe('Account B private draft');
  });

  it('migrates legacy un-scoped v0 payload and supports safe rollback', () => {
    storage.setItem(
      BENEFIT_REVERSAL_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 'benefit-payment-reversal/v0',
        consentGranted: true,
        jurisdiction: 'Uttar Pradesh',
        failureMode: 'ifsc_branch_merger_mismatch',
        checkedIds: ['chk-ifsc-merger-proof'],
        maskedRef: 'UP-2026-XXXX-99',
      })
    );
    const loaded = loadBenefitReversalState({ storage, actorId: null });
    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.intake.jurisdiction).toBe('Uttar Pradesh');

    const rolled = rollbackStoredBenefitReversalState({ storage, actorId: null });
    expect(rolled.schemaVersion).toBe('benefit-payment-reversal/v0');
    expect(rolled.checkedIds).toEqual(['chk-ifsc-merger-proof']);
  });
});

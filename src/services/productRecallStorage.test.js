import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  PRODUCT_RECALL_STORAGE_KEY,
  RECALL_CHECKLIST_ITEMS,
  appendHumanReviewItem,
  appendUserObservation,
  clearAllRecallWorkspaceData,
  deleteRecallCaseNote,
  exportRecallWorkspaceJson,
  loadRecallWorkspaceState,
  recordHumanReviewDecision,
  saveRecallCaseNote,
} from './productRecallStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('productRecallStorage (#3823)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[PRODUCT_RECALL_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('persists checklist items & evidence notes locally, blocks sensitive data, and supports delete/export', () => {
    const saved = saveRecallCaseNote(
      'recall-ccpa-2026-cooker-01',
      {
        checklist: { [RECALL_CHECKLIST_ITEMS[0].id]: true },
        note: 'Stamped LOT-2026-024 on base; unplugged in storage.',
      },
      storage,
      '2026-12-01T10:00:00.000Z'
    );
    expect(saved.checklist[RECALL_CHECKLIST_ITEMS[0].id]).toBe(true);

    expect(() =>
      saveRecallCaseNote(
        'recall-ccpa-2026-cooker-01',
        { note: 'My Aadhaar 1234 5678 9012 and api_key=AIzaSyDummyKey1234567890' },
        storage
      )
    ).toThrow(/Cannot save note/);

    const exported = exportRecallWorkspaceJson(storage, '2026-12-01T11:00:00.000Z');
    expect(exported).toContain('LOT-2026-024');

    deleteRecallCaseNote('recall-ccpa-2026-cooker-01', storage);
    expect(loadRecallWorkspaceState(storage).state.notesByRecord['recall-ccpa-2026-cooker-01']).toBeUndefined();
  });

  it('recovers cleanly from corrupted localStorage JSON', () => {
    storage.setItem(PRODUCT_RECALL_STORAGE_KEY, '{broken json');
    const loaded = loadRecallWorkspaceState(storage);
    expect(loaded.storageWarning).toContain('could not be parsed');
    expect(loaded.state.reviewItems.length).toBeGreaterThan(0);
  });

  it('persists separated user observations, human review decisions, and full clear', () => {
    const obsRes = appendUserObservation(
      {
        productHint: 'VoltMini VM-20W-C',
        observedLocation: 'Bengaluru electronics market',
        note: 'Adapter still sold without warning tag.',
      },
      storage
    );
    expect(obsRes.state.observations).toHaveLength(1);

    const revRes = appendHumanReviewItem(
      {
        category: 'sensitive_submission',
        relatedRecordId: 'recall-ccpa-2026-cooker-01',
        summary: 'Verify batch photo does not expose invoice header.',
      },
      storage
    );
    const decided = recordHumanReviewDecision(
      revRes.reviewItem.reviewId,
      { status: 'approved', rationale: 'Checked redaction policy.' },
      storage
    );
    expect(decided.reviewItem.status).toBe('approved');
    expect(decided.reviewItem.auditHistory).toHaveLength(2);

    clearAllRecallWorkspaceData(storage);
    const afterClear = loadRecallWorkspaceState(storage).state;
    expect(afterClear.observations).toHaveLength(0);
    expect(Object.keys(afterClear.notesByRecord)).toHaveLength(0);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  PROPERTY_TAX_PLANNER_STORAGE_KEY,
  clearPlannerState,
  loadPlannerState,
  savePlannerState,
} from './propertyTaxReassessmentStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('propertyTaxReassessmentStorage (#3828)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[PROPERTY_TAX_PLANNER_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('saves, loads, and clears sanitized planner state cleanly', () => {
    const saved = savePlannerState(
      {
        selectedAuthorityId: 'IN-KA-BBMP',
        selectedGeographyId: 'KA-BBMP-ZONE-B',
        selectedCategoryId: 'self_occupied_residential',
        checkedMap: { 'verify-official-circular': true },
        notes: [{ noteId: 'n1', title: 'Measurement check', body: 'Plinth area verified' }],
        cases: [{ caseId: 'c1', maskedPropertyRef: 'PID-XXXX-7781', noticeNumber: 'BBMP/2026/1' }],
        humanReviewItems: [],
        lowBandwidthMode: true,
      },
      storage
    );
    expect(saved.ok).toBe(true);

    const loaded = loadPlannerState(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.state.selectedAuthorityId).toBe('IN-KA-BBMP');
    expect(loaded.state.lowBandwidthMode).toBe(true);
    expect(loaded.state.notes).toHaveLength(1);

    const cleared = clearPlannerState(storage);
    expect(cleared.ok).toBe(true);
    expect(loadPlannerState(storage).state.notes).toEqual([]);
  });

  it('blocks saving credentials or Aadhaar/PAN and handles corrupt JSON safely', () => {
    const blocked = savePlannerState(
      {
        notes: [{ noteId: 'n1', title: 'Bad note', body: 'Aadhaar 1234 5678 9012' }],
      },
      storage
    );
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/Blocked/i);

    storage.setItem(PROPERTY_TAX_PLANNER_STORAGE_KEY, '{not-valid-json');
    const corrupt = loadPlannerState(storage);
    expect(corrupt.ok).toBe(false);
    expect(corrupt.error).toMatch(/Could not read/i);
  });
});

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PLANNER_STORAGE_KEY,
  clearPlannerProgress,
  loadPlannerProgress,
  savePlannerProgress,
} from './noticeDeadlinePlannerStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

describe('noticeDeadlinePlannerStorage', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('never writes to storage unless explicit consent is granted', () => {
    const saved = savePlannerProgress(
      {
        consentGranted: false,
        scenarioSlug: 'municipal-stall-notice',
        stage: 'calculate',
      },
      storage
    );
    expect(saved).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('saves, loads, and clears progress when consent is granted', () => {
    const ok = savePlannerProgress(
      {
        consentGranted: true,
        scenarioSlug: 'municipal-stall-notice',
        stage: 'branch',
        interpretations: { 'interp-trigger-date': 'receipt-date' },
        branchChoices: ['confirm-in-writing'],
        checklistTicks: { 'chk-notice-copy': true },
        hintsUsed: 1,
      },
      storage
    );
    expect(ok).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith(PLANNER_STORAGE_KEY, expect.any(String));

    const loaded = loadPlannerProgress(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.scenarioSlug).toBe('municipal-stall-notice');
    expect(loaded.data.stage).toBe('branch');
    expect(loaded.data.hintsUsed).toBe(1);

    expect(clearPlannerProgress(storage)).toBe(true);
    expect(loadPlannerProgress(storage)).toEqual({ ok: true, data: null });
  });

  it('blocks prohibited sensitive data patterns via leak guard', () => {
    const blocked = savePlannerProgress(
      {
        consentGranted: true,
        scenarioSlug: 'municipal-stall-notice',
        calcInputs: {
          holidaysText: '5544 3322 1100',
        },
      },
      storage
    );
    expect(blocked).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('handles corrupted JSON and schema mismatches safely', () => {
    storage.setItem(PLANNER_STORAGE_KEY, '{corrupt-json');
    const corrupt = loadPlannerProgress(storage);
    expect(corrupt.ok).toBe(false);
    expect(corrupt.error).toContain('corrupted');

    storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify({ schemaVersion: 99, consentGranted: true }));
    const badVersion = loadPlannerProgress(storage);
    expect(badVersion.ok).toBe(false);
  });
});

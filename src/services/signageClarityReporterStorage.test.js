import { describe, expect, it } from 'vitest';
import {
  SIGNAGE_STORAGE_KEY,
  clearAllSignageReports,
  deleteSignageReport,
  loadSignageReports,
  saveSignageReports,
  upsertSignageReport,
} from './signageClarityReporterStorage.js';
import { createSignageReport } from './signageClarityReporterService.js';

function makeFakeStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    dump: () => store,
  };
}

describe('signageClarityReporterStorage (#3621)', () => {
  it('round-trips stored reports and deletes individual or all records', () => {
    const storage = makeFakeStorage();
    const r1 = createSignageReport(
      {
        buildingId: 'custom',
        customBuildingName: 'Zone 2 Municipal Office',
        floor: 'Ground Floor',
        counterOrZone: 'Enquiry Desk',
        issueType: 'missing',
        description: 'No directional signage from gate to enquiry desk.',
      },
      { idGenerator: () => 'SGN-AAA111' },
    );
    const r2 = createSignageReport(
      {
        buildingId: 'custom',
        customBuildingName: 'Zone 2 Municipal Office',
        floor: '1st Floor',
        counterOrZone: 'Counter 3',
        issueType: 'unreadable',
        description: 'Counter 3 board is faded and unreadable from corridor.',
      },
      { idGenerator: () => 'SGN-BBB222' },
    );

    const saved1 = upsertSignageReport(r1, [], storage);
    expect(saved1.ok).toBe(true);
    const saved2 = upsertSignageReport(r2, saved1.reports, storage);
    expect(saved2.ok).toBe(true);
    expect(loadSignageReports(storage).reports).toHaveLength(2);

    const afterDelete = deleteSignageReport('SGN-AAA111', saved2.reports, storage);
    expect(afterDelete.ok).toBe(true);
    expect(afterDelete.reports).toHaveLength(1);
    expect(afterDelete.reports[0].id).toBe('SGN-BBB222');

    const cleared = clearAllSignageReports(storage);
    expect(cleared.ok).toBe(true);
    expect(storage.getItem(SIGNAGE_STORAGE_KEY)).toBeNull();
    expect(loadSignageReports(storage).reports).toEqual([]);
  });

  it('preserves corrupt stored JSON and reports an error without overwriting data', () => {
    const storage = makeFakeStorage({ [SIGNAGE_STORAGE_KEY]: '{corrupt-json' });
    const result = loadSignageReports(storage);
    expect(result.ok).toBe(false);
    expect(result.reports).toEqual([]);
    expect(result.error).toContain('could not be read');
    expect(storage.getItem(SIGNAGE_STORAGE_KEY)).toBe('{corrupt-json');
  });

  it('blocks saving records containing personal or visitor case details', () => {
    const storage = makeFakeStorage();
    const res = saveSignageReports(
      [
        {
          id: 'SGN-BAD1',
          counterOrZone: 'Counter 2',
          description: 'Please check case SRV-123456 for user@example.com',
        },
      ],
      storage,
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Blocked save to protect privacy/i);
    expect(storage.getItem(SIGNAGE_STORAGE_KEY)).toBeNull();
  });

  it('handles blocked storage gracefully without throwing', () => {
    const failingStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const res = saveSignageReports([], failingStorage);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('this session only');
    expect(clearAllSignageReports(failingStorage).ok).toBe(false);
  });
});

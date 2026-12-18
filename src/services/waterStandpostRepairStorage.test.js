import { describe, it, expect, beforeEach, vi } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import { createStandpostReport, correctStandpostReport } from './waterStandpostRepairService.js';
import {
  STANDPOST_STORAGE_KEY,
  clearAllStandpostReports,
  deleteStandpostReportFromStorage,
  exportStandpostReportsJson,
  grantStandpostStorageConsent,
  hasStandpostStorageConsent,
  loadStandpostStorageEnvelope,
  upsertStandpostReportInStorage,
  withdrawStandpostStorageConsent,
} from './waterStandpostRepairStorage.js';

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
    clear: vi.fn(() => map.clear()),
  };
}

const NOW = new Date('2026-12-18T10:00:00.000Z');

function makeReport(overrides = {}) {
  return createStandpostReport(
    {
      jurisdictionId: 'delhi-djb',
      wardOrLocality: 'Ward 78, Karol Bagh',
      publicLandmark: 'Near Public Library Gate',
      assetType: 'public_standpost',
      issueType: 'leaking_standpost',
      accessibilityBarrier: 'none',
      observedAt: '2026-12-18T09:00:00.000Z',
      observationNotes: 'Continuous leak at standpost riser joint.',
      ...overrides,
    },
    { now: NOW, trackingCode: 'WSP-2026-STOR1' }
  );
}

describe('waterStandpostRepairStorage (#3604)', () => {
  let storage;

  beforeEach(() => {
    storage = makeMockStorage();
  });

  it('registers its key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[STANDPOST_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('does not write to storage before explicit user consent', () => {
    const report = makeReport();
    expect(hasStandpostStorageConsent(storage)).toBe(false);

    const res = upsertStandpostReportInStorage(report, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('persists, corrects, exports, and deletes individual reports once consent is granted', () => {
    const report = makeReport();
    const consentRes = grantStandpostStorageConsent([report], storage);
    expect(consentRes.saved).toBe(true);
    expect(hasStandpostStorageConsent(storage)).toBe(true);

    const loaded = loadStandpostStorageEnvelope(storage);
    expect(loaded.reports).toHaveLength(1);
    expect(loaded.reports[0].trackingCode).toBe('WSP-2026-STOR1');

    // Correct / update existing report
    const corrected = correctStandpostReport(report, { publicLandmark: 'Opposite Bus Stand Shelter' }, NOW);
    const updateRes = upsertStandpostReportInStorage(corrected, storage);
    expect(updateRes.saved).toBe(true);
    expect(loadStandpostStorageEnvelope(storage).reports[0].publicLandmark).toBe('Opposite Bus Stand Shelter');

    // Export JSON
    const exported = JSON.parse(exportStandpostReportsJson(loadStandpostStorageEnvelope(storage).reports));
    expect(exported.issueNumber).toBe(3604);
    expect(exported.collectsHouseholdConsumption).toBe(false);
    expect(exported.reports).toHaveLength(1);

    // Delete individual report
    const delRes = deleteStandpostReportFromStorage(report.id, storage);
    expect(delRes.deleted).toBe(true);
    expect(loadStandpostStorageEnvelope(storage).reports).toHaveLength(0);
  });

  it('blocks saving any tampered payload containing PII or household consumption data', () => {
    grantStandpostStorageConsent([], storage);
    const tampered = makeReport();
    tampered.observationNotes = 'Phone 9876543210 and meter reading 220';

    const res = upsertStandpostReportInStorage(tampered, storage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('PROHIBITED_DATA_BLOCKED');
  });

  it('wipes stored data and withdraws consent cleanly', () => {
    grantStandpostStorageConsent([makeReport()], storage);
    expect(hasStandpostStorageConsent(storage)).toBe(true);

    expect(withdrawStandpostStorageConsent(storage)).toBe(true);
    expect(hasStandpostStorageConsent(storage)).toBe(false);
    expect(loadStandpostStorageEnvelope(storage).reports).toEqual([]);

    expect(clearAllStandpostReports(storage)).toBe(true);
  });
});

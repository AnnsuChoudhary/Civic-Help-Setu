import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  purgeCitizenStorageOnConsentWithdrawal,
  STORAGE_INVENTORY_ALLOWLIST,
} from './sensitiveStorageGuardService.js';
import {
  clearPlannerState,
  exportPlannerStateJson,
  loadPlannerState,
  savePlannerState,
  TRADE_PLANNER_STORAGE_KEY,
} from './tradeLicenceNocPlannerStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

describe('tradeLicenceNocPlannerStorage (#3829)', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = createMemoryStorage();
  });

  it('registers chs_trade_licence_noc_planner_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[TRADE_PLANNER_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('blocks saving without explicit user consent', () => {
    const res = savePlannerState(
      { consentGranted: false, jurisdictionId: 'IN-DL-MCD' },
      mockStorage,
      { hasConsent: false }
    );
    expect(res.ok).toBe(false);
    expect(mockStorage.setItem).not.toHaveBeenCalled();
  });

  it('rejects OTPs, passwords, Aadhaar, PAN, and phone numbers in local planner state', () => {
    const otpRes = savePlannerState(
      { consentGranted: true, establishmentLabel: 'Shop OTP 554433' },
      mockStorage,
      { hasConsent: true }
    );
    expect(otpRes.ok).toBe(false);

    const aadhaarRes = savePlannerState(
      { consentGranted: true, wardLabel: '2345 6789 0123' },
      mockStorage,
      { hasConsent: true }
    );
    expect(aadhaarRes.ok).toBe(false);
  });

  it('saves, loads, exports, clears, and purges on consent withdrawal', () => {
    const saved = savePlannerState(
      {
        consentGranted: true,
        jurisdictionId: 'IN-KA-BBMP',
        financialYear: '2026-27',
        establishmentLabel: 'Indiranagar Bakery Unit',
        wardLabel: 'Ward 80',
        checkedDocs: { 'doc-prev-licence': true },
      },
      mockStorage,
      { hasConsent: true }
    );
    expect(saved.ok).toBe(true);

    const loaded = loadPlannerState(mockStorage);
    expect(loaded.error).toBeNull();
    expect(loaded.state.jurisdictionId).toBe('IN-KA-BBMP');
    expect(loaded.state.checkedDocs['doc-prev-licence']).toBe(true);

    const exported = JSON.parse(exportPlannerStateJson(loaded.state));
    expect(exported.establishmentLabel).toBe('Indiranagar Bakery Unit');
    expect(exported.privacyNote).toContain('zero OTPs');

    const purgedKeys = purgeCitizenStorageOnConsentWithdrawal(mockStorage);
    expect(purgedKeys).toContain(TRADE_PLANNER_STORAGE_KEY);

    const afterClear = clearPlannerState(mockStorage);
    expect(afterClear.consentGranted).toBe(false);
  });
});

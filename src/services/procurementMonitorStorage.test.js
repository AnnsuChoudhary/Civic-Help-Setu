import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PROCUREMENT_MONITOR_STORAGE_KEY,
  createEmptyMonitorStorageState,
  grantMonitorStorageConsent,
  loadMonitorStorageState,
  resetNoticeLocalNotes,
  revokeMonitorStorageConsentAndPurge,
  saveMonitorStorageState,
} from './procurementMonitorStorage.js';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: vi.fn((k) => map.get(k) || null),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
    clear: vi.fn(() => map.clear()),
  };
}

describe('procurementMonitorStorage (#3826)', () => {
  let mockStore;

  beforeEach(() => {
    mockStore = createMockStorage();
  });

  it('requires explicit consent before persisting local checklists or notes', () => {
    const empty = createEmptyMonitorStorageState(false);
    const blocked = saveMonitorStorageState(
      { ...empty, byNotice: { 'gem-2026-coldchain-9104': { privateNotes: 'Folder A' } } },
      mockStore
    );
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('consent_required');
    expect(mockStore.setItem).not.toHaveBeenCalled();
  });

  it('blocks saving credentials, Aadhaar, PAN, or bid pricing even when consent is granted', () => {
    const consented = grantMonitorStorageConsent(createEmptyMonitorStorageState(false), mockStore);
    expect(consented.ok).toBe(true);

    const sensitiveSave = saveMonitorStorageState(
      {
        ...consented.state,
        byNotice: {
          'gem-2026-coldchain-9104': {
            privateNotes: 'My PAN is ABCDE1234F and password=secret',
          },
        },
      },
      mockStore
    );
    expect(sensitiveSave.ok).toBe(false);
    expect(sensitiveSave.reason).toBe('sensitive_data_blocked');
  });

  it('saves, resets per notice, and purges completely on consent withdrawal', () => {
    const consented = grantMonitorStorageConsent(createEmptyMonitorStorageState(false), mockStore);
    const saved = saveMonitorStorageState(
      {
        ...consented.state,
        byNotice: {
          'gem-2026-coldchain-9104': {
            items: { 'chk-gem-udyam': { status: 'ready' } },
            privateNotes: 'Verified UDYAM NIC 2710 in binder.',
          },
        },
      },
      mockStore
    );
    expect(saved.ok).toBe(true);
    expect(loadMonitorStorageState(mockStore).state.byNotice['gem-2026-coldchain-9104']).toBeTruthy();

    const resetOne = resetNoticeLocalNotes(saved.state, 'gem-2026-coldchain-9104', mockStore);
    expect(resetOne.ok).toBe(true);
    expect(resetOne.state.byNotice['gem-2026-coldchain-9104']).toBeUndefined();

    const purged = revokeMonitorStorageConsentAndPurge(mockStore);
    expect(purged.consent).toBe(false);
    expect(mockStore.removeItem).toHaveBeenCalledWith(PROCUREMENT_MONITOR_STORAGE_KEY);
  });
});

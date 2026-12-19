import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  CREMATION_AUDIT_STORAGE_KEY,
  exportCremationAuditJson,
  grantCremationAuditConsent,
  loadCremationAuditEnvelope,
  saveCremationAuditEnvelope,
  withdrawCremationAuditConsent,
} from './cremationBookingFeeAuditStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('cremationBookingFeeAuditStorage (#3830)', () => {
  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[CREMATION_AUDIT_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('refuses writes until consent is granted and purges storage on consent withdrawal', () => {
    const storage = createMemoryStorage();
    const blocked = saveCremationAuditEnvelope(
      { consent: false, checkedDocIds: ['doc-chk-mccd'] },
      storage
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(CREMATION_AUDIT_STORAGE_KEY)).toBeNull();

    const granted = grantCremationAuditConsent(
      { checkedDocIds: ['doc-chk-mccd'], checkedReceiptIds: ['rec-chk-serial'] },
      storage
    );
    expect(granted.saved).toBe(true);
    const loaded = loadCremationAuditEnvelope(storage);
    expect(loaded.consent).toBe(true);
    expect(loaded.checkedDocIds).toEqual(['doc-chk-mccd']);

    const afterWithdraw = withdrawCremationAuditConsent(storage);
    expect(afterWithdraw.consent).toBe(false);
    expect(storage.getItem(CREMATION_AUDIT_STORAGE_KEY)).toBeNull();
  });

  it('strips/blocks sensitive PII from persisted reports and exports sanitized JSON', () => {
    const storage = createMemoryStorage();
    grantCremationAuditConsent(
      {
        userReports: [
          { reportId: 'r1', summary: 'Clean report without personal data' },
          { reportId: 'r2', summary: 'Bad Aadhaar 1234 5678 9012 leak' },
        ],
      },
      storage
    );
    const loaded = loadCremationAuditEnvelope(storage);
    expect(loaded.userReports).toHaveLength(1);
    expect(loaded.userReports[0].reportId).toBe('r1');

    const exported = JSON.parse(exportCremationAuditJson(loaded));
    expect(exported.privacyNotice).toContain('Zero PII');
    expect(exported.userReports).toHaveLength(1);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  SCHOLARSHIP_RECONCILIATION_STORAGE_KEY,
  clearScholarshipReconciliationState,
  createDefaultReconciliationState,
  exportScholarshipReconciliationState,
  readScholarshipReconciliationState,
  saveScholarshipReconciliationState,
} from './scholarshipReconciliationStorage.js';

describe('scholarshipReconciliationStorage (#3832)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[SCHOLARSHIP_RECONCILIATION_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('does not persist anything unless consentGranted is true', () => {
    const state = createDefaultReconciliationState();
    const res = saveScholarshipReconciliationState(state);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('consent_not_granted');
    expect(localStorage.getItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY)).toBeNull();
  });

  it('persists and reads sanitized progress when consent is granted', () => {
    const state = {
      ...createDefaultReconciliationState(),
      consentGranted: true,
      jurisdictionCode: 'IN-KA',
      schemeYear: '2026-27',
      completedChecklistIds: ['doc_otr_id', 'doc_bonafide'],
    };
    const res = saveScholarshipReconciliationState(state);
    expect(res.saved).toBe(true);

    const loaded = readScholarshipReconciliationState();
    expect(loaded.consentGranted).toBe(true);
    expect(loaded.jurisdictionCode).toBe('IN-KA');
    expect(loaded.completedChecklistIds).toEqual(['doc_otr_id', 'doc_bonafide']);
  });

  it('blocks saving or exporting forbidden PII/secrets and detects corrupted storage', () => {
    const piiState = {
      ...createDefaultReconciliationState(),
      consentGranted: true,
      chronology: [{ maskedRef: '1234 5678 9012', note: 'OTP: 123456' }],
    };
    expect(() => saveScholarshipReconciliationState(piiState)).toThrow(/Rejected/i);
    expect(() => exportScholarshipReconciliationState(piiState)).toThrow(/blocked/i);

    localStorage.setItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY, '{broken-json');
    expect(() => readScholarshipReconciliationState()).toThrow(/corrupted/i);
  });

  it('clears stored progress on consent withdrawal/reset', () => {
    saveScholarshipReconciliationState({
      ...createDefaultReconciliationState(),
      consentGranted: true,
    });
    expect(localStorage.getItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY)).toBeTruthy();

    clearScholarshipReconciliationState();
    expect(localStorage.getItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY)).toBeNull();
  });
});

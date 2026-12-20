// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  SERVICE_RELIABILITY_STORAGE_KEY,
  deleteAllQuestProgress,
  grantStorageConsent,
  hasStorageConsent,
  loadLevelProgress,
  readProgressEnvelope,
  resetLevelProgress,
  revokeConsentAndDeleteProgress,
  saveLevelProgress,
} from './serviceReliabilityStorage.js';
import { createInitialRunState } from './serviceReliabilityQuestService.js';

describe('serviceReliabilityStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[SERVICE_RELIABILITY_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('writes nothing until explicit consent is granted', () => {
    expect(hasStorageConsent()).toBe(false);
    const res = saveLevelProgress('foundation-browser-session', {
      ...createInitialRunState(),
      stageIndex: 1,
    });
    expect(res).toEqual({ saved: false, reason: 'CONSENT_REQUIRED' });
    expect(localStorage.getItem(SERVICE_RELIABILITY_STORAGE_KEY)).toBeNull();
  });

  it('persists and loads sanitized progress after consent, and blocks sensitive inputs', () => {
    expect(grantStorageConsent()).toBe(true);
    expect(hasStorageConsent()).toBe(true);

    const blocked = saveLevelProgress('foundation-browser-session', {
      ...createInitialRunState(),
      learnerNote: 'My OTP is 123456',
    });
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('SENSITIVE_DATA_BLOCKED');

    const saved = saveLevelProgress('foundation-browser-session', {
      ...createInitialRunState(),
      stageIndex: 2,
      inspectedClueIds: ['L1-C1', 'L1-C2'],
      selectedCategory: 'browser',
      learnerNote: 'Compare L1-C1 vs L1-C3',
    });
    expect(saved.saved).toBe(true);

    const loaded = loadLevelProgress('foundation-browser-session');
    expect(loaded.stageIndex).toBe(2);
    expect(loaded.selectedCategory).toBe('browser');
    expect(loaded.inspectedClueIds).toEqual(['L1-C1', 'L1-C2']);
  });

  it('migrates legacy v0.9.0 stored envelopes safely and survives corrupt JSON', () => {
    localStorage.setItem(
      SERVICE_RELIABILITY_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: '0.9.0',
        consentGranted: true,
        scenarios: {
          'connectivity-network-drop': { stageIndex: 3, selectedCategory: 'network' },
        },
      })
    );

    const read = readProgressEnvelope();
    expect(read.ok).toBe(true);
    expect(read.migrated).toBe(true);
    expect(loadLevelProgress('connectivity-network-drop').stageIndex).toBe(3);

    localStorage.setItem(SERVICE_RELIABILITY_STORAGE_KEY, '{corrupt-json');
    const corruptRead = readProgressEnvelope();
    expect(corruptRead.ok).toBe(false);
    expect(corruptRead.envelope.consent).toBe(false);
  });

  it('supports per-level reset, delete-all, and full consent revocation purge', () => {
    grantStorageConsent();
    saveLevelProgress('foundation-browser-session', { ...createInitialRunState(), stageIndex: 1 });
    saveLevelProgress('connectivity-network-drop', { ...createInitialRunState(), stageIndex: 2 });

    expect(resetLevelProgress('foundation-browser-session')).toBe(true);
    expect(loadLevelProgress('foundation-browser-session')).toBeNull();
    expect(loadLevelProgress('connectivity-network-drop').stageIndex).toBe(2);

    expect(deleteAllQuestProgress(localStorage, true)).toBe(true);
    expect(hasStorageConsent()).toBe(true);
    expect(loadLevelProgress('connectivity-network-drop')).toBeNull();

    expect(revokeConsentAndDeleteProgress()).toBe(true);
    expect(hasStorageConsent()).toBe(false);
    expect(localStorage.getItem(SERVICE_RELIABILITY_STORAGE_KEY)).toBeNull();
  });
});

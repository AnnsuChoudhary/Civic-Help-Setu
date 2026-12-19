// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  MEETING_MINUTES_STORAGE_KEY,
  deleteAllProgress,
  grantStorageConsent,
  hasStorageConsent,
  loadLevelProgress,
  readProgressEnvelope,
  resetLevelProgress,
  revokeConsentAndDeleteProgress,
  saveLevelProgress,
} from './meetingMinutesStorage.js';
import { createInitialRunState } from './meetingMinutesGameService.js';

describe('meetingMinutesStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers its storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[MEETING_MINUTES_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('never writes to localStorage before explicit consent and blocks sensitive patterns', () => {
    const run = { ...createInitialRunState(), stageIndex: 1 };
    expect(hasStorageConsent()).toBe(false);
    expect(saveLevelProgress('ward-water-drain-meeting', run).reason).toBe('CONSENT_REQUIRED');
    expect(localStorage.getItem(MEETING_MINUTES_STORAGE_KEY)).toBeNull();

    expect(grantStorageConsent()).toBe(true);
    expect(hasStorageConsent()).toBe(true);

    const sensitiveSave = saveLevelProgress('ward-water-drain-meeting', {
      ...run,
      learnerNote: 'Aadhaar 1234 5678 9012',
    });
    expect(sensitiveSave.saved).toBe(false);
    expect(sensitiveSave.reason).toBe('SENSITIVE_DATA_BLOCKED');

    const okSave = saveLevelProgress('ward-water-drain-meeting', {
      ...run,
      learnerNote: 'Check RES-01/B against ATR-01',
    });
    expect(okSave.saved).toBe(true);
    expect(loadLevelProgress('ward-water-drain-meeting')?.stageIndex).toBe(1);
  });

  it('supports per-level reset, delete-all, consent revocation purge, and legacy migration', () => {
    localStorage.setItem(
      MEETING_MINUTES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: '0.9.0',
        consentGranted: true,
        scenarios: {
          'ward-water-drain-meeting': { stageIndex: 3, completed: true, lastScore: 95 },
          'gram-sabha-quorum-adjournment': { stageIndex: 1, completed: false },
        },
      })
    );

    const migrated = readProgressEnvelope();
    expect(migrated.ok).toBe(true);
    expect(migrated.migrated).toBe(true);
    expect(loadLevelProgress('ward-water-drain-meeting')?.lastScore).toBe(95);

    expect(resetLevelProgress('ward-water-drain-meeting')).toBe(true);
    expect(loadLevelProgress('ward-water-drain-meeting')).toBeNull();
    expect(loadLevelProgress('gram-sabha-quorum-adjournment')?.stageIndex).toBe(1);

    expect(deleteAllProgress(localStorage, true)).toBe(true);
    expect(hasStorageConsent()).toBe(true);
    expect(loadLevelProgress('gram-sabha-quorum-adjournment')).toBeNull();

    expect(revokeConsentAndDeleteProgress()).toBe(true);
    expect(hasStorageConsent()).toBe(false);
    expect(localStorage.getItem(MEETING_MINUTES_STORAGE_KEY)).toBeNull();
  });
});

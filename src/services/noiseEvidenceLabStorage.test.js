import { describe, it, expect, beforeEach, vi } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import { NOISE_EVIDENCE_LAB_SCENARIOS } from '../data/noiseEvidenceLabScenarios/index.js';
import {
  NOISE_EVIDENCE_LAB_STORAGE_KEY,
  STORAGE_ENVELOPE_VERSION,
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  migrateStorageEnvelope,
  readGameStorageEnvelope,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from './noiseEvidenceLabStorage.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

describe('noiseEvidenceLabStorage consent, guardrails & data versioning', () => {
  let mockStorage;
  const level1 = NOISE_EVIDENCE_LAB_SCENARIOS[0];

  beforeEach(() => {
    mockStorage = makeMockStorage();
  });

  it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[NOISE_EVIDENCE_LAB_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('never writes to storage before explicit consent is granted', () => {
    expect(hasStorageConsent(mockStorage)).toBe(false);
    const res = saveScenarioProgress(level1, { stageIndex: 1 }, mockStorage);
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('CONSENT_REQUIRED');
    expect(mockStorage.setItem).not.toHaveBeenCalled();
  });

  it('persists, loads, resets single scenario, and revokes/deletes all progress', () => {
    expect(grantStorageConsent(mockStorage)).toBe(true);
    expect(hasStorageConsent(mockStorage)).toBe(true);

    const saved = saveScenarioProgress(
      level1,
      {
        stageIndex: 2,
        selectedZoneKey: 'RESIDENTIAL_AREA',
        rationaleText: 'Indoor observation logged cleanly.',
      },
      mockStorage
    );
    expect(saved.saved).toBe(true);

    const loaded = loadScenarioProgress(level1, mockStorage);
    expect(loaded.stageIndex).toBe(2);
    expect(loaded.selectedZoneKey).toBe('RESIDENTIAL_AREA');

    expect(resetScenarioProgress(level1.id, mockStorage)).toBe(true);
    expect(loadScenarioProgress(level1, mockStorage)).toBeNull();
    expect(hasStorageConsent(mockStorage)).toBe(true);

    expect(revokeConsentAndDeleteProgress(mockStorage)).toBe(true);
    expect(hasStorageConsent(mockStorage)).toBe(false);
  });

  it('blocks saving notes containing Aadhaar, OTP, password, or UPI patterns', () => {
    grantStorageConsent(mockStorage);
    const blocked = saveScenarioProgress(
      level1,
      {
        stageIndex: 3,
        rationaleText: 'Call me with otp: 123456 or Aadhaar 9988 7766 5544',
      },
      mockStorage
    );
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('SENSITIVE_DATA_BLOCKED');
  });

  it('migrates v1 storage envelopes to v2 cleanly when reading saved progress', () => {
    const v1Envelope = {
      envelopeVersion: 1,
      consent: true,
      updatedAt: '2026-06-01T10:00:00.000Z',
      scenarios: {
        [level1.id]: {
          stageIndex: 1,
          logClassifications: { 'l1-log-window': 'lawful_safe_log' },
        },
      },
    };
    mockStorage.setItem(NOISE_EVIDENCE_LAB_STORAGE_KEY, JSON.stringify(v1Envelope));

    const migratedEnv = readGameStorageEnvelope(mockStorage);
    expect(migratedEnv.envelopeVersion).toBe(STORAGE_ENVELOPE_VERSION);
    expect(migratedEnv.migratedFromEnvelopeVersion).toBe(1);

    const loaded = loadScenarioProgress(level1, mockStorage);
    expect(loaded.stageIndex).toBe(1);
    expect(loaded.logClassifications['l1-log-window']).toBe('lawful_safe_log');
    expect(migrateStorageEnvelope({ consent: false }).consent).toBe(false);
  });
});

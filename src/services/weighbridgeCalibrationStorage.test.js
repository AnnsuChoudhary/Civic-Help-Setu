import { describe, it, expect } from 'vitest';
import {
  WEIGHBRIDGE_CALIBRATION_STORAGE_KEY,
  clearWeighbridgeState,
  createDefaultWeighbridgeState,
  loadWeighbridgeState,
  rollbackStoredWeighbridgeState,
  saveWeighbridgeState,
} from './weighbridgeCalibrationStorage.js';
import { SCHEMA_VERSION } from './weighbridgeCalibrationService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('weighbridgeCalibrationStorage (#4349)', () => {
  it('enforces consent gating and isolates drafts across user accounts', () => {
    const storage = createMemoryStorage();
    const stateA = createDefaultWeighbridgeState();
    stateA.intake.districtOrMarket = 'Market A Yard';

    // Without consent -> blocked
    expect(saveWeighbridgeState(stateA, { storage, actorId: 'user_A' })).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // With consent -> isolated to user_A
    stateA.consentGranted = true;
    expect(saveWeighbridgeState(stateA, { storage, actorId: 'user_A' }).ok).toBe(true);

    const loadedA = loadWeighbridgeState({ storage, actorId: 'user_A' });
    const loadedB = loadWeighbridgeState({ storage, actorId: 'user_B' });
    const loadedGuest = loadWeighbridgeState({ storage, actorId: null });

    expect(loadedA.intake.districtOrMarket).toBe('Market A Yard');
    expect(loadedB.intake.districtOrMarket).toBe('');
    expect(loadedGuest.intake.districtOrMarket).toBe('');

    // Clearing user_A preserves user_B if present
    const stateB = createDefaultWeighbridgeState();
    stateB.consentGranted = true;
    stateB.intake.districtOrMarket = 'Market B Yard';
    saveWeighbridgeState(stateB, { storage, actorId: 'user_B' });

    clearWeighbridgeState({ storage, actorId: 'user_A' });
    expect(loadWeighbridgeState({ storage, actorId: 'user_A' }).intake.districtOrMarket).toBe('');
    expect(loadWeighbridgeState({ storage, actorId: 'user_B' }).intake.districtOrMarket).toBe('Market B Yard');
  });

  it('rejects PII and raw binary base64 payloads via LeakGuard', () => {
    const storage = createMemoryStorage();
    const piiState = createDefaultWeighbridgeState();
    piiState.consentGranted = true;
    piiState.intake.observationNotes = 'Call me on 9876543210 or Aadhaar 1234 5678 9012';
    expect(saveWeighbridgeState(piiState, { storage, actorId: 'user_A' })).toEqual({
      ok: false,
      reason: 'forbidden_pii',
    });

    const rawPdfState = createDefaultWeighbridgeState();
    rawPdfState.consentGranted = true;
    rawPdfState.intake.observationNotes = `data:application/pdf;base64,${'A'.repeat(140)}`;
    expect(saveWeighbridgeState(rawPdfState, { storage, actorId: 'user_A' })).toEqual({
      ok: false,
      reason: 'guard_rejected',
    });
  });

  it('migrates legacy unscoped storage and supports rollback', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      WEIGHBRIDGE_CALIBRATION_STORAGE_KEY,
      JSON.stringify({
        instrumentSetting: 'public_weighbridge',
        facilityLocation: 'Legacy Highway Weighbridge',
        observationDate: '2026-12-01',
        observationDetails: 'Tare weight omitted on slip.',
      })
    );
    const loaded = loadWeighbridgeState({ storage, actorId: null });
    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.intake.districtOrMarket).toBe('Legacy Highway Weighbridge');

    const rb = rollbackStoredWeighbridgeState({ storage, actorId: null });
    expect(rb.ok).toBe(true);
    expect(rb.payload.districtOrMarket).toBe('Legacy Highway Weighbridge');
  });
});

import { describe, it, expect, vi } from 'vitest';
import {
  EMERGENCY_RELAY_STORAGE_KEY,
  EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION,
  clearRelayProgress,
  loadRelayProgress,
  sanitizeRelayProgress,
  saveRelayProgress,
} from './emergencyRelayStorage.js';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

describe('emergencyRelayStorage', () => {
  it('never writes to storage without explicit consent', () => {
    const storage = makeMemoryStorage();
    const ok = saveRelayProgress(
      {
        consentGranted: false,
        scenarioSlug: 'kamla-nagar-monsoon-flash-flood',
        stage: 'channels',
      },
      storage
    );
    expect(ok).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('saves sanitized progress when consent is granted and strips sensitive patterns', () => {
    const storage = makeMemoryStorage();
    const ok = saveRelayProgress(
      {
        consentGranted: true,
        scenarioSlug: 'kamla-nagar-monsoon-flash-flood',
        stage: 'branching',
        triageAnswers: { a: 'verified_official' },
        channelPlan: {
          selectedChannels: ['sms', 'invalid_channel', 'signage'],
          languageChoices: { sms: 'en-hi-bn' },
          accessibilityChoices: { sms: 'sms-short-plain' },
          timingId: 'verify_then_stagger',
        },
        reflectionNote: 'My Aadhaar 5544 3322 1100 and OTP 123456',
      },
      storage
    );
    expect(ok).toBe(true);
    expect(storage.setItem).toHaveBeenCalledTimes(1);

    const loaded = loadRelayProgress(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.scenarioSlug).toBe('kamla-nagar-monsoon-flash-flood');
    expect(loaded.data.channelPlan.selectedChannels).toEqual(['sms', 'signage']);
    expect(loaded.data.reflectionNote).toBe('');
  });

  it('ignores stored records when consentGranted is false and flags corrupted payloads', () => {
    const unconsented = makeMemoryStorage({
      [EMERGENCY_RELAY_STORAGE_KEY]: JSON.stringify({
        schemaVersion: EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION,
        consentGranted: false,
        scenarioSlug: 'kamla-nagar-monsoon-flash-flood',
      }),
    });
    expect(loadRelayProgress(unconsented)).toEqual({ ok: true, data: null });

    const corrupted = makeMemoryStorage({
      [EMERGENCY_RELAY_STORAGE_KEY]: '{not-valid-json',
    });
    const resCorrupted = loadRelayProgress(corrupted);
    expect(resCorrupted.ok).toBe(false);
    expect(resCorrupted.error).toContain('corrupted');

    const badSchema = makeMemoryStorage({
      [EMERGENCY_RELAY_STORAGE_KEY]: JSON.stringify({ schemaVersion: 99, consentGranted: true }),
    });
    expect(loadRelayProgress(badSchema).ok).toBe(false);
  });

  it('deletes saved progress cleanly on clearRelayProgress', () => {
    const storage = makeMemoryStorage({
      [EMERGENCY_RELAY_STORAGE_KEY]: JSON.stringify({
        schemaVersion: EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION,
        consentGranted: true,
        scenarioSlug: 'kamla-nagar-monsoon-flash-flood',
      }),
    });
    expect(clearRelayProgress(storage)).toBe(true);
    expect(storage.removeItem).toHaveBeenCalledWith(EMERGENCY_RELAY_STORAGE_KEY);
    expect(loadRelayProgress(storage)).toEqual({ ok: true, data: null });

    const safe = sanitizeRelayProgress({ stage: 'invalid_stage', reflectionNote: 'Clean note' });
    expect(safe.stage).toBe('triage');
    expect(safe.reflectionNote).toBe('Clean note');
  });
});

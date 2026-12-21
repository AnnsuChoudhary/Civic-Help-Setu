import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearRecentServices,
  MAX_RECENT_SERVICES,
  readRecentServices,
  recordRecentService,
  RECENT_SERVICES_KEY,
} from './recentServicesService';

function installStorage() {
  const data = new Map();
  const storage = {
    getItem: (key) => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
  vi.stubGlobal('window', { localStorage: storage });
  return storage;
}

afterEach(() => vi.unstubAllGlobals());

describe('privacy-safe recent services', () => {
  it('stores only a service id and timestamp, and moves repeated visits to the top', () => {
    const storage = installStorage();
    expect(recordRecentService('passport', 100).ok).toBe(true);
    expect(recordRecentService('ration-card', 200).ok).toBe(true);
    expect(recordRecentService('passport', 300).ok).toBe(true);
    expect(readRecentServices()).toEqual([
      { id: 'passport', viewedAt: 300 },
      { id: 'ration-card', viewedAt: 200 },
    ]);
    expect(storage.getItem(RECENT_SERVICES_KEY)).not.toContain('search');
    expect(storage.getItem(RECENT_SERVICES_KEY)).not.toContain('email');
  });

  it('keeps the list bounded and de-duplicates malformed legacy records', () => {
    installStorage();
    for (let index = 0; index < MAX_RECENT_SERVICES + 3; index += 1) {
      recordRecentService(`service-${index}`, index + 1);
    }
    expect(readRecentServices()).toHaveLength(MAX_RECENT_SERVICES);
    expect(readRecentServices()[0].id).toBe('service-10');
  });

  it('handles malformed storage and invalid inputs without throwing', () => {
    const storage = installStorage();
    storage.setItem(RECENT_SERVICES_KEY, '{broken');
    expect(readRecentServices()).toEqual([]);
    expect(recordRecentService('', 100)).toEqual({ ok: false, reason: 'invalid_id' });
    expect(recordRecentService('valid', Number.NaN)).toEqual({ ok: false, reason: 'invalid_timestamp' });
  });

  it('clears history and reports storage being unavailable', () => {
    const storage = installStorage();
    recordRecentService('passport', 100);
    expect(clearRecentServices()).toBe(true);
    expect(readRecentServices()).toEqual([]);
    vi.stubGlobal('window', { get localStorage() { throw new Error('blocked'); } });
    expect(recordRecentService('passport', 200)).toEqual({ ok: false, reason: 'storage_unavailable' });
    expect(clearRecentServices()).toBe(false);
  });
});

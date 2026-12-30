import { beforeEach, describe, expect, it } from 'vitest';
import {
  redactSensitiveText,
  safeHttpsUrl,
  sanitizeMaskedReference,
  sanitizeTrackerEntry,
} from './privacy.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  resetMemoryFallbackForTests,
  saveWorkspaceState,
} from './storage.js';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';

describe('interStateSpecialMarriage privacy & schema invariants (#6929)', () => {
  beforeEach(() => {
    resetMemoryFallbackForTests();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it('allows only credential-free HTTPS URLs on allowlisted government domains', () => {
    expect(safeHttpsUrl('https://www.indiacode.nic.in/handle/123')).toBe(
      'https://www.indiacode.nic.in/handle/123',
    );
    expect(safeHttpsUrl('http://services.india.gov.in/')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl('https://user:pass@services.india.gov.in/')).toBeNull();
    expect(safeHttpsUrl('https://services.india.gov.in.evil.example/')).toBeNull();
    expect(safeHttpsUrl('not-a-url')).toBeNull();
  });

  it('redacts common Indian personal identifiers from free-text notes', () => {
    const sample =
      'Aadhaar 2345 6789 0123 PAN ABCDE1234F EPIC XYZ1234567 Passport K1234567 Phone +91 9876543210 Email user@test.org DOB 12/05/1995 PIN 560001 Spouse: Ravi Kumar https://u:p@example.com';
    const result = redactSensitiveText(sample);

    expect(result.text).not.toContain('2345 6789 0123');
    expect(result.text).not.toContain('ABCDE1234F');
    expect(result.text).not.toContain('XYZ1234567');
    expect(result.text).not.toContain('K1234567');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('user@test.org');
    expect(result.text).not.toContain('12/05/1995');
    expect(result.text).not.toContain('560001');
    expect(result.text).not.toContain('Ravi Kumar');
    expect(result.text).not.toContain('u:p@');
    expect(result.redactedKinds.length).toBeGreaterThanOrEqual(7);
  });

  it('masks sensitive values pasted into reference code field', () => {
    const masked = sanitizeMaskedReference('9876543210');
    expect(masked.wasMasked).toBe(true);
    expect(masked.reference).not.toContain('9876543210');

    const clean = sanitizeMaskedReference('SMA-MH-2026/104');
    expect(clean.wasMasked).toBe(false);
    expect(clean.reference).toBe('SMA-MH-2026/104');
  });

  it('enforces full metadata and allowlisted HTTPS URLs across every catalog source', () => {
    for (const src of OFFICIAL_SOURCES) {
      expect(src.id).toBeTruthy();
      expect(src.authority).toBeTruthy();
      expect(src.geography).toBeTruthy();
      expect(src.ruleVersion).toBeTruthy();
      expect(src.fallbackChannel).toBeTruthy();
      expect(safeHttpsUrl(src.sourceUrl)).not.toBeNull();
    }

    const sourceIds = new Set(OFFICIAL_SOURCES.map((s) => s.id));
    for (const state of STATE_PROFILES) {
      expect(state.code).toBeTruthy();
      expect(state.ruleVersion).toBeTruthy();
      expect(state.offlineFallback).toBeTruthy();
      for (const id of state.primarySourceIds) {
        expect(sourceIds.has(id)).toBe(true);
      }
    }
  });

  it('persists, re-sanitizes, falls back safely to memory, and clears storage cleanly', () => {
    const entry = sanitizeTrackerEntry({
      maskedRef: 'SMA-KA-99',
      label: 'Notice verification',
      notes: 'Call 9123456789',
    });

    const saved = saveWorkspaceState({
      checkedDocs: ['doc-age-proof', 'bad!!id'],
      entries: [entry],
    });
    expect(saved.state.checkedDocs).toEqual(['doc-age-proof']);
    expect(saved.state.entries[0].notes).not.toContain('9123456789');

    const loaded = loadWorkspaceState();
    expect(loaded.state.entries).toHaveLength(1);
    expect(loaded.state.entries[0].transmitted).toBe(false);

    const cleared = clearWorkspaceState();
    expect(cleared.state.entries).toHaveLength(0);
    expect(cleared.state.checkedDocs).toHaveLength(0);
  });
});

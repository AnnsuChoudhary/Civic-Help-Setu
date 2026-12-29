import { afterEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactResidentNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
  sanitizeFollowUpForStorage,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCorrectionDraft,
  validateFollowUpEntry,
  validateOfficialSource,
} from './schema.js';
import { clearNavigatorState, loadNavigatorState, saveNavigatorState } from './storage.js';

describe('schema validation & catalog integrity', () => {
  it('validates every official source record in catalog.js', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(20);
    for (const src of OFFICIAL_SOURCES) {
      const result = validateOfficialSource(src);
      expect(result.errors, `Source ${src.id} failed validation`).toEqual([]);
      expect(result.valid).toBe(true);
    }
  });

  it('strictly rejects impossible ISO calendar dates', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates follow-up entries and correction drafts', () => {
    expect(
      validateFollowUpEntry({
        shortLabel: 'ab',
        stateId: 'delhi',
        tenancySituation: 'tenant_no_noc',
        stage: 'preparing_documents',
        noSensitiveDataConfirmed: false,
      }).valid
    ).toBe(false);

    expect(
      validateFollowUpEntry({
        shortLabel: 'Sub-division inquiry',
        stateId: 'delhi',
        tenancySituation: 'tenant_no_noc',
        stage: 'preparing_documents',
        submittedDate: '2026-12-10',
        nextFollowUpDate: '2026-12-20',
        noSensitiveDataConfirmed: true,
      }).valid
    ).toBe(true);

    expect(
      validateCorrectionDraft({
        issueType: 'broken_official_link',
        officialUrl: 'http://insecure.example.com',
        note: 'Link is broken on official regulator page.',
      }).valid
    ).toBe(false);
  });
});

describe('privacy redaction, safe URLs & CSV escaping', () => {
  it('redacts personal identifiers, utility account IDs, OTPs, addresses, and markup', () => {
    const raw =
      '<script>alert(1)</script> Reach me at 9876543210, test@example.org, Aadhaar 2345 6789 0123, PAN ABCDE1234F, OTP: 482910, CA No: 1500982341, UPI raju@oksbi, IFSC SBIN0001234, Flat 4B, ref CGRF-2026-0091';
    const cleaned = redactResidentNote(raw);
    expect(cleaned).not.toContain('<script>');
    expect(cleaned).not.toContain('9876543210');
    expect(cleaned).not.toContain('test@example.org');
    expect(cleaned).not.toContain('2345 6789 0123');
    expect(cleaned).not.toContain('ABCDE1234F');
    expect(cleaned).not.toContain('482910');
    expect(cleaned).not.toContain('1500982341');
    expect(cleaned).not.toContain('raju@oksbi');
    expect(cleaned).not.toContain('SBIN0001234');
    expect(cleaned).not.toContain('Flat 4B');
    expect(cleaned).not.toContain('CGRF-2026-0091');

    const detected = detectSensitivePatterns(raw);
    expect(detected.length).toBeGreaterThanOrEqual(4);
  });

  it('enforces HTTPS-only URLs and strips query strings for sharing', () => {
    expect(safeHttpsUrl('https://www.derc.gov.in/path')).toBe('https://www.derc.gov.in/path');
    expect(safeHttpsUrl('http://www.derc.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('https://user:pass@example.com/')).toBe('');
    expect(safeShareableHttpsUrl('https://www.derc.gov.in/code?token=abc#top')).toBe(
      'https://www.derc.gov.in/code'
    );
  });

  it('neutralizes CSV formula prefixes and quotes embedded quotes', () => {
    expect(escapeCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(escapeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(escapeCsvCell('He said "hi"')).toBe('"He said ""hi"""');
  });

  it('sanitizes follow-up records before local storage', () => {
    const sanitized = sanitizeFollowUpForStorage({
      id: 'x1',
      shortLabel: 'Call 9876543210 desk',
      notes: 'Meter No 123456789012',
      stateId: 'delhi',
      tenancySituation: 'tenant_no_noc',
      stage: 'preparing_documents',
      noSensitiveDataConfirmed: true,
    });
    expect(sanitized.shortLabel).not.toContain('9876543210');
    expect(sanitized.notes).not.toContain('123456789012');
    expect(sanitized.dataKind).toBe('local_draft_unverified');
  });
});

describe('storage fallback and round-trip', () => {
  afterEach(() => {
    clearNavigatorState();
  });

  it('saves and loads redacted state cleanly even without window.localStorage', () => {
    const saveRes = saveNavigatorState({
      stateId: 'tamil_nadu',
      tenancySituation: 'tenant_no_noc',
      areaType: 'municipal',
      checkedSafetyIds: ['safe-no-hooking'],
      followUpEntries: [
        {
          id: 'e1',
          shortLabel: 'Office check',
          stateId: 'tamil_nadu',
          tenancySituation: 'tenant_no_noc',
          stage: 'preparing_documents',
          notes: 'Phone 9876543210',
          noSensitiveDataConfirmed: true,
        },
      ],
    });
    expect(saveRes.backend).toBe('memory');
    const loaded = loadNavigatorState();
    expect(loaded.stateId).toBe('tamil_nadu');
    expect(loaded.checkedSafetyIds).toEqual(['safe-no-hooking']);
    expect(loaded.followUpEntries[0].notes).not.toContain('9876543210');
  });
});

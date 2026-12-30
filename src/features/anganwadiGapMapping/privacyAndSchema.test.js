// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildSanitizedCsvExport,
  buildSanitizedJsonExport,
  redactSensitiveText,
  sanitizeCsvCell,
  sanitizeGapEntry,
} from './privacy.js';
import {
  evaluateFreshness,
  isSafeOfficialUrl,
  validateGapEntry,
} from './schema.js';
import {
  STORAGE_KEY,
  clearMappingState,
  loadMappingState,
  resetMemoryStoreForTests,
  saveMappingState,
} from './storage.js';

afterEach(() => {
  window.localStorage.clear();
  resetMemoryStoreForTests();
});

describe('privacy minimization, redaction, schema & storage', () => {
  it('redacts Aadhaar, mobile, email, PAN, IFSC, ration ID, bank account, DOB, child name, and precise GPS', () => {
    const sample =
      'Aadhaar 2345 6789 0123 phone +91 9876543210 email parent@example.org PAN ABCDE1234F IFSC SBIN0001234 ration card RC1234567 account 123456789012 DOB 12/05/2023 child name: Meera Nair at 19.076090, 72.877426';
    const res = redactSensitiveText(sample);
    expect(res.hadSensitiveData).toBe(true);
    expect(res.text).not.toContain('2345 6789 0123');
    expect(res.text).not.toContain('9876543210');
    expect(res.text).not.toContain('parent@example.org');
    expect(res.text).not.toContain('ABCDE1234F');
    expect(res.text).not.toContain('SBIN0001234');
    expect(res.text).not.toContain('RC1234567');
    expect(res.text).not.toContain('123456789012');
    expect(res.text).not.toContain('12/05/2023');
    expect(res.text).not.toContain('Meera Nair');
    expect(res.text).not.toContain('19.076090');
    expect(res.text).toContain('19.08, 72.88 (~1km approx)');
  });

  it('guards CSV exports against formula injection and redacts PII', () => {
    expect(sanitizeCsvCell('=HYPERLINK("http://evil.test")')).toMatch(/^"'=/);
    const csv = buildSanitizedCsvExport([
      {
        id: 'g1',
        title: '+SUM(A1:A2)',
        centreLabel: 'AWC-01',
        notes: 'Contact 9876543210',
      },
    ]);
    expect(csv).toContain("'+SUM(A1:A2)");
    expect(csv).toContain('[REDACTED-PHONE]');
    expect(csv).not.toContain('9876543210');
  });

  it('produces sanitized JSON exports with explicit non-upload notice', () => {
    const raw = buildSanitizedJsonExport({
      schemaVersion: '1.0.0',
      entries: [
        {
          id: 'e1',
          title: 'Broken fan',
          centreLabel: 'AWC-22',
          notes: 'email: secret@example.com',
        },
      ],
      correctionDrafts: [
        {
          id: 'c1',
          sourceId: 'state-dl',
          issueType: 'outdated_source',
          summary: 'Call 9123456789 for update',
        },
      ],
    });
    const parsed = JSON.parse(raw);
    expect(parsed.notice).toContain('does not upload');
    expect(parsed.privacyMinimization.childPiiAllowed).toBe(false);
    expect(parsed.entries[0].notes).not.toContain('secret@example.com');
    expect(parsed.correctionDrafts[0].summary).not.toContain('9123456789');
  });

  it('accepts only credential-free https URLs', () => {
    expect(isSafeOfficialUrl('https://wcd.gov.in/')).toBe(true);
    expect(isSafeOfficialUrl('http://wcd.gov.in/')).toBe(false);
    expect(isSafeOfficialUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeOfficialUrl('https://user:pass@wcd.gov.in/')).toBe(false);
    expect(isSafeOfficialUrl('')).toBe(false);
  });

  it('evaluates freshness across fresh, aging, stale, and invalid dates', () => {
    expect(evaluateFreshness('2026-12-01', '2026-12-30').level).toBe('fresh');
    expect(evaluateFreshness('2026-08-01', '2026-12-30').level).toBe('aging');
    expect(evaluateFreshness('2026-01-01', '2026-12-30').level).toBe('stale');
    expect(evaluateFreshness('2027-02-01', '2026-12-30').level).toBe('unavailable');
    expect(evaluateFreshness(null, '2026-12-30').level).toBe('unavailable');
  });

  it('validates gap entries and requires privacy exclusion confirmation', () => {
    const bad = validateGapEntry({
      title: 'No',
      centreLabel: '',
      domain: 'infrastructure',
      categoryId: 'drinking_water',
      severity: 'high',
      status: 'observed',
      dataQuality: 'verified',
      localBodyType: 'gram_panchayat',
      observationDate: 'not-a-date',
      photoSafetyConfirmed: false,
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.title).toBeTruthy();
    expect(bad.errors.centreLabel).toBeTruthy();
    expect(bad.errors.observationDate).toBeTruthy();
    expect(bad.errors.photoSafetyConfirmed).toBeTruthy();

    const sanitized = sanitizeGapEntry({
      id: 'entry-1',
      title: 'Tap dry',
      centreLabel: 'AWC-5',
      notes: 'Phone 9876543210',
      photoSafetyConfirmed: true,
    });
    expect(sanitized.hadSensitiveData).toBe(true);
    expect(sanitized.entry.redactionCount).toBe(1);
  });

  it('keeps state in memory when consent is false and persists/wipes when consent is true', () => {
    saveMappingState({
      schemaVersion: '1.0.0',
      storageConsent: false,
      checkedDocs: ['awc-identifiers'],
      entries: [],
    });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    saveMappingState({
      schemaVersion: '1.0.0',
      storageConsent: true,
      checkedDocs: ['awc-identifiers'],
      entries: [
        {
          id: 'g1',
          title: 'Leakage near kitchen',
          centreLabel: 'AWC-12',
          notes: '9876543210',
          photoSafetyConfirmed: true,
        },
      ],
    });
    const rawSaved = window.localStorage.getItem(STORAGE_KEY);
    expect(rawSaved).toBeTruthy();
    expect(rawSaved).not.toContain('9876543210');

    const loaded = loadMappingState();
    expect(loaded.mode).toBe('localStorage');
    expect(loaded.state.entries).toHaveLength(1);

    clearMappingState();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(loadMappingState().state.entries).toHaveLength(0);
  });
});

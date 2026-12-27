import { describe, it, expect, beforeEach } from 'vitest';
import { OFFICIAL_SOURCES, SHELTERS } from './catalog.js';
import {
  detectSensitiveRedactions,
  maskReferenceId,
  redactUserText,
  safeOfficialUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCorrectionDraft,
  validateDirectoryDataset,
} from './schema.js';
import {
  clearCorrectionDrafts,
  deleteCorrectionDraft,
  loadCorrectionDrafts,
  saveCorrectionDraft,
} from './storage.js';

describe('privacy helpers', () => {
  it('redacts personal data, official refs, IDs, OTPs, and strips unsafe markup', () => {
    const raw =
      'Call +91 9876543210 or mail officer@example.org. Aadhaar 1234 5678 9012, PAN ABCDE1234F, ref DDMA-2026-4455, UDID: KA123456789, OTP: 482910 <script>alert(1)</script>';
    const cleaned = redactUserText(raw);
    expect(cleaned).not.toContain('9876543210');
    expect(cleaned).not.toContain('officer@example.org');
    expect(cleaned).not.toContain('1234 5678 9012');
    expect(cleaned).not.toContain('ABCDE1234F');
    expect(cleaned).not.toContain('DDMA-2026-4455');
    expect(cleaned).not.toContain('KA123456789');
    expect(cleaned).not.toContain('482910');
    expect(cleaned).not.toContain('<script>');
  });

  it('detects when redaction modified text and masks reference IDs cleanly', () => {
    expect(detectSensitiveRedactions('Clean ramp observation only.').changed).toBe(false);
    expect(detectSensitiveRedactions('Reach at 9876543210').changed).toBe(true);
    expect(maskReferenceId('DDMA-2026-0412')).toBe('••••0412');
    expect(maskReferenceId('AB')).toBe('••••');
    expect(maskReferenceId('')).toBe('');
  });

  it('allows only safe http(s) URLs and strips query/fragment parameters', () => {
    expect(safeOfficialUrl('https://ndma.gov.in/preparedness?foo=bar#sec')).toBe(
      'https://ndma.gov.in/preparedness',
    );
    expect(safeOfficialUrl('javascript:alert(1)')).toBe('');
    expect(safeOfficialUrl('data:text/html,<h1>hi</h1>')).toBe('');
  });
});

describe('schema validation & dataset integrity', () => {
  it('validates calendar ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates correction draft inputs with clear inline error messages', () => {
    const invalid = validateCorrectionDraft({
      shelterId: '',
      submitterRole: '',
      section: '',
      currentIssue: 'short',
      proposedCorrection: 'no',
      evidenceUrl: 'javascript:alert(1)',
      observedDate: '2026-99-99',
      privacyConfirmed: false,
    });
    expect(invalid.valid).toBe(false);
    expect(Object.keys(invalid.fieldErrors)).toEqual(
      expect.arrayContaining([
        'shelterId',
        'submitterRole',
        'section',
        'currentIssue',
        'proposedCorrection',
        'evidenceUrl',
        'observedDate',
        'privacyConfirmed',
      ]),
    );

    const valid = validateCorrectionDraft({
      shelterId: 'od-bls-mcs-01',
      submitterRole: 'local_official',
      section: 'accessibility',
      currentIssue: 'Ramp handrail on west gate requires repair after storm.',
      proposedCorrection: 'Mark west ramp partial until repaired; east ramp remains open.',
      evidenceUrl: 'https://www.osdma.org/shelter-locations/',
      observedDate: '2026-12-27',
      privacyConfirmed: true,
    });
    expect(valid.valid).toBe(true);
    expect(valid.fieldErrors).toEqual({});
  });

  it('confirms entire bundled dataset is schema-valid and privacy-safe', () => {
    const result = validateDirectoryDataset({
      sources: OFFICIAL_SOURCES,
      shelters: SHELTERS,
    });
    expect(result.valid).toBe(true);
    expect(result.sourceErrors).toEqual([]);
    expect(result.shelterErrors).toEqual([]);

    const serialized = JSON.stringify(SHELTERS);
    // Zero personal emails, Aadhaar-like 12-digit numbers, or mobile numbers in sample data
    expect(serialized).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(serialized).not.toMatch(/\b[6-9]\d{9}\b/);
    expect(serialized).not.toMatch(/\b\d{4}\s\d{4}\s\d{4}\b/);
    expect(SHELTERS.every((s) => s.dataKind === 'illustrative_demo')).toBe(true);
    expect(OFFICIAL_SOURCES.every((s) => s.dataKind === 'official_reference')).toBe(true);
  });
});

describe('local storage draft persistence', () => {
  beforeEach(() => {
    clearCorrectionDrafts();
  });

  it('saves, redacts, loads, deletes, and clears drafts safely', () => {
    saveCorrectionDraft({
      id: 'd1',
      shelterId: 'od-bls-mcs-01',
      shelterName: 'Sample Shelter',
      submitterRole: 'local_official',
      section: 'drinkingWater',
      observedDate: '2026-12-27',
      referenceId: 'CORR-2026-1234',
      currentIssue: 'Contact 9876543210 listed incorrectly on handout.',
      proposedCorrection: 'Replace with DEOC public line after notice update.',
      evidenceUrl: 'https://ndma.gov.in/?ref=abc',
      checksum: 'deadbeef',
    });

    const loaded = loadCorrectionDrafts();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].submissionState).toBe('NOT_SUBMITTED_LOCAL_ONLY');
    expect(loaded[0].referenceIdMasked).toBe('••••1234');
    expect(loaded[0].currentIssue).not.toContain('9876543210');
    expect(loaded[0].evidenceUrl).toBe('https://ndma.gov.in/');

    expect(deleteCorrectionDraft('d1')).toHaveLength(0);
    clearCorrectionDrafts();
    expect(loadCorrectionDrafts()).toHaveLength(0);
  });
});

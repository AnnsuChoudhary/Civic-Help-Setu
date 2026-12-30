// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactWaterNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  daysBetweenIsoDates,
  isValidIsoDate,
  validateCorrectionDraft,
  validateReportEntry,
  validateSourceRecord,
} from './schema.js';
import { clearNavigatorState, loadNavigatorState, saveNavigatorState } from './storage.js';

describe('privacy redaction and URL safety', () => {
  it('redacts personal data, secrets, markup, and water utility reference IDs', () => {
    const raw =
      '<script>alert(1)</script>Call 9876543210, mail a@b.com, Aadhaar 4582 9103 7741, PAN ABCDE1234F, ' +
      'GPS 19.0760, 72.8777, OTP: 482910, IFSC SBIN0004321, UPI test@oksbi, ' +
      'Flat 12B, A/c 1234567890, MH 12 AB 1234, SMP-2026-9912, CAN-778899, eyJhbGciOiJIUzI1NiJ9.abcdef';

    const clean = redactWaterNote(raw);
    expect(clean).not.toMatch(/<script/i);
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('a@b.com');
    expect(clean).not.toContain('4582 9103 7741');
    expect(clean).not.toContain('ABCDE1234F');
    expect(clean).not.toContain('19.0760, 72.8777');
    expect(clean).not.toContain('482910');
    expect(clean).not.toContain('SBIN0004321');
    expect(clean).not.toContain('test@oksbi');
    expect(clean).not.toContain('Flat 12B');
    expect(clean).not.toContain('1234567890');
    expect(clean).not.toContain('MH 12 AB 1234');
    expect(clean).not.toContain('SMP-2026-9912');
    expect(clean).not.toContain('CAN-778899');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiJ9');

    const detected = detectSensitivePatterns(raw);
    expect(detected.length).toBeGreaterThanOrEqual(5);
  });

  it('allows HTTPS URLs only and strips query/fragment when sharing', () => {
    expect(safeHttpsUrl('https://standards.bis.gov.in/path')).toBe(
      'https://standards.bis.gov.in/path',
    );
    expect(safeHttpsUrl('http://standards.bis.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeHttpsUrl('https://user:pass@example.com/')).toBe('');
    expect(safeShareableHttpsUrl('https://ejalshakti.gov.in/WQMIS/Main/report?x=1#top')).toBe(
      'https://ejalshakti.gov.in/WQMIS/Main/report',
    );
  });

  it('neutralizes CSV formula injection characters', () => {
    expect(escapeCsvCell('=1+1')).toBe(`"'=1+1"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-1+1')).toBe(`"'-1+1"`);
    expect(escapeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell('plain "quoted" text')).toBe(`"plain ""quoted"" text"`);
  });
});

describe('schema validation', () => {
  it('validates real ISO calendar dates including leap years and rejects invalid dates', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2025-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
    expect(daysBetweenIsoDates('2026-12-20', '2026-12-29')).toBe(9);
  });

  it('validates source records and rejects insecure URLs or inverted dates', () => {
    expect(
      validateSourceRecord({
        id: 'Bad ID',
        title: '',
        authority: 'X',
        jurisdiction: 'IN',
        dataStatus: 'unknown',
        dataKind: 'official_reference',
        publishedDate: '2026-12-30',
        lastVerifiedDate: '2026-12-29',
        url: 'http://insecure.example.com/',
      }).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('validates report entries and correction drafts with clear failure errors', () => {
    const badReport = validateReportEntry(
      {
        shortLabel: 'ab',
        areaHint: '',
        supplySetting: 'invalid',
        issueCategory: 'discoloured_turbid_water',
        stage: 'reported_to_authority',
        reportedDate: '2027-01-10',
        nextFollowUpDate: '2026-12-01',
        noSensitiveDataConfirmed: false,
      },
      '2026-12-29',
    );
    expect(badReport.valid).toBe(false);
    expect(badReport.errors.length).toBeGreaterThanOrEqual(5);

    const goodReport = validateReportEntry(
      {
        shortLabel: 'Standpost near park',
        areaHint: 'Ward 5',
        supplySetting: 'urban_piped',
        issueCategory: 'discoloured_turbid_water',
        stage: 'reported_to_authority',
        reportedDate: '2026-12-28',
        nextFollowUpDate: '2027-01-05',
        noSensitiveDataConfirmed: true,
      },
      '2026-12-29',
    );
    expect(goodReport.valid).toBe(true);

    expect(
      validateCorrectionDraft({
        sourceId: 'src-bis-standards',
        reason: 'Broken or moved official URL',
        details: 'too short',
        officialReferenceUrl: 'http://standards.bis.gov.in/',
      }).valid,
    ).toBe(false);
  });
});

describe('storage fallback and pre-save redaction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearNavigatorState();
  });

  it('falls back to in-memory store when localStorage throws and redacts entries', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Quota exceeded');
    });

    const res = saveNavigatorState({
      stateId: 'delhi',
      reportEntries: [
        {
          id: 'r1',
          shortLabel: 'Tap check 9876543210',
          areaHint: 'Ward 1',
          authorityResponseNote: 'Contact test@example.org',
        },
      ],
    });
    expect(res.backend).toBe('memory');
    const loaded = loadNavigatorState();
    expect(loaded.stateId).toBe('delhi');
    expect(loaded.reportEntries[0].shortLabel).not.toContain('9876543210');
    expect(loaded.reportEntries[0].authorityResponseNote).not.toContain('test@example.org');
  });
});

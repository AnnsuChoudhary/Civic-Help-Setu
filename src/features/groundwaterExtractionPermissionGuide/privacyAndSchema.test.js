import { describe, expect, it } from 'vitest';
import {
  isOfficialGroundwaterUrl,
  neutralizeCsvCell,
  redactGroundwaterNote,
  safeOfficialUrl,
  sanitizeEntryForStorage,
} from './privacy.js';
import {
  daysBetweenIsoDates,
  isValidIsoDate,
  validateApproximateCoords,
  validateGapReportInput,
  validateLocalEntryInput,
  validateMaskedReference,
} from './schema.js';
import { OFFICIAL_SOURCES } from './catalog.js';

describe('schema validation', () => {
  it('validates real Gregorian ISO dates and rejects impossible ones', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
    expect(daysBetweenIsoDates('2026-12-01', '2026-12-29')).toBe(28);
    expect(daysBetweenIsoDates('invalid', '2026-12-29')).toBeNull();
  });

  it('caps approximate coordinates at 3 decimals within India bounds', () => {
    expect(validateApproximateCoords('').valid).toBe(true);
    expect(validateApproximateCoords('12.97, 77.59').valid).toBe(true);
    expect(validateApproximateCoords('12.971, 77.594').valid).toBe(true);
    expect(validateApproximateCoords('12.9716, 77.5946').valid).toBe(false);
    expect(validateApproximateCoords('51.50, -0.12').valid).toBe(false);
    expect(validateApproximateCoords('not-coords').valid).toBe(false);
  });

  it('rejects raw phone/Aadhaar/PAN strings inside masked reference labels', () => {
    expect(validateMaskedReference('GW-KA-2026-01').valid).toBe(true);
    expect(validateMaskedReference('9876543210').valid).toBe(false);
    expect(validateMaskedReference('ABCDE1234F').valid).toBe(false);
    expect(validateMaskedReference('x').valid).toBe(false);
  });

  it('forbids claiming officiallyConfirmed or submittedByPlatform on local notes', () => {
    const res = validateLocalEntryInput(
      {
        maskedRef: 'GW-DL-01',
        entryKind: 'illegal_extraction_note',
        publicLabel: 'North Market Culvert',
        stateId: 'DL',
        usageCategory: 'bulk_water_tanker',
        issueType: 'unlicensed_tanker_filling',
        stage: 'draft_prepared',
        observedDate: '2026-12-30',
        notes: 'Repeated tanker filling observed from public street.',
        safePublicVantageConfirmed: false,
        officiallyConfirmed: true,
        submittedByPlatform: true,
      },
      { referenceDate: '2026-12-29' },
    );
    expect(res.valid).toBe(false);
    expect(res.errors.officiallyConfirmed).toBeTruthy();
    expect(res.errors.submittedByPlatform).toBeTruthy();
    expect(res.errors.observedDate).toBeTruthy();
    expect(res.errors.safePublicVantageConfirmed).toBeTruthy();
  });

  it('validates gap-report URL hints as HTTPS only', () => {
    expect(
      validateGapReportInput({
        sourceId: 'src-cgwa-bhuneer',
        stateId: 'CENTRAL_CGWA',
        summary: 'Portal notice updated on 2026-12-28.',
        officialUrlHint: 'http://cgwb.gov.in/',
      }).valid,
    ).toBe(false);
    expect(
      validateGapReportInput({
        sourceId: 'src-cgwa-bhuneer',
        stateId: 'CENTRAL_CGWA',
        summary: 'Portal notice updated on 2026-12-28.',
        officialUrlHint: 'https://cgwb.gov.in/',
      }).valid,
    ).toBe(true);
  });
});

describe('privacy, URL allowlisting & CSV safety', () => {
  it('ensures every non-null catalog URL passes the strict HTTPS allowlist', () => {
    OFFICIAL_SOURCES.forEach((src) => {
      if (src.url) {
        expect(isOfficialGroundwaterUrl(src.url)).toBe(true);
        expect(safeOfficialUrl(src.url).startsWith('https://')).toBe(true);
      }
    });
  });

  it('blocks HTTP, javascript:, credentials, IP literals, shorteners, and unknown domains', () => {
    expect(isOfficialGroundwaterUrl('http://cgwb.gov.in/')).toBe(false);
    expect(isOfficialGroundwaterUrl('javascript:alert(1)')).toBe(false);
    expect(isOfficialGroundwaterUrl('https://user:pass@cgwb.gov.in/')).toBe(false);
    expect(isOfficialGroundwaterUrl('https://127.0.0.1/')).toBe(false);
    expect(isOfficialGroundwaterUrl('https://bit.ly/3abc')).toBe(false);
    expect(isOfficialGroundwaterUrl('https://fake-cgwa-noc.com/')).toBe(false);
    expect(safeOfficialUrl('https://cgwb.gov.in/reports?token=secret#frag')).toBe(
      'https://cgwb.gov.in/reports',
    );
  });

  it('redacts Aadhaar, PAN, phone, email, UPI, vehicle plates, plot numbers, GPS, and party names', () => {
    const raw =
      'Owner: Ramesh Kumar, phone 9876543210, Aadhaar 1234 5678 9012, PAN ABCDE1234F, email test@example.org, UPI test@oksbi, truck MH 12 AB 1234, plot 44A, coords 12.9716, 77.5946, ref CGWA-2026-9988, OTP=123456.';
    const { text, findings } = redactGroundwaterNote(raw);
    expect(text).not.toContain('Ramesh Kumar');
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('1234 5678 9012');
    expect(text).not.toContain('ABCDE1234F');
    expect(text).not.toContain('test@example.org');
    expect(text).not.toContain('test@oksbi');
    expect(text).not.toContain('MH 12 AB 1234');
    expect(text).not.toContain('12.9716');
    expect(text).not.toContain('123456');
    expect(findings.length).toBeGreaterThanOrEqual(7);
  });

  it('neutralizes CSV formula injection (CWE-1236) and sanitizes stored entries', () => {
    expect(neutralizeCsvCell('=CMD|calc!A0')).toBe('"\'=CMD|calc!A0"');
    expect(neutralizeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(neutralizeCsvCell('-10')).toBe('"\'-10"');
    expect(neutralizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    const saved = sanitizeEntryForStorage({
      maskedRef: 'GW-01',
      publicLabel: 'Near culvert',
      notes: 'Contact 9876543210 for info',
      officiallyConfirmed: true,
      submittedByPlatform: true,
    });
    expect(saved.officiallyConfirmed).toBe(false);
    expect(saved.submittedByPlatform).toBe(false);
    expect(saved.notes).not.toContain('9876543210');
  });
});

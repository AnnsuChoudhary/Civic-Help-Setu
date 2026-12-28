import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCE_REFERENCES } from './catalog.js';
import {
  detectSensitiveContent,
  maskReferenceCode,
  redactFreeText,
  safeOfficialHref,
  sanitizeLocalNoteRecord,
  shareableOfficialUrl,
} from './privacy.js';
import {
  isAllowedOfficialUrl,
  isValidIsoDate,
  validateLocalNoteDraft,
  validateOfficialSource,
} from './schema.js';

describe('schema validation', () => {
  it('validates strict ISO calendar dates', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  it('allows only HTTPS .gov.in and .nic.in URLs without credentials', () => {
    expect(isAllowedOfficialUrl('https://cpcb.nic.in/')).toBe(true);
    expect(isAllowedOfficialUrl('https://www.moef.gov.in/test.pdf')).toBe(true);
    expect(isAllowedOfficialUrl('http://cpcb.nic.in/')).toBe(false);
    expect(isAllowedOfficialUrl('https://user:pass@cpcb.nic.in/')).toBe(false);
    expect(isAllowedOfficialUrl('https://example.com/cpcb.nic.in')).toBe(false);
    expect(isAllowedOfficialUrl('javascript:alert(1)')).toBe(false);
  });

  it('validates every official source reference in the catalog', () => {
    expect(OFFICIAL_SOURCE_REFERENCES.length).toBeGreaterThanOrEqual(15);
    for (const source of OFFICIAL_SOURCE_REFERENCES) {
      const result = validateOfficialSource(source);
      expect(result.valid, `${source.id}: ${result.errors.join(', ')}`).toBe(true);
    }
  });

  it('enforces required fields, official URL allowlist, and non-submission ack on local note drafts', () => {
    const invalid = validateLocalNoteDraft({
      stateId: 'DL',
      wardLabel: 'W',
      corridorLabel: 'ab',
      issueType: 'bad_type',
      observedDate: '2026-13-01',
      summary: 'too short',
      sourceUrl: 'https://untrusted.example.com/notice',
      unverifiedAcknowledged: false,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.wardLabel).toBeTruthy();
    expect(invalid.errors.corridorLabel).toBeTruthy();
    expect(invalid.errors.issueType).toBeTruthy();
    expect(invalid.errors.observedDate).toBeTruthy();
    expect(invalid.errors.summary).toBeTruthy();
    expect(invalid.errors.sourceUrl).toBeTruthy();
    expect(invalid.errors.unverifiedAcknowledged).toBeTruthy();

    const valid = validateLocalNoteDraft({
      stateId: 'DL',
      wardLabel: 'Ward 14',
      corridorLabel: 'Service Road near Bus Stop',
      issueType: 'uncovered_stockpile',
      observedDate: '2026-12-27',
      summary: 'Loose sand observed uncovered along the footpath during traffic.',
      externalRefCode: 'MCD-2026-4821',
      sourceUrl: 'https://mcdonline.nic.in/citizen/citizen-grievance',
      unverifiedAcknowledged: true,
    });
    expect(valid.valid).toBe(true);
  });
});

describe('privacy redaction and masking', () => {
  it('redacts PII, vehicle plates, OTPs, IFSC, UPI, embedded refs, GPS, and HTML tags', () => {
    const raw =
      '<script>alert(1)</script>Truck MH12AB1234 driver +91 9876543210 email test@example.org '
      + 'aadhaar 1234 5678 9012 otp: 458912 ifsc SBIN0001234 upi user@okaxis '
      + 'ref MCD-2026-998811 at 19.0760 N, 72.8777 E';
    const cleaned = redactFreeText(raw);

    expect(cleaned).not.toContain('<script>');
    expect(cleaned).not.toContain('MH12AB1234');
    expect(cleaned).not.toContain('9876543210');
    expect(cleaned).not.toContain('test@example.org');
    expect(cleaned).not.toContain('1234 5678 9012');
    expect(cleaned).not.toContain('458912');
    expect(cleaned).not.toContain('SBIN0001234');
    expect(cleaned).not.toContain('user@okaxis');
    expect(cleaned).not.toContain('MCD-2026-998811');
    expect(cleaned).not.toContain('19.0760');
    expect(cleaned).toContain('[REDACTED_PLATE]');
    expect(cleaned).toContain('[REDACTED_PHONE]');
    expect(cleaned).toContain('[REDACTED_EMAIL]');
    expect(cleaned).toContain('[REDACTED_AADHAAR]');
    expect(cleaned).toContain('[REDACTED_OTP]');
    expect(cleaned).toContain('[REDACTED_IFSC]');
    expect(cleaned).toContain('[REDACTED_UPI]');
    expect(cleaned).toContain('[REDACTED_REF]');
    expect(cleaned).toContain('[REDACTED_LOCATION]');
    expect(detectSensitiveContent(raw)).toBe(true);
  });

  it('masks complaint reference codes keeping only last 4 characters', () => {
    expect(maskReferenceCode('MCD-2026-4821')).toBe('*********4821');
    expect(maskReferenceCode('1234')).toBe('****');
    expect(maskReferenceCode('')).toBe('');
  });

  it('sanitizes official URLs and strips query strings for sharing', () => {
    expect(safeOfficialHref('https://cpcb.nic.in/air-quality-standard/?token=abc')).toContain(
      'https://cpcb.nic.in/air-quality-standard/',
    );
    expect(shareableOfficialUrl('https://cpcb.nic.in/air-quality-standard/?token=abc#sec')).toBe(
      'https://cpcb.nic.in/air-quality-standard/',
    );
    expect(safeOfficialHref('https://evil.example.org/')).toBe('');
  });

  it('builds non-submitted redacted local note records with masked reference only', () => {
    const saved = sanitizeLocalNoteRecord(
      {
        stateId: 'MH',
        wardLabel: 'Ward G-Sample',
        corridorLabel: 'Station road 9876543210',
        issueType: 'roadside_debris_silt',
        observedDate: '2026-12-27',
        summary: 'Truck DL01AB1234 unloaded rubble beside storm drain.',
        externalRefCode: 'BMC-2026-7788',
        sourceUrl: 'https://portal.mcgm.gov.in/complaints',
      },
      '2026-12-27',
    );
    expect(saved.dataKind).toBe('local_user_note');
    expect(saved.submittedToGovernment).toBe(false);
    expect(saved.verificationStatus).toBe('unverified_citizen_note');
    expect(saved.maskedRefCode).toBe('*********7788');
    expect(saved.redactionApplied).toBe(true);
    expect(saved.summary).not.toContain('DL01AB1234');
    expect(saved.corridorLabel).not.toContain('9876543210');
    expect(saved).not.toHaveProperty('externalRefCode');
  });
});

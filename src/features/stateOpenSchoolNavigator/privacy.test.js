import { describe, expect, it } from 'vitest';
import {
  isSafeAuthorityUrl,
  maskReferenceCode,
  redactSensitiveText,
  sanitizeCsvCell,
  scanSensitiveInput,
  scanUnsafeClaims,
} from './privacy.js';

describe('stateOpenSchoolNavigator privacy & URL allowlist', () => {
  it('accepts allowlisted official HTTPS authority URLs and rejects lookalikes/insecure links', () => {
    expect(isSafeAuthorityUrl('https://www.nios.ac.in/').valid).toBe(true);
    expect(isSafeAuthorityUrl('https://sdmis.nios.ac.in/auth/login').valid).toBe(true);
    expect(isSafeAuthorityUrl('https://mpsos.nic.in/').valid).toBe(true);

    expect(isSafeAuthorityUrl('http://www.nios.ac.in/').status).toBe('insecure_http');
    expect(isSafeAuthorityUrl('https://upsosb.ac.in/').status).toBe('unlisted_host');
    expect(isSafeAuthorityUrl('https://msos.in/').status).toBe('unlisted_host');
    expect(isSafeAuthorityUrl('https://user:pass@www.nios.ac.in/').status).toBe('invalid_url');
    expect(isSafeAuthorityUrl('').status).toBe('unavailable');
    expect(isSafeAuthorityUrl('javascript:alert(1)').status).toBe('invalid_url');
  });

  it('detects and redacts PII, payment references, credentials, and long numeric IDs', () => {
    const sample =
      'Email learner@example.com phone 9876543210 Aadhaar 1234 5678 9012 UTR 123456789012 upi demo@okicici password=secretpass PAN ABCDE1234F';
    const scan = scanSensitiveInput(sample);
    expect(scan.hasSensitive).toBe(true);
    expect(scan.categories).toEqual(
      expect.arrayContaining(['email', 'phone', 'aadhaar', 'pan', 'upi', 'credential']),
    );

    const redacted = redactSensitiveText(sample);
    expect(redacted).not.toContain('learner@example.com');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('123456789012');
    expect(redacted).not.toContain('demo@okicici');
    expect(redacted).not.toContain('secretpass');
    expect(redacted).not.toContain('ABCDE1234F');
  });

  it('masks enrolment, roll, and receipt references to last 4 characters', () => {
    expect(maskReferenceCode('270123454821')).toBe('XXXX-4821');
    expect(maskReferenceCode('ENROL 9900 ab12')).toBe('XXXX-AB12');
    expect(maskReferenceCode('123')).toBe('XXXX');
    expect(maskReferenceCode('')).toBe('');
  });

  it('flags claims implying submission, verification, or guaranteed outcomes', () => {
    const bad = scanUnsafeClaims(
      'Civic Help Setu submitted my admission and guaranteed admission to Class XII.',
    );
    expect(bad.hasUnsafeClaim).toBe(true);
    expect(bad.reasons.length).toBeGreaterThan(0);

    const safe = scanUnsafeClaims(
      'My practical hall ticket shows Biology missing despite confirmed fee payment.',
    );
    expect(safe.hasUnsafeClaim).toBe(false);
  });

  it('neutralizes spreadsheet formula injection (CWE-1236) and redacts PII in CSV cells', () => {
    expect(sanitizeCsvCell('=CMD|"/c calc"!A0')).toBe('"\'=CMD|""/c calc""!A0"');
    expect(sanitizeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(sanitizeCsvCell('mail me a@b.com')).toBe('"mail me [REDACTED-EMAIL]"');
  });
});

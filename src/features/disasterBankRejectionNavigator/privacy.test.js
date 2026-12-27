import { describe, expect, it } from 'vitest';
import {
  csvEscape,
  formatMaskedLast4Hint,
  getSafeOfficialUrl,
  redactForLog,
  scanAndRedactSensitiveText,
  validateMaskedReference,
} from './privacy.js';

describe('disasterBankRejectionNavigator privacy helpers (#6485)', () => {
  it('redacts Aadhaar-like 12-digit numbers, PAN, OTP, password, email, phone, and bank accounts', () => {
    const sample =
      'Aadhaar 1234 5678 9012, PAN ABCDE1234F, OTP 482910, password mySecret1, a/c 987654321012, mobile 9876543210, mail user@example.com, ifsc SBIN0001234';
    const res = scanAndRedactSensitiveText(sample);

    expect(res.hadSensitiveData).toBe(true);
    expect(res.redactedText).not.toContain('1234 5678 9012');
    expect(res.redactedText).not.toContain('ABCDE1234F');
    expect(res.redactedText).not.toContain('482910');
    expect(res.redactedText).not.toContain('mySecret1');
    expect(res.redactedText).not.toContain('987654321012');
    expect(res.redactedText).not.toContain('9876543210');
    expect(res.redactedText).not.toContain('user@example.com');
    expect(res.redactedText).not.toContain('SBIN0001234');
    expect(res.redactedCount).toBeGreaterThanOrEqual(7);
  });

  it('allows clean masked reference aliases and rejects raw PII or overly long aliases', () => {
    expect(validateMaskedReference('').valid).toBe(true);
    expect(validateMaskedReference('REL-2026-****-42').valid).toBe(true);
    expect(validateMaskedReference('EX-PMFBY-****-72').valid).toBe(true);

    const badAadhaar = validateMaskedReference('1234 5678 9012');
    expect(badAadhaar.valid).toBe(false);
    expect(badAadhaar.reason).toMatch(/sensitive details/i);

    const tooLong = validateMaskedReference('A'.repeat(60));
    expect(tooLong.valid).toBe(false);
    expect(tooLong.reason).toMatch(/48 characters/i);

    const badChars = validateMaskedReference('REF<script>1');
    expect(badChars.valid).toBe(false);
  });

  it('enforces HTTPS-only official URLs and rejects unsafe schemes or embedded credentials', () => {
    expect(getSafeOfficialUrl('https://pfms.nic.in/')).toBe('https://pfms.nic.in/');
    expect(getSafeOfficialUrl('http://pfms.nic.in/')).toBe('');
    expect(getSafeOfficialUrl('javascript:alert(1)')).toBe('');
    expect(getSafeOfficialUrl('data:text/html,<h1>x</h1>')).toBe('');
    expect(getSafeOfficialUrl('https://user:pass@pfms.nic.in/')).toBe('');
    expect(getSafeOfficialUrl('not a url')).toBe('');
    expect(getSafeOfficialUrl(null)).toBe('');
  });

  it('neutralizes CSV formula injection and escapes double quotes', () => {
    expect(csvEscape('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(csvEscape('+1+1')).toBe(`"'+1+1"`);
    expect(csvEscape('-2')).toBe(`"'-2"`);
    expect(csvEscape('@cmd')).toBe(`"'@cmd"`);
    expect(csvEscape('He said "ok"')).toBe('"He said ""ok"""');
  });

  it('redacts sensitive object keys recursively in redactForLog', () => {
    const out = redactForLog({
      scheme: 'SDRF',
      aadhaarNumber: '123456789012',
      nested: {
        otp: '123456',
        note: 'Call 9876543210',
      },
    });
    expect(out.scheme).toBe('SDRF');
    expect(out.aadhaarNumber).toBe('[REDACTED]');
    expect(out.nested.otp).toBe('[REDACTED]');
    expect(out.nested.note).not.toContain('9876543210');
  });

  it('formats masked last-4 hints safely', () => {
    expect(formatMaskedLast4Hint('9876543210')).toBe('****3210');
    expect(formatMaskedLast4Hint('42')).toBe('****42');
    expect(formatMaskedLast4Hint('')).toBe('');
  });
});

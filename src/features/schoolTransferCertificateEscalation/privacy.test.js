import { describe, expect, it } from 'vitest';
import {
  cleanPlainText,
  detectSensitiveData,
  hasSensitiveData,
  redactSensitiveText,
  scanFieldsForSensitiveData,
} from './privacy.js';

describe('schoolTransferCertificateEscalation/privacy', () => {
  it('cleans angle brackets and trims text', () => {
    expect(cleanPlainText('  <script>hello</script>  ')).toBe('scripthello/script');
  });

  it('detects synthetic Aadhaar, PAN, OTP, password, phone, email, IFSC, JWT, and student IDs', () => {
    const samples = [
      ['1234 5678 9012', 'AADHAAR_NUMBER'],
      ['ABCDE1234F', 'PAN_NUMBER'],
      ['OTP is 482910', 'OTP_VALUE'],
      ['password=sample-pass-value', 'PASSWORD_CREDENTIAL'],
      ['9876543210', 'PHONE_NUMBER'],
      ['demo@example.invalid', 'EMAIL_ADDRESS'],
      ['SBIN0001234', 'IFSC_CODE'],
      ['Roll no: 2026-0098', 'STUDENT_ID'],
      ['eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.sigvalue', 'JWT_TOKEN'],
    ];

    for (const [input, expectedCode] of samples) {
      const codes = detectSensitiveData(input).map((item) => item.code);
      expect(codes).toContain(expectedCode);
      expect(hasSensitiveData(input)).toBe(true);
    }
  });

  it('allows normal non-sensitive civic notes', () => {
    const text = 'Submitted written TC request on 2026-12-10 at the school office and asked for a receipt.';
    expect(detectSensitiveData(text)).toEqual([]);
    expect(hasSensitiveData(text)).toBe(false);
  });

  it('redacts sensitive tokens in summaries and logs', () => {
    const raw = 'Called 9876543210, email demo@example.invalid, OTP: 123456';
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('demo@example.invalid');
    expect(redacted).not.toContain('123456');
    expect(redacted).toContain('[REDACTED:');
  });

  it('scans field objects without exposing matched values', () => {
    const issues = scanFieldsForSensitiveData({
      schoolName: 'Sample Government School',
      notes: 'My synthetic aadhaar is 1234 5678 9012',
    });
    expect(issues.schoolName).toBeUndefined();
    expect(issues.notes.map((i) => i.code)).toContain('AADHAAR_NUMBER');
    expect(JSON.stringify(issues)).not.toContain('1234 5678 9012');
  });
});

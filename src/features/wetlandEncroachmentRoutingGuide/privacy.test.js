import { describe, expect, it } from 'vitest';
import {
  neutralizeCsvCell,
  redactSensitiveText,
  safeHttpsUrl,
  scanSensitiveText,
  validateMaskedReference,
} from './privacy.js';
import { ALLOWED_OFFICIAL_HOSTS } from './catalog.js';

describe('wetlandEncroachmentRoutingGuide privacy safeguards (#6482)', () => {
  it('allows only HTTPS URLs on allowlisted official domains without credentials', () => {
    expect(safeHttpsUrl('https://indianwetlands.in/', ALLOWED_OFFICIAL_HOSTS)).toBe(
      'https://indianwetlands.in/',
    );
    expect(
      safeHttpsUrl('https://www.swak.kerala.gov.in/images/pdf/test.pdf', ALLOWED_OFFICIAL_HOSTS),
    ).toBe('https://www.swak.kerala.gov.in/images/pdf/test.pdf');

    expect(safeHttpsUrl('http://indianwetlands.in/', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
    expect(safeHttpsUrl('https://user:pass@indianwetlands.in/', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
    expect(safeHttpsUrl('https://bit.ly/fake-gov', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
    expect(safeHttpsUrl('https://127.0.0.1/status', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
    expect(safeHttpsUrl('https://unverified-example.org/', ALLOWED_OFFICIAL_HOSTS)).toBeNull();
  });

  it('detects and redacts Aadhaar, PAN, phone, email, OTP, GPS, bank, and private party labels', () => {
    const sample =
      'Call 9876543210, email test@example.org, Aadhaar 1234 5678 9012, PAN ABCDE1234F, otp: 445566, ' +
      'IFSC: SBIN0001234, coords 8.89321, 76.61412, landholder: Rajesh Kumar, complainant: Anita Rao.';

    const scan = scanSensitiveText(sample);
    expect(scan.hasSensitiveData).toBe(true);
    expect(scan.flags.map((f) => f.key)).toEqual(
      expect.arrayContaining([
        'aadhaar_like',
        'pan',
        'email',
        'phone',
        'high_precision_gps',
        'secret_or_otp',
        'bank_or_ifsc',
        'person_label',
      ]),
    );

    const { sanitized, redacted } = redactSensitiveText(sample);
    expect(redacted).toBe(true);
    expect(sanitized).not.toContain('9876543210');
    expect(sanitized).not.toContain('test@example.org');
    expect(sanitized).not.toContain('1234 5678 9012');
    expect(sanitized).not.toContain('ABCDE1234F');
    expect(sanitized).not.toContain('445566');
    expect(sanitized).not.toContain('SBIN0001234');
    expect(sanitized).not.toContain('8.89321');
    expect(sanitized).not.toContain('Rajesh Kumar');
    expect(sanitized).not.toContain('Anita Rao');
  });

  it('validates masked references and rejects raw unmasked IDs', () => {
    expect(validateMaskedReference('SWAK-****-204').valid).toBe(true);
    expect(validateMaskedReference('').valid).toBe(false);
    expect(validateMaskedReference('1234 5678 9012').valid).toBe(false);
    expect(validateMaskedReference('9876543210').valid).toBe(false);
    expect(validateMaskedReference('SWA-12345678').valid).toBe(false);
    expect(validateMaskedReference('bad ref <script>').valid).toBe(false);
  });

  it('neutralizes CSV spreadsheet formula injection payloads', () => {
    expect(neutralizeCsvCell('=HYPERLINK("http://evil.test")')).toBe(
      `"'=HYPERLINK(""http://evil.test"")"`,
    );
    expect(neutralizeCsvCell('+1+2')).toBe(`"'+1+2"`);
    expect(neutralizeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(neutralizeCsvCell('Normal text')).toBe(`"Normal text"`);
  });
});

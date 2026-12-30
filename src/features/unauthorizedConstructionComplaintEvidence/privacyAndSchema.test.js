import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  csvEscapeCell,
  detectAccusatoryLanguage,
  inspectEvidenceFileMeta,
  redactSensitiveText,
  safeOfficialHttpsUrl,
  sanitizePlainLine,
  validateAcknowledgementRef,
  validateMaskedReference,
} from './privacy.js';
import {
  daysBetweenIsoDates,
  isValidIsoDate,
  validateApproximateCoords,
  validateComplaintEntrySchema,
} from './schema.js';

describe('privacy safeguards', () => {
  it('allows only HTTPS URLs on allowlisted official domains', () => {
    expect(safeOfficialHttpsUrl('https://stf.dda.org.in/')).toBe('https://stf.dda.org.in/');
    expect(safeOfficialHttpsUrl('https://portal.mcgm.gov.in/')).toBe('https://portal.mcgm.gov.in/');
    expect(safeOfficialHttpsUrl('https://www.kmcgov.in/')).toBe('https://www.kmcgov.in/');

    expect(safeOfficialHttpsUrl('http://mcdonline.nic.in/')).toBeNull();
    expect(safeOfficialHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeOfficialHttpsUrl('https://user:pass@pgportal.gov.in/')).toBeNull();
    expect(safeOfficialHttpsUrl('https://localhost/portal')).toBeNull();
    expect(safeOfficialHttpsUrl('https://127.0.0.1/portal')).toBeNull();
    expect(safeOfficialHttpsUrl('https://bit.ly/fake')).toBeNull();
    expect(safeOfficialHttpsUrl('https://example.com/fake.gov.in')).toBeNull();
  });

  it('ensures every non-empty URL in OFFICIAL_SOURCES passes the allowlist', () => {
    for (const src of OFFICIAL_SOURCES) {
      if (src.sourceUrl) {
        expect(safeOfficialHttpsUrl(src.sourceUrl), src.id).not.toBeNull();
      }
    }
  });

  it('redacts sensitive personal data and high-precision GPS coordinates', () => {
    const sample =
      'Aadhaar 1234 5678 9012, PAN ABCDE1234F, email user@example.org, UPI abc@okicici, phone 9876543210, GPS 28.6139, 77.2090, OTP: 445566, IFSC SBIN0001234, Builder: Rajesh Kumar.';
    const res = redactSensitiveText(sample);
    expect(res.hasSensitiveData).toBe(true);
    expect(res.sanitized).toContain('[REDACTED-AADHAAR]');
    expect(res.sanitized).toContain('[REDACTED-PAN]');
    expect(res.sanitized).toContain('[REDACTED-EMAIL]');
    expect(res.sanitized).toContain('[REDACTED-UPI]');
    expect(res.sanitized).toContain('[REDACTED-PHONE]');
    expect(res.sanitized).toContain('[REDACTED-COORDS]');
    expect(res.sanitized).toContain('[REDACTED-SECRET]');
    expect(res.sanitized).toContain('[REDACTED-BANK]');
    expect(res.sanitized).toContain('[REDACTED-PARTY]');
    expect(res.sanitized).not.toContain('9876543210');
    expect(res.sanitized).not.toContain('Rajesh Kumar');
  });

  it('flags accusatory language and accepts neutral factual descriptions', () => {
    const accusatory = detectAccusatoryLanguage(
      'Illegal construction by corrupt violator and encroacher; bribe paid, confirmed violation.',
    );
    expect(accusatory.isNeutral).toBe(false);
    expect(accusatory.findings.length).toBeGreaterThanOrEqual(4);

    const neutral = detectAccusatoryLanguage(
      'Observed formwork on upper floor from public road; sanction display board not visible and status unverified.',
    );
    expect(neutral.isNeutral).toBe(true);
    expect(neutral.findings).toHaveLength(0);
  });

  it('inspects evidence metadata without reading or uploading bytes', () => {
    const res = inspectEvidenceFileMeta({
      name: 'IMG_20261212_9876543210.exe',
      type: 'application/octet-stream',
      size: 12 * 1024 * 1024,
    });
    expect(res.valid).toBe(true);
    expect(res.bytesReadOrUploaded).toBe(false);
    expect(res.sanitizedName).toContain('[REDACTED-PHONE]');
    expect(res.warnings.length).toBeGreaterThanOrEqual(4);

    const bad = inspectEvidenceFileMeta({ name: '   ', type: 'image/png', size: 100 });
    expect(bad.valid).toBe(false);

    const underscoreAadhaar = inspectEvidenceFileMeta({
      name: 'ID_123456789012.png',
      type: 'image/png',
      size: 2048,
    });
    expect(underscoreAadhaar.sanitizedName).toBe('ID_[REDACTED-AADHAAR].png');
    expect(redactSensitiveText('timestamp 20261212101530').hasSensitiveData).toBe(false);
  });

  it('validates masked references and optional acknowledgement tokens', () => {
    expect(validateMaskedReference('uc-dl-2026-01').valid).toBe(true);
    expect(validateMaskedReference('').valid).toBe(false);
    expect(validateMaskedReference('user@example.com').valid).toBe(false);
    expect(validateMaskedReference('9876543210').valid).toBe(false);
    expect(validateMaskedReference('AB').valid).toBe(false);

    expect(validateAcknowledgementRef('').valid).toBe(true);
    expect(validateAcknowledgementRef('ack-mcd-xx42').valid).toBe(true);
    expect(validateAcknowledgementRef('123456789012').valid).toBe(false);
    expect(validateAcknowledgementRef('test@mail.com').valid).toBe(false);
  });

  it('scrubs control characters and neutralizes CSV formulas (CWE-1236)', () => {
    expect(sanitizePlainLine('hello\u0000\u0007world')).toBe('hello world');
    expect(csvEscapeCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(csvEscapeCell('+SUM(A1:A2)')).toBe('"\'+SUM(A1:A2)"');
    expect(csvEscapeCell('-1+2')).toBe('"\'-1+2"');
    expect(csvEscapeCell('@evil')).toBe('"\'@evil"');
    expect(csvEscapeCell('\tlead')).toBe('"\'\tlead"');
  });
});

describe('schema validators', () => {
  it('validates strict calendar dates and computes day deltas', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2026-02-31')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);
    expect(daysBetweenIsoDates('2026-12-01', '2026-12-29')).toBe(28);
    expect(daysBetweenIsoDates('2027-01-10', '2026-12-29')).toBe(-12);
    expect(daysBetweenIsoDates('bad', '2026-12-29')).toBeNull();
  });

  it('caps optional approximate coordinates to India bounds and <= 3 decimals', () => {
    expect(validateApproximateCoords('').valid).toBe(true);
    expect(validateApproximateCoords('28.613, 77.209').valid).toBe(true);
    expect(validateApproximateCoords('28.6139, 77.2090').valid).toBe(false);
    expect(validateApproximateCoords('51.50, -0.12').valid).toBe(false);
    expect(validateApproximateCoords('bad coords').valid).toBe(false);
  });

  it('forbids officiallyConfirmed: true and violationDeclared: true', () => {
    const base = {
      maskedRef: 'UC-DL-2026-01',
      stateCode: 'DL',
      areaGovernanceType: 'municipal_corporation',
      issueTypeId: 'no_visible_permit_board',
      sanctionCertainty: 'unknown_uncertain',
      stageId: 'observation_logged',
      observedDate: '2026-12-20',
      submittedDate: '',
      followUpDueDate: '',
      publicLocationLabel: 'Public Market Road',
      approxCoords: '28.61, 77.21',
      acknowledgementRef: 'ACK-XX01',
      officiallyConfirmed: true,
      violationDeclared: true,
    };
    const res = validateComplaintEntrySchema(base);
    expect(res.valid).toBe(false);
    expect(res.errors.officiallyConfirmed).toBeTruthy();
    expect(res.errors.violationDeclared).toBeTruthy();

    expect(
      validateComplaintEntrySchema({
        ...base,
        officiallyConfirmed: false,
        violationDeclared: false,
      }).valid,
    ).toBe(true);
  });
});

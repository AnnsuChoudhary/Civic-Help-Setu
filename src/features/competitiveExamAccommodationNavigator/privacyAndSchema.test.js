import { describe, expect, it, beforeEach } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  neutralizeCsvCell,
  redactSensitiveText,
  safeHttpsUrl,
  scanSensitiveText,
  validateMaskedReference,
} from './privacy.js';
import { validateChecklistEntry, validateSourceRecord } from './schema.js';
import {
  STORAGE_KEY,
  clearTrackerState,
  loadTrackerState,
  saveTrackerState,
} from './storage.js';

describe('privacy & schema guards (#6939)', () => {
  beforeEach(() => {
    clearTrackerState();
  });

  it('validates every catalog source against schema and HTTPS official allowlist', () => {
    for (const source of OFFICIAL_SOURCES) {
      const schemaResult = validateSourceRecord(source);
      expect(schemaResult.errors, source.id).toEqual([]);
      expect(schemaResult.valid, source.id).toBe(true);
      expect(safeHttpsUrl(source.sourceUrl), source.id).toBeTruthy();
    }
  });

  it('blocks unsafe, spoofed, shortened, HTTP, credentialed, and IP URLs', () => {
    expect(safeHttpsUrl('https://upsc.gov.in/')).toBe('https://upsc.gov.in/');
    expect(safeHttpsUrl('http://upsc.gov.in/')).toBeNull();
    expect(safeHttpsUrl('https://user:pass@upsc.gov.in/')).toBeNull();
    expect(safeHttpsUrl('https://upsc.gov.in:8443/')).toBeNull();
    expect(safeHttpsUrl('https://upsc.gov.in.evil.example/')).toBeNull();
    expect(safeHttpsUrl('https://localhost/test')).toBeNull();
    expect(safeHttpsUrl('https://127.0.0.1/test')).toBeNull();
    expect(safeHttpsUrl('https://bit.ly/abc123')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
  });

  it('detects and redacts PII, credentials, UDID/exam IDs, GPS, names, and diagnoses', () => {
    const sample =
      'Aadhaar 1234 5678 9012, PAN ABCDE1234F, email test@example.com, ' +
      'phone +91 9876543210, otp=456789, UDID MH123456789, ' +
      'coords 19.07609,72.87742, diagnosis: low vision, candidate: Rahul Verma, ' +
      'UPI user@ybl, IFSC SBIN0001234';

    const scan = scanSensitiveText(sample);
    expect(scan.hasSensitiveData).toBe(true);
    const { sanitized, redactions } = redactSensitiveText(sample);
    expect(redactions.length).toBeGreaterThanOrEqual(8);
    expect(sanitized).toContain('[REDACTED-AADHAAR]');
    expect(sanitized).toContain('[REDACTED-PAN]');
    expect(sanitized).toContain('[REDACTED-EMAIL]');
    expect(sanitized).toContain('[REDACTED-PHONE]');
    expect(sanitized).toContain('[REDACTED-SECRET]');
    expect(sanitized).toContain('[REDACTED-EXAM-ID]');
    expect(sanitized).toContain('[REDACTED-COORDS]');
    expect(sanitized).toContain('[REDACTED-MEDICAL]');
    expect(sanitized).toContain('[REDACTED-NAME]');
    expect(sanitized).toContain('[REDACTED-UPI]');
    expect(sanitized).toContain('[REDACTED-BANK]');
    expect(sanitized).not.toContain('9876543210');
    expect(sanitized).not.toContain('ABCDE1234F');
  });

  it('validates masked references and rejects unmasked identifiers', () => {
    expect(validateMaskedReference('ssc-mh-26-xx').valid).toBe(true);
    expect(validateMaskedReference('').valid).toBe(false);
    expect(validateMaskedReference('9876543210').valid).toBe(false);
    expect(validateMaskedReference('12345678').valid).toBe(false);
    expect(validateMaskedReference('1234 5678 9012').valid).toBe(false);
    expect(validateMaskedReference('UDID MH123456789').valid).toBe(false);
  });

  it('neutralizes CSV formula injection prefixes (CWE-1236)', () => {
    expect(neutralizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvCell('+1234')).toBe("'+1234");
    expect(neutralizeCsvCell('-1234')).toBe("'-1234");
    expect(neutralizeCsvCell('@HYPERLINK("x")')).toBe('"\'@HYPERLINK(""x"")"');
    expect(neutralizeCsvCell('plain text')).toBe('plain text');
  });

  it('rejects entries claiming official confirmation in schema validator', () => {
    const invalid = validateChecklistEntry({
      examFamily: 'central_recruitment',
      categoryId: 'scribe_or_reader',
      stage: 'planning_rules',
      provenance: 'user_entered',
      officiallyConfirmed: true,
    });
    expect(invalid.valid).toBe(false);
  });

  it('persists cleanly and recovers from corrupt localStorage payloads', () => {
    const entry = {
      id: 'local-1',
      maskedRef: 'UPSC-26-XX',
      examFamily: 'central_recruitment',
      stateCode: 'MH',
      categoryId: 'scribe_or_reader',
      stage: 'preparing_documents',
      targetDate: '2027-01-15',
      notes: 'Safe note',
      provenance: 'user_entered',
      officiallyConfirmed: false,
      updatedAt: '2026-12-30',
    };
    const saved = saveTrackerState([entry]);
    expect(saved.ok).toBe(true);
    expect(loadTrackerState().state.entries).toHaveLength(1);

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, '{corrupt-json');
      const recovered = loadTrackerState();
      expect(recovered.recovered).toBe(true);
      expect(recovered.state.entries).toEqual([]);
    }
  });
});

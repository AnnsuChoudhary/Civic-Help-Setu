import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  detectClinicalAdviceRequest,
  detectSensitivePatterns,
  escapeCsvCell,
  safeDisplayUrl,
  safeHttpsUrl,
  sanitizeMedicineNote,
} from './privacy.js';
import {
  isValidIsoDate,
  NON_CLINICAL_BOUNDARIES,
  validateCorrectionReport,
  validateDecisionInput,
  validateFollowUpEntry,
  validateSourceRecord,
} from './schema.js';

describe('schema validation', () => {
  it('validates real ISO calendar dates and rejects impossible ones', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-04-31')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every catalog source record', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThan(25);
    for (const src of OFFICIAL_SOURCES) {
      const check = validateSourceRecord(src);
      expect(check.valid, `${src.id}: ${check.errors.join('; ')}`).toBe(true);
    }
  });

  it('keeps non-clinical and non-government boundaries strictly false', () => {
    for (const value of Object.values(NON_CLINICAL_BOUNDARIES)) {
      expect(value).toBe(false);
    }
  });

  it('rejects invalid decision inputs and officiallyConfirmed local entries', () => {
    const validStates = STATE_PROFILES.map((s) => s.id);
    expect(
      validateDecisionInput(
        {
          stateId: 'INVALID',
          facilityTier: 'bad_tier',
          categoryId: 'bad_cat',
          localBodyType: 'bad_local',
          observedDate: '2026-02-30',
        },
        validStates,
      ).errors.length,
    ).toBeGreaterThanOrEqual(4);

    const entryCheck = validateFollowUpEntry({
      id: 'x1',
      shortLabel: 'PHC stock note',
      stateId: 'MH',
      facilityTier: 'phc',
      categoryId: 'formulary_stock_out',
      statusId: 'preparing_enquiry',
      observedDate: '2026-12-30',
      officiallyConfirmed: true,
    });
    expect(entryCheck.valid).toBe(false);
  });

  it('enforces HTTPS URLs and minimum length on correction reports', () => {
    expect(
      validateCorrectionReport({
        issueType: 'outdated_url',
        stateId: 'MH',
        summary: 'short',
        suggestedUrl: 'http://insecure.gov.in/',
      }).valid,
    ).toBe(false);

    expect(
      validateCorrectionReport({
        issueType: 'outdated_url',
        stateId: 'UP',
        summary: 'UPMSCL circular URL moved to updated HTTPS portal page.',
        suggestedUrl: 'https://upmscl.up.gov.in/',
      }).valid,
    ).toBe(true);
  });
});

describe('privacy minimization and clinical safety boundaries', () => {
  it('redacts sensitive health, identity, financial, and address data', () => {
    const raw =
      'Patient Name: Asha Devi, Aadhaar 2345 6789 0123, ABHA 12-3456-7890-1234, phone +91 9876543210, email test@example.com, UHID-998877, RX/2026/1122, OTP: 482910, IFSC SBIN0001234, UPI user@okaxis, Account 123456789012, bed no. 14, <script>alert(1)</script>';
    const clean = sanitizeMedicineNote(raw);

    expect(clean).not.toContain('Asha Devi');
    expect(clean).not.toContain('2345 6789 0123');
    expect(clean).not.toContain('12-3456-7890-1234');
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('test@example.com');
    expect(clean).not.toContain('UHID-998877');
    expect(clean).not.toContain('RX/2026/1122');
    expect(clean).not.toContain('482910');
    expect(clean).not.toContain('SBIN0001234');
    expect(clean).not.toContain('user@okaxis');
    expect(clean).not.toContain('123456789012');
    expect(clean).not.toContain('<script>');
  });

  it('detects sensitive categories without echoing raw sensitive values', () => {
    const findings = detectSensitivePatterns('Call 9876543210 with ABHA 12-3456-7890-1234 and OTP 554433');
    expect(findings.length).toBeGreaterThanOrEqual(2);
    expect(findings.join(' ')).not.toContain('9876543210');
    expect(findings.join(' ')).not.toContain('554433');
  });

  it('flags requests asking for medication substitution or dosage changes', () => {
    const subCheck = detectClinicalAdviceRequest('Which substitute medicine can I take instead?');
    expect(subCheck.flagged).toBe(true);
    expect(subCheck.matchedCategories).toContain('medication_substitution');

    const doseCheck = detectClinicalAdviceRequest('Should I stop my insulin or halve my dose?');
    expect(doseCheck.flagged).toBe(true);
    expect(doseCheck.matchedCategories).toContain('dosage_or_treatment_change');

    expect(detectClinicalAdviceRequest('How do I ask for an NA slip at the PHC counter?').flagged).toBe(false);
  });

  it('enforces HTTPS-only links and strips query strings/fragments', () => {
    expect(safeHttpsUrl('https://nhm.gov.in/path?token=secret#frag')).toBe(
      'https://nhm.gov.in/path?token=secret#frag',
    );
    expect(safeDisplayUrl('https://nhm.gov.in/path?token=secret#frag')).toBe(
      'https://nhm.gov.in/path',
    );
    expect(safeHttpsUrl('http://nhm.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('https://user:pass@nhm.gov.in/')).toBe('');
  });

  it('neutralizes CSV spreadsheet formula injection', () => {
    expect(escapeCsvCell('=CMD|"/c calc"!A0')).toBe('"\'=CMD|""/c calc""!A0"');
    expect(escapeCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCsvCell('Safe text')).toBe('"Safe text"');
  });
});

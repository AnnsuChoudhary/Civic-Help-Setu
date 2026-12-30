import { beforeEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  csvSafeCell,
  detectScopeWarnings,
  detectSensitiveData,
  safeOfficialHttpsUrl,
  sanitizePatientNote,
} from './privacy.js';
import {
  diffIsoDays,
  isValidIsoDate,
  validateCaseLogEntry,
  validateCorrectionReport,
  validateDecisionInput,
  validateSourceRecord,
} from './schema.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  STORAGE_KEY,
} from './storage.js';

describe('schema validation & calendar dates', () => {
  it('accepts real calendar dates and rejects impossible dates', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
    expect(diffIsoDays('2026-12-20', '2026-12-30')).toBe(10);
    expect(diffIsoDays('2026-02-30', '2026-12-30')).toBeNull();
  });

  it('validates every record inside OFFICIAL_SOURCES catalog', () => {
    for (const source of OFFICIAL_SOURCES) {
      const res = validateSourceRecord(source);
      expect(res.valid, `${source.id}: ${res.errors.join(', ')}`).toBe(true);
    }
  });

  it('enforces strict decision, case-log, and correction schemas', () => {
    expect(
      validateDecisionInput({
        stateId: 'DL',
        hospitalTier: 'district_hospital',
        issueCategory: 'medical_records_delay',
        localBodyType: 'municipal_corporation',
      }).valid,
    ).toBe(true);

    expect(
      validateDecisionInput({
        stateId: 'DL',
        hospitalTier: 'bad_tier',
        issueCategory: 'medical_records_delay',
        localBodyType: 'municipal_corporation',
      }).valid,
    ).toBe(false);

    expect(
      validateCaseLogEntry({
        id: '1',
        shortLabel: 'Valid label',
        stateId: 'DL',
        hospitalTier: 'district_hospital',
        issueCategory: 'medical_records_delay',
        localBodyType: 'municipal_corporation',
        statusId: 'preparing_documents',
        eventDate: '2026-12-20',
        officiallyConfirmed: true,
      }).valid,
    ).toBe(false);

    expect(
      validateCorrectionReport({
        issueType: 'broken_link',
        summary: 'Portal link moved to a new HTTPS official address.',
        suggestedOfficialUrl: 'http://not-https.gov.in/',
      }).valid,
    ).toBe(false);
  });
});

describe('privacy & safety controls', () => {
  it('redacts personal, identity, OTP, financial, and health-record identifiers', () => {
    const raw =
      'Patient Name: Ravi Kumar; OTP: 482910; ABHA 12-3456-7890-1234; Aadhaar 2345 6789 0123; Phone 9876543210; email ravi@example.com; UHID-554433; MLC-9988; IFSC SBIN0001234; UPI ravi@okicici; Acct 123456789012; Bed No: 12; Diagnosis: Dengue <script>alert(1)</script>';
    const clean = sanitizePatientNote(raw);
    expect(clean).not.toContain('Ravi Kumar');
    expect(clean).not.toContain('482910');
    expect(clean).not.toContain('12-3456-7890-1234');
    expect(clean).not.toContain('2345 6789 0123');
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('ravi@example.com');
    expect(clean).not.toContain('UHID-554433');
    expect(clean).not.toContain('MLC-9988');
    expect(clean).not.toContain('SBIN0001234');
    expect(clean).not.toContain('ravi@okicici');
    expect(clean).not.toContain('123456789012');
    expect(clean).not.toContain('Bed No: 12');
    expect(clean).not.toContain('Dengue');
    expect(clean).not.toContain('<script>');
    expect(detectSensitiveData(raw).length).toBeGreaterThanOrEqual(5);
  });

  it('flags emergency, legal-determination, and unsafe-evidence scope queries', () => {
    const codes = detectScopeWarnings(
      'Severe bleeding right now — is this medical negligence and should I secretly record?',
    ).map((w) => w.code);
    expect(codes).toContain('emergency_clinical');
    expect(codes).toContain('legal_determination');
    expect(codes).toContain('unsafe_evidence');
  });

  it('enforces HTTPS-only URLs and strips query/fragment strings', () => {
    expect(safeOfficialHttpsUrl('https://pgportal.gov.in/Home?id=123#top')).toBe(
      'https://pgportal.gov.in/Home',
    );
    expect(safeOfficialHttpsUrl('http://pgportal.gov.in/')).toBe('');
    expect(safeOfficialHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeOfficialHttpsUrl('https://user:pass@pgportal.gov.in/')).toBe('');
  });

  it('neutralizes CSV spreadsheet formulas', () => {
    expect(csvSafeCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(csvSafeCell('+1+1')).toBe(`"'+1+1"`);
    expect(csvSafeCell('@cmd')).toBe(`"'@cmd"`);
  });
});

describe('local storage recovery & redaction', () => {
  beforeEach(() => {
    clearWorkspaceState();
  });

  it('works cleanly with memory fallback when window is absent and recovers from corrupt payloads', () => {
    const saved = saveWorkspaceState({
      stateId: 'KL',
      hospitalTier: 'medical_college_tertiary',
      issueCategory: 'referral_transfer',
      localBodyType: 'gram_panchayat_rural',
      caseEntries: [
        {
          id: 'entry-1',
          shortLabel: 'Follow-up phone 9876543210',
          stateId: 'KL',
          hospitalTier: 'medical_college_tertiary',
          issueCategory: 'referral_transfer',
          localBodyType: 'gram_panchayat_rural',
          statusId: 'preparing_documents',
          eventDate: '2026-12-20',
          notes: 'UHID-778899',
          officiallyConfirmed: true,
        },
      ],
    });
    expect(saved.saved).toBe(true);
    const loaded = loadWorkspaceState();
    expect(loaded.stateId).toBe('KL');
    expect(loaded.caseEntries[0].shortLabel).not.toContain('9876543210');
    expect(loaded.caseEntries[0].notes).not.toContain('UHID-778899');
    expect(loaded.caseEntries[0].officiallyConfirmed).toBe(false);

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
      expect(loadWorkspaceState().stateId).toBe('DL');
    }
  });
});

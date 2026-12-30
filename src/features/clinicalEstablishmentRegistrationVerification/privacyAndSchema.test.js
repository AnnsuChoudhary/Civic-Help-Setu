// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  detectScopeBoundaryRequest,
  detectSensitivePatterns,
  escapeCsvCell,
  safeDisplayUrl,
  safeHttpsUrl,
  sanitizeClinicalNote,
} from './privacy.js';
import {
  diffIsoDays,
  isValidIsoDate,
  validateCorrectionReport,
  validateEvidenceEntry,
  validateSourceRecord,
} from './schema.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  STORAGE_KEY,
} from './storage.js';

describe('schema validation', () => {
  it('validates real calendar ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
    expect(diffIsoDays('2026-12-01', '2026-12-30')).toBe(29);
    expect(diffIsoDays('bad', '2026-12-30')).toBeNull();
  });

  it('validates source records and rejects bad dataKind or invalid date', () => {
    expect(
      validateSourceRecord({
        id: 's1',
        title: 'Title',
        authority: 'Auth',
        geography: 'India',
        ruleVersion: 'v1',
        dataKind: 'official_reference',
        lastVerifiedDate: '2026-12-01',
      }).valid,
    ).toBe(true);

    const invalid = validateSourceRecord({
      id: 's2',
      title: 'Title',
      authority: 'Auth',
      geography: 'India',
      ruleVersion: 'v1',
      dataKind: 'untrusted',
      lastVerifiedDate: '2026-02-30',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('validates evidence entries including date ordering', () => {
    const res = validateEvidenceEntry({
      shortLabel: 'Clinic rate board check',
      stateId: 'UP',
      facilityType: 'outpatient_clinic',
      issueCategory: 'missing_rate_display',
      localBodyType: 'municipal_corporation',
      statusId: 'preparing_evidence',
      observedDate: '2026-12-20',
      nextReviewDate: '2026-12-10',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.nextReviewDate).toBeTruthy();

    const shortLabel = validateEvidenceEntry({
      shortLabel: 'Hi',
      stateId: 'UP',
      facilityType: 'outpatient_clinic',
      issueCategory: 'missing_rate_display',
      localBodyType: 'municipal_corporation',
      statusId: 'preparing_evidence',
      observedDate: '2026-12-20',
      nextReviewDate: '',
    });
    expect(shortLabel.valid).toBe(false);
    expect(shortLabel.errors.shortLabel).toBeTruthy();
  });

  it('validates correction reports', () => {
    expect(
      validateCorrectionReport({
        issueType: 'outdated_rule',
        summary: 'Short',
        suggestedUrl: 'javascript:alert(1)',
      }).valid,
    ).toBe(false);
  });
});

describe('privacy & redaction', () => {
  it('redacts personal, clinical, financial, registration, and HTML payloads', () => {
    const raw =
      '<script>alert(1)</script> Patient name: Anita Rao, ABHA 12-3456-7890-1234, OTP: 482910, ' +
      'REG-2026-445566, IFSC SBIN0001234, anita@ybl, a/c 123456789012, bed no 14B, ' +
      'phone 9876543210, email anita.rao@example.org';
    const sanitized = sanitizeClinicalNote(raw);
    expect(sanitized).not.toContain('<script>');
    expect(sanitized).not.toContain('Anita Rao');
    expect(sanitized).not.toContain('12-3456-7890-1234');
    expect(sanitized).not.toContain('482910');
    expect(sanitized).not.toContain('REG-2026-445566');
    expect(sanitized).not.toContain('SBIN0001234');
    expect(sanitized).not.toContain('anita@ybl');
    expect(sanitized).not.toContain('123456789012');
    expect(sanitized).not.toContain('14B');
    expect(sanitized).not.toContain('9876543210');
    expect(sanitized).not.toContain('anita.rao@example.org');

    const findings = detectSensitivePatterns(raw);
    expect(findings.length).toBeGreaterThanOrEqual(5);
    expect(findings.join(' ')).not.toContain('Anita Rao');
    expect(findings.join(' ')).not.toContain('9876543210');
  });

  it('detects legal-determination, emergency/clinical, and covert-recording queries', () => {
    expect(detectScopeBoundaryRequest('Is this medical negligence and will I win?').categories).toContain(
      'legal_determination',
    );
    expect(detectScopeBoundaryRequest('Patient has chest pain and is unconscious').categories).toContain(
      'clinical_or_emergency',
    );
    expect(detectScopeBoundaryRequest('Can I secretly record with a hidden camera?').categories).toContain(
      'covert_evidence_risk',
    );
    expect(detectScopeBoundaryRequest('Where is the official rate display rule?').flagged).toBe(false);
  });

  it('enforces HTTPS-only URLs and strips query/fragment', () => {
    expect(safeHttpsUrl('http://mohfw.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('data:text/html,hi')).toBe('');
    expect(safeDisplayUrl('https://www.clinicalestablishments.gov.in/page?id=99#top')).toBe(
      'https://www.clinicalestablishments.gov.in/page',
    );
  });

  it('neutralizes CSV spreadsheet formula injection', () => {
    expect(escapeCsvCell('=1+1')).toBe(`"'=1+1"`);
    expect(escapeCsvCell('+cmd')).toBe(`"'+cmd"`);
    expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
    expect(escapeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell('safe "value"')).toBe('"safe ""value"""');
  });
});

describe('storage persistence & recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearWorkspaceState();
  });

  it('persists redacted state locally and clears cleanly', () => {
    saveWorkspaceState({
      stateId: 'KA',
      facilityType: 'diagnostic_lab_imaging',
      issueCategory: 'billing_receipt_dispute',
      localBodyType: 'municipal_corporation',
      checkedDocIds: ['doc-facility-identity'],
      evidenceEntries: [
        {
          id: 'e-1',
          shortLabel: 'Lab receipt check',
          stateId: 'KA',
          facilityType: 'diagnostic_lab_imaging',
          issueCategory: 'billing_receipt_dispute',
          localBodyType: 'municipal_corporation',
          statusId: 'preparing_evidence',
          observedDate: '2026-12-20',
          nextReviewDate: '',
          notes: 'Call 9876543210 about BILL-123456',
          provenance: 'user_entered_local_only',
          officiallyConfirmed: true,
        },
      ],
    });

    const loaded = loadWorkspaceState();
    expect(loaded.stateId).toBe('KA');
    expect(loaded.evidenceEntries).toHaveLength(1);
    expect(loaded.evidenceEntries[0].notes).not.toContain('9876543210');
    expect(loaded.evidenceEntries[0].notes).not.toContain('BILL-123456');
    expect(loaded.evidenceEntries[0].officiallyConfirmed).toBe(false);

    clearWorkspaceState();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(loadWorkspaceState().evidenceEntries).toHaveLength(0);
  });

  it('recovers gracefully from corrupt localStorage JSON', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupt json!!!');
    const loaded = loadWorkspaceState();
    expect(loaded.stateId).toBe('UP');
    expect(loaded.evidenceEntries).toEqual([]);
  });
});

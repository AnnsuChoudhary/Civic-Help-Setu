import { describe, it, expect } from 'vitest';
import {
  OFFICIAL_SOURCES,
  SAMPLE_CASES,
  VERSIONED_NOTICES,
} from './catalog.js';
import {
  detectSensitiveEntries,
  maskReferenceCode,
  redactExamText,
  safeOfficialUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCandidateDraft,
  validateNoticeRecord,
  validateSourceRecord,
} from './schema.js';

describe('privacy helpers', () => {
  it('redacts personal data, bank details, OTPs, DOB, and exam reference numbers', () => {
    const sample =
      'Call 9876543210 or mail test@example.org. Aadhaar 2345 6789 0123 PAN ABCDE1234F IFSC SBIN0001234 OTP: 482910 Roll No: MH202699887 DOB: 12/05/1998 A/C 123456789012';
    const redacted = redactExamText(sample);
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('test@example.org');
    expect(redacted).not.toContain('2345 6789 0123');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('MH202699887');
    expect(redacted).not.toContain('12/05/1998');
    expect(redacted).not.toContain('123456789012');
    expect(redacted).toContain('[REDACTED_');
  });

  it('strips HTML/script tags from user notes', () => {
    const out = redactExamText('Hello <script>alert(1)</script> world');
    expect(out).not.toContain('<script>');
    expect(out).toContain('Hello');
    expect(out).toContain('world');
  });

  it('masks real reference codes idempotently while keeping DEMO labels readable', () => {
    expect(maskReferenceCode('DEMO-MH-SAMPLE')).toBe('DEMO-MH-SAMPLE');
    expect(maskReferenceCode('MPSC202600129')).toBe('••••-29');
    expect(maskReferenceCode('••••-29')).toBe('••••-29');
    expect(maskReferenceCode('AB12')).toBe('••••');
    expect(maskReferenceCode('••••')).toBe('••••');
    expect(maskReferenceCode('')).toBe('');
  });

  it('detects sensitive entries in free text', () => {
    const hits = detectSensitiveEntries('My IFSC SBIN0001234 and phone 9876543210');
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(detectSensitiveEntries('Bring original disability certificate')).toEqual([]);
  });

  it('rejects unsafe URL protocols', () => {
    expect(safeOfficialUrl('https://mpsc.gov.in')).toBe('https://mpsc.gov.in/');
    expect(safeOfficialUrl('javascript:alert(1)')).toBe('');
    expect(safeOfficialUrl('data:text/html,<script>x</script>')).toBe('');
    expect(safeOfficialUrl('not-a-url')).toBe('');
  });
});

describe('catalog provenance and schema integrity', () => {
  it('validates ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every official source record and ensures no fake official integration flag', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(10);
    for (const source of OFFICIAL_SOURCES) {
      const result = validateSourceRecord(source);
      expect(result, `Source ${source.id} failed: ${result.errors.join(', ')}`).toEqual({
        valid: true,
        errors: [],
      });
    }
  });

  it('validates every versioned notice record including superseded chains', () => {
    const noticeIds = new Set(VERSIONED_NOTICES.map((n) => n.id));
    for (const notice of VERSIONED_NOTICES) {
      const result = validateNoticeRecord(notice);
      expect(result, `Notice ${notice.id} failed: ${result.errors.join(', ')}`).toEqual({
        valid: true,
        errors: [],
      });
      if (notice.supersedesId) {
        expect(noticeIds.has(notice.supersedesId)).toBe(true);
      }
      if (notice.supersededById) {
        expect(noticeIds.has(notice.supersededById)).toBe(true);
      }
    }
  });

  it('ensures sample fixtures contain no real sensitive data patterns', () => {
    for (const sample of SAMPLE_CASES) {
      expect(sample.dataKind).toBe('illustrative_demo');
      expect(detectSensitiveEntries(sample.draft.notes)).toEqual([]);
      expect(detectSensitiveEntries(sample.draft.referenceLabel)).toEqual([]);
      expect(detectSensitiveEntries(sample.draft.candidateAlias)).toEqual([]);
    }
  });

  it('validates candidate draft rules and emits TA warning when unconfirmed', () => {
    expect(validateCandidateDraft(null).valid).toBe(false);

    const missingBand = validateCandidateDraft({
      examBodyId: 'mpsc',
      workflowType: 'disability-accommodation',
      disabilityBand: '',
    });
    expect(missingBand.valid).toBe(false);
    expect(missingBand.fieldErrors.disabilityBand).toBeTruthy();

    const missingAdmitField = validateCandidateDraft({
      examBodyId: 'kpsc',
      workflowType: 'admit-card-correction',
      admitCardField: '',
    });
    expect(missingAdmitField.valid).toBe(false);
    expect(missingAdmitField.fieldErrors.admitCardField).toBeTruthy();

    const taUnconfirmed = validateCandidateDraft({
      examBodyId: 'uppsc',
      workflowType: 'travel-reimbursement',
      taClauseConfirmed: false,
    });
    expect(taUnconfirmed.valid).toBe(true);
    expect(taUnconfirmed.warnings.some((w) => w.includes('NOT automatic'))).toBe(true);
  });
});

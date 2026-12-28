import { describe, it, expect } from 'vitest';
import { DEMO_WARD_RECORDS, OFFICIAL_SOURCE_REFERENCES } from './catalog.js';
import {
  redactDraftObject,
  redactDustText,
  safeHttpUrl,
  sanitizeUserReferenceUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateComplaintDraft,
  validateSourceReference,
  validateWardRecord,
} from './schema.js';

describe('privacy helpers', () => {
  it('redacts phone numbers, emails, vehicle plates, GPS coordinates, OTPs, IFSC, UPI, and local refs', () => {
    const sample =
      'Call +91 9876543210 or mail citizen@example.com about DL-01-AB-1234 at 28.6139N, 77.2090E OTP 482910 IFSC SBIN0001234 user@oksbi ref DUST-2026-9988';
    const res = redactDustText(sample);
    expect(res.wasRedacted).toBe(true);
    expect(res.text).not.toContain('9876543210');
    expect(res.text).not.toContain('citizen@example.com');
    expect(res.text).not.toContain('DL-01-AB-1234');
    expect(res.text).not.toContain('28.6139');
    expect(res.text).not.toContain('482910');
    expect(res.text).not.toContain('SBIN0001234');
    expect(res.text).not.toContain('user@oksbi');
    expect(res.text).not.toContain('DUST-2026-9988');
  });

  it('rejects unsafe URL protocols and strips query strings/fragments from user-entered URLs', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeHttpUrl('https://user:pass@cpcb.gov.in/')).toBe('');
    expect(safeHttpUrl('https://cpcb.gov.in/')).toBe('https://cpcb.gov.in/');
    expect(sanitizeUserReferenceUrl('https://dpcc.delhi.gov.in/notice?ref=abc123#top')).toBe(
      'https://dpcc.delhi.gov.in/notice',
    );
  });

  it('forces local-only, unsubmitted, non-official flags on redacted drafts', () => {
    const { draft, redactedFields } = redactDraftObject({
      wardOrCorridor: 'Ward 104',
      observationSummary: 'Uncovered sand pile near gate, phone 9988776655',
      externalUrl: 'https://mcdonline.nic.in/doc?session=xyz',
      officialStatus: 'verified',
      isSubmitted: true,
      isOfficialFinding: true,
    });
    expect(draft.officialStatus).toBe('unverified_local_draft');
    expect(draft.isSubmitted).toBe(false);
    expect(draft.isOfficialFinding).toBe(false);
    expect(draft.observationSummary).not.toContain('9988776655');
    expect(draft.externalUrl).toBe('https://mcdonline.nic.in/doc');
    expect(redactedFields).toEqual(expect.arrayContaining(['observationSummary', 'externalUrl']));
  });
});

describe('schema validation', () => {
  it('validates ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every bundled official source reference', () => {
    expect(OFFICIAL_SOURCE_REFERENCES.length).toBeGreaterThanOrEqual(15);
    for (const source of OFFICIAL_SOURCE_REFERENCES) {
      const result = validateSourceReference(source);
      expect(result.valid, `Invalid source ${source.id}: ${result.errors.join(', ')}`).toBe(true);
    }
  });

  it('validates every bundled demo ward record', () => {
    expect(DEMO_WARD_RECORDS.length).toBeGreaterThanOrEqual(10);
    for (const record of DEMO_WARD_RECORDS) {
      const result = validateWardRecord(record);
      expect(result.valid, `Invalid demo record ${record.id}: ${result.errors.join(', ')}`).toBe(true);
    }
  });

  it('blocks citizen reports from claiming verified status or official finding status', () => {
    const result = validateWardRecord({
      id: 'bad-citizen',
      title: 'Tampered report',
      state: 'DL',
      district: 'Central Delhi',
      ward: 'Ward 1',
      dataKind: 'illustrative_demo',
      recordCategory: 'citizen_report',
      verificationStatus: 'verified',
      isOfficialFinding: true,
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        'Unverified citizen reports cannot carry verified official status.',
        'Unverified citizen reports cannot be marked as official findings.',
      ]),
    );
  });

  it('validates complaint-preparation draft requirements and unsafe URLs', () => {
    const invalid = validateComplaintDraft({
      state: '',
      department: '',
      wardOrCorridor: 'ab',
      observedDate: 'bad-date',
      observationSummary: 'too short',
      externalUrl: 'javascript:alert(1)',
      privacyConfirmed: false,
    });
    expect(invalid.valid).toBe(false);
    expect(Object.keys(invalid.errors)).toEqual(
      expect.arrayContaining([
        'state',
        'department',
        'wardOrCorridor',
        'observedDate',
        'observationSummary',
        'externalUrl',
        'privacyConfirmed',
      ]),
    );

    const valid = validateComplaintDraft({
      state: 'DL',
      department: 'municipal',
      wardOrCorridor: 'Ward 104 near bus shelter',
      observedDate: '2026-12-20',
      observationSummary: 'Visible dry rubble left uncovered along the public footpath edge.',
      externalUrl: 'https://mcdonline.nic.in/',
      privacyConfirmed: true,
    });
    expect(valid.valid).toBe(true);
  });
});

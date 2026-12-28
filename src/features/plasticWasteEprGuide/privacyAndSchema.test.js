import { describe, expect, it } from 'vitest';
import {
  DATA_KINDS,
  DEMO_EPR_RECORDS,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import { redactDraftObject, redactEprText, safeHttpUrl } from './privacy.js';
import {
  isValidIsoDate,
  validateEprRecord,
  validateSourceReference,
  validateVerificationDraft,
} from './schema.js';

describe('plasticWasteEprGuide privacy & schema', () => {
  it('redacts EPR refs, GSTIN, CIN, PII, OTP, IFSC, UPI, plates, and scripts', () => {
    const sample =
      '<script>alert(1)</script>Ref EPR-2026-99881, GSTIN 27ABCDE1234F1Z5, CIN U12345MH2020PTC123456, ' +
      'email test@example.org, phone 9876543210, OTP 482910, IFSC SBIN0001234, UPI user@oksbi, ' +
      'vehicle MH12AB1234, coords 18.5204N 73.8567E';
    const { text, wasRedacted } = redactEprText(sample);
    expect(wasRedacted).toBe(true);
    expect(text).not.toContain('<script>');
    expect(text).not.toContain('EPR-2026-99881');
    expect(text).not.toContain('27ABCDE1234F1Z5');
    expect(text).not.toContain('U12345MH2020PTC123456');
    expect(text).not.toContain('test@example.org');
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('482910');
    expect(text).not.toContain('SBIN0001234');
    expect(text).not.toContain('user@oksbi');
    expect(text).not.toContain('MH12AB1234');
    expect(text).not.toContain('18.5204N');
  });

  it('rejects unsafe URL protocols and embedded credentials', () => {
    expect(safeHttpUrl('https://epr.cpcb.gov.in/')).toBe('https://epr.cpcb.gov.in/');
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,hi')).toBe('');
    expect(safeHttpUrl('https://user:pass@epr.cpcb.gov.in/')).toBe('');
  });

  it('redacts unsafe customSourceUrl inside drafts', () => {
    const { draft, redactedFields } = redactDraftObject({
      customSourceUrl: 'javascript:alert(1)',
      observationNote: 'Checked public disclosure entry.',
    });
    expect(draft.customSourceUrl).toBe('');
    expect(redactedFields).toContain('customSourceUrl');
  });

  it('validates ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-28')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('28-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every official source reference in the catalog', () => {
    for (const ref of OFFICIAL_SOURCE_REFERENCES) {
      const result = validateSourceReference(ref);
      expect(result.valid, `${ref.id}: ${result.errors.join(', ')}`).toBe(true);
      expect(ref.dataKind).toBe(DATA_KINDS.OFFICIAL_REFERENCE);
    }
  });

  it('validates every illustrative demo record in the catalog', () => {
    for (const record of DEMO_EPR_RECORDS) {
      const result = validateEprRecord(record);
      expect(result.valid, `${record.id}: ${result.errors.join(', ')}`).toBe(true);
      expect(record.dataKind).toBe(DATA_KINDS.ILLUSTRATIVE_DEMO);
    }
  });

  it('validates local verification draft fields and enforces privacy acknowledgement', () => {
    const invalid = validateVerificationDraft({
      role: 'citizen',
      recordType: 'registration',
      state: '',
      footprint: 'unsure',
      customSourceUrl: 'ftp://bad.example.com',
      checkedDate: '2026-99-99',
      observationNote: 'short',
      privacyAck: false,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.state).toBeTruthy();
    expect(invalid.errors.customSourceUrl).toBeTruthy();
    expect(invalid.errors.checkedDate).toBeTruthy();
    expect(invalid.errors.observationNote).toBeTruthy();
    expect(invalid.errors.privacyAck).toBeTruthy();

    const valid = validateVerificationDraft({
      role: 'pibo',
      recordType: 'epr_certificate',
      state: 'Maharashtra',
      footprint: 'multi_state',
      customSourceUrl: 'https://epr.cpcb.gov.in/',
      checkedDate: '2026-12-28',
      observationNote: 'Checked public disclosure reporting period on official CPCB portal.',
      privacyAck: true,
    });
    expect(valid.valid).toBe(true);
  });
});

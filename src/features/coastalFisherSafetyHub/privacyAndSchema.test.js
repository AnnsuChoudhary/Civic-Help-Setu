import { describe, expect, it } from 'vitest';
import {
  EMERGENCY_CONTACTS,
  OFFICIAL_SOURCES,
  SAMPLE_NOTICES,
} from './catalog.js';
import {
  getSafeEmergencyHref,
  getSafeSourceHref,
  maskReferenceCode,
  redactFisherText,
} from './privacy.js';
import {
  DATA_KINDS,
  isOfficialGovernmentUrl,
  isValidIsoDate,
  isValidIsoDateTime,
  validateEmergencyContact,
  validateNoticeRecord,
  validateOfficialSource,
  validateTrackerDraft,
} from './schema.js';

describe('schema & catalog integrity', () => {
  it('validates every official source as https .gov.in / .nic.in with official_reference dataKind', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(10);
    for (const source of OFFICIAL_SOURCES) {
      const result = validateOfficialSource(source);
      expect(result.valid, `${source.id}: ${result.errors.join(', ')}`).toBe(true);
      expect(source.dataKind).toBe(DATA_KINDS.OFFICIAL_REFERENCE);
    }
  });

  it('validates every sample notice and confirms all are labeled illustrative_demo', () => {
    expect(SAMPLE_NOTICES.length).toBeGreaterThanOrEqual(8);
    for (const notice of SAMPLE_NOTICES) {
      const result = validateNoticeRecord(notice);
      expect(result.valid, `${notice.id}: ${result.errors.join(', ')}`).toBe(true);
      expect(notice.dataKind).toBe(DATA_KINDS.ILLUSTRATIVE_DEMO);
    }
  });

  it('validates every emergency contact record', () => {
    for (const contact of EMERGENCY_CONTACTS) {
      const result = validateEmergencyContact(contact);
      expect(result.valid, `${contact.id}: ${result.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects non-official, http, javascript:, and credentialed URLs', () => {
    expect(isOfficialGovernmentUrl('https://incois.gov.in/')).toBe(true);
    expect(isOfficialGovernmentUrl('https://sachet.ndma.gov.in/')).toBe(true);
    expect(isOfficialGovernmentUrl('https://jansunwai.up.nic.in/')).toBe(true);
    expect(isOfficialGovernmentUrl('http://incois.gov.in/')).toBe(false);
    expect(isOfficialGovernmentUrl('https://example.com/alert')).toBe(false);
    expect(isOfficialGovernmentUrl('https://gov.in.evil.example/')).toBe(false);
    expect(isOfficialGovernmentUrl('javascript:alert(1)')).toBe(false);
    expect(getSafeSourceHref('javascript:alert(1)')).toBe('');
    expect(getSafeSourceHref('https://user:pass@incois.gov.in/')).toBe('');
  });

  it('validates ISO dates and timestamps strictly', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDateTime('2026-12-27T11:30:00+05:30')).toBe(true);
    expect(isValidIsoDateTime('2026-12-27')).toBe(false);
    expect(isValidIsoDateTime('not-a-date')).toBe(false);
  });

  it('rejects notices whose expiresAt precedes issuedAt', () => {
    const res = validateNoticeRecord({
      ...SAMPLE_NOTICES[0],
      issuedAt: '2026-12-28T10:00:00+05:30',
      expiresAt: '2026-12-27T10:00:00+05:30',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('earlier'))).toBe(true);
  });

  it('validates tracker drafts and flags invalid dates or short notes/refs', () => {
    expect(
      validateTrackerDraft({
        state: '',
        situation: 'bad_type',
        checkedDate: '2026-99-99',
        referenceCode: '12',
        note: 'abc',
      }).valid
    ).toBe(false);

    expect(
      validateTrackerDraft({
        state: 'Kerala',
        situation: 'weather_ocean_alert',
        checkedDate: '2026-12-27',
        referenceCode: 'INCOIS-2026-4821',
        note: 'Checked bulletin before leaving harbour.',
      }).valid
    ).toBe(true);
  });
});

describe('privacy redaction & reference masking', () => {
  it('redacts vessel IDs, harbour passes, crew names, Aadhaar, phone, email, OTP, bank/IFSC, UPI, and GPS', () => {
    const sample =
      'Crew Suresh Nair vessel IND-KL-01-MM-4567 harbour pass HP-9921 call 9876543210 email fisher@example.com Aadhaar 2345 6789 0123 OTP: 482910 IFSC SBIN0001234 upi test@okaxis 12.9716, 77.5946 12°58\'N 77°35\'E';
    const result = redactFisherText(sample);
    expect(result.wasRedacted).toBe(true);
    expect(result.text).not.toContain('Suresh Nair');
    expect(result.text).not.toContain('IND-KL-01-MM-4567');
    expect(result.text).not.toContain('HP-9921');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('fisher@example.com');
    expect(result.text).not.toContain('2345 6789 0123');
    expect(result.text).not.toContain('482910');
    expect(result.text).not.toContain('SBIN0001234');
    expect(result.text).not.toContain('test@okaxis');
    expect(result.text).not.toContain('12.9716');
    expect(result.text).toContain('[REDACTED_VESSEL_ID]');
    expect(result.text).toContain('[REDACTED_PERMIT_ID]');
    expect(result.text).toContain('[REDACTED_PHONE]');
  });

  it('strips HTML/script payloads from free-text notes', () => {
    const res = redactFisherText('<script>alert(1)</script>Checked harbour notice.');
    expect(res.text).not.toContain('<script>');
    expect(res.text).toContain('Checked harbour notice.');
  });

  it('masks reference codes without exposing full raw identifier', () => {
    expect(maskReferenceCode('INCOIS-2026-4821').masked).toBe('************4821');
    expect(maskReferenceCode('AB12').masked).toBe('****');
    expect(maskReferenceCode('').present).toBe(false);
  });

  it('builds safe tel: links and rejects invalid phone strings', () => {
    expect(getSafeEmergencyHref('1554')).toBe('tel:1554');
    expect(getSafeEmergencyHref('0471 2960896')).toBe('tel:04712960896');
    expect(getSafeEmergencyHref('javascript:alert(1)')).toBe('');
  });
});

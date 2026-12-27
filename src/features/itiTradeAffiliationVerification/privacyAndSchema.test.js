import { describe, expect, it } from 'vitest';
import {
  ILLUSTRATIVE_ITI_RECORDS,
  INITIAL_DEMO_REPORTS,
  JURISDICTION_AUTHORITIES,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import {
  detectSensitiveData,
  isSafeHttpUrl,
  redactSensitiveText,
  validateInstituteCodeInput,
} from './privacy.js';
import {
  isValidIsoDate,
  validateItiRecord,
  validateOfficialSource,
  validateReportDraft,
} from './schema.js';

describe('privacy & schema validation', () => {
  it('validates all official source references and forbids live-feed claims', () => {
    for (const src of OFFICIAL_SOURCE_REFERENCES) {
      const res = validateOfficialSource(src);
      expect(res.valid, `${src.id}: ${res.errors.join(', ')}`).toBe(true);
      expect(src.isLiveFeedConnected).toBe(false);
    }

    const bad = validateOfficialSource({
      dataKind: 'official_reference',
      title: 'Fake live',
      authority: 'Demo',
      url: 'javascript:alert(1)',
      lastVerifiedAt: '2026-13-40',
      isLiveFeedConnected: true,
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('validates all illustrative ITI records and ensures zero personal data in fixtures', () => {
    for (const rec of ILLUSTRATIVE_ITI_RECORDS) {
      const res = validateItiRecord(rec);
      expect(res.valid, `${rec.id}: ${res.errors.join(', ')}`).toBe(true);
      expect(detectSensitiveData(rec.instituteName).safe).toBe(true);
      expect(detectSensitiveData(rec.conflictNote).safe).toBe(true);
    }
    for (const rpt of INITIAL_DEMO_REPORTS) {
      expect(detectSensitiveData(rpt.summary).safe).toBe(true);
    }
    for (const auth of JURISDICTION_AUTHORITIES) {
      expect(isSafeHttpUrl(auth.primaryUrl)).toBe(true);
      expect(isValidIsoDate(auth.lastVerifiedAt)).toBe(true);
    }
  });

  it('redacts OTPs, passwords, bank accounts, IFSC, UPI, Aadhaar, PAN, phone, email, and trainee roll refs', () => {
    const sample =
      'OTP: 482910 password=secret! A/c 123456789012 SBIN0001234 user@okaxis 9876543210 test@example.org ABCDE1234F Roll No: 24ITI99881';
    const result = redactSensitiveText(sample);
    expect(result.hadSensitiveData).toBe(true);
    expect(result.text).not.toContain('482910');
    expect(result.text).not.toContain('secret!');
    expect(result.text).not.toContain('123456789012');
    expect(result.text).not.toContain('SBIN0001234');
    expect(result.text).not.toContain('user@okaxis');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('test@example.org');
    expect(result.text).not.toContain('ABCDE1234F');
    expect(result.text).not.toContain('24ITI99881');
  });

  it('validates public MIS/DGT institute code format and rejects personal identifiers', () => {
    expect(validateInstituteCodeInput('GR27000101-DEMO').valid).toBe(true);
    expect(validateInstituteCodeInput('').valid).toBe(true);
    expect(validateInstituteCodeInput('9876543210').valid).toBe(false);
    expect(validateInstituteCodeInput('234567890123').valid).toBe(false);
    expect(validateInstituteCodeInput('abc@example.com').valid).toBe(false);
  });

  it('validates report draft fields and rejects claimed official submission', () => {
    const bad = validateReportDraft({
      recordId: '',
      categoryId: 'invalid',
      observedAt: '2026-02-31',
      summary: 'too short',
      instituteCode: '9876543210',
      officialStatus: 'submitted_to_govt',
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.recordId).toBeTruthy();
    expect(bad.errors.categoryId).toBeTruthy();
    expect(bad.errors.observedAt).toBeTruthy();
    expect(bad.errors.summary).toBeTruthy();
    expect(bad.errors.instituteCode).toBeTruthy();
    expect(bad.errors.officialStatus).toBeTruthy();

    const good = validateReportDraft({
      recordId: 'iti-mh-pune-elec',
      categoryId: 'missing_equipment',
      observedAt: '2026-12-20',
      summary: 'Workshop tool count differs from official Bharat Skills syllabus norm.',
      instituteCode: 'GR27000101-DEMO',
      officialStatus: 'not_submitted_local_draft',
    });
    expect(good.valid).toBe(true);
  });
});

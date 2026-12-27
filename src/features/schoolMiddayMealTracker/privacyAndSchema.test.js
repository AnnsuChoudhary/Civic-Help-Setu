import { describe, expect, it } from 'vitest';
import {
  DEMO_INSPECTIONS_AND_OBSERVATIONS,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  detectSensitiveData,
  isSafeHttpUrl,
  maskReferenceCode,
  redactSensitiveText,
  sanitizeComplaintDraft,
} from './privacy.js';
import {
  isValidIsoDate,
  validateComplaintDraft,
  validateInspectionRecord,
  validateOfficialSource,
} from './schema.js';

describe('privacy & student identity protection (#6490)', () => {
  it('redacts student roll numbers, names, medical notes, Aadhaar, phones, emails, and credentials', () => {
    const sample =
      'Student Aarav Kumar (roll no: 24A-109, admission no 88421) diagnosed with severe peanut allergy; contact 9876543210, parent@example.org, 1234 5678 9012, otp: 482910, password=secret123, upi rahul@oksbi, IFSC SBIN0001234';
    const res = redactSensitiveText(sample);
    expect(res.hadSensitiveData).toBe(true);
    expect(res.text).not.toContain('Aarav Kumar');
    expect(res.text).not.toContain('24A-109');
    expect(res.text).not.toContain('88421');
    expect(res.text).not.toContain('9876543210');
    expect(res.text).not.toContain('parent@example.org');
    expect(res.text).not.toContain('1234 5678 9012');
    expect(res.text).not.toContain('482910');
    expect(res.text).not.toContain('secret123');
    expect(res.text).not.toContain('rahul@oksbi');
    expect(res.text).not.toContain('SBIN0001234');
    expect(res.text).toContain('[REDACTED_STUDENT_ID]');
    expect(res.text).toContain('[REDACTED_HEALTH_INFO]');
    expect(res.text).toContain('[REDACTED_OTP]');
    expect(res.text).toContain('[REDACTED_CREDENTIAL]');
  });

  it('masks complaint reference codes safely without exposing the full code', () => {
    expect(maskReferenceCode('PGMS-2026-8472')).toBe('**********8472');
    expect(maskReferenceCode('AB12')).toBe('***2');
    expect(maskReferenceCode('')).toBe('');
  });

  it('blocks unsafe URL schemes and accepts HTTPS URLs', () => {
    expect(isSafeHttpUrl('https://pmposhan.education.gov.in/')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
  });

  it('sanitizes drafts and strips sensitive text entered in referenceCode', () => {
    const res = sanitizeComplaintDraft({
      state: 'Delhi',
      schoolLabel: 'Sample Block A school',
      summary: 'No meal served; student Rohan Sharma noticed it',
      referenceCode: '9876543210',
      evidenceNote: 'Checked board notice',
      statusNote: 'Waiting reply',
    });
    expect(res.hadSensitiveData).toBe(true);
    expect(res.draft.referenceCode).toBe('');
    expect(res.draft.summary).not.toContain('Rohan Sharma');
    expect(res.draft.officialStatus).toBe('not_verified_by_civic_help_setu');
  });

  it('detects clean non-identifying summaries as safe', () => {
    const res = detectSensitiveData('No meal was served on Wednesday during the noon session.');
    expect(res.safe).toBe(true);
    expect(res.findings).toEqual([]);
  });
});

describe('schema validation & catalog provenance (#6490)', () => {
  it('validates every official source in OFFICIAL_SOURCES with zero errors', () => {
    for (const src of OFFICIAL_SOURCES) {
      const check = validateOfficialSource(src);
      expect(check.valid, `${src.id}: ${check.errors.join(', ')}`).toBe(true);
    }
  });

  it('validates every inspection & community observation sample record with zero errors', () => {
    for (const rec of DEMO_INSPECTIONS_AND_OBSERVATIONS) {
      const check = validateInspectionRecord(rec);
      expect(check.valid, `${rec.id}: ${check.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects community observations that attach an official sourceUrl', () => {
    const check = validateInspectionRecord({
      id: 'OBS-BAD-1',
      recordType: 'community_observation',
      sourceUrl: 'https://www.edudel.nic.in/',
      observedDate: '2026-12-10',
      summary: 'Test observation note.',
    });
    expect(check.valid).toBe(false);
    expect(check.errors.join(' ')).toContain('must not attach an official government sourceUrl');
  });

  it('validates strict ISO calendar dates', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates complaint drafts and blocks missing summaries, future dates, and bad refs', () => {
    const bad = validateComplaintDraft(
      {
        state: 'Delhi',
        schoolType: 'government',
        categoryId: 'meal_not_served',
        observedDate: '2027-01-15',
        summary: 'Too short',
        referenceCode: '9876543210',
      },
      { asOfDate: '2026-12-27' },
    );
    expect(bad.valid).toBe(false);
    expect(bad.errors.observedDate).toContain('future');
    expect(bad.errors.summary).toContain('15 characters');
    expect(bad.errors.referenceCode).toBeTruthy();

    const good = validateComplaintDraft(
      {
        state: 'Delhi',
        schoolType: 'government',
        categoryId: 'meal_not_served',
        observedDate: '2026-12-20',
        summary: 'No cooked meal was served during the scheduled Monday noon session.',
        referenceCode: 'PGMS-2026-8472',
      },
      { asOfDate: '2026-12-27' },
    );
    expect(good.valid).toBe(true);
    expect(good.errors).toEqual({});
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactFoodSafetyNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
  sanitizePublicFssaiNumber,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCorrectionDraft,
  validateFollowUpDraft,
  validateFssaiInput,
  validateSourceRecord,
} from './schema.js';
import { clearGuideState, loadGuideState, saveGuideState } from './storage.js';

describe('schema validation', () => {
  it('validates real ISO calendar dates and rejects impossible ones', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2026-02-31')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every catalog source record', () => {
    for (const source of OFFICIAL_SOURCES) {
      const check = validateSourceRecord(source);
      expect(check.valid, `${source.id}: ${check.errors.join(', ')}`).toBe(true);
    }
  });

  it('validates FSSAI input, follow-up drafts, and correction drafts', () => {
    expect(validateFssaiInput('').valid).toBe(false);
    expect(validateFssaiInput('1'.repeat(45)).valid).toBe(false);
    expect(validateFssaiInput('11523012000789').valid).toBe(true);

    expect(validateFollowUpDraft({ shortLabel: 'ab' }).valid).toBe(false);
    expect(
      validateFollowUpDraft({
        shortLabel: 'Valid label',
        observedDate: '2026-12-29',
        nextReviewDate: '2026-12-20',
      }).valid
    ).toBe(false);
    expect(
      validateFollowUpDraft({
        shortLabel: 'Valid label',
        observedDate: '2026-12-20',
        nextReviewDate: '2026-12-29',
        stage: 'draft_prepared',
      }).valid
    ).toBe(true);

    expect(validateCorrectionDraft({ correctionType: 'broken_or_moved_link', summary: 'too short' }).valid).toBe(false);
    expect(
      validateCorrectionDraft({
        correctionType: 'broken_or_moved_link',
        summary: 'Portal URL redirected to an older notice page.',
        suggestedUrl: 'http://insecure.gov.in/',
      }).valid
    ).toBe(false);
    expect(
      validateCorrectionDraft({
        correctionType: 'broken_or_moved_link',
        summary: 'Portal URL redirected to an older notice page.',
        suggestedUrl: 'https://foscos.fssai.gov.in/',
      }).valid
    ).toBe(true);
  });
});

describe('privacy & content safety', () => {
  it('redacts sensitive patterns and HTML/script payloads while preserving unspaced 14-digit FSSAI IDs', () => {
    const sample =
      '<script>alert(1)</script>Phone 9876543210, email a@b.com, Aadhaar 1234 5678 9012, PAN ABCDE1234F, UPI test@oksbi, IFSC SBIN0001234, OTP: 482910, Card 4111-1111-1111-1111, House 12B, FSSAI 11523012000789, ORD-123456, 19.0760, 72.8777';
    const redacted = redactFoodSafetyNote(sample);
    expect(redacted).not.toContain('<script>');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('a@b.com');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('test@oksbi');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('4111-1111-1111-1111');
    expect(redacted).not.toContain('ORD-123456');
    expect(redacted).not.toContain('19.0760');
    expect(redacted).toContain('11523012000789');

    const findings = detectSensitivePatterns(sample);
    expect(findings.length).toBeGreaterThanOrEqual(6);
  });

  it('allows strictly HTTPS URLs and strips query/fragment when sharing', () => {
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('http://foscos.fssai.gov.in/')).toBe('');
    expect(safeHttpsUrl('https://user:pass@foscos.fssai.gov.in/')).toBe('');
    expect(safeHttpsUrl('https://foscos.fssai.gov.in/')).toBe('https://foscos.fssai.gov.in/');
    expect(safeShareableHttpsUrl('https://foscos.fssai.gov.in/consumergrievance/?id=99#abc')).toBe(
      'https://foscos.fssai.gov.in/consumergrievance/'
    );
  });

  it('neutralizes CSV formula injection prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('@evil')).toBe(`"'@evil"`);
    expect(escapeCsvCell('plain "text"')).toBe('"plain ""text"""');
  });

  it('sanitizes public 14-digit FSSAI IDs only when exactly 14 digits', () => {
    expect(sanitizePublicFssaiNumber('1152 3012 000789')).toBe('11523012000789');
    expect(sanitizePublicFssaiNumber('12345')).toBe('');
  });
});

describe('offline storage', () => {
  beforeEach(() => {
    clearGuideState();
  });

  it('saves and loads redacted entries via fallback memory safely', () => {
    saveGuideState({
      stateId: 'delhi',
      issueCategory: 'misbranded_expired',
      businessScope: 'restaurant_state',
      fssaiNumber: '13324001000111',
      hasAcuteSymptoms: false,
      checkedChecklistIds: ['ev-datetime'],
      followUpEntries: [
        {
          id: 'e1',
          shortLabel: 'Expired bar 9876543210',
          publicObservationNotes: 'Email me at x@y.com',
          observedDate: '2026-12-29',
        },
      ],
    });
    const loaded = loadGuideState();
    expect(loaded.stateId).toBe('delhi');
    expect(loaded.fssaiNumber).toBe('13324001000111');
    expect(loaded.followUpEntries[0].shortLabel).not.toContain('9876543210');
    expect(loaded.followUpEntries[0].publicObservationNotes).not.toContain('x@y.com');
  });

  it('clears state cleanly', () => {
    saveGuideState({ stateId: 'kerala', checkedChecklistIds: ['ev-packaging'] });
    const reset = clearGuideState();
    expect(reset.stateId).toBe('maharashtra');
    expect(reset.checkedChecklistIds).toEqual([]);
  });
});

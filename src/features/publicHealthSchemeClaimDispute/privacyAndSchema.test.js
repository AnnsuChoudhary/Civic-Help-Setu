// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactHealthDisputeNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCorrectionInput,
  validateFollowUpEntry,
  validateRouteInput,
  validateSourceEntry,
} from './schema.js';
import { clearGuideState, loadGuideState, saveGuideState, STORAGE_KEY } from './storage.js';

afterEach(() => {
  clearGuideState();
});

describe('privacy redaction and URL safety', () => {
  it('redacts personal, financial, secret, scheme ID, and clinical fields plus XSS markup', () => {
    const raw =
      '<script>alert(1)</script> Aadhaar 2345 6789 0123, ABHA 12-3456-7890-1234, ' +
      'PAN ABCDE1234F, phone 9876543210, email a@b.co, OTP: 654321, ' +
      'PMJAY-99887766, UHID: HOSP12345, IFSC SBIN0001234, UPI user@oksbi, ' +
      'acct 123456789012, flat 402B, Diagnosis: cardiac event';

    const redacted = redactHealthDisputeNote(raw);
    expect(redacted).not.toContain('<script>');
    expect(redacted).not.toContain('2345 6789 0123');
    expect(redacted).not.toContain('12-3456-7890-1234');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('a@b.co');
    expect(redacted).not.toContain('654321');
    expect(redacted).not.toContain('99887766');
    expect(redacted).not.toContain('HOSP12345');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('user@oksbi');
    expect(redacted).not.toContain('402B');
    expect(redacted).not.toContain('cardiac event');

    const detected = detectSensitivePatterns(raw);
    expect(detected.length).toBeGreaterThanOrEqual(5);
  });

  it('allows HTTPS URLs only and strips query/fragment when sharing', () => {
    expect(safeHttpsUrl('https://pmjay.gov.in/path?token=secret#frag')).toBe(
      'https://pmjay.gov.in/path?token=secret#frag'
    );
    expect(safeShareableHttpsUrl('https://pmjay.gov.in/path?token=secret#frag')).toBe(
      'https://pmjay.gov.in/path'
    );
    expect(safeHttpsUrl('http://pmjay.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('data:text/html,<h1>x</h1>')).toBe('');
    expect(safeHttpsUrl('https://user:pass@pmjay.gov.in/')).toBe('');
  });

  it('neutralizes CSV formula injection payloads', () => {
    expect(escapeCsvCell('=HYPERLINK("https://evil")')).toBe(`"'=HYPERLINK(""https://evil"")"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-cmd')).toBe(`"'-cmd"`);
    expect(escapeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell('Safe text')).toBe('"Safe text"');
  });
});

describe('schema validation', () => {
  it('validates real ISO calendar dates and rejects impossible dates', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
  });

  it('ensures every catalog source entry passes schema validation', () => {
    for (const src of OFFICIAL_SOURCES) {
      const result = validateSourceEntry(src);
      expect(result.valid, `${src.id}: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  it('rejects invalid route, follow-up date order, and non-HTTPS correction URLs', () => {
    expect(validateRouteInput({ stateId: 'bad', schemeTier: 'pmjay', disputeType: 'claim_rejection', localContext: 'private_empanelled' }, ['maharashtra']).valid).toBe(false);

    const followUp = validateFollowUpEntry({
      shortLabel: 'Memo',
      disputeType: 'claim_rejection',
      schemeTier: 'pmjay',
      stage: 'dgrc_submitted',
      eventDate: '2026-12-20',
      nextReviewDate: '2026-12-10',
    });
    expect(followUp.valid).toBe(false);
    expect(followUp.errors.some((e) => e.includes('earlier'))).toBe(true);

    const corr = validateCorrectionInput({
      issueType: 'broken_link',
      suggestedUrl: 'http://example.gov.in',
      description: 'Short',
    });
    expect(corr.valid).toBe(false);
    expect(corr.errors.length).toBeGreaterThanOrEqual(2);
  });
});

describe('storage redaction and recovery', () => {
  it('auto-redacts sensitive values before writing to localStorage and restores cleanly', () => {
    const saveResult = saveGuideState({
      stateId: 'kerala',
      schemeTier: 'state_scheme',
      disputeType: 'out_of_pocket_overcharge',
      localContext: 'private_empanelled',
      checkedChecklistIds: ['doc-written-rejection'],
      followUpEntries: [
        {
          id: 'e1',
          shortLabel: 'Follow-up 9876543210',
          safeNotes: 'Aadhaar 1111 2222 3333 email x@y.com',
          stage: 'dgrc_submitted',
        },
      ],
    });
    expect(saveResult.persisted).toBe(true);
    const rawStored = window.localStorage.getItem(STORAGE_KEY) || '';
    expect(rawStored).not.toContain('9876543210');
    expect(rawStored).not.toContain('1111 2222 3333');
    expect(rawStored).not.toContain('x@y.com');

    const loaded = loadGuideState();
    expect(loaded.stateId).toBe('kerala');
    expect(loaded.followUpEntries).toHaveLength(1);
    expect(loaded.followUpEntries[0].safeNotes).toContain('[REDACTED_AADHAAR]');
  });

  it('falls back safely when corrupted JSON is in localStorage', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const loaded = loadGuideState();
    expect(loaded.stateId).toBe('maharashtra');
    expect(loaded.followUpEntries).toEqual([]);
  });
});

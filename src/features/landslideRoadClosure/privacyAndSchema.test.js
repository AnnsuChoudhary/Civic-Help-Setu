import { describe, it, expect } from 'vitest';
import {
  DEMO_CLOSURE_NOTICES,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import {
  detectSensitiveData,
  isSafeHttpUrl,
  redactSensitiveText,
  sanitizeReferenceEntry,
} from './privacy.js';
import {
  parseIsoDateStrict,
  parseIsoTimestampStrict,
  validateClosureNotice,
  validateReferenceEntry,
  validateSourceReference,
} from './schema.js';

describe('landslide road closure privacy & schema validation', () => {
  it('validates every official source reference and demo closure notice in catalog.js', () => {
    OFFICIAL_SOURCE_REFERENCES.forEach((source) => {
      const result = validateSourceReference(source);
      expect(result.valid, `Source ${source.id} invalid: ${result.errors.join('; ')}`).toBe(true);
    });

    DEMO_CLOSURE_NOTICES.forEach((notice) => {
      const result = validateClosureNotice(notice);
      expect(result.valid, `Notice ${notice.id} invalid: ${result.errors.join('; ')}`).toBe(true);
      expect(notice.liveFeedStatus).toBe('not_connected');
      expect(notice.dataKind).toBe('illustrative_demo');
    });
  });

  it('rejects unsafe URLs, invalid dates/timestamps, and fabricated live feed statuses', () => {
    expect(isSafeHttpUrl('https://sachet.ndma.gov.in')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);

    expect(parseIsoDateStrict('2026-02-29')).toBeNull();
    expect(parseIsoDateStrict('2026-12-27')).not.toBeNull();
    expect(parseIsoTimestampStrict('2026-12-27T11:30:00Z')).not.toBeNull();
    expect(parseIsoTimestampStrict('2026-12-27')).toBeNull();

    const badNotice = validateClosureNotice({
      ...DEMO_CLOSURE_NOTICES[0],
      liveFeedStatus: 'live_connected',
      sourceUrl: 'javascript:void(0)',
      versions: [],
    });
    expect(badNotice.valid).toBe(false);
    expect(badNotice.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('redacts sensitive personal data, credentials, plates, and HTML tags', () => {
    const raw =
      'Call 9876543210, email driver@example.org, Aadhaar 2345 6789 0123, plate MH12AB1234, OTP 456789, UPI user@okaxis, <b>alert</b>';
    const result = redactSensitiveText(raw);
    expect(result.hadSensitiveData).toBe(true);
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('driver@example.org');
    expect(result.text).not.toContain('2345 6789 0123');
    expect(result.text).not.toContain('MH12AB1234');
    expect(result.text).not.toContain('456789');
    expect(result.text).not.toContain('user@okaxis');
    expect(result.text).not.toContain('<b>');

    expect(detectSensitiveData('Cleared loose rocks near km 4 bridge.').safe).toBe(true);
  });

  it('validates citizen reference entries and blocks setting official confirmed status', () => {
    const invalid = validateReferenceEntry({
      state: '',
      district: '',
      corridorLabel: 'a',
      observedDate: 'bad-date',
      officialStatus: 'verified',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(4);

    const sanitized = sanitizeReferenceEntry({
      corridorLabel: 'Hill road near km 8',
      referenceCode: 'DDMA-12',
      observationNote: 'Reach me at 9876543210',
    });
    expect(sanitized.hadSensitiveData).toBe(true);
    expect(sanitized.entry.observationNote).toContain('[REDACTED_PHONE]');
  });

  it('contains zero real-looking personal phone numbers or emails in fixture files', () => {
    const blob = JSON.stringify(DEMO_CLOSURE_NOTICES) + JSON.stringify(OFFICIAL_SOURCE_REFERENCES);
    expect(detectSensitiveData(blob).safe).toBe(true);
  });
});

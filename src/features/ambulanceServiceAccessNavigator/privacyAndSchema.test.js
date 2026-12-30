import { afterEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactAmbulanceNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCorrectionReport,
  validateFollowUpEntry,
  validateRouteInput,
  validateSourceRecord,
} from './schema.js';
import { clearNavigatorState, loadNavigatorState, saveNavigatorState } from './storage.js';

const VALID_STATES = STATE_PROFILES.map((s) => s.id);

afterEach(() => {
  clearNavigatorState();
});

describe('catalog & schema validation', () => {
  it('validates every catalog source record cleanly', () => {
    OFFICIAL_SOURCES.forEach((src) => {
      const result = validateSourceRecord(src);
      expect(result.valid, `${src.id}: ${result.errors.join('; ')}`).toBe(true);
    });
  });

  it('rejects impossible ISO calendar dates', () => {
    expect(isValidIsoDate('2026-12-30')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('30-12-2026')).toBe(false);
  });

  it('validates route, follow-up, and correction report inputs', () => {
    expect(
      validateRouteInput(
        {
          stateId: 'maharashtra',
          serviceTier: 'emergency_108_112',
          issueType: 'no_dispatch_or_delay',
          localContext: 'district_hospital',
        },
        VALID_STATES
      ).valid
    ).toBe(true);

    expect(
      validateRouteInput(
        {
          stateId: 'invalid',
          serviceTier: 'bad',
          issueType: 'bad',
          localContext: 'bad',
        },
        VALID_STATES
      ).valid
    ).toBe(false);

    expect(
      validateFollowUpEntry(
        {
          shortLabel: 'ab',
          stateId: 'maharashtra',
          serviceTier: 'emergency_108_112',
          issueType: 'no_dispatch_or_delay',
          localContext: 'district_hospital',
          stage: 'draft_prepared',
          eventDate: '2026-02-30',
        },
        VALID_STATES
      ).valid
    ).toBe(false);

    expect(
      validateCorrectionReport({
        category: 'stale_source',
        summary: 'short',
        suggestedUrl: 'http://insecure.gov.in/',
      }).valid
    ).toBe(false);

    expect(
      validateCorrectionReport({
        category: 'stale_source',
        summary: 'Updated state ambulance circular published on portal.',
        suggestedUrl: 'https://nhm.gov.in/',
        observedDate: '2026-12-30',
      }).valid
    ).toBe(true);
  });
});

describe('privacy redaction & URL safety', () => {
  it('redacts sensitive medical, identity, ambulance, vehicle, and payment patterns', () => {
    const raw =
      '<script>alert(1)</script> Patient Name: Rahul Verma, Diagnosis: fracture, Phone 9876543210, Email a@b.co, Aadhaar 2345 6789 0123, ABHA 12-3456-7890-1234, OTP: 482910, ERSS-2026-8841, MH12AB1234, IFSC SBIN0001234, user@upi, Bed No: 12B';
    const redacted = redactAmbulanceNote(raw);

    expect(redacted).not.toContain('<script>');
    expect(redacted).not.toContain('alert(1)');
    expect(redacted).not.toContain('Rahul Verma');
    expect(redacted).not.toContain('fracture');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('a@b.co');
    expect(redacted).not.toContain('2345 6789 0123');
    expect(redacted).not.toContain('12-3456-7890-1234');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('ERSS-2026-8841');
    expect(redacted).not.toContain('MH12AB1234');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('user@upi');

    const findings = detectSensitivePatterns(raw);
    expect(findings.length).toBeGreaterThanOrEqual(6);
    expect(findings.join(' ')).not.toContain('Rahul Verma');
    expect(findings.join(' ')).not.toContain('9876543210');
  });

  it('enforces HTTPS-only links and strips query/fragments', () => {
    expect(safeHttpsUrl('http://nhm.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('https://user:pass@nhm.gov.in/')).toBe('');
    expect(safeHttpsUrl('https://nhm.gov.in/path')).toBe('https://nhm.gov.in/path');
    expect(safeShareableHttpsUrl('https://nhm.gov.in/path?id=99#top')).toBe(
      'https://nhm.gov.in/path'
    );
  });

  it('neutralizes CSV spreadsheet formula injection prefixes', () => {
    expect(escapeCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(escapeCsvCell('+cmd')).toBe('"\'+cmd"');
    expect(escapeCsvCell('-10')).toBe('"\'-10"');
    expect(escapeCsvCell('@SUM')).toBe('"\'@SUM"');
    expect(escapeCsvCell('safe "text"')).toBe('"safe ""text"""');
  });
});

describe('storage persistence & redaction', () => {
  it('redacts sensitive notes before persisting locally', () => {
    saveNavigatorState({
      stateId: 'delhi',
      serviceTier: 'emergency_108_112',
      issueType: 'no_dispatch_or_delay',
      localContext: 'district_hospital',
      isEmergency: false,
      hasWrittenSlip: true,
      checkedChecklistIds: ['doc-timeline'],
      followUpEntries: [
        {
          id: 'loc-1',
          shortLabel: 'Phone 9876543210 delay',
          districtHint: 'Central Delhi',
          stateId: 'delhi',
          serviceTier: 'emergency_108_112',
          issueType: 'no_dispatch_or_delay',
          localContext: 'district_hospital',
          stage: 'draft_prepared',
          eventDate: '2026-12-20',
          nextReviewDate: '',
          safeNotes: 'Vehicle DL01AB1234 delayed',
          writtenSlipReceived: true,
        },
      ],
    });

    const loaded = loadNavigatorState();
    expect(loaded.stateId).toBe('delhi');
    expect(loaded.followUpEntries[0].shortLabel).not.toContain('9876543210');
    expect(loaded.followUpEntries[0].safeNotes).not.toContain('DL01AB1234');
  });
});

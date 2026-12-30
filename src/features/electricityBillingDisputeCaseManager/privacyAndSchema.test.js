import { describe, expect, it } from 'vitest';
import {
  DEADLINE_RULES,
  EVIDENCE_ITEMS,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  redactCaseText,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  isValidHttpsUrl,
  isValidIsoDate,
  validateCaseLogEntry,
  validateCorrectionDraft,
  validateSourceRecord,
} from './schema.js';

describe('electricityBillingDisputeCaseManager schema & catalog contracts', () => {
  it('validates every OFFICIAL_SOURCES record strictly', () => {
    const ids = new Set();
    for (const source of OFFICIAL_SOURCES) {
      expect(ids.has(source.id), `Duplicate source id: ${source.id}`).toBe(false);
      ids.add(source.id);
      expect(validateSourceRecord(source), `Invalid source ${source.id}`).toEqual([]);
    }
  });

  it('ensures every State profile, deadline rule, and evidence item links to valid sourceIds', () => {
    const sourceIds = new Set(OFFICIAL_SOURCES.map((s) => s.id));
    for (const profile of STATE_PROFILES) {
      expect(profile.sourceIds.length).toBeGreaterThan(0);
      for (const sid of profile.sourceIds) {
        expect(sourceIds.has(sid), `Missing source ${sid} on state ${profile.id}`).toBe(true);
      }
      for (const discom of profile.discoms) {
        expect(sourceIds.has(discom.portalSourceId), `Missing portalSourceId on ${discom.id}`).toBe(true);
      }
    }

    for (const rule of DEADLINE_RULES) {
      expect(sourceIds.has(rule.sourceId), `Missing source ${rule.sourceId} on rule ${rule.id}`).toBe(true);
    }

    for (const item of EVIDENCE_ITEMS) {
      expect(sourceIds.has(item.sourceId), `Missing source ${item.sourceId} on evidence ${item.id}`).toBe(true);
    }
  });

  it('rejects impossible calendar dates and non-HTTPS URLs', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);

    expect(isValidHttpsUrl('https://powermin.gov.in/')).toBe(true);
    expect(isValidHttpsUrl('http://powermin.gov.in/')).toBe(false);
    expect(isValidHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsUrl('https://user:pass@powermin.gov.in/')).toBe(false);
  });

  it('validates case log entries and correction drafts', () => {
    expect(
      validateCaseLogEntry({
        shortLabel: 'ab',
        disputeType: 'bad_type',
        stage: 'bad_stage',
        triggerDate: '2026-02-30',
        nextDeadlineDate: 'invalid',
      }).valid
    ).toBe(false);

    expect(
      validateCorrectionDraft({
        issueType: 'broken_official_link',
        summary: 'short',
        officialReferenceUrl: 'http://example.com',
      }).valid
    ).toBe(false);
  });
});

describe('electricityBillingDisputeCaseManager privacy & redaction', () => {
  it('redacts personal, secret, and electricity account identifiers', () => {
    const raw =
      'Name <script>alert(1)</script> CA 1029384756 meter MTR987654 phone 9876543210 email a@b.com OTP 482910 UPI raj@okaxis IFSC SBIN0001234 flat 12B CGRF-2026-991';
    const redacted = redactCaseText(raw);
    expect(redacted).not.toContain('<script>');
    expect(redacted).not.toContain('1029384756');
    expect(redacted).not.toContain('MTR987654');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('a@b.com');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('raj@okaxis');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('CGRF-2026-991');

    const findings = detectSensitivePatterns(raw);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('strips query strings from HTTPS links and neutralizes CSV formulas', () => {
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('http://merc.gov.in/')).toBe('');
    expect(safeShareableHttpsUrl('https://merc.gov.in/rules?session=xyz#top')).toBe('https://merc.gov.in/rules');
    expect(escapeCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(escapeCsvCell('-cmd')).toBe('"\'-cmd"');
    expect(escapeCsvCell('safe "quoted"')).toBe('"safe ""quoted"""');
  });
});

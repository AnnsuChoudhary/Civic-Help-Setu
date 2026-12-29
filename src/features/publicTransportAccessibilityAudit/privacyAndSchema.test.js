// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  looksLikeSensitiveFilename,
  redactCivicNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
  sanitizeFollowUpForStorage,
} from './privacy.js';
import {
  daysBetweenIsoDates,
  isValidIsoDate,
  validateCorrectionDraft,
  validateFollowUpEntry,
  validateLocalEvidenceFileMeta,
} from './schema.js';
import {
  STORAGE_KEY,
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';

describe('schema validators', () => {
  it('validates ISO dates strictly and rejects impossible calendar dates', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
    expect(daysBetweenIsoDates('2026-12-01', '2026-12-29')).toBe(28);
    expect(daysBetweenIsoDates('bad', '2026-12-29')).toBeNull();
  });

  it('validates local evidence file metadata without reading file contents', () => {
    expect(validateLocalEvidenceFileMeta({ name: 'ramp.png', type: 'image/png', size: 1024 }).valid).toBe(true);
    expect(validateLocalEvidenceFileMeta({ name: 'script.exe', type: 'application/x-msdownload', size: 500 }).valid).toBe(false);
    expect(validateLocalEvidenceFileMeta({ name: 'empty.txt', type: 'text/plain', size: 0 }).valid).toBe(false);
    expect(validateLocalEvidenceFileMeta({ name: 'huge.pdf', type: 'application/pdf', size: 11 * 1024 * 1024 }).valid).toBe(false);
  });

  it('validates follow-up entries and correction drafts', () => {
    expect(
      validateFollowUpEntry({
        shortLabel: 'Gate 2 lift',
        assetType: 'lift_escalator',
        stage: 'draft_prepared',
        observedDate: '2026-12-20',
      }).valid
    ).toBe(true);
    expect(
      validateFollowUpEntry({
        shortLabel: 'x',
        assetType: 'invalid',
        stage: 'invalid',
        observedDate: '2026-02-31',
      }).valid
    ).toBe(false);

    expect(
      validateCorrectionDraft({
        issueType: 'broken_official_link',
        jurisdictionId: 'delhi',
        officialUrl: 'http://insecure.gov.in',
        summary: 'Short',
      }).valid
    ).toBe(false);
  });
});

describe('privacy redaction and URL safety', () => {
  it('redacts sensitive identifiers, PNR/ticket numbers, UDIDs, vehicles, GPS, OTPs, and markup', () => {
    const sample =
      '<script>alert(1)</script> Phone 9876543210, email a@b.org, Aadhaar 1234 5678 9012, ' +
      'PNR: AB123456, UDID-MH0123456789, vehicle MH 12 AB 1234, OTP 456789, ' +
      'UPI test@oksbi, IFSC HDFC0001234, flat 4B, account no 123456789012, 19.0760, 72.8777, RM-2026-99999';
    const clean = redactCivicNote(sample);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('a@b.org');
    expect(clean).not.toContain('1234 5678 9012');
    expect(clean).not.toContain('AB123456');
    expect(clean).not.toContain('MH0123456789');
    expect(clean).not.toContain('MH 12 AB 1234');
    expect(clean).not.toContain('456789');
    expect(clean).not.toContain('test@oksbi');
    expect(clean).not.toContain('HDFC0001234');
    expect(clean).not.toContain('19.0760, 72.8777');
    expect(clean).not.toContain('RM-2026-99999');

    const findings = detectSensitivePatterns(sample);
    expect(findings.length).toBeGreaterThanOrEqual(5);
  });

  it('rejects non-HTTPS, script, data, and credentialed URLs and strips query/hash', () => {
    expect(safeHttpsUrl('https://pgportal.gov.in/')).toBe('https://pgportal.gov.in/');
    expect(safeHttpsUrl('http://pgportal.gov.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('data:text/html,hi')).toBe('');
    expect(safeHttpsUrl('https://user:pass@pgportal.gov.in/')).toBe('');
    expect(safeShareableHttpsUrl('https://pgportal.gov.in/Home?id=123#sec')).toBe(
      'https://pgportal.gov.in/Home'
    );
  });

  it('detects sensitive filenames and neutralizes CSV formulas', () => {
    expect(looksLikeSensitiveFilename('udid_certificate.pdf')).toBe(true);
    expect(looksLikeSensitiveFilename('medical_prescription.jpg')).toBe(true);
    expect(looksLikeSensitiveFilename('station_ramp_gate2.jpg')).toBe(false);

    expect(escapeCsvCell('=1+1')).toBe(`"'=1+1"`);
    expect(escapeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell('normal "text"')).toBe(`"normal ""text"""`);
  });

  it('sanitizes follow-up records before persistence', () => {
    const clean = sanitizeFollowUpForStorage({
      id: 'id-1',
      shortLabel: 'Lift complaint 9876543210',
      generalLocation: 'Gate 2 <b>west</b>',
      notes: 'PNR: XY987654',
      evidenceItems: [],
    });
    expect(clean.shortLabel).not.toContain('9876543210');
    expect(clean.generalLocation).not.toContain('<b>');
    expect(clean.notes).not.toContain('XY987654');
    expect(clean.dataKind).toBe('local_draft_unverified');
  });
});

describe('storage resilience and pre-save redaction', () => {
  beforeEach(() => clearWorkspaceState());
  afterEach(() => clearWorkspaceState());

  it('persists redacted state and recovers cleanly from corrupted JSON', () => {
    saveWorkspaceState({
      draft: {
        jurisdictionId: 'karnataka',
        assetType: 'bus_stop',
        barrierType: 'curb_or_footpath_blocked',
        operatorMode: 'city_bus',
        severity: 'access_blocked',
        generalLocation: 'Main Road stop',
        routeOrLine: 'Route 12',
        observedDate: '2026-12-20',
        description: 'Call 9876543210 regarding broken ramp',
        isSafetyHazard: false,
        hasImmediateTravelNeed: false,
        isSystemicBarrier: true,
      },
      evidenceItems: [],
      followUpEntries: [],
    });

    const loaded = loadWorkspaceState();
    expect(loaded.draft.jurisdictionId).toBe('karnataka');
    expect(loaded.draft.description).not.toContain('9876543210');

    window.localStorage.setItem(STORAGE_KEY, '{broken-json');
    const recovered = loadWorkspaceState();
    expect(recovered.draft.jurisdictionId).toBe('delhi');
    expect(recovered.followUpEntries).toEqual([]);
  });
});
